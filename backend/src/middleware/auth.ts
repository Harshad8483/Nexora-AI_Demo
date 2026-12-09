import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/User';
import { UserRole } from '../types/roles';

export interface AuthPayload {
  userId: string;
  organizationId: string;
  role: UserRole;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    organizationId: string;
    role: UserRole;
    email: string;
    fullName: string;
  };
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const cookieToken = req.cookies?.nexora_token as string | undefined;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : cookieToken;

    if (!token) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user || user.status !== 'ACTIVE') {
      res.status(401).json({ success: false, message: 'Session invalid or access revoked' });
      return;
    }

    req.user = {
      id: user._id.toString(),
      organizationId: user.organizationId.toString(),
      role: user.role,
      email: user.email,
      fullName: user.fullName,
    };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}
