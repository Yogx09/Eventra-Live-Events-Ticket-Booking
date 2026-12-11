import {
  Armchair,
  Calendar,
  Edit3,
  MapPin,
  PlusCircle,
  Ticket,
  Trash2
} from 'lucide-react';
import type { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

const CATEGORY_TILE_BG: Record<string, string> = {
  concert: 'var(--cb-primary-soft)',
  conference: 'var(--cb-sea-soft)',
  sports: 'var(--cb-up-soft)',
  theatre: 'var(--cb-warn-soft)'
};

const CATEGORY_TILE_TEXT: Record<string, string> = {
  concert: 'var(--cb-primary-ink)',
  conference: 'var(--cb-sea)',
  sports: 'var(--cb-up)',
  theatre: 'var(--cb-warn)'
};

export function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats
}: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const bookDisabled = hasStarted || isSoldOut;

  const key = event.category.toLowerCase();
  const pillBg = CATEGORY_TILE_BG[key] ?? 'var(--cb-primary-soft)';
  const pillText = CATEGORY_TILE_TEXT[key] ?? 'var(--cb-primary-ink)';

  const bookLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="cb-pane group flex flex-col justify-between p-5 transition-transform duration-300 hover:-translate-y-0.5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span
            className="inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold capitalize"
            style={{ background: pillBg, color: pillText }}
          >
            {event.category}
          </span>
          <span className="cb-well cb-muted rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold tracking-tight">
          {event.name}
        </h3>

        <div className="cb-muted mt-3 space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[var(--cb-primary)]" />
            <span>{formatEventDate(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[var(--cb-primary)]" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Armchair className="h-4 w-4 shrink-0 text-[var(--cb-primary)]" />
            <span>
              {isSoldOut ? (
                <span className="font-semibold" style={{ color: 'var(--cb-down)' }}>
                  0 seats remaining
                </span>
              ) : (
                <span className="font-semibold" style={{ color: 'var(--cb-up)' }}>
                  {event.seatsAvailable} seats available
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--cb-line)] pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="cb-faint text-[11px] font-semibold uppercase tracking-wider">
              Ticket Price
            </p>
            <p className="text-xl font-bold">${event.ticketPrice.toFixed(2)}</p>
          </div>

          <button
            type="button"
            disabled={bookDisabled}
            onClick={() => onBook(event)}
            className={`cb-btn ${
              bookDisabled ? 'cursor-not-allowed opacity-45' : 'cb-btn-ink'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {bookLabel}
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-dashed border-[var(--cb-line)] pt-3">
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="cb-btn cb-btn-sm"
              style={{ color: 'var(--cb-up)' }}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Seats
            </button>
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="cb-btn cb-btn-sm"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="cb-btn cb-btn-sm"
              style={{ color: 'var(--cb-down)' }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
