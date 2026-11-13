import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ThemeProvider } from './theme';
import { Toaster } from '@/components/ui/toaster';
import { setApiErrorHandler } from '@/lib/api';
import { toast } from '@/components/ui/use-toast';

/**
 * Top-level app providers:
 *  - React Query (data fetching cache)
 *  - Theme (dark mode)
 *  - Toaster (notifications)
 *
 * WHY the query client is created at module scope with a factory call: avoids
 * recreating on every render while allowing per-mount customization in tests
 * if needed.
 */
function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // WHY: 30s stale time balances UX (data feels current) against API load for a government portal.
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

const queryClient = makeQueryClient();

export function Providers({ children }: { children: React.ReactNode }): JSX.Element {
  // Hook API error handler into the toast system once mounted.
  React.useEffect(() => {
    setApiErrorHandler((message) => {
      toast({ title: 'Error', description: message, variant: 'destructive' });
    });
    return () => setApiErrorHandler(null);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {children}
        <Toaster />
        {import.meta.env.DEV ? <ReactQueryDevtools initialIsOpen={false} /> : null}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
