import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { validateBody } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { UserRole } from '../types/roles';
import { Department } from '../models/Department';
import { Employee } from '../models/Employee';
import { Attendance } from '../models/Attendance';
import { LeaveRequest } from '../models/LeaveRequest';
import { Payroll } from '../models/Payroll';
import { Recruitment } from '../models/Recruitment';
import { recordAudit } from '../services/auditService';

const router = Router();
router.use(authenticate, authorizeRoles(UserRole.SUPER_ADMIN, UserRole.HR_MANAGER));

const employeeSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  departmentName: z.string().min(2),
  designation: z.string().min(2),
  employmentType: z.enum(['FULL_TIME', 'CONTRACT', 'PART_TIME']).optional(),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'TERMINATED']).optional(),
  baseSalary: z.number().min(0),
  workloadPct: z.number().min(0).max(150).optional(),
});

const departmentSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2).max(10),
  headName: z.string().min(2),
  budgetAllocated: z.number().min(0),
  headcountTarget: z.number().int().min(1),
});

const attendanceSchema = z.object({
  employeeId: z.string(),
  date: z.string(),
  status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'REMOTE']),
  hoursWorked: z.number().min(0).max(24),
});

const leaveSchema = z.object({
  employeeId: z.string(),
  leaveType: z.enum(['ANNUAL', 'SICK', 'PARENTAL', 'UNPAID']),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().min(3),
});

const payrollSchema = z.object({
  employeeId: z.string(),
  month: z.string(),
  bonus: z.number().min(0).default(0),
  deductions: z.number().min(0).default(0),
});

const recruitmentSchema = z.object({
  jobTitle: z.string().min(2),
  departmentName: z.string().min(2),
  openings: z.number().int().min(1),
  applicantsCount: z.number().int().min(0).default(0),
  stage: z.enum(['OPEN', 'INTERVIEWING', 'OFFER', 'CLOSED']).default('OPEN'),
  targetHireDate: z.string(),
});

router.get('/overview', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user!.organizationId;
    const [employees, departments, attendance, leaves, payrolls, recruitments] = await Promise.all([
      Employee.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      Department.find({ organizationId: orgId }).sort({ name: 1 }),
      Attendance.find({ organizationId: orgId }).sort({ date: -1 }).limit(100),
      LeaveRequest.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      Payroll.find({ organizationId: orgId }).sort({ createdAt: -1 }),
      Recruitment.find({ organizationId: orgId }).sort({ createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: {
        employees,
        departments,
        attendance,
        leaves,
        payrolls,
        recruitments,
        stats: {
          totalHeadcount: employees.length,
          activeCount: employees.filter((e) => e.status === 'ACTIVE').length,
          pendingLeaves: leaves.filter((l) => l.status === 'PENDING').length,
          openRequisitions: recruitments.filter((r) => r.stage !== 'CLOSED').length,
          monthlyPayrollTotal: payrolls.reduce((s, p) => s + p.netPay, 0),
          avgWorkloadPct:
            employees.length > 0
              ? Math.round(employees.reduce((s, e) => s + e.workloadPct, 0) / employees.length)
              : 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/employees', validateBody(employeeSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user!.organizationId;
    const count = await Employee.countDocuments({ organizationId: orgId });
    const employee = await Employee.create({
      ...req.body,
      organizationId: orgId,
      employeeCode: `NX-${101 + count}`,
    });
    await recordAudit({
      organizationId: orgId,
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'EMPLOYEE_CREATED',
      resource: 'Employee',
      resourceId: employee._id.toString(),
      details: `Added ${employee.fullName} (${employee.designation})`,
    });
    res.status(201).json({ success: true, data: employee });
  } catch (err) {
    next(err);
  }
});

router.patch('/employees/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const emp = await Employee.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      req.body,
      { new: true }
    );
    if (!emp) throw new AppError('Employee not found', 404);
    res.json({ success: true, data: emp });
  } catch (err) {
    next(err);
  }
});

router.delete('/employees/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const emp = await Employee.findOneAndDelete({
      _id: req.params.id,
      organizationId: req.user!.organizationId,
    });
    if (!emp) throw new AppError('Employee not found', 404);
    res.json({ success: true, message: 'Employee deleted' });
  } catch (err) {
    next(err);
  }
});

router.post('/departments', validateBody(departmentSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const dept = await Department.create({ ...req.body, organizationId: req.user!.organizationId });
    res.status(201).json({ success: true, data: dept });
  } catch (err) {
    next(err);
  }
});

router.post('/attendance', validateBody(attendanceSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const emp = await Employee.findOne({
      _id: req.body.employeeId,
      organizationId: req.user!.organizationId,
    });
    if (!emp) throw new AppError('Employee not found', 404);
    const record = await Attendance.create({
      ...req.body,
      organizationId: req.user!.organizationId,
      employeeName: emp.fullName,
    });
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
});

router.post('/leaves', validateBody(leaveSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const emp = await Employee.findOne({
      _id: req.body.employeeId,
      organizationId: req.user!.organizationId,
    });
    if (!emp) throw new AppError('Employee not found', 404);
    const leave = await LeaveRequest.create({
      ...req.body,
      organizationId: req.user!.organizationId,
      employeeName: emp.fullName,
    });
    res.status(201).json({ success: true, data: leave });
  } catch (err) {
    next(err);
  }
});

router.patch('/leaves/:id/status', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const status = req.body.status as 'APPROVED' | 'REJECTED';
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      throw new AppError('Invalid leave status', 400);
    }
    const leave = await LeaveRequest.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      { status, reviewedBy: req.user!.id },
      { new: true }
    );
    if (!leave) throw new AppError('Leave request not found', 404);
    res.json({ success: true, data: leave });
  } catch (err) {
    next(err);
  }
});

router.post('/payroll', validateBody(payrollSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const emp = await Employee.findOne({
      _id: req.body.employeeId,
      organizationId: req.user!.organizationId,
    });
    if (!emp) throw new AppError('Employee not found', 404);
    const monthlyBase = Math.round(emp.baseSalary / 12);
    const netPay = monthlyBase + req.body.bonus - req.body.deductions;
    const payroll = await Payroll.create({
      organizationId: req.user!.organizationId,
      employeeId: emp._id,
      employeeName: emp.fullName,
      month: req.body.month,
      baseSalary: monthlyBase,
      bonus: req.body.bonus,
      deductions: req.body.deductions,
      netPay,
      status: 'PROCESSED',
    });
    res.status(201).json({ success: true, data: payroll });
  } catch (err) {
    next(err);
  }
});

router.post('/recruitment', validateBody(recruitmentSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const job = await Recruitment.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    res.status(201).json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
});

router.patch('/recruitment/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const job = await Recruitment.findOneAndUpdate(
      { _id: req.params.id, organizationId: req.user!.organizationId },
      req.body,
      { new: true }
    );
    if (!job) throw new AppError('Requisition not found', 404);
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
});

export default router;
