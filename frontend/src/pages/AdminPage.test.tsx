import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/client';
import { anEvent, aUser } from '../test/factories';
import { fakeApi, renderApp } from '../test/renderApp';

const NEON = anEvent({ id: 1, code: 'NEON-NIGHTS', name: 'Neon Nights Live', seatsAvailable: 250 });
const HAMLET = anEvent({ id: 2, code: 'HAMLET', name: 'Hamlet Reimagined', category: 'theatre', seatsAvailable: 0 });

function setup() {
  const api = fakeApi();
  api.listEvents.mockResolvedValue([NEON, HAMLET]);
  renderApp({ route: '/admin', api, user: aUser({ role: 'admin' }) });
  return api;
}

const rowFor = async (name: string) => (await screen.findByText(name)).closest('tr')!;

describe('Admin: manage events', () => {
  it('lists events with their code, seats and price', async () => {
    setup();

    const row = await rowFor('Neon Nights Live');
    expect(within(row).getByText('NEON-NIGHTS')).toBeInTheDocument();
    expect(within(row).getByText('250')).toBeInTheDocument();
    expect(within(row).getByText('₹1,499')).toBeInTheDocument();
    expect(within(await rowFor('Hamlet Reimagined')).getByText('Sold out')).toBeInTheDocument();
  });

  it('creates an event from the form', async () => {
    const api = setup();
    api.createEvent.mockResolvedValue(anEvent({ id: 3, name: 'Cloud Native Summit' }));
    await rowFor('Neon Nights Live');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    const dialog = screen.getByRole('dialog', { name: /new event/i });
    await userEvent.type(within(dialog).getByLabelText(/code/i), 'cloud-summit');
    await userEvent.type(within(dialog).getByLabelText(/^name/i), 'Cloud Native Summit');
    await userEvent.type(within(dialog).getByLabelText(/venue/i), 'Tech Park, Bengaluru');
    await userEvent.selectOptions(within(dialog).getByLabelText(/category/i), 'conference');
    await userEvent.type(within(dialog).getByLabelText(/date and time/i), '2030-04-10T09:30');
    await userEvent.type(within(dialog).getByLabelText(/price/i), '2999');
    await userEvent.type(within(dialog).getByLabelText(/seats/i), '400');
    await userEvent.click(within(dialog).getByRole('button', { name: /create event/i }));

    expect(api.createEvent).toHaveBeenCalledWith({
      code: 'cloud-summit',
      name: 'Cloud Native Summit',
      venue: 'Tech Park, Bengaluru',
      category: 'conference',
      startsAt: '2030-04-10T09:30:00.000Z',
      price: 2999,
      seatsAvailable: 400,
    });
    expect(await screen.findByText('Event created')).toBeInTheDocument();
    expect(api.listEvents).toHaveBeenCalledTimes(2);
  });

  it('flags missing fields before calling the API', async () => {
    const api = setup();
    await rowFor('Neon Nights Live');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(screen.getByText('Code is required')).toBeInTheDocument();
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(api.createEvent).not.toHaveBeenCalled();
  });

  it('shows a duplicate-code error from the API', async () => {
    const api = setup();
    api.createEvent.mockRejectedValue(new ApiError(409, 'An event with code NEON-NIGHTS already exists', 'CONFLICT'));
    await rowFor('Neon Nights Live');

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/code/i), 'NEON-NIGHTS');
    await userEvent.type(within(dialog).getByLabelText(/^name/i), 'Copy');
    await userEvent.type(within(dialog).getByLabelText(/venue/i), 'Somewhere');
    await userEvent.type(within(dialog).getByLabelText(/date and time/i), '2030-04-10T09:30');
    await userEvent.type(within(dialog).getByLabelText(/price/i), '10');
    await userEvent.type(within(dialog).getByLabelText(/seats/i), '10');
    await userEvent.click(within(dialog).getByRole('button', { name: /create event/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('already exists');
  });

  it('edits an event with the form prefilled', async () => {
    const api = setup();
    api.updateEvent.mockResolvedValue({ ...NEON, name: 'Neon Nights: Encore' });

    await userEvent.click(within(await rowFor('Neon Nights Live')).getByRole('button', { name: /edit/i }));
    const dialog = screen.getByRole('dialog', { name: /edit event/i });
    const name = within(dialog).getByLabelText(/^name/i);
    expect(name).toHaveValue('Neon Nights Live');
    await userEvent.clear(name);
    await userEvent.type(name, 'Neon Nights: Encore');
    await userEvent.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(api.updateEvent).toHaveBeenCalledWith(1, expect.objectContaining({ name: 'Neon Nights: Encore', code: 'NEON-NIGHTS' }));
    expect(await screen.findByText('Event updated')).toBeInTheDocument();
  });

  it('adds seats to an event', async () => {
    const api = setup();
    api.addSeats.mockResolvedValue({ ...HAMLET, seatsAvailable: 50 });

    await userEvent.click(within(await rowFor('Hamlet Reimagined')).getByRole('button', { name: /add seats/i }));
    const dialog = screen.getByRole('dialog', { name: /add seats/i });
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    expect(api.addSeats).toHaveBeenCalledWith(2, 50);
    expect(await screen.findByText('Seats added')).toBeInTheDocument();
  });

  it('deletes an event after confirmation', async () => {
    const api = setup();

    await userEvent.click(within(await rowFor('Hamlet Reimagined')).getByRole('button', { name: /delete/i }));
    const dialog = screen.getByRole('dialog', { name: /delete this event/i });
    await userEvent.click(within(dialog).getByRole('button', { name: /yes, delete/i }));

    expect(api.deleteEvent).toHaveBeenCalledWith(2);
    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
  });
});
