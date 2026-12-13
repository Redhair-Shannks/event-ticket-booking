import { Music, PartyPopper, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '../components/Logo';

/** Split layout for login and registration: brand story left, form right. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-fuchsia-700 via-purple-800 to-night-950 p-12 lg:flex lg:flex-col">
        <Logo />
        <div className="relative z-10 mt-auto max-w-md">
          <p className="font-display text-4xl leading-tight font-semibold text-white">
            Concerts, comedy, conferences and cup finals — all in one place.
          </p>
          <p className="mt-4 text-fuchsia-100/80">
            Browse what’s on, grab seats in seconds and manage every booking from one dashboard.
          </p>
        </div>
        <Music aria-hidden strokeWidth={1} className="absolute top-24 right-16 size-40 text-white/10" />
        <PartyPopper aria-hidden strokeWidth={1} className="absolute right-48 bottom-48 size-24 text-white/10" />
        <Trophy aria-hidden strokeWidth={1} className="absolute bottom-12 -left-6 size-48 text-white/5" />
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="font-display text-3xl font-semibold text-white">{title}</h1>
          <p className="mt-2 text-slate-400">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
