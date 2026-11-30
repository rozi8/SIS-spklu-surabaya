
from fastapi import APIRouter, HTTPException, Query

from app.services.recommendation_service import (
    get_all_stations,
    get_recommendations
)

router = APIRouter(
    prefix="/api",
    tags=["Rekomendasi SPKLU"]
)


@router.get("/stations")
def stations():
    try:
        return get_all_stations()
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mengambil daftar SPKLU: {str(e)}"
        )


@router.get("/recommendations")
def recommendations(
    latitude: float = Query(
        ...,
        ge=-90,
        le=90,
        description="Latitude lokasi pengguna"
    ),
    longitude: float = Query(
        ...,
        ge=-180,
        le=180,
        description="Longitude lokasi pengguna"
    ),
    limit: int = Query(
        5,
        ge=1,
        le=20,
        description="Jumlah rekomendasi SPKLU"
    )
):
    try:
        result = get_recommendations(
            latitude=latitude,
            longitude=longitude,
            limit=limit
        )

        return result

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal mendapatkan rekomendasi SPKLU: {str(e)}"
        )
