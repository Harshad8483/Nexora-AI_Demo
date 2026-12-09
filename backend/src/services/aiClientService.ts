import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { Organization } from '../models/Organization';
import { Employee } from '../models/Employee';
import { Attendance } from '../models/Attendance';
import { LeaveRequest } from '../models/LeaveRequest';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { FinanceRecord } from '../models/FinanceRecord';
import { Budget } from '../models/Budget';
import { Customer } from '../models/Customer';
import { Lead } from '../models/Lead';
import { UserRole } from '../types/roles';

export async function buildOrganizationSnapshot(organizationId: string) {
  const [org, employees, attendance, leaves, projects, tasks, financeRecords, budgets, customers, leads] =
    await Promise.all([
      Organization.findById(organizationId).lean(),
      Employee.find({ organizationId }).lean(),
      Attendance.find({ organizationId }).limit(200).lean(),
      LeaveRequest.find({ organizationId }).lean(),
      Project.find({ organizationId }).lean(),
      Task.find({ organizationId }).lean(),
      FinanceRecord.find({ organizationId }).sort({ date: 1 }).lean(),
      Budget.find({ organizationId }).lean(),
      Customer.find({ organizationId }).lean(),
      Lead.find({ organizationId }).lean(),
    ]);

  const empWorkloadMap = new Map<string, number>(
    employees.map((e) => [e._id.toString(), e.workloadPct])
  );

  const now = Date.now();
  const mappedProjects = projects.map((p) => {
    const projTasks = tasks.filter((t) => t.projectId.toString() === p._id.toString());
    const blockedTasks = projTasks.filter((t) => t.status === 'BLOCKED').length;
    const assignedWorkloads = (p.assignedEmployeeIds || [])
      .map((id) => empWorkloadMap.get(id.toString()))
      .filter((w): w is number => typeof w === 'number');
    const avgTeamWorkloadPct =
      assignedWorkloads.length > 0
        ? assignedWorkloads.reduce((a, b) => a + b, 0) / assignedWorkloads.length
        : 75;
    const daysRemaining = Math.ceil((new Date(p.dueDate).getTime() - now) / (1000 * 60 * 60 * 24));

    return {
      id: p._id.toString(),
      name: p.name,
      clientName: p.clientName || null,
      status: p.status,
      priority: p.priority,
      progressPct: p.progressPct,
      budget: p.budget,
      spent: p.spent,
      daysRemaining,
      blockedTasks,
      totalTasks: projTasks.length,
      avgTeamWorkloadPct,
    };
  });

  return {
    organizationId,
    organizationName: org?.name || 'Organization',
    employees: employees.map((e) => ({
      id: e._id.toString(),
      fullName: e.fullName,
      department: e.departmentName,
      designation: e.designation,
      status: e.status,
      baseSalary: e.baseSalary,
      workloadPct: e.workloadPct,
    })),
    attendance: attendance.map((a) => ({
      employeeId: a.employeeId.toString(),
      status: a.status,
      hoursWorked: a.hoursWorked,
      date: a.date,
    })),
    leaves: leaves.map((l) => ({
      employeeId: l.employeeId.toString(),
      leaveType: l.leaveType,
      status: l.status,
    })),
    projects: mappedProjects,
    financeRecords: financeRecords.map((f) => ({
      id: f._id.toString(),
      type: f.type,
      category: f.category,
      amount: f.amount,
      date: new Date(f.date).toISOString().slice(0, 10),
      status: f.status,
    })),
    budgets: budgets.map((b) => ({
      id: b._id.toString(),
      departmentOrCategory: b.departmentOrCategory,
      allocatedAmount: b.allocatedAmount,
      spentAmount: b.spentAmount,
    })),
    customers: customers.map((c) => ({
      id: c._id.toString(),
      companyName: c.companyName,
      tier: c.tier,
      annualContractValue: c.annualContractValue,
      healthScore: c.healthScore,
      satisfactionScore: c.satisfactionScore,
    })),
    leads: leads.map((l) => ({
      id: l._id.toString(),
      name: l.name,
      company: l.company,
      stage: l.stage,
      estimatedValue: l.estimatedValue,
      probabilityPct: l.probabilityPct,
    })),
  };
}

function computeFallbackInsights(snapshot: Awaited<ReturnType<typeof buildOrganizationSnapshot>>) {
  const totalRevenue = snapshot.financeRecords
    .filter((r) => r.type === 'REVENUE')
    .reduce((sum, r) => sum + r.amount, 0);
  const totalExpense = snapshot.financeRecords
    .filter((r) => r.type === 'EXPENSE')
    .reduce((sum, r) => sum + r.amount, 0);
  const netProfit = totalRevenue - totalExpense;
  const avgWorkload =
    snapshot.employees.length > 0
      ? snapshot.employees.reduce((s, e) => s + e.workloadPct, 0) / snapshot.employees.length
      : 0;

  return {
    organizationId: snapshot.organizationId,
    generatedAt: new Date().toISOString(),
    engineMode: 'fallback-heuristic',
    kpis: {
      totalEmployees: snapshot.employees.length,
      avgWorkloadPct: Math.round(avgWorkload * 10) / 10,
      monthlyPayrollLoad: Math.round(
        snapshot.employees.reduce((s, e) => s + e.baseSalary, 0) / 12
      ),
      totalProjects: snapshot.projects.length,
      atRiskProjects: snapshot.projects.filter((p) => p.status === 'AT_RISK').length,
      totalRevenue,
      totalExpense,
      netProfit,
      profitMarginPct: totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 1000) / 10 : 0,
      totalAcv: snapshot.customers.reduce((s, c) => s + c.annualContractValue, 0),
      activePipelineValue: snapshot.leads
        .filter((l) => !['WON', 'LOST'].includes(l.stage))
        .reduce((s, l) => s + l.estimatedValue, 0),
    },
    anomalyAlerts: [],
    recommendations: snapshot.employees
      .filter((e) => e.workloadPct >= 90)
      .slice(0, 1)
      .map((e) => ({
        id: `hr-${e.id}`,
        domain: 'HRMS',
        severity: 'high',
        title: `Workload Overload: ${e.fullName}`,
        description: `Operating at ${e.workloadPct}% capacity.`,
        suggestedAction: 'Reassign sprint tasks to available team members.',
        impactScore: 85,
      })),
    crossSystemRecommendations: [
      {
        id: 'cross-fallback',
        domain: 'CROSS_SYSTEM',
        severity: 'medium',
        title: 'AI Engine Fallback Mode Active',
        description:
          'FastAPI ML service is offline; displaying real-time heuristic aggregation.',
        suggestedAction: 'Start FastAPI AI Engine on port 8000 for Scikit-learn predictions.',
        impactScore: 70,
      },
    ],
    projectDelayRisks: snapshot.projects.map((p) => ({
      projectId: p.id,
      projectName: p.name,
      delayProbability: p.status === 'AT_RISK' ? 0.78 : 0.24,
      riskLevel: p.status === 'AT_RISK' ? 'HIGH' : 'LOW',
      keyDrivers: p.blockedTasks > 0 ? [`${p.blockedTasks} blocked task(s)`] : ['On schedule'],
    })),
    resourceUtilization: snapshot.employees.map((e) => ({
      employeeId: e.id,
      fullName: e.fullName,
      department: e.department,
      workloadPct: e.workloadPct,
      classification:
        e.workloadPct >= 90 ? 'OVERLOADED' : e.workloadPct <= 55 ? 'UNDERUTILIZED' : 'OPTIMAL',
    })),
    budgetVariances: snapshot.budgets.map((b) => ({
      budgetId: b.id,
      category: b.departmentOrCategory,
      allocatedAmount: b.allocatedAmount,
      spentAmount: b.spentAmount,
      varianceAmount: b.spentAmount - b.allocatedAmount,
      variancePct:
        b.allocatedAmount > 0
          ? Math.round(((b.spentAmount - b.allocatedAmount) / b.allocatedAmount) * 1000) / 10
          : 0,
      alertLevel:
        b.spentAmount >= b.allocatedAmount
          ? 'CRITICAL'
          : b.spentAmount >= b.allocatedAmount * 0.85
            ? 'WARNING'
            : 'NORMAL',
    })),
    leadConversionTrend: {
      totalLeads: snapshot.leads.length,
      wonLeads: snapshot.leads.filter((l) => l.stage === 'WON').length,
      conversionRatePct: 25,
      weightedPipelineValue: snapshot.leads.reduce(
        (s, l) => s + l.estimatedValue * (l.probabilityPct / 100),
        0
      ),
      stageBreakdown: {},
      trendDirection: 'STEADY',
    },
    customerChurnRisks: snapshot.customers.map((c) => ({
      customerId: c.id,
      companyName: c.companyName,
      annualContractValue: c.annualContractValue,
      churnProbability: c.healthScore < 60 ? 0.72 : 0.18,
      riskTier: c.healthScore < 60 ? 'HIGH' : c.healthScore < 75 ? 'MEDIUM' : 'LOW',
      drivers: c.healthScore < 60 ? ['Low health score'] : ['Healthy engagement'],
    })),
    financialTrendInsights: {
      monthlyHistory: [],
      latestRevenueGrowthPct: 0,
      burnRateMonthly: 0,
      runwaySignal: netProfit >= 0 ? 'HEALTHY' : 'WATCH',
    },
    financialForecast: [],
  };
}

export function scopeInsightsByRole(insights: any, role: UserRole) {
  if (role === UserRole.SUPER_ADMIN) {
    return { ...insights, scopedDomain: 'ALL' };
  }

  const domainMap: Record<UserRole, string> = {
    [UserRole.SUPER_ADMIN]: 'ALL',
    [UserRole.HR_MANAGER]: 'HRMS',
    [UserRole.PROJECT_MANAGER]: 'PROJECTS',
    [UserRole.FINANCE_MANAGER]: 'FINANCE',
    [UserRole.CRM_MANAGER]: 'CRM',
  };

  const targetDomain = domainMap[role];

  return {
    organizationId: insights.organizationId,
    generatedAt: insights.generatedAt,
    engineMode: insights.engineMode || 'fastapi-ml',
    scopedDomain: targetDomain,
    kpis: insights.kpis,
    anomalyAlerts: (insights.anomalyAlerts || []).filter((a: any) => a.domain === targetDomain),
    recommendations: (insights.recommendations || []).filter(
      (r: any) => r.domain === targetDomain
    ),
    crossSystemRecommendations: insights.crossSystemRecommendations || [],
    projectDelayRisks: targetDomain === 'PROJECTS' ? insights.projectDelayRisks : [],
    resourceUtilization:
      targetDomain === 'HRMS' || targetDomain === 'PROJECTS' ? insights.resourceUtilization : [],
    budgetVariances: targetDomain === 'FINANCE' ? insights.budgetVariances : [],
    leadConversionTrend: targetDomain === 'CRM' ? insights.leadConversionTrend : null,
    customerChurnRisks: targetDomain === 'CRM' ? insights.customerChurnRisks : [],
    financialTrendInsights: targetDomain === 'FINANCE' ? insights.financialTrendInsights : null,
    financialForecast: targetDomain === 'FINANCE' ? insights.financialForecast : [],
  };
}

export async function getAIInsights(organizationId: string, role: UserRole) {
  const snapshot = await buildOrganizationSnapshot(organizationId);
  try {
    const response = await axios.post(`${env.aiServiceUrl}/api/v1/analyze`, snapshot, {
      timeout: 8000,
    });
    return scopeInsightsByRole({ ...response.data, engineMode: 'fastapi-ml' }, role);
  } catch (err) {
    logger.warn({ err }, 'AI service unreachable, using fallback heuristic analyzer');
    return scopeInsightsByRole(computeFallbackInsights(snapshot), role);
  }
}

export async function runWhatIfSimulation(
  organizationId: string,
  params: { revenueGrowthDeltaPct: number; headcountDelta: number; expenseReductionPct: number }
) {
  const snapshot = await buildOrganizationSnapshot(organizationId);
  try {
    const response = await axios.post(
      `${env.aiServiceUrl}/api/v1/simulate`,
      { snapshot, ...params },
      { timeout: 8000 }
    );
    return response.data;
  } catch {
    const baseRev = snapshot.financeRecords
      .filter((r) => r.type === 'REVENUE')
      .reduce((s, r) => s + r.amount, 0);
    const baseExp = snapshot.financeRecords
      .filter((r) => r.type === 'EXPENSE')
      .reduce((s, r) => s + r.amount, 0);
    const simRev = baseRev * (1 + params.revenueGrowthDeltaPct / 100);
    const simExp = baseExp * (1 - params.expenseReductionPct / 100) + params.headcountDelta * 19500;
    const simProfit = simRev - simExp;
    return {
      baseline: { revenue: baseRev, expense: baseExp, profit: baseRev - baseExp },
      simulated: {
        revenue: Math.round(simRev),
        expense: Math.round(Math.max(simExp, 0)),
        profit: Math.round(simProfit),
        projectedMarginPct: simRev > 0 ? Math.round((simProfit / simRev) * 1000) / 10 : 0,
      },
      deltaProfit: Math.round(simProfit - (baseRev - baseExp)),
    };
  }
}
