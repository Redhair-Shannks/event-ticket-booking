import { Clock, MapPin, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import type { EventItem } from '../api/types';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface BookingDialogProps {
  event: EventItem;
  /** Performs the booking; a rejection is shown inside the dialog. */
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

/** Problem with the typed ticket count, or null when it is valid. */
function ticketProblem(raw: string, max: number): string | null {
  if (raw.trim() === '' || Number(raw) < 1) return 'Choose at least 1 ticket';
  if (!Number.isInteger(Number(raw))) return 'Tickets must be a whole number';
  if (Number(raw) > max) {
    return max === 1 ? 'Only 1 seat is available' : `Only ${max} seats are available`;
  }
  return null;
}

export function BookingDialog({ event, onConfirm, onClose }: BookingDialogProps) {
  const max = event.seatsAvailable;
  const [raw, setRaw] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const problem = ticketProblem(raw, max);
  const tickets = problem ? null : Number(raw);

  const step = (delta: number) => {
    const current = Number.isInteger(Number(raw)) ? Number(raw) : 1;
    setRaw(String(Math.min(max, Math.max(1, current + delta))));
  };

  const confirm = async () => {
    if (tickets === null) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await onConfirm(tickets);
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={`Book ${event.name}`}
      description={
        <span className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5">
            <Clock aria-hidden className="size-3.5" />
            {formatDateTime(event.startsAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin aria-hidden className="size-3.5" />
            {event.venue}
          </span>
        </span>
      }
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void confirm();
        }}
        className="space-y-5"
      >
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <label htmlFor="ticket-count" className="text-sm font-medium text-slate-300">
            Tickets
          </label>
          <div className="mt-2 flex items-center gap-3">
            <Button
              variant="secondary"
              size="md"
              aria-label="Remove a ticket"
              disabled={tickets === null ? false : tickets <= 1}
              onClick={() => step(-1)}
            >
              <Minus aria-hidden className="size-4" />
            </Button>
            <input
              id="ticket-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              step={1}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              aria-invalid={problem !== null}
              aria-describedby="ticket-help"
              className="h-11 w-20 rounded-xl border border-white/10 bg-night-950 text-center font-display text-lg font-semibold text-white focus:border-fuchsia-400 focus:outline-none"
            />
            <Button
              variant="secondary"
              size="md"
              aria-label="Add a ticket"
              disabled={tickets === null ? false : tickets >= max}
              onClick={() => step(1)}
            >
              <Plus aria-hidden className="size-4" />
            </Button>
            <span id="ticket-help" className="ml-auto text-right text-xs text-slate-500">
              {max.toLocaleString('en-IN')} available
              <br />
              {formatPrice(event.price)} each
            </span>
          </div>
          {problem && <p className="mt-2 text-sm text-rose-300">{problem}</p>}
        </div>

        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-400">Total</span>
          <span data-testid="booking-total" className="font-display text-3xl font-bold text-white">
            {tickets === null ? '—' : formatPrice(event.price * tickets)}
          </span>
        </div>

        {serverError && <Alert>{serverError}</Alert>}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" size="lg" loading={submitting} disabled={tickets === null}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Modal>
  );
}
