import { Ticket } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api/ApiContext';
import type { Booking } from '../api/types';
import { BookingCard } from '../components/BookingCard';
import { useToast } from '../components/Toast';
import { Alert } from '../components/ui/Alert';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Spinner } from '../components/ui/Spinner';
import { useNow } from '../hooks/useNow';
import { hasStarted } from '../lib/eventRules';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';

export function MyBookingsPage() {
  const api = useApi();
  const toast = useToast();
  const now = useNow();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async (booking: Booking) => {
    await api.cancelBooking(booking.id);
    setToCancel(null);
    toast.success('Booking cancelled', `${booking.tickets} ticket(s) for ${booking.event.name} released.`);
    void load();
  };

  const isUpcoming = (b: Booking) => b.status === 'confirmed' && !hasStarted(b.event, now);
  const upcoming = bookings?.filter(isUpcoming) ?? [];
  const history = bookings?.filter((b) => !isUpcoming(b)) ?? [];
  const confirmed = bookings?.filter((b) => b.status === 'confirmed') ?? [];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold tracking-widest text-fuchsia-300 uppercase">Your tickets</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white">My bookings</h1>
      </header>

      {loadError && <Alert>{loadError}</Alert>}
      {!bookings && !loadError && <Spinner label="Loading your bookings" />}

      {bookings?.length === 0 && (
        <div className="glass rounded-3xl py-16 text-center">
          <Ticket aria-hidden className="mx-auto size-10 text-slate-500" />
          <p className="mt-3 font-medium text-white">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-400">When you book tickets they’ll show up here.</p>
          <Link to="/" className="brand-gradient mt-6 inline-flex rounded-xl px-4 py-2.5 text-sm font-semibold text-white">
            Browse events
          </Link>
        </div>
      )}

      {bookings && bookings.length > 0 && (
        <>
          <section aria-label="Booking summary" className="grid gap-4 sm:grid-cols-3">
            <Stat label="Upcoming bookings" testId="stat-active" value={String(upcoming.length)} />
            <Stat
              label="Tickets held"
              testId="stat-tickets"
              value={String(upcoming.reduce((sum, b) => sum + b.tickets, 0))}
            />
            <Stat
              label="Total spent"
              testId="stat-spent"
              value={formatPrice(confirmed.reduce((sum, b) => sum + b.totalPrice, 0))}
            />
          </section>

          <BookingSection title="Upcoming" empty="Nothing coming up — time to book something!">
            {upcoming.map((b) => (
              <BookingCard key={b.id} booking={b} now={now} onCancel={setToCancel} />
            ))}
          </BookingSection>

          {history.length > 0 && (
            <BookingSection title="Past & cancelled">
              {history.map((b) => (
                <BookingCard key={b.id} booking={b} now={now} onCancel={setToCancel} />
              ))}
            </BookingSection>
          )}
        </>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          onConfirm={() => cancel(toCancel)}
          onClose={() => setToCancel(null)}
        >
          Your {toCancel.tickets === 1 ? 'ticket' : `${toCancel.tickets} tickets`} for{' '}
          <strong className="text-white">{toCancel.event.name}</strong> on{' '}
          {formatDateTime(toCancel.event.startsAt)} will be released. This can’t be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}

function Stat({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p data-testid={testId} className="mt-1 font-display text-3xl font-bold text-white">
        {value}
      </p>
    </div>
  );
}

function BookingSection({ title, empty, children }: { title: string; empty?: string; children: ReactNode[] }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold tracking-wider text-slate-400 uppercase">{title}</h2>
      {children.length === 0 && empty ? (
        <p className="text-sm text-slate-500">{empty}</p>
      ) : (
        <div className="space-y-3">{children}</div>
      )}
    </section>
  );
}
