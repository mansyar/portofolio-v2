import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COMMIT_PAUSE_MS,
  FINAL_PAUSE_MS,
  HOLD_MS,
  TerminalSession,
  TYPE_MS,
} from "../TerminalSession";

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

function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const COMMANDS = ["cat me.ts", "ls projects", "whoami"] as const;

const STATIC_PROFILE_TEXT =
  "Muhammad Ansyar Rafi Putra, Full Stack Developer — React, Convex, DevOps";

// The animated transcript is the visible sequence of lines inside the
// aria-hidden viewport: committed command/output pairs plus, while typing
// or in the final pause, one prompt line carrying the blinking (empty,
// aria-hidden) cursor. Reading that visible sequence keeps assertions on
// the text a viewer sees rather than on styling hooks.
function viewportChildren(container: HTMLElement): HTMLElement[] {
  const viewport = container.querySelector('[aria-hidden="true"]');
  return viewport ? (Array.from(viewport.children) as HTMLElement[]) : [];
}

function isPromptLine(line: HTMLElement): boolean {
  return line.querySelector('[aria-hidden="true"]') !== null;
}

function promptText(container: HTMLElement): string | null {
  const prompt = viewportChildren(container).find(isPromptLine);
  // Strip the visible "$" prompt sign; the rest is the typed portion.
  return prompt ? (prompt.textContent ?? "").slice(1) : null;
}

function committedPair(container: HTMLElement): HTMLElement | undefined {
  return viewportChildren(container).find((line) => !isPromptLine(line));
}

function committedCommand(container: HTMLElement): string | null {
  const pair = committedPair(container);
  if (!pair) {
    return null;
  }
  const text = pair.textContent ?? "";
  return COMMANDS.find((command) => text.startsWith(`$${command}`)) ?? null;
}

function outputLines(container: HTMLElement): string[] {
  return pairOutputLines(committedPair(container));
}

function pairOutputLines(pair: HTMLElement | undefined): string[] {
  if (!pair) {
    return [];
  }
  // The first visible line of a pair is its "$ command" line; the rest are
  // the command's output lines.
  return Array.from(pair.children)
    .slice(1)
    .map((line) => line.textContent ?? "");
}

function visibleCommands(container: HTMLElement): string[] {
  return viewportChildren(container)
    .filter((line) => !isPromptLine(line))
    .map((pair) => {
      const text = pair.textContent ?? "";
      return COMMANDS.find((command) => text.startsWith(`$${command}`)) ?? null;
    })
    .filter((command): command is string => command !== null);
}

const TITLES = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta"];

const PROJECTS = TITLES.map((title, index) => ({ id: `project-${index}`, title }));

describe("TerminalSession", () => {
  beforeEach(() => {
    mockPrefersReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("pins all of the brief's timing constants", () => {
    expect(TYPE_MS).toBe(50);
    expect(COMMIT_PAUSE_MS).toBe(350);
    expect(HOLD_MS).toBe(1600);
    expect(FINAL_PAUSE_MS).toBe(3500);
  });

  it("types, commits, holds, and loops through all three commands", () => {
    vi.useFakeTimers();
    const { container } = render(<TerminalSession projects={PROJECTS} />);

    // Cycle starts at an empty prompt at the top of the viewport.
    expect(committedCommand(container)).toBeNull();
    expect(promptText(container)).toBe("");

    // First command types character by character at 50ms.
    advance(TYPE_MS);
    expect(promptText(container)).toBe("c");
    advance("at me.ts".length * TYPE_MS);
    expect(promptText(container)).toBe("cat me.ts");
    expect(committedCommand(container)).toBeNull();

    // Commit replaces the whole transient content with the command and
    // its profile block; the prompt disappears for the hold.
    advance(COMMIT_PAUSE_MS);
    expect(committedCommand(container)).toBe("cat me.ts");
    expect(container.textContent).toContain('name: "Muhammad Ansyar Rafi Putra";');
    expect(container.textContent).toContain('role: "Full Stack Developer";');
    expect(container.textContent).toContain('stack: ["React", "Convex", "DevOps"];');
    expect(container.textContent).toContain('status: "Online";');
    expect(promptText(container)).toBeNull();

    // Next command types at a fresh prompt beneath the committed pair.
    advance(HOLD_MS);
    expect(committedCommand(container)).toBe("cat me.ts");
    expect(promptText(container)).toBe("");
    advance("ls projects".length * TYPE_MS);
    expect(promptText(container)).toBe("ls projects");

    // ls prints only the top five featured titles.
    advance(COMMIT_PAUSE_MS);
    expect(committedCommand(container)).toBe("ls projects");
    expect(outputLines(container)).toEqual(["Alpha", "Beta", "Gamma", "Delta", "Epsilon"]);

    advance(HOLD_MS);
    advance("whoami".length * TYPE_MS);
    expect(promptText(container)).toBe("whoami");

    // whoami commits to its two fixed lines, then the final empty prompt
    // holds before the loop restarts.
    advance(COMMIT_PAUSE_MS);
    expect(committedCommand(container)).toBe("whoami");
    expect(outputLines(container)).toEqual([
      "muhammad-ansyar",
      "full-stack developer · react · convex · devops",
    ]);
    expect(promptText(container)).toBe("");

    advance(FINAL_PAUSE_MS);
    expect(committedCommand(container)).toBeNull();
    expect(promptText(container)).toBe("");
    advance(TYPE_MS);
    expect(promptText(container)).toBe("c");
  });

  it("renders duplicate ls titles under distinct ids without a duplicate-key warning", () => {
    vi.useFakeTimers();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const { container } = render(
        <TerminalSession
          projects={[
            { id: "dup-1", title: "Same" },
            { id: "dup-2", title: "Same" },
          ]}
        />
      );

      advance("cat me.ts".length * TYPE_MS);
      advance(COMMIT_PAUSE_MS);
      advance(HOLD_MS);
      advance("ls projects".length * TYPE_MS);
      advance(COMMIT_PAUSE_MS);

      expect(committedCommand(container)).toBe("ls projects");
      expect(outputLines(container)).toEqual(["Same", "Same"]);
      const keyWarnings = errorSpy.mock.calls.filter((call) =>
        call.some((arg) => typeof arg === "string" && arg.includes("same key"))
      );
      expect(keyWarnings).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("prints exactly three ls lines in animated mode when fewer than five exist", () => {
    vi.useFakeTimers();
    const { container } = render(
      <TerminalSession
        projects={[
          { id: "one", title: "One" },
          { id: "two", title: "Two" },
          { id: "three", title: "Three" },
        ]}
      />
    );

    advance("cat me.ts".length * TYPE_MS);
    advance(COMMIT_PAUSE_MS);
    advance(HOLD_MS);
    advance("ls projects".length * TYPE_MS);
    advance(COMMIT_PAUSE_MS);

    expect(committedCommand(container)).toBe("ls projects");
    expect(outputLines(container)).toEqual(["One", "Two", "Three"]);
  });

  it("prints no ls lines in animated mode when zero projects exist", () => {
    vi.useFakeTimers();
    const { container } = render(<TerminalSession projects={[]} />);

    advance("cat me.ts".length * TYPE_MS);
    advance(COMMIT_PAUSE_MS);
    advance(HOLD_MS);
    advance("ls projects".length * TYPE_MS);
    advance(COMMIT_PAUSE_MS);

    expect(committedCommand(container)).toBe("ls projects");
    expect(outputLines(container)).toEqual([]);
  });

  it("leaves no pending timer when unmounted mid-type", () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<TerminalSession projects={PROJECTS} />);

    advance(3 * TYPE_MS);
    expect(promptText(container)).toBe("cat");
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves no pending timer when unmounted mid-hold", () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<TerminalSession projects={PROJECTS} />);

    advance("cat me.ts".length * TYPE_MS + COMMIT_PAUSE_MS);
    expect(committedCommand(container)).toBe("cat me.ts");
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("hides the animated transcript from AT and keeps the sr-only profile outside it", () => {
    const { container } = render(<TerminalSession projects={PROJECTS} />);

    // The transcript viewport is the outermost aria-hidden region (the
    // empty prompt cursor nests inside it).
    const viewport = container.querySelector('[aria-hidden="true"]');
    expect(viewport?.getAttribute("aria-hidden")).toBe("true");

    const srOnly = screen.getByText(STATIC_PROFILE_TEXT);
    expect(srOnly.textContent).toBe(STATIC_PROFILE_TEXT);
    // The profile text must stay reachable by assistive technology, i.e.
    // outside the hidden transcript.
    expect(srOnly.closest('[aria-hidden="true"]')).toBeNull();
  });

  describe("reduced motion", () => {
    beforeEach(() => {
      mockPrefersReducedMotion(true);
    });

    it("renders all three pairs statically, starts no timers, and never changes", () => {
      vi.useFakeTimers();
      const { container } = render(<TerminalSession projects={PROJECTS} />);

      expect(vi.getTimerCount()).toBe(0);
      expect(visibleCommands(container)).toEqual(["cat me.ts", "ls projects", "whoami"]);
      expect(promptText(container)).toBeNull();

      advance(60_000);
      expect(visibleCommands(container)).toEqual(["cat me.ts", "ls projects", "whoami"]);
      expect(committedCommand(container)).toBe("cat me.ts");
      expect(vi.getTimerCount()).toBe(0);
    });

    it("prints every title when fewer than five exist and none when zero", () => {
      const fewer = render(
        <TerminalSession
          projects={[
            { id: "only", title: "Only" },
            { id: "two", title: "Two" },
          ]}
        />
      );
      expect(pairOutputLines(viewportChildren(fewer.container)[1])).toEqual(["Only", "Two"]);
      fewer.unmount();

      const zero = render(<TerminalSession projects={[]} />);
      expect(pairOutputLines(viewportChildren(zero.container)[1])).toEqual([]);
      expect(visibleCommands(zero.container)).toEqual(["cat me.ts", "ls projects", "whoami"]);
    });
  });
});
