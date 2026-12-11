import crypto from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { EventRecord } from '../types/models';
import {
  BadRequestError,
  ConflictError,
  NotFoundError
} from '../utils/errors';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface SearchEventsQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDateTime(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${fieldName} is required and must be a valid date-time`);
  }
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid ISO date-time string`);
  }
  return parsed.toISOString();
}

function parseBoundaryDate(value: string, endOfDay: boolean): string {
  const trimmed = value.trim();
  if (DATE_ONLY_REGEX.test(trimmed)) {
    const iso = endOfDay ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError('Invalid date filter format');
  }
  return parsed.toISOString();
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${fieldName} is required`);
  }
  return value.trim();
}

function requireValidPrice(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new BadRequestError('ticketPrice must be a non-negative number');
  }
  return Math.round(value * 100) / 100;
}

function requireValidSeats(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new BadRequestError('seatsAvailable must be a non-negative whole number');
  }
  return value;
}

export class EventService {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  public createEvent(input: CreateEventInput): EventRecord {
    const eventCode = requireNonEmptyString(input.eventCode, 'eventCode');
    const name = requireNonEmptyString(input.name, 'name');
    const venue = requireNonEmptyString(input.venue, 'venue');
    const category = requireNonEmptyString(input.category, 'category').toLowerCase();
    const dateTime = parseIsoDateTime(input.dateTime, 'dateTime');
    const ticketPrice = requireValidPrice(input.ticketPrice);
    const seatsAvailable = requireValidSeats(input.seatsAvailable);

    this.assertUniqueEventCode(eventCode);

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time,
          ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, now, now);

    return this.getEventById(id);
  }

  public listEvents(includePast = false): EventRecord[] {
    const now = new Date().toISOString();
    const sql = includePast
      ? 'SELECT * FROM events ORDER BY date_time ASC'
      : 'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC';
    const rows = (
      includePast
        ? this.db.prepare(sql).all()
        : this.db.prepare(sql).all(now)
    ) as unknown as EventRow[];

    return rows.map((row) => this.toEventRecord(row));
  }

  public searchEvents(query: SearchEventsQuery): EventRecord[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (!query.includePast) {
      conditions.push('date_time > ?');
      params.push(new Date().toISOString());
    }

    if (query.name && query.name.trim()) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${query.name.trim().toLowerCase()}%`);
    }

    if (query.venue && query.venue.trim()) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${query.venue.trim().toLowerCase()}%`);
    }

    if (query.category && query.category.trim()) {
      conditions.push('LOWER(category) = ?');
      params.push(query.category.trim().toLowerCase());
    }

    let parsedStart: string | undefined;
    let parsedEnd: string | undefined;
    if (query.startDate && query.startDate.trim()) {
      parsedStart = parseBoundaryDate(query.startDate, false);
      conditions.push('date_time >= ?');
      params.push(parsedStart);
    }
    if (query.endDate && query.endDate.trim()) {
      parsedEnd = parseBoundaryDate(query.endDate, true);
      conditions.push('date_time <= ?');
      params.push(parsedEnd);
    }
    if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
      throw new BadRequestError('startDate must be earlier than or equal to endDate');
    }

    if (query.minPrice !== undefined) {
      if (!Number.isFinite(query.minPrice) || query.minPrice < 0) {
        throw new BadRequestError('minPrice must be a non-negative number');
      }
      conditions.push('ticket_price >= ?');
      params.push(query.minPrice);
    }

    if (query.maxPrice !== undefined) {
      if (!Number.isFinite(query.maxPrice) || query.maxPrice < 0) {
        throw new BadRequestError('maxPrice must be a non-negative number');
      }
      conditions.push('ticket_price <= ?');
      params.push(query.maxPrice);
    }

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot exceed maxPrice');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`;
    const rows = this.db.prepare(sql).all(...params) as unknown as EventRow[];

    return rows.map((row) => this.toEventRecord(row));
  }

  public getEventById(id: string): EventRecord {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;

    if (!row) {
      throw new NotFoundError('Event not found');
    }
    return this.toEventRecord(row);
  }

  public updateEvent(id: string, input: UpdateEventInput): EventRecord {
    const existing = this.getEventById(id);

    const eventCode =
      input.eventCode !== undefined
        ? requireNonEmptyString(input.eventCode, 'eventCode')
        : existing.eventCode;
    const name =
      input.name !== undefined
        ? requireNonEmptyString(input.name, 'name')
        : existing.name;
    const venue =
      input.venue !== undefined
        ? requireNonEmptyString(input.venue, 'venue')
        : existing.venue;
    const category =
      input.category !== undefined
        ? requireNonEmptyString(input.category, 'category').toLowerCase()
        : existing.category;
    const dateTime =
      input.dateTime !== undefined
        ? parseIsoDateTime(input.dateTime, 'dateTime')
        : existing.dateTime;
    const ticketPrice =
      input.ticketPrice !== undefined
        ? requireValidPrice(input.ticketPrice)
        : existing.ticketPrice;
    const seatsAvailable =
      input.seatsAvailable !== undefined
        ? requireValidSeats(input.seatsAvailable)
        : existing.seatsAvailable;

    this.assertUniqueEventCode(eventCode, id);

    const updatedAt = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?,
             date_time = ?, ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
        updatedAt,
        id
      );

    return this.getEventById(id);
  }

  public deleteEvent(id: string): void {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    if (Number(result.changes) === 0) {
      throw new NotFoundError('Event not found');
    }
  }

  private assertUniqueEventCode(eventCode: string, excludeEventId?: string): void {
    const row = excludeEventId
      ? this.db
          .prepare('SELECT id FROM events WHERE LOWER(event_code) = LOWER(?) AND id != ?')
          .get(eventCode, excludeEventId)
      : this.db
          .prepare('SELECT id FROM events WHERE LOWER(event_code) = LOWER(?)')
          .get(eventCode);

    if (row) {
      throw new ConflictError(`An event with code "${eventCode}" already exists`);
    }
  }

  private toEventRecord(row: EventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: Number(row.ticket_price),
      seatsAvailable: Number(row.seats_available),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}
