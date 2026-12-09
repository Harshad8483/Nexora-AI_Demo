import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { getAIInsights, runWhatIfSimulation } from '../services/aiClientService';

const router = Router();
router.use(authenticate);

const simulateSchema = z.object({
  revenueGrowthDeltaPct: z.number().min(-80).max(200),
  headcountDelta: z.number().int().min(-50).max(100),
  expenseReductionPct: z.number().min(-50).max(80),
});

router.get('/insights', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = await getAIInsights(req.user!.organizationId, req.user!.role);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/simulate',
  validateBody(simulateSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const data = await runWhatIfSimulation(req.user!.organizationId, req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
