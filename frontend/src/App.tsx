import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  BellRing,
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
import { CategorySpotlights } from './components/CategorySpotlights';
import { ComingSoonSection } from './components/ComingSoonSection';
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
  InterestItem,
  ReminderOffset,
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
  const [interests, setInterests] = useState<InterestItem[]>([]);
  const [busyInterestIds, setBusyInterestIds] = useState<Record<string, boolean>>({});
  const [interestedOnly, setInterestedOnly] = useState(false);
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
    setInterests([]);
    setInterestedOnly(false);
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

  const fetchInterests = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiClient.getMyInterests(token);
      setInterests(data.interests);
    } catch {
      // Keep UI resilient if interests haven't loaded yet
    }
  }, [token]);

  useEffect(() => {
    if (token && user) {
      void fetchEvents();
    }
  }, [token, user, fetchEvents]);

  useEffect(() => {
    if (token && user) {
      void fetchBookings();
      void fetchInterests();
    }
  }, [token, user, fetchBookings, fetchInterests]);

  useEffect(() => {
    if (token && user && activeTab === 'bookings') {
      void fetchBookings();
      void fetchInterests();
    }
  }, [token, user, activeTab, fetchBookings, fetchInterests]);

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
      setInterests((prev) => prev.filter((i) => i.eventId !== event.id));
      showToast('success', `Deleted "${event.name}"`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  }

  async function handleToggleInterest(event: EventItem) {
    if (!token) return;
    const isAlready = interests.some((i) => i.eventId === event.id);
    setBusyInterestIds((prev) => ({ ...prev, [event.id]: true }));
    try {
      if (isAlready) {
        await apiClient.removeInterest(token, event.id);
        setInterests((prev) => prev.filter((i) => i.eventId !== event.id));
        showToast('success', `Removed reminder for ${event.name}`);
      } else {
        const res = await apiClient.markInterested(token, event.id, '24h');
        setInterests((prev) => [
          ...prev.filter((i) => i.eventId !== event.id),
          res.interest
        ]);
        showToast('success', 'Marked Interested! Reminder saved in My Bookings.');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update reminder');
    } finally {
      setBusyInterestIds((prev) => ({ ...prev, [event.id]: false }));
    }
  }

  async function handleUpdateReminder(eventId: string, reminderOffset: ReminderOffset) {
    if (!token) return;
    try {
      const res = await apiClient.markInterested(token, eventId, reminderOffset);
      setInterests((prev) =>
        prev.map((i) => (i.eventId === eventId ? res.interest : i))
      );
      showToast('success', `Reminder updated to ${reminderOffset} before start`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update reminder');
    }
  }

  async function handleRemoveInterest(eventId: string) {
    if (!token) return;
    try {
      await apiClient.removeInterest(token, eventId);
      setInterests((prev) => prev.filter((i) => i.eventId !== eventId));
      showToast('success', 'Removed from Saved Reminders.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not remove reminder');
    }
  }

  function handleShareEvent(event: EventItem) {
    const shareText = `${event.name} (${event.eventCode}) · ${event.venue} · $${event.ticketPrice.toFixed(
      2
    )} — Join me on EventHub!`;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareText)
        .then(() => showToast('success', 'Event details copied to clipboard!'))
        .catch(() => showToast('success', shareText));
    } else {
      showToast('success', shareText);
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

  const interestMap = useMemo(() => {
    const map = new Map<string, InterestItem>();
    for (const item of interests) {
      map.set(item.eventId, item);
    }
    return map;
  }, [interests]);

  const displayedEvents = useMemo(
    () => (interestedOnly ? events.filter((e) => interestMap.has(e.id)) : events),
    [events, interestedOnly, interestMap]
  );

  const onSaleDisplayedEvents = useMemo(
    () => displayedEvents.filter((e) => e.status !== 'coming_soon'),
    [displayedEvents]
  );

  const comingSoonDisplayedEvents = useMemo(
    () => displayedEvents.filter((e) => e.status === 'coming_soon'),
    [displayedEvents]
  );

  const onSaleCatalogBase = useMemo(
    () => (heroEvents.length > 0 ? heroEvents : events).filter((e) => e.status !== 'coming_soon'),
    [heroEvents, events]
  );

  const dashboardMetrics = useMemo(() => {
    const seatsOpen = onSaleCatalogBase.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const ticketsHeld = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
    const activeSpend = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
    const lowStockCount = onSaleCatalogBase.filter(
      (e) => new Date(e.dateTime).getTime() > Date.now() && e.seatsAvailable <= 25
    ).length;
    const avgPrice = onSaleCatalogBase.length
      ? onSaleCatalogBase.reduce((sum, e) => sum + e.ticketPrice, 0) / onSaleCatalogBase.length
      : 0;
    return {
      eventCount: onSaleCatalogBase.length,
      seatsOpen,
      ticketsHeld,
      activeSpend,
      lowStockCount,
      avgPrice
    };
  }, [onSaleCatalogBase, confirmedBookings]);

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
              remindersCount={interests.length}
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
              className="w-full flex-1 scroll-mt-16 px-3 py-5 sm:px-5 lg:px-6"
            >
              {activeTab === 'events' ? (
                <div className="space-y-4">
                  {/* Editorial Title + Sleek Unified Glass Stats Ribbon (distinct from the Collection Bento below) */}
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.12em] text-[var(--cb-primary-ink)] uppercase">
                        <Sparkles className="h-3 w-3" />
                        {user.role === 'admin' ? 'Admin Catalog Control' : 'Live Marketplace'}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-3">
                        <RiseTitle text="Upcoming Events" />
                        <p className="cb-muted text-xs sm:text-sm">
                          Find live concerts, conferences, sports, and theatre near you.
                        </p>
                      </div>
                    </div>

                    <div className="cb-pane flex flex-wrap items-center gap-1 rounded-2xl px-3 py-2 sm:rounded-full sm:px-4">
                      <div className="flex items-center gap-2 pr-3 sm:border-r sm:border-[var(--cb-line)]">
                        <CalendarCheck className="h-3.5 w-3.5 text-[var(--cb-primary-ink)]" />
                        <span className="text-xs font-bold">
                          <Count
                            value={dashboardMetrics.eventCount}
                            format={(n) => Math.round(n).toLocaleString('en-US')}
                          />
                        </span>
                        <span className="cb-muted text-[11px]">Live</span>
                      </div>

                      <div className="flex items-center gap-2 px-3 sm:border-r sm:border-[var(--cb-line)]">
                        <Users className="h-3.5 w-3.5 text-[var(--cb-up)]" />
                        <span className="text-xs font-bold">
                          <Count
                            value={dashboardMetrics.seatsOpen}
                            format={(n) => Math.round(n).toLocaleString('en-US')}
                          />
                        </span>
                        <span className="cb-muted text-[11px]">Open Seats</span>
                      </div>

                      {user.role === 'admin' ? (
                        <div className="flex items-center gap-2 px-3 sm:border-r sm:border-[var(--cb-line)]">
                          <Ticket className="h-3.5 w-3.5 text-[var(--cb-warn)]" />
                          <span className="text-xs font-bold">
                            <Count
                              value={dashboardMetrics.lowStockCount}
                              format={(n) => Math.round(n).toLocaleString('en-US')}
                            />
                          </span>
                          <span className="cb-muted text-[11px]">
                            Alerts · Avg ${Math.round(dashboardMetrics.avgPrice)}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 px-3 sm:border-r sm:border-[var(--cb-line)]">
                          <Ticket className="h-3.5 w-3.5 text-[var(--cb-primary-ink)]" />
                          <span className="text-xs font-bold">
                            <Count
                              value={dashboardMetrics.ticketsHeld}
                              format={(n) => Math.round(n).toLocaleString('en-US')}
                            />
                          </span>
                          <span className="cb-muted text-[11px]">
                            Tickets · ${Math.round(dashboardMetrics.activeSpend).toLocaleString()}
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleTabChange('bookings')}
                        className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition hover:bg-[var(--cb-well)]"
                        title="Open Saved Reminders & Tickets"
                      >
                        <BellRing className="h-3.5 w-3.5 text-[var(--cb-warn)]" />
                        <span>{interests.length}</span>
                        <span className="cb-muted text-[11px]">Saved</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTabChange('insights')}
                        className="cb-btn cb-btn-ink ml-1 h-7 gap-1.5 px-3 text-[11px]"
                      >
                        <ChartColumn className="h-3.5 w-3.5" />
                        {user.role === 'admin' ? 'Admin Insights' : 'Open Insights'}
                      </button>
                    </div>
                  </div>

                  <CategorySpotlights
                    events={onSaleCatalogBase}
                    activeCategory={filters.category}
                    onSelectCategory={(cat) =>
                      setFilters((prev) => ({ ...prev, category: cat }))
                    }
                  />

                  <EventFilters
                    filters={filters}
                    onChange={setFilters}
                    onReset={() => {
                      setFilters(INITIAL_FILTERS);
                      setInterestedOnly(false);
                    }}
                    totalResults={onSaleDisplayedEvents.length + comingSoonDisplayedEvents.length}
                    allEvents={onSaleCatalogBase}
                    interestedOnly={interestedOnly}
                    interestedCount={interests.length}
                    onToggleInterestedOnly={() => setInterestedOnly((prev) => !prev)}
                  />

                  {loadingEvents ? (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                      {[1, 2, 3].map((item) => (
                        <div key={item} className="cb-pane h-64 animate-pulse" />
                      ))}
                    </div>
                  ) : onSaleDisplayedEvents.length === 0 && comingSoonDisplayedEvents.length === 0 ? (
                    <div className="cb-pane px-6 py-16 text-center">
                      <CalendarX2 className="cb-faint mx-auto h-10 w-10" />
                      <h2 className="mt-3 text-lg font-semibold">
                        {interestedOnly
                          ? 'No interested events matching yet'
                          : 'No matching events found'}
                      </h2>
                      <p className="cb-muted mt-1 text-sm">
                        {interestedOnly
                          ? 'Mark any upcoming event with the heart or Notify Me button to track reminders here.'
                          : 'Try adjusting your search filters or check back later for new listings.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {onSaleDisplayedEvents.length > 0 && (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                          {onSaleDisplayedEvents.map((event, idx) => {
                            const saved = interestMap.get(event.id);
                            return (
                              <EventCard
                                key={event.id}
                                event={event}
                                index={idx}
                                isAdmin={user.role === 'admin'}
                                isInterested={Boolean(saved)}
                                reminderOffset={saved?.reminderOffset}
                                interestBusy={Boolean(busyInterestIds[event.id])}
                                onToggleInterest={handleToggleInterest}
                                onBook={setBookingTarget}
                                onEdit={setEditingEvent}
                                onDelete={handleDeleteEvent}
                                onAddSeats={setAddSeatsTarget}
                              />
                            );
                          })}
                        </div>
                      )}

                      <ComingSoonSection
                        events={comingSoonDisplayedEvents}
                        isAdmin={user.role === 'admin'}
                        interestMap={interestMap}
                        busyIds={busyInterestIds}
                        onToggleInterest={handleToggleInterest}
                        onViewReminders={() => handleTabChange('bookings')}
                        onOpenSales={(evt) =>
                          setEditingEvent({
                            ...evt,
                            status: 'on_sale',
                            seatsAvailable: evt.seatsAvailable > 0 ? evt.seatsAvailable : 100
                          })
                        }
                        onEdit={setEditingEvent}
                        onDelete={handleDeleteEvent}
                      />
                    </>
                  )}
                </div>
              ) : activeTab === 'bookings' ? (
                <div className="space-y-6">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--cb-primary-ink)] uppercase">
                      <Ticket className="h-3.5 w-3.5" />
                      Reservations, E-Tickets &amp; Reminders
                    </p>
                    <div className="mt-1">
                      <RiseTitle text="My Bookings & Reminders" />
                    </div>
                    <p className="cb-muted mt-1 text-sm">
                      Manage your confirmed passes, export calendar alerts, and track upcoming
                      interested events before they sell out.
                    </p>
                  </div>
                  <MyBookingsView
                    bookings={bookings}
                    interests={interests}
                    loading={loadingBookings}
                    onCancelBooking={handleCancelBooking}
                    onViewTicket={(booking) => setTicketModalData({ booking })}
                    onBrowseEvents={() => handleTabChange('events')}
                    onUpdateReminder={handleUpdateReminder}
                    onRemoveInterest={handleRemoveInterest}
                    onBookEvent={setBookingTarget}
                    onShareEvent={handleShareEvent}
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
