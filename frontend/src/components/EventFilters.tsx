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
    <section aria-label="Search and filter events" className="cb-pane p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Filter className="h-4 w-4 text-[var(--cb-primary)]" />
          Search & Filter Events
          <span className="cb-well rounded-full px-2.5 py-0.5 text-xs font-semibold">
            {totalResults} {totalResults === 1 ? 'event' : 'events'}
          </span>
        </div>

        <div className="flex items-center gap-4">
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
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="filter-name" className="cb-muted mb-1 block text-xs font-semibold">
            Event Name
          </label>
          <div className="relative">
            <Search className="cb-faint pointer-events-none absolute top-3 left-3 h-4 w-4" />
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Search by title..."
              className="cb-input pl-9"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="cb-muted mb-1 block text-xs font-semibold">
            Venue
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
          <label htmlFor="filter-category" className="cb-muted mb-1 block text-xs font-semibold">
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
            <label htmlFor="filter-min-price" className="cb-muted mb-1 block text-xs font-semibold">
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
            <label htmlFor="filter-max-price" className="cb-muted mb-1 block text-xs font-semibold">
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
          <label htmlFor="filter-start-date" className="cb-muted mb-1 block text-xs font-semibold">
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
          <label htmlFor="filter-end-date" className="cb-muted mb-1 block text-xs font-semibold">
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
    </section>
  );
}
