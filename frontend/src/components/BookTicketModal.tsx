import { useState, type FormEvent } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatEventDate } from './EventCard';

interface BookTicketModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookTicketModal({ event, onClose, onConfirm }: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = Math.round(tickets * event.ticketPrice * 100) / 100;

  async function handleSubmit(e: FormEvent) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-indigo-400">{event.eventCode}</span>
            <h2 id="book-modal-title" className="text-xl font-bold text-white">
              Book Tickets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <p className="font-semibold text-white">{event.name}</p>
          <p className="mt-1 text-xs text-slate-400">{event.venue}</p>
          <p className="mt-0.5 text-xs text-slate-400">{formatEventDate(event.dateTime)}</p>
          <p className="mt-2 text-xs font-medium text-emerald-300">
            {event.seatsAvailable} seats currently available
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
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
      </div>
    </div>
  );
}
