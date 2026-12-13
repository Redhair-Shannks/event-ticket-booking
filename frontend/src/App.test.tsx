import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SESSION_EXPIRED_EVENT, tokenStore } from './auth/tokenStore';
import { aUser } from './test/factories';
import { renderApp } from './test/renderApp';

describe('App routing and session handling', () => {
  it('sends a visitor without a session to the login page', async () => {
    renderApp({ route: '/bookings' });

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('restores a stored session and shows the events dashboard', async () => {
    const { api } = renderApp({ route: '/', user: aUser({ name: 'Asha Rao' }) });

    expect(await screen.findByRole('heading', { name: /find your next night out/i })).toBeInTheDocument();
    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
    // The heading renders before the effect that fetches events has run.
    await waitFor(() => expect(api.listEvents).toHaveBeenCalled());
  });

  it('hides the admin area from ordinary users', async () => {
    renderApp({ route: '/admin', user: aUser({ role: 'user' }) });

    expect(await screen.findByRole('heading', { name: /admins only/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();
  });

  it('shows admins a link to manage events', async () => {
    renderApp({ route: '/', user: aUser({ role: 'admin' }) });

    expect(await screen.findByRole('link', { name: /manage events/i })).toBeInTheDocument();
  });

  it('returns to the login page with a notice when the session expires', async () => {
    renderApp({ route: '/', user: aUser() });
    await screen.findByRole('heading', { name: /find your next night out/i });

    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });

    expect(await screen.findByText(/your session has expired/i)).toBeInTheDocument();
  });

  it('shows a friendly page for unknown routes', async () => {
    renderApp({ route: '/nowhere', user: aUser() });

    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('logs out, forgetting the stored session', async () => {
    renderApp({ route: '/', user: aUser() });

    await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('opens a mobile menu that closes after choosing a page', async () => {
    renderApp({ route: '/', user: aUser() });

    await userEvent.click(await screen.findByRole('button', { name: /open menu/i }));
    const menu = screen.getByRole('navigation', { name: /mobile/i });
    await userEvent.click(within(menu).getByRole('link', { name: /my bookings/i }));

    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: /mobile/i })).not.toBeInTheDocument();
  });
});
