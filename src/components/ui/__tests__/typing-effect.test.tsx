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

function typedText(container: HTMLElement): string {
  return container.querySelector(".typing-text")?.textContent ?? "";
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
    it("renders the full text, cursor, and CSS timing variables", () => {
      const { container } = render(<TypingEffect text="Hello" speed={50} startDelay={200} />);

      const root = container.querySelector(".typing-effect");
      expect(root).not.toBeNull();
      expect(root?.getAttribute("data-text")).toBe("Hello");
      expect(root?.classList.contains("typing-effect--loop")).toBe(false);
      expect(typedText(container)).toBe("Hello");
      expect(container.querySelector(".typing-cursor")?.textContent).toBe("_");
      expect((root as HTMLElement).style.getPropertyValue("--typing-chars")).toBe("5");
      expect((root as HTMLElement).style.getPropertyValue("--typing-duration")).toBe("250ms");
      expect((root as HTMLElement).style.getPropertyValue("--typing-delay")).toBe("200ms");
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

      const root = container.querySelector(".typing-effect");
      expect(root?.getAttribute("data-text")).toBe("Only");
      expect(root?.classList.contains("typing-effect--loop")).toBe(false);
      expect(typedText(container)).toBe("Only");

      advance(10_000);
      expect(typedText(container)).toBe("Only");
    });

    it("falls back to text when phrases is empty", () => {
      const { container } = render(<TypingEffect text="Fallback" phrases={[]} speed={50} />);

      expect(container.querySelector(".typing-effect")?.getAttribute("data-text")).toBe("Fallback");
      expect(typedText(container)).toBe("Fallback");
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

    it("reserves width from the longest phrase and keeps the cursor", () => {
      const { container } = render(
        <TypingEffect
          text="Al"
          phrases={["Al", "Longest", "Mid"]}
          speed={100}
          pauseMs={1000}
          eraseSpeed={50}
        />
      );

      const root = container.querySelector(".typing-effect");
      expect(root?.getAttribute("data-text")).toBe("Longest");
      expect(root?.classList.contains("typing-effect--loop")).toBe(true);
      expect(container.querySelector(".typing-cursor")?.textContent).toBe("_");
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
      expect(container.querySelector(".typing-cursor")).toBeNull();
      expect(vi.getTimerCount()).toBe(0);

      advance(100_000);
      expect(typedText(container)).toBe("Alpha");
      expect(container.querySelector(".typing-cursor")).toBeNull();
    });

    it("renders text statically in single mode with no cursor", () => {
      const { container } = render(<TypingEffect text="Hello" speed={50} />);

      expect(typedText(container)).toBe("Hello");
      expect(container.querySelector(".typing-cursor")).toBeNull();

      advance(10_000);
      expect(typedText(container)).toBe("Hello");
    });
  });
});
