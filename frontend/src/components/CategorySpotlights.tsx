import { ArrowUpRight, Cpu, Drama, Music, Sparkles, Trophy } from 'lucide-react';
import { getCategoryEditorial } from '@/lib/eventMedia';
import type { EventItem } from '../types';

interface CategorySpotlightsProps {
  events: EventItem[];
  activeCategory: string;
  onSelectCategory: (category: string) => void;
}

export function CategorySpotlights({
  events,
  activeCategory,
  onSelectCategory
}: CategorySpotlightsProps) {
  const upcoming = events.filter((e) => new Date(e.dateTime).getTime() > Date.now());

  function statsFor(catId: string) {
    const matching = upcoming.filter((e) => e.category.toLowerCase() === catId);
    const minPrice = matching.length
      ? Math.min(...matching.map((e) => e.ticketPrice))
      : null;
    const totalSeats = matching.reduce((sum, e) => sum + e.seatsAvailable, 0);
    return { count: matching.length, minPrice, totalSeats };
  }

  const concertEd = getCategoryEditorial('concert');
  const concertStats = statsFor('concert');

  const confEd = getCategoryEditorial('conference');
  const confStats = statsFor('conference');

  const sportsEd = getCategoryEditorial('sports');
  const sportsStats = statsFor('sports');

  const theatreEd = getCategoryEditorial('theatre');
  const theatreStats = statsFor('theatre');

  const isSelected = (id: string) => activeCategory.toLowerCase() === id;
  const ringCls = (id: string) =>
    isSelected(id)
      ? 'ring-2 ring-[var(--cb-primary)] ring-offset-2 ring-offset-[var(--cb-bg)]'
      : '';

  return (
    <section aria-label="Explore experiences by category" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--cb-muted)] uppercase">
          <Sparkles className="h-3.5 w-3.5 text-[var(--cb-primary-ink)]" />
          Curated Experience Collections
        </p>
        {activeCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory('')}
            className="cb-btn cb-btn-ghost h-6 px-2 text-xs font-semibold"
          >
            Reset ({activeCategory})
          </button>
        )}
      </div>

      {/* 4 distinct asymmetric editorial wrapper styles — no repeated uniform boxes */}
      <div className="grid grid-cols-12 gap-3">
        {/* Style 1: Full-Bleed Atmospheric Dark Poster Wrapper (Concerts) */}
        <button
          type="button"
          onClick={() => onSelectCategory(isSelected('concert') ? '' : 'concert')}
          aria-pressed={isSelected('concert')}
          className={`group relative col-span-12 flex min-h-[136px] flex-col justify-between overflow-hidden rounded-[22px] p-4 text-left text-white shadow-[var(--cb-shadow)] transition-transform duration-300 hover:-translate-y-0.5 md:col-span-6 lg:col-span-5 ${ringCls('concert')}`}
        >
          <img
            src={concertEd.spotlightPhoto}
            alt={concertEd.headline}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-slate-950/35"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-md">
              <Music className="h-3 w-3" />
              {concertStats.count} Live · {concertStats.totalSeats} seats
            </span>
            {concertStats.minPrice !== null && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md">
                From ${concertStats.minPrice.toFixed(0)}
              </span>
            )}
          </div>
          <div className="relative z-10 flex items-end justify-between gap-3">
            <div>
              <h3 className="text-base font-bold tracking-tight">{concertEd.headline}</h3>
              <p className="mt-0.5 line-clamp-1 text-xs text-slate-200/90">
                {concertEd.brief}
              </p>
            </div>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/20 backdrop-blur-md transition group-hover:bg-white group-hover:text-slate-950">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </button>

        {/* Style 2: Mint Pastel Editorial Typographic Tile + Circular Medallion (Conferences) */}
        <button
          type="button"
          onClick={() => onSelectCategory(isSelected('conference') ? '' : 'conference')}
          aria-pressed={isSelected('conference')}
          className={`cb-tile cb-mint group col-span-12 flex min-h-[136px] flex-col justify-between border border-[var(--cb-line)] p-4 text-left shadow-[var(--cb-shadow-lift)] transition-transform duration-300 hover:-translate-y-0.5 md:col-span-6 lg:col-span-3 ${ringCls('conference')}`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2.5 py-0.5 text-[11px] font-bold">
              <Cpu className="h-3 w-3" />
              {confStats.count} Summit
            </span>
            <img
              src={confEd.spotlightPhoto}
              alt={confEd.headline}
              loading="lazy"
              className="h-10 w-10 rounded-full object-cover ring-2 ring-white/60 transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-bold tracking-tight">{confEd.headline}</h3>
              {confStats.minPrice !== null && (
                <span className="text-xs font-bold opacity-80">
                  ${confStats.minPrice.toFixed(0)}+
                </span>
              )}
            </div>
            <p className="cb-muted mt-0.5 line-clamp-2 text-[11.5px] leading-snug">
              {confEd.brief}
            </p>
          </div>
        </button>

        {/* Style 3: Frosted Glass Framed Thumbnail Strip Wrapper (Sports) */}
        <button
          type="button"
          onClick={() => onSelectCategory(isSelected('sports') ? '' : 'sports')}
          aria-pressed={isSelected('sports')}
          className={`cb-pane group col-span-6 flex min-h-[136px] flex-col justify-between p-2.5 text-left transition-transform duration-300 hover:-translate-y-0.5 lg:col-span-2 ${ringCls('sports')}`}
        >
          <div className="relative h-14 w-full overflow-hidden rounded-[14px] bg-slate-900">
            <img
              src={sportsEd.spotlightPhoto}
              alt={sportsEd.headline}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent"
            />
            <span className="absolute bottom-1.5 left-2 inline-flex items-center gap-1 text-[10px] font-bold text-white">
              <Trophy className="h-3 w-3 text-emerald-300" />
              {sportsStats.count} Live
            </span>
          </div>
          <div className="px-1 pb-0.5">
            <h3 className="truncate text-[13px] font-bold tracking-tight">Sports Arenas</h3>
            <p className="cb-muted line-clamp-1 text-[11px]">
              {sportsStats.totalSeats} seats ·{' '}
              {sportsStats.minPrice !== null ? `$${sportsStats.minPrice.toFixed(0)}+` : 'Open'}
            </p>
          </div>
        </button>

        {/* Style 4: Deep Ocean Ticket-Stub Wrapper with Dashed Divider (Theatre) */}
        <button
          type="button"
          onClick={() => onSelectCategory(isSelected('theatre') ? '' : 'theatre')}
          aria-pressed={isSelected('theatre')}
          className={`cb-ocean group col-span-6 flex min-h-[136px] flex-col justify-between p-3.5 text-left shadow-[var(--cb-shadow-lift)] transition-transform duration-300 hover:-translate-y-0.5 lg:col-span-2 ${ringCls('theatre')}`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
              <Drama className="h-3 w-3" />
              Theatre
            </span>
            <img
              src={theatreEd.spotlightPhoto}
              alt={theatreEd.headline}
              loading="lazy"
              className="h-7 w-7 rounded-full object-cover ring-1 ring-white/40 transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          <div className="border-t border-dashed border-white/25 pt-2">
            <h3 className="truncate text-[13.5px] font-bold tracking-tight">Stage &amp; Arts</h3>
            <p className="cb-muted mt-0.5 line-clamp-2 text-[11px] leading-snug">
              {theatreStats.count} show ·{' '}
              {theatreStats.minPrice !== null ? `From $${theatreStats.minPrice.toFixed(0)}` : 'Live'}
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
