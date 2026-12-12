import { useMemo, useState } from 'react';
import {
  Armchair,
  BellOff,
  BellRing,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  MapPin,
  QrCode,
  Share2,
  Sparkles,
  Ticket,
  XCircle
} from 'lucide-react';
import { Count } from '@/components/ui/corbel-sales-dashboard';
import {
  REMINDER_OPTIONS,
  downloadEventCalendar,
  formatCountdown,
  getReminderLabel
} from '@/lib/eventUtils';
import type { BookingItem, EventItem, InterestItem, ReminderOffset } from '../types';
import { formatEventDate } from './EventCard';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  interests?: InterestItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onViewTicket: (booking: BookingItem) => void;
  onBrowseEvents: () => void;
  onUpdateReminder?: (eventId: string, reminderOffset: ReminderOffset) => Promise<void>;
  onRemoveInterest?: (eventId: string) => Promise<void>;
  onBookEvent?: (event: EventItem) => void;
  onShareEvent?: (event: EventItem) => void;
}

type TicketsSubTab = 'all' | 'tickets' | 'reminders';

export function MyBookingsView({
  bookings,
  interests = [],
  loading,
  onCancelBooking,
  onViewTicket,
  onBrowseEvents,
  onUpdateReminder,
  onRemoveInterest,
  onBookEvent,
  onShareEvent
}: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [updatingInterestId, setUpdatingInterestId] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<TicketsSubTab>('all');

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const confirmedEventIds = useMemo(
    () => new Set(confirmedBookings.map((b) => b.eventId)),
    [confirmedBookings]
  );
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  // Pick the nearest upcoming reminder or ticket within 7 days to spotlight at top
  const nextAlert = useMemo(() => {
    const candidates: (
      | { kind: 'booking'; dateTime: string; booking: BookingItem }
      | { kind: 'interest'; dateTime: string; interest: InterestItem }
    )[] = [];

    for (const b of confirmedBookings) {
      const c = formatCountdown(b.event.dateTime);
      if (!c.hasStarted && c.isSoon) {
        candidates.push({ kind: 'booking', dateTime: b.event.dateTime, booking: b });
      }
    }
    for (const i of interests) {
      const targetDate =
        i.event.status === 'coming_soon' && i.event.onSaleAt
          ? i.event.onSaleAt
          : i.event.dateTime;
      const c = formatCountdown(targetDate);
      if (!c.hasStarted && c.isSoon && !confirmedEventIds.has(i.eventId)) {
        candidates.push({ kind: 'interest', dateTime: targetDate, interest: i });
      }
    }

    candidates.sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    );
    return candidates[0] ?? null;
  }, [confirmedBookings, interests, confirmedEventIds]);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  async function handleReminderChange(eventId: string, nextOffset: ReminderOffset) {
    if (!onUpdateReminder) return;
    setUpdatingInterestId(eventId);
    try {
      await onUpdateReminder(eventId, nextOffset);
    } finally {
      setUpdatingInterestId(null);
    }
  }

  async function handleRemoveSaved(eventId: string) {
    if (!onRemoveInterest) return;
    setUpdatingInterestId(eventId);
    try {
      await onRemoveInterest(eventId);
    } finally {
      setUpdatingInterestId(null);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2].map((item) => (
          <div key={item} className="cb-pane h-44 animate-pulse" />
        ))}
      </div>
    );
  }

  const showTickets = subTab === 'all' || subTab === 'tickets';
  const showReminders = subTab === 'all' || subTab === 'reminders';
  const hasAnything = bookings.length > 0 || interests.length > 0;

  return (
    <div className="space-y-6">
      {/* 4-Card Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cb-tile cb-sky p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Active Bookings
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={confirmedBookings.length} format={(n) => String(Math.round(n))} />
          </p>
        </div>
        <div className="cb-tile cb-mint p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Confirmed Tickets
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={totalTickets} format={(n) => String(Math.round(n))} />
          </p>
        </div>
        <div className="cb-tile cb-coral p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Saved Reminders
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={interests.length} format={(n) => String(Math.round(n))} />
          </p>
        </div>
        <div className="cb-tile cb-lemon p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Active Spend
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={totalSpent} format={(n) => `$${n.toFixed(2)}`} />
          </p>
        </div>
      </div>

      {/* Upcoming Reminder Alert Spotlight */}
      {nextAlert && (
        <div
          role="region"
          aria-label="Upcoming event reminder spotlight"
          className="cb-pane flex flex-col justify-between gap-4 border-l-4 p-4 sm:flex-row sm:items-center sm:p-5"
          style={{ borderLeftColor: 'var(--cb-warn)' }}
        >
          <div className="flex items-start gap-3">
            <div
              className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl"
              style={{ background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }}
            >
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{ background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }}
                >
                  Upcoming Reminder ·{' '}
                  {formatCountdown(nextAlert.dateTime).label}
                </span>
                <span className="cb-faint font-mono text-xs">
                  {nextAlert.kind === 'booking'
                    ? nextAlert.booking.event.eventCode
                    : nextAlert.interest.event.eventCode}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold sm:text-base">
                {nextAlert.kind === 'booking'
                  ? `${nextAlert.booking.event.name} (${nextAlert.booking.tickets} ticket${
                      nextAlert.booking.tickets === 1 ? '' : 's'
                    } ready)`
                  : `${nextAlert.interest.event.name} · Reminder set (${getReminderLabel(
                      nextAlert.interest.reminderOffset
                    )})`}
              </p>
              <p className="cb-muted text-xs">
                {nextAlert.kind === 'booking'
                  ? `${nextAlert.booking.event.venue} · ${formatEventDate(nextAlert.dateTime)}`
                  : nextAlert.interest.event.status === 'coming_soon'
                    ? `${nextAlert.interest.event.venue} · Presale drop alert`
                    : `${nextAlert.interest.event.venue} · ${
                        nextAlert.interest.event.seatsAvailable
                      } seats remaining`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                nextAlert.kind === 'booking'
                  ? downloadEventCalendar(nextAlert.booking.event, '24h')
                  : downloadEventCalendar(
                      nextAlert.interest.event,
                      nextAlert.interest.reminderOffset
                    )
              }
              className="cb-btn cb-btn-sm"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Add Calendar Alert
            </button>

            {nextAlert.kind === 'booking' ? (
              <button
                type="button"
                onClick={() => onViewTicket(nextAlert.booking)}
                className="cb-btn cb-btn-ink cb-btn-sm"
              >
                <QrCode className="h-3.5 w-3.5" />
                View E-Ticket
              </button>
            ) : (
              onBookEvent &&
              nextAlert.interest.event.status !== 'coming_soon' &&
              nextAlert.interest.event.seatsAvailable > 0 && (
                <button
                  type="button"
                  onClick={() => onBookEvent(nextAlert.interest.event)}
                  className="cb-btn cb-btn-ink cb-btn-sm"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  Book Now
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Filter Bar for Booked Tickets vs Interested Reminders */}
      {hasAnything && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="cb-well inline-flex flex-wrap gap-1 rounded-full p-1">
            {(
              [
                { id: 'all', label: `All (${bookings.length + interests.length})` },
                { id: 'tickets', label: `Booked Tickets (${bookings.length})` },
                { id: 'reminders', label: `Interested & Reminders (${interests.length})` }
              ] as { id: TicketsSubTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                aria-pressed={subTab === tab.id}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  subTab === tab.id
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow'
                    : 'cb-muted hover:text-[var(--cb-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={onBrowseEvents} className="cb-btn cb-btn-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Explore More Events
          </button>
        </div>
      )}

      {!hasAnything ? (
        <div className="cb-pane px-6 py-14 text-center">
          <Ticket className="cb-faint mx-auto h-10 w-10" />
          <h3 className="mt-3 text-lg font-semibold">No bookings or reminders yet</h3>
          <p className="cb-muted mt-1 text-sm">
            Reserve tickets or mark upcoming events as Interested to track countdowns and
            reminders here.
          </p>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="cb-btn cb-btn-ink mt-5"
          >
            Browse Events
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Interested Events & Reminders Section */}
          {showReminders && (interests.length > 0 || subTab === 'reminders') && (
            <section aria-label="Saved event reminders" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                  <h3 className="text-base font-bold">
                    Interested Events &amp; Reminders ({interests.length})
                  </h3>
                </div>
                <span className="cb-muted text-xs">
                  Calendar alerts &amp; price/seat availability tracked automatically
                </span>
              </div>

              {interests.length === 0 ? (
                <div className="cb-pane p-8 text-center">
                  <BellRing className="cb-faint mx-auto h-8 w-8" />
                  <p className="mt-2 text-sm font-semibold">No interested reminders saved</p>
                  <p className="cb-muted mt-1 text-xs">
                    Tap the heart icon on any upcoming event on the homepage to add it here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {interests.map((interest) => {
                    const evt = interest.event;
                    const isComingSoon = evt.status === 'coming_soon';
                    const countdown = formatCountdown(evt.dateTime);
                    const dropCountdown = evt.onSaleAt ? formatCountdown(evt.onSaleAt) : null;
                    const isSoldOut = !isComingSoon && evt.seatsAvailable <= 0;
                    const alreadyBooked = confirmedEventIds.has(evt.id);
                    const isBusy = updatingInterestId === evt.id;

                    return (
                      <article
                        key={interest.id}
                        className="cb-pane flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="cb-faint font-mono text-xs font-semibold">
                                  {evt.eventCode}
                                </span>
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                                  style={{
                                    background: 'var(--cb-warn-soft)',
                                    color: 'var(--cb-warn)'
                                  }}
                                >
                                  <Clock className="h-3 w-3" />
                                  {isComingSoon && dropCountdown && !dropCountdown.hasStarted
                                    ? `Drops ${dropCountdown.shortLabel.toLowerCase()}`
                                    : countdown.label}
                                </span>
                                {alreadyBooked && (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                                    style={{
                                      background: 'var(--cb-up-soft)',
                                      color: 'var(--cb-up)'
                                    }}
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    Ticket Booked
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1 text-lg font-bold">{evt.name}</h3>
                            </div>

                            {isComingSoon ? (
                              <span
                                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                style={{
                                  background: 'var(--cb-warn-soft)',
                                  color: 'var(--cb-warn)'
                                }}
                              >
                                <Lock className="h-3.5 w-3.5" />
                                Coming Soon · Not On Sale
                              </span>
                            ) : (
                              <span
                                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                style={{
                                  background: isSoldOut ? 'var(--cb-down-soft)' : 'var(--cb-up-soft)',
                                  color: isSoldOut ? 'var(--cb-down)' : 'var(--cb-up)'
                                }}
                              >
                                <Armchair className="h-3.5 w-3.5" />
                                {isSoldOut ? 'Sold Out' : `${evt.seatsAvailable} left`}
                              </span>
                            )}
                          </div>

                          <div className="cb-muted mt-3 space-y-1.5 text-sm">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-[var(--cb-primary)]" />
                              <span>{formatEventDate(evt.dateTime)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-[var(--cb-primary)]" />
                              <span>{evt.venue}</span>
                            </div>
                            {isComingSoon && evt.onSaleAt && (
                              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cb-warn)]">
                                <Lock className="h-3.5 w-3.5" />
                                <span>Tickets open {formatEventDate(evt.onSaleAt)}</span>
                              </div>
                            )}
                          </div>

                          {/* Reminder Lead-Time Picker */}
                          <div className="cb-well mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                              <BellRing className="h-3.5 w-3.5 text-[var(--cb-warn)]" />
                              {isComingSoon ? 'Drop alert timing' : 'Remind me'}
                            </span>
                            <select
                              aria-label={`Reminder timing for ${evt.name}`}
                              disabled={isBusy || !onUpdateReminder}
                              value={interest.reminderOffset}
                              onChange={(e) =>
                                void handleReminderChange(
                                  evt.id,
                                  e.target.value as ReminderOffset
                                )
                              }
                              className="cb-input h-8 w-auto min-w-[145px] py-1 text-xs font-semibold"
                            >
                              {REMINDER_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-4">
                          <span className="text-sm font-bold">
                            ${evt.ticketPrice.toFixed(2)}{' '}
                            <span className="cb-faint text-xs font-normal">/ ticket</span>
                          </span>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => downloadEventCalendar(evt, interest.reminderOffset)}
                              className="cb-btn cb-btn-sm"
                              title="Download .ics calendar reminder"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              Calendar
                            </button>

                            {onShareEvent && (
                              <button
                                type="button"
                                onClick={() => onShareEvent(evt)}
                                className="cb-btn cb-btn-sm"
                                title="Copy event invite details"
                              >
                                <Share2 className="h-3.5 w-3.5" />
                                Share
                              </button>
                            )}

                            {onBookEvent && (
                              <button
                                type="button"
                                disabled={isComingSoon || countdown.hasStarted || isSoldOut}
                                onClick={() => onBookEvent(evt)}
                                className={`cb-btn cb-btn-sm ${
                                  isComingSoon || countdown.hasStarted || isSoldOut
                                    ? 'cursor-not-allowed opacity-45'
                                    : 'cb-btn-ink'
                                }`}
                              >
                                {isComingSoon ? (
                                  <>
                                    <Lock className="h-3.5 w-3.5" />
                                    Not On Sale Yet
                                  </>
                                ) : (
                                  <>
                                    <Ticket className="h-3.5 w-3.5" />
                                    Book Tickets
                                  </>
                                )}
                              </button>
                            )}

                            {onRemoveInterest && (
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-label={`Remove reminder for ${evt.name}`}
                                onClick={() => void handleRemoveSaved(evt.id)}
                                className="cb-btn cb-btn-sm"
                                style={{
                                  background: 'var(--cb-down-soft)',
                                  color: 'var(--cb-down)',
                                  boxShadow: 'none'
                                }}
                              >
                                <BellOff className="h-3.5 w-3.5" />
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Booked Tickets Section */}
          {showTickets && (bookings.length > 0 || subTab === 'tickets') && (
            <section aria-label="Booked tickets" className="space-y-3">
              {interests.length > 0 && (
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-[var(--cb-primary-ink)]" />
                  <h3 className="text-base font-bold">
                    Booked Tickets ({bookings.length})
                  </h3>
                </div>
              )}

              {bookings.length === 0 ? (
                <div className="cb-pane p-8 text-center">
                  <Ticket className="cb-faint mx-auto h-8 w-8" />
                  <p className="mt-2 text-sm font-semibold">No booked tickets yet</p>
                  <p className="cb-muted mt-1 text-xs">
                    Pick any event from your saved reminders or the live catalog to reserve seats.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {bookings.map((booking) => {
                    const countdown = formatCountdown(booking.event.dateTime);
                    const eventStarted = countdown.hasStarted;
                    const canCancel = booking.status === 'confirmed' && !eventStarted;

                    return (
                      <article
                        key={booking.id}
                        className="cb-pane flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="cb-faint font-mono text-xs font-semibold">
                                  {booking.event.eventCode}
                                </span>
                                {!eventStarted && booking.status === 'confirmed' && (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                    style={{
                                      background: 'var(--cb-primary-soft)',
                                      color: 'var(--cb-primary-ink)'
                                    }}
                                  >
                                    <Clock className="h-3 w-3" />
                                    {countdown.label}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-0.5 text-lg font-bold">
                                {booking.event.name}
                              </h3>
                            </div>

                            {booking.status === 'confirmed' ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                style={{ background: 'var(--cb-up-soft)', color: 'var(--cb-up)' }}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Confirmed
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                style={{
                                  background: 'var(--cb-down-soft)',
                                  color: 'var(--cb-down)'
                                }}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancelled
                              </span>
                            )}
                          </div>

                          <div className="cb-muted mt-3 space-y-1.5 text-sm">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-[var(--cb-primary)]" />
                              <span>{formatEventDate(booking.event.dateTime)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-[var(--cb-primary)]" />
                              <span>{booking.event.venue}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] pt-4">
                          <div className="text-sm">
                            <p>
                              <span className="font-semibold">{booking.tickets}</span>{' '}
                              {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                              <span className="font-bold">
                                ${booking.totalPrice.toFixed(2)}
                              </span>
                            </p>
                            <p className="cb-faint text-xs">
                              Booked {formatEventDate(booking.bookedAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {booking.status === 'confirmed' && !eventStarted && (
                              <button
                                type="button"
                                onClick={() => downloadEventCalendar(booking.event, '24h')}
                                className="cb-btn cb-btn-sm"
                                title="Download .ics calendar reminder"
                              >
                                <CalendarPlus className="h-3.5 w-3.5" />
                                Calendar
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onViewTicket(booking)}
                              className="cb-btn cb-btn-sm"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              View E-Ticket
                            </button>

                            {canCancel ? (
                              <button
                                type="button"
                                disabled={cancellingId === booking.id}
                                onClick={() => handleCancel(booking.id)}
                                className="cb-btn cb-btn-sm disabled:opacity-60"
                                style={{
                                  background: 'var(--cb-down-soft)',
                                  color: 'var(--cb-down)',
                                  boxShadow: 'none'
                                }}
                              >
                                {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                              </button>
                            ) : (
                              booking.status === 'confirmed' && (
                                <span className="cb-faint text-xs font-medium">
                                  Event already started
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
