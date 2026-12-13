import { CalendarPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useApi } from '../api/ApiContext';
import type { EventInput, EventItem } from '../api/types';
import { AddSeatsDialog } from '../components/admin/AddSeatsDialog';
import { EventFormDialog } from '../components/admin/EventFormDialog';
import { CategoryBadge } from '../components/CategoryBadge';
import { useToast } from '../components/Toast';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Spinner } from '../components/ui/Spinner';
import { useNow } from '../hooks/useNow';
import { errorMessage } from '../lib/errors';
import { EMPTY_EVENT_FORM, eventToFormValues, toUpdatePayload } from '../lib/eventForm';
import { formatDateTime, formatPrice } from '../lib/format';

/** Which dialog is open, and for which event. */
type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'add-seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem };

const seatCount = new Intl.NumberFormat('en-IN');

export function AdminPage() {
  const api = useApi();
  const toast = useToast();
  const now = useNow();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);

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

  const close = useCallback(() => setDialog(null), []);

  /** Closes the dialog, confirms with a toast and refreshes the table. */
  const finish = (title: string, description: string) => {
    setDialog(null);
    toast.success(title, description);
    void load();
  };

  const create = async (input: EventInput) => {
    const created = await api.createEvent(input);
    finish('Event created', `${created.name} is now open for booking.`);
  };

  const update = async (original: EventItem, input: EventInput) => {
    const updated = await api.updateEvent(original.id, toUpdatePayload(original, input));
    finish('Event updated', `Saved changes to ${updated.name}.`);
  };

  const addSeats = async (event: EventItem, seats: number) => {
    const updated = await api.addSeats(event.id, seats);
    finish('Seats added', `${event.name} now has ${seatCount.format(updated.seatsAvailable)} seats available.`);
  };

  const remove = async (event: EventItem) => {
    await api.deleteEvent(event.id);
    finish('Event deleted', `${event.name} was removed.`);
  };

  const totalSeats = events?.reduce((sum, e) => sum + e.seatsAvailable, 0) ?? 0;
  const soldOut = events?.filter((e) => e.seatsAvailable === 0).length ?? 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-widest text-fuchsia-300 uppercase">Admin</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white">Manage events</h1>
          <p className="mt-2 text-slate-400">Create, edit and remove upcoming events, or release more seats.</p>
        </div>
        <Button onClick={() => setDialog({ kind: 'create' })}>
          <Plus aria-hidden className="size-4" />
          New event
        </Button>
      </header>

      {loadError && <Alert>{loadError}</Alert>}
      {!events && !loadError && <Spinner label="Loading events" />}

      {events && (
        <section aria-label="Event summary" className="grid gap-4 sm:grid-cols-3">
          <Stat label="Upcoming events" value={String(events.length)} />
          <Stat label="Seats on sale" value={seatCount.format(totalSeats)} />
          <Stat label="Sold-out events" value={String(soldOut)} />
        </section>
      )}

      {events?.length === 0 && (
        <div className="glass rounded-3xl py-16 text-center">
          <CalendarPlus aria-hidden className="mx-auto size-10 text-slate-500" />
          <p className="mt-3 font-medium text-white">No upcoming events</p>
          <p className="mt-1 text-sm text-slate-400">Create one and it will appear on the events page.</p>
        </div>
      )}

      {events && events.length > 0 && (
        <div className="glass overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Upcoming events</caption>
            <thead className="border-b border-white/10 text-xs tracking-wider text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold">Event</th>
                <th scope="col" className="hidden px-5 py-3.5 font-semibold md:table-cell">Starts</th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">Price</th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">Seats</th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {events.map((event) => (
                <tr key={event.id} className="transition hover:bg-white/[0.03]">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-white">{event.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-slate-300">{event.code}</span>
                      <CategoryBadge category={event.category} />
                      <span className="truncate">{event.venue}</span>
                    </div>
                  </td>
                  <td className="hidden px-5 py-4 whitespace-nowrap text-slate-300 md:table-cell">
                    {formatDateTime(event.startsAt)}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap text-slate-200">{formatPrice(event.price)}</td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    {event.seatsAvailable === 0 ? (
                      <span className="rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-200">
                        Sold out
                      </span>
                    ) : (
                      <span className="text-slate-200 tabular-nums">{seatCount.format(event.seatsAvailable)}</span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <RowAction label={`Edit ${event.name}`} onClick={() => setDialog({ kind: 'edit', event })}>
                        <Pencil aria-hidden className="size-4" />
                        <span className="hidden lg:inline">Edit</span>
                      </RowAction>
                      <RowAction
                        label={`Add seats to ${event.name}`}
                        onClick={() => setDialog({ kind: 'add-seats', event })}
                      >
                        <Plus aria-hidden className="size-4" />
                        <span className="hidden lg:inline">Seats</span>
                      </RowAction>
                      <RowAction
                        label={`Delete ${event.name}`}
                        tone="danger"
                        onClick={() => setDialog({ kind: 'delete', event })}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </RowAction>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === 'create' && (
        <EventFormDialog mode="create" initialValues={EMPTY_EVENT_FORM} now={now} onSubmit={create} onClose={close} />
      )}
      {dialog?.kind === 'edit' && (
        <EventFormDialog
          mode="edit"
          initialValues={eventToFormValues(dialog.event)}
          now={now}
          onSubmit={(input) => update(dialog.event, input)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'add-seats' && (
        <AddSeatsDialog event={dialog.event} onSubmit={(seats) => addSeats(dialog.event, seats)} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete this event?"
          confirmLabel="Yes, delete event"
          cancelLabel="Keep event"
          onConfirm={() => remove(dialog.event)}
          onClose={close}
        >
          <p>
            <strong className="text-white">{dialog.event.name}</strong> ({dialog.event.code}) and all of its
            bookings will be permanently removed. This can’t be undone.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">{value}</p>
    </div>
  );
}

function RowAction({
  label,
  tone = 'default',
  onClick,
  children,
}: {
  label: string;
  tone?: 'default' | 'danger';
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={
        tone === 'danger'
          ? 'inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-100'
          : 'inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-slate-300 transition hover:bg-white/10 hover:text-white'
      }
    >
      {children}
    </button>
  );
}
