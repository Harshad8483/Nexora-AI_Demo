from datetime import datetime, timezone
import pandas as pd
import numpy as np
from app.ml_models import ml_suite
from app.schemas import (
    AIInsightsResponse,
    BudgetVarianceItem,
    ChurnRiskItem,
    ForecastPoint,
    OrganizationSnapshot,
    ProjectDelayPrediction,
    RecommendationItem,
    ResourceUtilizationItem,
    SimulationRequest,
)


def _month_labels(count: int = 3) -> list[str]:
    now = datetime.now(timezone.utc)
    labels = []
    for offset in range(1, count + 1):
        month = ((now.month - 1 + offset) % 12) + 1
        year = now.year + ((now.month - 1 + offset) // 12)
        labels.append(f"{year}-{month:02d}")
    return labels


def analyze_organization(snapshot: OrganizationSnapshot) -> AIInsightsResponse:
    now_iso = datetime.now(timezone.utc).isoformat()

    # 1. DataFrames via Pandas
    emp_df = pd.DataFrame([e.model_dump() for e in snapshot.employees])
    proj_df = pd.DataFrame([p.model_dump() for p in snapshot.projects])
    fin_df = pd.DataFrame([f.model_dump() for f in snapshot.financeRecords])
    bud_df = pd.DataFrame([b.model_dump() for b in snapshot.budgets])
    cust_df = pd.DataFrame([c.model_dump() for c in snapshot.customers])
    lead_df = pd.DataFrame([l.model_dump() for l in snapshot.leads])

    # 2. KPI Aggregation
    total_employees = int(len(emp_df)) if not emp_df.empty else 0
    avg_workload = float(emp_df["workloadPct"].mean()) if not emp_df.empty else 0.0
    total_payroll = float(emp_df["baseSalary"].sum()) if not emp_df.empty else 0.0

    total_projects = int(len(proj_df)) if not proj_df.empty else 0
    at_risk_projects_count = (
        int((proj_df["status"] == "AT_RISK").sum()) if not proj_df.empty else 0
    )

    total_revenue = (
        float(fin_df.loc[fin_df["type"] == "REVENUE", "amount"].sum())
        if not fin_df.empty
        else 0.0
    )
    total_expense = (
        float(fin_df.loc[fin_df["type"] == "EXPENSE", "amount"].sum())
        if not fin_df.empty
        else 0.0
    )
    net_profit = total_revenue - total_expense
    profit_margin = (net_profit / total_revenue * 100.0) if total_revenue > 0 else 0.0

    total_acv = float(cust_df["annualContractValue"].sum()) if not cust_df.empty else 0.0
    pipeline_value = (
        float(lead_df.loc[~lead_df["stage"].isin(["WON", "LOST"]), "estimatedValue"].sum())
        if not lead_df.empty
        else 0.0
    )

    kpis = {
        "totalEmployees": total_employees,
        "avgWorkloadPct": round(avg_workload, 1),
        "monthlyPayrollLoad": round(total_payroll / 12.0, 2),
        "totalProjects": total_projects,
        "atRiskProjects": at_risk_projects_count,
        "totalRevenue": round(total_revenue, 2),
        "totalExpense": round(total_expense, 2),
        "netProfit": round(net_profit, 2),
        "profitMarginPct": round(profit_margin, 1),
        "totalAcv": round(total_acv, 2),
        "activePipelineValue": round(pipeline_value, 2),
    }

    # 3. Resource Overload / Underutilization
    resource_utilization: list[ResourceUtilizationItem] = []
    overloaded_emps = []
    underutilized_emps = []
    for emp in snapshot.employees:
        if emp.status != "ACTIVE":
            continue
        if emp.workloadPct >= 90:
            cls = "OVERLOADED"
            overloaded_emps.append(emp)
        elif emp.workloadPct <= 55:
            cls = "UNDERUTILIZED"
            underutilized_emps.append(emp)
        else:
            cls = "OPTIMAL"
        resource_utilization.append(
            ResourceUtilizationItem(
                employeeId=emp.id,
                fullName=emp.fullName,
                department=emp.department,
                workloadPct=round(emp.workloadPct, 1),
                classification=cls,
            )
        )

    # 4. Project Delay Risk (Scikit-learn RandomForest)
    project_delay_risks: list[ProjectDelayPrediction] = []
    client_project_risk_map: dict[str, float] = {}
    for proj in snapshot.projects:
        if proj.status == "COMPLETED":
            continue
        prob = ml_suite.predict_project_delay(
            progress_pct=proj.progressPct,
            budget=proj.budget,
            spent=proj.spent,
            blocked_tasks=proj.blockedTasks,
            total_tasks=proj.totalTasks,
            days_remaining=proj.daysRemaining,
            team_workload=proj.avgTeamWorkloadPct,
        )
        drivers = []
        if proj.blockedTasks > 0:
            drivers.append(f"{proj.blockedTasks} blocked task(s)")
        if proj.budget > 0 and (proj.spent / proj.budget) > 0.85 and proj.progressPct < 80:
            drivers.append("Budget burn outpacing progress")
        if proj.avgTeamWorkloadPct > 88:
            drivers.append(f"Team overloaded ({proj.avgTeamWorkloadPct:.0f}%)")
        if proj.daysRemaining <= 14 and proj.progressPct < 75:
            drivers.append(f"Only {proj.daysRemaining} days remaining at {proj.progressPct:.0f}% completion")
        if not drivers:
            drivers.append("Schedule and workload within nominal bounds")

        risk_level = (
            "CRITICAL"
            if prob >= 0.78
            else "HIGH" if prob >= 0.58 else "MEDIUM" if prob >= 0.35 else "LOW"
        )
        project_delay_risks.append(
            ProjectDelayPrediction(
                projectId=proj.id,
                projectName=proj.name,
                delayProbability=prob,
                riskLevel=risk_level,
                keyDrivers=drivers,
            )
        )
        if proj.clientName:
            prev = client_project_risk_map.get(proj.clientName.lower(), 0.0)
            client_project_risk_map[proj.clientName.lower()] = max(prev, prob)

    project_delay_risks.sort(key=lambda x: x.delayProbability, reverse=True)

    # 5. Budget Variance Alerts
    budget_variances: list[BudgetVarianceItem] = []
    for b in snapshot.budgets:
        var_amt = b.spentAmount - b.allocatedAmount
        var_pct = (var_amt / b.allocatedAmount * 100.0) if b.allocatedAmount > 0 else 0.0
        utilization_pct = (b.spentAmount / b.allocatedAmount * 100.0) if b.allocatedAmount > 0 else 0.0
        alert_lvl = (
            "CRITICAL" if utilization_pct >= 100 else "WARNING" if utilization_pct >= 85 else "NORMAL"
        )
        budget_variances.append(
            BudgetVarianceItem(
                budgetId=b.id,
                category=b.departmentOrCategory,
                allocatedAmount=round(b.allocatedAmount, 2),
                spentAmount=round(b.spentAmount, 2),
                varianceAmount=round(var_amt, 2),
                variancePct=round(var_pct, 1),
                alertLevel=alert_lvl,
            )
        )

    # 6. Lead Conversion Trend
    if not lead_df.empty:
        total_leads = len(lead_df)
        won_leads = int((lead_df["stage"] == "WON").sum())
        lost_leads = int((lead_df["stage"] == "LOST").sum())
        closed_leads = won_leads + lost_leads
        conversion_rate = (won_leads / closed_leads * 100.0) if closed_leads > 0 else (won_leads / total_leads * 100.0)
        stage_counts = lead_df["stage"].value_counts().to_dict()
        weighted_pipeline = float((lead_df["estimatedValue"] * (lead_df["probabilityPct"] / 100.0)).sum())
    else:
        total_leads, won_leads, conversion_rate, stage_counts, weighted_pipeline = 0, 0, 0.0, {}, 0.0

    lead_conversion_trend = {
        "totalLeads": total_leads,
        "wonLeads": won_leads,
        "conversionRatePct": round(conversion_rate, 1),
        "weightedPipelineValue": round(weighted_pipeline, 2),
        "stageBreakdown": stage_counts,
        "trendDirection": "UP" if conversion_rate >= 30 else "STEADY" if conversion_rate >= 15 else "NEEDS_ATTENTION",
    }

    # 7. Customer Churn Risk (Scikit-learn LogisticRegression + Project Cross-signal)
    customer_churn_risks: list[ChurnRiskItem] = []
    for cust in snapshot.customers:
        linked_risk = client_project_risk_map.get(cust.companyName.lower(), 0.2)
        churn_prob = ml_suite.predict_customer_churn(
            health_score=cust.healthScore,
            satisfaction_score=cust.satisfactionScore,
            linked_project_risk=linked_risk,
        )
        drivers = []
        if cust.healthScore < 65:
            drivers.append(f"Low health score ({cust.healthScore:.0f}/100)")
        if cust.satisfactionScore < 3.6:
            drivers.append(f"Below-target CSAT ({cust.satisfactionScore:.1f}/5)")
        if linked_risk >= 0.58:
            drivers.append("Linked delivery project at high delay risk")
        if not drivers:
            drivers.append("Healthy engagement & delivery cadence")

        tier = "HIGH" if churn_prob >= 0.60 else "MEDIUM" if churn_prob >= 0.35 else "LOW"
        customer_churn_risks.append(
            ChurnRiskItem(
                customerId=cust.id,
                companyName=cust.companyName,
                annualContractValue=cust.annualContractValue,
                churnProbability=churn_prob,
                riskTier=tier,
                drivers=drivers,
            )
        )
    customer_churn_risks.sort(key=lambda x: x.churnProbability, reverse=True)

    # 8. Financial Trend & Forecasting (Pandas monthly resample + Ridge Regression)
    monthly_rev_series: list[float] = []
    monthly_exp_series: list[float] = []
    monthly_history: list[dict] = []

    if not fin_df.empty:
        fin_df["month"] = fin_df["date"].astype(str).str.slice(0, 7)
        grouped = fin_df.groupby(["month", "type"])["amount"].sum().unstack(fill_value=0.0).sort_index()
        for month_idx, row in grouped.iterrows():
            rev = float(row.get("REVENUE", 0.0))
            exp = float(row.get("EXPENSE", 0.0))
            monthly_rev_series.append(rev)
            monthly_exp_series.append(exp)
            monthly_history.append(
                {
                    "period": str(month_idx),
                    "revenue": round(rev, 2),
                    "expense": round(exp, 2),
                    "profit": round(rev - exp, 2),
                }
            )

    forecast_rev = ml_suite.forecast_series(monthly_rev_series, horizon=3)
    forecast_exp = ml_suite.forecast_series(monthly_exp_series, horizon=3)
    forecast_labels = _month_labels(3)
    financial_forecast = [
        ForecastPoint(
            period=forecast_labels[i],
            projectedRevenue=forecast_rev[i],
            projectedExpense=forecast_exp[i],
            projectedProfit=round(forecast_rev[i] - forecast_exp[i], 2),
        )
        for i in range(3)
    ]

    rev_growth_pct = 0.0
    if len(monthly_rev_series) >= 2 and monthly_rev_series[-2] > 0:
        rev_growth_pct = (monthly_rev_series[-1] - monthly_rev_series[-2]) / monthly_rev_series[-2] * 100.0

    financial_trend_insights = {
        "monthlyHistory": monthly_history,
        "latestRevenueGrowthPct": round(rev_growth_pct, 1),
        "burnRateMonthly": round(float(np.mean(monthly_exp_series)) if monthly_exp_series else 0.0, 2),
        "runwaySignal": "HEALTHY" if net_profit >= 0 else "WATCH",
    }

    # 9. Anomaly Alerts (IsolationForest on expenses + rule checks)
    anomaly_alerts: list[RecommendationItem] = []
    if not fin_df.empty:
        expenses_df = fin_df[fin_df["type"] == "EXPENSE"].reset_index(drop=True)
        if not expenses_df.empty:
            anomaly_indices = ml_suite.detect_numeric_anomalies(expenses_df["amount"].tolist())
            for idx in anomaly_indices[:3]:
                row = expenses_df.iloc[idx]
                anomaly_alerts.append(
                    RecommendationItem(
                        id=f"anom-fin-{idx}",
                        domain="FINANCE",
                        severity="high",
                        title=f"Expense Anomaly in {row['category']}",
                        description=f"Detected unusual expense spike of ${row['amount']:,.0f} on {row['date']}.",
                        suggestedAction="Audit voucher approval and verify vendor invoice against monthly baseline.",
                        impactScore=84,
                    )
                )

    for bv in budget_variances:
        if bv.alertLevel == "CRITICAL":
            anomaly_alerts.append(
                RecommendationItem(
                    id=f"anom-bud-{bv.budgetId}",
                    domain="FINANCE",
                    severity="critical",
                    title=f"Budget Exceeded: {bv.category}",
                    description=f"Spend (${bv.spentAmount:,.0f}) exceeded allocation (${bv.allocatedAmount:,.0f}) by {bv.variancePct:.1f}%.",
                    suggestedAction="Freeze discretionary spend and reallocate contingency reserve.",
                    impactScore=91,
                )
            )

    # 10. Domain Recommendations & Cross-System Intelligence
    recommendations: list[RecommendationItem] = []
    cross_system: list[RecommendationItem] = []

    if overloaded_emps:
        names = ", ".join(e.fullName for e in overloaded_emps[:3])
        recommendations.append(
            RecommendationItem(
                id="rec-hr-overload",
                domain="HRMS",
                severity="high",
                title=f"{len(overloaded_emps)} Employee(s) Above 90% Workload",
                description=f"High burnout risk detected for {names}.",
                suggestedAction="Rebalance sprint tasks toward underutilized specialists or expedite open requisitions.",
                impactScore=86,
            )
        )

    if underutilized_emps and overloaded_emps:
        cross_system.append(
            RecommendationItem(
                id="cross-hr-proj-balance",
                domain="CROSS_SYSTEM",
                severity="high",
                title="Cross-System Capacity Rebalancing Opportunity",
                description=(
                    f"{len(overloaded_emps)} staff are overloaded (>90%) while {len(underutilized_emps)} staff "
                    f"have spare capacity (<55%). Rebalancing can reduce project delay risk."
                ),
                suggestedAction="Reassign non-critical tasks from overloaded engineers to available bench capacity.",
                impactScore=92,
            )
        )

    high_delay_projs = [p for p in project_delay_risks if p.riskLevel in ("HIGH", "CRITICAL")]
    if high_delay_projs:
        top_p = high_delay_projs[0]
        recommendations.append(
            RecommendationItem(
                id=f"rec-proj-{top_p.projectId}",
                domain="PROJECTS",
                severity="critical" if top_p.riskLevel == "CRITICAL" else "high",
                title=f"High Delay Risk: {top_p.projectName}",
                description=f"ML model predicts {top_p.delayProbability*100:.0f}% delay probability ({'; '.join(top_p.keyDrivers)}).",
                suggestedAction="Conduct immediate scope triage and clear blocked dependencies.",
                impactScore=90,
            )
        )

    high_churn_custs = [c for c in customer_churn_risks if c.riskTier == "HIGH"]
    if high_churn_custs:
        top_c = high_churn_custs[0]
        recommendations.append(
            RecommendationItem(
                id=f"rec-crm-{top_c.customerId}",
                domain="CRM",
                severity="high",
                title=f"Churn Risk Alert: {top_c.companyName}",
                description=f"${top_c.annualContractValue:,.0f} ACV account shows {top_c.churnProbability*100:.0f}% churn risk.",
                suggestedAction="Schedule executive QBR and assign dedicated customer success intervention.",
                impactScore=89,
            )
        )

    if high_delay_projs and high_churn_custs:
        cross_system.append(
            RecommendationItem(
                id="cross-proj-crm-fin",
                domain="CROSS_SYSTEM",
                severity="critical",
                title="Delivery Risk Threatening Enterprise Renewal Revenue",
                description=(
                    f"At-risk projects overlap with high-churn accounts (${sum(c.annualContractValue for c in high_churn_custs):,.0f} ACV at stake). "
                    f"Project delays directly elevate Q4 revenue contraction risk."
                ),
                suggestedAction="Pair Project Manager recovery sprint with Finance milestone protection & CRM executive outreach.",
                impactScore=96,
            )
        )

    if not cross_system:
        cross_system.append(
            RecommendationItem(
                id="cross-nominal",
                domain="CROSS_SYSTEM",
                severity="low",
                title="Cross-Domain Operations Aligned",
                description="Workforce utilization, project burn rates, and customer health indicators are balanced.",
                suggestedAction="Maintain weekly executive KPI review and monitor pipeline conversion velocity.",
                impactScore=65,
            )
        )

    if not recommendations:
        recommendations.append(
            RecommendationItem(
                id="rec-baseline-growth",
                domain="FINANCE",
                severity="low",
                title="Pipeline & Margin Optimization Ready",
                description="Current operating metrics support selective expansion in top-converting CRM segments.",
                suggestedAction="Increase allocation toward highest-converting inbound sales channels.",
                impactScore=70,
            )
        )

    return AIInsightsResponse(
        organizationId=snapshot.organizationId,
        generatedAt=now_iso,
        kpis=kpis,
        anomalyAlerts=anomaly_alerts,
        recommendations=recommendations,
        crossSystemRecommendations=cross_system,
        projectDelayRisks=project_delay_risks,
        resourceUtilization=resource_utilization,
        budgetVariances=budget_variances,
        leadConversionTrend=lead_conversion_trend,
        customerChurnRisks=customer_churn_risks,
        financialTrendInsights=financial_trend_insights,
        financialForecast=financial_forecast,
    )


def simulate_what_if(req: SimulationRequest) -> dict:
    base = analyze_organization(req.snapshot)
    base_rev = base.kpis["totalRevenue"]
    base_exp = base.kpis["totalExpense"]

    sim_rev = base_rev * (1.0 + req.revenueGrowthDeltaPct / 100.0)
    avg_salary_monthly = (
        base.kpis["monthlyPayrollLoad"] / max(base.kpis["totalEmployees"], 1)
        if base.kpis["totalEmployees"] > 0
        else 6500.0
    )
    headcount_cost_impact = req.headcountDelta * avg_salary_monthly * 3.0
    sim_exp = (base_exp * (1.0 - req.expenseReductionPct / 100.0)) + headcount_cost_impact
    sim_profit = sim_rev - sim_exp

    return {
        "baseline": {
            "revenue": round(base_rev, 2),
            "expense": round(base_exp, 2),
            "profit": round(base_rev - base_exp, 2),
        },
        "simulated": {
            "revenue": round(sim_rev, 2),
            "expense": round(max(sim_exp, 0.0), 2),
            "profit": round(sim_profit, 2),
            "projectedMarginPct": round((sim_profit / sim_rev * 100.0) if sim_rev > 0 else 0.0, 1),
        },
        "deltaProfit": round(sim_profit - (base_rev - base_exp), 2),
    }
