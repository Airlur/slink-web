// src/lib/react-query.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Prevents unnecessary refetches
      retry: 2, // Retries failed queries twice
      staleTime: 1000 * 60 * 5, // Data is considered fresh for 5 minutes
    },
    mutations: {
      // Common mutation options can go here
    },
  },
});
