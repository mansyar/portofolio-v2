import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Footer } from "../Footer";

// Footer renders NewsletterForm, which reads site settings; no Convex
// client is present in tests.
vi.mock("convex/react", () => ({
  useQuery: () => undefined,
}));

describe("Footer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("places a decorative footer companion mini adjacent to the status line", () => {
    const { container } = render(<Footer />);

    const mini = container.querySelector(".pixel-companion--footer");

    expect(mini).not.toBeNull();
    expect(mini).toHaveAttribute("aria-hidden", "true");
    expect(mini?.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
    expect(mini?.querySelector(".pixel-companion__bubble")).toBeNull();
    expect(mini?.querySelector("button")).toBeNull();
    expect(container.querySelector(".footer__status")?.contains(mini)).toBe(true);
    expect(screen.getByText("System Online")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Say hello to the terminal robot" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Say hello to the lost terminal robot" })
    ).toBeNull();
  });

  it("keeps the footer mini decorative as time passes, with no speech ever appearing", () => {
    vi.useFakeTimers();

    const { container } = render(<Footer />);
    const mini = container.querySelector(".pixel-companion--footer");

    act(() => {
      vi.advanceTimersByTime(60000);
    });

    expect(container.querySelector(".pixel-companion--footer")).toBe(mini);
    expect(mini).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".pixel-companion__bubble")).toBeNull();
    expect(screen.queryByRole("button", { name: /terminal robot/i })).toBeNull();
  });
});
