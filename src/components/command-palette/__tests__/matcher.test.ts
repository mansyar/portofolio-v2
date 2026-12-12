import { describe, expect, it } from "vitest";
import { matchesEntry, tokenize } from "../matcher";

describe("tokenize", () => {
  it("splits a simple query into tokens", () => {
    expect(tokenize("hello convex")).toEqual(["hello", "convex"]);
  });

  it("trims leading and trailing whitespace", () => {
    expect(tokenize("  hello convex  ")).toEqual(["hello", "convex"]);
  });

  it("splits on runs of extra whitespace including tabs and newlines", () => {
    expect(tokenize("hello \t\n  convex")).toEqual(["hello", "convex"]);
  });

  it("lowercases tokens", () => {
    expect(tokenize("Hello CONVEX")).toEqual(["hello", "convex"]);
  });

  it("returns no tokens for an empty query", () => {
    expect(tokenize("")).toEqual([]);
  });

  it("returns no tokens for a whitespace-only query", () => {
    expect(tokenize("   \t\n  ")).toEqual([]);
  });

  it("keeps repeated tokens, mirroring the server-side search", () => {
    expect(tokenize("convex convex")).toEqual(["convex", "convex"]);
  });
});

describe("matchesEntry", () => {
  const haystack = "portfolio website\nbuilt with tanstack start\nconvex";

  it("matches when a single token is a substring of the haystack", () => {
    expect(matchesEntry(["convex"], haystack)).toBe(true);
  });

  it("matches partial tokens as substrings", () => {
    expect(matchesEntry(["tan"], haystack)).toBe(true);
    expect(matchesEntry(["port"], haystack)).toBe(true);
  });

  it("requires every token to match (AND semantics)", () => {
    expect(matchesEntry(["tanstack", "convex"], haystack)).toBe(true);
    expect(matchesEntry(["tanstack", "react"], haystack)).toBe(false);
  });

  it("is independent of token order", () => {
    expect(matchesEntry(["convex", "tanstack"], haystack)).toBe(
      matchesEntry(["tanstack", "convex"], haystack)
    );
  });

  it("is case-insensitive in both tokens and haystack", () => {
    expect(matchesEntry(["TANSTACK"], haystack)).toBe(true);
    expect(matchesEntry(["tanstack"], haystack.toUpperCase())).toBe(true);
  });

  it("treats repeated tokens like the token stated once", () => {
    expect(matchesEntry(["convex", "convex"], haystack)).toBe(matchesEntry(["convex"], haystack));
  });

  it("matches any haystack when there are no tokens", () => {
    expect(matchesEntry([], haystack)).toBe(true);
    expect(matchesEntry(tokenize("   "), haystack)).toBe(true);
    expect(matchesEntry(tokenize(""), haystack)).toBe(true);
  });

  it("does not match a token straddling a newline field boundary", () => {
    expect(matchesEntry(["foobar"], "foo\nbar")).toBe(false);
    expect(matchesEntry(["foo", "bar"], "foo\nbar")).toBe(true);
  });

  it("composes with tokenize for mixed-case, extra-whitespace queries", () => {
    expect(matchesEntry(tokenize("  CONVEX   TanStack "), haystack)).toBe(true);
    expect(matchesEntry(tokenize("  convex   vite "), haystack)).toBe(false);
  });
});
