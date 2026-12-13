import { useId, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { CATEGORIES, type EventInput } from '../../api/types';
import { CATEGORY_STYLES } from '../../lib/categories';
import { errorMessage } from '../../lib/errors';
import {
  parseEventForm,
  type EventFormErrors,
  type EventFormValues,
} from '../../lib/eventForm';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { TextField } from '../ui/TextField';

interface EventFormDialogProps {
  mode: 'create' | 'edit';
  initialValues: EventFormValues;
  now: Date;
  /** Saves the event; a rejection is shown in the form. */
  onSubmit: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

const FIELDS_FROM_API = new Set<string>([
  'code',
  'name',
  'venue',
  'category',
  'startsAt',
  'price',
  'seatsAvailable',
]);

/** Create or edit an event. Validates locally, then shows any API errors per field. */
export function EventFormDialog({ mode, initialValues, now, onSubmit, onClose }: EventFormDialogProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const categoryId = useId();

  const field = (name: keyof EventFormValues) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const result = parseEventForm(values, now);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSubmit(result.input);
    } catch (err) {
      const details = err instanceof ApiError ? err.details.filter((d) => FIELDS_FROM_API.has(d.field)) : [];
      setErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      setFormError(errorMessage(err));
      setSaving(false);
    }
  };

  const isEdit = mode === 'edit';

  return (
    <Modal
      title={isEdit ? 'Edit event' : 'New event'}
      description={isEdit ? 'Changes are visible to customers straight away.' : 'Publish an event customers can book.'}
      onClose={onClose}
    >
      <form noValidate onSubmit={(e) => void submit(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[2fr_3fr]">
          <TextField label="Code" placeholder="NEON-NIGHTS" autoComplete="off" hint="Unique, 3–20 characters" {...field('code')} />
          <TextField label="Name" placeholder="Neon Nights Live" {...field('name')} />
        </div>
        <TextField label="Venue" placeholder="Skyline Arena, Mumbai" {...field('venue')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={categoryId} className="mb-1.5 block text-sm font-medium text-slate-300">
              Category
            </label>
            <select
              id={categoryId}
              value={values.category}
              onChange={(e) => setValues((current) => ({ ...current, category: e.target.value }))}
              className="h-11 w-full rounded-xl border border-white/10 bg-night-950/60 px-3 text-sm text-white focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-400/20 focus:outline-none"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category} className="bg-night-900">
                  {CATEGORY_STYLES[category].label}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1.5 text-xs text-rose-300">{errors.category}</p>}
          </div>
          <TextField label="Date and time" type="datetime-local" {...field('startsAt')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Price (₹)" type="number" inputMode="decimal" min={0} step="0.01" placeholder="0 for free" {...field('price')} />
          <TextField
            label="Seats available"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            hint={isEdit ? 'To add seats safely while people book, use “Add seats”.' : undefined}
            {...field('seatsAvailable')}
          />
        </div>

        {formError && <Alert>{formError}</Alert>}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
