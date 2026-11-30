import csv
from functools import lru_cache
import heapq
import math
from pathlib import Path
import xml.etree.ElementTree as ET


BASE_DIR = Path(__file__).resolve().parent.parent.parent
GRAPH_FILE = BASE_DIR / "data" / "surabaya_roads_drive_service.graphml"
SPKLU_VALIDATION_FILE = BASE_DIR / "data" / "validasi_seluruh_spklu_drive_service_v2.csv"
SPKLU_DATASET_FILE = BASE_DIR / "data" / "dataset_spklu_surabaya_siap.csv"


def _clean_text(value, default: str = "-") -> str:
    """
    Membersihkan nilai teks dari CSV (menghapus tanda koma di akhir,
    karakter mojibake, atau nilai NaN/kosong).
    """
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return default

    text = str(value).strip()
    if not text or text in {"—", "â€”", "nan", "None", "(Unknown Operator)"}:
        return default

    text = text.rstrip(" ,")
    return text if text else default


def _clean_power_kw(row: dict) -> float | None:
    """
    Mengambil nilai daya (kW) yang paling valid dari atribut dataset.
    """
    candidates = [
        row.get("Daya_Final_KW"),
        row.get("Daya_KW"),
        row.get("Daya_OCM_Angka"),
        row.get("Daya_EV_Angka"),
    ]
    for val in candidates:
        if val is not None and not (isinstance(val, float) and math.isnan(val)):
            try:
                num = float(val)
                if num > 0:
                    return round(num, 2)
            except (ValueError, TypeError):
                continue
    return None


def _extract_station_attributes(row: dict) -> dict:
    """
    Mengekstrak atribut bersih satu lokasi SPKLU dari baris dictionary gabungan.
    """
    alamat_ev = _clean_text(row.get("Alamat_EVdata"), default="")
    alamat_ocm = _clean_text(row.get("Alamat"), default="")
    nama_spklu = _clean_text(row.get("Nama"), default="SPKLU")

    if alamat_ev and alamat_ev.lower() != nama_spklu.lower():
        alamat_lengkap = f"{alamat_ev}, Surabaya"
    elif alamat_ocm and alamat_ocm.lower() != nama_spklu.lower():
        alamat_lengkap = f"{alamat_ocm}, Surabaya"
    else:
        alamat_lengkap = "Surabaya, Jawa Timur"

    operator = _clean_text(
        row.get("Operator_Final"),
        default=_clean_text(row.get("Operator"), default="Tidak diketahui")
    )
    if operator == "Belum diketahui":
        operator = _clean_text(row.get("Operator"), default="Belum diketahui")

    konektor = _clean_text(
        row.get("Konektor"),
        default=_clean_text(row.get("Konektor_EVdata"), default="Standar EV")
    )
    akses = _clean_text(row.get("Akses_EVdata"), default="Publik")
    daya_kw = _clean_power_kw(row)

    in_largest_raw = row.get("Dalam_Komponen_Terbesar", True)
    if isinstance(in_largest_raw, str):
        in_largest = in_largest_raw.strip().lower() == "true"
    else:
        in_largest = bool(in_largest_raw)

    return {
        "OCM_ID": int(row["OCM_ID"]),
        "Nama": nama_spklu,
        "Alamat": alamat_lengkap,
        "Latitude": float(row["Latitude"]),
        "Longitude": float(row["Longitude"]),
        "Operator": operator,
        "Daya_KW": daya_kw,
        "Konektor": konektor,
        "Akses": akses,
        "Node_SPKLU": int(row["Node_Terdekat"]),
        "Jarak_ke_Node_m": round(float(row.get("Jarak_ke_Node_m") or 0.0), 2),
        "Dalam_Komponen_Terbesar": in_largest
    }


def _load_merged_spklu_records() -> list[dict]:
    """
    Memuat dan menggabungkan CSV validasi node SPKLU dengan CSV atribut lengkap SPKLU
    menggunakan pustaka standar csv (kompatibel penuh baik dengan atau tanpa pandas).
    """
    with open(SPKLU_VALIDATION_FILE, mode="r", encoding="utf-8-sig", newline="") as f:
        val_rows = list(csv.DictReader(f))

    attr_by_id: dict[int, dict] = {}
    if SPKLU_DATASET_FILE.exists():
        with open(SPKLU_DATASET_FILE, mode="r", encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                attr_by_id[int(r["OCM_ID"])] = r

    merged: list[dict] = []
    for row in val_rows:
        ocm_id = int(row["OCM_ID"])
        combined = dict(attr_by_id.get(ocm_id, {}))
        combined.update(row)
        merged.append(combined)

    return merged


def _parse_wkt_linestring(wkt_str: str) -> list[tuple[float, float]]:
    """
    Mengurai string WKT LINESTRING menjadi daftar koordinat (lon, lat).
    """
    start = wkt_str.find("(")
    end = wkt_str.rfind(")")
    if start == -1 or end == -1 or end <= start:
        return []

    coords_text = wkt_str[start + 1:end]
    coords: list[tuple[float, float]] = []
    for part in coords_text.split(","):
        tokens = part.strip().split()
        if len(tokens) >= 2:
            coords.append((float(tokens[0]), float(tokens[1])))
    return coords


@lru_cache(maxsize=1)
def load_data():
    """
    Memuat graf jalan dari GraphML dan data SPKLU satu kali.
    Mendukung mode OSMnx/NetworkX maupun fallback Python standar otomatis.
    """
    print("Memuat graf jalan SPKLU...")

    spklu_records = _load_merged_spklu_records()

    tree = ET.parse(GRAPH_FILE)
    root = tree.getroot()
    ns = {"g": "http://graphml.graphdrawing.org/xmlns"}

    keys = {
        k.attrib.get("attr.name"): k.attrib.get("id")
        for k in root.findall("g:key", ns)
    }
    kx = keys.get("x")
    ky = keys.get("y")
    klen = keys.get("length")
    kgeom = keys.get("geometry")

    graph_el = root.find("g:graph", ns)

    nodes: dict[int, tuple[float, float]] = {}
    for n in graph_el.findall("g:node", ns):
        nid = int(n.attrib["id"])
        x = y = None
        for d in n.findall("g:data", ns):
            k = d.attrib.get("key")
            if k == kx:
                x = float(d.text)
            elif k == ky:
                y = float(d.text)
        if x is not None and y is not None:
            nodes[nid] = (x, y)  # (lon, lat)

    adj: dict[int, dict[int, tuple[float, str | None]]] = {nid: {} for nid in nodes}
    edge_count = 0

    for e in graph_el.findall("g:edge", ns):
        u = int(e.attrib["source"])
        v = int(e.attrib["target"])
        length = None
        geom_wkt = None
        for d in e.findall("g:data", ns):
            k = d.attrib.get("key")
            if k == klen and d.text:
                length = float(d.text)
            elif k == kgeom and d.text:
                geom_wkt = d.text

        if length is None:
            continue

        edge_count += 1
        existing = adj[u].get(v)
        if existing is None or length < existing[0]:
            adj[u][v] = (length, geom_wkt)

    print("Graf berhasil dimuat.")
    print("Jumlah node:", len(nodes))
    print("Jumlah edge:", edge_count)
    print("Jumlah SPKLU:", len(spklu_records))

    return nodes, adj, spklu_records


def _find_nearest_node(
    nodes: dict[int, tuple[float, float]],
    latitude: float,
    longitude: float
) -> int:
    """
    Mencari node jalan terdekat menggunakan proyeksi jarak metrik lokal (equirectangular).
    Sangat akurat untuk skala kota (Surabaya) dan identik dengan hasil proyeksi UTM.
    """
    cos_lat = math.cos(math.radians(latitude))
    best_node = -1
    best_dist_sq = float("inf")

    for nid, (lon, lat) in nodes.items():
        dx = (lon - longitude) * cos_lat
        dy = lat - latitude
        dist_sq = dx * dx + dy * dy
        if dist_sq < best_dist_sq:
            best_dist_sq = dist_sq
            best_node = nid

    return best_node


def _single_source_dijkstra(
    adj: dict[int, dict[int, tuple[float, str | None]]],
    source: int
) -> tuple[dict[int, float], dict[int, int]]:
    """
    Menjalankan algoritma Dijkstra dari satu node asal ke seluruh jaringan jalan.
    Mengembalikan dictionary jarak terpendek (meter) dan dictionary predecessor.
    """
    distances: dict[int, float] = {source: 0.0}
    predecessors: dict[int, int] = {}
    pq: list[tuple[float, int]] = [(0.0, source)]

    while pq:
        d_u, u = heapq.heappop(pq)
        if d_u > distances.get(u, float("inf")):
            continue

        for v, (weight, _) in adj.get(u, {}).items():
            alt = d_u + weight
            if alt < distances.get(v, float("inf")):
                distances[v] = alt
                predecessors[v] = u
                heapq.heappush(pq, (alt, v))

    return distances, predecessors


def _reconstruct_path(predecessors: dict[int, int], source: int, target: int) -> list[int]:
    """
    Menyusun urutan node rute dari source menuju target.
    """
    path = [target]
    curr = target
    while curr != source:
        curr = predecessors[curr]
        path.append(curr)
    path.reverse()
    return path


def _reconstruct_route_geometry(
    nodes: dict[int, tuple[float, float]],
    adj: dict[int, dict[int, tuple[float, str | None]]],
    route_nodes: list[int]
) -> dict:
    """
    Merekonstruksi geometri GeoJSON LineString berurutan dari node asal hingga node tujuan.
    """
    if not route_nodes:
        return {"type": "LineString", "coordinates": []}

    if len(route_nodes) == 1:
        lon, lat = nodes[route_nodes[0]]
        return {"type": "LineString", "coordinates": [[lon, lat], [lon, lat]]}

    ordered_coords: list[list[float]] = []

    for i in range(len(route_nodes) - 1):
        u = route_nodes[i]
        v = route_nodes[i + 1]
        edge_info = adj.get(u, {}).get(v)
        geom_wkt = edge_info[1] if edge_info else None

        if geom_wkt:
            seg_coords = _parse_wkt_linestring(geom_wkt)
        else:
            seg_coords = [nodes[u], nodes[v]]

        for lon, lat in seg_coords:
            pt = [lon, lat]
            if not ordered_coords or ordered_coords[-1] != pt:
                ordered_coords.append(pt)

    if len(ordered_coords) == 1:
        ordered_coords.append(ordered_coords[0])

    return {
        "type": "LineString",
        "coordinates": ordered_coords
    }


def get_all_stations():
    """
    Mengembalikan daftar seluruh SPKLU di Surabaya beserta atribut lengkapnya.
    """
    _, _, spklu_records = load_data()

    stations = []
    for row in spklu_records:
        info = _extract_station_attributes(row)
        stations.append({
            "ocm_id": info["OCM_ID"],
            "nama": info["Nama"],
            "alamat": info["Alamat"],
            "latitude": info["Latitude"],
            "longitude": info["Longitude"],
            "operator": info["Operator"],
            "daya_kw": info["Daya_KW"],
            "konektor": info["Konektor"],
            "akses": info["Akses"],
            "node_spklu": info["Node_SPKLU"],
            "jarak_ke_node_meter": info["Jarak_ke_Node_m"],
            "dalam_jaringan_utama": info["Dalam_Komponen_Terbesar"]
        })

    return {
        "total_spklu": len(stations),
        "spklu": stations
    }


def get_recommendations(
    latitude: float,
    longitude: float,
    limit: int = 5
):
    """
    Menghasilkan rekomendasi SPKLU berdasarkan jarak
    jaringan jalan terpendek menggunakan algoritma Dijkstra.
    """
    nodes, adj, spklu_records = load_data()

    # 1. Mencari node jalan terdekat dari lokasi pengguna
    node_asal = _find_nearest_node(nodes, latitude, longitude)

    # 2. Menjalankan Dijkstra dari node asal
    distances, predecessors = _single_source_dijkstra(adj, node_asal)

    # 3. Mencari SPKLU yang dapat dijangkau beserta atributnya
    hasil = []

    for row in spklu_records:
        info = _extract_station_attributes(row)
        node_spklu = info["Node_SPKLU"]

        if node_spklu not in distances:
            continue

        info["Jarak_Rute_m"] = float(distances[node_spklu])
        info["Path"] = _reconstruct_path(predecessors, node_asal, node_spklu)
        hasil.append(info)

    # 4. Mengurutkan berdasarkan jarak rute terpendek
    hasil.sort(key=lambda item: item["Jarak_Rute_m"])

    total_dapat_dijangkau = len(hasil)
    total_tidak_dijangkau = len(spklu_records) - total_dapat_dijangkau

    rekomendasi = hasil[:limit]

    # 5. Rekonstruksi geometri rute rekomendasi
    features = []

    for index, item in enumerate(rekomendasi, start=1):
        geometry_dict = _reconstruct_route_geometry(
            nodes,
            adj,
            item["Path"]
        )

        features.append({
            "type": "Feature",
            "properties": {
                "Peringkat": index,
                "OCM_ID": item["OCM_ID"],
                "Nama_SPKLU": item["Nama"],
                "Alamat": item["Alamat"],
                "Latitude": item["Latitude"],
                "Longitude": item["Longitude"],
                "Operator": item["Operator"],
                "Daya_KW": item["Daya_KW"],
                "Konektor": item["Konektor"],
                "Akses": item["Akses"],
                "Jarak_Rute_m": round(item["Jarak_Rute_m"], 2)
            },
            "geometry": geometry_dict
        })

    # 6. Menyusun respons API
    daftar_rekomendasi = []

    for index, item in enumerate(rekomendasi, start=1):
        daftar_rekomendasi.append({
            "peringkat": index,
            "ocm_id": item["OCM_ID"],
            "nama": item["Nama"],
            "alamat": item["Alamat"],
            "latitude": item["Latitude"],
            "longitude": item["Longitude"],
            "operator": item["Operator"],
            "daya_kw": item["Daya_KW"],
            "konektor": item["Konektor"],
            "akses": item["Akses"],
            "jarak_rute_meter": round(item["Jarak_Rute_m"], 2),
            "jarak_ke_node_meter": item["Jarak_ke_Node_m"],
            "node_spklu": item["Node_SPKLU"]
        })

    return {
        "lokasi_asal": {
            "latitude": latitude,
            "longitude": longitude,
            "node_jalan": int(node_asal)
        },
        "ringkasan": {
            "total_spklu": len(spklu_records),
            "dapat_dijangkau": total_dapat_dijangkau,
            "tidak_dapat_dijangkau": total_tidak_dijangkau,
            "jumlah_rekomendasi": len(daftar_rekomendasi)
        },
        "rekomendasi": daftar_rekomendasi,
        "rute": {
            "type": "FeatureCollection",
            "features": features
        }
    }
