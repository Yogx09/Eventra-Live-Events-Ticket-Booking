import { motion } from 'motion/react';
import {
  AlertTriangle,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Trash2
} from 'lucide-react';
import {
  Count,
  Gauge,
  RiseTitle
} from '@/components/ui/corbel-sales-dashboard';
import type { BookingItem, EventItem } from '../types';
import { formatEventDate } from './EventCard';

interface EventInsightsViewProps {
  events: EventItem[];
  bookings: BookingItem[];
  isAdmin: boolean;
  onBookEvent: (event: EventItem) => void;
  onGoToBookings: () => void;
  onGoToEvents: () => void;
  onCreateEvent?: () => void;
  onEditEvent?: (event: EventItem) => void;
  onDeleteEvent?: (event: EventItem) => void;
  onAddSeats?: (event: EventItem) => void;
}

const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function EventInsightsView({
  events,
  bookings,
  isAdmin,
  onBookEvent,
  onGoToBookings,
  onGoToEvents,
  onCreateEvent,
  onEditEvent,
  onDeleteEvent,
  onAddSeats
}: EventInsightsViewProps) {
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.dateTime).getTime() > now);
  const pastCount = events.length - upcoming.length;
  const availableSeats = upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0);
  const soldOutCount = upcoming.filter((e) => e.seatsAvailable === 0).length;
  const lowStockEvents = upcoming
    .filter((e) => e.seatsAvailable <= 25)
    .sort((a, b) => a.seatsAvailable - b.seatsAvailable);

  const avgPrice = upcoming.length
    ? upcoming.reduce((sum, e) => sum + e.ticketPrice, 0) / upcoming.length
    : 0;
  const inventoryValue = upcoming.reduce(
    (sum, e) => sum + e.seatsAvailable * e.ticketPrice,
    0
  );

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const confirmedTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const confirmedSpend = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  const availableRatio = upcoming.length
    ? Math.round(((upcoming.length - soldOutCount) / upcoming.length) * 100)
    : 100;

  const categoryMap = new Map<
    string,
    { count: number; seats: number; avgPrice: number; value: number }
  >();
  for (const evt of upcoming) {
    const key = evt.category.toLowerCase();
    const prev = categoryMap.get(key) ?? { count: 0, seats: 0, avgPrice: 0, value: 0 };
    const nextCount = prev.count + 1;
    categoryMap.set(key, {
      count: nextCount,
      seats: prev.seats + evt.seatsAvailable,
      avgPrice: (prev.avgPrice * prev.count + evt.ticketPrice) / nextCount,
      value: prev.value + evt.seatsAvailable * evt.ticketPrice
    });
  }
  const categories = [...categoryMap.entries()].map(([name, info]) => ({ name, ...info }));
  const totalCatSeats = Math.max(
    1,
    categories.reduce((sum, c) => sum + c.seats, 0)
  );
  const maxCatSeats = Math.max(1, ...categories.map((c) => c.seats));

  let acc = 0;
  const donutSegs = categories.map((c, idx) => {
    const len = (c.seats / totalCatSeats) * 100;
    const seg = { ...c, start: acc, len, colorVar: `var(--cb-c${(idx % 5) + 1})` };
    acc += len;
    return seg;
  });

  if (isAdmin) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--cb-up)] uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Command Center
            </p>
            <div className="mt-1">
              <RiseTitle text="Admin Operations" />
            </div>
            <p className="cb-muted mt-0.5 text-sm">
              Monitor venue capacity, restock sold-out events, and manage catalog pricing.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onCreateEvent && (
              <button
                type="button"
                onClick={onCreateEvent}
                className="cb-btn cb-btn-ink cb-btn-sm"
              >
                <Plus className="h-4 w-4" />
                New Event
              </button>
            )}
            <button type="button" onClick={onGoToEvents} className="cb-btn cb-btn-sm">
              Back to Catalog
            </button>
          </div>
        </div>

        {/* Admin KPI Row */}
        <section aria-label="Admin inventory metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="cb-tile cb-sky p-4">
            <p className="cb-muted text-xs font-semibold">Managed Events</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight">
              <Count value={events.length} format={(n) => String(Math.round(n))} />
            </p>
            <p className="cb-faint mt-1 text-[11px]">
              {upcoming.length} upcoming · {pastCount} past
            </p>
          </div>

          <div className="cb-tile cb-mint p-4">
            <p className="cb-muted text-xs font-semibold">Open Seat Pool</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight">
              <Count value={availableSeats} format={(n) => Math.round(n).toLocaleString()} />
            </p>
            <p className="cb-faint mt-1 text-[11px]">Bookable seats across venues</p>
          </div>

          <div className="cb-tile cb-coral p-4">
            <p className="cb-muted text-xs font-semibold">Low / Sold-Out Alerts</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight">
              <Count value={lowStockEvents.length} format={(n) => String(Math.round(n))} />
            </p>
            <p className="cb-faint mt-1 text-[11px]">
              {soldOutCount} sold out · {Math.max(0, lowStockEvents.length - soldOutCount)} low stock
            </p>
          </div>

          <div className="cb-tile cb-lemon p-4">
            <p className="cb-muted text-xs font-semibold">Open Inventory Value</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight">
              <Count
                value={inventoryValue}
                format={(n) => `$${Math.round(n).toLocaleString('en-US')}`}
              />
            </p>
            <p className="cb-faint mt-1 text-[11px]">
              Avg ${avgPrice.toFixed(0)}/ticket across {categories.length} categories
            </p>
          </div>
        </section>

        {/* Admin Analytics & Quick Replenish Grid */}
        <div className="grid grid-cols-12 gap-3.5">
          <section className="cb-ocean col-span-12 flex flex-col justify-between p-5 lg:col-span-4">
            <div>
              <h2 className="text-[15px] font-semibold">Venue Availability Rate</h2>
              <p className="cb-muted mt-0.5 text-xs">
                Percentage of upcoming listings with seats open
              </p>
            </div>
            <div className="my-2">
              <Gauge score={availableRatio} scoreD={upcoming.length} label="% open events" />
            </div>
            <p className="cb-muted text-xs">
              {soldOutCount > 0
                ? `${soldOutCount} upcoming event(s) currently have 0 seats left.`
                : 'All upcoming events have available inventory.'}
            </p>
          </section>

          <section className="cb-pane col-span-12 flex flex-col justify-between p-5 lg:col-span-4">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                <AlertTriangle className="h-4 w-4 text-[var(--cb-warn)]" />
                Restock Attention Queue
              </h2>
              <p className="cb-faint mt-0.5 text-xs">
                Events sold out or under 25 seats remaining
              </p>
            </div>

            {lowStockEvents.length === 0 ? (
              <div className="cb-well my-4 rounded-2xl p-4 text-center text-xs font-medium">
                All upcoming venues are well-stocked above 25 seats.
              </div>
            ) : (
              <div className="my-3 space-y-2">
                {lowStockEvents.slice(0, 4).map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--cb-surface-2)] px-3 py-2 ring-1 ring-[var(--cb-line)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{evt.name}</p>
                      <p className="cb-faint text-[11px]">
                        {evt.eventCode} ·{' '}
                        <span
                          className="font-semibold"
                          style={{
                            color: evt.seatsAvailable === 0 ? 'var(--cb-down)' : 'var(--cb-warn)'
                          }}
                        >
                          {evt.seatsAvailable === 0
                            ? 'Sold Out'
                            : `${evt.seatsAvailable} seats left`}
                        </span>
                      </p>
                    </div>
                    {onAddSeats && (
                      <button
                        type="button"
                        onClick={() => onAddSeats(evt)}
                        className="cb-btn cb-btn-ink h-7 shrink-0 px-2.5 text-[11px]"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Add Seats
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <p className="cb-faint text-[11px]">
              Replenishing seats updates live catalog inventory immediately.
            </p>
          </section>

          <section className="cb-pane col-span-12 p-5 lg:col-span-4">
            <h2 className="text-[15px] font-semibold">Category Seat Allocation</h2>
            <p className="cb-faint mb-3 text-xs">Open seats &amp; gross value per category</p>

            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_118px]">
              <ul className="space-y-2">
                {donutSegs.map((seg) => (
                  <li key={seg.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 capitalize">
                      <i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: seg.colorVar }} />
                      {seg.name}
                    </span>
                    <span className="font-semibold">
                      {seg.seats} · ${Math.round(seg.value).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="relative mx-auto aspect-square w-[114px]">
                <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible">
                  <circle cx="80" cy="80" r="60" fill="none" stroke="var(--cb-well)" strokeWidth={18} />
                  {donutSegs.map((s) => (
                    <motion.circle
                      key={s.name}
                      cx="80"
                      cy="80"
                      r="60"
                      fill="none"
                      strokeWidth={18}
                      stroke={s.colorVar}
                      initial={{ pathLength: 0, rotate: -90 }}
                      animate={{
                        pathLength: Math.max(0, s.len - 1.5) / 100,
                        rotate: -90 + (s.start + 0.75) * 3.6
                      }}
                      transition={{ duration: 0.9, ease: EXPO }}
                      style={{ originX: '50%', originY: '50%' }}
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                  <b className="text-lg font-bold">{availableSeats}</b>
                  <small className="cb-faint text-[10px]">seats</small>
                </div>
              </div>
            </div>
          </section>

          {/* Admin Event Inventory Ledger */}
          <section className="cb-pane col-span-12 overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-3">
              <div>
                <h2 className="text-[15px] font-semibold">Event Inventory &amp; Pricing Ledger</h2>
                <p className="cb-faint text-xs">
                  Manage seats, update event details, or remove listings
                </p>
              </div>
              <span className="cb-faint text-xs font-semibold">{events.length} total</span>
            </div>
            <div className="cb-scroll overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="cb-muted bg-[var(--cb-surface-2)] text-left text-xs">
                    <th className="border-b border-[var(--cb-line)] px-4 py-2 font-semibold">Code</th>
                    <th className="border-b border-[var(--cb-line)] px-3 py-2 font-semibold">Event</th>
                    <th className="border-b border-[var(--cb-line)] px-3 py-2 font-semibold">Status</th>
                    <th className="border-b border-[var(--cb-line)] px-3 py-2 text-right font-semibold">Price</th>
                    <th className="border-b border-[var(--cb-line)] px-3 py-2 text-right font-semibold">Seats</th>
                    <th className="border-b border-[var(--cb-line)] px-4 py-2 text-right font-semibold">Admin Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((evt) => {
                    const isPast = new Date(evt.dateTime).getTime() <= now;
                    const statusLabel = isPast
                      ? 'Past'
                      : evt.seatsAvailable === 0
                        ? 'Sold Out'
                        : evt.seatsAvailable <= 25
                          ? 'Low Stock'
                          : 'Active';
                    const statusStyle = isPast
                      ? { background: 'var(--cb-well)', color: 'var(--cb-muted)' }
                      : evt.seatsAvailable === 0
                        ? { background: 'var(--cb-down-soft)', color: 'var(--cb-down)' }
                        : evt.seatsAvailable <= 25
                          ? { background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }
                          : { background: 'var(--cb-up-soft)', color: 'var(--cb-up)' };
                    return (
                      <tr
                        key={evt.id}
                        className="border-b border-[var(--cb-line)] last:border-b-0 hover:bg-[var(--cb-surface-2)]"
                      >
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold">
                          {evt.eventCode}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold">{evt.name}</p>
                          <p className="cb-faint text-xs">
                            {evt.venue} · {formatEventDate(evt.dateTime)}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={statusStyle}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold">
                          ${evt.ticketPrice.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold">
                          {evt.seatsAvailable}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {onAddSeats && !isPast && (
                              <button
                                type="button"
                                onClick={() => onAddSeats(evt)}
                                className="cb-btn h-7 px-2.5 text-xs"
                                title="Add seats"
                              >
                                <PlusCircle className="h-3.5 w-3.5" />
                                Seats
                              </button>
                            )}
                            {onEditEvent && (
                              <button
                                type="button"
                                onClick={() => onEditEvent(evt)}
                                className="cb-btn h-7 px-2.5 text-xs"
                                title="Edit event"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                            )}
                            {onDeleteEvent && (
                              <button
                                type="button"
                                onClick={() => onDeleteEvent(evt)}
                                aria-label={`Delete ${evt.name}`}
                                className="cb-btn h-7 px-2 text-xs text-[var(--cb-down)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--cb-primary-ink)] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Member Insights
          </p>
          <div className="mt-1">
            <RiseTitle text="Event Insights" />
          </div>
          <p className="cb-muted mt-0.5 text-sm">
            Live seat availability, category mix, and your booking activity across EventHub.
          </p>
        </div>
        <button type="button" onClick={onGoToEvents} className="cb-btn cb-btn-ink cb-btn-sm">
          Browse Upcoming Events
        </button>
      </div>

      {/* Member KPI Tiles */}
      <section aria-label="Live metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="cb-tile cb-sky p-4">
          <p className="cb-muted text-xs font-semibold">Upcoming Events</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            <Count value={upcoming.length} format={(n) => String(Math.round(n))} />
          </p>
          <p className="cb-faint mt-1 text-[11px]">
            {soldOutCount} sold out · {upcoming.length - soldOutCount} open
          </p>
        </div>

        <div className="cb-tile cb-mint p-4">
          <p className="cb-muted text-xs font-semibold">Available Seats</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            <Count value={availableSeats} format={(n) => Math.round(n).toLocaleString()} />
          </p>
          <p className="cb-faint mt-1 text-[11px]">Ready for instant reservation</p>
        </div>

        <button
          type="button"
          onClick={onGoToBookings}
          className="cb-tile cb-lemon p-4 text-left transition hover:-translate-y-0.5"
        >
          <p className="cb-muted text-xs font-semibold">Your Active Tickets</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            <Count value={confirmedTickets} format={(n) => String(Math.round(n))} />
          </p>
          <p className="cb-faint mt-1 text-[11px] underline decoration-dotted underline-offset-2">
            {confirmedBookings.length} booking(s) · ${confirmedSpend.toFixed(0)} spent
          </p>
        </button>

        <div className="cb-tile cb-coral p-4">
          <p className="cb-muted text-xs font-semibold">Average Ticket Price</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            <Count value={avgPrice} format={(n) => `$${Math.round(n)}`} />
          </p>
          <p className="cb-faint mt-1 text-[11px]">Across {categories.length} active categories</p>
        </div>
      </section>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-12 gap-3.5">
        <section className="cb-ocean col-span-12 flex flex-col justify-between p-5 lg:col-span-4">
          <h2 className="text-[15px] font-semibold">Event Availability Health</h2>
          <div className="my-2">
            <Gauge score={availableRatio} scoreD={upcoming.length} label="% open events" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {availableSeats > 0 ? 'Seats open across venues' : 'All upcoming events sold out'}
            </p>
            <p className="cb-muted mt-0.5 text-xs">
              {upcoming.length - soldOutCount} of {upcoming.length} upcoming events currently have
              bookable inventory.
            </p>
          </div>
        </section>

        <section className="cb-pane col-span-12 p-5 lg:col-span-8">
          <header className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold">Seat Inventory by Category</h2>
              <p className="cb-faint text-xs">Live seats remaining and average ticket price</p>
            </div>
          </header>

          {categories.length === 0 ? (
            <p className="cb-muted py-10 text-center text-sm">No upcoming events to analyze.</p>
          ) : (
            <div className="space-y-3">
              {categories.map((cat, idx) => {
                const widthPct = Math.max(8, Math.round((cat.seats / maxCatSeats) * 100));
                return (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="capitalize">
                        {cat.name} ({cat.count} {cat.count === 1 ? 'event' : 'events'})
                      </span>
                      <span className="cb-muted">
                        {cat.seats.toLocaleString()} seats · avg ${cat.avgPrice.toFixed(0)}
                      </span>
                    </div>
                    <div className="cb-well h-2.5 overflow-hidden rounded-full">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: `var(--cb-c${(idx % 5) + 1})` }}
                        initial={{ width: 0 }}
                        animate={{ width: `${widthPct}%` }}
                        transition={{ duration: 0.9, ease: EXPO, delay: idx * 0.08 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="cb-pane col-span-12 p-5 lg:col-span-5">
          <h2 className="text-[15px] font-semibold">Category Share</h2>
          <p className="cb-faint mb-3 text-xs">Distribution of available seats</p>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_126px]">
            <ul className="space-y-2">
              {donutSegs.map((seg) => (
                <li key={seg.name} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 capitalize">
                    <i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: seg.colorVar }} />
                    {seg.name}
                  </span>
                  <span className="font-semibold">
                    {Math.round(seg.len)}% ({seg.seats})
                  </span>
                </li>
              ))}
            </ul>

            <div className="relative mx-auto aspect-square w-[124px]">
              <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible">
                <circle cx="80" cy="80" r="60" fill="none" stroke="var(--cb-well)" strokeWidth={18} />
                {donutSegs.map((s) => (
                  <motion.circle
                    key={s.name}
                    cx="80"
                    cy="80"
                    r="60"
                    fill="none"
                    strokeWidth={18}
                    stroke={s.colorVar}
                    initial={{ pathLength: 0, rotate: -90 }}
                    animate={{
                      pathLength: Math.max(0, s.len - 1.5) / 100,
                      rotate: -90 + (s.start + 0.75) * 3.6
                    }}
                    transition={{ duration: 0.9, ease: EXPO }}
                    style={{ originX: '50%', originY: '50%' }}
                  />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <b className="text-lg font-bold">{availableSeats}</b>
                <small className="cb-faint text-[10px]">seats</small>
              </div>
            </div>
          </div>
        </section>

        <section className="cb-pane col-span-12 overflow-hidden lg:col-span-7">
          <div className="border-b border-[var(--cb-line)] px-5 py-3">
            <h2 className="text-[15px] font-semibold">Upcoming Events Schedule</h2>
          </div>
          <div className="cb-scroll overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="cb-muted bg-[var(--cb-surface-2)] text-left text-xs">
                  <th className="border-b border-[var(--cb-line)] px-4 py-2 font-semibold">Event</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2 font-semibold">Date</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2 text-right font-semibold">Price</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2 text-right font-semibold">Seats</th>
                  <th className="border-b border-[var(--cb-line)] px-4 py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((evt) => (
                  <tr
                    key={evt.id}
                    className="border-b border-[var(--cb-line)] last:border-b-0 hover:bg-[var(--cb-surface-2)]"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-semibold">{evt.name}</p>
                      <p className="cb-faint text-xs">
                        {evt.eventCode} · {evt.venue}
                      </p>
                    </td>
                    <td className="cb-muted whitespace-nowrap px-3 py-2.5 text-xs">
                      {formatEventDate(evt.dateTime)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">
                      ${evt.ticketPrice.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">{evt.seatsAvailable}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={evt.seatsAvailable <= 0}
                        onClick={() => onBookEvent(evt)}
                        className="cb-btn cb-btn-ink h-7 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {evt.seatsAvailable <= 0 ? 'Sold Out' : 'Book'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
