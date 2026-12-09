import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { validateBody } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { UserRole } from '../types/roles';
import { Customer } from '../models/Customer';
import { Lead } from '../models/Lead';
import { ClientFeedback } from '../models/ClientFeedback';
import { Project } from '../models/Project';
import { recordAudit } from '../services/auditService';

const router = Router();
router.use(authenticate, authorizeRoles(UserRole.SUPER_ADMIN, UserRole.CRM_MANAGER));

const customerSchema = z.object({
  companyName: z.string().min(2),
  contactName: z.string().min(2),
  email: z.string().email(),
  industry: z.string().min(2),
  tier: z.enum(['ENTERPRISE', 'GROWTH', 'STARTER']).default('GROWTH'),
  annualContractValue: z.number().min(0),
  healthScore: z.number().min(0).max(100).default(80),
  churnRisk: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('LOW'),
  satisfactionScore: z.number().min(1).max(5).default(4.2),
});

const leadSchema = z.object({
  name: z.string().min(2),
  company: z.string().min(2),
  email: z.string().email(),
  source: z.enum(['INBOUND', 'OUTBOUND', 'REFERRAL', 'PARTNER']).default('INBOUND'),
  stage: z.enum(['NEW', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']).default('NEW'),
  estimatedValue: z.number().min(0),
  probabilityPct: z.number().min(0).max(100).default(25),
  assignedTo: z.string().default('Sales Team'),
});

const feedbackSchema = z.object({
  customerId: z.string(),
  projectName: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3),
});

router.get('/overview', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user!.organizationId;
    const [customers, leads, feedback, clientProjects] = await Promise.all([
      Customer.find({ organizationId: orgId }).sort({ annualContractValue: -1 }),
      Lead.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      ClientFeedback.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      Project.find({ organizationId: orgId, clientName: { $exists: true, $ne: '' } }).select(
        'name clientName status progressPct dueDate'
      ),
    ]);

    res.json({
      success: true,
      data: {
        customers,
        leads,
        feedback,
        clientProjects,
        stats: {
          totalCustomers: customers.length,
          totalAcv: customers.reduce((s, c) => s + c.annualContractValue, 0),
          avgHealthScore:
            customers.length > 0
              ? Math.round(customers.reduce((s, c) => s + c.healthScore, 0) / customers.length)
              : 0,
          activeLeadsCount: leads.filter((l) => !['WON', 'LOST'].includes(l.stage)).length,
          pipelineValue: leads
            .filter((l) => !['WON', 'LOST'].includes(l.stage))
            .reduce((s, l) => s + l.estimatedValue, 0),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/customers', validateBody(customerSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const customer = await Customer.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    await recordAudit({
      organizationId: req.user!.organizationId,
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'CUSTOMER_CREATED',
      resource: 'Customer',
      resourceId: customer._id.toString(),
      details: `Added ${customer.companyName} ($${customer.annualContractValue})`,
    });
    res.status(201).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
});

router.post('/leads', validateBody(leadSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const lead = await Lead.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    res.status(201).json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
});

router.patch('/leads/:id/stage', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { stage, probabilityPct } = req.body;
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      { stage, ...(typeof probabilityPct === 'number' ? { probabilityPct } : {}) },
      { new: true }
    );
    if (!lead) throw new AppError('Lead not found', 404);
    res.json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', validateBody(feedbackSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const customer = await Customer.findOne({
      _id: req.body.customerId,
      organizationId: req.user!.organizationId,
    });
    if (!customer) throw new AppError('Customer not found', 404);

    const sentiment =
      req.body.rating >= 4 ? 'POSITIVE' : req.body.rating === 3 ? 'NEUTRAL' : 'NEGATIVE';

    const fb = await ClientFeedback.create({
      organizationId: req.user!.organizationId,
      customerId: customer._id,
      companyName: customer.companyName,
      projectName: req.body.projectName,
      rating: req.body.rating,
      sentiment,
      comment: req.body.comment,
    });
    res.status(201).json({ success: true, data: fb });
  } catch (err) {
    next(err);
  }
});

export default router;
