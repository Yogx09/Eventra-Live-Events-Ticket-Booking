import { Filter, RotateCcw, Search } from 'lucide-react';
import type { EventSearchFilters } from '../types';

interface EventFiltersProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onReset: () => void;
  totalResults: number;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'festival', 'workshop'];

export function EventFilters({
  filters,
  onChange,
  onReset,
  totalResults
}: EventFiltersProps) {
  function updateField<K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K]
  ) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <section
      aria-label="Search and filter events"
      className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 shadow-lg"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Filter className="h-4 w-4 text-indigo-400" />
          Search & Filter Events
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
            {totalResults} {totalResults === 1 ? 'event' : 'events'}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={filters.includePast}
              onChange={(e) => updateField('includePast', e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-indigo-500 focus:ring-indigo-500"
            />
            Show past events
          </label>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="filter-name" className="mb-1 block text-xs font-medium text-slate-400">
            Event Name
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Search by title..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="mb-1 block text-xs font-medium text-slate-400">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="City or arena..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-slate-400">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white capitalize focus:border-indigo-500 focus:outline-none"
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
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-slate-400">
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
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-slate-400">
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
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-start-date" className="mb-1 block text-xs font-medium text-slate-400">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => updateField('startDate', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="filter-end-date" className="mb-1 block text-xs font-medium text-slate-400">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => updateField('endDate', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}
