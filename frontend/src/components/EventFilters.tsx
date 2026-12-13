import { MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, type Category, type EventFilters as Filters } from '../api/types';
import { hasActiveFilters } from '../api/endpoints';
import { cn } from '../lib/cn';
import { CATEGORY_STYLES } from '../lib/categories';
import { panelFilterCount } from '../lib/filters';
import { TextField } from './ui/TextField';

interface EventFiltersProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onClear: () => void;
  /** Shown under the panel when the filters contradict each other. */
  problem: string | null;
}

/** Search box, category chips and an expandable panel for the other filters. */
export function EventFilters({ filters, onChange, onClear, problem }: EventFiltersProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const panelCount = panelFilterCount(filters);
  const set = (key: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...filters, [key]: e.target.value });
  const chooseCategory = (category: Category | '') => onChange({ ...filters, category });

  return (
    <section aria-label="Search and filter events" className="mb-8 space-y-4">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <label htmlFor="event-search" className="sr-only">
            Search by event name
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-slate-500" />
          <input
            id="event-search"
            type="search"
            value={filters.name}
            onChange={set('name')}
            placeholder="Search events…"
            className="glass h-12 w-full rounded-2xl pr-4 pl-12 text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setPanelOpen((open) => !open)}
          aria-expanded={panelOpen}
          aria-controls="filter-panel"
          className={cn(
            'glass flex h-12 items-center gap-2 rounded-2xl px-4 text-sm font-medium transition hover:bg-white/10',
            panelOpen && 'border-fuchsia-400/50',
          )}
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          Filters
          {panelCount > 0 && (
            <span className="brand-gradient grid size-5 place-items-center rounded-full text-xs text-white">
              {panelCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        <CategoryChip label="All" active={filters.category === ''} onClick={() => chooseCategory('')} />
        {CATEGORIES.map((category) => (
          <CategoryChip
            key={category}
            label={CATEGORY_STYLES[category].label}
            icon={CATEGORY_STYLES[category].icon}
            active={filters.category === category}
            onClick={() => chooseCategory(category)}
          />
        ))}
      </div>

      {panelOpen && (
        <div id="filter-panel" className="glass grid gap-4 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-5">
          <TextField
            label="Venue"
            value={filters.venue}
            onChange={set('venue')}
            placeholder="City or venue"
            icon={<MapPin aria-hidden className="size-4" />}
          />
          <TextField label="From date" type="date" value={filters.from} onChange={set('from')} />
          <TextField label="To date" type="date" value={filters.to} onChange={set('to')} />
          <TextField label="Min price (₹)" type="number" min={0} inputMode="decimal" value={filters.minPrice} onChange={set('minPrice')} placeholder="0" />
          <TextField label="Max price (₹)" type="number" min={0} inputMode="decimal" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
        </div>
      )}

      {problem && <p className="text-sm text-amber-300">{problem}</p>}

      {hasActiveFilters(filters) && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-sm text-slate-400 transition hover:text-white"
        >
          <X aria-hidden className="size-4" /> Clear filters
        </button>
      )}
    </section>
  );
}

function CategoryChip({
  label,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition',
        active
          ? 'brand-gradient text-white shadow-lg shadow-fuchsia-900/30'
          : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10 hover:text-white',
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {label}
    </button>
  );
}
