from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from urllib.parse import parse_qs, urlparse

from app.services.recommendation_service import (
    get_all_stations,
    get_recommendations,
    load_data
)


class SPKLUAPIHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"status": "ok"})

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        query = parse_qs(parsed.query)

        if path == "/":
            self._send_json(200, {"message": "SPKLU Surabaya API"})
            return

        if path == "/api/health":
            self._send_json(200, {"status": "ok"})
            return

        if path == "/api/stations":
            try:
                self._send_json(200, get_all_stations())
            except Exception as e:
                self._send_json(500, {"detail": f"Gagal mengambil daftar SPKLU: {e}"})
            return

        if path == "/api/recommendations":
            try:
                if "latitude" not in query or "longitude" not in query:
                    self._send_json(
                        422,
                        {"detail": "Parameter latitude dan longitude wajib diisi."}
                    )
                    return

                latitude = float(query["latitude"][0])
                longitude = float(query["longitude"][0])
                limit = int(query.get("limit", ["5"])[0])

                if not (-90 <= latitude <= 90) or not (-180 <= longitude <= 180):
                    self._send_json(
                        422,
                        {"detail": "Koordinat latitude atau longitude di luar batas valid."}
                    )
                    return

                limit = max(1, min(20, limit))
                result = get_recommendations(
                    latitude=latitude,
                    longitude=longitude,
                    limit=limit
                )
                self._send_json(200, result)
            except Exception as e:
                self._send_json(
                    500,
                    {"detail": f"Gagal mendapatkan rekomendasi SPKLU: {e}"}
                )
            return

        self._send_json(404, {"detail": "Endpoint tidak ditemukan."})


def run_server(host: str = "127.0.0.1", port: int = 8000):
    load_data()
    server = HTTPServer((host, port), SPKLUAPIHandler)
    print(f"Server Backend SPKLU berjalan di http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    run_server()
