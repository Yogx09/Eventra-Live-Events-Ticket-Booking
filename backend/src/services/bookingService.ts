import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database';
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
  private readonly db: DatabaseSync;
  private readonly eventService: EventService;

  constructor(db: DatabaseSync, eventService: EventService) {
    this.db = db;
    this.eventService = eventService;
  }

  public bookTickets(userId: string, eventId: string, rawTickets: unknown): BookTicketsResult {
    if (typeof rawTickets !== 'number' || !Number.isInteger(rawTickets) || rawTickets < 1) {
      throw new BadRequestError('tickets must be a whole number of at least 1');
    }
    const tickets = rawTickets;

    return runInTransaction(this.db, () => {
      const event = this.eventService.getEventById(eventId);

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) available`
        );
      }

      const updateResult = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(tickets, new Date().toISOString(), eventId, tickets);

      if (Number(updateResult.changes) === 0) {
        throw new BadRequestError('Not enough seats available for this booking');
      }

      const id = crypto.randomUUID();
      const bookedAt = new Date().toISOString();
      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const status: BookingStatus = 'confirmed';

      this.db
        .prepare(
          `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(id, userId, eventId, tickets, totalPrice, bookedAt, status);

      const booking: BookingRecord = {
        id,
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt,
        status
      };

      const updatedEvent = this.eventService.getEventById(eventId);
      return { booking, event: updatedEvent };
    });
  }

  public addSeats(eventId: string, rawSeats: unknown): EventRecord {
    if (typeof rawSeats !== 'number' || !Number.isInteger(rawSeats) || rawSeats < 1) {
      throw new BadRequestError('seats must be a whole number of at least 1');
    }

    return runInTransaction(this.db, () => {
      this.eventService.getEventById(eventId);

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(rawSeats, new Date().toISOString(), eventId);

      return this.eventService.getEventById(eventId);
    });
  }

  public getUserBookings(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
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
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as unknown as BookingJoinRow[];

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

  public cancelBooking(userId: string, bookingId: string): BookTicketsResult {
    return runInTransaction(this.db, () => {
      const row = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(bookingId) as BookingRow | undefined;

      if (!row) {
        throw new NotFoundError('Booking not found');
      }

      if (row.user_id !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (row.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const event = this.eventService.getEventById(row.event_id);
      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      const now = new Date().toISOString();
      this.db
        .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?")
        .run(bookingId);

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(Number(row.tickets), now, row.event_id);

      const booking: BookingRecord = {
        id: row.id,
        userId: row.user_id,
        eventId: row.event_id,
        tickets: Number(row.tickets),
        totalPrice: Number(row.total_price),
        bookedAt: row.booked_at,
        status: 'cancelled'
      };

      const updatedEvent = this.eventService.getEventById(row.event_id);
      return { booking, event: updatedEvent };
    });
  }
}
