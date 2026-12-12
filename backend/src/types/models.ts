export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type EventSalesStatus = 'on_sale' | 'coming_soon';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  status: EventSalesStatus;
  onSaleAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
  };
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export type ReminderOffset = '1h' | '24h' | '3d' | '7d';

export interface InterestWithEvent {
  id: string;
  userId: string;
  eventId: string;
  reminderOffset: ReminderOffset;
  createdAt: string;
  event: EventRecord;
}
