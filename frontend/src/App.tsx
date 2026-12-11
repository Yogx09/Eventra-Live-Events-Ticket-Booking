import { useCallback, useEffect, useState } from 'react';
import { CalendarX2, CheckCircle2, Info, X } from 'lucide-react';
import { apiClient, ApiError } from './api/client';
import { AddSeatsModal } from './components/AddSeatsModal';
import { AuthView } from './components/AuthView';
import { BookTicketModal, type SelectedSeatsInfo } from './components/BookTicketModal';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { EventFormModal } from './components/EventFormModal';
import { EventShowcaseHero } from './components/EventShowcaseHero';
import { EventTicketModal } from './components/EventTicketModal';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar } from './components/Navbar';
import type {
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User
} from './types';

const TOKEN_KEY = 'eventhub_token';

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  includePast: false
};

function hasSearchCriteria(filters: EventSearchFilters): boolean {
  return Boolean(
    filters.name.trim() ||
      filters.venue.trim() ||
      filters.category.trim() ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim()
  );
}

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [sessionChecking, setSessionChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [heroEvents, setHeroEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [bookingTarget, setBookingTarget] = useState<EventItem | null>(null);
  const [ticketModalData, setTicketModalData] = useState<{
    booking: BookingItem;
    seats?: SelectedSeatsInfo;
  } | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setHeroEvents([]);
    setBookings([]);
    setActiveTab('events');
  }, []);

  useEffect(() => {
    if (!token) {
      setSessionChecking(false);
      return;
    }

    let cancelled = false;
    apiClient
      .getMe(token)
      .then((res) => {
        if (!cancelled) {
          setUser(res.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          handleLogout();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSessionChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, handleLogout]);

  const fetchEvents = useCallback(async () => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const data = hasSearchCriteria(filters)
        ? await apiClient.searchEvents(token, filters)
        : await apiClient.getEvents(token, filters.includePast);
      setEvents(data.events);
      if (!hasSearchCriteria(filters)) {
        setHeroEvents(data.events);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
      } else {
        showToast('error', err instanceof Error ? err.message : 'Failed to load events');
      }
    } finally {
      setLoadingEvents(false);
    }
  }, [token, filters, handleLogout, showToast]);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const data = await apiClient.getMyBookings(token);
      setBookings(data.bookings);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    if (token && user) {
      void fetchEvents();
    }
  }, [token, user, fetchEvents]);

  useEffect(() => {
    if (token && user && activeTab === 'bookings') {
      void fetchBookings();
    }
  }, [token, user, activeTab, fetchBookings]);

  function handleAuthenticated(nextToken: string, nextUser: User) {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }

  async function handleBookTickets(
    eventId: string,
    tickets: number,
    seats?: SelectedSeatsInfo
  ) {
    if (!token) return;
    const res = await apiClient.bookTickets(token, eventId, tickets);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    setHeroEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    showToast('success', `Booked ${tickets} ticket(s) for ${res.event.name}!`);
    setTicketModalData({
      booking: {
        ...res.booking,
        event: {
          id: res.event.id,
          eventCode: res.event.eventCode,
          name: res.event.name,
          venue: res.event.venue,
          category: res.event.category,
          dateTime: res.event.dateTime,
          ticketPrice: res.event.ticketPrice
        }
      },
      seats
    });
    if (activeTab === 'bookings') {
      void fetchBookings();
    }
  }

  async function handleCreateEvent(payload: EventPayload) {
    if (!token) return;
    await apiClient.createEvent(token, payload);
    showToast('success', `Created event "${payload.name}"`);
    await fetchEvents();
  }

  async function handleUpdateEvent(payload: EventPayload) {
    if (!token || !editingEvent) return;
    await apiClient.updateEvent(token, editingEvent.id, payload);
    showToast('success', `Updated event "${payload.name}"`);
    await fetchEvents();
  }

  async function handleDeleteEvent(event: EventItem) {
    if (!token) return;
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) {
      return;
    }
    try {
      await apiClient.deleteEvent(token, event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      setHeroEvents((prev) => prev.filter((e) => e.id !== event.id));
      showToast('success', `Deleted "${event.name}"`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  }

  async function handleAddSeats(eventId: string, seats: number) {
    if (!token) return;
    const res = await apiClient.addSeats(token, eventId, seats);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    setHeroEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    showToast('success', `Added ${seats} seat(s) to ${res.event.name}`);
  }

  async function handleCancelBooking(bookingId: string) {
    if (!token) return;
    try {
      const res = await apiClient.cancelBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
      );
      setEvents((prev) => prev.map((e) => (e.id === res.event.id ? res.event : e)));
      setHeroEvents((prev) => prev.map((e) => (e.id === res.event.id ? res.event : e)));
      showToast('success', 'Booking cancelled and seats returned.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not cancel booking');
    }
  }

  if (sessionChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Restoring session...
      </div>
    );
  }

  if (!token || !user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCreateEventClick={() => setCreatingEvent(true)}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="fixed right-4 bottom-4 z-50 max-w-sm">
          <div
            role="status"
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100'
                : 'border-rose-500/40 bg-rose-950/90 text-rose-100'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <Info className="h-5 w-5 shrink-0 text-rose-400" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="ml-auto rounded-lg p-1 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <EventShowcaseHero
          events={heroEvents.length > 0 ? heroEvents : events}
          pauseAutoPlay={Boolean(
            bookingTarget || ticketModalData || creatingEvent || editingEvent || addSeatsTarget
          )}
          onBookEvent={setBookingTarget}
          onExploreCatalog={() => {
            document.getElementById('events-catalog')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      <main id="events-catalog" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white">
                  Upcoming Events
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Find live concerts, conferences, sports, and theatre near you.
                </p>
              </div>
            </div>

            <EventFilters
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
              totalResults={events.length}
            />

            {loadingEvents ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
                <CalendarX2 className="mx-auto h-10 w-10 text-slate-500" />
                <h2 className="mt-3 text-lg font-semibold text-white">
                  No matching events found
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Try adjusting your search filters or check back later for new listings.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={user.role === 'admin'}
                    onBook={setBookingTarget}
                    onEdit={setEditingEvent}
                    onDelete={handleDeleteEvent}
                    onAddSeats={setAddSeatsTarget}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-white">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-400">
                Review your ticket reservations or cancel upcoming bookings before they start.
              </p>
            </div>
            <MyBookingsView
              bookings={bookings}
              loading={loadingBookings}
              onCancelBooking={handleCancelBooking}
              onViewTicket={(booking) => setTicketModalData({ booking })}
              onBrowseEvents={() => setActiveTab('events')}
            />
          </div>
        )}
      </main>

      {bookingTarget && (
        <BookTicketModal
          event={bookingTarget}
          onClose={() => setBookingTarget(null)}
          onConfirm={handleBookTickets}
        />
      )}

      {creatingEvent && (
        <EventFormModal
          onClose={() => setCreatingEvent(false)}
          onSubmit={handleCreateEvent}
        />
      )}

      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdateEvent}
        />
      )}

      {addSeatsTarget && (
        <AddSeatsModal
          event={addSeatsTarget}
          onClose={() => setAddSeatsTarget(null)}
          onConfirm={handleAddSeats}
        />
      )}

      {ticketModalData && (
        <EventTicketModal
          booking={ticketModalData.booking}
          selectedSeats={ticketModalData.seats}
          user={user}
          onClose={() => setTicketModalData(null)}
        />
      )}
    </div>
  );
}

export default App;
