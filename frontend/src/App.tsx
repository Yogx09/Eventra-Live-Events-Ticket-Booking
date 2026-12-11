import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  CalendarCheck,
  CalendarX2,
  ChartColumn,
  CheckCircle2,
  Info,
  Sparkles,
  Ticket,
  Users,
  X
} from 'lucide-react';
import { apiClient, ApiError } from './api/client';
import { AddSeatsModal } from './components/AddSeatsModal';
import { AuthView } from './components/AuthView';
import { BookTicketModal, type SelectedSeatsInfo } from './components/BookTicketModal';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { EventFormModal } from './components/EventFormModal';
import { EventInsightsView } from './components/EventInsightsView';
import { EventShowcaseHero } from './components/EventShowcaseHero';
import { EventTicketModal } from './components/EventTicketModal';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type AppTab } from './components/Navbar';
import {
  Count,
  RiseTitle,
  type CorbelPalette,
  type CorbelTheme
} from './components/ui/corbel-sales-dashboard';
import type {
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User
} from './types';

const TOKEN_KEY = 'eventhub_token';
const THEME_KEY = 'eventhub_theme';
const PALETTE_KEY = 'eventhub_palette';

const VALID_PALETTES: CorbelPalette[] = ['mono', 'pastel', 'ocean', 'sage'];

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

function readStoredTheme(): CorbelTheme {
  const raw = localStorage.getItem(THEME_KEY);
  return raw === 'dark' ? 'dark' : 'light';
}

function readStoredPalette(): CorbelPalette {
  const raw = localStorage.getItem(PALETTE_KEY) as CorbelPalette | null;
  return raw && VALID_PALETTES.includes(raw) ? raw : 'pastel';
}

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [sessionChecking, setSessionChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const [theme, setTheme] = useState<CorbelTheme>(readStoredTheme);
  const [palette, setPalette] = useState<CorbelPalette>(readStoredPalette);

  const [activeTab, setActiveTab] = useState<AppTab>('events');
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

  const handleThemeChange = useCallback((next: CorbelTheme) => {
    setTheme(next);
    localStorage.setItem(THEME_KEY, next);
  }, []);

  const handlePaletteChange = useCallback((next: CorbelPalette) => {
    setPalette(next);
    localStorage.setItem(PALETTE_KEY, next);
  }, []);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleTabChange = useCallback((nextTab: AppTab) => {
    setActiveTab(nextTab);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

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
    if (token && user) {
      void fetchBookings();
    }
  }, [token, user, fetchBookings]);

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
    const createdBooking: BookingItem = {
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
    };
    setBookings((prev) => [createdBooking, ...prev.filter((b) => b.id !== createdBooking.id)]);
    setTicketModalData({
      booking: createdBooking,
      seats
    });
    void fetchBookings();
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

  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed'),
    [bookings]
  );

  const dashboardMetrics = useMemo(() => {
    const seatsOpen = events.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const ticketsHeld = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
    const activeSpend = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
    const lowStockCount = events.filter(
      (e) => new Date(e.dateTime).getTime() > Date.now() && e.seatsAvailable <= 25
    ).length;
    const avgPrice = events.length
      ? events.reduce((sum, e) => sum + e.ticketPrice, 0) / events.length
      : 0;
    return {
      eventCount: events.length,
      seatsOpen,
      ticketsHeld,
      activeSpend,
      lowStockCount,
      avgPrice
    };
  }, [events, confirmedBookings]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`cb relative min-h-screen overflow-x-clip ${theme === 'dark' ? 'dark' : ''}`}
        data-theme={theme}
        data-palette={palette}
      >
        <div className="cb-mesh pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        {sessionChecking ? (
          <div className="relative z-10 flex min-h-screen items-center justify-center p-6">
            <div className="cb-pane flex items-center gap-3 px-6 py-4 text-sm font-semibold">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--cb-primary)]" />
              Restoring session...
            </div>
          </div>
        ) : !token || !user ? (
          <div className="relative z-10">
            <AuthView
              theme={theme}
              palette={palette}
              onThemeChange={handleThemeChange}
              onPaletteChange={handlePaletteChange}
              onAuthenticated={handleAuthenticated}
            />
          </div>
        ) : (
          <div className="relative z-10 flex min-h-screen flex-col">
            <Navbar
              user={user}
              activeTab={activeTab}
              bookingsCount={confirmedBookings.length}
              theme={theme}
              palette={palette}
              onTabChange={handleTabChange}
              onThemeChange={handleThemeChange}
              onPaletteChange={handlePaletteChange}
              onCreateEventClick={() => setCreatingEvent(true)}
              onLogout={handleLogout}
            />

            {toast && (
              <div className="fixed right-4 bottom-4 z-50 max-w-sm">
                <div
                  role="status"
                  className="cb-float flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium"
                  style={{
                    borderColor:
                      toast.type === 'success' ? 'var(--cb-up)' : 'var(--cb-down)'
                  }}
                >
                  {toast.type === 'success' ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--cb-up)]" />
                  ) : (
                    <Info className="h-5 w-5 shrink-0 text-[var(--cb-down)]" />
                  )}
                  <span className="text-[var(--cb-text)]">{toast.message}</span>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    aria-label="Dismiss notification"
                    className="cb-btn cb-btn-ghost ml-auto h-7 w-7 rounded-lg p-0"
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
                  bookingTarget ||
                    ticketModalData ||
                    creatingEvent ||
                    editingEvent ||
                    addSeatsTarget
                )}
                onBookEvent={setBookingTarget}
                onExploreCatalog={() => {
                  document
                    .getElementById('events-catalog')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            )}

            <main
              id="events-catalog"
              className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8"
            >
              {activeTab === 'events' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--cb-primary-ink)] uppercase">
                        <Sparkles className="h-3.5 w-3.5" />
                        {user.role === 'admin' ? 'Admin Catalog Control' : 'Live Marketplace'}
                      </p>
                      <div className="mt-0.5">
                        <RiseTitle text="Upcoming Events" />
                      </div>
                      <p className="cb-muted mt-0.5 text-sm">
                        Find live concerts, conferences, sports, and theatre near you.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTabChange('insights')}
                      className="cb-btn cb-btn-sm"
                    >
                      <ChartColumn className="h-4 w-4" />
                      {user.role === 'admin' ? 'Admin Insights' : 'Open Insights'}
                    </button>
                  </div>

                  {/* Role-aware Corbel pastel KPI strip */}
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="cb-tile cb-sky p-3.5 shadow-[var(--cb-shadow-lift)]">
                      <div className="flex items-center justify-between text-xs font-semibold opacity-80">
                        <span>Live Events</span>
                        <CalendarCheck className="h-4 w-4" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold tracking-tight">
                        <Count
                          value={dashboardMetrics.eventCount}
                          format={(n) => Math.round(n).toLocaleString('en-US')}
                        />
                      </p>
                      <p className="mt-0.5 text-[11px] opacity-75">Matching current view</p>
                    </div>

                    <div className="cb-tile cb-mint p-3.5 shadow-[var(--cb-shadow-lift)]">
                      <div className="flex items-center justify-between text-xs font-semibold opacity-80">
                        <span>Open Inventory</span>
                        <Users className="h-4 w-4" />
                      </div>
                      <p className="mt-1.5 text-2xl font-bold tracking-tight">
                        <Count
                          value={dashboardMetrics.seatsOpen}
                          format={(n) => Math.round(n).toLocaleString('en-US')}
                        />
                      </p>
                      <p className="mt-0.5 text-[11px] opacity-75">Seats across listings</p>
                    </div>

                    {user.role === 'admin' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTabChange('insights')}
                          className="cb-tile cb-coral p-3.5 text-left shadow-[var(--cb-shadow-lift)] transition hover:-translate-y-0.5"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold opacity-80">
                            <span>Restock Alerts</span>
                            <Ticket className="h-4 w-4" />
                          </div>
                          <p className="mt-1.5 text-2xl font-bold tracking-tight">
                            <Count
                              value={dashboardMetrics.lowStockCount}
                              format={(n) => Math.round(n).toLocaleString('en-US')}
                            />
                          </p>
                          <p className="mt-0.5 text-[11px] opacity-75">Sold out or under 25 seats</p>
                        </button>

                        <div className="cb-tile cb-lemon p-3.5 shadow-[var(--cb-shadow-lift)]">
                          <div className="flex items-center justify-between text-xs font-semibold opacity-80">
                            <span>Avg Ticket Price</span>
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <p className="mt-1.5 text-2xl font-bold tracking-tight">
                            <Count
                              value={dashboardMetrics.avgPrice}
                              format={(n) => `$${Math.round(n).toLocaleString('en-US')}`}
                            />
                          </p>
                          <p className="mt-0.5 text-[11px] opacity-75">Across visible events</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="cb-tile cb-lemon p-3.5 shadow-[var(--cb-shadow-lift)]">
                          <div className="flex items-center justify-between text-xs font-semibold opacity-80">
                            <span>Your Confirmed Tickets</span>
                            <Ticket className="h-4 w-4" />
                          </div>
                          <p className="mt-1.5 text-2xl font-bold tracking-tight">
                            <Count
                              value={dashboardMetrics.ticketsHeld}
                              format={(n) => Math.round(n).toLocaleString('en-US')}
                            />
                          </p>
                          <p className="mt-0.5 text-[11px] opacity-75">
                            Across {confirmedBookings.length} active booking(s)
                          </p>
                        </div>

                        <div className="cb-tile cb-coral p-3.5 shadow-[var(--cb-shadow-lift)]">
                          <div className="flex items-center justify-between text-xs font-semibold opacity-80">
                            <span>Your Active Spend</span>
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <p className="mt-1.5 text-2xl font-bold tracking-tight">
                            <Count
                              value={dashboardMetrics.activeSpend}
                              format={(n) => `$${Math.round(n).toLocaleString('en-US')}`}
                            />
                          </p>
                          <p className="mt-0.5 text-[11px] opacity-75">Ready in My Bookings</p>
                        </div>
                      </>
                    )}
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
                        <div key={item} className="cb-pane h-64 animate-pulse" />
                      ))}
                    </div>
                  ) : events.length === 0 ? (
                    <div className="cb-pane px-6 py-16 text-center">
                      <CalendarX2 className="cb-faint mx-auto h-10 w-10" />
                      <h2 className="mt-3 text-lg font-semibold">
                        No matching events found
                      </h2>
                      <p className="cb-muted mt-1 text-sm">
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
              ) : activeTab === 'bookings' ? (
                <div className="space-y-6">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--cb-primary-ink)] uppercase">
                      <Ticket className="h-3.5 w-3.5" />
                      Reservations &amp; E-Tickets
                    </p>
                    <div className="mt-1">
                      <RiseTitle text="My Bookings" />
                    </div>
                    <p className="cb-muted mt-1 text-sm">
                      Review your ticket reservations or cancel upcoming bookings before they start.
                    </p>
                  </div>
                  <MyBookingsView
                    bookings={bookings}
                    loading={loadingBookings}
                    onCancelBooking={handleCancelBooking}
                    onViewTicket={(booking) => setTicketModalData({ booking })}
                    onBrowseEvents={() => handleTabChange('events')}
                  />
                </div>
              ) : (
                <EventInsightsView
                  events={heroEvents.length > 0 ? heroEvents : events}
                  bookings={bookings}
                  isAdmin={user.role === 'admin'}
                  onBookEvent={setBookingTarget}
                  onGoToBookings={() => handleTabChange('bookings')}
                  onGoToEvents={() => handleTabChange('events')}
                  onCreateEvent={() => setCreatingEvent(true)}
                  onEditEvent={setEditingEvent}
                  onDeleteEvent={handleDeleteEvent}
                  onAddSeats={setAddSeatsTarget}
                />
              )}
            </main>
          </div>
        )}

        {bookingTarget && (
          <BookTicketModal
            event={bookingTarget}
            theme={theme}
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

        {ticketModalData && user && (
          <EventTicketModal
            booking={ticketModalData.booking}
            selectedSeats={ticketModalData.seats}
            user={user}
            onClose={() => setTicketModalData(null)}
          />
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
