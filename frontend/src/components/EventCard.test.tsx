import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { anEvent, NOW } from '../test/factories';
import { EventCard } from './EventCard';

describe('EventCard', () => {
  it('shows the event’s key details', () => {
    render(<EventCard event={anEvent()} now={NOW} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Neon Nights Live' })).toBeInTheDocument();
    expect(screen.getByText('Skyline Arena, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('250 seats left')).toBeInTheDocument();
    expect(screen.getByText('Concert')).toBeInTheDocument();
    expect(screen.getByText(/Fri, 1 Mar 2030/)).toBeInTheDocument();
  });

  it('lets the user book an available event', async () => {
    const onBook = vi.fn();
    const event = anEvent();
    render(<EventCard event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking for a sold-out event and says why', () => {
    render(<EventCard event={anEvent({ seatsAvailable: 0 })} now={NOW} onBook={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Sold out' });
    expect(button).toBeDisabled();
  });

  it('disables booking for an event that has already started', () => {
    render(
      <EventCard
        event={anEvent({ startsAt: '2030-01-15T11:00:00Z' })}
        now={NOW}
        onBook={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled();
  });
});
