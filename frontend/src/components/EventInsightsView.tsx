import { motion } from 'motion/react';
import {
  Count,
  Gauge,
  PalettePicker,
  RiseTitle,
  Segmented,
  type CorbelPalette,
  type CorbelTheme
} from '@/components/ui/corbel-sales-dashboard';
import type { BookingItem, EventItem } from '../types';
import { formatEventDate } from './EventCard';

interface EventInsightsViewProps {
  events: EventItem[];
  bookings: BookingItem[];
  theme: CorbelTheme;
  palette: CorbelPalette;
  onThemeChange: (next: CorbelTheme) => void;
  onPaletteChange: (next: CorbelPalette) => void;
  onBookEvent: (event: EventItem) => void;
  onGoToBookings: () => void;
  onGoToEvents: () => void;
}

const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function EventInsightsView({
  events,
  bookings,
  theme,
  palette,
  onThemeChange,
  onPaletteChange,
  onBookEvent,
  onGoToBookings,
  onGoToEvents
}: EventInsightsViewProps) {
  const upcoming = events.filter((e) => new Date(e.dateTime).getTime() > Date.now());
  const availableSeats = upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0);
  const soldOutCount = upcoming.filter((e) => e.seatsAvailable === 0).length;
  const avgPrice = upcoming.length
    ? upcoming.reduce((sum, e) => sum + e.ticketPrice, 0) / upcoming.length
    : 0;

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const confirmedTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const confirmedSpend = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  // Availability score across upcoming events (0-100)
  const availableRatio = upcoming.length
    ? Math.round(((upcoming.length - soldOutCount) / upcoming.length) * 100)
    : 100;

  // Group events by category for Corbel bar & donut breakdown
  const categoryMap = new Map<string, { count: number; seats: number; avgPrice: number }>();
  for (const evt of upcoming) {
    const key = evt.category.toLowerCase();
    const prev = categoryMap.get(key) ?? { count: 0, seats: 0, avgPrice: 0 };
    const nextCount = prev.count + 1;
    categoryMap.set(key, {
      count: nextCount,
      seats: prev.seats + evt.seatsAvailable,
      avgPrice: (prev.avgPrice * prev.count + evt.ticketPrice) / nextCount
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <RiseTitle text="Event Insights" />
          <p className="cb-muted mt-1 text-sm">
            Live seat availability, category mix, and your booking activity across EventHub.
          </p>
        </div>
        <button type="button" onClick={onGoToEvents} className="cb-btn cb-btn-ink">
          Browse Upcoming Events
        </button>
      </div>

      {/* Corbel Pastel KPI Tiles */}
      <section aria-label="Live metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="cb-tile cb-sky p-5">
          <p className="cb-muted text-xs font-semibold">Upcoming Events</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">
            <Count value={upcoming.length} format={(n) => String(Math.round(n))} />
          </p>
          <p className="cb-faint mt-2 text-xs">
            {soldOutCount} sold out · {upcoming.length - soldOutCount} open
          </p>
        </div>

        <div className="cb-tile cb-mint p-5">
          <p className="cb-muted text-xs font-semibold">Available Seats</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">
            <Count value={availableSeats} format={(n) => Math.round(n).toLocaleString()} />
          </p>
          <p className="cb-faint mt-2 text-xs">Ready for instant reservation</p>
        </div>

        <button
          type="button"
          onClick={onGoToBookings}
          className="cb-tile cb-lemon p-5 text-left transition hover:-translate-y-0.5"
        >
          <p className="cb-muted text-xs font-semibold">Your Active Tickets</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">
            <Count value={confirmedTickets} format={(n) => String(Math.round(n))} />
          </p>
          <p className="cb-faint mt-2 text-xs underline decoration-dotted underline-offset-2">
            {confirmedBookings.length} booking(s) · ${confirmedSpend.toFixed(0)} spent
          </p>
        </button>

        <div className="cb-tile cb-coral p-5">
          <p className="cb-muted text-xs font-semibold">Average Ticket Price</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">
            <Count value={avgPrice} format={(n) => `$${Math.round(n)}`} />
          </p>
          <p className="cb-faint mt-2 text-xs">Across {categories.length} active categories</p>
        </div>
      </section>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-12 gap-4">
        <section className="cb-ocean col-span-12 flex flex-col justify-between p-6 lg:col-span-4">
          <h2 className="text-[15px] font-semibold">Event Availability Health</h2>
          <div className="my-4">
            <Gauge score={availableRatio} scoreD={upcoming.length} label="% open events" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {availableSeats > 0 ? 'Seats open across venues' : 'All upcoming events sold out'}
            </p>
            <p className="cb-muted mt-1 text-xs">
              {upcoming.length - soldOutCount} of {upcoming.length} upcoming events currently have
              bookable inventory.
            </p>
          </div>
        </section>

        <section className="cb-pane col-span-12 p-6 lg:col-span-8">
          <header className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold">Seat Inventory by Category</h2>
              <p className="cb-faint text-xs">Live seats remaining and average ticket price</p>
            </div>
          </header>

          {categories.length === 0 ? (
            <p className="cb-muted py-12 text-center text-sm">No upcoming events to analyze.</p>
          ) : (
            <div className="space-y-4">
              {categories.map((cat, idx) => {
                const widthPct = Math.max(8, Math.round((cat.seats / maxCatSeats) * 100));
                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="capitalize">
                        {cat.name} ({cat.count} {cat.count === 1 ? 'event' : 'events'})
                      </span>
                      <span className="cb-muted">
                        {cat.seats.toLocaleString()} seats · avg ${cat.avgPrice.toFixed(0)}
                      </span>
                    </div>
                    <div className="cb-well h-3 overflow-hidden rounded-full">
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

        <section className="cb-pane col-span-12 p-6 lg:col-span-5">
          <h2 className="text-[15px] font-semibold">Category Share</h2>
          <p className="cb-faint mb-4 text-xs">Distribution of available seats</p>

          <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[1fr_150px]">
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

            <div className="relative mx-auto aspect-square w-[144px]">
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
                <b className="text-xl font-bold">{availableSeats}</b>
                <small className="cb-faint text-[10px]">seats</small>
              </div>
            </div>
          </div>
        </section>

        <section className="cb-pane col-span-12 p-6 lg:col-span-7">
          <h2 className="text-[15px] font-semibold">Theme & Palette Studio</h2>
          <p className="cb-faint mb-4 text-xs">
            Applies across the entire EventHub website immediately.
          </p>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Appearance Mode</p>
                <p className="cb-faint text-xs">Switch between Light glass and Dark obsidian</p>
              </div>
              <Segmented<CorbelTheme>
                label="Appearance theme"
                items={[
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' }
                ]}
                value={theme}
                onChange={onThemeChange}
              />
            </div>

            <div className="border-t border-[var(--cb-line)] pt-4">
              <p id="cb-set-pal" className="mb-2 text-sm font-semibold">
                Colour Palette
              </p>
              <PalettePicker value={palette} onChange={onPaletteChange} />
            </div>
          </div>
        </section>

        <section className="cb-pane col-span-12 overflow-hidden">
          <div className="border-b border-[var(--cb-line)] px-5 py-4">
            <h2 className="text-[15px] font-semibold">Upcoming Events Schedule</h2>
          </div>
          <div className="cb-scroll overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="cb-muted bg-[var(--cb-surface-2)] text-left text-xs">
                  <th className="border-b border-[var(--cb-line)] px-5 py-2.5 font-semibold">Code</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2.5 font-semibold">Event</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2.5 font-semibold">Date</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2.5 text-right font-semibold">Price</th>
                  <th className="border-b border-[var(--cb-line)] px-3 py-2.5 text-right font-semibold">Seats</th>
                  <th className="border-b border-[var(--cb-line)] px-5 py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((evt) => (
                  <tr
                    key={evt.id}
                    className="border-b border-[var(--cb-line)] last:border-b-0 hover:bg-[var(--cb-surface-2)]"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold">{evt.eventCode}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold">{evt.name}</p>
                      <p className="cb-faint text-xs">{evt.venue}</p>
                    </td>
                    <td className="cb-muted whitespace-nowrap px-3 py-3 text-xs">
                      {formatEventDate(evt.dateTime)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">
                      ${evt.ticketPrice.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">{evt.seatsAvailable}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        disabled={evt.seatsAvailable <= 0}
                        onClick={() => onBookEvent(evt)}
                        className="cb-btn cb-btn-ink cb-btn-sm disabled:cursor-not-allowed disabled:opacity-45"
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
