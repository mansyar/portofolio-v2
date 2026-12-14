import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { Component, useEffect, useState, type ReactNode } from "react";

interface HomeSectionErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
  /**
   * When any key changes (shallow `Object.is` comparison), a tripped
   * boundary clears its error and remounts its children. Home sections pass
   * a revision counter from `useHomeSectionRecoveryKey` so a recovered query
   * replaces the empty fallback without a page remount.
   */
  resetKeys?: readonly unknown[];
}

interface HomeSectionErrorBoundaryState {
  hasError: boolean;
  prevResetKeys?: readonly unknown[];
}

/**
 * Subscribe to one query's cache entry and count its transitions to a
 * successful result with data. Convex recovery arrives as a cache push
 * (`setQueryData` from the subscription), which fires the cache `updated`
 * event; TanStack's `QueryErrorResetBoundary` alone cannot observe that,
 * because the unmounted suspense child is not there to call `reset()`.
 * Feeding the returned revision into the boundary's `resetKeys` resets the
 * boundary exactly when the section query has recovered.
 */
export function useHomeSectionRecoveryKey(queryKey: QueryKey): number {
  const queryClient = useQueryClient();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const cache = queryClient.getQueryCache();
    return cache.subscribe((event) => {
      const target = cache.find({ queryKey, exact: true });
      if (
        target !== undefined &&
        event.query.queryHash === target.queryHash &&
        event.query.state.status === "success" &&
        event.query.state.data !== undefined
      ) {
        setRevision((current) => current + 1);
      }
    });
  }, [queryClient, queryKey]);

  return revision;
}

/**
 * Per-section boundary for home suspense queries: a rejected query renders
 * the section's empty state instead of propagating to the route-level error
 * fallback, so the static shell (hero, header, footer, CTA) stays intact
 * when the backend is unreachable. Suspension still propagates to the
 * caller's `Suspense` boundary — only errors are caught here. When a
 * `resetKeys` entry changes, the boundary clears the error and remounts
 * the children, so a section whose query later recovers shows real data
 * instead of keeping the empty fallback for the mount's life.
 */
export class HomeSectionErrorBoundary extends Component<
  HomeSectionErrorBoundaryProps,
  HomeSectionErrorBoundaryState
> {
  state: HomeSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromProps(
    props: HomeSectionErrorBoundaryProps,
    state: HomeSectionErrorBoundaryState
  ): HomeSectionErrorBoundaryState | null {
    const resetKeys = props.resetKeys ?? [];
    const prevResetKeys = state.prevResetKeys;
    const changed =
      !prevResetKeys ||
      prevResetKeys.length !== resetKeys.length ||
      resetKeys.some((key, index) => !Object.is(key, prevResetKeys[index]));
    if (!changed) return null;
    return { hasError: false, prevResetKeys: resetKeys };
  }

  static getDerivedStateFromError(): Partial<HomeSectionErrorBoundaryState> {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
