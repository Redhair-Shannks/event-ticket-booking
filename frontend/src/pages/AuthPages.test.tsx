import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/client';
import { tokenStore } from '../auth/tokenStore';
import { aUser } from '../test/factories';
import { fakeApi, renderApp } from '../test/renderApp';

describe('Login page', () => {
  it('logs the user in and opens the events dashboard', async () => {
    const api = fakeApi();
    api.login.mockResolvedValue({ token: 'jwt-123', user: aUser({ name: 'Asha Rao' }) });
    renderApp({ route: '/login', api });

    await userEvent.type(await screen.findByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Secret123!');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(api.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'Secret123!' });
    expect(await screen.findByRole('heading', { name: /find your next night out/i })).toBeInTheDocument();
    expect(tokenStore.get()).toBe('jwt-123');
  });

  it('shows the server’s message when the credentials are wrong', async () => {
    const api = fakeApi();
    api.login.mockRejectedValue(new ApiError(401, 'Invalid email or password'));
    renderApp({ route: '/login', api });

    await userEvent.type(await screen.findByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'nope-nope');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(tokenStore.get()).toBeNull();
  });

  it('links to registration', async () => {
    renderApp({ route: '/login' });

    expect(await screen.findByRole('link', { name: /create an account/i })).toHaveAttribute(
      'href',
      '/register',
    );
  });
});

describe('Register page', () => {
  const fillForm = async (password: string, confirmation: string) => {
    await userEvent.type(await screen.findByLabelText(/full name/i), 'Asha Rao');
    await userEvent.type(screen.getByLabelText(/^email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/^password/i), password);
    await userEvent.type(screen.getByLabelText(/confirm password/i), confirmation);
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
  };

  it('creates the account and signs the user in', async () => {
    const api = fakeApi();
    api.register.mockResolvedValue({ token: 'jwt-new', user: aUser() });
    renderApp({ route: '/register', api });

    await fillForm('Secret123!', 'Secret123!');

    expect(api.register).toHaveBeenCalledWith({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'Secret123!',
    });
    expect(await screen.findByRole('heading', { name: /find your next night out/i })).toBeInTheDocument();
  });

  it('catches mismatched passwords before calling the API', async () => {
    const api = fakeApi();
    renderApp({ route: '/register', api });

    await fillForm('Secret123!', 'Different1!');

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(api.register).not.toHaveBeenCalled();
  });

  it('shows field errors returned by the API next to the field', async () => {
    const api = fakeApi();
    api.register.mockRejectedValue(
      new ApiError(409, 'An account with this email already exists', 'CONFLICT'),
    );
    renderApp({ route: '/register', api });

    await fillForm('Secret123!', 'Secret123!');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists',
    );
  });
});
