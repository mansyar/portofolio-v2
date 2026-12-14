import { Component, type ReactNode } from "react";

interface HomeSectionErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface HomeSectionErrorBoundaryState {
  hasError: boolean;
}

/**
 * Per-section boundary for home suspense queries: a rejected query renders
 * the section's empty state instead of propagating to the route-level error
 * fallback, so the static shell (hero, header, footer, CTA) stays intact
 * when the backend is unreachable. Suspension still propagates to the
 * caller's `Suspense` boundary — only errors are caught here.
 */
export class HomeSectionErrorBoundary extends Component<
  HomeSectionErrorBoundaryProps,
  HomeSectionErrorBoundaryState
> {
  state: HomeSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): HomeSectionErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
