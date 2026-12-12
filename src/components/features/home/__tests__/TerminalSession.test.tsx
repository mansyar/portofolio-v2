import { readFileSync } from "node:fs";
import path from "node:path";
import { act, render } from "@testing-library/react";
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

function promptText(container: HTMLElement): string | null {
  return container.querySelector(".terminal-session__prompt-text")?.textContent ?? null;
}

function committedCommand(container: HTMLElement): string | null {
  return container.querySelector(".terminal-session__command-text")?.textContent ?? null;
}

function outputLines(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll(".terminal-session__output-line")).map(
    (line) => line.textContent ?? ""
  );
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
    expect(container.querySelector(".terminal-session__cursor")).not.toBeNull();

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
    expect(container.querySelectorAll(".terminal-session__pair .table-row")).toHaveLength(7);
    expect(container.textContent).toContain('role: "Full Stack Developer";');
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

    // whoami commits to its two fixed lines, then the final blinking
    // prompt (empty text + block cursor) holds before the loop restarts.
    advance(COMMIT_PAUSE_MS);
    expect(committedCommand(container)).toBe("whoami");
    expect(outputLines(container)).toEqual([
      "muhammad-ansyar",
      "full-stack developer · react · convex · devops",
    ]);
    expect(promptText(container)).toBe("");
    expect(container.querySelector(".terminal-session__cursor")).not.toBeNull();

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

    const viewport = container.querySelector(".terminal-session__viewport");
    expect(viewport?.getAttribute("aria-hidden")).toBe("true");

    const srOnly = container.querySelector(".sr-only");
    expect(srOnly?.textContent).toBe(
      "Muhammad Ansyar Rafi Putra, Full Stack Developer — React, Convex, DevOps"
    );
    expect(srOnly?.closest('[aria-hidden="true"]')).toBeNull();
  });

  describe("reduced motion", () => {
    beforeEach(() => {
      mockPrefersReducedMotion(true);
    });

    it("renders all three pairs statically, starts no timers, and never changes", () => {
      vi.useFakeTimers();
      const { container } = render(<TerminalSession projects={PROJECTS} />);

      expect(container.querySelector(".terminal-session--reduced")).not.toBeNull();
      expect(vi.getTimerCount()).toBe(0);
      const commands = Array.from(
        container.querySelectorAll(".terminal-session__command-text")
      ).map((line) => line.textContent);
      expect(commands).toEqual(["cat me.ts", "ls projects", "whoami"]);
      expect(container.querySelectorAll(".terminal-session__pair")).toHaveLength(3);

      advance(60_000);
      expect(container.querySelectorAll(".terminal-session__pair")).toHaveLength(3);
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
      const lsPair = fewer.container.querySelectorAll(".terminal-session__pair")[1];
      expect(
        Array.from(lsPair.querySelectorAll(".terminal-session__output-line")).map(
          (line) => line.textContent
        )
      ).toEqual(["Only", "Two"]);
      fewer.unmount();

      const zero = render(<TerminalSession projects={[]} />);
      const emptyLsPair = zero.container.querySelectorAll(".terminal-session__pair")[1];
      expect(emptyLsPair.querySelectorAll(".terminal-session__output-line")).toHaveLength(0);
      expect(zero.container.querySelectorAll(".terminal-session__pair")).toHaveLength(3);
    });
  });

  it("fixes the viewport at the 9-line tallest transient with a guarded blink", () => {
    const css = readFileSync(
      path.join(process.cwd(), "src/components/features/home/TerminalSession.css"),
      "utf8"
    );

    expect(css).toMatch(
      /\.terminal-session__viewport\s*\{[^}]*height: calc\(9 \* 1\.5em\);[^}]*overflow: hidden;/
    );
    expect(css).toMatch(/\.terminal-session__cursor\s*\{[^}]*animation: terminal-session-blink/);
    expect(css).toMatch(/@keyframes terminal-session-blink/);
    expect(css).toMatch(
      /\.terminal-session__output-line\s*\{[^}]*white-space: nowrap;[^}]*overflow: hidden;[^}]*text-overflow: ellipsis;/
    );
    expect(css).toMatch(
      /\.terminal-session--reduced \.terminal-session__viewport\s*\{[^}]*height: auto;[^}]*overflow: visible;/
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.terminal-session__cursor \{\s*animation: none;/
    );
    const reducedMotionBlock = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducedMotionBlock).not.toMatch(/\.terminal-session__viewport\s*\{[^}]*height: auto;/);
  });
});
