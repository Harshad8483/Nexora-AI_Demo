import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { validateBody } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { UserRole } from '../types/roles';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { Employee } from '../models/Employee';
import { recordAudit } from '../services/auditService';

const router = Router();
router.use(authenticate, authorizeRoles(UserRole.SUPER_ADMIN, UserRole.PROJECT_MANAGER));

const projectSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2).max(12),
  clientName: z.string().optional(),
  managerName: z.string().min(2),
  status: z.enum(['PLANNING', 'IN_PROGRESS', 'AT_RISK', 'COMPLETED', 'ON_HOLD']).default('PLANNING'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  progressPct: z.number().min(0).max(100).default(0),
  budget: z.number().min(0),
  spent: z.number().min(0).default(0),
  startDate: z.string(),
  dueDate: z.string(),
  assignedEmployeeIds: z.array(z.string()).optional(),
});

const taskSchema = z.object({
  projectId: z.string(),
  title: z.string().min(2),
  description: z.string().optional(),
  assigneeId: z.string().optional(),
  assigneeName: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'BLOCKED']).default('TODO'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  estimatedHours: z.number().min(0).default(8),
  loggedHours: z.number().min(0).default(0),
  dueDate: z.string(),
});

router.get('/overview', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user!.organizationId;
    const [projects, tasks, employees] = await Promise.all([
      Project.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      Task.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      Employee.find({ organizationId: orgId }).select('fullName designation departmentName workloadPct status'),
    ]);

    res.json({
      success: true,
      data: {
        projects,
        tasks,
        teamMembers: employees,
        stats: {
          totalProjects: projects.length,
          atRiskCount: projects.filter((p) => p.status === 'AT_RISK').length,
          completedCount: projects.filter((p) => p.status === 'COMPLETED').length,
          blockedTasksCount: tasks.filter((t) => t.status === 'BLOCKED').length,
          avgProgressPct:
            projects.length > 0
              ? Math.round(projects.reduce((s, p) => s + p.progressPct, 0) / projects.length)
              : 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/projects', validateBody(projectSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const project = await Project.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    await recordAudit({
      organizationId: req.user!.organizationId,
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'PROJECT_CREATED',
      resource: 'Project',
      resourceId: project._id.toString(),
      details: `Created project ${project.name}`,
    });
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
});

router.patch('/projects/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      req.body,
      { new: true }
    );
    if (!project) throw new AppError('Project not found', 404);
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
});

router.delete('/projects/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      organizationId: req.user!.organizationId,
    });
    if (!project) throw new AppError('Project not found', 404);
    await Task.deleteMany({ projectId: project._id });
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
});

router.post('/tasks', validateBody(taskSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const project = await Project.findOne({
      _id: req.body.projectId,
      organizationId: req.user!.organizationId,
    });
    if (!project) throw new AppError('Project not found', 404);

    let assigneeName = req.body.assigneeName || 'Unassigned';
    if (req.body.assigneeId) {
      const emp = await Employee.findById(req.body.assigneeId);
      if (emp) assigneeName = emp.fullName;
    }

    const task = await Task.create({
      ...req.body,
      organizationId: req.user!.organizationId,
      projectName: project.name,
      assigneeName,
    });
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

router.patch('/tasks/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      req.body,
      { new: true }
    );
    if (!task) throw new AppError('Task not found', 404);
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

export default router;
