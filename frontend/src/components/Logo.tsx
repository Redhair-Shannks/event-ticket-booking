import { Ticket } from 'lucide-react';

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="brand-gradient grid size-9 place-items-center rounded-xl shadow-lg shadow-fuchsia-900/40">
        <Ticket aria-hidden className="size-5 -rotate-12 text-white" />
      </span>
      <span className="font-display text-xl font-bold tracking-tight text-white">Encore</span>
    </span>
  );
}
