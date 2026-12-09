from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_analyze_full_snapshot():
    payload = {
        "organizationId": "org-1",
        "organizationName": "Acme Corp",
        "employees": [
            {
                "id": "e1",
                "fullName": "Alice Johnson",
                "department": "Engineering",
                "designation": "Staff Engineer",
                "status": "ACTIVE",
                "baseSalary": 140000,
                "workloadPct": 96,
            },
            {
                "id": "e2",
                "fullName": "Bob Smith",
                "department": "Engineering",
                "designation": "QA Analyst",
                "status": "ACTIVE",
                "baseSalary": 85000,
                "workloadPct": 45,
            },
        ],
        "projects": [
            {
                "id": "p1",
                "name": "Cloud Migration",
                "clientName": "Globex Corp",
                "status": "AT_RISK",
                "priority": "CRITICAL",
                "progressPct": 38,
                "budget": 100000,
                "spent": 92000,
                "daysRemaining": 7,
                "blockedTasks": 3,
                "totalTasks": 10,
                "avgTeamWorkloadPct": 95,
            }
        ],
        "financeRecords": [
            {"id": "f1", "type": "REVENUE", "category": "SaaS", "amount": 120000, "date": "2026-09-15"},
            {"id": "f2", "type": "EXPENSE", "category": "Cloud", "amount": 25000, "date": "2026-09-20"},
            {"id": "f3", "type": "REVENUE", "category": "SaaS", "amount": 135000, "date": "2026-10-15"},
            {"id": "f4", "type": "EXPENSE", "category": "Cloud", "amount": 27000, "date": "2026-10-20"},
            {"id": "f5", "type": "EXPENSE", "category": "Payroll", "amount": 26000, "date": "2026-10-25"},
            {"id": "f6", "type": "EXPENSE", "category": "Marketing", "amount": 145000, "date": "2026-11-10"},
        ],
        "budgets": [
            {"id": "b1", "departmentOrCategory": "Marketing", "allocatedAmount": 80000, "spentAmount": 95000}
        ],
        "customers": [
            {
                "id": "c1",
                "companyName": "Globex Corp",
                "tier": "ENTERPRISE",
                "annualContractValue": 240000,
                "healthScore": 42,
                "satisfactionScore": 2.8,
            }
        ],
        "leads": [
            {"id": "l1", "name": "Jane", "company": "Initech", "stage": "WON", "estimatedValue": 50000, "probabilityPct": 100},
            {"id": "l2", "name": "Mark", "company": "Umbrella", "stage": "PROPOSAL", "estimatedValue": 80000, "probabilityPct": 50},
        ],
    }
    res = client.post("/api/v1/analyze", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["kpis"]["totalEmployees"] == 2
    assert len(data["projectDelayRisks"]) == 1
    assert data["projectDelayRisks"][0]["riskLevel"] in ("HIGH", "CRITICAL")
    assert len(data["customerChurnRisks"]) == 1
    assert data["customerChurnRisks"][0]["riskTier"] == "HIGH"
    assert len(data["financialForecast"]) == 3
    assert any(r["domain"] == "CROSS_SYSTEM" for r in data["crossSystemRecommendations"])


def test_simulate_scenario():
    payload = {
        "snapshot": {
            "organizationId": "org-1",
            "financeRecords": [
                {"id": "f1", "type": "REVENUE", "category": "SaaS", "amount": 100000, "date": "2026-10-01"},
                {"id": "f2", "type": "EXPENSE", "category": "Ops", "amount": 60000, "date": "2026-10-02"},
            ],
        },
        "revenueGrowthDeltaPct": 20,
        "headcountDelta": 0,
        "expenseReductionPct": 10,
    }
    res = client.post("/api/v1/simulate", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["simulated"]["revenue"] == 120000.0
    assert data["simulated"]["expense"] == 54000.0
    assert data["deltaProfit"] == 26000.0
