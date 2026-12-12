import crypto from 'node:crypto';
import type { DbClient } from '../db/database';
import type {
  BookingRecord,
  BookingStatus,
  BookingWithEvent,
  EventRecord
} from '../types/models';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from '../utils/errors';
import { requirePositiveWholeNumber } from '../utils/validators';
import type { EventService } from './eventService';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingJoinRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

export interface BookTicketsResult {
  booking: BookingRecord;
  event: EventRecord;
}

export class BookingService {
  private readonly db: DbClient;
  private readonly eventService: EventService;

  constructor(db: DbClient, eventService: EventService) {
    this.db = db;
    this.eventService = eventService;
  }

  public async bookTickets(
    userId: string,
    eventId: string,
    rawTickets: unknown
  ): Promise<BookTicketsResult> {
    const tickets = requirePositiveWholeNumber(rawTickets, 'tickets');

    return this.db.transaction(async (tx) => {
      const event = await this.eventService.getEventById(eventId, tx);

      if (event.status === 'coming_soon') {
        throw new BadRequestError('Tickets for this upcoming event are not on sale yet');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) available`
        );
      }

      const updateResult = await tx.run(
        `UPDATE events
         SET seats_available = seats_available - ?, updated_at = ?
         WHERE id = ? AND seats_available >= ?`,
        [tickets, new Date().toISOString(), eventId, tickets]
      );

      if (updateResult.changes === 0) {
        throw new BadRequestError('Not enough seats available for this booking');
      }

      const id = crypto.randomUUID();
      const bookedAt = new Date().toISOString();
      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const status: BookingStatus = 'confirmed';

      await tx.run(
        `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, eventId, tickets, totalPrice, bookedAt, status]
      );

      const booking: BookingRecord = {
        id,
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt,
        status
      };

      const updatedEvent = await this.eventService.getEventById(eventId, tx);
      return { booking, event: updatedEvent };
    });
  }

  public async addSeats(eventId: string, rawSeats: unknown): Promise<EventRecord> {
    const seats = requirePositiveWholeNumber(rawSeats, 'seats');

    return this.db.transaction(async (tx) => {
      await this.eventService.getEventById(eventId, tx);

      await tx.run(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`,
        [seats, new Date().toISOString(), eventId]
      );

      return this.eventService.getEventById(eventId, tx);
    });
  }

  public async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.db.all<BookingJoinRow>(
      `SELECT
         b.id,
         b.user_id,
         b.event_id,
         b.tickets,
         b.total_price,
         b.booked_at,
         b.status,
         e.event_code AS event_code,
         e.name AS event_name,
         e.venue AS event_venue,
         e.category AS event_category,
         e.date_time AS event_date_time,
         e.ticket_price AS event_ticket_price
       FROM bookings b
       INNER JOIN events e ON e.id = b.event_id
       WHERE b.user_id = ?
       ORDER BY b.booked_at DESC`,
      [userId]
    );

    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: Number(row.tickets),
      totalPrice: Number(row.total_price),
      bookedAt: row.booked_at,
      status: row.status,
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        ticketPrice: Number(row.event_ticket_price)
      }
    }));
  }

  public async cancelBooking(userId: string, bookingId: string): Promise<BookTicketsResult> {
    return this.db.transaction(async (tx) => {
      const row = await tx.get<BookingRow>('SELECT * FROM bookings WHERE id = ?', [bookingId]);

      if (!row) {
        throw new NotFoundError('Booking not found');
      }

      if (row.user_id !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (row.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const event = await this.eventService.getEventById(row.event_id, tx);
      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      const now = new Date().toISOString();
      await tx.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [bookingId]);

      await tx.run(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`,
        [row.tickets, now, row.event_id]
      );

      const updatedEvent = await this.eventService.getEventById(row.event_id, tx);
      const booking: BookingRecord = {
        id: row.id,
        userId: row.user_id,
        eventId: row.event_id,
        tickets: Number(row.tickets),
        totalPrice: Number(row.total_price),
        bookedAt: row.booked_at,
        status: 'cancelled'
      };

      return { booking, event: updatedEvent };
    });
  }
}
