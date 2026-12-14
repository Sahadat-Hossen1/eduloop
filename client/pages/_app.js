import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReminderProvider } from '../components/ReminderProvider';
import '../styles/globals.css';

export default function App({ Component, pageProps }) {
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in unsupported environments
      });
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ReminderProvider>
        <Component {...pageProps} />
      </ReminderProvider>
    </QueryClientProvider>
  );
}
