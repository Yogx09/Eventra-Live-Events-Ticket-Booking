import { Router, type Request, type RequestHandler, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware';
import type { BookingService } from '../services/bookingService';
import type { EventService } from '../services/eventService';
import type { InterestService } from '../services/interestService';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequestError } from '../utils/errors';

function parseOptionalNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }
  const num = Number(raw);
  if (Number.isNaN(num)) {
    throw new BadRequestError(`${fieldName} must be a valid number`);
  }
  return num;
}

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
  authenticate: RequestHandler,
  requireAdmin: RequestHandler,
  interestService?: InterestService
): Router {
  const router = Router();

  // All event endpoints require authentication
  router.use(authenticate);

  router.get(
    '/',
    asyncHandler(async (req: Request, res: Response) => {
      const includePast = req.query.includePast === 'true';
      const events = await eventService.listEvents(includePast);
      res.status(200).json({ events });
    })
  );

  router.get(
    '/search',
    asyncHandler(async (req: Request, res: Response) => {
      const events = await eventService.searchEvents({
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
        minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
        maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice'),
        includePast: req.query.includePast === 'true'
      });
      res.status(200).json({ events });
    })
  );

  router.post(
    '/',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const event = await eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    })
  );

  router.put(
    '/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id);
      const event = await eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    })
  );

  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id);
      await eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    })
  );

  router.post(
    '/:id/book',
    asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
      const eventId = String(req.params.id);
      const result = await bookingService.bookTickets(req.user!.id, eventId, req.body?.tickets);
      res.status(201).json(result);
    })
  );

  router.post(
    '/:id/add-seats',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const eventId = String(req.params.id);
      const event = await bookingService.addSeats(eventId, req.body?.seats);
      res.status(200).json({ event });
    })
  );

  if (interestService) {
    router.post(
      '/:id/interest',
      asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const eventId = String(req.params.id);
        const interest = await interestService.markInterested(
          req.user!.id,
          eventId,
          req.body?.reminderOffset
        );
        res.status(200).json({ interest });
      })
    );

    router.delete(
      '/:id/interest',
      asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const eventId = String(req.params.id);
        const removed = await interestService.removeInterest(req.user!.id, eventId);
        res.status(200).json({ removed });
      })
    );
  }

  return router;
}
