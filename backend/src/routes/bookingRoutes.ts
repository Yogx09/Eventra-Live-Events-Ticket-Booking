import { Router, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import type { BookingService } from '../services/bookingService';
import { asyncHandler } from '../utils/asyncHandler';

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/me',
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const bookings = await bookingService.getUserBookings(req.user!.id);
      res.status(200).json({ bookings });
    })
  );

  router.post(
    '/:id/cancel',
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const bookingId = String(req.params.id);
      const result = await bookingService.cancelBooking(req.user!.id, bookingId);
      res.status(200).json(result);
    })
  );

  return router;
}
