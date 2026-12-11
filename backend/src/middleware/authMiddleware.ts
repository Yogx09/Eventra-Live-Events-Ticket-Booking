import type { NextFunction, Request, Response } from 'express';
import type { AuthService } from '../services/authService';
import type { PublicUser } from '../types/models';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

export function createAuthMiddleware(authService: AuthService) {
  function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or malformed Authorization header'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Authentication token is required'));
      return;
    }

    const payload = authService.verifyToken(token);
    const user = authService.getUserById(payload.sub);
    if (!user) {
      next(new UnauthorizedError('User account no longer exists'));
      return;
    }

    req.user = user;
    next();
  }

  function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new ForbiddenError('Admin privileges are required for this action'));
      return;
    }
    next();
  }

  return { authenticate, requireAdmin };
}
