import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { vi } from "vitest";

export { fireEvent, screen, waitFor, within } from "@testing-library/react";

/**
 * Shared scaffolding for the `*.a11y.test.tsx` suites.
 *
 * No suite constructs a real ConvexClient, ConvexProvider, QueryClient, or
 * router: every suite mocks at the module boundary, so the shared surface is
 * the mock factories below plus the render/mocking helpers. `vi.mock` calls
 * themselves stay in each suite file (Vitest hoists them, so they must live
 * where they apply); the factories they return are defined here, composable
 * via options. Suites without a local module mock keep the partial mocks from
 * `vitest.setup.tsx`, which this module composes with rather than replaces.
 *
 * Suite-local stubs that are not Convex/router/provider scaffolding (a sonner
 * stub, the generated `api` object, an empty CSS module, a stubbed child
 * component) intentionally stay in their suite file.
 */

/** The one mock control a suite needs: setting a mocked hook's return value. */
export interface MockReturnControl {
  mockReturnValue: (value: unknown) => void;
}

/**
 * Narrow a `vi.mock`-swapped hook to {@link MockReturnControl}.
 *
 * as-cast justified: `vi.mock` replaces the hook with an untyped `vi.fn()`,
 * structurally incompatible with the hook's signature. Containing that single
 * cast here keeps it out of every suite file.
 */
export function asMock(fn: unknown): MockReturnControl {
  return fn as MockReturnControl;
}

/**
 * The `beforeEach` every mocked suite repeated: clear all mocks, then stub
 * each hook's return value. `vi.clearAllMocks` keeps factory implementations
 * (for example the toast-mutation stub), matching the previous per-suite code.
 */
export function resetMockReturns(
  stubs: ReadonlyArray<readonly [unknown, unknown]>
): void {
  vi.clearAllMocks();
  for (const [fn, value] of stubs) {
    asMock(fn).mockReturnValue(value);
  }
}

/** Render pass-through with the Testing Library options kept available. */
export function renderA11y(ui: ReactElement, options?: RenderOptions): RenderResult {
  return render(ui, options);
}

/** Anchor stand-in for TanStack `Link`: keeps `href`, drops every other prop. */
export function MockLink({ children, to }: { children: ReactNode; to: string }) {
  return <a href={to}>{children}</a>;
}

export interface MockForwardingLinkProps {
  children: ReactNode;
  to: string;
  className?: string;
  "aria-current"?: "page" | undefined;
}

/**
 * Anchor stand-in that forwards class and ARIA props, so suites asserting a
 * link's declared target size / focus ring read the real values instead of
 * the empty strings the simple stand-in would produce.
 */
export function MockForwardingLink({ children, to, ...rest }: MockForwardingLinkProps) {
  return (
    <a href={to} {...rest}>
      {children}
    </a>
  );
}

/** Stand-in for the router `Outlet` in layout suites. */
export function MockOutlet() {
  return <div data-testid="outlet" />;
}

export interface ConvexReactMockOptions {
  useQuery?: boolean;
  useMutation?: boolean;
  useAction?: boolean;
  useConvexAuth?: boolean;
}

/** Factory for `vi.mock("convex/react", ...)` returning only the hooks asked for. */
export function convexReactMock(
  options: ConvexReactMockOptions = {}
): Record<string, unknown> {
  const mock: Record<string, unknown> = {};
  if (options.useQuery) mock.useQuery = vi.fn();
  if (options.useMutation) mock.useMutation = vi.fn();
  if (options.useAction) mock.useAction = vi.fn();
  if (options.useConvexAuth) mock.useConvexAuth = vi.fn();
  return mock;
}

export interface RouterMockOptions {
  createFileRoute?: boolean;
  link?: "simple" | "forwarding";
  outlet?: boolean;
  useLocation?: boolean;
  useRouter?: boolean;
  useRouterState?: boolean;
}

/** Factory for `vi.mock("@tanstack/react-router", ...)` returning only what was asked for. */
export function routerMock(options: RouterMockOptions = {}): Record<string, unknown> {
  const mock: Record<string, unknown> = {};
  if (options.createFileRoute) {
    mock.createFileRoute = () => (routeOptions: unknown) => routeOptions;
  }
  if (options.link === "simple") mock.Link = MockLink;
  if (options.link === "forwarding") mock.Link = MockForwardingLink;
  if (options.outlet) mock.Outlet = MockOutlet;
  if (options.useLocation) mock.useLocation = vi.fn(() => ({ pathname: "/" }));
  if (options.useRouter) mock.useRouter = vi.fn();
  if (options.useRouterState) mock.useRouterState = vi.fn();
  return mock;
}

/** Factory for `vi.mock(".../hooks/use-auth", ...)` in layout/login suites. */
export function useAuthMock(): Record<string, unknown> {
  return { useAuth: vi.fn() };
}

/** Factory for `vi.mock(".../hooks/use-toast-mutation", ...)` in form suites. */
export function useToastMutationMock(): Record<string, unknown> {
  return {
    useToastMutation: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  };
}

/**
 * Read the component off a mocked `createFileRoute` result for rendering.
 *
 * as-cast justified: TanStack's `createFileRoute()` return type does not
 * expose `.component`; the mocked route options object carries it through.
 */
export function routeComponent(route: unknown): ComponentType {
  return (route as { component: ComponentType }).component;
}
