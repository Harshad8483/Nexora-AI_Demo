from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.analyzer import analyze_organization, simulate_what_if
from app.schemas import AIInsightsResponse, OrganizationSnapshot, SimulationRequest

app = FastAPI(
    title="Nexora AI Decision Intelligence Engine",
    description="Cross-system analytics, anomaly detection, risk prediction, and forecasting service.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok", "service": "nexora-ai-engine"}


@app.post("/api/v1/analyze", response_model=AIInsightsResponse)
def analyze_snapshot(snapshot: OrganizationSnapshot) -> AIInsightsResponse:
    return analyze_organization(snapshot)


@app.post("/api/v1/simulate")
def simulate_scenario(req: SimulationRequest) -> dict:
    return simulate_what_if(req)
