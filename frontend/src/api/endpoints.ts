import { dayBoundaryToIso } from '../lib/format';
import type { ApiClient } from './client';
import type {
  AuthResponse,
  Booking,
  EventFilters,
  EventInput,
  EventItem,
  User,
} from './types';

/** Every backend operation the SPA uses, typed. */
export function createApi(client: ApiClient) {
  return {
    register: (input: { name: string; email: string; password: string }) =>
      client.post<AuthResponse>('/auth/register', input),
    login: (input: { email: string; password: string }) =>
      client.post<AuthResponse>('/auth/login', input),
    me: () => client.get<{ user: User }>('/auth/me'),

    listEvents: () => client.get<EventItem[]>('/events'),
    searchEvents: (filters: EventFilters) =>
      client.get<EventItem[]>(`/events/search?${toSearchQuery(filters)}`),
    createEvent: (input: EventInput) => client.post<EventItem>('/events', input),
    updateEvent: (id: number, input: Partial<EventInput>) =>
      client.put<EventItem>(`/events/${id}`, input),
    deleteEvent: (id: number) => client.delete(`/events/${id}`),
    addSeats: (id: number, seats: number) =>
      client.post<EventItem>(`/events/${id}/add-seats`, { seats }),

    bookTickets: (eventId: number, tickets: number) =>
      client.post<Booking>(`/events/${eventId}/book`, { tickets }),
    myBookings: () => client.get<Booking[]>('/bookings/me'),
    cancelBooking: (id: number) => client.post<Booking>(`/bookings/${id}/cancel`),
  };
}

export type Api = ReturnType<typeof createApi>;

/** Search form state → query string, skipping blank fields. */
export function toSearchQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  const add = (key: string, value: string) => {
    if (value.trim() !== '') params.set(key, value.trim());
  };

  add('name', filters.name);
  add('venue', filters.venue);
  add('category', filters.category);
  if (filters.from) add('from', dayBoundaryToIso(filters.from, 'start'));
  if (filters.to) add('to', dayBoundaryToIso(filters.to, 'end'));
  add('minPrice', filters.minPrice);
  add('maxPrice', filters.maxPrice);
  return params.toString();
}

/** True when any search field is filled in. */
export function hasActiveFilters(filters: EventFilters): boolean {
  return Object.values(filters).some((value) => value.trim() !== '');
}
