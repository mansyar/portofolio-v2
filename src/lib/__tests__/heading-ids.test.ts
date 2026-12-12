import { describe, expect, it } from "vitest";
import { addHeadingIds } from "../heading-ids";

function headingIds(html: string): Array<string | null> {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return Array.from(doc.querySelectorAll("h2, h3")).map((heading) => heading.getAttribute("id"));
}

describe("addHeadingIds", () => {
  it("assigns slug ids to h2 and h3 headings in document order", () => {
    const output = addHeadingIds(
      "<h2>Getting Started</h2><p>Body copy</p><h3>Install Steps</h3><h2>Usage Guide</h2>"
    );

    expect(headingIds(output)).toEqual(["getting-started", "install-steps", "usage-guide"]);
    expect(output).toContain("<p>Body copy</p>");
  });

  it("lowercases headings and removes punctuation", () => {
    const output = addHeadingIds("<h2>Hello, World! (2026 Edition)</h2>");

    expect(headingIds(output)).toEqual(["hello-world-2026-edition"]);
  });

  it("collapses runs of whitespace into a single hyphen", () => {
    const output = addHeadingIds("<h2>Deep   Dive\tInto\nThings</h2>");

    expect(headingIds(output)).toEqual(["deep-dive-into-things"]);
  });

  it("preserves existing hyphens, underscores, and digits", () => {
    const output = addHeadingIds("<h2>Section 1: Getting-Started_now</h2>");

    expect(headingIds(output)).toEqual(["section-1-getting-started_now"]);
  });

  it("uses the combined text of nested inline markup", () => {
    const output = addHeadingIds("<h2>Hello <em>brave</em> World</h2>");

    expect(headingIds(output)).toEqual(["hello-brave-world"]);
  });

  it("replaces a pre-existing id instead of keeping it", () => {
    const output = addHeadingIds('<h2 id="stale-id">Fresh Heading</h2>');

    expect(headingIds(output)).toEqual(["fresh-heading"]);
    expect(output).not.toContain("stale-id");
  });

  it("leaves h1 and h4 headings without generated ids", () => {
    const output = addHeadingIds("<h1>Top Level</h1><h2>Section</h2><h4>Too Deep</h4>");
    const doc = new DOMParser().parseFromString(output, "text/html");

    expect(doc.querySelector("h1")?.getAttribute("id")).toBeNull();
    expect(doc.querySelector("h4")?.getAttribute("id")).toBeNull();
    expect(doc.querySelector("h2")?.getAttribute("id")).toBe("section");
  });

  it("returns heading-free content unchanged", () => {
    const html = '<p class="lead">Just a paragraph.</p>';

    expect(addHeadingIds(html)).toBe(html);
  });

  it("returns an empty string for empty input", () => {
    expect(addHeadingIds("")).toBe("");
  });

  it("deduplicates identical headings with numeric suffixes", () => {
    const output = addHeadingIds("<h2>Overview</h2><h2>Overview</h2><h2>Overview</h2>");

    expect(headingIds(output)).toEqual(["overview", "overview-1", "overview-2"]);
  });

  it("deduplicates headings that collide after slugification", () => {
    const output = addHeadingIds("<h2>Hello World</h2><h2>Hello, World!</h2><h2>HELLO WORLD</h2>");

    expect(headingIds(output)).toEqual(["hello-world", "hello-world-1", "hello-world-2"]);
  });

  it("avoids colliding with a natural slug that matches a generated suffix", () => {
    const output = addHeadingIds("<h2>Overview</h2><h2>Overview</h2><h2>Overview 1</h2>");

    expect(headingIds(output)).toEqual(["overview", "overview-1", "overview-1-1"]);
  });
});
