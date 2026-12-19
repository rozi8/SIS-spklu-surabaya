# Sistem Rekomendasi SPKLU Terdekat di Surabaya Berbasis WebGIS

Aplikasi **Geographic Information System (GIS)** berbasis web untuk memberikan rekomendasi lokasi **Stasiun Pengisian Kendaraan Listrik Umum (SPKLU)** terdekat di Kota Surabaya berdasarkan **jarak rute jalan terpendek** (*network distance*) menggunakan **Algoritma Dijkstra**.

---

## Ringkasan & Konsep GIS

Berbeda dengan pencarian berbasis jarak garis lurus (*Euclidean/Haversine*), sistem ini melakukan analisis jaringan spasial (*Spatial Network Analysis*) di atas jaringan jalan Kota Surabaya:

1. **Topologi Jaringan Jalan (*Directed Spatial Graph*):** Menggunakan data jalan OpenStreetMap (`surabaya_roads_drive_service.graphml`) yang terdiri dari **49.983 titik persimpangan (*nodes*)** dan **116.575 ruas jalan (*edges*)** lengkap dengan atribut panjang jalan (`length`), arah jalan (`oneway`), dan geometri jalan (`WKT LineString`) dalam sistem koordinat **WGS 84 (EPSG:4326)**.
2. **Pemetaan Titik Spasial (*Nearest Node Snapping*):** Mengaitkan koordinat lokasi pengguna dan **61 titik SPKLU** di Surabaya ke simpul jaringan jalan terdekat serta memvalidasi keterhubungan komponen graf (*Connected Component Analysis*).
3. **Penentuan Rute Terpendek (Algoritma Dijkstra):** Menghitung jarak tempuh terpendek melalui jaringan jalan dari simpul asal pengguna menuju seluruh SPKLU yang dapat dijangkau.
4. **Integrasi Data Atribut Spasial:** Menggabungkan inventaris lokasi SPKLU dari **Open Charge Map (OCM)** dan **EVdata.id** (mencakup nama lokasi, alamat jalan, operator seperti PLN/CHARGE+/Voltron/Terra Charge, daya pengisian dalam kW, tipe konektor CCS2/Type 2/CHAdeMO, serta status akses).
5. **Visualisasi Multi-Layer WebGIS:** Merekonstruksi rute menjadi format standar **GeoJSON (`FeatureCollection`)** dan menampilkannya secara interaktif di atas peta **Leaflet.js**.

---

## Fitur Utama

- **Peta Sebaran SPKLU Interaktif:** Menampilkan seluruh 61 titik SPKLU di Surabaya beserta *popup* informasi atribut lengkap.
- **Peta Dasar Surabaya:** Peta vektor lokal menampilkan jalan arteri dan kolektor di dalam batas Kota Surabaya. Pan dan zoom dibatasi ke cakupan kota. Area di luar batas administratif ditutup.
- **Filter Wilayah dan Radius Layanan:** Pilih Surabaya Pusat, Timur, Selatan, Utara, atau Barat untuk melihat zona, titik SPKLU, dan buffer dari stasiun di wilayah tersebut. Buffer mengikuti radius yang dipilih dan dapat melintasi batas wilayah.
- **Arsiran Jumlah SPKLU:** Opacity lebih gelap untuk wilayah dengan lebih banyak stasiun. Skala dihitung dari jumlah minimum dan maksimum di lima wilayah dan tetap sama saat filter digunakan. Koordinat stasiun dicocokkan dengan poligon kecamatan, dengan alamat atau centroid sebagai cadangan.
- **Arsiran Kecukupan SPKLU:** Mode peta awal. Jingga muda untuk kecamatan yang memenuhi standar, jingga sedang untuk kecamatan yang perlu penguatan, dan jingga tua untuk kecamatan defisit.
- **Arsiran Kependudukan:** Kepadatan penduduk memakai gradasi ungu. Jumlah populasi memakai gradasi hijau. Nilai lebih tinggi ditampilkan dengan warna lebih gelap pada masing-masing skala.
- **3 Metode Penentuan Lokasi Asal:**
  - Pencarian alamat/nama jalan dengan *autocomplete* (**Photon Geocoding API** dengan *Bounding Box* Surabaya & pencarian lokal).
  - Klik langsung titik di dalam batas Kota Surabaya.
  - Deteksi lokasi pengguna saat ini menggunakan GPS (**Browser Geolocation**).
- **Rekomendasi Berbasis Algoritma Dijkstra:** Mengurutkan SPKLU dari jarak rute jalan terdekat (5, 10, 15, atau 20 rekomendasi).
- **Visualisasi Rute & Sorot Interaktif:** Menampilkan garis rute berwarna sesuai peringkat. Klik kartu rekomendasi untuk otomatis memperbesar (*zoom*) dan menyorot rute terkait pada peta.
- **Ringkasan Keterjangkauan Jaringan:** Menampilkan jumlah total SPKLU, SPKLU yang dapat dijangkau, dan SPKLU yang berada pada segmen jalan terisolasi.

---

## Struktur Proyek

```text
spklu-surabaya/
├── backend/
│   ├── app/
│   │   ├── main.py                          # Entry point FastAPI
│   │   ├── routes/
│   │   │   └── recommendation.py            # Definisi endpoint REST API
│   │   └── services/
│   │       └── recommendation_service.py    # Mesin graf jalan, Dijkstra & GeoJSON
│   ├── data/
│   │   ├── surabaya_roads_drive_service.graphml        # Graf jaringan jalan Surabaya
│   │   ├── validasi_seluruh_spklu_drive_service_v2.csv # Pemetaan node jalan SPKLU
│   │   └── dataset_spklu_surabaya_siap.csv             # Atribut lengkap SPKLU (OCM + EVdata)
│   ├── standalone_server.py                 # Server API mandiri (tanpa instalasi dependensi)
│   └── requirements.txt
│
├── frontend/
│   ├── css/
│   │   └── style.css                        # Styling antarmuka responsif
│   ├── data/
│   │   ├── surabaya-basemap.geojson           # Batas kota dan jalan utama untuk peta dasar
│   │   └── surabaya-districts.geojson         # Poligon 31 kecamatan Surabaya
│   ├── js/
│   │   ├── app.js                           # Logika peta Leaflet, geocoding & integrasi API
│   │   └── population-analysis.js            # Pemetaan kecamatan dan analisis populasi
│   └── index.html                           # Halaman utama aplikasi WebGIS
│
└── README.md
```

---

## Cara Menjalankan Proyek

Proyek ini menyediakan **dua opsi** untuk menjalankan backend: menggunakan **Server Standalone** (langsung jalan dengan Python bawaan tanpa `pip install`) atau menggunakan **FastAPI + Uvicorn**.

### 1. Menjalankan Backend (Terminal 1)

**Opsi A — Cepat & Tanpa Instalasi Library (Direkomendasikan):**
```bash
cd backend
python3 standalone_server.py
```

**Opsi B — Menggunakan FastAPI & Virtual Environment:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Untuk Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Server backend akan berjalan pada `http://127.0.0.1:8000`.

### 2. Menjalankan Frontend (Terminal 2)

Buka terminal baru dan jalankan server statis untuk halaman web:
```bash
cd frontend
python3 -m http.server 5500
```

Buka browser dan akses: **`http://127.0.0.1:5500`**

---

## Dokumentasi Endpoint API

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Memeriksa status kesiapan server backend. |
| `GET` | `/api/stations` | Mengambil daftar seluruh 61 SPKLU di Surabaya beserta koordinat dan atribut lengkapnya. |
| `GET` | `/api/recommendations` | Menghitung rekomendasi SPKLU terdekat beserta GeoJSON rute perjalanan dari lokasi asal. |

### Contoh Permintaan Rekomendasi
```http
GET /api/recommendations?latitude=-7.2575&longitude=112.7521&limit=5
```

**Parameter Query:**
- `latitude` *(float, wajib)*: Koordinat lintang lokasi asal pengguna.
- `longitude` *(float, wajib)*: Koordinat bujur lokasi asal pengguna.
- `limit` *(int, opsional, default: 5)*: Jumlah rekomendasi SPKLU yang ditampilkan (`1`–`20`).

---

## Sumber Data & Lisensi

- **Jaringan Jalan:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL).
- **Peta Dasar:** Jalan arteri dan kolektor disederhanakan dari graf jalan proyek dan dipotong mengikuti gabungan poligon 31 kecamatan. Data turunan mengikuti lisensi ODbL.
- **Poligon Kecamatan:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL 1.0), diambil dari [ekspor Surabaya-health-GIS](https://github.com/jujushessh/Surabaya-health-GIS/blob/cb72736253b848f5a72c7bfc3f319bf4043d3dcc/public/data/kecamatan.geojson). Geometri dipertahankan, ID disesuaikan dengan proyek, dan atribut diringkas. Pembagian lima wilayah mengikuti [daftar Pemerintah Kota Surabaya](https://jdih.surabaya.go.id/uploads/peraturan/2024perwali3578138.pdf#page=19).
- **Inventaris & Atribut SPKLU:** [Open Charge Map](https://openchargemap.org/) (CC BY 4.0) dan [EVdata.id](https://evdata.id/).
- **Layanan Geocoding:** [Photon Komoot](https://photon.komoot.io/).
