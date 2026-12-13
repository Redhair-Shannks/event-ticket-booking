import type { ReactNode } from 'react';
import { ApiProvider } from './api/ApiContext';
import type { Api } from './api/endpoints';
import { AuthProvider } from './auth/AuthContext';
import { ToastProvider } from './components/Toast';

/** Everything the app needs from context. Must sit inside a router. */
export function AppProviders({ api, children }: { api: Api; children: ReactNode }) {
  return (
    <ApiProvider api={api}>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </ApiProvider>
  );
}
