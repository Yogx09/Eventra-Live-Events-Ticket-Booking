import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Cpu,
  Drama,
  Heart,
  Music,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  X
} from 'lucide-react';
import type { EventItem, EventSearchFilters } from '../types';

interface EventFiltersProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onReset: () => void;
  totalResults: number;
  allEvents?: EventItem[];
  interestedOnly?: boolean;
  interestedCount?: number;
  onToggleInterestedOnly?: () => void;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'festival', 'workshop'];

const QUICK_CATEGORIES: { id: string; label: string; icon: typeof Music }[] = [
  { id: 'concert', label: 'Concerts', icon: Music },
  { id: 'conference', label: 'Conferences', icon: Cpu },
  { id: 'sports', label: 'Sports', icon: Trophy },
  { id: 'theatre', label: 'Theatre', icon: Drama }
];

export function EventFilters({
  filters,
  onChange,
  onReset,
  totalResults,
  allEvents = [],
  interestedOnly = false,
  interestedCount = 0,
  onToggleInterestedOnly
}: EventFiltersProps) {
  const [open, setOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  function updateField<K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K]
  ) {
    onChange({ ...filters, [key]: value });
  }

  const activeFilterCount = [
    filters.name.trim(),
    filters.venue.trim(),
    filters.category.trim(),
    filters.startDate,
    filters.endDate,
    filters.minPrice.trim(),
    filters.maxPrice.trim(),
    filters.includePast ? 'past' : ''
  ].filter(Boolean).length;

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => nameInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  function countForCategory(cat: string): number {
    if (allEvents.length === 0) return 0;
    const now = Date.now();
    return allEvents.filter(
      (e) =>
        e.category.toLowerCase() === cat &&
        (filters.includePast || new Date(e.dateTime).getTime() > now)
    ).length;
  }

  return (
    <section aria-label="Search and filter events" className="space-y-3">
      {/* Sleek single-row command bar: quick categories + single expandable Search button */}
      <div className="cb-pane flex flex-wrap items-center justify-between gap-2.5 p-2.5 sm:px-3.5">
        <div
          className="cb-noscroll flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
          role="group"
          aria-label="Quick category filter"
        >
          <button
            type="button"
            onClick={() => {
              updateField('category', '');
              if (interestedOnly && onToggleInterestedOnly) {
                onToggleInterestedOnly();
              }
            }}
            aria-pressed={!filters.category && !interestedOnly}
            className={`cb-btn h-8 shrink-0 gap-1.5 px-3 text-xs ${
              !filters.category && !interestedOnly ? 'cb-btn-ink' : ''
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            All Events
          </button>

          {QUICK_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = filters.category.toLowerCase() === cat.id;
            const count = countForCategory(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateField('category', active ? '' : cat.id)}
                aria-pressed={active}
                className={`cb-btn h-8 shrink-0 gap-1.5 px-3 text-xs ${
                  active ? 'cb-btn-ink' : ''
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{cat.label}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0 text-[10px] font-bold ${
                      active ? 'bg-white/20' : 'cb-well'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          {onToggleInterestedOnly && (
            <button
              type="button"
              onClick={onToggleInterestedOnly}
              aria-pressed={interestedOnly}
              className={`cb-btn h-8 shrink-0 gap-1.5 px-3 text-xs ${
                interestedOnly ? 'cb-btn-ink' : ''
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${interestedOnly ? 'fill-current' : ''}`} />
              <span>Interested</span>
              {interestedCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0 text-[10px] font-bold ${
                    interestedOnly ? 'bg-white/20' : 'cb-well'
                  }`}
                >
                  {interestedCount}
                </span>
              )}
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="cb-muted hidden text-xs font-semibold sm:inline">
            {totalResults} {totalResults === 1 ? 'event' : 'events'}
          </span>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="cb-btn h-8 px-2.5 text-xs"
              title="Clear all active filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls="event-search-drawer"
            className={`cb-btn h-9 gap-2 px-3.5 text-xs ${
              open || activeFilterCount > 0 ? 'cb-btn-ink' : ''
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search &amp; Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
            <SlidersHorizontal className="h-3.5 w-3.5 opacity-80" />
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable Search & Multi-Criteria Filter Drawer */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="event-search-drawer"
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="cb-pane p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Search className="h-4 w-4 text-[var(--cb-primary-ink)]" />
                  Filter All Events
                  <span className="cb-well rounded-full px-2.5 py-0.5 text-xs font-semibold">
                    {totalResults} matching
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <label className="cb-muted inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={filters.includePast}
                      onChange={(e) => updateField('includePast', e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--cb-primary)]"
                    />
                    Show past events
                  </label>
                  <button type="button" onClick={onReset} className="cb-btn cb-btn-sm">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close search panel"
                    className="cb-btn cb-btn-ghost h-8 w-8 rounded-full p-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div className="lg:col-span-2">
                  <label
                    htmlFor="filter-name"
                    className="cb-muted mb-1 block text-xs font-semibold"
                  >
                    Event Name
                  </label>
                  <div className="relative">
                    <Search className="cb-faint pointer-events-none absolute top-3 left-3 h-4 w-4" />
                    <input
                      ref={nameInputRef}
                      id="filter-name"
                      type="text"
                      value={filters.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Search concerts, summits, teams..."
                      className="cb-input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="filter-venue"
                    className="cb-muted mb-1 block text-xs font-semibold"
                  >
                    Venue or City
                  </label>
                  <input
                    id="filter-venue"
                    type="text"
                    value={filters.venue}
                    onChange={(e) => updateField('venue', e.target.value)}
                    placeholder="City or arena..."
                    className="cb-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="filter-category"
                    className="cb-muted mb-1 block text-xs font-semibold"
                  >
                    Category
                  </label>
                  <select
                    id="filter-category"
                    value={filters.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="cb-input capitalize"
                  >
                    <option value="">All Categories</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 lg:col-span-2">
                  <div>
                    <label
                      htmlFor="filter-min-price"
                      className="cb-muted mb-1 block text-xs font-semibold"
                    >
                      Min Price ($)
                    </label>
                    <input
                      id="filter-min-price"
                      type="number"
                      min="0"
                      step="1"
                      value={filters.minPrice}
                      onChange={(e) => updateField('minPrice', e.target.value)}
                      placeholder="0"
                      className="cb-input"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="filter-max-price"
                      className="cb-muted mb-1 block text-xs font-semibold"
                    >
                      Max Price ($)
                    </label>
                    <input
                      id="filter-max-price"
                      type="number"
                      min="0"
                      step="1"
                      value={filters.maxPrice}
                      onChange={(e) => updateField('maxPrice', e.target.value)}
                      placeholder="500"
                      className="cb-input"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="filter-start-date"
                    className="cb-muted mb-1 block text-xs font-semibold"
                  >
                    From Date
                  </label>
                  <input
                    id="filter-start-date"
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => updateField('startDate', e.target.value)}
                    className="cb-input"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-end-date"
                    className="cb-muted mb-1 block text-xs font-semibold"
                  >
                    To Date
                  </label>
                  <input
                    id="filter-end-date"
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => updateField('endDate', e.target.value)}
                    className="cb-input"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
