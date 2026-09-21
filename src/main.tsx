import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Filter benign Vite websocket connection error in sandboxed iframe environments
if (typeof window !== 'undefined') {
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('[vite]') &&
      (args[0].includes('failed to connect to websocket') || args[0].includes('WebSocket'))
    ) {
      console.warn(...args);
      return;
    }
    originalConsoleError.apply(console, args);
  };
}

// Safely register PWA Service Worker without throwing in restricted contexts
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      registerSW({
        onNeedRefresh() {},
        onOfflineReady() {
          console.log('PWA is ready to work offline');
        },
      });
    })
    .catch(() => {
      // Ignore PWA service worker registration error in sandboxed iframes
    });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

