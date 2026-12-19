// ==========================================
// 1. INISIALISASI PETA & KONFIGURASI
// ==========================================

const API_BASE_URL = "http://127.0.0.1:8000/api";
const PopAnalysis = window.SurabayaPopulationAnalysis;

const DEFAULT_USER_LOCATION = {
    latitude: -7.332100,
    longitude: 112.788300,
    label: "UPN Veteran Jawa Timur, Jl. Rungkut Madya, Gn. Anyar, Kec. Gn. Anyar, Surabaya, Jawa Timur 60294"
};

// Offset pencarian titik jalan terhubung terdekat jika koordinat jatuh pada
// jalan internal kampus / jalan buntu / subgraf terputus (~55m hingga ~450m)
const ROAD_SNAP_OFFSETS = [
    [0.0005, 0], [-0.0005, 0], [0, 0.0005], [0, -0.0005],
    [0.0012, 0], [-0.0012, 0], [0, 0.0012], [0, -0.0012],
    [0.0025, 0], [-0.0025, 0], [0, 0.0025], [0, -0.0025],
    [0.0040, 0], [-0.0040, 0], [0, 0.0040], [0, -0.0040]
];

const ROUTE_COLORS = [
    "#2563eb",
    "#16a34a",
    "#ea580c",
    "#9333ea",
    "#dc2626"
];
const REGION_FILL_COLOR = "#123c69";
const REGION_MIN_OPACITY = 0.14;
const REGION_MAX_OPACITY = 0.72;
const SUFFICIENCY_LEVELS = {
    terpenuhi: { color: "#fcebd3", label: "Terpenuhi Sesuai Standar" },
    cukup: { color: "#eead64", label: "Perlu Penguatan" },
    defisit: { color: "#ab531d", label: "Defisit / Prioritas Tinggi" }
};
const DENSITY_COLORS = ["#f0e8f7", "#d3bce6", "#ab81c7", "#6b3e95"];
const POPULATION_COLORS = ["#e6f2e4", "#b7d8b3", "#79ae77", "#3e7745"];
const UNAVAILABLE_ZONE_COLOR = "#e2e8f0";
const SURABAYA_EXTENT = L.latLngBounds([-7.352, 112.591], [-7.184, 112.847]);

const map = L.map("map", {
    maxBounds: SURABAYA_EXTENT,
    maxBoundsViscosity: 1,
    zoomSnap: 0.25,
    maxZoom: 18
}).fitBounds(SURABAYA_EXTENT);

map.createPane("cityLand").style.zIndex = 340;
map.createPane("cityRoads").style.zIndex = 355;
map.createPane("cityMask").style.zIndex = 450;
map.getPane("cityMask").style.pointerEvents = "none";
map.attributionControl.addAttribution(
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
);

// Tempatkan arsiran dan buffer di bawah penanda SPKLU dan rute.
map.createPane("districtZones").style.zIndex = 350;
map.createPane("serviceBuffers").style.zIndex = 360;
const districtPopulationLayer = L.featureGroup().addTo(map);
const serviceBufferLayer = L.layerGroup().addTo(map);
const allStationsLayer = L.layerGroup().addTo(map);
const priorityZoneLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const markerLayer = L.layerGroup().addTo(map);


// ==========================================
// 2. REFERENSI ELEMEN HTML & STATE
// ==========================================

const locationInput = document.getElementById("locationInput");
const suggestions = document.getElementById("locationSuggestions");
const limitInput = document.getElementById("limit");
const rankingModeInput = document.getElementById("rankingMode");
const populationWeightControl = document.getElementById("populationWeightControl");
const populationWeightRange = document.getElementById("populationWeightRange");
const populationWeightLabel = document.getElementById("populationWeightLabel");
const distanceWeightLabel = document.getElementById("distanceWeightLabel");
const rankingModeBadge = document.getElementById("rankingModeBadge");

const searchButton = document.getElementById("searchButton");
const gpsButton = document.getElementById("gpsButton");
const sampleModeButton = document.getElementById("sampleModeButton");
const statusMessage = document.getElementById("statusMessage");

// Kontrol Layer Peta
const toggleDistrictLayer = document.getElementById("toggleDistrictLayer");
const toggleBufferLayer = document.getElementById("toggleBufferLayer");
const togglePriorityLayer = document.getElementById("togglePriorityLayer");
const toggleStationsLayer = document.getElementById("toggleStationsLayer");
const bufferRadiusChipLabel = document.getElementById("bufferRadiusChipLabel");
const mapVisualModeSelect = document.getElementById("mapVisualMode");
const mapRegionSelect = document.getElementById("mapRegionFilter");
const mapRegionSummary = document.getElementById("mapRegionSummary");

// Kontrol Standar Pemetaan & Analisis Populasi
const dataSourceBadge = document.getElementById("dataSourceBadge");
const standardPresetSelect = document.getElementById("standardPreset");
const standardPresetDesc = document.getElementById("standardPresetDesc");
const stdPopRatioInput = document.getElementById("stdPopRatio");
const stdPopRatioValue = document.getElementById("stdPopRatioValue");
const stdServiceRadiusInput = document.getElementById("stdServiceRadius");
const stdServiceRadiusValue = document.getElementById("stdServiceRadiusValue");
const stdHighDensityInput = document.getElementById("stdHighDensity");
const stdHighDensityValue = document.getElementById("stdHighDensityValue");

// Filter & Ekspor Tabel
const districtSearchInput = document.getElementById("districtSearchInput");
const regionFilterSelect = document.getElementById("regionFilter");
const statusFilterSelect = document.getElementById("statusFilter");
const districtSortSelect = document.getElementById("districtSort");
const exportCsvButton = document.getElementById("exportCsvButton");

let selectedLocation = null;
let searchTimeout = null;
let previewOriginMarker = null;
let cachedStations = [];
let lastSuggestionFeatures = [];
let currentAnalysis = null;
let lastRecommendationPayload = null;
let isUsingSampleStations = false;
let stationDataStatus = "loading";
let districtBoundaries;
let districtBoundaryLoadFailed = false;
let cityGeometry;
let cityBounds = SURABAYA_EXTENT;

// Menyimpan referensi layer per peringkat agar kartu rekomendasi interaktif
const interactiveLayersByRank = new Map();
// Menyimpan referensi zona kecamatan agar klik tabel bisa fokus peta.
const districtLayersById = new Map();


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

function formatNumberId(num) {
    if (num === null || num === undefined || isNaN(num)) {
        return "-";
    }
    return Number(num).toLocaleString("id-ID");
}

function formatDecimalId(num, digits = 1) {
    if (num === null || num === undefined || isNaN(num)) {
        return "-";
    }
    return Number(num).toLocaleString("id-ID", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    });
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

function getDistrictInfoForStation(station) {
    if (!PopAnalysis || !currentAnalysis) {
        return null;
    }
    const key = String(station.ocm_id || `${station.latitude},${station.longitude}`);
    const districtId = currentAnalysis.stationDistrictMap.get(key);
    if (districtId && currentAnalysis.districtById.has(districtId)) {
        return currentAnalysis.districtById.get(districtId);
    }
    const matched = PopAnalysis.assignDistrictForStation(station, districtBoundaries);
    return currentAnalysis.districtById.get(matched.id) || null;
}

function buildStationPopupHtml(station, rank = null) {
    const rankHeading = rank
        ? `<div class="popup-title">Rekomendasi #${rank}: ${escapeHtml(station.nama)}</div>`
        : `<div class="popup-title">${escapeHtml(station.nama)}</div>`;

    const distanceLine = station.jarak_rute_meter !== undefined
        ? `<div><b>Jarak Rute:</b> ${formatDistance(station.jarak_rute_meter)}</div>`
        : "";

    const district = getDistrictInfoForStation(station);
    let populationLines = "";
    if (district) {
        const ratioText = district.rasioAktual
            ? `1 : ${formatNumberId(district.rasioAktual)} jiwa`
            : `${formatNumberId(district.penduduk)} jiwa`;
        populationLines = `
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:6px 0;">
            <div><b>Kecamatan:</b> ${escapeHtml(district.nama)} (${escapeHtml(district.wilayah)})</div>
            <div><b>Populasi / Kepadatan:</b> ${formatNumberId(district.penduduk)} jiwa (${formatNumberId(district.kepadatan)} /km²)</div>
            <div><b>Beban Layanan Wilayah:</b> ${escapeHtml(ratioText)}</div>
            <div><b>Status Pemetaan:</b> ${escapeHtml(district.statusLabel)}</div>
        `;
    }

    const scoreLine = station.skor_terpadu !== undefined && rankingModeInput.value === "population_weighted"
        ? `<div><b>Skor Terpadu (Jarak+Populasi):</b> ${station.skor_terpadu} / 100</div>`
        : "";

    return `
        <div class="popup-content">
            ${rankHeading}
            <div class="popup-meta">
                <div><b>Alamat:</b> ${escapeHtml(station.alamat || "Surabaya")}</div>
                ${distanceLine}
                ${scoreLine}
                <div><b>Operator:</b> ${escapeHtml(station.operator || "-")}</div>
                <div><b>Daya:</b> ${escapeHtml(formatPower(station.daya_kw))}</div>
                <div><b>Konektor:</b> ${escapeHtml(station.konektor || "-")}</div>
                <div><b>Akses:</b> ${escapeHtml(station.akses || "Publik")}</div>
                ${populationLines}
                <div><small>OCM ID: ${escapeHtml(station.ocm_id)}</small></div>
            </div>
        </div>
    `;
}


// ==========================================
// 4. LEGENDA DINAMIS PETA GIS
// ==========================================

const gisLegendControl = L.control({ position: "bottomright" });

gisLegendControl.onAdd = function () {
    const div = L.DomUtil.create("div", "gis-legend");
    div.id = "gisLegendContent";
    L.DomEvent.disableClickPropagation(div);
    return div;
};

gisLegendControl.addTo(map);

function getRegionOpacityScale() {
    const counts = currentAnalysis.regionSummary.map(region => region.spklu);
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    const opacity = count => {
        if (min === max) return max === 0 ? REGION_MIN_OPACITY : 0.43;
        return REGION_MIN_OPACITY + (REGION_MAX_OPACITY - REGION_MIN_OPACITY) * (count - min) / (max - min);
    };
    return { min, max, opacity };
}

function buildRegionLegend() {
    const heading = "<h4>Jumlah SPKLU per Wilayah</h4>";
    if (stationDataStatus !== "ready" || !currentAnalysis) {
        return `${heading}<div>${stationDataStatus === "loading" ? "Memuat data SPKLU…" : "Data SPKLU belum tersedia"}</div>`;
    }

    const { min, max, opacity } = getRegionOpacityScale();
    if (min === max) {
        return `${heading}<div class="legend-item"><span class="legend-swatch" style="background:${REGION_FILL_COLOR};opacity:${opacity(min)}"></span> ${formatNumberId(min)} SPKLU di tiap wilayah</div>`;
    }

    const stops = [min, max].map(count =>
        `color-mix(in srgb, ${REGION_FILL_COLOR} ${opacity(count) * 100}%, transparent)`
    );
    return `
        ${heading}
        <div class="legend-scale" style="background:linear-gradient(to right, ${stops.join(", ")});"></div>
        <div class="legend-scale-labels"><span>${formatNumberId(min)} SPKLU</span><span>${formatNumberId(max)} SPKLU</span></div>
    `;
}

function getPopulationZoneScale(mode, highDensityThreshold) {
    if (mode === "density") {
        return {
            title: "Kepadatan Penduduk",
            field: "kepadatan",
            unit: "jiwa/km²",
            thresholds: [
                Math.ceil(highDensityThreshold * 35 / 100),
                Math.ceil(highDensityThreshold * 65 / 100),
                Math.ceil(highDensityThreshold)
            ],
            colors: DENSITY_COLORS
        };
    }
    return {
        title: "Jumlah Populasi",
        field: "penduduk",
        unit: "jiwa",
        thresholds: [65000, 100000, 150000],
        colors: POPULATION_COLORS
    };
}

function buildPopulationZoneLegend({ title, unit, thresholds, colors }) {
    const swatches = colors.map((color, index) => {
        const lower = thresholds[index - 1];
        const upper = thresholds[index];
        let range;
        if (lower === undefined) {
            range = `&lt; ${formatNumberId(upper)}`;
        } else if (upper === undefined) {
            range = `&ge; ${formatNumberId(lower)}`;
        } else {
            range = `${formatNumberId(lower)}–${formatNumberId(upper - 1)}`;
        }
        return `<div class="legend-item"><span class="legend-swatch" style="background:${color};"></span> ${range} ${unit}</div>`;
    }).join("");
    return `<h4>${title}</h4>${swatches}`;
}

function updateMapLegend() {
    const container = document.getElementById("gisLegendContent");
    if (!container) return;

    const mode = mapVisualModeSelect.value;
    const radiusKm = currentAnalysis ? currentAnalysis.standards.serviceRadiusKm : 3.0;
    const highDensity = currentAnalysis ? currentAnalysis.standards.highDensityThreshold : 12000;

    let itemsHtml = "";
    if (!toggleDistrictLayer.checked) {
        itemsHtml = "";
    } else if (mode === "stations") {
        itemsHtml = buildRegionLegend();
    } else if (mode === "status") {
        const swatches = stationDataStatus === "ready"
            ? Object.values(SUFFICIENCY_LEVELS).map(({ color, label }) =>
                `<div class="legend-item"><span class="legend-swatch" style="background:${color};"></span> ${label}</div>`
            ).join("")
            : `<div class="legend-item"><span class="legend-swatch" style="background:${UNAVAILABLE_ZONE_COLOR};"></span> ${stationDataStatus === "loading" ? "Memuat data SPKLU…" : "Data SPKLU belum tersedia"}</div>`;
        itemsHtml = `
            <h4>Kecukupan SPKLU</h4>
            ${swatches}
        `;
    } else {
        itemsHtml = buildPopulationZoneLegend(getPopulationZoneScale(mode, highDensity));
    }

    const layerItems = [
        toggleStationsLayer.checked && '<div class="legend-item"><span class="legend-swatch circle" style="background:#475569;"></span> Titik SPKLU Eksisting</div>',
        toggleBufferLayer.checked && `<div class="legend-item"><span class="legend-swatch dashed"></span> Buffer Layanan (${formatDecimalId(radiusKm, 1)} km)</div>`,
        togglePriorityLayer.checked && '<div class="legend-item"><span class="legend-swatch circle" style="background:#dc2626;"></span> Prioritas SPKLU Baru</div>'
    ].filter(Boolean).join("");

    const divider = itemsHtml && layerItems ? '<hr class="legend-divider">' : "";
    container.innerHTML = itemsHtml + divider + (layerItems ? `<div class="legend-layer-items">${layerItems}</div>` : "");
    container.classList.toggle("gis-legend-regional", mode === "stations" && toggleDistrictLayer.checked);
    container.hidden = !itemsHtml && !layerItems;
}


// ==========================================
// 5. LAYER POPULASI, BUFFER STANDAR & PRIORITAS
// ==========================================

function getDistrictFillColor(district, populationScale) {
    if (populationScale) {
        const { field, thresholds, colors } = populationScale;
        const band = thresholds.findIndex(threshold => district[field] < threshold);
        return colors[band === -1 ? thresholds.length : band];
    }

    return stationDataStatus === "ready"
        ? SUFFICIENCY_LEVELS[district.statusKey].color
        : UNAVAILABLE_ZONE_COLOR;
}

function buildDistrictPopupHtml(district, clickedLatLng = null) {
    const targetLat = clickedLatLng ? Number(clickedLatLng.lat.toFixed(6)) : district.lat;
    const targetLng = clickedLatLng ? Number(clickedLatLng.lng.toFixed(6)) : district.lng;
    const ratioLabel = district.rasioAktual
        ? `1 : ${formatNumberId(district.rasioAktual)} jiwa`
        : "Belum ada SPKLU (Defisit Penuh)";
    const nearestText = district.nearestSpkluKm !== null
        ? `${formatDecimalId(district.nearestSpkluKm, 2)} km (${district.tercakupRadius ? "Tercakup" : "Di luar radius"})`
        : "Belum ada data SPKLU";

    return `
        <div class="popup-content">
            <div class="popup-title">Kecamatan ${escapeHtml(district.nama)}</div>
            <div class="popup-meta">
                <div><b>Wilayah:</b> ${escapeHtml(district.wilayah)}</div>
                <div><b>Populasi:</b> ${formatNumberId(district.penduduk)} jiwa</div>
                <div><b>Luas / Kepadatan:</b> ${formatDecimalId(district.luas_km2, 2)} km² (${formatNumberId(district.kepadatan)} jiwa/km²)</div>
                <hr style="border:none;border-top:1px solid #e2e8f0;margin:6px 0;">
                <div><b>SPKLU Eksisting:</b> ${district.spkluCount} unit</div>
                <div><b>Kebutuhan Standar:</b> ${district.spkluIdeal} unit (Selisih: ${district.selisih >= 0 ? "+" + district.selisih : district.selisih})</div>
                <div><b>Beban Populasi/SPKLU:</b> ${escapeHtml(ratioLabel)}</div>
                <div><b>SPKLU Terdekat:</b> ${escapeHtml(nearestText)}</div>
                <div><b>Skor Prioritas GIS:</b> <b>${district.skorPrioritas} / 100</b></div>
                <div><b>Status Pemetaan:</b> <b>${escapeHtml(district.statusLabel)}</b></div>
                <button
                    type="button"
                    class="popup-action-btn"
                    data-origin-lat="${targetLat}"
                    data-origin-lng="${targetLng}"
                    data-origin-label="Kec. ${escapeHtml(district.nama)}, Surabaya"
                >
                    Jadikan Lokasi Asal Pencarian
                </button>
            </div>
        </div>
    `;
}

function renderStationMarkers(stations) {
    allStationsLayer.clearLayers();

    stations.forEach(station => {
        const lat = Number(station.latitude);
        const lng = Number(station.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        const marker = L.circleMarker([lat, lng], {
            radius: 6,
            color: "#1e293b",
            fillColor: "#64748b",
            fillOpacity: 0.9,
            weight: 1.5
        }).addTo(allStationsLayer);

        marker.bindPopup(() => buildStationPopupHtml(station));
    });
}

function renderMapRegionSummary(region) {
    const name = region ? region.wilayah : "Semua wilayah";
    const count = region ? region.spklu : currentAnalysis.summary.totalSpkluEksisting;
    const status = {
        loading: "Memuat data SPKLU…",
        unavailable: "Data SPKLU belum tersedia",
        ready: `${formatNumberId(count)} SPKLU${isUsingSampleStations ? " (data sampel)" : ""}`
    }[stationDataStatus];
    const boundaryNote = districtBoundaryLoadFailed ? " · Zona kecamatan ditampilkan sebagai perkiraan" : "";
    mapRegionSummary.textContent = `${name} · ${status}${boundaryNote}`;
}

function renderPopulationMapLayers() {
    if (!currentAnalysis) return;

    districtPopulationLayer.clearLayers();
    serviceBufferLayer.clearLayers();
    priorityZoneLayer.clearLayers();
    districtLayersById.clear();

    const mode = mapVisualModeSelect.value;
    const showRegionCounts = mode === "stations";
    const { serviceRadiusKm, highDensityThreshold } = currentAnalysis.standards;
    const populationScale = mode === "density" || mode === "population"
        ? getPopulationZoneScale(mode, highDensityThreshold)
        : null;
    const selectedRegion = mapRegionSelect.value;
    const isVisible = district => selectedRegion === "all" || district.wilayah === selectedRegion;
    const regionByName = new Map(currentAnalysis.regionSummary.map(region => [region.wilayah, region]));
    const { opacity } = getRegionOpacityScale();
    const stations = selectedRegion === "all"
        ? cachedStations
        : cachedStations.filter(station => getDistrictInfoForStation(station)?.wilayah === selectedRegion);

    if (bufferRadiusChipLabel) {
        bufferRadiusChipLabel.textContent = formatDecimalId(serviceRadiusKm, 1);
    }

    // Tiap kecamatan memakai opacity yang sama dengan wilayah induknya.
    currentAnalysis.districts.filter(isVisible).forEach(district => {
        const region = regionByName.get(district.wilayah);
        const fillColor = showRegionCounts ? REGION_FILL_COLOR : getDistrictFillColor(district, populationScale);
        const style = {
            pane: "districtZones",
            color: showRegionCounts ? fillColor : "#64748b",
            weight: showRegionCounts ? 1 : 1.5,
            opacity: showRegionCounts ? 0.6 : 0.85,
            fillColor,
            fillOpacity: showRegionCounts ? opacity(region.spklu) : 1,
            bubblingMouseEvents: false
        };
        const geometry = districtBoundaries?.get(district.id);
        const zone = geometry
            ? L.polygon(L.GeoJSON.coordsToLatLngs(geometry.coordinates, geometry.type === "MultiPolygon" ? 2 : 1), style)
            : L.circle([district.lat, district.lng], { ...style, radius: district.areaRadiusMeters });
        zone.addTo(districtPopulationLayer);

        const stationCountsAvailable = stationDataStatus === "ready";
        const regionTooltip = showRegionCounts
            ? `<b>${escapeHtml(region.wilayah)}</b><br>${stationCountsAvailable ? `${formatNumberId(region.spklu)} SPKLU di wilayah ini` : "Data SPKLU belum tersedia"}<br>`
            : "";
        zone.bindTooltip(
            regionTooltip +
            `<b>Kec. ${escapeHtml(district.nama)}</b><br>` +
            `${formatNumberId(district.penduduk)} jiwa • ${formatNumberId(district.kepadatan)}/km²` +
            (stationCountsAvailable ? `<br>SPKLU: ${district.spkluCount}/${district.spkluIdeal} (${escapeHtml(district.statusLabel)})` : ""),
            { direction: "top", sticky: true }
        );

        zone.on("click", event => {
            const popupHtml = buildDistrictPopupHtml(district, event.latlng);
            zone.bindPopup(popupHtml).openPopup(event.latlng);
        });

        districtLayersById.set(district.id, zone);
    });

    // 2. Layer Buffer Radius Layanan SPKLU
    const bufferMeters = serviceRadiusKm * 1000;
    stations.forEach(station => {
        const lat = Number(station.latitude);
        const lng = Number(station.longitude);
        if (isNaN(lat) || isNaN(lng)) return;

        L.circle([lat, lng], {
            pane: "serviceBuffers",
            radius: bufferMeters,
            color: "#2563eb",
            weight: 1.3,
            dashArray: "5, 5",
            opacity: showRegionCounts ? 0.35 : 0.65,
            fillColor: "#3b82f6",
            fillOpacity: showRegionCounts ? 0 : 0.08,
            interactive: false
        }).addTo(serviceBufferLayer);
    });

    // 3. Layer Top 5 Titik Prioritas Pembangunan SPKLU Baru
    currentAnalysis.topPriorityDistricts.forEach((district, index) => {
        if (!isVisible(district)) return;
        const rank = index + 1;
        const icon = L.divIcon({
            className: "priority-div-icon",
            html: `<div class="priority-pin" title="Prioritas #${rank}: Kec. ${escapeHtml(district.nama)}">P${rank}</div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13]
        });

        const marker = L.marker([district.lat, district.lng], { icon }).addTo(priorityZoneLayer);
        marker.bindPopup(() => buildDistrictPopupHtml(district));
    });

    renderStationMarkers(stations);
    renderMapRegionSummary(regionByName.get(selectedRegion));
    syncMapLayerVisibility();
}

function syncMapLayerVisibility() {
    const syncLayer = (checkbox, layer) => {
        if (!checkbox) return;
        if (checkbox.checked) {
            if (!map.hasLayer(layer)) map.addLayer(layer);
        } else {
            if (map.hasLayer(layer)) map.removeLayer(layer);
        }
    };

    syncLayer(toggleDistrictLayer, districtPopulationLayer);
    syncLayer(toggleBufferLayer, serviceBufferLayer);
    syncLayer(togglePriorityLayer, priorityZoneLayer);
    syncLayer(toggleStationsLayer, allStationsLayer);
    updateMapLegend();
}

// Delegasi event klik tombol "Jadikan Lokasi Asal Pencarian" di dalam popup Leaflet
document.addEventListener("click", event => {
    const btn = event.target.closest(".popup-action-btn");
    if (!btn) return;
    const lat = Number(btn.dataset.originLat);
    const lng = Number(btn.dataset.originLng);
    const label = btn.dataset.originLabel || `Titik Peta (${lat}, ${lng})`;
    if (!isNaN(lat) && !isNaN(lng)) {
        map.closePopup();
        setOriginLocation(lat, lng, label, false);
    }
});


// ==========================================
// 6. DASHBOARD ANALISIS POPULASI & TABEL 31 KECAMATAN
// ==========================================

function getActiveStandardOptions() {
    return {
        populationPerSpklu: Number(stdPopRatioInput.value) || 50000,
        serviceRadiusKm: Number(stdServiceRadiusInput.value) || 3.0,
        highDensityThreshold: Number(stdHighDensityInput.value) || 12000
    };
}

function updateStandardControlLabels() {
    const opts = getActiveStandardOptions();
    stdPopRatioValue.textContent = `1 : ${formatNumberId(opts.populationPerSpklu)} jiwa`;
    stdServiceRadiusValue.textContent = `${formatDecimalId(opts.serviceRadiusKm, 1)} km`;
    stdHighDensityValue.textContent = `${formatNumberId(opts.highDensityThreshold)} jiwa/km²`;
}

function renderKpiSummary(analysis) {
    const { summary, standards } = analysis;

    document.getElementById("kpiTotalPopulation").textContent =
        `${formatNumberId(summary.totalPenduduk)} jiwa`;
    document.getElementById("kpiCityDensity").textContent =
        `Luas ${formatDecimalId(summary.totalLuas, 2)} km² • Kepadatan ${formatNumberId(summary.kepadatanKota)} jiwa/km²`;

    document.getElementById("kpiIdealVsExisting").textContent =
        `${summary.totalSpkluEksisting} / ${summary.totalSpkluIdeal} unit`;
    document.getElementById("kpiCityRatio").textContent = summary.rasioKota
        ? `Rasio aktual 1 : ${formatNumberId(summary.rasioKota)} (Defisit kec.: ${summary.totalDefisitKota} unit)`
        : `Belum ada SPKLU aktif (Kebutuhan standar: ${summary.totalSpkluIdeal} unit)`;

    document.getElementById("kpiPopulationCoverage").textContent =
        `${formatDecimalId(summary.persenCakupanPopulasi, 1)}%`;
    document.getElementById("kpiStatusBreakdown").textContent =
        `Radius ${formatDecimalId(standards.serviceRadiusKm, 1)} km • Defisit: ${summary.countDefisit} | Penguatan: ${summary.countCukup} | Terpenuhi: ${summary.countTerpenuhi}`;

    document.getElementById("kpiCorrelation").textContent =
        `r = ${summary.korelasiPopulasi >= 0 ? "+" : ""}${summary.korelasiPopulasi.toFixed(2)}`;
    document.getElementById("kpiCorrelationNote").textContent =
        `${summary.interpretasiKorelasi.label} — ${summary.interpretasiKorelasi.detail}`;
}

function renderRegionChart(regionSummary) {
    const container = document.getElementById("regionChartContainer");
    if (!container) return;

    const maxUnits = Math.max(
        1,
        ...regionSummary.map(r => Math.max(r.spklu, r.ideal))
    );

    container.innerHTML = regionSummary
        .map(region => {
            const existingPct = Math.round((region.spklu / maxUnits) * 100);
            const idealPct = Math.round((region.ideal / maxUnits) * 100);

            return `
                <div class="region-row">
                    <div class="region-row-top">
                        <strong>${escapeHtml(region.wilayah)} (${region.jumlahKecamatan} Kec.)</strong>
                        <span class="region-row-meta">
                            ${formatNumberId(region.penduduk)} jiwa • ${formatNumberId(region.kepadatan)}/km²
                        </span>
                    </div>
                    <div class="region-bars">
                        <div class="bar-track-wrap">
                            <span class="bar-label-col">Eksisting</span>
                            <div class="bar-track">
                                <div class="bar-fill existing" style="width: ${existingPct}%"></div>
                            </div>
                            <span class="bar-val-col">${region.spklu} unit</span>
                        </div>
                        <div class="bar-track-wrap">
                            <span class="bar-label-col">Standar</span>
                            <div class="bar-track">
                                <div class="bar-fill ideal" style="width: ${idealPct}%"></div>
                            </div>
                            <span class="bar-val-col">${region.ideal} unit</span>
                        </div>
                    </div>
                </div>
            `;
        })
        .join("");
}

function renderPriorityDistrictList(topDistricts) {
    const container = document.getElementById("priorityDistrictList");
    if (!container) return;

    if (!topDistricts || topDistricts.length === 0) {
        container.innerHTML = `<p class="card-subtitle">Seluruh kecamatan telah memenuhi standar pemetaan saat ini.</p>`;
        return;
    }

    container.innerHTML = "";

    topDistricts.forEach((district, idx) => {
        const item = document.createElement("div");
        item.className = "priority-item";
        item.innerHTML = `
            <div class="priority-left">
                <span class="priority-rank-badge">P${idx + 1}</span>
                <div class="priority-info">
                    <strong>Kec. ${escapeHtml(district.nama)} (${escapeHtml(district.wilayah)})</strong>
                    <small>
                        ${formatNumberId(district.penduduk)} jiwa • ${formatNumberId(district.kepadatan)}/km² •
                        Eksisting ${district.spkluCount} vs Ideal ${district.spkluIdeal} unit
                    </small>
                </div>
            </div>
            <div class="priority-right">
                <span class="priority-score">${district.skorPrioritas}/100</span>
                <small>Kurang ${district.defisitCount} unit</small>
            </div>
        `;

        item.addEventListener("click", () => {
            focusDistrictOnMap(district.id);
        });

        container.appendChild(item);
    });
}

function renderDistrictTable() {
    const tbody = document.getElementById("districtTableBody");
    if (!tbody || !currentAnalysis) return;

    const query = (districtSearchInput.value || "").trim().toLowerCase();
    const regionVal = regionFilterSelect.value;
    const statusVal = statusFilterSelect.value;
    const sortVal = districtSortSelect.value;

    let rows = currentAnalysis.districts.filter(d => {
        const matchQuery =
            !query ||
            d.nama.toLowerCase().includes(query) ||
            d.wilayah.toLowerCase().includes(query);
        const matchRegion = regionVal === "all" || d.wilayah === regionVal;
        const matchStatus = statusVal === "all" || d.statusKey === statusVal;
        return matchQuery && matchRegion && matchStatus;
    });

    rows = [...rows].sort((a, b) => {
        switch (sortVal) {
            case "pop_desc":
                return b.penduduk - a.penduduk;
            case "density_desc":
                return b.kepadatan - a.kepadatan;
            case "deficit_desc":
                return b.defisitCount - a.defisitCount || b.penduduk - a.penduduk;
            case "name_asc":
                return a.nama.localeCompare(b.nama, "id");
            case "priority_desc":
            default:
                return b.skorPrioritas - a.skorPrioritas || b.penduduk - a.penduduk;
        }
    });

    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="12" class="table-empty">Tidak ada kecamatan yang sesuai dengan filter.</td></tr>`;
        return;
    }

    tbody.innerHTML = "";

    rows.forEach(d => {
        const tr = document.createElement("tr");
        const gapClass = d.selisih < 0 ? "gap-negative" : "gap-positive";
        const gapText = d.selisih > 0 ? `+${d.selisih}` : String(d.selisih);
        const bebanText = d.rasioAktual !== null ? `1 : ${formatNumberId(d.rasioAktual)}` : "Kosong";
        const nearestText = d.nearestSpkluKm !== null ? `${formatDecimalId(d.nearestSpkluKm, 2)} km` : "-";
        const barColor =
            d.skorPrioritas >= 65 ? "#dc2626" : d.skorPrioritas >= 40 ? "#f59e0b" : "#16a34a";

        tr.innerHTML = `
            <td><strong>${escapeHtml(d.nama)}</strong></td>
            <td>${escapeHtml(d.wilayah)}</td>
            <td class="num">${formatNumberId(d.penduduk)}</td>
            <td class="num">${formatDecimalId(d.luas_km2, 2)}</td>
            <td class="num">${formatNumberId(d.kepadatan)}</td>
            <td class="num"><strong>${d.spkluCount}</strong></td>
            <td class="num">${d.spkluIdeal}</td>
            <td class="num ${gapClass}">${gapText}</td>
            <td class="num">${escapeHtml(bebanText)}</td>
            <td class="num">${escapeHtml(nearestText)}</td>
            <td class="num">
                <span class="priority-meter">
                    <span class="priority-meter-bar">
                        <span class="priority-meter-fill" style="width:${d.skorPrioritas}%;background:${barColor};"></span>
                    </span>
                    <strong>${d.skorPrioritas}</strong>
                </span>
            </td>
            <td><span class="status-pill status-${d.statusKey}">${escapeHtml(d.statusLabel)}</span></td>
        `;

        tr.addEventListener("click", () => {
            focusDistrictOnMap(d.id);
        });

        tbody.appendChild(tr);
    });
}

function focusDistrictOnMap(districtId) {
    const district = currentAnalysis?.districtById.get(districtId);
    if (!district) return;

    if (mapRegionSelect.value !== "all" && mapRegionSelect.value !== district.wilayah) {
        mapRegionSelect.value = district.wilayah;
        renderPopulationMapLayers();
    }

    const zone = districtLayersById.get(districtId);
    if (!zone) return;

    if (toggleDistrictLayer && !toggleDistrictLayer.checked) {
        toggleDistrictLayer.checked = true;
        syncMapLayerVisibility();
    }

    const mapSection = document.getElementById("petaSection");
    if (mapSection) {
        mapSection.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    map.setView([district.lat, district.lng], 13, { animate: true });

    setTimeout(() => {
        zone.bindPopup(buildDistrictPopupHtml(district)).openPopup();
    }, 300);
}

function refreshPopulationAnalysis() {
    if (!PopAnalysis) return;

    updateStandardControlLabels();
    const options = getActiveStandardOptions();
    currentAnalysis = PopAnalysis.analyzePopulationImpact(cachedStations, { ...options, districtBoundaries });

    renderKpiSummary(currentAnalysis);
    renderRegionChart(currentAnalysis.regionSummary);
    renderPriorityDistrictList(currentAnalysis.topPriorityDistricts);
    renderDistrictTable();
    renderPopulationMapLayers();

    // Jika sudah ada hasil rekomendasi rute, perbarui skor populasi & tampilan kartunya
    if (lastRecommendationPayload) {
        renderRecommendationsFromPayload(lastRecommendationPayload);
    }
}

function updateDataSourceBadge(mode, count) {
    if (!dataSourceBadge) return;
    dataSourceBadge.classList.remove("offline", "sample");

    if (mode === "backend") {
        dataSourceBadge.textContent = `Sumber SPKLU: API Backend (${count} titik)`;
    } else if (mode === "sample") {
        dataSourceBadge.classList.add("sample");
        dataSourceBadge.textContent = `Sumber SPKLU: Sampel Pratinjau Offline (${count} titik)`;
    } else {
        dataSourceBadge.classList.add("offline");
        dataSourceBadge.textContent = "Sumber SPKLU: Backend Belum Aktif (0 titik)";
    }
}


// ==========================================
// 7. MEMUAT SELURUH TITIK SPKLU PADA PETA AWAL
// ==========================================

function fitVisibleDistricts() {
    const bounds = districtPopulationLayer.getBounds();
    const fitBounds = mapRegionSelect.value === "all" || !bounds.isValid() ? cityBounds : bounds;
    map.fitBounds(fitBounds, { padding: [18, 18], maxZoom: 14, animate: false });
}

function updateCityMinZoom() {
    map.setMinZoom(map.getBoundsZoom(cityBounds, false, L.point(36, 36)));
}

async function loadCityBasemap() {
    try {
        const response = await fetch("data/surabaya-basemap.geojson");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { features } = await response.json();
        const city = features.find(feature => feature.properties.kind === "city");
        const land = L.geoJSON(city, {
            pane: "cityLand",
            interactive: false,
            stroke: false,
            fillColor: "#f8fafc",
            fillOpacity: 1
        }).addTo(map);

        cityGeometry = city.geometry;
        cityBounds = land.getBounds();
        map.setMaxBounds(cityBounds.pad(0.05));
        updateCityMinZoom();

        L.geoJSON(features.filter(feature => feature.geometry.type === "MultiLineString"), {
            pane: "cityRoads",
            interactive: false,
            style: feature => ({
                color: "#334f68",
                weight: feature.properties.kind === "arteri" ? 1.6 : 0.9,
                opacity: 0.26
            })
        }).addTo(map);

        // Tutup bagian buffer dan rute yang melewati batas administratif.
        const polygons = cityGeometry.type === "Polygon"
            ? [cityGeometry.coordinates]
            : cityGeometry.coordinates;
        const rings = polygons.flatMap(polygon => polygon.map(ring => L.GeoJSON.coordsToLatLngs(ring)));
        const exterior = cityBounds.pad(10);
        L.polygon([
            [exterior.getSouthWest(), exterior.getNorthWest(), exterior.getNorthEast(), exterior.getSouthEast()],
            ...rings
        ], {
            pane: "cityMask",
            interactive: false,
            stroke: false,
            fillColor: "var(--map-outside)",
            fillRule: "evenodd",
            fillOpacity: 1,
            smoothFactor: 0
        }).addTo(map);
        L.geoJSON(city, {
            pane: "cityMask",
            interactive: false,
            fill: false,
            color: "#718299",
            weight: 1.2,
            smoothFactor: 0
        }).addTo(map);

        if (!selectedLocation) fitVisibleDistricts();
    } catch (error) {
        console.warn("Belum dapat memuat peta dasar Surabaya:", error);
    }
}

async function loadDistrictBoundaries() {
    try {
        const response = await fetch("data/surabaya-districts.geojson");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { features } = await response.json();
        const geometries = new Map(features.map(feature => [feature.id, feature.geometry]));
        if (!PopAnalysis.SURABAYA_DISTRICTS.every(({ id }) =>
            ["Polygon", "MultiPolygon"].includes(geometries.get(id)?.type)
        )) {
            throw new Error("Poligon 31 kecamatan tidak lengkap");
        }
        districtBoundaries = geometries;
    } catch (error) {
        districtBoundaryLoadFailed = true;
        console.warn("Belum dapat memuat poligon kecamatan:", error);
    }

    refreshPopulationAnalysis();
    if (!selectedLocation) fitVisibleDistricts();
}

async function loadInitialStations() {
    try {
        const response = await fetch(`${API_BASE_URL}/stations`);
        if (!response.ok) {
            throw new Error("Server backend belum merespons");
        }

        const data = await response.json();
        stationDataStatus = "ready";
        isUsingSampleStations = false;
        cachedStations = data.spklu || [];
        document.getElementById("totalSpklu").textContent = data.total_spklu;

        if (sampleModeButton) {
            sampleModeButton.classList.add("hidden");
        }

        updateDataSourceBadge("backend", cachedStations.length);
        refreshPopulationAnalysis();
    } catch (error) {
        console.warn("Belum dapat memuat daftar awal SPKLU:", error);
        stationDataStatus = "unavailable";
        cachedStations = [];
        document.getElementById("totalSpklu").textContent = "0";
        updateDataSourceBadge("offline", 0);

        if (sampleModeButton) {
            sampleModeButton.classList.remove("hidden");
        }

        statusMessage.textContent =
            "Peringatan: Server backend (port 8000) belum aktif. Jalankan 'python3 backend/standalone_server.py' atau klik 'Muat Data Sampel SPKLU' untuk pratinjau analisis populasi.";

        // Tetap tampilkan peta populasi & analisis 31 kecamatan meski backend belum aktif
        refreshPopulationAnalysis();
    }
}

if (sampleModeButton) {
    sampleModeButton.addEventListener("click", () => {
        if (!PopAnalysis) return;
        stationDataStatus = "ready";
        isUsingSampleStations = true;
        cachedStations = PopAnalysis.SAMPLE_FALLBACK_STATIONS.slice();
        document.getElementById("totalSpklu").textContent = cachedStations.length;
        updateDataSourceBadge("sample", cachedStations.length);
        refreshPopulationAnalysis();

        statusMessage.textContent =
            `Mode pratinjau aktif dengan ${cachedStations.length} sampel titik SPKLU Surabaya untuk analisis populasi. Jalankan backend port 8000 untuk perhitungan rute jalan.`;
    });
}


// ==========================================
// 8. MENETAPKAN LOKASI ASAL (SEARCH / KLIK PETA / GPS)
// ==========================================

function isInSurabaya(latitude, longitude) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        !cityBounds.contains([latitude, longitude])) return false;

    const containsPoint = geometry => PopAnalysis.geometryContainsPoint(geometry, longitude, latitude);
    return cityGeometry
        ? containsPoint(cityGeometry)
        : Boolean(districtBoundaries && [...districtBoundaries.values()].some(containsPoint));
}

function setOriginLocation(latitude, longitude, label, panMap = true) {
    latitude = Number(latitude);
    longitude = Number(longitude);
    if (!isInSurabaya(latitude, longitude)) {
        statusMessage.textContent = cityGeometry || districtBoundaries
            ? "Pilih lokasi asal di dalam batas Kota Surabaya."
            : "Batas Kota Surabaya belum tersedia. Muat ulang halaman jika peta belum muncul.";
        return;
    }

    selectedLocation = {
        latitude,
        longitude,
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
        map.setView([selectedLocation.latitude, selectedLocation.longitude], 14);
    }
}

// Klik langsung pada peta untuk menentukan lokasi asal
map.on("click", event => {
    const lat = event.latlng.lat.toFixed(6);
    const lng = event.latlng.lng.toFixed(6);
    setOriginLocation(
        event.latlng.lat,
        event.latlng.lng,
        `Titik Peta (${lat}, ${lng})`,
        false
    );
});

// Gunakan lokasi saat ini (UPN Veteran Jawa Timur)
if (gpsButton) {
    gpsButton.addEventListener("click", () => {
        setOriginLocation(
            DEFAULT_USER_LOCATION.latitude,
            DEFAULT_USER_LOCATION.longitude,
            DEFAULT_USER_LOCATION.label,
            true
        );
    });
}


// ==========================================
// 9. AUTOCOMPLETE PENCARIAN ALAMAT (PHOTON API + LOKAL)
// ==========================================

async function searchLocations(query) {
    const params = new URLSearchParams({
        q: query,
        limit: 6,
        bbox: cityBounds.toBBoxString()
    });

    const url = `https://photon.komoot.io/api/?${params.toString()}`;

    try {
        suggestions.innerHTML =
            '<div class="suggestion-item">Mencari lokasi...</div>';

        suggestions.style.display = "block";

        const qLower = query.toLowerCase();

        // Pencarian lokal pada daftar 31 Kecamatan Surabaya
        const districtMatches = (PopAnalysis ? PopAnalysis.SURABAYA_DISTRICTS : [])
            .filter(d => d.nama.toLowerCase().includes(qLower) || d.wilayah.toLowerCase().includes(qLower))
            .slice(0, 3)
            .map(d => ({
                geometry: { coordinates: [d.lng, d.lat] },
                properties: {
                    name: `Kecamatan ${d.nama}`,
                    street: `${d.wilayah} (${formatNumberId(d.penduduk)} jiwa)`,
                    city: "Surabaya"
                }
            }));

        // Pencarian lokal pada daftar SPKLU di Surabaya sebagai pelengkap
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

        const combined = [...apiFeatures, ...districtMatches, ...localMatches].filter(feature => {
            const [longitude, latitude] = feature.geometry?.coordinates || [];
            return isInSurabaya(Number(latitude), Number(longitude));
        });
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
// 10. MENAMPILKAN SARAN LOKASI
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
// 11. EVENT INPUT AUTOCOMPLETE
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
// 12. MENAMPILKAN RINGKASAN & SOROT REKOMENDASI
// ==========================================

function displaySummary(summary) {
    document.getElementById("totalSpklu").textContent =
        summary.total_spklu;

    document.getElementById("reachableSpklu").textContent =
        summary.dapat_dijangkau;

    document.getElementById("unreachableSpklu").textContent =
        summary.tidak_dapat_dijangkau;
}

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
// 13. MENAMPILKAN DAFTAR REKOMENDASI (TERINTEGRASI FAKTOR POPULASI)
// ==========================================

function updateRankingModeUI() {
    const mode = rankingModeInput.value;
    const popWeightPct = Number(populationWeightRange.value) || 35;
    populationWeightLabel.textContent = `${popWeightPct}%`;
    distanceWeightLabel.textContent = `${100 - popWeightPct}%`;

    if (mode === "population_weighted") {
        populationWeightControl.classList.remove("hidden");
        rankingModeBadge.textContent = `Mode: Terpadu (Jarak ${100 - popWeightPct}% + Populasi ${popWeightPct}%)`;
    } else {
        populationWeightControl.classList.add("hidden");
        rankingModeBadge.textContent = "Mode: Jarak Rute Terdekat";
    }
}

function displayRecommendations(recommendations) {
    const container = document.getElementById("recommendationList");
    const mode = rankingModeInput.value;

    container.innerHTML = "";

    if (recommendations.length === 0) {
        container.textContent =
            "Tidak ada SPKLU yang dapat dijangkau.";
        return;
    }

    recommendations.forEach(item => {
        const displayRank = item.peringkat_tampil || item.peringkat;
        const card = document.createElement("div");
        card.className = "recommendation-card";
        card.dataset.rank = displayRank;

        const color = ROUTE_COLORS[(displayRank - 1) % ROUTE_COLORS.length];

        const info = document.createElement("div");
        info.className = "recommendation-info";

        // Header kartu: badge nomor peringkat (.rank) + nama SPKLU
        const header = document.createElement("div");
        header.className = "recommendation-header";

        const rankBadge = document.createElement("span");
        rankBadge.className = "rank";
        rankBadge.style.backgroundColor = `${color}20`;
        rankBadge.style.color = color;
        rankBadge.textContent = displayRank;

        const title = document.createElement("h3");
        title.textContent = item.nama;

        header.appendChild(rankBadge);
        header.appendChild(title);

        // Alamat SPKLU
        const address = document.createElement("p");
        address.className = "recommendation-address";
        address.textContent = item.alamat || "Surabaya";

        // Badge atribut SPKLU + Atribut Pengaruh Populasi
        const badges = document.createElement("div");
        badges.className = "recommendation-badges";

        const addBadge = (className, text) => {
            const el = document.createElement("span");
            el.className = `badge ${className}`;
            el.textContent = text;
            badges.appendChild(el);
        };

        addBadge("badge-operator", `Operator: ${item.operator || "-"}`);
        addBadge("badge-power", `Daya: ${formatPower(item.daya_kw)}`);
        addBadge("badge-connector", `Konektor: ${item.konektor || "-"}`);
        addBadge("badge-access", `Akses: ${item.akses || "Publik"}`);

        if (item.populasi_info) {
            const p = item.populasi_info;
            addBadge(
                "badge-district",
                `Kec. ${p.kecamatan} (${formatNumberId(p.kepadatan)} jiwa/km²)`
            );
            addBadge(
                `badge-${p.beban_class}`,
                `Beban 1:${formatNumberId(p.beban_penduduk)} • ${p.kategori_beban}`
            );
        }

        addBadge("", `OCM ID: ${item.ocm_id}`);

        info.appendChild(header);
        info.appendChild(address);
        info.appendChild(badges);

        // Kolom jarak rute & skor terpadu
        const distance = document.createElement("div");
        distance.className = "recommendation-distance";
        distance.style.color = color;

        const scoreHtml =
            mode === "population_weighted" && item.skor_terpadu !== undefined
                ? `<span class="recommendation-score-pill">Skor Terpadu: ${item.skor_terpadu}/100</span>`
                : "";

        const origRankHint =
            mode === "population_weighted" && item.peringkat_jarak !== displayRank
                ? `<small>Peringkat jarak murni: #${item.peringkat_jarak}</small>`
                : "";

        distance.innerHTML = `
            ${escapeHtml(formatDistance(item.jarak_rute_meter))}
            ${scoreHtml}
            ${origRankHint}
            <small>Klik untuk lihat rute</small>
        `;

        card.appendChild(info);
        card.appendChild(distance);

        card.addEventListener("click", () => {
            focusRecommendation(displayRank);
        });

        container.appendChild(card);
    });
}


// ==========================================
// 14. MENAMPILKAN RUTE DAN MARKER AKURAT
// ==========================================

function displayRoutes(featureCollection, rankedRecommendations, latitude, longitude) {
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

    // Peta berdasarkan peringkat asli dari backend (feature.properties.Peringkat)
    const recByOriginalRank = new Map(
        (rankedRecommendations || []).map(item => [item.peringkat_jarak || item.peringkat, item])
    );

    featureCollection.features.forEach(feature => {
        const origRank = feature.properties.Peringkat;
        const recItem = recByOriginalRank.get(origRank) || {
            peringkat: origRank,
            peringkat_tampil: origRank,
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

        const displayRank = recItem.peringkat_tampil || origRank;
        const color = ROUTE_COLORS[(displayRank - 1) % ROUTE_COLORS.length];

        const popupHtml = buildStationPopupHtml(recItem, displayRank);

        const route = L.geoJSON(feature, {
            style: {
                color: color,
                weight: 5,
                opacity: 0.85
            }
        }).addTo(routeLayer);

        route.bindPopup(popupHtml);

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
            interactiveLayersByRank.set(displayRank, {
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

function renderRecommendationsFromPayload(payload) {
    const { data, latitude, longitude } = payload;
    const mode = rankingModeInput.value;
    const popWeight = (Number(populationWeightRange.value) || 35) / 100;

    const rankedRecommendations = PopAnalysis
        ? PopAnalysis.enrichAndRankRecommendations(
              data.rekomendasi || [],
              currentAnalysis,
              mode,
              popWeight
          )
        : (data.rekomendasi || []);

    displaySummary(data.ringkasan);
    displayRecommendations(rankedRecommendations);
    displayRoutes(data.rute, rankedRecommendations, latitude, longitude);
}


// ==========================================
// 15. MENGAMBIL REKOMENDASI DARI FASTAPI
// ==========================================

async function fetchRecommendations(latitude, longitude, limit) {
    const url =
        `${API_BASE_URL}/recommendations` +
        `?latitude=${latitude}` +
        `&longitude=${longitude}` +
        `&limit=${limit}`;

    const response = await fetch(url);

    if (!response.ok) {
        let errorMessage = "Gagal mengambil data API.";
        try {
            const errorData = await response.json();
            if (errorData && errorData.detail) {
                errorMessage = errorData.detail;
            }
        } catch (_) {
            // Abaikan error parsing JSON saat response gagal
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

async function fetchRecommendationsWithFallback(latitude, longitude, limit) {
    const initialData = await fetchRecommendations(latitude, longitude, limit);

    if (
        (initialData.rekomendasi && initialData.rekomendasi.length > 0) ||
        !initialData.ringkasan ||
        initialData.ringkasan.total_spklu === 0
    ) {
        return { data: initialData, adjusted: false };
    }

    statusMessage.textContent =
        "Titik asal berada di ruas jalan terputus/buntu, menyesuaikan ke ruas jalan utama terdekat...";

    for (const [dLat, dLng] of ROAD_SNAP_OFFSETS) {
        const candidateLat = Number((latitude + dLat).toFixed(6));
        const candidateLng = Number((longitude + dLng).toFixed(6));

        try {
            const candidateData = await fetchRecommendations(
                candidateLat,
                candidateLng,
                limit
            );

            if (candidateData.rekomendasi && candidateData.rekomendasi.length > 0) {
                return { data: candidateData, adjusted: true };
            }
        } catch (_) {
            // Lanjut ke kandidat titik berikutnya
        }
    }

    return { data: initialData, adjusted: false };
}

async function searchRecommendations() {
    if (!selectedLocation) {
        const query = locationInput.value.trim();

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
        "Sedang menghitung rekomendasi SPKLU & analisis beban populasi...";

    try {
        const { data, adjusted } = await fetchRecommendationsWithFallback(
            latitude,
            longitude,
            limit
        );

        lastRecommendationPayload = { data, latitude, longitude, adjusted };
        renderRecommendationsFromPayload(lastRecommendationPayload);

        if (data.rekomendasi.length > 0) {
            const note = adjusted
                ? " (disesuaikan ke ruas jalan utama terdekat)"
                : "";
            const modeNote = rankingModeInput.value === "population_weighted"
                ? " dengan skor terpadu jarak & faktor populasi"
                : "";
            statusMessage.textContent =
                `Berhasil mendapatkan ${data.rekomendasi.length} rekomendasi SPKLU${modeNote} dari ${selectedLocation.label}${note}.`;
        } else {
            statusMessage.textContent =
                `Tidak ditemukan rute yang terhubung dari ${selectedLocation.label}. Coba klik titik jalan raya terdekat di peta atau periksa graf jalan pada backend.`;
        }

    } catch (error) {
        console.error("Kesalahan:", error);

        statusMessage.textContent =
            "Gagal mengambil rekomendasi rute (pastikan server backend port 8000 aktif): " + error.message;

    } finally {
        searchButton.disabled = false;
        searchButton.textContent = "Cari Rekomendasi";
    }
}


// ==========================================
// 16. EVENT LISTENERS & INISIALISASI
// ==========================================

searchButton.disabled = true;

searchButton.addEventListener("click", searchRecommendations);

limitInput.addEventListener("change", () => {
    if (selectedLocation) {
        searchRecommendations();
    }
});

// Metode pemeringkatan & slider bobot populasi
rankingModeInput.addEventListener("change", () => {
    updateRankingModeUI();
    if (lastRecommendationPayload) {
        renderRecommendationsFromPayload(lastRecommendationPayload);
    }
});

populationWeightRange.addEventListener("input", () => {
    updateRankingModeUI();
    if (lastRecommendationPayload) {
        renderRecommendationsFromPayload(lastRecommendationPayload);
    }
});

// Kontrol Layer Peta GIS
[toggleDistrictLayer, toggleBufferLayer, togglePriorityLayer, toggleStationsLayer].forEach(el => {
    if (el) {
        el.addEventListener("change", syncMapLayerVisibility);
    }
});

mapVisualModeSelect.addEventListener("change", renderPopulationMapLayers);
mapRegionSelect.addEventListener("change", () => {
    map.closePopup();
    renderPopulationMapLayers();
    fitVisibleDistricts();
});

// Preset & Slider Standar Pemetaan
function applyStandardPreset(presetKey) {
    if (!PopAnalysis || !PopAnalysis.STANDARD_PRESETS[presetKey]) return;
    const preset = PopAnalysis.STANDARD_PRESETS[presetKey];
    stdPopRatioInput.value = preset.populationPerSpklu;
    stdServiceRadiusInput.value = preset.serviceRadiusKm;
    stdHighDensityInput.value = preset.highDensityThreshold;
    standardPresetDesc.textContent = preset.description;
    refreshPopulationAnalysis();
}

standardPresetSelect.addEventListener("change", () => {
    const key = standardPresetSelect.value;
    if (key === "custom") {
        standardPresetDesc.textContent =
            "Mode kustom: Sesuaikan rasio penduduk, radius layanan, dan ambang kepadatan sesuai kebutuhan simulasi standar pemetaan.";
        return;
    }
    applyStandardPreset(key);
});

[stdPopRatioInput, stdServiceRadiusInput, stdHighDensityInput].forEach(slider => {
    slider.addEventListener("input", () => {
        standardPresetSelect.value = "custom";
        standardPresetDesc.textContent =
            "Mode kustom: Parameter standar pemetaan diubah secara manual secara real-time.";
        refreshPopulationAnalysis();
    });
});

// Filter & Sorting Tabel 31 Kecamatan
[districtSearchInput, regionFilterSelect, statusFilterSelect, districtSortSelect].forEach(ctrl => {
    const evt = ctrl.tagName === "INPUT" ? "input" : "change";
    ctrl.addEventListener(evt, renderDistrictTable);
});

// Ekspor CSV Analisis 31 Kecamatan
if (exportCsvButton) {
    exportCsvButton.addEventListener("click", () => {
        if (!currentAnalysis || !PopAnalysis) return;
        const csvContent = PopAnalysis.buildAnalysisCsv(currentAnalysis.districts);
        const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "analisis_populasi_standar_spklu_surabaya.csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    });
}

// Inisialisasi Awal
updateRankingModeUI();
applyStandardPreset("urban_optimal");
updateCityMinZoom();
map.on("resize", updateCityMinZoom);
loadCityBasemap();
loadDistrictBoundaries();
loadInitialStations();
