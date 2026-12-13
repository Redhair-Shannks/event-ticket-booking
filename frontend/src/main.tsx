import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ApiClient } from './api/client';
import { createApi } from './api/endpoints';
import App from './App';
import { AppProviders } from './AppProviders';
import { SESSION_EXPIRED_EVENT, tokenStore } from './auth/tokenStore';
import './index.css';

const api = createApi(
  new ApiClient({
    // Same-origin /api by default (proxied by Vite in development).
    baseUrl: import.meta.env.VITE_API_URL ?? '/api',
    getToken: tokenStore.get,
    onUnauthorized: () => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)),
  }),
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders api={api}>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
);
