import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-md py-24 text-center">
      <p className="font-display text-7xl font-bold text-white/10">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-slate-400">That page doesn’t exist — the show must go on elsewhere.</p>
      <Link to="/" className="mt-6 inline-block text-fuchsia-300 hover:text-fuchsia-200">
        Back to events
      </Link>
    </section>
  );
}
