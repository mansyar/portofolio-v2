import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTheme } from "../useTheme";

type ObserverCallback = () => void;

const observers: Array<InstanceType<typeof MockMutationObserver>> = [];

class MockMutationObserver {
  readonly callback: ObserverCallback;
  observe = vi.fn();
  disconnect = vi.fn();

  constructor(callback: ObserverCallback) {
    this.callback = callback;
    observers.push(this);
  }
}

function latestObserver() {
  const observer = observers.at(-1);
  if (!observer) throw new Error("expected a MutationObserver to be created");
  return observer;
}

function triggerLatestObserver() {
  act(() => {
    latestObserver().callback();
  });
}

beforeEach(() => {
  observers.length = 0;
  document.documentElement.className = "";
  vi.stubGlobal("MutationObserver", MockMutationObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.className = "";
  vi.clearAllMocks();
});

describe("useTheme", () => {
  it("defaults to dark when the light class is absent", () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current).toBe("dark");
  });

  it("defaults to dark when only unrelated classes are present", () => {
    document.documentElement.classList.add("dark", "some-other-class");

    const { result } = renderHook(() => useTheme());

    expect(result.current).toBe("dark");
  });

  it("starts as light when the light class is present at mount", () => {
    document.documentElement.classList.add("light");

    const { result } = renderHook(() => useTheme());

    expect(result.current).toBe("light");
  });

  it("observes only class attribute changes on the document element", () => {
    renderHook(() => useTheme());

    expect(latestObserver().observe).toHaveBeenCalledTimes(1);
    expect(latestObserver().observe).toHaveBeenCalledWith(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
  });

  it("follows light class additions and removals reported by the observer", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe("dark");

    document.documentElement.classList.add("light");
    triggerLatestObserver();
    expect(result.current).toBe("light");

    document.documentElement.classList.remove("light");
    triggerLatestObserver();
    expect(result.current).toBe("dark");

    document.documentElement.classList.add("unrelated");
    triggerLatestObserver();
    expect(result.current).toBe("dark");
  });

  it("switches from an initial light theme back to dark", () => {
    document.documentElement.classList.add("light");
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe("light");

    document.documentElement.classList.remove("light");
    triggerLatestObserver();

    expect(result.current).toBe("dark");
  });

  it("disconnects its observer on unmount", () => {
    const { unmount } = renderHook(() => useTheme());
    const observer = latestObserver();

    unmount();

    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });

  it("creates an independent observer for each mounted hook", () => {
    const first = renderHook(() => useTheme());
    const second = renderHook(() => useTheme());

    expect(observers).toHaveLength(2);

    first.unmount();
    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1);
    expect(observers[1]?.disconnect).not.toHaveBeenCalled();

    second.unmount();
    expect(observers[1]?.disconnect).toHaveBeenCalledTimes(1);
  });
});
