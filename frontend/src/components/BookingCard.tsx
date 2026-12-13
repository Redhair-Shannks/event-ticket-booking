import { Clock, MapPin, TicketX } from 'lucide-react';
import type { Booking } from '../api/types';
import { cn } from '../lib/cn';
import { CATEGORY_STYLES } from '../lib/categories';
import { canCancel, hasStarted } from '../lib/eventRules';
import { dateBadge, formatDateTime, formatPrice } from '../lib/format';
import { Button } from './ui/Button';

interface BookingCardProps {
  booking: Booking;
  now: Date;
  onCancel: (booking: Booking) => void;
}

export function BookingCard({ booking, now, onCancel }: BookingCardProps) {
  const { event } = booking;
  const style = CATEGORY_STYLES[event.category];
  const badge = dateBadge(event.startsAt);
  const cancelled = booking.status === 'cancelled';
  const past = hasStarted(event, now);

  return (
    <article
      className={cn(
        'glass flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:p-5',
        (cancelled || past) && 'opacity-70',
      )}
    >
      <div
        aria-hidden
        className={cn(
          'flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br text-white',
          style.poster,
        )}
      >
        <span className="text-[0.6rem] font-semibold tracking-widest text-white/80">{badge.month}</span>
        <span className="font-display text-2xl leading-none font-bold">{badge.day}</span>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className={cn('font-display text-lg font-semibold text-white', cancelled && 'line-through decoration-slate-500')}>
          {event.name}
        </h3>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
          <span className="flex items-center gap-1.5">
            <Clock aria-hidden className="size-3.5" />
            {formatDateTime(event.startsAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin aria-hidden className="size-3.5" />
            {event.venue}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Booking #{booking.id} · booked {formatDateTime(booking.bookedAt)}
          {past && !cancelled && ' · event has started'}
        </p>
      </div>

      <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
        <StatusPill cancelled={cancelled} />
        <p className="text-sm text-slate-400">{booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}</p>
        <p className="font-display text-lg font-semibold text-white">{formatPrice(booking.totalPrice)}</p>
      </div>

      {canCancel(booking, now) && (
        <Button
          variant="secondary"
          size="sm"
          className="text-rose-200 hover:bg-rose-500/10"
          onClick={() => onCancel(booking)}
          aria-label={`Cancel booking for ${event.name}`}
        >
          <TicketX aria-hidden className="size-4" />
          Cancel
        </Button>
      )}
    </article>
  );
}

function StatusPill({ cancelled }: { cancelled: boolean }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        cancelled
          ? 'bg-slate-500/10 text-slate-300 ring-slate-400/30'
          : 'bg-emerald-500/10 text-emerald-200 ring-emerald-400/30',
      )}
    >
      {cancelled ? 'Cancelled' : 'Confirmed'}
    </span>
  );
}
