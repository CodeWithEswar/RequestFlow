import { QueryClient } from "@tanstack/react-query";
import {
  DEFAULT_QUERY_CACHE,
  shouldRetryQuery,
} from "@/config/cache.config";

/**
 * Creates a QueryClient configured for cache-first, stale-while-revalidate
 * navigation with bounded retries and zero automatic mutation retries.
 */
export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_QUERY_CACHE.staleTime,
        gcTime: DEFAULT_QUERY_CACHE.gcTime,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * Returns a stable browser singleton QueryClient that survives normal route
 * transitions, while creating an isolated instance per server request.
 */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    return createAppQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = createAppQueryClient();
  }
  return browserQueryClient;
}
