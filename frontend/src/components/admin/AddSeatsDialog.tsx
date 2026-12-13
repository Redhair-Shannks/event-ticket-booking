import { useState, type FormEvent } from 'react';
import type { EventItem } from '../../api/types';
import { errorMessage } from '../../lib/errors';
import { parseSeatsToAdd } from '../../lib/eventForm';
import { seatsLabel } from '../../lib/eventRules';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { TextField } from '../ui/TextField';

interface AddSeatsDialogProps {
  event: EventItem;
  /** Adds the seats; a rejection is shown in the dialog. */
  onSubmit: (seats: number) => Promise<void>;
  onClose: () => void;
}

/** Releases more seats for an event (an atomic increment on the server). */
export function AddSeatsDialog({ event, onSubmit, onClose }: AddSeatsDialogProps) {
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = parseSeatsToAdd(value);
    if (!result.ok) {
      setFieldError(result.error);
      return;
    }
    setFieldError(undefined);
    setSaving(true);
    try {
      await onSubmit(result.seats);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Add seats"
      description={
        <>
          <span className="text-slate-200">{event.name}</span>
          {event.seatsAvailable === 0 ? ' is sold out.' : ` has ${seatsLabel(event.seatsAvailable)}.`}
        </>
      }
      onClose={onClose}
    >
      <form noValidate onSubmit={(e) => void submit(e)} className="space-y-4">
        <TextField
          label="Seats to add"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          autoFocus
          value={value}
          error={fieldError}
          onChange={(e) => setValue(e.target.value)}
        />
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
