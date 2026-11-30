// ==========================================
// 1. INISIALISASI PETA & KONFIGURASI
// ==========================================

const API_BASE_URL = "http://127.0.0.1:8000/api";

const ROUTE_COLORS = [
    "#2563eb",
    "#16a34a",
    "#ea580c",
    "#9333ea",
    "#dc2626"
];

const map = L.map("map").setView([-7.2575, 112.7521], 13);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

const allStationsLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const markerLayer = L.layerGroup().addTo(map);


// ==========================================
// 2. REFERENSI ELEMEN HTML & STATE
// ==========================================

const locationInput = document.getElementById("locationInput");
const suggestions = document.getElementById("locationSuggestions");
const limitInput = document.getElementById("limit");
const searchButton = document.getElementById("searchButton");
const gpsButton = document.getElementById("gpsButton");
const statusMessage = document.getElementById("statusMessage");

let selectedLocation = null;
let searchTimeout = null;
let previewOriginMarker = null;
let cachedStations = [];
let lastSuggestionFeatures = [];

// Menyimpan referensi layer per peringkat agar kartu rekomendasi interaktif
const interactiveLayersByRank = new Map();


// ==========================================
// 3. UTILITAS PEMFORMATAN & KEAMANAN TEKS
// ==========================================

function escapeHtml(text) {
    if (text === null || text === undefined) {
        return "";
    }
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatDistance(distance) {
    if (distance >= 1000) {
        return (distance / 1000).toFixed(2) + " km";
    }
    return distance.toFixed(2) + " meter";
}

function formatPower(powerKw) {
    if (powerKw === null || powerKw === undefined || isNaN(powerKw)) {
        return "Daya bervariasi";
    }
    return `${Number(powerKw)} kW`;
}

function buildStationPopupHtml(station, rank = null) {
    const rankHeading = rank
        ? `<div class="popup-title">Rekomendasi #${rank}: ${escapeHtml(station.nama)}</div>`
        : `<div class="popup-title">${escapeHtml(station.nama)}</div>`;

    const distanceLine = station.jarak_rute_meter !== undefined
        ? `<div><b>Jarak Rute:</b> ${formatDistance(station.jarak_rute_meter)}</div>`
        : "";

    return `
        <div class="popup-content">
            ${rankHeading}
            <div class="popup-meta">
                <div><b>Alamat:</b> ${escapeHtml(station.alamat || "Surabaya")}</div>
                ${distanceLine}
                <div><b>Operator:</b> ${escapeHtml(station.operator || "-")}</div>
                <div><b>Daya:</b> ${escapeHtml(formatPower(station.daya_kw))}</div>
                <div><b>Konektor:</b> ${escapeHtml(station.konektor || "-")}</div>
                <div><b>Akses:</b> ${escapeHtml(station.akses || "Publik")}</div>
                <div><small>OCM ID: ${escapeHtml(station.ocm_id)}</small></div>
            </div>
        </div>
    `;
}


// ==========================================
// 4. MEMUAT SELURUH TITIK SPKLU PADA PETA AWAL
// ==========================================

async function loadInitialStations() {
    try {
        const response = await fetch(`${API_BASE_URL}/stations`);
        if (!response.ok) {
            throw new Error("Server backend belum merespons");
        }

        const data = await response.json();
        cachedStations = data.spklu || [];
        document.getElementById("totalSpklu").textContent = data.total_spklu;

        allStationsLayer.clearLayers();

        cachedStations.forEach(station => {
            const marker = L.circleMarker(
                [station.latitude, station.longitude],
                {
                    radius: 6,
                    color: "#475569",
                    fillColor: "#94a3b8",
                    fillOpacity: 0.75,
                    weight: 1.5
                }
            ).addTo(allStationsLayer);

            marker.bindPopup(buildStationPopupHtml(station));
        });
    } catch (error) {
        console.warn("Belum dapat memuat daftar awal SPKLU:", error);
        statusMessage.textContent =
            "Peringatan: Server backend (port 8000) belum aktif. Jalankan 'python3 backend/standalone_server.py' di terminal.";
    }
}


// ==========================================
// 5. MENETAPKAN LOKASI ASAL (SEARCH / KLIK PETA / GPS)
// ==========================================

function setOriginLocation(latitude, longitude, label, panMap = true) {
    selectedLocation = {
        latitude: Number(latitude),
        longitude: Number(longitude),
        label: label
    };

    locationInput.value = selectedLocation.label;
    suggestions.style.display = "none";
    suggestions.innerHTML = "";
    searchButton.disabled = false;

    statusMessage.textContent =
        "Lokasi asal dipilih. Klik 'Cari Rekomendasi' untuk menghitung rute terdekat.";

    if (previewOriginMarker) {
        map.removeLayer(previewOriginMarker);
    }

    previewOriginMarker = L.marker([selectedLocation.latitude, selectedLocation.longitude])
        .bindPopup(`<b>Lokasi Asal</b><br>${escapeHtml(selectedLocation.label)}`)
        .addTo(map);

    previewOriginMarker.openPopup();

    if (panMap) {
        map.setView([selectedLocation.latitude, selectedLocation.longitude], 15);
    }
}

// Klik langsung pada peta untuk menentukan lokasi asal
map.on("click", event => {
    const lat = event.latlng.lat.toFixed(6);
    const lng = event.latlng.lng.toFixed(6);
    setOriginLocation(
        Number(lat),
        Number(lng),
        `Titik Peta (${lat}, ${lng})`,
        false
    );
});

// Gunakan lokasi GPS pengguna
if (gpsButton) {
    gpsButton.addEventListener("click", () => {
        if (!navigator.geolocation) {
            statusMessage.textContent =
                "Browser Anda tidak mendukung fitur Geolocation.";
            return;
        }

        statusMessage.textContent = "Mengambil lokasi GPS Anda...";

        navigator.geolocation.getCurrentPosition(
            position => {
                const lat = position.coords.latitude.toFixed(6);
                const lng = position.coords.longitude.toFixed(6);
                setOriginLocation(
                    Number(lat),
                    Number(lng),
                    `Lokasi Saya (${lat}, ${lng})`,
                    true
                );
            },
            () => {
                statusMessage.textContent =
                    "Gagal mendapatkan lokasi GPS. Pastikan izin lokasi diaktifkan atau pilih titik di peta.";
            }
        );
    });
}


// ==========================================
// 6. AUTOCOMPLETE PENCARIAN ALAMAT (PHOTON API)
// ==========================================

async function searchLocations(query) {
    const params = new URLSearchParams({
        q: query,
        limit: 6,
        bbox: "112.55,-7.40,112.85,-7.10"
    });

    const url = `https://photon.komoot.io/api/?${params.toString()}`;

    try {
        suggestions.innerHTML =
            '<div class="suggestion-item">Mencari lokasi...</div>';

        suggestions.style.display = "block";

        // Pencarian lokal pada daftar SPKLU & tempat di Surabaya sebagai pelengkap
        const qLower = query.toLowerCase();
        const localMatches = cachedStations
            .filter(st =>
                (st.nama && st.nama.toLowerCase().includes(qLower)) ||
                (st.alamat && st.alamat.toLowerCase().includes(qLower))
            )
            .slice(0, 3)
            .map(st => ({
                geometry: { coordinates: [st.longitude, st.latitude] },
                properties: {
                    name: st.nama,
                    street: st.alamat,
                    city: "Surabaya"
                }
            }));

        let apiFeatures = [];
        try {
            const response = await fetch(url);
            if (response.ok) {
                const data = await response.json();
                apiFeatures = data.features || [];
            }
        } catch (netErr) {
            console.warn("Photon API tidak terjangkau, menggunakan pencarian lokal:", netErr);
        }

        const combined = [...apiFeatures, ...localMatches];
        lastSuggestionFeatures = combined;
        displayLocationSuggestions(combined);

    } catch (error) {
        console.error("Kesalahan pencarian lokasi:", error);

        suggestions.innerHTML =
            '<div class="suggestion-item">Gagal mencari lokasi. Anda juga dapat klik langsung pada peta.</div>';

        suggestions.style.display = "block";
    }
}


// ==========================================
// 7. MENAMPILKAN SARAN LOKASI
// ==========================================

function displayLocationSuggestions(features) {
    suggestions.innerHTML = "";

    if (features.length === 0) {
        suggestions.innerHTML =
            '<div class="suggestion-item">Lokasi tidak ditemukan. Silakan coba kata kunci lain atau klik pada peta.</div>';

        suggestions.style.display = "block";
        return;
    }

    features.forEach(feature => {
        const properties = feature.properties;
        const coordinates = feature.geometry.coordinates;

        const name = properties.name || properties.street || "Lokasi";

        const details = [
            properties.street !== name ? properties.street : null,
            properties.district,
            properties.city,
            properties.state,
            properties.country
        ].filter((value, index, array) =>
            value && array.indexOf(value) === index
        );

        const address = details.join(", ");

        const item = document.createElement("button");
        item.type = "button";
        item.className = "suggestion-item";

        const title = document.createElement("strong");
        title.textContent = name;

        const description = document.createElement("small");
        description.textContent = address || "Surabaya";

        item.appendChild(title);
        item.appendChild(description);

        item.addEventListener("click", () => {
            const label = [name, address].filter(Boolean).join(", ");
            setOriginLocation(coordinates[1], coordinates[0], label, true);
        });

        suggestions.appendChild(item);
    });

    suggestions.style.display = "block";
}


// ==========================================
// 8. EVENT INPUT AUTOCOMPLETE
// ==========================================

locationInput.addEventListener("input", () => {
    const query = locationInput.value.trim();

    selectedLocation = null;

    clearTimeout(searchTimeout);

    if (query.length < 3) {
        suggestions.style.display = "none";
        suggestions.innerHTML = "";
        searchButton.disabled = true;

        statusMessage.textContent =
            "Ketik minimal 3 karakter untuk mencari lokasi, atau klik langsung pada peta.";

        return;
    }

    searchButton.disabled = false;
    statusMessage.textContent = "Mencari lokasi...";

    searchTimeout = setTimeout(() => {
        searchLocations(query);
    }, 500);
});

document.addEventListener("click", event => {
    if (
        !locationInput.contains(event.target) &&
        !suggestions.contains(event.target)
    ) {
        suggestions.style.display = "none";
    }
});


// ==========================================
// 9. MENAMPILKAN RINGKASAN
// ==========================================

function displaySummary(summary) {
    document.getElementById("totalSpklu").textContent =
        summary.total_spklu;

    document.getElementById("reachableSpklu").textContent =
        summary.dapat_dijangkau;

    document.getElementById("unreachableSpklu").textContent =
        summary.tidak_dapat_dijangkau;
}


// ==========================================
// 10. SOROT REKOMENDASI PADA PETA & KARTU
// ==========================================

function focusRecommendation(rank) {
    document.querySelectorAll(".recommendation-card").forEach(card => {
        card.classList.toggle("active", Number(card.dataset.rank) === rank);
    });

    interactiveLayersByRank.forEach((entry, entryRank) => {
        const isSelected = entryRank === rank;
        entry.routeLayer.setStyle({
            weight: isSelected ? 7 : 4,
            opacity: isSelected ? 1 : 0.55
        });

        if (isSelected) {
            entry.routeLayer.bringToFront();
            entry.stationMarker.bringToFront();
            entry.stationMarker.openPopup();

            const routeBounds = entry.routeLayer.getBounds();
            if (routeBounds.isValid()) {
                map.fitBounds(routeBounds, { padding: [50, 50] });
            }
        }
    });
}


// ==========================================
// 11. MENAMPILKAN DAFTAR REKOMENDASI LENGKAP
// ==========================================

function displayRecommendations(recommendations) {
    const container = document.getElementById("recommendationList");

    container.innerHTML = "";

    if (recommendations.length === 0) {
        container.textContent =
            "Tidak ada SPKLU yang dapat dijangkau.";
        return;
    }

    recommendations.forEach(item => {
        const card = document.createElement("div");
        card.className = "recommendation-card";
        card.dataset.rank = item.peringkat;

        const color = ROUTE_COLORS[(item.peringkat - 1) % ROUTE_COLORS.length];

        const info = document.createElement("div");
        info.className = "recommendation-info";

        // Header kartu: badge nomor peringkat (.rank) + nama SPKLU
        const header = document.createElement("div");
        header.className = "recommendation-header";

        const rankBadge = document.createElement("span");
        rankBadge.className = "rank";
        rankBadge.style.backgroundColor = `${color}20`;
        rankBadge.style.color = color;
        rankBadge.textContent = item.peringkat;

        const title = document.createElement("h3");
        title.textContent = item.nama;

        header.appendChild(rankBadge);
        header.appendChild(title);

        // Alamat SPKLU
        const address = document.createElement("p");
        address.className = "recommendation-address";
        address.textContent = item.alamat || "Surabaya";

        // Badge atribut SPKLU (Operator, Daya, Konektor, Akses, OCM ID)
        const badges = document.createElement("div");
        badges.className = "recommendation-badges";

        const operatorBadge = document.createElement("span");
        operatorBadge.className = "badge badge-operator";
        operatorBadge.textContent = `Operator: ${item.operator || "-"}`;

        const powerBadge = document.createElement("span");
        powerBadge.className = "badge badge-power";
        powerBadge.textContent = `Daya: ${formatPower(item.daya_kw)}`;

        const connectorBadge = document.createElement("span");
        connectorBadge.className = "badge badge-connector";
        connectorBadge.textContent = `Konektor: ${item.konektor || "-"}`;

        const accessBadge = document.createElement("span");
        accessBadge.className = "badge badge-access";
        accessBadge.textContent = `Akses: ${item.akses || "Publik"}`;

        const ocmBadge = document.createElement("span");
        ocmBadge.className = "badge";
        ocmBadge.textContent = `OCM ID: ${item.ocm_id}`;

        badges.appendChild(operatorBadge);
        badges.appendChild(powerBadge);
        badges.appendChild(connectorBadge);
        badges.appendChild(accessBadge);
        badges.appendChild(ocmBadge);

        info.appendChild(header);
        info.appendChild(address);
        info.appendChild(badges);

        // Kolom jarak rute
        const distance = document.createElement("div");
        distance.className = "recommendation-distance";
        distance.style.color = color;
        distance.innerHTML = `
            ${escapeHtml(formatDistance(item.jarak_rute_meter))}
            <small>Klik untuk lihat rute</small>
        `;

        card.appendChild(info);
        card.appendChild(distance);

        card.addEventListener("click", () => {
            focusRecommendation(item.peringkat);
        });

        container.appendChild(card);
    });
}


// ==========================================
// 12. MENAMPILKAN RUTE DAN MARKER AKURAT
// ==========================================

function displayRoutes(featureCollection, recommendations, latitude, longitude) {
    if (previewOriginMarker) {
        map.removeLayer(previewOriginMarker);
        previewOriginMarker = null;
    }

    markerLayer.clearLayers();
    routeLayer.clearLayers();
    interactiveLayersByRank.clear();

    // Marker lokasi asal
    const originMarker = L.marker([latitude, longitude])
        .bindPopup(
            `<b>Lokasi Asal</b><br>${escapeHtml(selectedLocation ? selectedLocation.label : "")}`
        )
        .addTo(markerLayer);

    originMarker.openPopup();

    const bounds = L.latLngBounds([
        [latitude, longitude]
    ]);

    const recByRank = new Map(
        (recommendations || []).map(item => [item.peringkat, item])
    );

    featureCollection.features.forEach(feature => {
        const rank = feature.properties.Peringkat;
        const recItem = recByRank.get(rank) || {
            ocm_id: feature.properties.OCM_ID,
            nama: feature.properties.Nama_SPKLU,
            alamat: feature.properties.Alamat,
            latitude: feature.properties.Latitude,
            longitude: feature.properties.Longitude,
            operator: feature.properties.Operator,
            daya_kw: feature.properties.Daya_KW,
            konektor: feature.properties.Konektor,
            akses: feature.properties.Akses,
            jarak_rute_meter: feature.properties.Jarak_Rute_m
        };

        const color = ROUTE_COLORS[(rank - 1) % ROUTE_COLORS.length];

        const popupHtml = buildStationPopupHtml(recItem, rank);

        const route = L.geoJSON(feature, {
            style: {
                color: color,
                weight: 5,
                opacity: 0.85
            }
        }).addTo(routeLayer);

        route.bindPopup(popupHtml);

        // Gunakan koordinat asli SPKLU dari dataset (bukan sekadar titik akhir garis)
        const stationLat = Number(recItem.latitude);
        const stationLng = Number(recItem.longitude);

        let stationMarker = null;

        if (!isNaN(stationLat) && !isNaN(stationLng)) {
            stationMarker = L.circleMarker(
                [stationLat, stationLng],
                {
                    radius: 9,
                    color: "#ffffff",
                    fillColor: color,
                    fillOpacity: 1,
                    weight: 2.5
                }
            ).addTo(markerLayer);

            stationMarker.bindPopup(popupHtml);
            bounds.extend([stationLat, stationLng]);

            // Garis penghubung tipis dari node jalan terakhir menuju titik persis gedung SPKLU
            const coords = feature.geometry && feature.geometry.coordinates;
            if (Array.isArray(coords) && coords.length > 0) {
                const lastCoord = coords[coords.length - 1];
                if (Array.isArray(lastCoord) && lastCoord.length >= 2) {
                    L.polyline(
                        [
                            [lastCoord[1], lastCoord[0]],
                            [stationLat, stationLng]
                        ],
                        {
                            color: color,
                            weight: 2.5,
                            dashArray: "4, 6",
                            opacity: 0.8
                        }
                    ).addTo(routeLayer);
                }
            }
        }

        if (stationMarker) {
            interactiveLayersByRank.set(rank, {
                routeLayer: route,
                stationMarker: stationMarker
            });
        }

        bounds.extend(route.getBounds());
    });

    if (bounds.isValid()) {
        map.fitBounds(bounds, {
            padding: [40, 40]
        });
    }
}


// ==========================================
// 13. MENGAMBIL REKOMENDASI DARI FASTAPI
// ==========================================

async function searchRecommendations() {

    // Jika pengguna mengetik alamat tetapi langsung menekan tombol Cari Rekomendasi
    // tanpa mengklik item dropdown, otomatis gunakan hasil pencarian teratas
    if (!selectedLocation) {
        const query = locationInput.value.trim();

        // Cek apakah pengguna mengetik koordinat "lat, lng" secara langsung
        const coordMatch = query.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
        if (coordMatch) {
            setOriginLocation(
                Number(coordMatch[1]),
                Number(coordMatch[2]),
                `Koordinat (${coordMatch[1]}, ${coordMatch[2]})`,
                true
            );
        } else if (query.length >= 3) {
            if (lastSuggestionFeatures.length === 0) {
                await searchLocations(query);
            }
            if (lastSuggestionFeatures.length > 0) {
                const top = lastSuggestionFeatures[0];
                const coords = top.geometry.coordinates;
                const props = top.properties || {};
                const label = [props.name, props.street, props.city]
                    .filter(Boolean)
                    .join(", ") || query;
                setOriginLocation(coords[1], coords[0], label, true);
            }
        }
    }

    if (!selectedLocation) {
        statusMessage.textContent =
            "Lokasi tidak ditemukan. Silakan pilih dari daftar saran atau klik langsung titik di peta.";
        return;
    }

    const latitude = selectedLocation.latitude;
    const longitude = selectedLocation.longitude;
    const limit = parseInt(limitInput.value, 10);

    searchButton.disabled = true;
    searchButton.textContent = "Memproses...";

    statusMessage.textContent =
        "Sedang menghitung rekomendasi SPKLU terdekat...";

    try {
        const url =
            `${API_BASE_URL}/recommendations` +
            `?latitude=${latitude}` +
            `&longitude=${longitude}` +
            `&limit=${limit}`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json();

            throw new Error(
                errorData.detail || "Gagal mengambil data API."
            );
        }

        const data = await response.json();

        displaySummary(data.ringkasan);

        displayRecommendations(data.rekomendasi);

        displayRoutes(
            data.rute,
            data.rekomendasi,
            latitude,
            longitude
        );

        statusMessage.textContent =
            `Berhasil mendapatkan ${data.rekomendasi.length} rekomendasi SPKLU dari ${selectedLocation.label}.`;

    } catch (error) {
        console.error("Kesalahan:", error);

        statusMessage.textContent =
            "Gagal mengambil rekomendasi: " + error.message;

    } finally {
        searchButton.disabled = false;
        searchButton.textContent = "Cari Rekomendasi";
    }
}


// ==========================================
// 14. EVENT TOMBOL PENCARIAN & INISIALISASI
// ==========================================

searchButton.disabled = true;

searchButton.addEventListener(
    "click",
    searchRecommendations
);

// Otomatis perbarui hasil jika pengguna mengganti jumlah limit setelah memilih lokasi
limitInput.addEventListener("change", () => {
    if (selectedLocation) {
        searchRecommendations();
    }
});

// Muat seluruh titik SPKLU pada peta saat halaman dibuka
loadInitialStations();
