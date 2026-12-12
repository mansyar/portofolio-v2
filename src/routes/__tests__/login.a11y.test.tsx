import {
  renderA11y,
  resetMockReturns,
  routerMock,
  screen,
  useAuthMock,
} from "../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AdminLogin } from "../admin/login";
import { useAuth } from "../../hooks/use-auth";
import { useRouter } from "@tanstack/react-router";

vi.mock("../../hooks/use-auth", () => useAuthMock());

vi.mock("@tanstack/react-router", () => routerMock({ createFileRoute: true, useRouter: true }));

vi.mock("../../styles/admin.css", () => ({}));

describe("AdminLogin (Phase 1 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [
        useAuth,
        {
          signIn: vi.fn().mockResolvedValue(undefined),
          isAuthenticated: false,
          isLoading: false,
        },
      ],
      [useRouter, { navigate: vi.fn() }],
    ]);
  });

  it("renders the email input reachable by role and visible label", () => {
    renderA11y(<AdminLogin />);

    const emailInput = screen.getByRole("textbox");
    expect(emailInput).toHaveAttribute("type", "email");
    expect(screen.getByPlaceholderText("admin@ansyar.dev")).toBe(emailInput);
    // FR-2: the visible labels are programmatically associated with the
    // inputs (htmlFor/id, landed in Phase 2).
    expect(screen.getByLabelText("Email")).toBe(emailInput);
  });

  it("associates the password field with its visible label (FR-2)", () => {
    renderA11y(<AdminLogin />);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("does not autofocus the email input on mount (FR-6)", () => {
    renderA11y(<AdminLogin />);

    expect(screen.getByRole("textbox")).not.toHaveFocus();
  });
});
