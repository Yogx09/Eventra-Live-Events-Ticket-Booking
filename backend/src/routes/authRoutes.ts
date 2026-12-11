import { Router, type Request, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import type { AuthService } from '../services/authService';
import { asyncHandler } from '../utils/asyncHandler';

export function createAuthRouter(
  authService: AuthService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req: Request, res: Response) => {
      const result = await authService.register(req.body ?? {});
      res.status(201).json(result);
    })
  );

  router.post(
    '/login',
    asyncHandler(async (req: Request, res: Response) => {
      const result = await authService.login(req.body ?? {});
      res.status(200).json(result);
    })
  );

  router.get('/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
