
// ==========================================
// 1. INISIALISASI PETA
// ==========================================

const map = L.map("map").setView([-7.2575, 112.7521], 13);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let markerLayer = L.layerGroup().addTo(map);
let routeLayer = L.layerGroup().addTo(map);


// ==========================================
// 2. REFERENSI ELEMEN HTML
// ==========================================

const locationInput = document.getElementById("locationInput");
const suggestions = document.getElementById("locationSuggestions");
const limitInput = document.getElementById("limit");
const searchButton = document.getElementById("searchButton");
const statusMessage = document.getElementById("statusMessage");

let selectedLocation = null;
let searchTimeout = null;


// ==========================================
// 3. AUTOCOMPLETE PENCARIAN ALAMAT
// ==========================================

async function searchLocations(query) {
   const params = new URLSearchParams({
    q: query,
    limit: 6,
    countrycode: "ID",
    bbox: "112.55,-7.40,112.85,-7.10"
});

    const url = `https://photon.komoot.io/api/?${params.toString()}`;

    try {
        suggestions.innerHTML =
            '<div class="suggestion-item">Mencari lokasi...</div>';

        suggestions.style.display = "block";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Layanan pencarian lokasi tidak merespons.");
        }

        const data = await response.json();

        displayLocationSuggestions(data.features || []);

    } catch (error) {
        console.error("Kesalahan pencarian lokasi:", error);

        suggestions.innerHTML =
            '<div class="suggestion-item">Gagal mencari lokasi. Silakan coba lagi.</div>';

        suggestions.style.display = "block";
    }
}


// ==========================================
// 4. MENAMPILKAN SARAN LOKASI
// ==========================================

function displayLocationSuggestions(features) {
    suggestions.innerHTML = "";

    if (features.length === 0) {
        suggestions.innerHTML =
            '<div class="suggestion-item">Lokasi tidak ditemukan.</div>';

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
            selectedLocation = {
                latitude: coordinates[1],
                longitude: coordinates[0],
                label: [name, address].filter(Boolean).join(", ")
            };

            locationInput.value = selectedLocation.label;

            suggestions.style.display = "none";
            suggestions.innerHTML = "";

            searchButton.disabled = false;

            statusMessage.textContent =
                "Lokasi berhasil dipilih. Silakan cari rekomendasi.";

            map.setView(
                [selectedLocation.latitude, selectedLocation.longitude],
                16
            );
        });

        suggestions.appendChild(item);
    });

    suggestions.style.display = "block";
}


// ==========================================
// 5. EVENT INPUT AUTOCOMPLETE
// ==========================================

locationInput.addEventListener("input", () => {
    const query = locationInput.value.trim();

    // Pilihan sebelumnya tidak berlaku jika input berubah
    selectedLocation = null;
    searchButton.disabled = true;

    clearTimeout(searchTimeout);

    if (query.length < 3) {
        suggestions.style.display = "none";
        suggestions.innerHTML = "";

        statusMessage.textContent =
            "Ketik minimal 3 karakter untuk mencari lokasi.";

        return;
    }

    statusMessage.textContent = "Mencari lokasi...";

    // Jeda agar tidak mengirim permintaan pada setiap ketikan
    searchTimeout = setTimeout(() => {
        searchLocations(query);
    }, 700);
});


// Menutup daftar saran jika pengguna klik di luar kolom pencarian
document.addEventListener("click", event => {
    if (
        !locationInput.contains(event.target) &&
        !suggestions.contains(event.target)
    ) {
        suggestions.style.display = "none";
    }
});


// ==========================================
// 6. FORMAT JARAK
// ==========================================

function formatDistance(distance) {
    if (distance >= 1000) {
        return (distance / 1000).toFixed(2) + " km";
    }

    return distance.toFixed(2) + " meter";
}


// ==========================================
// 7. MENAMPILKAN RINGKASAN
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
// 8. MENAMPILKAN DAFTAR REKOMENDASI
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

        const info = document.createElement("div");
        info.className = "recommendation-info";

        const title = document.createElement("h3");
        title.textContent = `${item.peringkat}. ${item.nama}`;

        const detail = document.createElement("p");
        detail.textContent = `OCM ID: ${item.ocm_id}`;

        info.appendChild(title);
        info.appendChild(detail);

        const distance = document.createElement("div");
        distance.className = "recommendation-distance";
        distance.textContent = formatDistance(item.jarak_rute_meter);

        card.appendChild(info);
        card.appendChild(distance);

        container.appendChild(card);
    });
}


// ==========================================
// 9. MENAMPILKAN RUTE DAN MARKER
// ==========================================

function displayRoutes(featureCollection, latitude, longitude) {
    markerLayer.clearLayers();
    routeLayer.clearLayers();

    // Marker lokasi asal
    const originMarker = L.marker([latitude, longitude])
        .bindPopup("<b>Lokasi Asal</b>")
        .addTo(markerLayer);

    originMarker.openPopup();

    const routeColors = [
        "#2563eb",
        "#16a34a",
        "#ea580c",
        "#9333ea",
        "#dc2626"
    ];

    const bounds = L.latLngBounds([
        [latitude, longitude]
    ]);

    featureCollection.features.forEach(feature => {
        const rank = feature.properties.Peringkat;

        const color = routeColors[(rank - 1) % routeColors.length];

        const route = L.geoJSON(feature, {
            style: {
                color: color,
                weight: 5,
                opacity: 0.8
            }
        }).addTo(routeLayer);

        route.bindPopup(
            `<b>Rekomendasi ${rank}</b><br>
             ${feature.properties.Nama_SPKLU}<br>
             Jarak: ${formatDistance(feature.properties.Jarak_Rute_m)}`
        );

        const geometry = feature.geometry;
        let endpoint = null;

        if (geometry.type === "LineString") {
            const coordinates = geometry.coordinates;
            endpoint = coordinates[coordinates.length - 1];

        } else if (geometry.type === "MultiLineString") {
            const lines = geometry.coordinates;
            const lastLine = lines[lines.length - 1];
            endpoint = lastLine[lastLine.length - 1];
        }

        if (endpoint) {
            const stationMarker = L.circleMarker(
                [endpoint[1], endpoint[0]],
                {
                    radius: 8,
                    color: color,
                    fillColor: color,
                    fillOpacity: 1,
                    weight: 2
                }
            ).addTo(markerLayer);

            stationMarker.bindPopup(
                `<b>Rekomendasi ${rank}</b><br>
                 ${feature.properties.Nama_SPKLU}<br>
                 Jarak: ${formatDistance(feature.properties.Jarak_Rute_m)}`
            );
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
// 10. MENGAMBIL REKOMENDASI DARI FASTAPI
// ==========================================

async function searchRecommendations() {

    if (!selectedLocation) {
        statusMessage.textContent =
            "Silakan pilih lokasi dari daftar pencarian terlebih dahulu.";
        return;
    }

    const latitude = selectedLocation.latitude;
    const longitude = selectedLocation.longitude;
    const limit = parseInt(limitInput.value);

    searchButton.disabled = true;
    searchButton.textContent = "Memproses...";

    statusMessage.textContent =
        "Sedang menghitung rekomendasi SPKLU...";

    try {
        const url =
            `http://127.0.0.1:8000/api/recommendations` +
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
// 11. EVENT TOMBOL PENCARIAN
// ==========================================

searchButton.disabled = true;

searchButton.addEventListener(
    "click",
    searchRecommendations
);
