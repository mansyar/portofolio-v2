import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../use-auth";

const mocks = vi.hoisted(() => ({
  useConvexAuth: vi.fn(),
  useAuthActions: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useConvexAuth: mocks.useConvexAuth,
}));

vi.mock("@convex-dev/auth/react", () => ({
  useAuthActions: mocks.useAuthActions,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAuthActions.mockReturnValue({
    signIn: mocks.signIn,
    signOut: mocks.signOut,
  });
});

describe("useAuth", () => {
  it("reports loading and unauthenticated while auth resolves", () => {
    mocks.useConvexAuth.mockReturnValue({ isLoading: true, isAuthenticated: false });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.isAuthenticated).toBe(false);
    expect(mocks.useConvexAuth).toHaveBeenCalledTimes(1);
    expect(mocks.useAuthActions).toHaveBeenCalledTimes(1);
  });

  it("reports authenticated once loading finishes", () => {
    mocks.useConvexAuth.mockReturnValue({ isLoading: false, isAuthenticated: true });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("reports unauthenticated once loading finishes", () => {
    mocks.useConvexAuth.mockReturnValue({ isLoading: false, isAuthenticated: false });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("passes isLoading and isAuthenticated through independently", () => {
    mocks.useConvexAuth.mockReturnValue({ isLoading: true, isAuthenticated: true });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("returns the exact signIn and signOut functions from useAuthActions", () => {
    mocks.useConvexAuth.mockReturnValue({ isLoading: false, isAuthenticated: true });

    const { result } = renderHook(() => useAuth());

    expect(result.current.signIn).toBe(mocks.signIn);
    expect(result.current.signOut).toBe(mocks.signOut);
  });

  it("reflects updated auth state on rerender", () => {
    mocks.useConvexAuth.mockReturnValue({ isLoading: true, isAuthenticated: false });
    const { result, rerender } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.isAuthenticated).toBe(false);

    mocks.useConvexAuth.mockReturnValue({ isLoading: false, isAuthenticated: true });
    rerender();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.signIn).toBe(mocks.signIn);
    expect(result.current.signOut).toBe(mocks.signOut);
  });
});
