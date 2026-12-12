import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PixelCompanion, seasonForDate } from "../PixelCompanion";

const SPEECH_LINES = [
  "hello, world.",
  "$ whoami",
  "uptime: delighted to meet you",
  "ready when you are.",
  "$ ls feelings",
  "no bugs found. today.",
] as const;

const LOST_SPEECH_LINES = [
  "404: robot not found.",
  "$ cd ../",
  "this page never existed.",
  "have you tried turning the page off and on?",
  "$ ls /home",
  "signal lost. try the button below.",
] as const;

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

// Local-time constructor so the mocked hour is the viewer's local hour in
// every timezone the suite runs under.
function localTimeAtHour(hour: number): Date {
  return new Date(2026, 0, 15, hour, 0, 0);
}

function advanceTime(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function renderLostCompanion() {
  const { container } = render(<PixelCompanion variant="lost" />);
  const button = screen.getByRole("button", {
    name: "Say hello to the lost terminal robot",
  });
  return {
    button,
    bubble: container.querySelector(".pixel-companion__bubble"),
    wrapper: container.querySelector(".pixel-companion__wrapper"),
  };
}

function renderCompanion() {
  const { container } = render(<PixelCompanion />);
  const button = screen.getByRole("button", {
    name: "Say hello to the terminal robot",
  });
  return {
    button,
    bubble: container.querySelector(".pixel-companion__bubble"),
    wrapper: container.querySelector(".pixel-companion__wrapper"),
  };
}

describe("PixelCompanion", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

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

  it.each([
    [9, "morning, human."],
    [13, "afternoon, human."],
    [19, "evening, human."],
  ] as const)("greets a first activation at local hour %i with %s", (hour, greeting) => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(hour));

    const { button, bubble } = renderCompanion();

    fireEvent.click(button);
    expect(bubble?.textContent).toBe(greeting);
    expect(button).toHaveAttribute("data-state", "speaking");
  });

  it("greets again after a 4h idle gap without consuming a generic line", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button, bubble } = renderCompanion();

    fireEvent.click(button);
    expect(bubble?.textContent).toBe("morning, human.");

    advanceTime(FOUR_HOURS_MS);
    fireEvent.click(button);
    // Exactly 4h later is 13:00 local: arrival again, now afternoon.
    expect(bubble?.textContent).toBe("afternoon, human.");

    advanceTime(10000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("hello, world.");
  });

  it("cycles spaced generic lines after the arrival greeting and wraps", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button, bubble, wrapper } = renderCompanion();

    expect(bubble).not.toBeNull();
    expect(wrapper).not.toBeNull();
    expect(bubble?.textContent).toBe("");

    // The first activation ever is the arrival greeting; it must not shift
    // the generic cycle below.
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("morning, human.");

    for (const line of SPEECH_LINES) {
      advanceTime(10000);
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

    advanceTime(10000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe(SPEECH_LINES[0]);
    expect(button).toHaveAttribute("data-state", "speaking");
  });

  it("escalates rapid activations, caps, and resets after a spaced gap", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button, bubble } = renderCompanion();

    fireEvent.click(button);
    expect(bubble?.textContent).toBe("morning, human.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("boop.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("boop boop.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("okay, that's enough boops.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("okay, that's enough boops.");

    // A ≥10s gap leaves the streak: the next generic line shows (the
    // greeting and escalations never advanced the generic index)...
    advanceTime(10000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("hello, world.");

    // ...and the following rapid activation restarts the escalation.
    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("boop.");
  });

  it("auto-hides the speech bubble back to idle after the display interval", () => {
    vi.useFakeTimers();
    try {
      const { button, bubble } = renderCompanion();

      fireEvent.click(button);
      expect(button).toHaveAttribute("data-state", "speaking");

      // A rapid re-activation swaps the line in place and restarts the
      // 3.2s hide timer, so the bubble outlives the first deadline.
      advanceTime(2000);
      fireEvent.click(button);
      expect(bubble?.textContent).toBe("boop.");
      expect(button).toHaveAttribute("data-state", "speaking");

      advanceTime(2000);
      expect(button).toHaveAttribute("data-state", "speaking");

      advanceTime(1200);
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
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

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

    expect(bubble?.textContent).toBe("morning, human.");
    expect(button).toHaveAttribute("data-state", "speaking");

    // Activation keeps working with every motion hook the reduced-motion
    // block disables; only the animation is removed. The clicks here are
    // sub-second apart, so the second one takes the rapid-streak path.
    fireEvent.click(button);

    expect(bubble?.textContent).toBe("boop.");
    expect(button).toHaveAttribute("data-state", "speaking");
    expect(wrapper?.parentElement).toBe(button);
  });

  it("treats the explicit hero variant exactly like the default", () => {
    render(<PixelCompanion variant="hero" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button.className).toBe("pixel-companion");
    expect(button).toHaveAttribute("data-state", "idle");
  });

  it("renders the lost cameo as a stationary interactive button with the lost label", () => {
    const { button, bubble, wrapper } = renderLostCompanion();

    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveClass("pixel-companion--lost");
    expect(button).toHaveClass("pixel-companion--stationary");
    expect(button).toHaveAttribute("data-state", "idle");
    expect(wrapper?.parentElement).toBe(button);
    expect(wrapper?.querySelector(".pixel-companion__bubble")).toBe(bubble);
    expect(bubble).toHaveAttribute("aria-live", "polite");
    expect(wrapper?.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
    expect(wrapper?.firstElementChild).toHaveClass("pixel-companion__bubble");
    expect(wrapper?.lastElementChild).toHaveClass("pixel-companion__sprite");
  });

  it.each([
    [9, "morning, human."],
    [13, "afternoon, human."],
    [19, "evening, human."],
  ] as const)("greets a first lost activation at local hour %i with %s", (hour, greeting) => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(hour));

    const { button, bubble } = renderLostCompanion();

    fireEvent.click(button);
    expect(bubble?.textContent).toBe(greeting);
    expect(button).toHaveAttribute("data-state", "speaking");
  });

  it("cycles the verbatim lost pool after the arrival greeting and wraps", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button, bubble } = renderLostCompanion();

    expect(bubble?.textContent).toBe("");

    fireEvent.click(button);
    expect(bubble?.textContent).toBe("morning, human.");

    for (const line of LOST_SPEECH_LINES) {
      advanceTime(10000);
      fireEvent.click(button);
      expect(bubble?.textContent).toBe(line);
      expect(button).toHaveAttribute("data-state", "speaking");
    }

    advanceTime(10000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe(LOST_SPEECH_LINES[0]);
  });

  it("escalates rapid lost activations with the shared RM-13 precedence and caps", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button, bubble } = renderLostCompanion();

    fireEvent.click(button);
    expect(bubble?.textContent).toBe("morning, human.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("boop.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("boop boop.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("okay, that's enough boops.");

    advanceTime(1000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe("okay, that's enough boops.");

    advanceTime(10000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe(LOST_SPEECH_LINES[0]);
  });

  it("keeps lost speech state per instance", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const first = render(<PixelCompanion variant="lost" />);
    const second = render(<PixelCompanion variant="lost" />);
    const buttons = screen.getAllByRole("button", {
      name: "Say hello to the lost terminal robot",
    });
    const firstBubble = first.container.querySelector(".pixel-companion__bubble");
    const secondBubble = second.container.querySelector(".pixel-companion__bubble");

    fireEvent.click(buttons[0] as HTMLElement);
    expect(firstBubble?.textContent).toBe("morning, human.");
    expect(secondBubble?.textContent).toBe("");

    fireEvent.click(buttons[1] as HTMLElement);
    expect(secondBubble?.textContent).toBe("morning, human.");
  });

  it("renders the footer cameo decoratively with no button, bubble, or timers", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<PixelCompanion variant="footer" />);

      const mini = container.querySelector(".pixel-companion--footer");

      expect(mini).not.toBeNull();
      expect(mini?.tagName).toBe("SPAN");
      expect(mini).toHaveAttribute("aria-hidden", "true");
      expect(mini?.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
      expect(mini?.querySelector(".pixel-companion__bubble")).toBeNull();
      expect(mini?.querySelector("button")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByRole("img")).toBeNull();

      advanceTime(60000);

      expect(container.querySelector(".pixel-companion__bubble")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
      expect(container.querySelector(".pixel-companion--footer")).toBe(mini);
    } finally {
      vi.useRealTimers();
    }
  });
});

// Seasonal palettes (20261212-add-seasonal-palette-variants): pure resolver
// boundaries use local-time constructors at noon so the asserted local date
// is the same in every timezone the suite runs under.
describe("seasonForDate", () => {
  it.each([
    ["Dec 25", new Date(2026, 11, 25, 12), "winter"],
    ["Jan 15", new Date(2026, 0, 15, 12), "winter"],
    ["Jan 16", new Date(2026, 0, 16, 12), "base"],
    ["Dec 1", new Date(2026, 11, 1, 12), "winter"],
    ["Nov 30", new Date(2026, 10, 30, 12), "base"],
    ["Feb 17, 2027", new Date(2027, 1, 17, 12), "base"],
    ["Feb 18, 2027", new Date(2027, 1, 18, 12), "ramadan"],
    ["Mar 19, 2027", new Date(2027, 2, 19, 12), "ramadan"],
    ["Mar 20, 2027", new Date(2027, 2, 20, 12), "eid"],
    ["Mar 24, 2027", new Date(2027, 2, 24, 12), "eid"],
    ["Mar 25, 2027", new Date(2027, 2, 25, 12), "base"],
    ["Jun 15", new Date(2026, 5, 15, 12), "base"],
    ["Feb 18, 2026 (outside the 2027 window)", new Date(2026, 1, 18, 12), "base"],
  ] as const)("resolves %s to %s", (_label, date, expected) => {
    expect(seasonForDate(date)).toBe(expected);
  });
});

describe("PixelCompanion seasonal palette", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lets an explicit eid palette override the resolved base palette in June", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 9, 0, 0));

    render(<PixelCompanion palette="eid" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "eid");
  });

  it("lets an explicit base palette override the winter window in December", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 9, 0, 0));

    render(<PixelCompanion palette="base" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "base");
  });

  it("resolves the winter palette from the mocked date when the prop is omitted", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 9, 0, 0));

    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "winter");
  });

  it("threads an explicit ramadan palette onto the lost interactive root", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 9, 0, 0));

    render(<PixelCompanion variant="lost" palette="ramadan" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the lost terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "ramadan");
    expect(button).toHaveClass("pixel-companion--lost");
  });

  it("threads an explicit winter palette onto the decorative footer root", () => {
    const { container } = render(<PixelCompanion variant="footer" palette="winter" />);

    const mini = container.querySelector(".pixel-companion--footer");
    expect(mini).toHaveAttribute("data-palette", "winter");
    expect(mini).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("resolves the eid palette from the mocked date on the footer root", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 2, 21, 9, 0, 0));

    const { container } = render(<PixelCompanion variant="footer" />);

    const mini = container.querySelector(".pixel-companion--footer");
    expect(mini).toHaveAttribute("data-palette", "eid");
  });
});
