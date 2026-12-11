import { useState, type FormEvent } from 'react';
import { PlusCircle, X } from 'lucide-react';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onConfirm }: AddSeatsModalProps) {
  const [seats, setSeats] = useState(50);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1 seat.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, seats);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(14,24,32,.36)] p-4 backdrop-blur-md"
    >
      <div className="cb-float w-full max-w-sm rounded-[26px] p-6">
        <div className="flex items-start justify-between">
          <div>
            <span className="font-mono text-xs font-semibold text-[var(--cb-up)]">
              {event.eventCode}
            </span>
            <h2 id="add-seats-title" className="text-xl font-bold">
              Add Seats
            </h2>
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

        <p className="cb-muted mt-2 text-sm">
          {event.name} currently has <strong>{event.seatsAvailable}</strong> seats available.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-2xl px-3.5 py-2 text-sm font-semibold"
            style={{ background: 'var(--cb-down-soft)', color: 'var(--cb-down)' }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="seats-to-add" className="cb-muted mb-1.5 block text-sm font-semibold">
              Additional Seats
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="cb-input text-base font-bold"
            />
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
              <PlusCircle className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
