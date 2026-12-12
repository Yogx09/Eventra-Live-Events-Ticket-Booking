import crypto from 'node:crypto';
import type { DbClient } from '../db/database';
import type { EventSalesStatus, InterestWithEvent, ReminderOffset } from '../types/models';
import { BadRequestError } from '../utils/errors';
import type { EventService } from './eventService';

const VALID_REMINDER_OFFSETS = new Set<ReminderOffset>(['1h', '24h', '3d', '7d']);

interface InterestJoinRow {
  id: string;
  user_id: string;
  event_id: string;
  reminder_offset: ReminderOffset;
  created_at: string;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
  event_seats_available: number;
  event_status?: EventSalesStatus;
  event_on_sale_at?: string | null;
  event_created_at: string;
  event_updated_at: string;
}

function mapInterestRow(row: InterestJoinRow): InterestWithEvent {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    reminderOffset: row.reminder_offset,
    createdAt: row.created_at,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      dateTime: row.event_date_time,
      ticketPrice: row.event_ticket_price,
      seatsAvailable: row.event_seats_available,
      status: row.event_status === 'coming_soon' ? 'coming_soon' : 'on_sale',
      onSaleAt: row.event_on_sale_at ?? null,
      createdAt: row.event_created_at,
      updatedAt: row.event_updated_at
    }
  };
}

function parseReminderOffset(raw: unknown): ReminderOffset {
  if (raw === undefined || raw === null || raw === '') {
    return '24h';
  }
  if (typeof raw !== 'string' || !VALID_REMINDER_OFFSETS.has(raw as ReminderOffset)) {
    throw new BadRequestError("reminderOffset must be one of '1h', '24h', '3d', or '7d'");
  }
  return raw as ReminderOffset;
}

const INTEREST_SELECT = `
  SELECT
    i.id,
    i.user_id,
    i.event_id,
    i.reminder_offset,
    i.created_at,
    e.event_code,
    e.name AS event_name,
    e.venue AS event_venue,
    e.category AS event_category,
    e.date_time AS event_date_time,
    e.ticket_price AS event_ticket_price,
    e.seats_available AS event_seats_available,
    e.status AS event_status,
    e.on_sale_at AS event_on_sale_at,
    e.created_at AS event_created_at,
    e.updated_at AS event_updated_at
  FROM interests i
  JOIN events e ON e.id = i.event_id
`;

export class InterestService {
  private readonly db: DbClient;
  private readonly eventService: EventService;

  constructor(db: DbClient, eventService: EventService) {
    this.db = db;
    this.eventService = eventService;
  }

  async getUserInterests(userId: string): Promise<InterestWithEvent[]> {
    const rows = await this.db.all<InterestJoinRow>(
      `${INTEREST_SELECT}
       WHERE i.user_id = ?
       ORDER BY e.date_time ASC`,
      [userId]
    );
    return rows.map(mapInterestRow);
  }

  async markInterested(
    userId: string,
    eventId: string,
    rawReminderOffset?: unknown
  ): Promise<InterestWithEvent> {
    const reminderOffset = parseReminderOffset(rawReminderOffset);
    await this.eventService.getEventById(eventId);

    const existing = await this.db.get<{ id: string }>(
      'SELECT id FROM interests WHERE user_id = ? AND event_id = ?',
      [userId, eventId]
    );

    if (existing) {
      await this.db.run(
        'UPDATE interests SET reminder_offset = ? WHERE id = ?',
        [reminderOffset, existing.id]
      );
    } else {
      await this.db.run(
        `INSERT INTO interests (id, user_id, event_id, reminder_offset, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), userId, eventId, reminderOffset, new Date().toISOString()]
      );
    }

    const row = await this.db.get<InterestJoinRow>(
      `${INTEREST_SELECT}
       WHERE i.user_id = ? AND i.event_id = ?`,
      [userId, eventId]
    );
    return mapInterestRow(row!);
  }

  async removeInterest(userId: string, eventId: string): Promise<boolean> {
    const result = await this.db.run(
      'DELETE FROM interests WHERE user_id = ? AND event_id = ?',
      [userId, eventId]
    );
    return result.changes > 0;
  }
}
