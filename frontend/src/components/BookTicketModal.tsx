import { useState, type FormEvent } from 'react';
import { Armchair, Hash, Minus, Plus, Ticket, X } from 'lucide-react';
import VenueTicketing, { type TicketOrder, type VenueMode } from '@/components/ui/venue-ticketing';
import type { EventItem } from '../types';
import { formatEventDate } from './EventCard';

export type SelectedSeatsInfo = TicketOrder['seats'];

interface BookTicketModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number, seats?: SelectedSeatsInfo) => Promise<void>;
}

function venueModeForCategory(category: string): VenueMode {
  const c = category.toLowerCase();
  if (c === 'sports') return 'stadium';
  if (c === 'theatre') return 'ice';
  return 'arena';
}

export function BookTicketModal({ event, onClose, onConfirm }: BookTicketModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/85 p-3 backdrop-blur-md sm:p-5"
    >
      <div
        className={`w-full rounded-3xl border border-slate-800 bg-slate-900/95 p-5 shadow-2xl transition-all sm:p-6 ${
          bookingMode === 'map' ? 'max-w-6xl' : 'max-w-md'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-indigo-400">{event.eventCode}</span>
            <h2 id="book-modal-title" className="text-xl font-bold text-white">
              {event.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {event.venue} · {formatEventDate(event.dateTime)} ·{' '}
              <span className="font-semibold text-emerald-300">
                {event.seatsAvailable} seats available
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              role="tablist"
              aria-label="Booking selection mode"
              className="flex rounded-xl border border-slate-800 bg-slate-950 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={bookingMode === 'map'}
                onClick={() => setBookingMode('map')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  bookingMode === 'map'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  bookingMode === 'quick'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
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
              className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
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
              skipBuiltInModal={true}
              liveSales={true}
              customEvent={{
                kicker: `${event.category.toUpperCase()} · ${event.eventCode}`,
                title: event.name,
                venue: event.venue,
                date: dateStr,
                time: timeStr,
                doors: `${event.seatsAvailable} total seats left`
              }}
              onCheckout={handleMapCheckout}
              className="dark shadow-2xl"
            />
          </div>
        ) : (
          <form onSubmit={handleQuickSubmit} className="mt-5 space-y-5">
            <div>
              <label htmlFor="ticket-count" className="mb-2 block text-sm font-medium text-slate-300">
                Number of Tickets
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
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
                  className="w-24 rounded-xl border border-slate-700 bg-slate-950 py-2 text-center text-base font-bold text-white focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-4 py-3">
              <span className="text-sm text-slate-300">
                Total ({tickets} × ${event.ticketPrice.toFixed(2)})
              </span>
              <span className="text-xl font-bold text-white">${total.toFixed(2)}</span>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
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
