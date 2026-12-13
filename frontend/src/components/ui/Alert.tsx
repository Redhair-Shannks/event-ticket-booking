import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/** Inline error message, announced to screen readers. */
export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-100"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-rose-300" />
      <div>{children}</div>
    </div>
  );
}
