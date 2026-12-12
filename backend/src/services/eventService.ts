import crypto from 'node:crypto';
import type { DbClient, DbQueryExecutor, SqlValue } from '../db/database';
import type { EventRecord, EventSalesStatus } from '../types/models';
import {
  BadRequestError,
  ConflictError,
  NotFoundError
} from '../utils/errors';
import {
  parseBoundaryDate,
  parseIsoDateTime,
  requireNonEmptyString,
  requireNonNegativePrice,
  requireNonNegativeWholeNumber
} from '../utils/validators';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  status?: EventSalesStatus;
  on_sale_at?: string | null;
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
  status?: EventSalesStatus;
  onSaleAt?: string | null;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
  status?: EventSalesStatus;
  onSaleAt?: string | null;
}

function parseEventStatus(raw: unknown, fallback: EventSalesStatus = 'on_sale'): EventSalesStatus {
  if (raw === undefined || raw === null || raw === '') {
    return fallback;
  }
  if (raw === 'on_sale' || raw === 'coming_soon') {
    return raw;
  }
  throw new BadRequestError("status must be 'on_sale' or 'coming_soon'");
}

function parseOptionalOnSaleAt(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === '') {
    return null;
  }
  return parseIsoDateTime(raw, 'onSaleAt');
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

export class EventService {
  private readonly db: DbClient;

  constructor(db: DbClient) {
    this.db = db;
  }

  public async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const eventCode = requireNonEmptyString(input.eventCode, 'eventCode');
    const name = requireNonEmptyString(input.name, 'name');
    const venue = requireNonEmptyString(input.venue, 'venue');
    const category = requireNonEmptyString(input.category, 'category').toLowerCase();
    const dateTime = parseIsoDateTime(input.dateTime, 'dateTime');
    const ticketPrice = requireNonNegativePrice(input.ticketPrice, 'ticketPrice');
    const seatsAvailable = requireNonNegativeWholeNumber(input.seatsAvailable, 'seatsAvailable');
    const status = parseEventStatus(input.status, 'on_sale');
    const onSaleAt = parseOptionalOnSaleAt(input.onSaleAt);

    await this.assertUniqueEventCode(eventCode);

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.db.run(
      `INSERT INTO events (
        id, event_code, name, venue, category, date_time,
        ticket_price, seats_available, status, on_sale_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
        status,
        onSaleAt,
        now,
        now
      ]
    );

    return this.getEventById(id);
  }

  public async listEvents(includePast = false): Promise<EventRecord[]> {
    const now = new Date().toISOString();
    const rows = includePast
      ? await this.db.all<EventRow>('SELECT * FROM events ORDER BY date_time ASC')
      : await this.db.all<EventRow>(
          'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC',
          [now]
        );

    return rows.map((row) => this.toEventRecord(row));
  }

  public async searchEvents(query: SearchEventsQuery): Promise<EventRecord[]> {
    const conditions: string[] = [];
    const params: SqlValue[] = [];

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
    const rows = await this.db.all<EventRow>(sql, params);

    return rows.map((row) => this.toEventRecord(row));
  }

  public async getEventById(
    id: string,
    executor: DbQueryExecutor = this.db
  ): Promise<EventRecord> {
    const row = await executor.get<EventRow>('SELECT * FROM events WHERE id = ?', [id]);

    if (!row) {
      throw new NotFoundError('Event not found');
    }
    return this.toEventRecord(row);
  }

  public async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.getEventById(id);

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
        ? requireNonNegativePrice(input.ticketPrice, 'ticketPrice')
        : existing.ticketPrice;
    const seatsAvailable =
      input.seatsAvailable !== undefined
        ? requireNonNegativeWholeNumber(input.seatsAvailable, 'seatsAvailable')
        : existing.seatsAvailable;
    const status =
      input.status !== undefined
        ? parseEventStatus(input.status, existing.status)
        : existing.status;
    const onSaleAt =
      input.onSaleAt !== undefined
        ? parseOptionalOnSaleAt(input.onSaleAt)
        : existing.onSaleAt;

    await this.assertUniqueEventCode(eventCode, id);

    const updatedAt = new Date().toISOString();
    await this.db.run(
      `UPDATE events
       SET event_code = ?, name = ?, venue = ?, category = ?,
           date_time = ?, ticket_price = ?, seats_available = ?, status = ?, on_sale_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
        status,
        onSaleAt,
        updatedAt,
        id
      ]
    );

    return this.getEventById(id);
  }

  public async deleteEvent(id: string): Promise<void> {
    const result = await this.db.run('DELETE FROM events WHERE id = ?', [id]);
    if (result.changes === 0) {
      throw new NotFoundError('Event not found');
    }
  }

  private async assertUniqueEventCode(eventCode: string, excludeEventId?: string): Promise<void> {
    const row = excludeEventId
      ? await this.db.get<{ id: string }>(
          'SELECT id FROM events WHERE LOWER(event_code) = LOWER(?) AND id != ?',
          [eventCode, excludeEventId]
        )
      : await this.db.get<{ id: string }>(
          'SELECT id FROM events WHERE LOWER(event_code) = LOWER(?)',
          [eventCode]
        );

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
      status: row.status === 'coming_soon' ? 'coming_soon' : 'on_sale',
      onSaleAt: row.on_sale_at ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}
