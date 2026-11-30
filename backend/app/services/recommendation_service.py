
from functools import lru_cache

import networkx as nx
import osmnx as ox
import pandas as pd
import geopandas as gpd

from pyproj import Transformer
from shapely.geometry import mapping
from shapely.ops import linemerge, unary_union


GRAPH_FILE = "data/surabaya_roads_drive_service.graphml"
SPKLU_FILE = "data/validasi_seluruh_spklu_drive_service_v2.csv"


@lru_cache(maxsize=1)
def load_data():
    """
    Memuat graf jalan dan data SPKLU satu kali.
    Data digunakan kembali untuk setiap permintaan API.
    """

    print("Memuat graf jalan SPKLU...")

    G = ox.load_graphml(GRAPH_FILE)

    spklu_df = pd.read_csv(SPKLU_FILE)

    G_proj = ox.project_graph(G)

    transformer = Transformer.from_crs(
        "EPSG:4326",
        G_proj.graph["crs"],
        always_xy=True
    )

    print("Graf berhasil dimuat.")
    print("Jumlah node:", len(G.nodes))
    print("Jumlah edge:", len(G.edges))
    print("Jumlah SPKLU:", len(spklu_df))

    return G, G_proj, spklu_df, transformer


def get_recommendations(
    latitude: float,
    longitude: float,
    limit: int = 5
):
    """
    Menghasilkan rekomendasi SPKLU berdasarkan jarak
    jaringan jalan terpendek menggunakan Dijkstra.
    """

    G, G_proj, spklu_df, transformer = load_data()

    # --------------------------------------------------------
    # 1. Mencari node jalan terdekat dari lokasi pengguna
    # --------------------------------------------------------

    x, y = transformer.transform(
        longitude,
        latitude
    )

    node_asal = ox.distance.nearest_nodes(
        G_proj,
        X=x,
        Y=y
    )

    # --------------------------------------------------------
    # 2. Menjalankan Dijkstra dari node asal
    # --------------------------------------------------------

    distances, paths = nx.single_source_dijkstra(
        G,
        source=node_asal,
        weight="length"
    )

    # --------------------------------------------------------
    # 3. Mencari SPKLU yang dapat dijangkau
    # --------------------------------------------------------

    hasil = []

    for _, row in spklu_df.iterrows():

        node_spklu = int(row["Node_Terdekat"])

        if node_spklu not in distances:
            continue

        hasil.append({
            "OCM_ID": int(row["OCM_ID"]),
            "Nama": row["Nama"],
            "Node_SPKLU": node_spklu,
            "Jarak_Rute_m": float(distances[node_spklu]),
            "Path": paths[node_spklu]
        })

    # --------------------------------------------------------
    # 4. Mengurutkan berdasarkan jarak rute
    # --------------------------------------------------------

    hasil.sort(
        key=lambda item: item["Jarak_Rute_m"]
    )

    total_dapat_dijangkau = len(hasil)
    total_tidak_dijangkau = len(spklu_df) - total_dapat_dijangkau

    rekomendasi = hasil[:limit]

    # --------------------------------------------------------
    # 5. Rekonstruksi geometri rute rekomendasi
    # --------------------------------------------------------

    features = []

    for index, item in enumerate(rekomendasi, start=1):

        route = item["Path"]

        route_gdf = ox.routing.route_to_gdf(
            G,
            route,
            weight="length"
        )

        # Pastikan koordinat GeoJSON menggunakan WGS84
        route_gdf = route_gdf.to_crs("EPSG:4326")

        # Menggabungkan ruas jalan menjadi satu geometri
        merged_geometry = linemerge(
            unary_union(route_gdf.geometry.tolist())
        )

        features.append({
            "type": "Feature",
            "properties": {
                "Peringkat": index,
                "OCM_ID": item["OCM_ID"],
                "Nama_SPKLU": item["Nama"],
                "Jarak_Rute_m": item["Jarak_Rute_m"]
            },
            "geometry": mapping(merged_geometry)
        })

    # --------------------------------------------------------
    # 6. Menyusun respons API
    # --------------------------------------------------------

    daftar_rekomendasi = []

    for index, item in enumerate(rekomendasi, start=1):

        daftar_rekomendasi.append({
            "peringkat": index,
            "ocm_id": item["OCM_ID"],
            "nama": item["Nama"],
            "jarak_rute_meter": round(
                item["Jarak_Rute_m"], 2
            ),
            "node_spklu": item["Node_SPKLU"]
        })

    return {
        "lokasi_asal": {
            "latitude": latitude,
            "longitude": longitude,
            "node_jalan": int(node_asal)
        },
        "ringkasan": {
            "total_spklu": len(spklu_df),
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
