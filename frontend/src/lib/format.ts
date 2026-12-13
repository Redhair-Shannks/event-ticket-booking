/** Display formatting. Prices are in Indian rupees; dates in the viewer's time zone. */

const LOCALE = 'en-IN';

const wholeRupees = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const rupeesAndPaise = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

export function formatPrice(amount: number): string {
  if (amount === 0) return 'Free';
  return Number.isInteger(amount) ? wholeRupees.format(amount) : rupeesAndPaise.format(amount);
}

const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });

/** e.g. "Fri, 1 Mar 2030 · 7:30 pm" (built from parts so punctuation is stable). */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const weekday = date.toLocaleString(LOCALE, { weekday: 'short' });
  const month = date.toLocaleString(LOCALE, { month: 'short' });
  return `${weekday}, ${date.getDate()} ${month} ${date.getFullYear()} · ${timeFormat.format(date)}`;
}

/** The month / day / weekday shown on an event card's date badge. */
export function dateBadge(iso: string): { month: string; day: string; weekday: string } {
  const date = new Date(iso);
  return {
    month: date.toLocaleString(LOCALE, { month: 'short' }).toUpperCase(),
    day: String(date.getDate()),
    weekday: date.toLocaleString(LOCALE, { weekday: 'short' }),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** ISO string → value for `<input type="datetime-local">` (local time, minutes). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Value from `<input type="datetime-local">` (local time) → ISO string. */
export function fromDateTimeLocal(value: string): string {
  return new Date(value).toISOString();
}

/** A YYYY-MM-DD date → the ISO instant where that local day starts or ends. */
export function dayBoundaryToIso(date: string, edge: 'start' | 'end'): string {
  const time = edge === 'start' ? '00:00:00.000' : '23:59:59.999';
  return new Date(`${date}T${time}`).toISOString();
}
