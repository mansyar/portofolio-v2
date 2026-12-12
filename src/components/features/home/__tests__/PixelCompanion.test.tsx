import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PixelCompanion, seasonForDate } from "../PixelCompanion";
import { installFakeTimers, restoreRealTimers } from "../../../../../vitest.fake-timers";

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

// The lost speech bubble is the component's polite live region; locating
// it by that accessibility contract keeps assertions on the visible speech
// text it announces.
function speechBubble(container: HTMLElement): HTMLElement | null {
  return container.querySelector('[aria-live="polite"]');
}

function renderLostCompanion() {
  const { container } = render(<PixelCompanion variant="lost" />);
  const button = screen.getByRole("button", {
    name: "Say hello to the lost terminal robot",
  });
  return {
    button,
    bubble: speechBubble(container),
  };
}

function renderCompanion() {
  render(<PixelCompanion />);
  const button = screen.getByRole("button", {
    name: "Say hello to the terminal robot",
  });
  return {
    button,
  };
}

describe("PixelCompanion", () => {
  afterEach(() => {
    restoreRealTimers();
  });

  it("renders a button with the Phase 1 accessible name and a decorative sprite", () => {
    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button).toBeInTheDocument();

    // The sprite is decorative: hidden from assistive technology and not
    // part of the button's accessible name asserted above.
    const sprite = button.querySelector('[aria-hidden="true"]');
    expect(sprite).not.toBeNull();
    expect(sprite).toHaveAttribute("aria-hidden", "true");
  });

  it("renders no panel or speech until activated", () => {
    const { container } = render(<PixelCompanion />);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(speechBubble(container)).toBeNull();
    expect(screen.queryByText(/human\./)).toBeNull();
  });

  it("starts closed, pointing at its panel", () => {
    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(screen.queryByRole("dialog")).toBeNull();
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
      installFakeTimers(localTimeAtHour(hour));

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
    installFakeTimers(localTimeAtHour(9));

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
    installFakeTimers(localTimeAtHour(9));

    const { button } = renderCompanion();

    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(button);
  });

  it("closes on Escape, returns focus to the trigger, and unmounts the panel", () => {
    installFakeTimers(localTimeAtHour(9));

    const { button } = renderCompanion();

    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(button);
  });

  it("resets the conversation on reopen: only the seed greeting, no stale history", () => {
    installFakeTimers(localTimeAtHour(9));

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
    // The sent question survives reopening only as the suggestion chip
    // carrying the same words; the user's own message bubble is gone.
    expect(screen.queryAllByText("show me his projects")).toHaveLength(1);
    expect(dialog).not.toHaveTextContent("thinking…");
    expect(screen.getByLabelText("Ask a question")).toHaveValue("");
  });

  // jsdom cannot evaluate `@media (prefers-reduced-motion: reduce)`, and the
  // component has no JS matchMedia hook: reduced-motion behavior (animation:
  // none on the button walk track, the sprite timeline, the bob, and the
  // wrapper hop, leaving a static idle-1 frame; the panel entrance likewise)
  // is a CSS-only concern. This test pins that the panel activation
  // lifecycle itself works independent of any motion hooks.
  it("keeps panel activation working independent of motion", () => {
    installFakeTimers(localTimeAtHour(9));

    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    fireEvent.click(button);

    expect(screen.getByRole("dialog")).toHaveTextContent("morning, human.");
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(button);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("treats the explicit hero variant exactly like the default", () => {
    render(<PixelCompanion variant="hero" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls");
  });

  it("renders the lost cameo as an interactive button with the lost label and a silent live bubble", () => {
    const { button, bubble } = renderLostCompanion();

    expect(button).toHaveAttribute("aria-label", "Say hello to the lost terminal robot");
    expect(button.getAttribute("aria-expanded")).toBeNull();
    expect(bubble).not.toBeNull();
    expect(bubble).toHaveAttribute("aria-live", "polite");
    expect(bubble?.textContent).toBe("");
    // Activation is covered by the speech-cycle tests below; the cameo
    // never opens a dialog.
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    [9, "morning, human."],
    [13, "afternoon, human."],
    [19, "evening, human."],
  ] as const)("greets a first lost activation at local hour %i with %s", (hour, greeting) => {
    installFakeTimers(localTimeAtHour(hour));

    const { button, bubble } = renderLostCompanion();

    fireEvent.click(button);
    expect(bubble?.textContent).toBe(greeting);
  });

  it("cycles the verbatim lost pool after the arrival greeting and wraps", () => {
    installFakeTimers(localTimeAtHour(9));

    const { button, bubble } = renderLostCompanion();

    expect(bubble?.textContent).toBe("");

    fireEvent.click(button);
    expect(bubble?.textContent).toBe("morning, human.");

    for (const line of LOST_SPEECH_LINES) {
      advanceTime(10000);
      fireEvent.click(button);
      expect(bubble?.textContent).toBe(line);
    }

    advanceTime(10000);
    fireEvent.click(button);
    expect(bubble?.textContent).toBe(LOST_SPEECH_LINES[0]);
  });

  it("escalates rapid lost activations with the shared RM-13 precedence and caps", () => {
    installFakeTimers(localTimeAtHour(9));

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
    installFakeTimers(localTimeAtHour(9));

    const first = render(<PixelCompanion variant="lost" />);
    const second = render(<PixelCompanion variant="lost" />);
    const buttons = screen.getAllByRole("button", {
      name: "Say hello to the lost terminal robot",
    });
    const firstBubble = speechBubble(first.container);
    const secondBubble = speechBubble(second.container);

    fireEvent.click(buttons[0] as HTMLElement);
    expect(firstBubble?.textContent).toBe("morning, human.");
    expect(secondBubble?.textContent).toBe("");

    fireEvent.click(buttons[1] as HTMLElement);
    expect(secondBubble?.textContent).toBe("morning, human.");
  });

  it("renders the footer cameo decoratively with no button, speech, or timers", () => {
    installFakeTimers();
    try {
      const { container } = render(<PixelCompanion variant="footer" />);

      // The decorative root is hidden from assistive technology and is not
      // interactive or exposed as an image.
      const mini = container.querySelector('[aria-hidden="true"]');
      expect(mini).not.toBeNull();
      expect(mini).toHaveAttribute("aria-hidden", "true");
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByRole("img")).toBeNull();
      expect(speechBubble(container)).toBeNull();

      advanceTime(60000);

      expect(speechBubble(container)).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByText(/human\./)).toBeNull();
    } finally {
      restoreRealTimers();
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
    restoreRealTimers();
  });

  it("lets an explicit eid palette override the resolved base palette in June", () => {
    installFakeTimers(new Date(2026, 5, 15, 9, 0, 0));

    render(<PixelCompanion palette="eid" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "eid");
  });

  it("lets an explicit base palette override the winter window in December", () => {
    installFakeTimers(new Date(2026, 11, 25, 9, 0, 0));

    render(<PixelCompanion palette="base" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "base");
  });

  it("resolves the winter palette from the mocked date when the prop is omitted", () => {
    installFakeTimers(new Date(2026, 11, 25, 9, 0, 0));

    render(<PixelCompanion />);

    const button = screen.getByRole("button", {
      name: "Say hello to the terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "winter");
  });

  it("threads an explicit ramadan palette onto the lost interactive root", () => {
    installFakeTimers(new Date(2026, 5, 15, 9, 0, 0));

    render(<PixelCompanion variant="lost" palette="ramadan" />);

    const button = screen.getByRole("button", {
      name: "Say hello to the lost terminal robot",
    });
    expect(button).toHaveAttribute("data-palette", "ramadan");
  });

  it("threads an explicit winter palette onto the decorative footer root", () => {
    const { container } = render(<PixelCompanion variant="footer" palette="winter" />);

    const mini = container.querySelector('[aria-hidden="true"]');
    expect(mini).toHaveAttribute("data-palette", "winter");
    expect(mini).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("resolves the eid palette from the mocked date on the footer root", () => {
    installFakeTimers(new Date(2027, 2, 21, 9, 0, 0));

    const { container } = render(<PixelCompanion variant="footer" />);

    const mini = container.querySelector('[aria-hidden="true"]');
    expect(mini).toHaveAttribute("data-palette", "eid");
  });
});
