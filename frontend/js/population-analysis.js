// ==========================================
// MODUL DATA POPULASI & STANDAR PEMETAAN SPKLU
// Referensi Data: BPS Kota Surabaya (31 Kecamatan)
// Referensi Standar: Perpres 55/2019, Permen ESDM 1/2023,
//                    Kepmen ESDM 24.K/TL.01/MEM.L/2025 & Kajian GIS Perkotaan
// ==========================================

(function (global) {
    "use strict";

    // Data 31 Kecamatan Kota Surabaya (BPS Kota Surabaya Dalam Angka)
    const SURABAYA_DISTRICTS = [
        {
            id: "karang-pilang",
            nama: "Karang Pilang",
            wilayah: "Surabaya Selatan",
            penduduk: 74200,
            luas_km2: 9.39,
            lat: -7.3285,
            lng: 112.6885,
            keywords: ["karang pilang", "karangpilang", "kebraon", "kedurus", "warugunung"]
        },
        {
            id: "jambangan",
            nama: "Jambangan",
            wilayah: "Surabaya Selatan",
            penduduk: 52200,
            luas_km2: 4.10,
            lat: -7.3220,
            lng: 112.7160,
            keywords: ["jambangan", "karah", "kebonsari", "pagesangan"]
        },
        {
            id: "gayungan",
            nama: "Gayungan",
            wilayah: "Surabaya Selatan",
            penduduk: 43500,
            luas_km2: 5.89,
            lat: -7.3335,
            lng: 112.7255,
            keywords: ["gayungan", "ketintang", "menanggal", "dukuh menanggal", "ahmad yani"]
        },
        {
            id: "wonocolo",
            nama: "Wonocolo",
            wilayah: "Surabaya Selatan",
            penduduk: 79300,
            luas_km2: 6.53,
            lat: -7.3190,
            lng: 112.7415,
            keywords: ["wonocolo", "bendul merisi", "jemur wonosari", "jemursari", "margorejo", "sidosermo", "siwalankerto"]
        },
        {
            id: "tenggilis-mejoyo",
            nama: "Tenggilis Mejoyo",
            wilayah: "Surabaya Timur",
            penduduk: 58200,
            luas_km2: 5.81,
            lat: -7.3195,
            lng: 112.7580,
            keywords: ["tenggilis", "tenggilis mejoyo", "kendangsari", "kutisari", "panjang jiwo", "prapen"]
        },
        {
            id: "gunung-anyar",
            nama: "Gunung Anyar",
            wilayah: "Surabaya Timur",
            penduduk: 59000,
            luas_km2: 10.15,
            lat: -7.3375,
            lng: 112.7850,
            keywords: ["gunung anyar", "gn. anyar", "rungkut menanggal", "rungkut tengah", "rungkut madya"]
        },
        {
            id: "rungkut",
            nama: "Rungkut",
            wilayah: "Surabaya Timur",
            penduduk: 123653,
            luas_km2: 22.91,
            lat: -7.3185,
            lng: 112.7855,
            keywords: ["rungkut", "kalirungkut", "kedung baruk", "medokan ayu", "penjaringan sari", "wonorejo rungkut", "sier"]
        },
        {
            id: "sukolilo",
            nama: "Sukolilo",
            wilayah: "Surabaya Timur",
            penduduk: 115913,
            luas_km2: 30.15,
            lat: -7.2915,
            lng: 112.7945,
            keywords: ["sukolilo", "geban", "gebang putih", "keputih", "klampis ngasem", "medokan semampir", "menur pumpungan", "nginden", "semolowaru", "merr"]
        },
        {
            id: "mulyorejo",
            nama: "Mulyorejo",
            wilayah: "Surabaya Timur",
            penduduk: 86400,
            luas_km2: 17.37,
            lat: -7.2665,
            lng: 112.7935,
            keywords: ["mulyorejo", "dukuh sutorejo", "kalijudan", "kalisari", "kejawan putih", "manyar sabrangan", "pakuwon city", "galaxy"]
        },
        {
            id: "gubeng",
            nama: "Gubeng",
            wilayah: "Surabaya Timur",
            penduduk: 135800,
            luas_km2: 7.90,
            lat: -7.2770,
            lng: 112.7550,
            keywords: ["gubeng", "airlangga", "barata jaya", "kertajaya", "mojo", "pucang sewu", "dharmawangsa", "ngagel jaya"]
        },
        {
            id: "wonokromo",
            nama: "Wonokromo",
            wilayah: "Surabaya Selatan",
            penduduk: 159100,
            luas_km2: 8.26,
            lat: -7.2965,
            lng: 112.7390,
            keywords: ["wonokromo", "darmo", "jagir", "ngagel", "ngagelrejo", "sawunggaling", "diponegoro", "mayjen sungkono timur"]
        },
        {
            id: "dukuh-pakis",
            nama: "Dukuh Pakis",
            wilayah: "Surabaya Selatan",
            penduduk: 59800,
            luas_km2: 10.26,
            lat: -7.2915,
            lng: 112.7070,
            keywords: ["dukuh pakis", "dukuh kupang", "gunung sari", "pradah kalikendal", "hr muhammad", "mayjen sungkono", "ciputra world"]
        },
        {
            id: "wiyung",
            nama: "Wiyung",
            wilayah: "Surabaya Selatan",
            penduduk: 72500,
            luas_km2: 12.38,
            lat: -7.3110,
            lng: 112.6960,
            keywords: ["wiyung", "babatan", "balas klumprik", "jajar tunggal", "pakuwon indah", "royal residence"]
        },
        {
            id: "lakarsantri",
            nama: "Lakarsantri",
            wilayah: "Surabaya Barat",
            penduduk: 60800,
            luas_km2: 18.90,
            lat: -7.3115,
            lng: 112.6485,
            keywords: ["lakarsantri", "bangkingan", "jeruk", "lidah kulon", "lidah wetan", "sumur welut", "citraland"]
        },
        {
            id: "sambikerep",
            nama: "Sambikerep",
            wilayah: "Surabaya Barat",
            penduduk: 65100,
            luas_km2: 17.17,
            lat: -7.2785,
            lng: 112.6620,
            keywords: ["sambikerep", "bringin", "lontar", "made", "pakuwon mall", "bukit darmo", "lenmarc"]
        },
        {
            id: "tandes",
            nama: "Tandes",
            wilayah: "Surabaya Barat",
            penduduk: 91800,
            luas_km2: 9.94,
            lat: -7.2585,
            lng: 112.6845,
            keywords: ["tandes", "balongsari", "banjar sugihan", "karang poh", "manukan kulon", "manukan wetan", "margomulyo"]
        },
        {
            id: "sukomanunggal",
            nama: "Sukomanunggal",
            wilayah: "Surabaya Barat",
            penduduk: 103800,
            luas_km2: 9.27,
            lat: -7.2695,
            lng: 112.7010,
            keywords: ["sukomanunggal", "putat gede", "simomulyo", "sonokwijenan", "tanjungsari", "satelit"]
        },
        {
            id: "sawahan",
            nama: "Sawahan",
            wilayah: "Surabaya Selatan",
            penduduk: 198516,
            luas_km2: 7.18,
            lat: -7.2735,
            lng: 112.7235,
            keywords: ["sawahan", "banyu urip", "kupang krajan", "pakis", "patemon", "petemon", "putat jaya", "pasar kembang"]
        },
        {
            id: "tegalsari",
            nama: "Tegalsari",
            wilayah: "Surabaya Pusat",
            penduduk: 98900,
            luas_km2: 4.31,
            lat: -7.2715,
            lng: 112.7395,
            keywords: ["tegalsari", "dr. soetomo", "kedungdoro", "keputran", "basuki rahmat", "tunjungan", "embong malang"]
        },
        {
            id: "genteng",
            nama: "Genteng",
            wilayah: "Surabaya Pusat",
            penduduk: 58400,
            luas_km2: 4.06,
            lat: -7.2585,
            lng: 112.7460,
            keywords: ["genteng", "embong kaliasin", "kapasari", "ketabang", "peneleh", "pemuda", "panglima sudirman", "yossudarso", "yos sudarso"]
        },
        {
            id: "tambaksari",
            nama: "Tambaksari",
            wilayah: "Surabaya Timur",
            penduduk: 227025,
            luas_km2: 8.97,
            lat: -7.2555,
            lng: 112.7650,
            keywords: ["tambaksari", "dukuh setro", "gading", "kapasmadya", "pacar keling", "pacar kembang", "ploso", "rangkah"]
        },
        {
            id: "kenjeran",
            nama: "Kenjeran",
            wilayah: "Surabaya Utara",
            penduduk: 172400,
            luas_km2: 8.51,
            lat: -7.2295,
            lng: 112.7675,
            keywords: ["kenjeran", "bulakbanteng", "tambakwedi", "tanah kalikedinding", "sidotopo wetan", "suramadu"]
        },
        {
            id: "bulak",
            nama: "Bulak",
            wilayah: "Surabaya Utara",
            penduduk: 44900,
            luas_km2: 6.24,
            lat: -7.2410,
            lng: 112.7905,
            keywords: ["bulak", "kedungcowek", "sukolilo baru", "komplek kenjeran"]
        },
        {
            id: "simokerto",
            nama: "Simokerto",
            wilayah: "Surabaya Pusat",
            penduduk: 94600,
            luas_km2: 2.61,
            lat: -7.2450,
            lng: 112.7535,
            keywords: ["simokerto", "kapasan", "sidodadi", "simolawang", "tambakrejo"]
        },
        {
            id: "semampir",
            nama: "Semampir",
            wilayah: "Surabaya Utara",
            penduduk: 183295,
            luas_km2: 9.05,
            lat: -7.2245,
            lng: 112.7455,
            keywords: ["semampir", "ampel", "pegirian", "sidotopo", "ujung", "wonokusumo"]
        },
        {
            id: "pabean-cantian",
            nama: "Pabean Cantian",
            wilayah: "Surabaya Utara",
            penduduk: 75300,
            luas_km2: 5.48,
            lat: -7.2295,
            lng: 112.7350,
            keywords: ["pabean cantian", "pabean", "bongkaran", "krembangan utara", "nyamplungan", "tanjung perak", "perak timur"]
        },
        {
            id: "bubutan",
            nama: "Bubutan",
            wilayah: "Surabaya Pusat",
            penduduk: 98700,
            luas_km2: 3.89,
            lat: -7.2485,
            lng: 112.7325,
            keywords: ["bubutan", "alun-alun contong", "gundih", "jepara", "tembok dukuh", "tugu pahlawan", "pasar turi"]
        },
        {
            id: "krembangan",
            nama: "Krembangan",
            wilayah: "Surabaya Utara",
            penduduk: 114800,
            luas_km2: 8.60,
            lat: -7.2325,
            lng: 112.7205,
            keywords: ["krembangan", "dupak", "kemayoran", "morokrembangan", "perak barat"]
        },
        {
            id: "asemrowo",
            nama: "Asemrowo",
            wilayah: "Surabaya Barat",
            penduduk: 46500,
            luas_km2: 15.05,
            lat: -7.2405,
            lng: 112.6995,
            keywords: ["asemrowo", "genting kalianak", "tambak sarioso", "kalianak"]
        },
        {
            id: "benowo",
            nama: "Benowo",
            wilayah: "Surabaya Barat",
            penduduk: 67800,
            luas_km2: 26.64,
            lat: -7.2235,
            lng: 112.6470,
            keywords: ["benowo", "kandangan", "romokalisari", "sememi", "tambak osowilangun"]
        },
        {
            id: "pakal",
            nama: "Pakal",
            wilayah: "Surabaya Barat",
            penduduk: 57800,
            luas_km2: 18.57,
            lat: -7.2445,
            lng: 112.6245,
            keywords: ["pakal", "babat jerawat", "sumberrejo"]
        }
    ];

    // Preset Standar Pemetaan SPKLU
    const STANDARD_PRESETS = {
        urban_optimal: {
            id: "urban_optimal",
            label: "Standar Perkotaan Optimal (Direkomendasikan)",
            populationPerSpklu: 50000,
            serviceRadiusKm: 3.0,
            highDensityThreshold: 12000,
            description:
                "Acuan kawasan metropolitan padat: 1 SPKLU per 50.000 penduduk dengan radius jangkauan layanan optimal 3,0 km."
        },
        transition_initial: {
            id: "transition_initial",
            label: "Standar Transisi Awal (Konservatif)",
            populationPerSpklu: 100000,
            serviceRadiusKm: 5.0,
            highDensityThreshold: 15000,
            description:
                "Acuan fase awal adopsi EV: 1 SPKLU per 100.000 penduduk dengan radius cakupan layanan 5,0 km."
        },
        roadmap_2030: {
            id: "roadmap_2030",
            label: "Standar Roadmap EV 2030 (Agresif)",
            populationPerSpklu: 25000,
            serviceRadiusKm: 2.5,
            highDensityThreshold: 10000,
            description:
                "Acuan proyeksi elektrifikasi tinggi menuju 2030 (rasio 1:17 EV): 1 SPKLU per 25.000 penduduk dan radius akses 2,5 km."
        }
    };

    // Sampel opsional (HANYA digunakan bila pengguna memilih mode pratinjau saat backend mati)
    const SAMPLE_FALLBACK_STATIONS = [
        { ocm_id: "SIM-01", nama: "SPKLU PLN UP3 Surabaya Selatan", alamat: "Jl. Ngagel Timur No. 14-16, Gubeng, Surabaya", latitude: -7.2874, longitude: 112.7521, operator: "PLN", daya_kw: 50, konektor: "CCS2, CHAdeMO, Type 2", akses: "Publik" },
        { ocm_id: "SIM-02", nama: "SPKLU PLN UID Jawa Timur", alamat: "Jl. Embong Trengguli No. 19-21, Genteng, Surabaya", latitude: -7.2653, longitude: 112.7478, operator: "PLN", daya_kw: 50, konektor: "CCS2, Type 2", akses: "Publik" },
        { ocm_id: "SIM-03", nama: "SPKLU WTC E-Mall Pemuda", alamat: "Jl. Pemuda No. 27-31, Genteng, Surabaya", latitude: -7.2646, longitude: 112.7495, operator: "PLN", daya_kw: 25, konektor: "CCS2, Type 2", akses: "Publik" },
        { ocm_id: "SIM-04", nama: "SPKLU Tunjungan Plaza", alamat: "Jl. Jenderal Basuki Rachmat, Tegalsari, Surabaya", latitude: -7.2624, longitude: 112.7392, operator: "PLN / Swasta", daya_kw: 22, konektor: "Type 2, CCS2", akses: "Publik" },
        { ocm_id: "SIM-05", nama: "SPKLU Pakuwon Mall Surabaya Barat", alamat: "Jl. Mayjen Yono Suwoyo, Sambikerep, Surabaya", latitude: -7.2891, longitude: 112.6756, operator: "Voltron / PLN", daya_kw: 50, konektor: "CCS2, Type 2", akses: "Publik" },
        { ocm_id: "SIM-06", nama: "SPKLU Ciputra World Surabaya", alamat: "Jl. Mayjen Sungkono No. 89, Dukuh Pakis, Surabaya", latitude: -7.2932, longitude: 112.7196, operator: "Voltron", daya_kw: 22, konektor: "Type 2", akses: "Publik" },
        { ocm_id: "SIM-07", nama: "SPKLU Galaxy Mall Mulyorejo", alamat: "Jl. Dharmahusada Indah Timur, Mulyorejo, Surabaya", latitude: -7.2755, longitude: 112.7812, operator: "PLN", daya_kw: 22, konektor: "Type 2, CCS2", akses: "Publik" },
        { ocm_id: "SIM-08", nama: "SPKLU PLN UP3 Surabaya Utara", alamat: "Jl. Indrapura No. 33, Krembangan, Surabaya", latitude: -7.2392, longitude: 112.7302, operator: "PLN", daya_kw: 50, konektor: "CCS2, CHAdeMO", akses: "Publik" },
        { ocm_id: "SIM-09", nama: "SPKLU Royal Plaza Wonokromo", alamat: "Jl. Ahmad Yani No. 16-18, Wonokromo, Surabaya", latitude: -7.3085, longitude: 112.7347, operator: "PLN", daya_kw: 22, konektor: "Type 2", akses: "Publik" },
        { ocm_id: "SIM-10", nama: "SPKLU MERR Sukolilo", alamat: "Jl. Dr. Ir. H. Soekarno, Sukolilo, Surabaya", latitude: -7.2950, longitude: 112.7810, operator: "PLN", daya_kw: 50, konektor: "CCS2, Type 2", akses: "Publik" },
        { ocm_id: "SIM-11", nama: "SPKLU Transmart Rungkut", alamat: "Jl. Raya Kalirungkut No. 25, Rungkut, Surabaya", latitude: -7.3204, longitude: 112.7705, operator: "PLN", daya_kw: 22, konektor: "Type 2", akses: "Publik" },
        { ocm_id: "SIM-12", nama: "SPKLU Ahmad Yani Gayungan", alamat: "Jl. Ahmad Yani No. 152, Gayungan, Surabaya", latitude: -7.3268, longitude: 112.7318, operator: "PLN", daya_kw: 50, konektor: "CCS2, Type 2", akses: "Publik" }
    ];

    // ==========================================
    // UTILITAS GEOSPASIAL (HAVERSINE)
    // ==========================================

    function toRad(deg) {
        return (deg * Math.PI) / 180;
    }

    function haversineKm(lat1, lng1, lat2, lng2) {
        const R = 6371;
        const dLat = toRad(lat2 - lat1);
        const dLng = toRad(lng2 - lng1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) *
                Math.cos(toRad(lat2)) *
                Math.sin(dLng / 2) *
                Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    function ringContainsPoint(ring, longitude, latitude) {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [x1, y1] = ring[j];
            const [x2, y2] = ring[i];
            if ((y1 > latitude) !== (y2 > latitude)) {
                const crossing = x1 + (latitude - y1) * (x2 - x1) / (y2 - y1);
                if (longitude < crossing) inside = !inside;
            }
        }
        return inside;
    }

    function geometryContainsPoint(geometry, longitude, latitude) {
        const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
        return polygons.some(([outer, ...holes]) =>
            ringContainsPoint(outer, longitude, latitude) &&
            !holes.some(hole => ringContainsPoint(hole, longitude, latitude))
        );
    }

    // Mencocokkan koordinat SPKLU ke poligon kecamatan, lalu ke alamat atau centroid cadangan.
    function assignDistrictForStation(station, districtBoundaries) {
        const lat = Number(station.latitude);
        const lng = Number(station.longitude);
        const text = `${station.nama || ""} ${station.alamat || ""}`.toLowerCase();

        // 1. Cek kecocokan alamat + verifikasi jarak wajar (< 6.5 km dari centroid)
        if (!isNaN(lat) && !isNaN(lng)) {
            if (districtBoundaries) {
                const containingDistrict = SURABAYA_DISTRICTS.find(district => {
                    const geometry = districtBoundaries.get(district.id);
                    return geometry && geometryContainsPoint(geometry, lng, lat);
                });
                if (containingDistrict) return containingDistrict;
            }

            let bestKeywordDistrict = null;
            let bestKeywordDist = Infinity;

            for (const district of SURABAYA_DISTRICTS) {
                const matched = district.keywords.some(kw => text.includes(kw));
                if (matched) {
                    const dist = haversineKm(lat, lng, district.lat, district.lng);
                    if (dist < 6.5 && dist < bestKeywordDist) {
                        bestKeywordDist = dist;
                        bestKeywordDistrict = district;
                    }
                }
            }

            if (bestKeywordDistrict) {
                return bestKeywordDistrict;
            }

            // 2. Fallback spasial murni ke centroid kecamatan terdekat
            let nearest = SURABAYA_DISTRICTS[0];
            let minDist = Infinity;
            for (const district of SURABAYA_DISTRICTS) {
                const dist = haversineKm(lat, lng, district.lat, district.lng);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = district;
                }
            }
            return nearest;
        }

        // Jika koordinat tidak valid, cocokkan berdasarkan teks saja
        for (const district of SURABAYA_DISTRICTS) {
            if (district.keywords.some(kw => text.includes(kw))) {
                return district;
            }
        }
        return SURABAYA_DISTRICTS[0];
    }

    // Koefisien Korelasi Pearson r antara dua array numerik
    function computePearsonCorrelation(xs, ys) {
        const n = xs.length;
        if (n < 2) return 0;

        const meanX = xs.reduce((a, b) => a + b, 0) / n;
        const meanY = ys.reduce((a, b) => a + b, 0) / n;

        let num = 0;
        let denX = 0;
        let denY = 0;

        for (let i = 0; i < n; i++) {
            const dx = xs[i] - meanX;
            const dy = ys[i] - meanY;
            num += dx * dy;
            denX += dx * dx;
            denY += dy * dy;
        }

        const den = Math.sqrt(denX * denY);
        if (den === 0) return 0;
        return num / den;
    }

    function interpretCorrelation(r) {
        const absR = Math.abs(r);
        if (absR === 0) {
            return {
                label: "Belum Terhitung",
                detail: "Belum ada data SPKLU aktif untuk menghitung korelasi spasial."
            };
        }
        if (r < 0) {
            return {
                label: "Negatif (Ketimpangan Spasial)",
                detail: "Sebaran SPKLU cenderung menumpuk di area bisnis/pusat yang populasinya lebih kecil dibanding kecamatan permukiman padat."
            };
        }
        if (absR < 0.25) {
            return {
                label: "Sangat Lemah (Belum Merata)",
                detail: "Pemetaan SPKLU saat ini belum mengikuti sebaran jumlah penduduk; perlu penambahan di kecamatan berpopulasi tinggi."
            };
        }
        if (absR < 0.5) {
            return {
                label: "Lemah - Sedang",
                detail: "Faktor populasi mulai berpengaruh, namun masih terdapat ketimpangan antara kecamatan padat penduduk dan pusat komersial."
            };
        }
        if (absR < 0.75) {
            return {
                label: "Sedang - Kuat",
                detail: "Sebaran SPKLU cukup selaras dengan distribusi penduduk, meski beberapa zona defisit masih memerlukan penguatan."
            };
        }
        return {
            label: "Sangat Kuat (Proporsional)",
            detail: "Pemetaan SPKLU sangat selaras dengan distribusi populasi di 31 kecamatan Kota Surabaya."
        };
    }

    // ==========================================
    // ANALISIS UTAMA: POPULASI vs PEMETAAN SPKLU
    // ==========================================

    function analyzePopulationImpact(stations, options = {}) {
        const populationPerSpklu = Math.max(5000, Number(options.populationPerSpklu) || 50000);
        const serviceRadiusKm = Math.max(0.5, Number(options.serviceRadiusKm) || 3.0);
        const highDensityThreshold = Math.max(2000, Number(options.highDensityThreshold) || 12000);

        const validStations = (stations || []).filter(
            st => !isNaN(Number(st.latitude)) && !isNaN(Number(st.longitude))
        );

        // Pemetaan stasiun ke kecamatan
        const stationsByDistrictId = new Map();
        const stationDistrictMap = new Map();

        SURABAYA_DISTRICTS.forEach(d => {
            stationsByDistrictId.set(d.id, []);
        });

        validStations.forEach(st => {
            const district = assignDistrictForStation(st, options.districtBoundaries);
            stationsByDistrictId.get(district.id).push(st);
            stationDistrictMap.set(String(st.ocm_id || `${st.latitude},${st.longitude}`), district.id);
        });

        const maxPop = Math.max(...SURABAYA_DISTRICTS.map(d => d.penduduk));
        const maxDensity = Math.max(...SURABAYA_DISTRICTS.map(d => d.penduduk / d.luas_km2));

        // Hitung indikator per kecamatan
        const districtResults = SURABAYA_DISTRICTS.map(d => {
            const districtStations = stationsByDistrictId.get(d.id) || [];
            const spkluCount = districtStations.length;
            const kepadatan = Math.round(d.penduduk / d.luas_km2);
            const spkluIdeal = Math.max(1, Math.ceil(d.penduduk / populationPerSpklu));
            const selisih = spkluCount - spkluIdeal; // negatif berarti defisit
            const defisitCount = Math.max(0, spkluIdeal - spkluCount);
            const rasioAktual = spkluCount > 0 ? Math.round(d.penduduk / spkluCount) : null;
            const indeksKecukupan = Math.min(200, Math.round((spkluCount / spkluIdeal) * 100));

            // Analisis jarak & radius layanan (service buffer)
            let nearestSpkluKm = null;
            let spkluWithinRadius = 0;

            if (validStations.length > 0) {
                let minKm = Infinity;
                validStations.forEach(st => {
                    const km = haversineKm(d.lat, d.lng, Number(st.latitude), Number(st.longitude));
                    if (km < minKm) {
                        minKm = km;
                    }
                    if (km <= serviceRadiusKm) {
                        spkluWithinRadius += 1;
                    }
                });
                nearestSpkluKm = Number(minKm.toFixed(2));
            }

            const tercakupRadius = nearestSpkluKm !== null && nearestSpkluKm <= serviceRadiusKm;

            // Normalisasi faktor untuk Skor Prioritas Pengembangan SPKLU (0 - 100)
            // Bobot standar multi-kriteria GIS:
            // 35% Populasi + 25% Kepadatan + 25% Defisit Rasio + 15% Kesenjangan Radius Layanan
            const popNorm = d.penduduk / maxPop;
            const densityNorm = (d.penduduk / d.luas_km2) / maxDensity;
            const deficitNorm = Math.min(1, defisitCount / spkluIdeal);
            const distanceGapNorm =
                nearestSpkluKm === null
                    ? 1
                    : Math.min(1, Math.max(0, (nearestSpkluKm - serviceRadiusKm * 0.5) / (serviceRadiusKm * 1.5)));

            const skorPrioritas = Math.round(
                (popNorm * 0.35 + densityNorm * 0.25 + deficitNorm * 0.25 + distanceGapNorm * 0.15) * 100
            );

            // Klasifikasi Status Standar Pemetaan
            let statusKey = "terpenuhi";
            let statusLabel = "Terpenuhi";

            if (spkluCount >= spkluIdeal && tercakupRadius) {
                statusKey = "terpenuhi";
                statusLabel = "Terpenuhi";
            } else if (
                (spkluCount === 0 && !tercakupRadius) ||
                (spkluCount === 0 && (d.penduduk >= populationPerSpklu * 1.2 || kepadatan >= highDensityThreshold)) ||
                (indeksKecukupan < 50 && d.penduduk >= populationPerSpklu)
            ) {
                statusKey = "defisit";
                statusLabel = "Defisit / Prioritas Tinggi";
            } else {
                statusKey = "cukup";
                statusLabel = "Perlu Penguatan";
            }

            // Kategori Kepadatan
            let kategoriKepadatan = "Sedang";
            if (kepadatan >= highDensityThreshold) {
                kategoriKepadatan = "Sangat Padat";
            } else if (kepadatan >= highDensityThreshold * 0.6) {
                kategoriKepadatan = "Padat";
            } else if (kepadatan < highDensityThreshold * 0.35) {
                kategoriKepadatan = "Rendah";
            }

            // Radius representatif poligon lingkaran berdasarkan luas wilayah asli (km2 -> meter)
            const areaRadiusMeters = Math.round(Math.sqrt(d.luas_km2 / Math.PI) * 1000);

            return {
                ...d,
                kepadatan,
                kategoriKepadatan,
                spkluCount,
                spkluIdeal,
                selisih,
                defisitCount,
                rasioAktual,
                indeksKecukupan,
                nearestSpkluKm,
                spkluWithinRadius,
                tercakupRadius,
                skorPrioritas,
                statusKey,
                statusLabel,
                areaRadiusMeters,
                stations: districtStations
            };
        });

        const districtById = new Map(districtResults.map(item => [item.id, item]));

        // Ringkasan tingkat Kota Surabaya
        const totalPenduduk = districtResults.reduce((acc, d) => acc + d.penduduk, 0);
        const totalLuas = Number(districtResults.reduce((acc, d) => acc + d.luas_km2, 0).toFixed(2));
        const kepadatanKota = Math.round(totalPenduduk / totalLuas);
        const totalSpkluEksisting = validStations.length;
        const totalSpkluIdeal = districtResults.reduce((acc, d) => acc + d.spkluIdeal, 0);
        const totalDefisitKota = districtResults.reduce((acc, d) => acc + d.defisitCount, 0);
        const rasioKota = totalSpkluEksisting > 0 ? Math.round(totalPenduduk / totalSpkluEksisting) : null;

        const pendudukTercakup = districtResults
            .filter(d => d.tercakupRadius)
            .reduce((acc, d) => acc + d.penduduk, 0);
        const persenCakupanPopulasi = Number(((pendudukTercakup / totalPenduduk) * 100).toFixed(1));

        const countTerpenuhi = districtResults.filter(d => d.statusKey === "terpenuhi").length;
        const countCukup = districtResults.filter(d => d.statusKey === "cukup").length;
        const countDefisit = districtResults.filter(d => d.statusKey === "defisit").length;

        // Korelasi Pearson: Populasi vs Jumlah SPKLU & Kepadatan vs Jumlah SPKLU
        const popArr = districtResults.map(d => d.penduduk);
        const densityArr = districtResults.map(d => d.kepadatan);
        const spkluArr = districtResults.map(d => d.spkluCount);

        const korelasiPopulasi = Number(computePearsonCorrelation(popArr, spkluArr).toFixed(3));
        const korelasiKepadatan = Number(computePearsonCorrelation(densityArr, spkluArr).toFixed(3));
        const interpretasiKorelasi = interpretCorrelation(korelasiPopulasi);

        // Agregasi 5 Wilayah Surabaya (Pusat, Utara, Timur, Selatan, Barat)
        const regionOrder = [
            "Surabaya Pusat",
            "Surabaya Timur",
            "Surabaya Selatan",
            "Surabaya Utara",
            "Surabaya Barat"
        ];

        const regionSummary = regionOrder.map(wilayah => {
            const list = districtResults.filter(d => d.wilayah === wilayah);
            const penduduk = list.reduce((a, b) => a + b.penduduk, 0);
            const luas = list.reduce((a, b) => a + b.luas_km2, 0);
            const spklu = list.reduce((a, b) => a + b.spkluCount, 0);
            const ideal = list.reduce((a, b) => a + b.spkluIdeal, 0);
            return {
                wilayah,
                jumlahKecamatan: list.length,
                penduduk,
                kepadatan: Math.round(penduduk / luas),
                spklu,
                ideal,
                defisit: Math.max(0, ideal - spklu),
                kecukupanPersen: ideal > 0 ? Math.min(200, Math.round((spklu / ideal) * 100)) : 0
            };
        });

        // Top 5 Kecamatan Prioritas Pembangunan SPKLU Baru
        const topPriorityDistricts = [...districtResults]
            .filter(d => d.defisitCount > 0 || !d.tercakupRadius)
            .sort((a, b) => b.skorPrioritas - a.skorPrioritas || b.penduduk - a.penduduk)
            .slice(0, 5);

        return {
            standards: {
                populationPerSpklu,
                serviceRadiusKm,
                highDensityThreshold
            },
            summary: {
                totalKecamatan: districtResults.length,
                totalPenduduk,
                totalLuas,
                kepadatanKota,
                totalSpkluEksisting,
                totalSpkluIdeal,
                totalDefisitKota,
                rasioKota,
                pendudukTercakup,
                persenCakupanPopulasi,
                countTerpenuhi,
                countCukup,
                countDefisit,
                korelasiPopulasi,
                korelasiKepadatan,
                interpretasiKorelasi
            },
            districts: districtResults,
            districtById,
            districtBoundaries: options.districtBoundaries,
            stationDistrictMap,
            regionSummary,
            topPriorityDistricts
        };
    }

    // ==========================================
    // INTEGRASI FAKTOR POPULASI KE REKOMENDASI SPKLU
    // ==========================================

    function enrichAndRankRecommendations(recommendations, analysis, mode = "distance", populationWeight = 0.35) {
        if (!Array.isArray(recommendations) || recommendations.length === 0) {
            return [];
        }

        const distances = recommendations.map(r => Number(r.jarak_rute_meter) || 0);
        const minDist = Math.min(...distances);
        const maxDist = Math.max(...distances);
        const distSpan = Math.max(1, maxDist - minDist);

        // Pasangkan profil populasi kecamatan ke setiap SPKLU rekomendasi
        const enriched = recommendations.map(item => {
            const key = String(item.ocm_id || `${item.latitude},${item.longitude}`);
            let districtId = analysis && analysis.stationDistrictMap ? analysis.stationDistrictMap.get(key) : null;
            let district = districtId && analysis ? analysis.districtById.get(districtId) : null;

            if (!district) {
                const matched = assignDistrictForStation(item, analysis?.districtBoundaries);
                district = analysis && analysis.districtById ? analysis.districtById.get(matched.id) : null;
            }

            const bebanPenduduk = district
                ? district.rasioAktual || district.penduduk
                : 50000;
            const stdRatio = analysis && analysis.standards ? analysis.standards.populationPerSpklu : 50000;

            // Indeks beban layanan (1.0 = sesuai standar, > 1.0 = melebihi beban ideal / potensi antrean tinggi)
            const indeksBeban = Number((bebanPenduduk / stdRatio).toFixed(2));

            let kategoriBeban = "Beban Rendah (Optimal)";
            let bebanClass = "load-low";
            if (indeksBeban > 1.5) {
                kategoriBeban = "Beban Populasi Tinggi";
                bebanClass = "load-high";
            } else if (indeksBeban > 1.0) {
                kategoriBeban = "Beban Sedang";
                bebanClass = "load-medium";
            }

            return {
                ...item,
                peringkat_jarak: item.peringkat,
                populasi_info: district
                    ? {
                          kecamatan_id: district.id,
                          kecamatan: district.nama,
                          wilayah: district.wilayah,
                          penduduk: district.penduduk,
                          kepadatan: district.kepadatan,
                          spklu_di_kecamatan: district.spkluCount,
                          spklu_ideal: district.spkluIdeal,
                          beban_penduduk: bebanPenduduk,
                          indeks_beban: indeksBeban,
                          kategori_beban: kategoriBeban,
                          beban_class: bebanClass,
                          status_kecamatan: district.statusLabel,
                          status_key: district.statusKey
                      }
                    : null
            };
        });

        const loads = enriched.map(item => (item.populasi_info ? item.populasi_info.indeks_beban : 1));
        const minLoad = Math.min(...loads);
        const maxLoad = Math.max(...loads);
        const loadSpan = Math.max(0.01, maxLoad - minLoad);

        const weightPop = Math.min(0.7, Math.max(0.1, Number(populationWeight) || 0.35));
        const weightDist = 1 - weightPop;

        const scored = enriched.map(item => {
            const distNorm = ((Number(item.jarak_rute_meter) || 0) - minDist) / distSpan;
            const loadVal = item.populasi_info ? item.populasi_info.indeks_beban : 1;
            const loadNorm = (loadVal - minLoad) / loadSpan;

            // Semakin tinggi skor (0-100), semakin direkomendasikan
            // Jarak lebih dekat -> nilai lebih tinggi; beban populasi lebih rendah -> potensi antrean lebih rendah
            const skorJarak = (1 - distNorm) * 100;
            const skorPopulasi = (1 - loadNorm) * 100;
            const skorTerpadu = Number((skorJarak * weightDist + skorPopulasi * weightPop).toFixed(1));

            return {
                ...item,
                skor_terpadu: skorTerpadu,
                skor_jarak: Number(skorJarak.toFixed(1)),
                skor_populasi: Number(skorPopulasi.toFixed(1))
            };
        });

        if (mode === "population_weighted") {
            scored.sort((a, b) => b.skor_terpadu - a.skor_terpadu || a.jarak_rute_meter - b.jarak_rute_meter);
            return scored.map((item, idx) => ({
                ...item,
                peringkat_tampil: idx + 1
            }));
        }

        return scored.map(item => ({
            ...item,
            peringkat_tampil: item.peringkat
        }));
    }

    // Ekspor hasil analisis 31 kecamatan ke CSV
    function buildAnalysisCsv(districts) {
        const headers = [
            "Kecamatan",
            "Wilayah",
            "Jumlah Penduduk (Jiwa)",
            "Luas (km2)",
            "Kepadatan (Jiwa/km2)",
            "SPKLU Eksisting",
            "Kebutuhan Standar SPKLU",
            "Selisih (Gap)",
            "Beban Penduduk per SPKLU",
            "Jarak SPKLU Terdekat (km)",
            "Tercakup Radius Layanan",
            "Indeks Kecukupan (%)",
            "Skor Prioritas (0-100)",
            "Status Standar Pemetaan"
        ];

        const rows = (districts || []).map(d => [
            `"${d.nama}"`,
            `"${d.wilayah}"`,
            d.penduduk,
            d.luas_km2,
            d.kepadatan,
            d.spkluCount,
            d.spkluIdeal,
            d.selisih,
            d.rasioAktual === null ? "Tidak Ada SPKLU" : d.rasioAktual,
            d.nearestSpkluKm === null ? "-" : d.nearestSpkluKm,
            d.tercakupRadius ? "Ya" : "Tidak",
            d.indeksKecukupan,
            d.skorPrioritas,
            `"${d.statusLabel}"`
        ]);

        return [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    }

    global.SurabayaPopulationAnalysis = {
        SURABAYA_DISTRICTS,
        STANDARD_PRESETS,
        SAMPLE_FALLBACK_STATIONS,
        haversineKm,
        geometryContainsPoint,
        assignDistrictForStation,
        analyzePopulationImpact,
        enrichAndRankRecommendations,
        buildAnalysisCsv
    };
})(window);
