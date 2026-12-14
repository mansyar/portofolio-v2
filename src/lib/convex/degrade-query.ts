import type { QueryClient, QueryKey, UseQueryOptions } from "@tanstack/react-query";

/** Result of a degraded query load: real data, or the fallback flagged degraded. */
export interface DegradedQueryResult<TData> {
  data: TData;
  degraded: boolean;
}

/**
 * Run `ensureQueryData` for a public loader, resolving with fallback data
 * instead of rejecting when the underlying query fails (unreachable backend,
 * HTTP 500, timeout — all degrade identically).
 *
 * On failure the fallback is seeded into the query cache under the query's
 * key, so components reading the same key with `useSuspenseQuery` render
 * their empty state from cache instead of refetching and throwing to the
 * route error boundary. This is per-query: `staleTime: Infinity` on the
 * router's query client keeps the seeded fallback until a remount/retry,
 * matching how successfully prefetched data is treated.
 *
 * `retry` is forced to `false`, overriding any caller-supplied value:
 * loaders must degrade promptly instead of burning TanStack's default retry
 * backoff (~1s+2s+4s) before the fallback is seeded — with an unreachable
 * backend that delay alone can exceed UI/e2e timeouts. The happy path is
 * unchanged: a successful first attempt returns real data exactly as before.
 *
 * On success the real query result is returned with `degraded: false`, so
 * callers can distinguish "the backend says there is no such record" from
 * "the backend could not be reached" (used by the slug loaders).
 */
export async function degradeQuery<TData, TQueryKey extends QueryKey>(
  queryClient: QueryClient,
  options: UseQueryOptions<TData, Error, TData, TQueryKey>,
  fallback: TData
): Promise<DegradedQueryResult<TData>> {
  try {
    const data = await queryClient.ensureQueryData({ ...options, retry: false });
    return { data, degraded: false };
  } catch {
    queryClient.setQueryData<TData>(options.queryKey, fallback);
    return { data: fallback, degraded: true };
  }
}
