import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/client';
import { aBooking, anEvent, aUser } from '../test/factories';
import { fakeApi, renderApp } from '../test/renderApp';

const summary = (overrides: Parameters<typeof anEvent>[0]) => {
  const { id, code, name, venue, category, startsAt } = anEvent(overrides);
  return { id, code, name, venue, category, startsAt };
};

const UPCOMING = aBooking({
  id: 1,
  tickets: 2,
  totalPrice: 2998,
  event: summary({ id: 11, name: 'Neon Nights Live' }),
});
const CANCELLED = aBooking({
  id: 2,
  tickets: 3,
  totalPrice: 2400,
  status: 'cancelled',
  cancelledAt: '2030-01-12T10:00:00.000Z',
  event: summary({ id: 12, name: 'Hamlet Reimagined', category: 'theatre' }),
});
const STARTED = aBooking({
  id: 3,
  tickets: 1,
  totalPrice: 999,
  event: summary({ id: 13, name: 'City Derby Final', category: 'sports', startsAt: '2020-05-01T15:00:00.000Z' }),
});

function setup(bookings = [UPCOMING, CANCELLED, STARTED]) {
  const api = fakeApi();
  api.myBookings.mockResolvedValue(bookings);
  renderApp({ route: '/bookings', api, user: aUser() });
  return api;
}

const cardFor = async (eventName: string) =>
  (await screen.findByRole('heading', { name: eventName })).closest('article')!;

describe('My bookings page', () => {
  it('lists every booking with its tickets, total and status', async () => {
    setup();

    const upcoming = await cardFor('Neon Nights Live');
    expect(within(upcoming).getByText('2 tickets')).toBeInTheDocument();
    expect(within(upcoming).getByText('₹2,998')).toBeInTheDocument();
    expect(within(upcoming).getByText('Confirmed')).toBeInTheDocument();

    const cancelled = await cardFor('Hamlet Reimagined');
    expect(within(cancelled).getByText('Cancelled')).toBeInTheDocument();
  });

  it('offers Cancel only on bookings that can still be cancelled', async () => {
    setup();

    expect(within(await cardFor('Neon Nights Live')).getByRole('button', { name: /cancel booking/i })).toBeEnabled();
    expect(within(await cardFor('Hamlet Reimagined')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(await cardFor('City Derby Final')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('summarises active bookings, tickets and spend, ignoring cancellations', async () => {
    setup([UPCOMING, CANCELLED]);

    const stats = await screen.findByRole('region', { name: /booking summary/i });
    expect(within(stats).getByTestId('stat-active')).toHaveTextContent('1');
    expect(within(stats).getByTestId('stat-tickets')).toHaveTextContent('2');
    expect(within(stats).getByTestId('stat-spent')).toHaveTextContent('₹2,998');
  });

  it('cancels a booking after confirmation and refreshes the list', async () => {
    const api = setup();
    api.cancelBooking.mockResolvedValue({ ...UPCOMING, status: 'cancelled' });

    await userEvent.click(within(await cardFor('Neon Nights Live')).getByRole('button', { name: /cancel booking/i }));
    const dialog = screen.getByRole('dialog', { name: /cancel this booking/i });
    await userEvent.click(within(dialog).getByRole('button', { name: /yes, cancel/i }));

    expect(api.cancelBooking).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument();
    expect(api.myBookings).toHaveBeenCalledTimes(2);
  });

  it('keeps the booking when the user changes their mind', async () => {
    const api = setup();

    await userEvent.click(within(await cardFor('Neon Nights Live')).getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: /keep booking/i }));

    expect(api.cancelBooking).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows why a cancellation failed', async () => {
    const api = setup();
    api.cancelBooking.mockRejectedValue(
      new ApiError(409, 'This booking can no longer be cancelled because the event has started'),
    );

    await userEvent.click(within(await cardFor('Neon Nights Live')).getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('event has started');
  });

  it('invites the user to browse events when they have no bookings', async () => {
    setup([]);

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });
});
