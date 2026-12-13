import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { FullPageSpinner } from '../components/ui/Spinner';
import { useAuth } from './AuthContext';

/** Renders children only for a logged-in user; otherwise goes to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, restoring } = useAuth();
  const location = useLocation();

  if (restoring) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

/** Renders children only for admins; others see an explanation. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role === 'admin') return children;

  return (
    <section className="mx-auto max-w-md py-24 text-center">
      <ShieldAlert aria-hidden className="mx-auto size-12 text-amber-300" />
      <h1 className="mt-4 font-display text-2xl font-semibold">Admins only</h1>
      <p className="mt-2 text-slate-400">You need an administrator account to manage events.</p>
      <Link to="/" className="mt-6 inline-block text-fuchsia-300 hover:text-fuchsia-200">
        Back to events
      </Link>
    </section>
  );
}

/** Login and registration are for visitors; logged-in users go to the app. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, restoring } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (restoring) return <FullPageSpinner />;
  if (user) return <Navigate to={from} replace />;
  return children;
}
