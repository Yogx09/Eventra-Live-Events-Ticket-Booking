import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AuthService } from '../services/authService';
import type { PublicUser } from '../types/models';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

export function createAuthMiddleware(authService: AuthService): {
  authenticate: RequestHandler;
  requireAdmin: RequestHandler;
} {
  const authenticate: RequestHandler = async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const header = req.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing or malformed Authorization header');
      }

      const token = header.slice('Bearer '.length).trim();
      if (!token) {
        throw new UnauthorizedError('Authentication token is required');
      }

      const payload = authService.verifyToken(token);
      const user = await authService.getUserById(payload.sub);
      if (!user) {
        throw new UnauthorizedError('User account no longer exists');
      }

      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };

  const requireAdmin: RequestHandler = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new ForbiddenError('Admin privileges are required for this action'));
      return;
    }
    next();
  };

  return { authenticate, requireAdmin };
}
