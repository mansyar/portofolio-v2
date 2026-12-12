import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TypingEffect } from "../typing-effect";

function mockPrefersReducedMotion(reduced: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    }))
  );
}

// The render container holds only this component, so its visible text is
// the typed portion plus the trailing cursor character when one is shown.
function visibleText(container: HTMLElement): string {
  return container.textContent ?? "";
}

function typedText(container: HTMLElement): string {
  const text = visibleText(container);
  return text.endsWith("_") ? text.slice(0, -1) : text;
}

function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe("TypingEffect", () => {
  beforeEach(() => {
    mockPrefersReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe("single-text mode (backward compatible)", () => {
    it("renders the full text with its cursor", () => {
      const { container } = render(<TypingEffect text="Hello" speed={50} startDelay={200} />);

      expect(typedText(container)).toBe("Hello");
      expect(visibleText(container)).toBe("Hello_");
    });

    it("does not change over time", () => {
      vi.useFakeTimers();
      const { container } = render(<TypingEffect text="Hello" speed={50} />);

      advance(10_000);
      expect(typedText(container)).toBe("Hello");
    });

    it("treats a single-entry phrases array as single-text mode", () => {
      vi.useFakeTimers();
      const { container } = render(<TypingEffect text="Fallback" phrases={["Only"]} speed={50} />);

      expect(typedText(container)).toBe("Only");
      expect(visibleText(container)).toBe("Only_");

      advance(10_000);
      expect(typedText(container)).toBe("Only");
    });

    it("falls back to text when phrases is empty", () => {
      const { container } = render(<TypingEffect text="Fallback" phrases={[]} speed={50} />);

      expect(typedText(container)).toBe("Fallback");
      expect(visibleText(container)).toBe("Fallback_");
    });
  });

  describe("loop mode", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    function renderLoop() {
      return render(
        <TypingEffect
          text="ab"
          phrases={["ab", "cde"]}
          speed={100}
          startDelay={200}
          pauseMs={1000}
          eraseSpeed={50}
        />
      );
    }

    it("types characters at speed after startDelay", () => {
      const { container } = renderLoop();

      expect(typedText(container)).toBe("");

      advance(200);
      expect(typedText(container)).toBe("");

      advance(99);
      expect(typedText(container)).toBe("");

      advance(1);
      expect(typedText(container)).toBe("a");

      advance(100);
      expect(typedText(container)).toBe("ab");
    });

    it("holds for pauseMs, then erases at eraseSpeed", () => {
      const { container } = renderLoop();

      advance(400);
      expect(typedText(container)).toBe("ab");

      advance(999);
      expect(typedText(container)).toBe("ab");

      advance(1);
      expect(typedText(container)).toBe("ab");

      advance(49);
      expect(typedText(container)).toBe("ab");

      advance(1);
      expect(typedText(container)).toBe("a");

      advance(50);
      expect(typedText(container)).toBe("");
    });

    it("advances to the next phrase and wraps to the first", () => {
      const { container } = renderLoop();

      advance(400);
      expect(typedText(container)).toBe("ab");

      // Pause (1000) + erase of two chars (2 x 50) empties the line.
      advance(1100);
      expect(typedText(container)).toBe("");

      advance(100);
      expect(typedText(container)).toBe("c");

      advance(200);
      expect(typedText(container)).toBe("cde");

      // Pause (1000) + erase of three chars (3 x 50) empties the line.
      advance(1150);
      expect(typedText(container)).toBe("");

      advance(100);
      expect(typedText(container)).toBe("a");
    });

    it("uses the default pause and erase speed when props are omitted", () => {
      const { container } = render(<TypingEffect text="ab" phrases={["ab", "cd"]} speed={100} />);

      advance(200);
      expect(typedText(container)).toBe("ab");

      advance(1999);
      expect(typedText(container)).toBe("ab");

      advance(1);
      advance(34);
      expect(typedText(container)).toBe("ab");

      advance(1);
      expect(typedText(container)).toBe("a");
    });

    it("shows the cursor and types the longest phrase in full", () => {
      const { container } = render(
        <TypingEffect
          text="Al"
          phrases={["Al", "Longest", "Mid"]}
          speed={100}
          pauseMs={1000}
          eraseSpeed={50}
        />
      );

      expect(visibleText(container)).toBe("_");

      advance(2000);
      expect(typedText(container)).toBe("Longest");
      expect(visibleText(container)).toBe("Longest_");
    });

    it("continues mid-cycle when rerendered with a fresh array of identical phrases", () => {
      const { container, rerender } = render(
        <TypingEffect
          phrases={["ab", "cde"]}
          speed={100}
          startDelay={200}
          pauseMs={1000}
          eraseSpeed={50}
        />
      );

      advance(300);
      expect(typedText(container)).toBe("a");

      // A new array identity with identical contents (as inline route
      // literals produce on every parent render) must not restart the loop.
      rerender(
        <TypingEffect
          phrases={["ab", "cde"]}
          speed={100}
          startDelay={200}
          pauseMs={1000}
          eraseSpeed={50}
        />
      );

      advance(100);
      expect(typedText(container)).toBe("ab");
    });

    it("cleans up timers on unmount and restarts cleanly on remount", () => {
      const first = renderLoop();
      advance(300);
      expect(typedText(first.container)).toBe("a");

      first.unmount();
      expect(vi.getTimerCount()).toBe(0);

      advance(10_000);
      expect(vi.getTimerCount()).toBe(0);

      const second = renderLoop();
      expect(typedText(second.container)).toBe("");
      advance(300);
      expect(typedText(second.container)).toBe("a");
    });
  });

  describe("hero and terminal wiring", () => {
    const heroPhrases = ["DevOps Engineer", "Full-Stack Developer", "Creative Technologist"];
    const terminalPhrases = ["cat me.ts", "ls projects", "whoami"];

    beforeEach(() => {
      vi.useFakeTimers();
    });

    // Advance in stepMs increments until `expected` distinct full phrases
    // have been seen in order (including a repeat of the first on wrap).
    // Stepping rather than one large advance keeps the assertion about the
    // visible sequence instead of exact cumulative timing, which the loop
    // tests above already pin.
    function collectFullPhrases(
      container: HTMLElement,
      phrases: string[],
      stepMs: number,
      expected: number
    ): string[] {
      const seen: string[] = [];
      for (let step = 0; step < 1000 && seen.length < expected; step += 1) {
        advance(stepMs);
        const text = typedText(container);
        if (phrases.includes(text) && seen[seen.length - 1] !== text) {
          seen.push(text);
        }
      }
      return seen;
    }

    it("cycles the hero roles in order and wraps to the first", () => {
      const { container } = render(
        <TypingEffect phrases={heroPhrases} speed={100} startDelay={200} />
      );

      // The first character still waits the start delay at hero speed.
      advance(299);
      expect(typedText(container)).toBe("");
      advance(1);
      expect(typedText(container)).toBe("D");

      expect(collectFullPhrases(container, heroPhrases, 100, heroPhrases.length + 1)).toEqual([
        ...heroPhrases,
        heroPhrases[0],
      ]);
    });

    it("cycles the terminal commands in order and wraps to the first", () => {
      const { container } = render(<TypingEffect phrases={terminalPhrases} speed={50} />);

      expect(
        collectFullPhrases(container, terminalPhrases, 50, terminalPhrases.length + 1)
      ).toEqual([...terminalPhrases, terminalPhrases[0]]);
    });
  });

  describe("reduced motion", () => {
    beforeEach(() => {
      mockPrefersReducedMotion(true);
      vi.useFakeTimers();
    });

    it("renders the first phrase statically in loop mode with no cursor or timers", () => {
      const { container } = render(
        <TypingEffect
          text="Alpha"
          phrases={["Alpha", "Beta"]}
          speed={100}
          startDelay={200}
          pauseMs={1000}
          eraseSpeed={50}
        />
      );

      expect(typedText(container)).toBe("Alpha");
      expect(visibleText(container)).toBe("Alpha");
      expect(vi.getTimerCount()).toBe(0);

      advance(100_000);
      expect(typedText(container)).toBe("Alpha");
      expect(visibleText(container)).toBe("Alpha");
    });

    it("renders text statically in single mode with no cursor", () => {
      const { container } = render(<TypingEffect text="Hello" speed={50} />);

      expect(typedText(container)).toBe("Hello");
      expect(visibleText(container)).toBe("Hello");

      advance(10_000);
      expect(typedText(container)).toBe("Hello");
    });
  });
});
