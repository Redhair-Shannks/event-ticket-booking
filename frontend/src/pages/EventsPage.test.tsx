import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS } from '../api/types';
import { aBooking, anEvent, aUser } from '../test/factories';
import { fakeApi, renderApp } from '../test/renderApp';

const CATALOGUE = [
  anEvent({ id: 1, code: 'JAZZ', name: 'Jazz on the Terrace', category: 'concert', price: 1199 }),
  anEvent({ id: 2, code: 'HAMLET', name: 'Hamlet Reimagined', category: 'theatre', price: 799 }),
  anEvent({ id: 3, code: 'LAUGH', name: 'Laugh Riot', category: 'comedy', seatsAvailable: 0 }),
];

function setup() {
  const api = fakeApi();
  api.listEvents.mockResolvedValue(CATALOGUE);
  renderApp({ route: '/', api, user: aUser() });
  return api;
}

describe('Events dashboard', () => {
  it('lists upcoming events with a count', async () => {
    setup();

    expect(await screen.findByRole('heading', { name: 'Jazz on the Terrace' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hamlet Reimagined' })).toBeInTheDocument();
    expect(screen.getByText('3 events')).toBeInTheDocument();
  });

  it('books tickets and refreshes the list', async () => {
    const api = setup();
    api.bookTickets.mockResolvedValue(aBooking({ tickets: 2 }));
    await screen.findByRole('heading', { name: 'Jazz on the Terrace' });

    const jazzCard = screen.getByRole('heading', { name: 'Jazz on the Terrace' }).closest('article')!;
    await userEvent.click(within(jazzCard).getByRole('button', { name: /book tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(api.bookTickets).toHaveBeenCalledWith(1, 2);
    expect(await screen.findByText('Booked 2 tickets')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.listEvents).toHaveBeenCalledTimes(2);
  });

  it('searches by name as the user types', async () => {
    const api = setup();
    api.searchEvents.mockResolvedValue([CATALOGUE[0]!]);
    await screen.findByText('3 events');

    await userEvent.type(screen.getByLabelText(/search by event name/i), 'jazz');

    await waitFor(() =>
      expect(api.searchEvents).toHaveBeenLastCalledWith({ ...EMPTY_FILTERS, name: 'jazz' }),
    );
    expect(await screen.findByText('1 event')).toBeInTheDocument();
  });

  it('filters by category with a single click', async () => {
    const api = setup();
    await screen.findByText('3 events');

    await userEvent.click(screen.getByRole('button', { name: 'Theatre' }));

    await waitFor(() =>
      expect(api.searchEvents).toHaveBeenLastCalledWith({ ...EMPTY_FILTERS, category: 'theatre' }),
    );
    expect(screen.getByRole('button', { name: 'Theatre' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('filters by venue, dates and price range', async () => {
    const api = setup();
    await screen.findByText('3 events');

    await userEvent.click(screen.getByRole('button', { name: /^filters/i }));
    await userEvent.type(screen.getByLabelText(/venue/i), 'Mumbai');
    await userEvent.type(screen.getByLabelText(/from date/i), '2030-03-01');
    await userEvent.type(screen.getByLabelText(/to date/i), '2030-03-31');
    await userEvent.type(screen.getByLabelText(/min price/i), '500');
    await userEvent.type(screen.getByLabelText(/max price/i), '1500');

    await waitFor(() =>
      expect(api.searchEvents).toHaveBeenLastCalledWith({
        ...EMPTY_FILTERS,
        venue: 'Mumbai',
        from: '2030-03-01',
        to: '2030-03-31',
        minPrice: '500',
        maxPrice: '1500',
      }),
    );
  });

  it('explains contradictory filters instead of searching', async () => {
    const api = setup();
    await screen.findByText('3 events');

    await userEvent.click(screen.getByRole('button', { name: /^filters/i }));
    await userEvent.type(screen.getByLabelText(/min price/i), '900');
    await userEvent.type(screen.getByLabelText(/max price/i), '100');

    expect(await screen.findByText('Minimum price can’t be more than the maximum')).toBeInTheDocument();
    expect(api.searchEvents).not.toHaveBeenCalledWith(expect.objectContaining({ maxPrice: '100' }));
  });

  it('shows an empty state and lets the user clear the filters', async () => {
    const api = setup();
    api.searchEvents.mockResolvedValue([]);
    await screen.findByText('3 events');

    await userEvent.type(screen.getByLabelText(/search by event name/i), 'opera');
    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(await screen.findByText('3 events')).toBeInTheDocument();
    expect(screen.getByLabelText(/search by event name/i)).toHaveValue('');
  });

  it('offers “Clear filters” only while a filter is set', async () => {
    setup();
    await screen.findByText('3 events');
    expect(screen.queryByRole('button', { name: /clear filters/i })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Theatre' }));

    expect(screen.getByRole('button', { name: /clear filters/i })).toBeInTheDocument();
  });
});
