import {
  convexReactMock,
  renderA11y,
  resetMockReturns,
  routerMock,
  screen,
  useAuthMock,
} from "../../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AdminSidebar } from "../AdminSidebar";
import { useAuth } from "../../../hooks/use-auth";
import { useQuery } from "convex/react";

vi.mock("../../../hooks/use-auth", () => useAuthMock());

vi.mock("convex/react", () => convexReactMock({ useQuery: true }));

vi.mock("@tanstack/react-router", () => routerMock({ link: "simple" }));

describe("AdminSidebar navigation and sign-out control (Phase 6 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [useAuth, { signOut: vi.fn() }],
      [useQuery, undefined],
    ]);
  });

  it("resolves accessible names for the navigation links", () => {
    renderA11y(<AdminSidebar />);

    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Messages" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toBeInTheDocument();
  });

  it("keeps the sign-out control an explicit-typed button with a resolved name", () => {
    renderA11y(<AdminSidebar />);

    expect(screen.getByRole("button", { name: "Sign Out" })).toHaveAttribute("type", "button");
  });
});
