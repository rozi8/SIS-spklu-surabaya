
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.recommendation import router as recommendation_router


app = FastAPI(
    title="SPKLU Surabaya API",
    description="API Sistem Rekomendasi SPKLU Surabaya",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "SPKLU Surabaya API"}


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(recommendation_router)
