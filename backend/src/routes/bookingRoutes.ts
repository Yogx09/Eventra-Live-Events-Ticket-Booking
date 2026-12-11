import { Router, type NextFunction, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import type { BookingService } from '../services/bookingService';

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', (req: AuthenticatedRequest, res: Response) => {
    const bookings = bookingService.getUserBookings(req.user!.id);
    res.status(200).json({ bookings });
  });

  router.post('/:id/cancel', (req: AuthenticatedRequest, res: Response) => {
    const bookingId = String(req.params.id);
    const result = bookingService.cancelBooking(req.user!.id, bookingId);
    res.status(200).json(result);
  });

  return router;
}
