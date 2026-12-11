import { Router } from 'express';
import type { AuthService } from '../services/authService';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import type { NextFunction, Request, Response } from 'express';

export function createAuthRouter(
  authService: AuthService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.post('/register', (req: Request, res: Response) => {
    const result = authService.register(req.body ?? {});
    res.status(201).json(result);
  });

  router.post('/login', (req: Request, res: Response) => {
    const result = authService.login(req.body ?? {});
    res.status(200).json(result);
  });

  router.get('/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
