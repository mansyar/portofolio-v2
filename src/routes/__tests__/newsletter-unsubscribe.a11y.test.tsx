import { StrictMode } from "react";
import {
  convexReactMock,
  renderA11y,
  resetMockReturns,
  routerMock,
  screen,
  waitFor,
} from "../../test-utils/a11y-harness";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMutation } from "convex/react";
import { UnsubscribePage } from "../newsletter/unsubscribe";

vi.mock("@tanstack/react-router", () => routerMock({ createFileRoute: true }));

vi.mock("convex/react", () => convexReactMock({ useMutation: true }));

vi.mock("../../components/seo", () => ({
  Seo: () => null,
}));

describe("newsletter unsubscribe page", () => {
  const unsubscribe = vi.fn();

  beforeEach(() => {
    resetMockReturns([[useMutation, unsubscribe]]);
  });

  it("explains a link with no token instead of calling the mutation", () => {
    renderA11y(<UnsubscribePage />);

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/missing its token/i);
    expect(unsubscribe).not.toHaveBeenCalled();
  });

  it("unsubscribes once with the token and announces the result", async () => {
    unsubscribe.mockResolvedValue({ success: true, status: "unsubscribed" });

    renderA11y(
      <StrictMode>
        <UnsubscribePage token="token-abc" />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/you're unsubscribed/i);
    });
    // StrictMode runs the effect twice; the guard must keep this to one call.
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(unsubscribe).toHaveBeenCalledWith({ token: "token-abc" });
  });

  it("acts on a second token opened in the same tab", async () => {
    unsubscribe.mockResolvedValue({ success: true, status: "unsubscribed" });

    const { rerender } = renderA11y(<UnsubscribePage token="token-first" />);
    await waitFor(() => expect(unsubscribe).toHaveBeenCalledWith({ token: "token-first" }));

    // Same route, different search: a one-shot boolean guard would stop here.
    rerender(<UnsubscribePage token="token-second" />);

    await waitFor(() => expect(unsubscribe).toHaveBeenCalledWith({ token: "token-second" }));
    expect(unsubscribe).toHaveBeenCalledTimes(2);
  });

  it("reports a failure without claiming success", async () => {
    unsubscribe.mockRejectedValue(new Error("network"));

    renderA11y(<UnsubscribePage token="token-abc" />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/couldn't update/i);
    });
  });
});
