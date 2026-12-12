import { act, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "../use-media-query";

const QUERY = "(min-width: 768px)";
const originalMatchMedia = window.matchMedia;

interface StubMediaQueryList {
  matches: boolean;
  media: string;
  onchange: null;
  listeners: Set<() => void>;
  addListener: (listener: () => void) => void;
  removeListener: (listener: () => void) => void;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
  dispatchEvent: () => boolean;
}

function installMatchMedia(initialMatches: Record<string, boolean> = {}) {
  const lists = new Map<string, StubMediaQueryList>();

  const getList = (query: string): StubMediaQueryList => {
    const existing = lists.get(query);
    if (existing) return existing;

    const listeners = new Set<() => void>();
    const list: StubMediaQueryList = {
      matches: initialMatches[query] ?? false,
      media: query,
      onchange: null,
      listeners,
      addListener: (listener) => {
        listeners.add(listener);
      },
      removeListener: (listener) => {
        listeners.delete(listener);
      },
      addEventListener: (type, listener) => {
        if (type === "change") listeners.add(listener);
      },
      removeEventListener: (type, listener) => {
        if (type === "change") listeners.delete(listener);
      },
      dispatchEvent: () => true,
    };
    lists.set(query, list);
    return list;
  };

  const matchMedia = vi.fn((query: string) => getList(query) as unknown as MediaQueryList);
  // as-cast justified: the vi.fn() stub is structurally a MediaQueryList
  // factory, but its inferred signature does not match window.matchMedia.
  window.matchMedia = matchMedia as unknown as typeof window.matchMedia;

  return {
    matchMedia,
    listenersFor: (query: string) => getList(query).listeners,
    setMatches: (query: string, matches: boolean) => {
      const list = getList(query);
      list.matches = matches;
      for (const listener of Array.from(list.listeners)) {
        listener();
      }
    },
  };
}

function ServerProbe() {
  const matches = useMediaQuery(QUERY);
  return createElement("span", null, String(matches));
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.clearAllMocks();
});

describe("useMediaQuery", () => {
  it("returns true when the query matches on mount", () => {
    const harness = installMatchMedia({ [QUERY]: true });

    const { result } = renderHook(() => useMediaQuery(QUERY));

    expect(result.current).toBe(true);
    expect(harness.matchMedia).toHaveBeenCalledWith(QUERY);
  });

  it("returns false when the query does not match on mount", () => {
    installMatchMedia();

    const { result } = renderHook(() => useMediaQuery(QUERY));

    expect(result.current).toBe(false);
  });

  it("updates when a change event flips the match state", () => {
    const harness = installMatchMedia({ [QUERY]: true });
    const { result } = renderHook(() => useMediaQuery(QUERY));

    act(() => {
      harness.setMatches(QUERY, false);
    });
    expect(result.current).toBe(false);

    act(() => {
      harness.setMatches(QUERY, true);
    });
    expect(result.current).toBe(true);
  });

  it("removes its change listener on unmount", () => {
    const harness = installMatchMedia();
    const { unmount } = renderHook(() => useMediaQuery(QUERY));

    expect(harness.listenersFor(QUERY).size).toBe(1);

    unmount();

    expect(harness.listenersFor(QUERY).size).toBe(0);
    expect(() => {
      harness.setMatches(QUERY, true);
    }).not.toThrow();
  });

  it("switches subscription and snapshot when the query changes", () => {
    const harness = installMatchMedia({
      "(min-width: 768px)": false,
      "(prefers-color-scheme: dark)": true,
    });
    const { result, rerender } = renderHook(
      ({ query }: { query: string }) => useMediaQuery(query),
      {
        initialProps: { query: "(min-width: 768px)" },
      }
    );

    expect(result.current).toBe(false);

    rerender({ query: "(prefers-color-scheme: dark)" });

    expect(result.current).toBe(true);
    expect(harness.listenersFor("(min-width: 768px)").size).toBe(0);
    expect(harness.listenersFor("(prefers-color-scheme: dark)").size).toBe(1);

    act(() => {
      harness.setMatches("(min-width: 768px)", true);
    });
    expect(result.current).toBe(true);

    act(() => {
      harness.setMatches("(prefers-color-scheme: dark)", false);
    });
    expect(result.current).toBe(false);
  });

  it("tracks different queries independently in separate hooks", () => {
    const harness = installMatchMedia({
      "(min-width: 768px)": true,
      "(min-width: 1280px)": false,
    });
    const desktop = renderHook(() => useMediaQuery("(min-width: 768px)"));
    const wide = renderHook(() => useMediaQuery("(min-width: 1280px)"));

    expect(desktop.result.current).toBe(true);
    expect(wide.result.current).toBe(false);

    act(() => {
      harness.setMatches("(min-width: 1280px)", true);
    });

    expect(desktop.result.current).toBe(true);
    expect(wide.result.current).toBe(true);
  });

  it("uses the false server snapshot during server rendering", () => {
    installMatchMedia({ [QUERY]: true });

    expect(renderToString(createElement(ServerProbe))).toBe("<span>false</span>");
  });

  it("falls back to false without throwing when window.matchMedia is absent", () => {
    // Absent-matchMedia contract (issue #45 F5): the guard is chosen over
    // pinning a throw, matching the typing-effect reduced-motion precedent —
    // the hook returns the SSR fallback (false) and subscribes to nothing.
    // as-cast justified: assigning undefined simulates an environment with no
    // matchMedia; the declared window.matchMedia type cannot express absence.
    window.matchMedia = undefined as unknown as typeof window.matchMedia;

    const { result, unmount } = renderHook(() => useMediaQuery(QUERY));

    expect(result.current).toBe(false);
    expect(() => {
      unmount();
    }).not.toThrow();
  });
});
