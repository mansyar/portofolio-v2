import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PixelCompanion } from "../PixelCompanion";

const SPEECH_LINES = [
  "hello, world.",
  "$ whoami",
  "uptime: delighted to meet you",
  "ready when you are.",
  "$ ls feelings",
  "no bugs found. today.",
] as const;

describe("PixelCompanion", () => {
  it("renders a button with the Phase 1 accessible name containing the sprite span", () => {
    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button).toBeInTheDocument();
    expect(button.classList.contains("pixel-companion")).toBe(true);

    const sprite = button.querySelector(".pixel-companion__sprite");
    expect(sprite).not.toBeNull();
    expect(sprite).toHaveAttribute("aria-hidden", "true");
  });

  it("wraps the bubble and sprite in the single wrapper the hop animates", () => {
    const { container } = render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    const wrapper = container.querySelector(".pixel-companion__wrapper");

    expect(wrapper).not.toBeNull();
    expect(wrapper?.parentElement).toBe(button);
    expect(wrapper?.querySelector(".pixel-companion__bubble")).toBeInTheDocument();
    expect(wrapper?.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
    // Bubble first, sprite last: the hop lifts the pair as rendered.
    expect(wrapper?.firstElementChild).toHaveClass("pixel-companion__bubble");
    expect(wrapper?.lastElementChild).toHaveClass("pixel-companion__sprite");
  });

  it("exposes the idle/walk animation hooks the CSS timelines attach to", () => {
    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button).toHaveClass("pixel-companion");
    expect(button.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
    expect(button.querySelector(".pixel-companion__bubble")).toBeInTheDocument();
    expect(button.querySelector(".pixel-companion__bubble")).toHaveAttribute("aria-live", "polite");
    expect(button).toHaveAttribute("data-state", "idle");
  });

  it("cycles speech lines on activation and wraps after the last line", () => {
    const { container } = render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    const bubble = container.querySelector(".pixel-companion__bubble");
    const wrapper = container.querySelector(".pixel-companion__wrapper");

    expect(bubble).not.toBeNull();
    expect(wrapper).not.toBeNull();
    expect(bubble?.textContent).toBe("");

    for (const line of SPEECH_LINES) {
      fireEvent.click(button);
      expect(bubble?.textContent).toBe(line);
      expect(button).toHaveAttribute("data-state", "speaking");
      // The hop hook is
      // `.pixel-companion[data-state="speaking"] .pixel-companion__wrapper`:
      // the state sits on the button and the wrapper stays inside it on
      // every activation. Repeated clicks keep `speaking`, so lines cycle
      // without the state toggling (and without a hop restart).
      expect(wrapper?.parentElement).toBe(button);
      expect(wrapper?.querySelector(".pixel-companion__bubble")).toBe(bubble);
    }

    fireEvent.click(button);
    expect(bubble?.textContent).toBe(SPEECH_LINES[0]);
    expect(button).toHaveAttribute("data-state", "speaking");
  });

  it("auto-hides the speech bubble back to idle after the display interval", () => {
    vi.useFakeTimers();
    try {
      render(<PixelCompanion />);

      const button = screen.getByRole("button", {
        name: "Say hello to the terminal robot",
      });

      fireEvent.click(button);
      expect(button).toHaveAttribute("data-state", "speaking");

      act(() => {
        vi.advanceTimersByTime(3200);
      });

      expect(button).toHaveAttribute("data-state", "idle");
    } finally {
      vi.useRealTimers();
    }
  });

  // jsdom cannot evaluate `@media (prefers-reduced-motion: reduce)`, and the
  // component has no JS matchMedia hook: reduced-motion behavior (animation:
  // none on the button walk track, the sprite timeline, the bob, and the
  // wrapper hop, leaving a static idle-1 frame) is verified by CSS
  // inspection in the Phase 2 evidence. This test pins the DOM hooks that
  // the reduced-motion block targets — including the wrapper the hop rule
  // and its reduced-motion override both select — and that speech still
  // works without any motion.
  it("keeps speech activation working through the reduced-motion DOM hooks", () => {
    const { container } = render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    const wrapper = button.querySelector(".pixel-companion__wrapper");
    const sprite = button.querySelector(".pixel-companion__sprite");
    const bubble = container.querySelector(".pixel-companion__bubble");

    expect(button).toHaveClass("pixel-companion");
    expect(wrapper).not.toBeNull();
    expect(sprite).toHaveClass("pixel-companion__sprite");
    expect(wrapper?.querySelector(".pixel-companion__sprite")).toBe(sprite);
    expect(wrapper?.querySelector(".pixel-companion__bubble")).toBe(bubble);

    fireEvent.click(button);

    expect(bubble?.textContent).toBe("hello, world.");
    expect(button).toHaveAttribute("data-state", "speaking");

    // Activation keeps working (and cycling) with every motion hook the
    // reduced-motion block disables; only the animation is removed.
    fireEvent.click(button);

    expect(bubble?.textContent).toBe("$ whoami");
    expect(button).toHaveAttribute("data-state", "speaking");
    expect(wrapper?.parentElement).toBe(button);
  });
});
