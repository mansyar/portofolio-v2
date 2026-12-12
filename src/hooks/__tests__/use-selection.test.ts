import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSelection } from "../use-selection";

const items = [{ _id: "a" }, { _id: "b" }, { _id: "c" }];

describe("useSelection", () => {
  it("starts with an empty selection", () => {
    const { result } = renderHook(() => useSelection(items));

    expect(result.current.selectedIds).toEqual(new Set());
    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isSomeSelected).toBe(false);
  });

  it("toggles an id on and then off again", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.toggleSelect("b"));
    expect(result.current.selectedIdsArray).toEqual(["b"]);
    expect(result.current.selectedCount).toBe(1);
    expect(result.current.isSomeSelected).toBe(true);
    expect(result.current.isAllSelected).toBe(false);

    act(() => result.current.toggleSelect("b"));
    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isSomeSelected).toBe(false);
  });

  it("keeps insertion order and does not mutate the previous set", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.toggleSelect("b"));
    const previous = result.current.selectedIds;

    act(() => result.current.toggleSelect("a"));

    expect(result.current.selectedIdsArray).toEqual(["b", "a"]);
    expect(previous).toEqual(new Set(["b"]));
    expect(result.current.selectedIds).not.toBe(previous);
  });

  it("selects every item with selectAll", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.selectAll());

    expect(result.current.selectedIdsArray).toEqual(["a", "b", "c"]);
    expect(result.current.selectedCount).toBe(3);
    expect(result.current.isAllSelected).toBe(true);
    expect(result.current.isSomeSelected).toBe(true);
  });

  it("replaces any existing selection with selectAll, including unknown ids", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.toggleSelect("not-in-items"));
    act(() => result.current.selectAll());

    expect(result.current.selectedIdsArray).toEqual(["a", "b", "c"]);
  });

  it("clears the selection with clearSelection", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.toggleSelect("a"));
    act(() => result.current.clearSelection());

    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.isSomeSelected).toBe(false);
  });

  it("selects all from a partial selection with toggleSelectAll", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.toggleSelect("a"));
    act(() => result.current.toggleSelectAll());

    expect(result.current.selectedIdsArray).toEqual(["a", "b", "c"]);
    expect(result.current.isAllSelected).toBe(true);
  });

  it("clears the selection with toggleSelectAll when everything is selected", () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.selectAll());
    act(() => result.current.toggleSelectAll());

    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isSomeSelected).toBe(false);
  });

  it("treats undefined items as no items for bulk actions", () => {
    const { result } = renderHook(() => useSelection(undefined));

    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isSomeSelected).toBe(false);

    act(() => result.current.selectAll());
    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.isAllSelected).toBe(false);

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.isAllSelected).toBe(false);
  });

  it("still tracks individually toggled ids when items are undefined", () => {
    const { result } = renderHook(() => useSelection(undefined));

    act(() => result.current.toggleSelect("x"));

    expect(result.current.selectedIdsArray).toEqual(["x"]);
    expect(result.current.isSomeSelected).toBe(true);
    expect(result.current.isAllSelected).toBe(false);
  });

  it("treats an empty items list as not-all-selected", () => {
    const { result } = renderHook(() => useSelection([]));

    expect(result.current.isAllSelected).toBe(false);

    act(() => result.current.selectAll());
    expect(result.current.selectedIdsArray).toEqual([]);
    expect(result.current.isAllSelected).toBe(false);

    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIdsArray).toEqual([]);
  });

  it("retains the selection and recomputes flags when items change", () => {
    const { result, rerender } = renderHook(
      ({ currentItems }: { currentItems: Array<{ _id: string }> | undefined }) =>
        useSelection(currentItems),
      { initialProps: { currentItems: items } }
    );

    act(() => {
      result.current.toggleSelect("a");
      result.current.toggleSelect("b");
    });
    expect(result.current.isAllSelected).toBe(false);

    rerender({ currentItems: [{ _id: "a" }, { _id: "b" }] });
    expect(result.current.selectedIdsArray).toEqual(["a", "b"]);
    expect(result.current.isAllSelected).toBe(true);
    expect(result.current.isSomeSelected).toBe(true);

    rerender({ currentItems: [{ _id: "c" }] });
    expect(result.current.selectedIdsArray).toEqual(["a", "b"]);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isSomeSelected).toBe(true);
  });

  it("selects the new item set after items change", () => {
    const { result, rerender } = renderHook(
      ({ currentItems }: { currentItems: Array<{ _id: string }> | undefined }) =>
        useSelection(currentItems),
      { initialProps: { currentItems: items } }
    );

    act(() => result.current.selectAll());
    rerender({ currentItems: [{ _id: "d" }, { _id: "e" }] });

    act(() => result.current.selectAll());

    expect(result.current.selectedIdsArray).toEqual(["d", "e"]);
    expect(result.current.isAllSelected).toBe(true);
  });
});
