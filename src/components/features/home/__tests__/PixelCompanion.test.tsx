import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PixelCompanion, seasonForDate } from "../PixelCompanion";

// The hero panel loads live queries lazily on open; hero tests below only
// pin the open/close lifecycle, so every query stays pending here (the
// dedicated CompanionChatPanel tests mock settled snapshots per query).
vi.mock("convex/react", () => ({ useQuery: () => undefined }));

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

  it("keeps only the sprite in the wrapper and renders no hero bubble", () => {
    const { container } = render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    const wrapper = container.querySelector(".pixel-companion__wrapper");

    expect(wrapper).not.toBeNull();
    expect(wrapper?.parentElement).toBe(button);
    expect(wrapper?.querySelector(".pixel-companion__bubble")).toBeNull();
    expect(wrapper?.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
    expect(wrapper?.firstElementChild).toHaveClass("pixel-companion__sprite");
    expect(wrapper?.lastElementChild).toHaveClass("pixel-companion__sprite");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("exposes the idle/walk animation hooks the CSS timelines attach to", () => {
    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button).toHaveClass("pixel-companion");
    expect(button.querySelector(".pixel-companion__sprite")).toBeInTheDocument();
    expect(button.querySelector(".pixel-companion__bubble")).toBeNull();
    expect(button).toHaveAttribute("data-state", "idle");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button.getAttribute("aria-controls")).toBeTruthy();
  });

  it.each([
    [9, "morning, human."],
    [13, "afternoon, human."],
    [19, "evening, human."],
  ] as const)(
    "seeds the panel with the arrival greeting at local hour %i: %s",
    (hour, greeting) => {
      vi.useFakeTimers();
      vi.setSystemTime(localTimeAtHour(hour));

      const { button } = renderCompanion();

      fireEvent.click(button);

      const dialog = screen.getByRole("dialog", { name: "$ ask-the-robot" });
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveTextContent(greeting);
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(button).toHaveAttribute("aria-controls", dialog.id);
      expect(document.activeElement).toBe(screen.getByLabelText("Ask a question"));
    }
  );

  it("reseeds the greeting from the current hour on every open", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button } = renderCompanion();

    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toHaveTextContent("morning, human.");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    advanceTime(FOUR_HOURS_MS);
    fireEvent.click(button);
    // Exactly 4h later is 13:00 local: the fresh seed is now afternoon.
    expect(screen.getByRole("dialog")).toHaveTextContent("afternoon, human.");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("morning, human.");
  });

  it("toggles the panel closed on a second activation and returns focus", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button, wrapper } = renderCompanion();

    expect(wrapper?.parentElement).toBe(button);
    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(button);
  });

  it("closes on Escape, returns focus to the trigger, and unmounts the panel", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button } = renderCompanion();

    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(button);
  });

  it("resets the conversation on reopen: only the seed greeting, no stale history", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { button } = renderCompanion();

    fireEvent.click(button);
    const input = screen.getByLabelText("Ask a question");
    fireEvent.change(input, { target: { value: "show me his projects" } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("show me his projects");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(button);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("morning, human.");
    expect(dialog.querySelectorAll(".companion-chat__bubble--user")).toHaveLength(0);
    expect(dialog).not.toHaveTextContent("thinking…");
    expect(screen.getByLabelText("Ask a question")).toHaveValue("");
  });

  // jsdom cannot evaluate `@media (prefers-reduced-motion: reduce)`, and the
  // component has no JS matchMedia hook: reduced-motion behavior (animation:
  // none on the button walk track, the sprite timeline, the bob, and the
  // wrapper hop, leaving a static idle-1 frame; the panel entrance likewise)
  // is verified by CSS inspection in the Phase 2 evidence. This test pins the
  // DOM hooks the reduced-motion blocks target and that panel activation
  // still works without any motion.
  it("keeps panel activation working through the reduced-motion DOM hooks", () => {
    vi.useFakeTimers();
    vi.setSystemTime(localTimeAtHour(9));

    const { container } = render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    const wrapper = button.querySelector(".pixel-companion__wrapper");
    const sprite = button.querySelector(".pixel-companion__sprite");

    expect(button).toHaveClass("pixel-companion");
    expect(wrapper).not.toBeNull();
    expect(sprite).toHaveClass("pixel-companion__sprite");
    expect(wrapper?.querySelector(".pixel-companion__sprite")).toBe(sprite);
    expect(container.querySelector(".pixel-companion__bubble")).toBeNull();

    fireEvent.click(button);

    expect(screen.getByRole("dialog")).toHaveTextContent("morning, human.");
    expect(button).toHaveAttribute("aria-expanded", "true");

    // Activation keeps working with every motion hook the reduced-motion
    // blocks disable; only the animation is removed.
    fireEvent.click(button);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(wrapper?.parentElement).toBe(button);
  });

  it("treats the explicit hero variant exactly like the default", () => {
    render(<PixelCompanion variant="hero" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button.className).toBe("pixel-companion");
    expect(button).toHaveAttribute("data-state", "idle");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls");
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
