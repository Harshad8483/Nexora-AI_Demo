import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { validateBody } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { UserRole } from '../types/roles';
import { FinanceRecord } from '../models/FinanceRecord';
import { Budget } from '../models/Budget';
import { recordAudit } from '../services/auditService';

const router = Router();
router.use(authenticate, authorizeRoles(UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER));

const financeRecordSchema = z.object({
  type: z.enum(['REVENUE', 'EXPENSE']),
  category: z.string().min(2),
  description: z.string().min(2),
  amount: z.number().positive(),
  date: z.string(),
  status: z.enum(['CLEARED', 'PENDING']).default('CLEARED'),
});

const budgetSchema = z.object({
  departmentOrCategory: z.string().min(2),
  period: z.string().min(2),
  allocatedAmount: z.number().positive(),
  spentAmount: z.number().min(0).default(0),
});

router.get('/overview', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user!.organizationId;
    const [records, budgets] = await Promise.all([
      FinanceRecord.find({ organizationId: orgId }).sort({ date: -1 }),
      Budget.find({ organizationId: orgId }).sort({ createdAt: -1 }),
    ]);

    const totalRevenue = records
      .filter((r) => r.type === 'REVENUE')
      .reduce((s, r) => s + r.amount, 0);
    const totalExpense = records
      .filter((r) => r.type === 'EXPENSE')
      .reduce((s, r) => s + r.amount, 0);
    const netProfit = totalRevenue - totalExpense;

    const monthlyMap = new Map<string, { month: string; revenue: number; expense: number; netCashFlow: number }>();
    for (const r of [...records].reverse()) {
      const month = new Date(r.date).toISOString().slice(0, 7);
      const entry = monthlyMap.get(month) || { month, revenue: 0, expense: 0, netCashFlow: 0 };
      if (r.type === 'REVENUE') entry.revenue += r.amount;
      else entry.expense += r.amount;
      entry.netCashFlow = entry.revenue - entry.expense;
      monthlyMap.set(month, entry);
    }

    res.json({
      success: true,
      data: {
        records,
        budgets,
        cashFlowSeries: Array.from(monthlyMap.values()),
        stats: {
          totalRevenue,
          totalExpense,
          netProfit,
          profitMarginPct:
            totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 1000) / 10 : 0,
          totalBudgetAllocated: budgets.reduce((s, b) => s + b.allocatedAmount, 0),
          totalBudgetSpent: budgets.reduce((s, b) => s + b.spentAmount, 0),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/records', validateBody(financeRecordSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const record = await FinanceRecord.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    await recordAudit({
      organizationId: req.user!.organizationId,
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: `FINANCE_${record.type}_RECORDED`,
      resource: 'FinanceRecord',
      resourceId: record._id.toString(),
      details: `${record.category}: $${record.amount}`,
    });
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
});

router.delete('/records/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const rec = await FinanceRecord.findOneAndDelete({
      _id: req.params.id,
      organizationId: req.user!.organizationId,
    });
    if (!rec) throw new AppError('Finance record not found', 404);
    res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    next(err);
  }
});

router.post('/budgets', validateBody(budgetSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const budget = await Budget.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    res.status(201).json({ success: true, data: budget });
  } catch (err) {
    next(err);
  }
});

router.patch('/budgets/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      req.body,
      { new: true }
    );
    if (!budget) throw new AppError('Budget not found', 404);
    res.json({ success: true, data: budget });
  } catch (err) {
    next(err);
  }
});

export default router;
