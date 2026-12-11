import { useState, type FormEvent } from 'react';
import { Armchair, Hash, Minus, Plus, Ticket, X } from 'lucide-react';
import type { CorbelTheme } from '@/components/ui/corbel-sales-dashboard';
import VenueTicketing, { type TicketOrder, type VenueMode } from '@/components/ui/venue-ticketing';
import type { EventItem } from '../types';
import { formatEventDate } from './EventCard';

export type SelectedSeatsInfo = TicketOrder['seats'];

interface BookTicketModalProps {
  event: EventItem;
  theme?: CorbelTheme;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number, seats?: SelectedSeatsInfo) => Promise<void>;
}

function venueModeForCategory(category: string): VenueMode {
  const c = category.toLowerCase();
  if (c === 'sports') return 'stadium';
  if (c === 'theatre') return 'ice';
  return 'arena';
}

export function BookTicketModal({
  event,
  theme = 'light',
  onClose,
  onConfirm
}: BookTicketModalProps) {
  const [bookingMode, setBookingMode] = useState<'map' | 'quick'>('map');
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = Math.round(tickets * event.ticketPrice * 100) / 100;
  const maxSelectable = Math.max(1, Math.min(8, event.seatsAvailable));
  const eventDate = new Date(event.dateTime);
  const dateStr = eventDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
  const timeStr = eventDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  });

  async function handleQuickSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.seatsAvailable) {
      setError(`Choose between 1 and ${event.seatsAvailable} tickets.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMapCheckout(order: TicketOrder) {
    setError(null);
    const count = order.seats.length;
    if (count < 1 || count > event.seatsAvailable) {
      setError(`Choose between 1 and ${event.seatsAvailable} seats.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, count, order.seats);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgba(14,24,32,.36)] p-3 backdrop-blur-md sm:p-5"
    >
      <div
        className={`cb-float w-full rounded-[26px] p-5 transition-all sm:p-6 ${
          bookingMode === 'map' ? 'max-w-6xl' : 'max-w-md'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold text-[var(--cb-primary)]">
              {event.eventCode}
            </span>
            <h2 id="book-modal-title" className="text-xl font-bold">
              {event.name}
            </h2>
            <p className="cb-muted mt-0.5 text-xs">
              {event.venue} · {formatEventDate(event.dateTime)} ·{' '}
              <span className="font-semibold" style={{ color: 'var(--cb-up)' }}>
                {event.seatsAvailable} seats available
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Booking selection mode"
              className="cb-well flex rounded-full p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={bookingMode === 'map'}
                onClick={() => setBookingMode('map')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  bookingMode === 'map'
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow'
                    : 'cb-muted hover:text-[var(--cb-text)]'
                }`}
              >
                <Armchair className="h-3.5 w-3.5" />
                3D Seat Map
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={bookingMode === 'quick'}
                onClick={() => setBookingMode('quick')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  bookingMode === 'quick'
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow'
                    : 'cb-muted hover:text-[var(--cb-text)]'
                }`}
              >
                <Hash className="h-3.5 w-3.5" />
                Quick Quantity
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl px-3.5 py-2.5 text-sm font-semibold"
            style={{ background: 'var(--cb-down-soft)', color: 'var(--cb-down)' }}
          >
            {error}
          </div>
        )}

        {bookingMode === 'map' ? (
          <div className="mt-4">
            <VenueTicketing
              defaultMode={venueModeForCategory(event.category)}
              maxTickets={maxSelectable}
              feeRate={0}
              flatPrice={event.ticketPrice}
              availableSeatsCount={event.seatsAvailable}
              eventSeed={event.eventCode}
              skipBuiltInModal={true}
              liveSales={false}
              customEvent={{
                kicker: `${event.category.toUpperCase()} · ${event.eventCode}`,
                title: event.name,
                venue: event.venue,
                date: dateStr,
                time: timeStr,
                doors: 'Instant E-Ticket'
              }}
              onCheckout={handleMapCheckout}
              className={theme === 'dark' ? 'dark shadow-2xl' : 'shadow-2xl'}
            />
          </div>
        ) : (
          <form onSubmit={handleQuickSubmit} className="mt-5 space-y-5">
            <div>
              <label htmlFor="ticket-count" className="cb-muted mb-2 block text-sm font-semibold">
                Number of Tickets
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="cb-btn h-10 w-10 px-0"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={event.seatsAvailable}
                  step={1}
                  value={tickets}
                  onChange={(e) => setTickets(Math.max(1, Number(e.target.value) || 1))}
                  className="cb-input w-24 text-center text-base font-bold"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                  className="cb-btn h-10 w-10 px-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              className="flex items-center justify-between rounded-2xl px-4 py-3"
              style={{ background: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)' }}
            >
              <span className="text-sm font-semibold">
                Total ({tickets} × ${event.ticketPrice.toFixed(2)})
              </span>
              <span className="text-xl font-bold">${total.toFixed(2)}</span>
            </div>

            <div className="flex justify-end gap-3">
              <button type="button" onClick={onClose} className="cb-btn">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="cb-btn cb-btn-ink disabled:opacity-60"
              >
                <Ticket className="h-4 w-4" />
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
