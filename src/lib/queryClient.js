// src/lib/queryClient.js
// Enterprise TanStack Query Configuration
// Provides centralized defaults and cache lifetime management across the entire application.

import { QueryClient } from '@tanstack/react-query'
import { getHomepage } from '../api/homepageApi'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,           // 5 minutes: Serve cache instantly without background hits
      gcTime: 30 * 60 * 1000,             // 30 minutes: Retain cache in memory across unmounts for instant 0ms render
      retry: (failureCount, error) => {
        const status = error?.response?.status
        // Never retry client/auth/validation/rate-limit errors (4xx except 408 Request Timeout)
        if (status && status >= 400 && status < 500 && status !== 408) {
          return false
        }
        return failureCount < 1
      },
      refetchOnWindowFocus: false,        // Prevents unnecessary background re-fetches on tab focus
      refetchOnReconnect: true,           // Automatically revalidates when internet recovers
      refetchOnMount: true,               // Serve fresh cache within staleTime (0 hits), but refetch on mount if invalidated/stale
      // NOTE: Do NOT set placeholderData: keepPreviousData globally — detail/edit pages must never
      // flash or hydrate stale data from a previous entity ID. Paginated lists opt in locally.
    },
    mutations: {
      retry: 0,                          // Prevents duplicate mutation execution on failure
    },
  },
})

// Prefetch homepage data to make first load or navigation instant
export const prefetchHomepage = () => {
  queryClient.prefetchQuery({
    queryKey: ['homepage'],
    queryFn: async () => {
      const res = await getHomepage()
      return res.data
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export default queryClient
