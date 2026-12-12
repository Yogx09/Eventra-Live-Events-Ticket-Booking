import { Router, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import type { InterestService } from '../services/interestService';
import { asyncHandler } from '../utils/asyncHandler';

export function createInterestRouter(
  interestService: InterestService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/me',
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const interests = await interestService.getUserInterests(req.user!.id);
      res.status(200).json({ interests });
    })
  );

  return router;
}
