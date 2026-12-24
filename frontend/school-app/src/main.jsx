import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ToastProvider } from './lib/session.jsx';
import './index.css';

if (localStorage.getItem('theme') === 'dark') document.documentElement.classList.add('dark');
const client = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: (n, e) => n < 2 && !(e.status >= 400 && e.status < 500) } } });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={client}><ToastProvider><App /></ToastProvider></QueryClientProvider>
  </StrictMode>,
);
