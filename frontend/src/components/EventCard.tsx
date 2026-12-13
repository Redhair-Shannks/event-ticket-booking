import { Armchair, Clock, MapPin, Ticket } from 'lucide-react';
import type { ReactNode } from 'react';
import type { EventItem } from '../api/types';
import { cn } from '../lib/cn';
import { CATEGORY_STYLES } from '../lib/categories';
import { bookingAvailability, seatsLabel } from '../lib/eventRules';
import { dateBadge, formatDateTime, formatPrice } from '../lib/format';
import { CategoryBadge } from './CategoryBadge';
import { Button } from './ui/Button';

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  /** Extra controls (e.g. admin actions) rendered under the main action. */
  footer?: ReactNode;
}

const FEW_SEATS = 20;

export function EventCard({ event, now, onBook, footer }: EventCardProps) {
  const style = CATEGORY_STYLES[event.category];
  const badge = dateBadge(event.startsAt);
  const availability = bookingAvailability(event, now);

  return (
    <article className="group glass flex flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-2xl hover:shadow-fuchsia-950/40">
      <div className={cn('relative h-36 overflow-hidden bg-gradient-to-br', style.poster)}>
        <style.icon
          aria-hidden
          strokeWidth={1.25}
          className="absolute -right-4 -bottom-6 size-40 text-white/15 transition duration-500 group-hover:scale-110 group-hover:rotate-6"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,0.25),transparent_55%)]" />
        <div
          aria-hidden
          className="absolute top-4 left-4 flex w-14 flex-col items-center rounded-2xl bg-black/35 py-1.5 text-white backdrop-blur"
        >
          <span className="text-[0.65rem] font-semibold tracking-widest text-white/80">
            {badge.month}
          </span>
          <span className="font-display text-2xl leading-none font-bold">{badge.day}</span>
          <span className="text-[0.65rem] text-white/70">{badge.weekday}</span>
        </div>
        <span className="absolute top-4 right-4 rounded-full bg-black/35 px-2.5 py-1 font-mono text-[0.65rem] tracking-wider text-white/80 backdrop-blur">
          {event.code}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <CategoryBadge category={event.category} />
          <h3 className="mt-2 font-display text-lg leading-snug font-semibold text-white">
            {event.name}
          </h3>
        </div>

        <ul className="space-y-1.5 text-sm text-slate-400">
          <li className="flex items-center gap-2">
            <MapPin aria-hidden className="size-4 shrink-0 text-slate-500" />
            <span>{event.venue}</span>
          </li>
          <li className="flex items-center gap-2">
            <Clock aria-hidden className="size-4 shrink-0 text-slate-500" />
            <span>{formatDateTime(event.startsAt)}</span>
          </li>
          <li
            className={cn(
              'flex items-center gap-2',
              event.seatsAvailable === 0
                ? 'text-rose-300'
                : event.seatsAvailable <= FEW_SEATS
                  ? 'text-amber-300'
                  : 'text-emerald-300',
            )}
          >
            <Armchair aria-hidden className="size-4 shrink-0" />
            <span>{seatsLabel(event.seatsAvailable)}</span>
          </li>
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/5 pt-4">
          <div>
            <p className="text-xs text-slate-500">per ticket</p>
            <p className="font-display text-xl font-semibold text-white">{formatPrice(event.price)}</p>
          </div>
          {availability.bookable ? (
            <Button onClick={() => onBook(event)}>
              <Ticket aria-hidden className="size-4" />
              Book tickets
            </Button>
          ) : (
            <Button variant="secondary" disabled>
              {availability.reason}
            </Button>
          )}
        </div>
        {footer}
      </div>
    </article>
  );
}
