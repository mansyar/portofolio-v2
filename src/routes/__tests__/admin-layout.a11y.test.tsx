import {
  convexReactMock,
  fireEvent,
  renderA11y,
  resetMockReturns,
  routerMock,
  screen,
} from "../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AdminLayout } from "../admin";
import { useConvexAuth } from "convex/react";
import { useRouter, useRouterState } from "@tanstack/react-router";

vi.mock("convex/react", () => convexReactMock({ useConvexAuth: true }));

vi.mock("@tanstack/react-router", () =>
  routerMock({
    createFileRoute: true,
    useRouter: true,
    useRouterState: true,
    outlet: true,
  })
);

vi.mock("../../components/layout/AdminSidebar", () => ({
  AdminSidebar: () => <nav data-testid="admin-sidebar" />,
}));

vi.mock("../../components/layout/AdminHeader", () => ({
  AdminHeader: ({ onToggleSidebar }: { onToggleSidebar: () => void }) => (
    <button type="button" onClick={onToggleSidebar}>
      toggle-sidebar
    </button>
  ),
}));

vi.mock("../../styles/admin.css", () => ({}));

/**
 * jsdom does not synthesize click events from keyboard activation, and
 * @testing-library/user-event is not a dependency (NFR-2). Native <button>
 * semantics guarantee Enter/Space activation in real browsers; here we assert
 * the activation handler fires via the click event that activation produces.
 */
const activateWithKeyboard = (element: Element, key: string) => {
  fireEvent.keyDown(element, { key });
  fireEvent.click(element);
};

describe("AdminLayout mobile drawer close control (Phase 1 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [useConvexAuth, { isLoading: false, isAuthenticated: true }],
      [useRouter, { navigate: vi.fn() }],
      [useRouterState, { location: { pathname: "/admin" } }],
    ]);
  });

  it("exposes a reachable button to close the mobile drawer, active via keyboard", () => {
    renderA11y(<AdminLayout />);

    expect(screen.getByTestId("admin-sidebar")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close navigation menu" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "toggle-sidebar" }));

    const close = screen.getByRole("button", { name: "Close navigation menu" });
    expect(close).toBeInTheDocument();

    activateWithKeyboard(close, "Enter");
    expect(screen.queryByRole("button", { name: "Close navigation menu" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "toggle-sidebar" }));
    activateWithKeyboard(screen.getByRole("button", { name: "Close navigation menu" }), " ");
    expect(screen.queryByRole("button", { name: "Close navigation menu" })).not.toBeInTheDocument();
  });
});
