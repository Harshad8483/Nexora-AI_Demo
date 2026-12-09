import crypto from 'crypto';
import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { validateBody } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { User } from '../models/User';
import { Invitation } from '../models/Invitation';
import { Organization } from '../models/Organization';
import { AuditLog } from '../models/AuditLog';
import { INVITABLE_ROLES, ROLE_LABELS, UserRole } from '../types/roles';
import { sendInvitationEmail } from '../services/emailService';
import { recordAudit } from '../services/auditService';

const router = Router();
router.use(authenticate, authorizeRoles(UserRole.SUPER_ADMIN));

const inviteSchema = z.object({
  email: z.string().email('Valid email required'),
  role: z.enum([
    UserRole.HR_MANAGER,
    UserRole.PROJECT_MANAGER,
    UserRole.FINANCE_MANAGER,
    UserRole.CRM_MANAGER,
  ]),
});

const updateRoleSchema = z.object({
  role: z.enum([
    UserRole.SUPER_ADMIN,
    UserRole.HR_MANAGER,
    UserRole.PROJECT_MANAGER,
    UserRole.FINANCE_MANAGER,
    UserRole.CRM_MANAGER,
  ]),
});

const updateOrgSchema = z.object({
  name: z.string().min(2).optional(),
  industrySector: z.string().min(2).optional(),
  currency: z.string().min(3).max(5).optional(),
  fiscalYearStart: z.string().optional(),
  settings: z
    .object({
      aiInsightsEnabled: z.boolean().optional(),
      autoRiskAlerts: z.boolean().optional(),
      budgetAlertThresholdPct: z.number().min(50).max(120).optional(),
      overloadThresholdPct: z.number().min(60).max(120).optional(),
    })
    .optional(),
});

router.get('/users', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const users = await User.find({ organizationId: req.user!.organizationId })
      .select('-passwordHash')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

router.get('/invitations', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const invitations = await Invitation.find({ organizationId: req.user!.organizationId }).sort({
      createdAt: -1,
    });
    const data = invitations.map((inv) => ({
      id: inv._id,
      email: inv.email,
      role: inv.role,
      status: inv.status,
      expiresAt: inv.expiresAt,
      createdAt: inv.createdAt,
      inviteUrl: inv.rawPreviewToken
        ? `${env.frontendUrl}/accept-invite?token=${inv.rawPreviewToken}`
        : null,
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/invitations',
  validateBody(inviteSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { email, role } = req.body as { email: string; role: UserRole };
      if (!INVITABLE_ROLES.includes(role)) {
        throw new AppError('Role cannot be invited', 400);
      }

      const normalizedEmail = email.toLowerCase();
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        throw new AppError('A user with this email is already registered', 409);
      }

      // Cancel any older pending invite for same email in org
      await Invitation.updateMany(
        { organizationId: req.user!.organizationId, email: normalizedEmail, status: 'PENDING' },
        { status: 'REVOKED' }
      );

      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

      const invite = await Invitation.create({
        organizationId: req.user!.organizationId,
        email: normalizedEmail,
        role,
        tokenHash,
        rawPreviewToken: rawToken,
        invitedBy: req.user!.id,
        status: 'PENDING',
        expiresAt,
      });

      const org = await Organization.findById(req.user!.organizationId);
      const inviteUrl = `${env.frontendUrl}/accept-invite?token=${rawToken}`;

      const emailResult = await sendInvitationEmail({
        to: normalizedEmail,
        organizationName: org?.name || 'Nexora Organization',
        roleLabel: ROLE_LABELS[role],
        invitedByName: req.user!.fullName,
        inviteUrl,
      });

      await recordAudit({
        organizationId: req.user!.organizationId,
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'INVITATION_CREATED',
        resource: 'Invitation',
        resourceId: invite._id.toString(),
        details: `Invited ${normalizedEmail} as ${role}`,
      });

      res.status(201).json({
        success: true,
        invitation: {
          id: invite._id,
          email: invite.email,
          role: invite.role,
          status: invite.status,
          expiresAt: invite.expiresAt,
          inviteUrl,
        },
        emailStatus: emailResult,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/invitations/:id/resend',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const existing = await Invitation.findOne({
        _id: req.params.id,
        organizationId: req.user!.organizationId,
      });
      if (!existing) throw new AppError('Invitation not found', 404);
      if (existing.status === 'ACCEPTED') {
        throw new AppError('Invitation was already accepted', 400);
      }

      const rawToken = crypto.randomBytes(24).toString('hex');
      existing.tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      existing.rawPreviewToken = rawToken;
      existing.status = 'PENDING';
      existing.expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
      await existing.save();

      const org = await Organization.findById(req.user!.organizationId);
      const inviteUrl = `${env.frontendUrl}/accept-invite?token=${rawToken}`;
      const emailResult = await sendInvitationEmail({
        to: existing.email,
        organizationName: org?.name || 'Nexora Organization',
        roleLabel: ROLE_LABELS[existing.role],
        invitedByName: req.user!.fullName,
        inviteUrl,
      });

      await recordAudit({
        organizationId: req.user!.organizationId,
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'INVITATION_RESENT',
        resource: 'Invitation',
        resourceId: existing._id.toString(),
        details: `Resent invitation to ${existing.email}`,
      });

      res.json({
        success: true,
        inviteUrl,
        emailStatus: emailResult,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/users/:id/role',
  validateBody(updateRoleSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findOne({
        _id: req.params.id,
        organizationId: req.user!.organizationId,
      }).select('-passwordHash');
      if (!user) throw new AppError('User not found', 404);
      if (user._id.toString() === req.user!.id) {
        throw new AppError('Cannot change your own Super Admin role', 400);
      }

      const previousRole = user.role;
      user.role = req.body.role;
      await user.save();

      await recordAudit({
        organizationId: req.user!.organizationId,
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'USER_ROLE_UPDATED',
        resource: 'User',
        resourceId: user._id.toString(),
        details: `Changed ${user.email} role from ${previousRole} to ${user.role}`,
      });

      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/users/:id/revoke',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findOne({
        _id: req.params.id,
        organizationId: req.user!.organizationId,
      }).select('-passwordHash');
      if (!user) throw new AppError('User not found', 404);
      if (user._id.toString() === req.user!.id) {
        throw new AppError('Cannot revoke your own account', 400);
      }

      user.status = 'REVOKED';
      await user.save();

      await recordAudit({
        organizationId: req.user!.organizationId,
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'USER_ACCESS_REVOKED',
        resource: 'User',
        resourceId: user._id.toString(),
        details: `Revoked access for ${user.email}`,
      });

      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/users/:id/activate',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findOne({
        _id: req.params.id,
        organizationId: req.user!.organizationId,
      }).select('-passwordHash');
      if (!user) throw new AppError('User not found', 404);

      user.status = 'ACTIVE';
      await user.save();

      await recordAudit({
        organizationId: req.user!.organizationId,
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'USER_ACCESS_RESTORED',
        resource: 'User',
        resourceId: user._id.toString(),
        details: `Restored access for ${user.email}`,
      });

      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/audit-logs', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const logs = await AuditLog.find({ organizationId: req.user!.organizationId })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
});

router.get('/organization', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const org = await Organization.findById(req.user!.organizationId);
    res.json({ success: true, data: org });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/organization',
  validateBody(updateOrgSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const org = await Organization.findByIdAndUpdate(req.user!.organizationId, req.body, {
        new: true,
      });
      await recordAudit({
        organizationId: req.user!.organizationId,
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'ORG_SETTINGS_UPDATED',
        resource: 'Organization',
        resourceId: req.user!.organizationId,
      });
      res.json({ success: true, data: org });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
