import { CalendarX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api/ApiContext';
import type { EventItem } from '../api/types';
import { BookingDialog } from '../components/BookingDialog';
import { EventCard } from '../components/EventCard';
import { useToast } from '../components/Toast';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { useNow } from '../hooks/useNow';
import { errorMessage } from '../lib/errors';

/** Dashboard of upcoming events with booking. */
export function EventsPage() {
  const api = useApi();
  const toast = useToast();
  const now = useNow();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [booking, setBooking] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await api.listEvents());
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmBooking = async (event: EventItem, tickets: number) => {
    await api.bookTickets(event.id, tickets);
    setBooking(null);
    toast.success(
      `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`,
      `${event.name} — see them under My bookings.`,
    );
    void load();
  };

  return (
    <div>
      <section className="mb-10 max-w-2xl">
        <p className="text-sm font-semibold tracking-widest text-fuchsia-300 uppercase">What’s on</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Find your next night out
        </h1>
        <p className="mt-3 text-lg text-slate-400">
          Concerts, comedy, theatre, sport and more — book seats in a couple of clicks.
        </p>
      </section>

      {loadError && <Alert>{loadError}</Alert>}
      {!events && !loadError && <Spinner label="Loading events" />}
      {events?.length === 0 && (
        <div className="glass rounded-3xl py-16 text-center">
          <CalendarX aria-hidden className="mx-auto size-10 text-slate-500" />
          <p className="mt-3 font-medium text-white">No upcoming events</p>
          <p className="mt-1 text-sm text-slate-400">Check back soon — or browse your <Link className="text-fuchsia-300" to="/bookings">bookings</Link>.</p>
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
