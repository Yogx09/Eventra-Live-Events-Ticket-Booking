import {
  BellRing,
  Calendar,
  Edit3,
  Lock,
  MapPin,
  Rocket,
  Sparkles,
  Trash2
} from 'lucide-react';
import { getCategoryEditorial, getEventPhoto } from '@/lib/eventMedia';
import { formatCountdown, getReminderLabel } from '@/lib/eventUtils';
import type { EventItem, InterestItem } from '../types';
import { formatEventDate } from './EventCard';

interface ComingSoonSectionProps {
  events: EventItem[];
  isAdmin: boolean;
  interestMap: Map<string, InterestItem>;
  busyIds: Record<string, boolean>;
  onToggleInterest: (event: EventItem) => void;
  onViewReminders?: () => void;
  onOpenSales?: (event: EventItem) => void;
  onEdit?: (event: EventItem) => void;
  onDelete?: (event: EventItem) => void;
}

export function ComingSoonSection({
  events,
  isAdmin,
  interestMap,
  busyIds,
  onToggleInterest,
  onViewReminders,
  onOpenSales,
  onEdit,
  onDelete
}: ComingSoonSectionProps) {
  if (events.length === 0) {
    return null;
  }

  return (
    <section aria-label="Coming soon and presale drops" className="space-y-4 pt-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] text-[var(--cb-warn)] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Future Lineup · Tickets Not Yet On Sale
          </p>
          <h2 className="mt-0.5 text-xl font-bold tracking-[-0.02em] sm:text-2xl">
            Coming Soon &amp; Presale Drops
          </h2>
          <p className="cb-muted mt-0.5 text-xs sm:text-sm">
            Tickets aren&apos;t released yet. Tap <strong>Notify Me</strong> to mark interest and
            track drop alerts in <strong>My Bookings &amp; Reminders</strong>.
          </p>
        </div>

        {onViewReminders && interestMap.size > 0 && (
          <button
            type="button"
            onClick={onViewReminders}
            className="cb-btn cb-btn-sm self-start sm:self-auto"
            style={{ background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }}
          >
            <BellRing className="h-3.5 w-3.5" />
            View Saved Alerts ({interestMap.size})
          </button>
        )}
      </div>

      {/* Distinct horizontal slate/dashed showcase cards so Future Drops never look identical to On-Sale catalog cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {events.map((event, idx) => {
          const saved = interestMap.get(event.id);
          const isInterested = Boolean(saved);
          const editorial = getCategoryEditorial(event.category);
          const photo = getEventPhoto(event, idx + 3);
          const dropCountdown = event.onSaleAt
            ? formatCountdown(event.onSaleAt)
            : formatCountdown(event.dateTime);

          return (
            <article
              key={event.id}
              className="cb-pane group relative flex flex-col overflow-hidden border border-dashed sm:flex-row"
              style={{ borderColor: 'var(--cb-line-2)' }}
            >
              {/* Left compact stage preview strip */}
              <div className="relative h-44 w-full shrink-0 overflow-hidden bg-slate-900 sm:h-auto sm:w-52">
                <img
                  src={photo}
                  alt={`${event.name} preview`}
                  loading="lazy"
                  className="h-full w-full object-cover opacity-85 transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/45"
                />

                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-1.5">
                  <span
                    className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize shadow-sm backdrop-blur-md"
                    style={{ background: editorial.badgeBg, color: editorial.badgeText }}
                  >
                    {event.category}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    <Lock className="h-2.5 w-2.5" />
                    Presale
                  </span>
                </div>

                <div className="absolute inset-x-3 bottom-3 space-y-1 text-white">
                  <span className="block font-mono text-[10.5px] font-semibold text-white/80">
                    {event.eventCode}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10.5px] font-semibold ring-1 ring-white/15 backdrop-blur-md">
                    {event.onSaleAt
                      ? dropCountdown.hasStarted
                        ? 'Drop Imminent'
                        : `Drops ${dropCountdown.shortLabel.toLowerCase()}`
                      : 'Drop Date TBA'}
                  </span>
                </div>
              </div>

              {/* Right details & Notify Me controls */}
              <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-base font-bold tracking-tight sm:text-lg">{event.name}</h3>
                    <span className="cb-well rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                      Est. ${event.ticketPrice.toFixed(0)}
                    </span>
                  </div>

                  <div className="cb-muted mt-2.5 space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--cb-primary-ink)]" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--cb-primary-ink)]" />
                      <span>Show: {formatEventDate(event.dateTime)}</span>
                    </div>
                    {event.onSaleAt && (
                      <div className="flex items-center gap-2 font-medium text-[var(--cb-warn)]">
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span>Tickets unlock: {formatEventDate(event.onSaleAt)}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-[var(--cb-line)] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="cb-faint inline-flex items-center gap-1.5 text-[11px] font-semibold">
                      <Lock className="h-3 w-3" />
                      Tickets not on sale yet
                    </span>

                    <button
                      type="button"
                      disabled={Boolean(busyIds[event.id])}
                      onClick={() => onToggleInterest(event)}
                      aria-pressed={isInterested}
                      className={`cb-btn h-9 px-4 text-xs ${
                        isInterested ? '' : 'cb-btn-ink'
                      }`}
                      style={
                        isInterested
                          ? { background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }
                          : undefined
                      }
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      {isInterested ? 'Drop Alert Active' : 'Notify Me'}
                    </button>
                  </div>

                  {saved && (
                    <p className="cb-muted text-[11px]">
                      Saved to <strong>My Bookings &amp; Reminders</strong> (
                      {getReminderLabel(saved.reminderOffset)} alert).
                    </p>
                  )}

                  {isAdmin && (
                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-dashed border-[var(--cb-line)] pt-2.5">
                      {onOpenSales && (
                        <button
                          type="button"
                          onClick={() => onOpenSales(event)}
                          className="cb-btn cb-btn-sm h-7 px-2.5 text-xs"
                          style={{ background: 'var(--cb-up-soft)', color: 'var(--cb-up)' }}
                        >
                          <Rocket className="h-3.5 w-3.5" />
                          Open Ticket Sales
                        </button>
                      )}
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(event)}
                          className="cb-btn cb-btn-sm h-7 px-2.5 text-xs"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(event)}
                          className="cb-btn cb-btn-sm h-7 px-2.5 text-xs"
                          style={{ color: 'var(--cb-down)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
