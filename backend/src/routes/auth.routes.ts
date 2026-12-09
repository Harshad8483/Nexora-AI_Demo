import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { Organization } from '../models/Organization';
import { User } from '../models/User';
import { Invitation } from '../models/Invitation';
import { UserRole } from '../types/roles';
import { validateBody } from '../middleware/validate';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { recordAudit } from '../services/auditService';
import { seedOrganizationDomainData } from '../services/seedService';

const router = Router();

function signToken(user: { _id: any; organizationId: any; role: UserRole; email: string }): string {
  return jwt.sign(
    {
      userId: user._id.toString(),
      organizationId: user.organizationId.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

const registerOrgSchema = z
  .object({
    industrySector: z.string().min(2, 'Industry sector is required'),
    companyName: z.string().min(2, 'Company name is required'),
    adminFullName: z.string().min(2, 'Admin full name is required'),
    companyEmail: z.string().email('Valid company email is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm password is required'),
    setupCode: z.string().min(4, 'Setup code is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const acceptInviteSchema = z
  .object({
    token: z.string().min(10, 'Valid invitation token is required'),
    fullName: z.string().min(2, 'Full name is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * @openapi
 * /auth/register-org:
 *   post:
 *     summary: Register a new organization and Super Admin account
 *     tags: [Auth]
 */
router.post(
  '/register-org',
  validateBody(registerOrgSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { industrySector, companyName, adminFullName, companyEmail, password, setupCode } =
        req.body;

      if (setupCode.trim() !== env.adminSetupCode) {
        throw new AppError('Invalid setup code / admin invitation code', 403);
      }

      const existingUser = await User.findOne({ email: companyEmail.toLowerCase() });
      if (existingUser) {
        throw new AppError('An account with this email already exists', 409);
      }

      const org = await Organization.create({
        name: companyName,
        industrySector,
      });

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        organizationId: org._id,
        fullName: adminFullName,
        email: companyEmail.toLowerCase(),
        passwordHash,
        role: UserRole.SUPER_ADMIN,
        status: 'ACTIVE',
        lastLoginAt: new Date(),
      });

      org.createdBy = user._id;
      await org.save();

      await seedOrganizationDomainData(org._id.toString(), user.email);

      await recordAudit({
        organizationId: org._id.toString(),
        actorId: user._id.toString(),
        actorEmail: user.email,
        actorRole: user.role,
        action: 'ORG_REGISTERED',
        resource: 'Organization',
        resourceId: org._id.toString(),
        details: `Registered organization ${org.name} (${org.industrySector})`,
      });

      const token = signToken(user);
      res.cookie('nexora_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 86400000 });
      res.status(201).json({
        success: true,
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          organizationId: org._id,
        },
        organization: {
          id: org._id,
          name: org.name,
          industrySector: org.industrySector,
          currency: org.currency,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Login user with email and password
 *     tags: [Auth]
 */
router.post('/login', validateBody(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }
    if (user.status !== 'ACTIVE') {
      throw new AppError('Your account access has been revoked. Contact your Super Admin.', 403);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const org = await Organization.findById(user.organizationId);
    const token = signToken(user);

    await recordAudit({
      organizationId: user.organizationId.toString(),
      actorId: user._id.toString(),
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_LOGIN',
      resource: 'User',
      resourceId: user._id.toString(),
    });

    res.cookie('nexora_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 86400000 });
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
      },
      organization: org
        ? {
            id: org._id,
            name: org.name,
            industrySector: org.industrySector,
            currency: org.currency,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('nexora_token');
  res.json({ success: true, message: 'Logged out' });
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const org = await Organization.findById(req.user!.organizationId);
    res.json({
      success: true,
      user: req.user,
      organization: org,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/invitations/validate/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const invite = await Invitation.findOne({ tokenHash });
    if (!invite) {
      throw new AppError('Invitation link is invalid', 404);
    }
    if (invite.status !== 'PENDING') {
      throw new AppError(`Invitation has already been ${invite.status.toLowerCase()}`, 400);
    }
    if (invite.expiresAt.getTime() < Date.now()) {
      invite.status = 'EXPIRED';
      await invite.save();
      throw new AppError('Invitation link has expired', 400);
    }

    const org = await Organization.findById(invite.organizationId);
    res.json({
      success: true,
      invitation: {
        email: invite.email,
        role: invite.role,
        organizationName: org?.name || 'Nexora Organization',
        expiresAt: invite.expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/invitations/accept',
  validateBody(acceptInviteSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, fullName, password } = req.body;
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const invite = await Invitation.findOne({ tokenHash });

      if (!invite || invite.status !== 'PENDING') {
        throw new AppError('Invalid or already used invitation', 400);
      }
      if (invite.expiresAt.getTime() < Date.now()) {
        invite.status = 'EXPIRED';
        await invite.save();
        throw new AppError('Invitation has expired', 400);
      }

      const existing = await User.findOne({ email: invite.email.toLowerCase() });
      if (existing) {
        throw new AppError('A user with this email already exists', 409);
      }

      const passwordHash = await bcrypt.hash(password, 10);
      // Role is strictly taken from the invitation record and cannot be altered by the user
      const user = await User.create({
        organizationId: invite.organizationId,
        fullName,
        email: invite.email.toLowerCase(),
        passwordHash,
        role: invite.role,
        status: 'ACTIVE',
        lastLoginAt: new Date(),
      });

      invite.status = 'ACCEPTED';
      invite.acceptedAt = new Date();
      invite.rawPreviewToken = undefined;
      await invite.save();

      const org = await Organization.findById(invite.organizationId);
      const authToken = signToken(user);

      await recordAudit({
        organizationId: invite.organizationId.toString(),
        actorId: user._id.toString(),
        actorEmail: user.email,
        actorRole: user.role,
        action: 'INVITE_ACCEPTED',
        resource: 'User',
        resourceId: user._id.toString(),
        details: `Accepted invitation with locked role ${invite.role}`,
      });

      res.cookie('nexora_token', authToken, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 86400000 });
      res.status(201).json({
        success: true,
        token: authToken,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          organizationId: user.organizationId,
        },
        organization: org
          ? {
              id: org._id,
              name: org.name,
              industrySector: org.industrySector,
              currency: org.currency,
            }
          : null,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
