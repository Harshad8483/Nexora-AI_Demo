import { Router, Response, NextFunction } from 'express';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { Employee } from '../models/Employee';
import { Department } from '../models/Department';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { FinanceRecord } from '../models/FinanceRecord';
import { Budget } from '../models/Budget';
import { Customer } from '../models/Customer';
import { Lead } from '../models/Lead';
import { Notification } from '../models/Notification';
import { AuditLog } from '../models/AuditLog';
import { getAIInsights } from '../services/aiClientService';

const router = Router();
router.use(authenticate);

router.get('/summary', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user!.organizationId;
    const role = req.user!.role;

    const [
      employees,
      departments,
      projects,
      tasks,
      financeRecords,
      budgets,
      customers,
      leads,
      notifications,
      recentActivities,
      aiInsights,
    ] = await Promise.all([
      Employee.find({ organizationId: orgId }).lean(),
      Department.find({ organizationId: orgId }).lean(),
      Project.find({ organizationId: orgId }).lean(),
      Task.find({ organizationId: orgId }).lean(),
      FinanceRecord.find({ organizationId: orgId }).sort({ date: 1 }).lean(),
      Budget.find({ organizationId: orgId }).lean(),
      Customer.find({ organizationId: orgId }).lean(),
      Lead.find({ organizationId: orgId }).lean(),
      Notification.find({ organizationId: orgId, targetRoles: role })
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      AuditLog.find({ organizationId: orgId }).sort({ createdAt: -1 }).limit(10).lean(),
      getAIInsights(orgId, role),
    ]);

    const totalRevenue = financeRecords
      .filter((f) => f.type === 'REVENUE')
      .reduce((s, f) => s + f.amount, 0);
    const totalExpense = financeRecords
      .filter((f) => f.type === 'EXPENSE')
      .reduce((s, f) => s + f.amount, 0);

    // Monthly Finance Series
    const monthlyMap = new Map<string, { month: string; revenue: number; expense: number }>();
    for (const r of financeRecords) {
      const month = new Date(r.date).toISOString().slice(0, 7);
      const entry = monthlyMap.get(month) || { month, revenue: 0, expense: 0 };
      if (r.type === 'REVENUE') entry.revenue += r.amount;
      else entry.expense += r.amount;
      monthlyMap.set(month, entry);
    }

    const pipelineStages = ['NEW', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'].map(
      (stage) => {
        const items = leads.filter((l) => l.stage === stage);
        return {
          stage,
          count: items.length,
          value: items.reduce((s, i) => s + i.estimatedValue, 0),
        };
      }
    );

    res.json({
      success: true,
      data: {
        workforceSummary: {
          totalEmployees: employees.length,
          activeEmployees: employees.filter((e) => e.status === 'ACTIVE').length,
          departmentsCount: departments.length,
          avgWorkloadPct:
            employees.length > 0
              ? Math.round(employees.reduce((s, e) => s + e.workloadPct, 0) / employees.length)
              : 0,
        },
        projectHealthSummary: {
          totalProjects: projects.length,
          inProgress: projects.filter((p) => p.status === 'IN_PROGRESS').length,
          atRisk: projects.filter((p) => p.status === 'AT_RISK').length,
          completed: projects.filter((p) => p.status === 'COMPLETED').length,
          blockedTasks: tasks.filter((t) => t.status === 'BLOCKED').length,
          projects: projects.map((p) => ({
            id: p._id,
            name: p.name,
            status: p.status,
            progressPct: p.progressPct,
            budget: p.budget,
            spent: p.spent,
          })),
        },
        financeSummary: {
          totalRevenue,
          totalExpense,
          netProfit: totalRevenue - totalExpense,
          profitMarginPct:
            totalRevenue > 0
              ? Math.round(((totalRevenue - totalExpense) / totalRevenue) * 1000) / 10
              : 0,
          monthlySeries: Array.from(monthlyMap.values()),
          budgetsCount: budgets.length,
        },
        crmPipelineSummary: {
          totalCustomers: customers.length,
          totalAcv: customers.reduce((s, c) => s + c.annualContractValue, 0),
          highChurnCount: customers.filter((c) => c.churnRisk === 'HIGH').length,
          activeLeads: leads.filter((l) => !['WON', 'LOST'].includes(l.stage)).length,
          pipelineValue: leads
            .filter((l) => !['WON', 'LOST'].includes(l.stage))
            .reduce((s, l) => s + l.estimatedValue, 0),
          pipelineStages,
        },
        aiRecommendations: [
          ...(aiInsights.crossSystemRecommendations || []),
          ...(aiInsights.recommendations || []),
        ].slice(0, 6),
        notifications,
        recentActivities,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/notifications/:id/read',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await Notification.findOneAndUpdate(
        { _id: req.params.id, organizationId: req.user!.organizationId },
        { $addToSet: { readBy: req.user!.id } }
      );
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
