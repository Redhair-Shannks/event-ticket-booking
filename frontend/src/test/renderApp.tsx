import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi, type Mock } from 'vitest';
import { ApiError } from '../api/client';
import type { Api } from '../api/endpoints';
import type { User } from '../api/types';
import App from '../App';
import { AppProviders } from '../AppProviders';
import { tokenStore } from '../auth/tokenStore';

export type FakeApi = { [K in keyof Api]: Mock<Api[K]> };

/** An API double where every call is a spy with a harmless default. */
export function fakeApi(): FakeApi {
  return {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn().mockRejectedValue(new ApiError(401, 'Authentication required')),
    listEvents: vi.fn().mockResolvedValue([]),
    searchEvents: vi.fn().mockResolvedValue([]),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn().mockResolvedValue(undefined),
    addSeats: vi.fn(),
    bookTickets: vi.fn(),
    myBookings: vi.fn().mockResolvedValue([]),
    cancelBooking: vi.fn(),
  };
}

interface RenderAppOptions {
  route?: string;
  api?: FakeApi;
  /** Start with a stored session for this user (restored via /auth/me). */
  user?: User;
}

/** Renders the whole app at `route` against a fake API. */
export function renderApp({ route = '/', api = fakeApi(), user }: RenderAppOptions = {}) {
  if (user) {
    tokenStore.set('test-token');
    api.me.mockResolvedValue({ user });
  }
  render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders api={api}>
        <App />
      </AppProviders>
    </MemoryRouter>,
  );
  return { api };
}
