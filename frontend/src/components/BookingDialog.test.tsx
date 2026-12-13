import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { anEvent } from '../test/factories';
import { BookingDialog } from './BookingDialog';

function renderDialog(overrides: Partial<Parameters<typeof BookingDialog>[0]> = {}) {
  const props = {
    event: anEvent({ price: 1499, seatsAvailable: 3 }),
    onConfirm: vi.fn().mockResolvedValue(undefined),
    onClose: vi.fn(),
    ...overrides,
  };
  render(<BookingDialog {...props} />);
  return props;
}

const ticketsInput = () => screen.getByRole('spinbutton', { name: /tickets/i });

describe('BookingDialog', () => {
  it('starts at one ticket and shows the total', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: /book neon nights live/i })).toBeInTheDocument();
    expect(ticketsInput()).toHaveValue(1);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹1,499');
  });

  it('steps the count between 1 and the seats available, updating the total', async () => {
    renderDialog();
    const more = screen.getByRole('button', { name: /add a ticket/i });
    const fewer = screen.getByRole('button', { name: /remove a ticket/i });

    expect(fewer).toBeDisabled();
    await userEvent.click(more);
    await userEvent.click(more);

    expect(ticketsInput()).toHaveValue(3);
    expect(more).toBeDisabled();
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹4,497');
  });

  it('rejects a typed count above the seats available', async () => {
    renderDialog();

    await userEvent.clear(ticketsInput());
    await userEvent.type(ticketsInput(), '5');

    expect(screen.getByText('Only 3 seats are available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('rejects a blank or zero count', async () => {
    renderDialog();

    await userEvent.clear(ticketsInput());

    expect(screen.getByText('Choose at least 1 ticket')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('confirms with the chosen number of tickets', async () => {
    const { onConfirm } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('keeps the dialog open and shows the server’s reason when booking fails', async () => {
    renderDialog({
      onConfirm: vi.fn().mockRejectedValue(new ApiError(409, 'Only 1 seat is available for this event')),
    });

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat is available for this event');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes when the user cancels', async () => {
    const { onClose } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    expect(onClose).toHaveBeenCalled();
  });
});
