import type { EventFilters } from '../api/types';

/** Why the filters can't be searched as they are, or null if they can. */
export function filterProblem(filters: EventFilters): string | null {
  const min = filters.minPrice.trim();
  const max = filters.maxPrice.trim();
  if ((min && Number(min) < 0) || (max && Number(max) < 0)) {
    return 'Prices can’t be negative';
  }
  if (min && max && Number(min) > Number(max)) {
    return 'Minimum price can’t be more than the maximum';
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    return 'The start date must be on or before the end date';
  }
  return null;
}

/** How many of the panel filters (venue, dates, prices) are in use. */
export function panelFilterCount(filters: EventFilters): number {
  return [filters.venue, filters.from, filters.to, filters.minPrice, filters.maxPrice].filter(
    (value) => value.trim() !== '',
  ).length;
}
