import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { EventItem, EventPayload, EventSalesStatus } from '../types';

interface EventFormModalProps {
  initialEvent?: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventPayload) => Promise<void>;
}

function toLocalDateTimeInput(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 86400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function EventFormModal({ initialEvent, onClose, onSubmit }: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);
  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState(initialEvent?.category ?? 'concert');
  const [dateTimeLocal, setDateTimeLocal] = useState(
    toLocalDateTimeInput(initialEvent?.dateTime)
  );
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : '50'
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : '100'
  );
  const [status, setStatus] = useState<EventSalesStatus>(
    initialEvent?.status === 'coming_soon' ? 'coming_soon' : 'on_sale'
  );
  const [onSaleAtLocal, setOnSaleAtLocal] = useState(
    initialEvent?.onSaleAt ? toLocalDateTimeInput(initialEvent.onSaleAt) : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const isoDate = new Date(dateTimeLocal).toISOString();
      const isoOnSale =
        status === 'coming_soon' && onSaleAtLocal ? new Date(onSaleAtLocal).toISOString() : null;
      await onSubmit({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: isoDate,
        ticketPrice: Number(ticketPrice),
        seatsAvailable: Number(seatsAvailable),
        status,
        onSaleAt: isoOnSale
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(14,24,32,.36)] p-4 backdrop-blur-md"
    >
      <div className="cb-float w-full max-w-lg rounded-[26px] p-6">
        <div className="flex items-center justify-between">
          <h2 id="event-form-title" className="text-xl font-bold">
            {isEditing ? 'Update Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
          >
            <X className="h-5 w-5" />
          </button>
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="cb-muted mb-1 block text-xs font-semibold">
                Event Code
              </label>
              <input
                id="evt-code"
                type="text"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="CON-2026-09"
                className="cb-input"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="cb-muted mb-1 block text-xs font-semibold">
                Category
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="cb-input"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
                <option value="festival">Festival</option>
                <option value="workshop">Workshop</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="cb-muted mb-1 block text-xs font-semibold">
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Electric Nights Live"
              className="cb-input"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="cb-muted mb-1 block text-xs font-semibold">
              Venue
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Grand Civic Hall, Chicago"
              className="cb-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="evt-price" className="cb-muted mb-1 block text-xs font-semibold">
                Price ($)
              </label>
              <input
                id="evt-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="cb-input"
              />
            </div>

            <div>
              <label htmlFor="evt-seats" className="cb-muted mb-1 block text-xs font-semibold">
                Seats Available
              </label>
              <input
                id="evt-seats"
                type="number"
                required
                min="0"
                step="1"
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="cb-input"
              />
            </div>

            <div>
              <label htmlFor="evt-datetime" className="cb-muted mb-1 block text-xs font-semibold">
                Date & Time
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="cb-input px-2.5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-status" className="cb-muted mb-1 block text-xs font-semibold">
                Sales Release Mode
              </label>
              <select
                id="evt-status"
                value={status}
                onChange={(e) => {
                  const next = e.target.value as EventSalesStatus;
                  setStatus(next);
                  if (next === 'coming_soon' && seatsAvailable === '100') {
                    setSeatsAvailable('0');
                  } else if (next === 'on_sale' && seatsAvailable === '0') {
                    setSeatsAvailable('100');
                  }
                }}
                className="cb-input"
              >
                <option value="on_sale">On Sale Now (Bookable)</option>
                <option value="coming_soon">Coming Soon · Presale Drop</option>
              </select>
            </div>

            {status === 'coming_soon' && (
              <div>
                <label htmlFor="evt-onsale" className="cb-muted mb-1 block text-xs font-semibold">
                  Tickets Drop Date (Optional)
                </label>
                <input
                  id="evt-onsale"
                  type="datetime-local"
                  value={onSaleAtLocal}
                  onChange={(e) => setOnSaleAtLocal(e.target.value)}
                  className="cb-input px-2.5 text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="cb-btn">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cb-btn cb-btn-ink disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
