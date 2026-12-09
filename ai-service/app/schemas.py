from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class EmployeeInput(BaseModel):
    id: str
    fullName: str
    department: str = "General"
    designation: str = "Staff"
    status: str = "ACTIVE"
    baseSalary: float = 0.0
    workloadPct: float = 75.0


class AttendanceInput(BaseModel):
    employeeId: str
    status: str
    hoursWorked: float = 8.0
    date: str


class LeaveInput(BaseModel):
    employeeId: str
    leaveType: str
    status: str


class ProjectInput(BaseModel):
    id: str
    name: str
    clientName: Optional[str] = None
    status: str
    priority: str = "MEDIUM"
    progressPct: float = 0.0
    budget: float = 0.0
    spent: float = 0.0
    daysRemaining: int = 30
    blockedTasks: int = 0
    totalTasks: int = 0
    avgTeamWorkloadPct: float = 75.0


class FinanceRecordInput(BaseModel):
    id: str
    type: Literal["REVENUE", "EXPENSE"]
    category: str
    amount: float
    date: str
    status: str = "CLEARED"


class BudgetInput(BaseModel):
    id: str
    departmentOrCategory: str
    allocatedAmount: float
    spentAmount: float


class CustomerInput(BaseModel):
    id: str
    companyName: str
    tier: str = "GROWTH"
    annualContractValue: float = 0.0
    healthScore: float = 80.0
    satisfactionScore: float = 4.2


class LeadInput(BaseModel):
    id: str
    name: str
    company: str
    stage: str
    estimatedValue: float = 0.0
    probabilityPct: float = 25.0
    createdAt: Optional[str] = None


class OrganizationSnapshot(BaseModel):
    organizationId: str
    organizationName: str = "Nexora Enterprise"
    employees: List[EmployeeInput] = Field(default_factory=list)
    attendance: List[AttendanceInput] = Field(default_factory=list)
    leaves: List[LeaveInput] = Field(default_factory=list)
    projects: List[ProjectInput] = Field(default_factory=list)
    financeRecords: List[FinanceRecordInput] = Field(default_factory=list)
    budgets: List[BudgetInput] = Field(default_factory=list)
    customers: List[CustomerInput] = Field(default_factory=list)
    leads: List[LeadInput] = Field(default_factory=list)


class SimulationRequest(BaseModel):
    snapshot: OrganizationSnapshot
    revenueGrowthDeltaPct: float = 0.0
    headcountDelta: int = 0
    expenseReductionPct: float = 0.0


class RecommendationItem(BaseModel):
    id: str
    domain: Literal["HRMS", "PROJECTS", "FINANCE", "CRM", "CROSS_SYSTEM"]
    severity: Literal["low", "medium", "high", "critical"]
    title: str
    description: str
    suggestedAction: str
    impactScore: int = Field(ge=1, le=100)


class ProjectDelayPrediction(BaseModel):
    projectId: str
    projectName: str
    delayProbability: float
    riskLevel: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    keyDrivers: List[str]


class ResourceUtilizationItem(BaseModel):
    employeeId: str
    fullName: str
    department: str
    workloadPct: float
    classification: Literal["OVERLOADED", "OPTIMAL", "UNDERUTILIZED"]


class BudgetVarianceItem(BaseModel):
    budgetId: str
    category: str
    allocatedAmount: float
    spentAmount: float
    varianceAmount: float
    variancePct: float
    alertLevel: Literal["NORMAL", "WARNING", "CRITICAL"]


class ChurnRiskItem(BaseModel):
    customerId: str
    companyName: str
    annualContractValue: float
    churnProbability: float
    riskTier: Literal["LOW", "MEDIUM", "HIGH"]
    drivers: List[str]


class ForecastPoint(BaseModel):
    period: str
    projectedRevenue: float
    projectedExpense: float
    projectedProfit: float


class AIInsightsResponse(BaseModel):
    organizationId: str
    generatedAt: str
    kpis: dict
    anomalyAlerts: List[RecommendationItem]
    recommendations: List[RecommendationItem]
    crossSystemRecommendations: List[RecommendationItem]
    projectDelayRisks: List[ProjectDelayPrediction]
    resourceUtilization: List[ResourceUtilizationItem]
    budgetVariances: List[BudgetVarianceItem]
    leadConversionTrend: dict
    customerChurnRisks: List[ChurnRiskItem]
    financialTrendInsights: dict
    financialForecast: List[ForecastPoint]
