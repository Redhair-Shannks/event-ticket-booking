import { CalendarX, SearchX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi } from '../api/ApiContext';
import { hasActiveFilters } from '../api/endpoints';
import { EMPTY_FILTERS, type EventFilters as Filters, type EventItem } from '../api/types';
import { BookingDialog } from '../components/BookingDialog';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { useToast } from '../components/Toast';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useNow } from '../hooks/useNow';
import { errorMessage } from '../lib/errors';
import { filterProblem } from '../lib/filters';

/** Dashboard of upcoming events with search, filters and booking. */
export function EventsPage() {
  const api = useApi();
  const toast = useToast();
  const now = useNow();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const debouncedFilters = useDebouncedValue(filters);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [booking, setBooking] = useState<EventItem | null>(null);
  const latestRequest = useRef(0);

  const problem = filterProblem(filters);
  const filtering = hasActiveFilters(debouncedFilters);

  const load = useCallback(
    async (criteria: Filters) => {
      if (filterProblem(criteria)) return;
      // Ignore responses that arrive after a newer search was started.
      const requestId = ++latestRequest.current;
      try {
        const result = hasActiveFilters(criteria)
          ? await api.searchEvents(criteria)
          : await api.listEvents();
        if (requestId === latestRequest.current) {
          setEvents(result);
          setLoadError(null);
        }
      } catch (error) {
        if (requestId === latestRequest.current) setLoadError(errorMessage(error));
      }
    },
    [api],
  );

  useEffect(() => {
    void load(debouncedFilters);
  }, [load, debouncedFilters]);

  const confirmBooking = async (event: EventItem, tickets: number) => {
    await api.bookTickets(event.id, tickets);
    setBooking(null);
    toast.success(
      `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`,
      `${event.name} — see them under My bookings.`,
    );
    void load(debouncedFilters);
  };

  return (
    <div>
      <section className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold tracking-widest text-fuchsia-300 uppercase">What’s on</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Find your next night out
        </h1>
        <p className="mt-3 text-lg text-slate-400">
          Concerts, comedy, theatre, sport and more — book seats in a couple of clicks.
        </p>
      </section>

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_FILTERS)}
        problem={problem}
      />

      {loadError && <Alert>{loadError}</Alert>}
      {!events && !loadError && <Spinner label="Loading events" />}

      {events && (
        <p className="mb-4 text-sm text-slate-400" aria-live="polite">
          {events.length === 1 ? '1 event' : `${events.length} events`}
        </p>
      )}

      {events?.length === 0 && (
        <div className="glass rounded-3xl py-16 text-center">
          {filtering ? (
            <>
              <SearchX aria-hidden className="mx-auto size-10 text-slate-500" />
              <p className="mt-3 font-medium text-white">No events match your filters</p>
              <p className="mt-1 text-sm text-slate-400">Try a different search or clear the filters.</p>
            </>
          ) : (
            <>
              <CalendarX aria-hidden className="mx-auto size-10 text-slate-500" />
              <p className="mt-3 font-medium text-white">No upcoming events</p>
              <p className="mt-1 text-sm text-slate-400">New events are added all the time — check back soon.</p>
            </>
          )}
        </div>
      )}

      {events && events.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} now={now} onBook={setBooking} />
          ))}
        </div>
      )}

      {booking && (
        <BookingDialog
          event={booking}
          onClose={() => setBooking(null)}
          onConfirm={(tickets) => confirmBooking(booking, tickets)}
        />
      )}
    </div>
  );
}
