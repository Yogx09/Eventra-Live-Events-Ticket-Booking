import {
  Armchair,
  BellRing,
  Calendar,
  Clock,
  Edit3,
  Heart,
  MapPin,
  PlusCircle,
  Ticket,
  Trash2
} from 'lucide-react';
import { getCategoryEditorial, getEventBrief, getEventPhoto } from '@/lib/eventMedia';
import { formatCountdown, getReminderLabel } from '@/lib/eventUtils';
import type { EventItem, ReminderOffset } from '../types';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  index?: number;
  isInterested?: boolean;
  reminderOffset?: ReminderOffset;
  interestBusy?: boolean;
  onToggleInterest?: (event: EventItem) => void;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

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
  index = 0,
  isInterested = false,
  reminderOffset = '24h',
  interestBusy = false,
  onToggleInterest,
  onBook,
  onEdit,
  onDelete,
  onAddSeats
}: EventCardProps) {
  const countdown = formatCountdown(event.dateTime);
  const hasStarted = countdown.hasStarted;
  const isComingSoon = event.status === 'coming_soon';
  const isSoldOut = !isComingSoon && event.seatsAvailable <= 0;
  const bookDisabled = hasStarted || isSoldOut || isComingSoon;

  const editorial = getCategoryEditorial(event.category);
  const photo = getEventPhoto(event, index);
  const brief = getEventBrief(event);

  const bookLabel = isComingSoon
    ? 'Coming Soon'
    : hasStarted
      ? 'Event Started'
      : isSoldOut
        ? 'Sold Out'
        : 'Book Tickets';

  return (
    <article className="cb-pane group flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1">
      <div>
        {/* Unified Grand Event Banner Wrapper */}
        <div className="relative h-40 w-full overflow-hidden bg-slate-900">
          <img
            src={photo}
            alt={`${event.name} stage showcase`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-slate-950/35"
          />

          <div className="absolute inset-x-3.5 top-3 flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize shadow-sm backdrop-blur-md"
              style={{ background: editorial.badgeBg, color: editorial.badgeText }}
            >
              {event.category}
            </span>

            <div className="flex items-center gap-1.5">
              <span className="rounded-lg bg-slate-950/65 px-2 py-0.5 font-mono text-[11px] font-semibold text-white/95 ring-1 ring-white/15 backdrop-blur-md">
                {event.eventCode}
              </span>
              {onToggleInterest && (
                <button
                  type="button"
                  disabled={interestBusy}
                  onClick={() => onToggleInterest(event)}
                  aria-pressed={isInterested}
                  aria-label={
                    isInterested
                      ? `Remove interested reminder for ${event.name}`
                      : `Mark as interested in ${event.name}`
                  }
                  title={
                    isInterested
                      ? `Reminder set (${getReminderLabel(reminderOffset)}) · Click to remove`
                      : 'Mark as interested & set reminder'
                  }
                  className={`grid h-7 w-7 place-items-center rounded-full ring-1 transition active:scale-95 ${
                    isInterested
                      ? 'bg-rose-500 text-white ring-rose-300/60 shadow-lg'
                      : 'bg-slate-950/65 text-white/90 ring-white/20 hover:bg-slate-900'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isInterested ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <div className="absolute inset-x-3.5 bottom-2.5 flex items-center justify-between gap-2 text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-white/15 backdrop-blur-md">
              <Armchair className="h-3.5 w-3.5" />
              {isSoldOut ? (
                <span className="text-rose-300">0 seats remaining</span>
              ) : (
                <span className="text-emerald-300">{event.seatsAvailable} seats available</span>
              )}
            </span>

            {hasStarted ? (
              <span className="rounded-full bg-slate-900/85 px-2 py-0.5 text-[10px] font-semibold text-slate-200 ring-1 ring-white/15">
                Started
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 backdrop-blur-md ${
                  countdown.isSoon
                    ? 'bg-amber-500/85 text-slate-950 ring-amber-200/60'
                    : 'bg-slate-950/65 text-slate-100 ring-white/15'
                }`}
              >
                <Clock className="h-2.5 w-2.5" />
                {countdown.shortLabel}
              </span>
            )}
          </div>
        </div>

        {/* Event Identity, Brief Description & Venue Schedule */}
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-[17px] font-bold tracking-tight">{event.name}</h3>
          </div>
          <p className="cb-muted mt-1 line-clamp-2 text-xs leading-relaxed">{brief}</p>

          <div className="cb-muted mt-3 space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--cb-primary-ink)]" />
              <span>{formatEventDate(event.dateTime)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--cb-primary-ink)]" />
              <span className="truncate">{event.venue}</span>
            </div>
          </div>

          {isInterested && (
            <div
              className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }}
            >
              <BellRing className="h-3 w-3" />
              <span>Reminder · {getReminderLabel(reminderOffset)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Pricing & CTA Footer */}
      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="flex items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-3.5">
          <div>
            <p className="cb-faint text-[10px] font-semibold uppercase tracking-wider">
              Ticket Price
            </p>
            <p className="text-lg font-bold">${event.ticketPrice.toFixed(2)}</p>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleInterest && (
              <button
                type="button"
                disabled={interestBusy}
                onClick={() => onToggleInterest(event)}
                className="cb-btn h-9 px-3 text-xs"
                style={
                  isInterested
                    ? { background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }
                    : undefined
                }
              >
                <BellRing className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isInterested ? 'Saved' : 'Remind'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={bookDisabled}
              onClick={() => onBook(event)}
              className={`cb-btn h-9 px-4 text-xs ${
                bookDisabled ? 'cursor-not-allowed opacity-45' : 'cb-btn-ink'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" />
              {bookLabel}
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-dashed border-[var(--cb-line)] pt-3">
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="cb-btn cb-btn-sm h-7 px-2.5 text-xs"
              style={{ color: 'var(--cb-up)' }}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Seats
            </button>
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="cb-btn cb-btn-sm h-7 px-2.5 text-xs"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="cb-btn cb-btn-sm h-7 px-2.5 text-xs"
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
