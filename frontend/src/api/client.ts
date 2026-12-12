import type {
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  InterestItem,
  ReminderOffset,
  User
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const text = await response.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!response.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

export const apiClient = {
  register(payload: { name: string; email: string; password: string }) {
    return requestJson<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }) {
    return requestJson<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getMe(token: string) {
    return requestJson<{ user: User }>('/auth/me', {}, token);
  },

  getEvents(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return requestJson<{ events: EventItem[] }>(`/events${query}`, {}, token);
  },

  searchEvents(token: string, filters: EventSearchFilters) {
    const params = new URLSearchParams();
    if (filters.name.trim()) params.set('name', filters.name.trim());
    if (filters.venue.trim()) params.set('venue', filters.venue.trim());
    if (filters.category.trim()) params.set('category', filters.category.trim());
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.minPrice.trim()) params.set('minPrice', filters.minPrice.trim());
    if (filters.maxPrice.trim()) params.set('maxPrice', filters.maxPrice.trim());
    if (filters.includePast) params.set('includePast', 'true');

    const qs = params.toString();
    return requestJson<{ events: EventItem[] }>(
      `/events/search${qs ? `?${qs}` : ''}`,
      {},
      token
    );
  },

  createEvent(token: string, payload: EventPayload) {
    return requestJson<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(token: string, id: string, payload: Partial<EventPayload>) {
    return requestJson<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: string) {
    return requestJson<{ message: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  bookTickets(token: string, eventId: string, tickets: number) {
    return requestJson<{ booking: BookingItem; event: EventItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  addSeats(token: string, eventId: string, seats: number) {
    return requestJson<{ event: EventItem }>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  getMyBookings(token: string) {
    return requestJson<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: string) {
    return requestJson<{ booking: BookingItem; event: EventItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },

  getMyInterests(token: string) {
    return requestJson<{ interests: InterestItem[] }>('/interests/me', {}, token);
  },

  markInterested(token: string, eventId: string, reminderOffset: ReminderOffset = '24h') {
    return requestJson<{ interest: InterestItem }>(
      `/events/${eventId}/interest`,
      { method: 'POST', body: JSON.stringify({ reminderOffset }) },
      token
    );
  },

  removeInterest(token: string, eventId: string) {
    return requestJson<{ removed: boolean }>(
      `/events/${eventId}/interest`,
      { method: 'DELETE' },
      token
    );
  }
};
