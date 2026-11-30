# Sistem Rekomendasi SPKLU Terdekat di Surabaya Berbasis GIS

## Deskripsi Proyek

Sistem Rekomendasi SPKLU Terdekat di Surabaya merupakan aplikasi berbasis Geographic Information System (GIS) yang digunakan untuk memberikan rekomendasi lokasi Stasiun Pengisian Kendaraan Listrik Umum (SPKLU) berdasarkan jarak terpendek melalui jaringan jalan.

Sistem memanfaatkan data jaringan jalan dari OpenStreetMap dan algoritma Dijkstra untuk menghitung jarak perjalanan dari lokasi asal pengguna menuju lokasi SPKLU.

Pengguna dapat memasukkan nama jalan atau alamat di wilayah Surabaya. Sistem kemudian melakukan pencarian lokasi, memperoleh koordinat geografis, dan menampilkan rekomendasi SPKLU beserta visualisasi rute pada peta digital.

## Fitur Utama

- Peta digital wilayah Surabaya menggunakan Leaflet.
- Pencarian alamat menggunakan Photon Geocoding API.
- Konversi alamat menjadi koordinat latitude dan longitude.
- Rekomendasi SPKLU berdasarkan jarak terpendek jaringan jalan.
- Perhitungan rute menggunakan algoritma Dijkstra.
- Visualisasi rute rekomendasi pada peta.
- Pengaturan jumlah rekomendasi SPKLU.

## Teknologi yang Digunakan

### Backend
- Python
- FastAPI
- NetworkX
- OSMnx
- GeoPandas
- Pandas
- Shapely
- SciPy

### Frontend
- HTML
- CSS
- JavaScript
- Leaflet

### Sumber Data
- OpenStreetMap untuk data jaringan jalan.
- Open Charge Map dan EVdata untuk inventaris lokasi SPKLU.
- Photon Geocoding API untuk pencarian alamat.

## Metode yang Digunakan

Sistem menggunakan algoritma Dijkstra untuk menentukan jarak terpendek dari lokasi asal pengguna menuju setiap lokasi SPKLU yang dapat dijangkau melalui jaringan jalan.

Bobot yang digunakan dalam perhitungan adalah panjang ruas jalan dalam satuan meter (`length`).

Perhitungan memperhatikan arah jaringan jalan sehingga rute mengikuti atribut arah perjalanan pada data jaringan jalan.

## Struktur Proyek

```text
spklu-surabaya/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routes/
│   │   │   └── recommendation.py
│   │   └── services/
│   │       └── recommendation_service.py
│   ├── data/
│   │   ├── surabaya_roads_drive_service.graphml
│   │   └── dataset_spklu_surabaya_siap.csv
│   └── requirements.txt
│
├── frontend/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── index.html
│
├── .gitignore
└── README.md
```

## Instalasi dan Menjalankan Proyek

### 1. Clone Repository

```bash
git clone URL_REPOSITORY
cd spklu-surabaya
```

### 2. Menyiapkan Backend

Masuk ke direktori backend:

```bash
cd backend
```

Buat virtual environment:

```bash
python -m venv venv
```

Instal dependensi:

```bash
venv\Scripts\python.exe -m pip install -r requirements.txt
```

Jalankan server backend:

```bash
venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Backend berjalan pada:

```text
http://127.0.0.1:8000
```

Dokumentasi API FastAPI:

```text
http://127.0.0.1:8000/docs
```

### 3. Menjalankan Frontend

Buka terminal baru, masuk ke direktori frontend:

```bash
cd frontend
```

Jalankan server frontend:

```bash
python -m http.server 5500
```

Buka aplikasi melalui browser:

```text
http://127.0.0.1:5500
```

## Endpoint API

Endpoint utama untuk memperoleh rekomendasi SPKLU:

```http
GET /api/recommendations
```

Parameter:

| Parameter | Keterangan |
|---|---|
| latitude | Koordinat lintang lokasi asal |
| longitude | Koordinat bujur lokasi asal |
| limit | Jumlah rekomendasi yang ditampilkan |

Contoh:

```text
/api/recommendations?latitude=-7.2575&longitude=112.7521&limit=5
```

## Lisensi dan Sumber Data

Data jaringan jalan menggunakan OpenStreetMap.

Data inventaris SPKLU bersumber dari Open Charge Map (OCM) dan EVdata. Penggunaan serta distribusi ulang data harus memperhatikan ketentuan lisensi dan atribusi dari masing-masing sumber.

Open Charge Map menggunakan lisensi Creative Commons Attribution 4.0 International (CC BY 4.0).

## Catatan

- Sistem difokuskan pada wilayah Surabaya.
- Rekomendasi ditentukan berdasarkan jarak jaringan jalan, bukan jarak garis lurus.
- Hasil perhitungan bergantung pada cakupan dan kondisi data jaringan jalan yang digunakan.
- Sistem menggunakan data jaringan jalan statis yang telah diproses sebelumnya.
