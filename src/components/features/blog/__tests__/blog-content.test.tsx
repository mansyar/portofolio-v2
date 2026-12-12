import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BlogContent } from "../BlogContent";

vi.mock("@convex-dev/react-query", () => ({
  convexQuery: vi.fn((query: unknown, args: unknown) => ({ query, args })),
}));

vi.mock("@tanstack/react-query", () => ({
  useSuspenseQuery: vi.fn(),
}));

vi.mock("../../../../../convex/_generated/api", () => ({
  api: { blog: { listPublished: "blog.listPublished" } },
}));

// Pagination prev/next are Links now, so the mock forwards `search` and
// className into a real href instead of dropping them.
type MockLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  to: string;
  search?: Record<string, string | number | undefined>;
  children?: ReactNode;
};

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
  Link: ({ to, search, children, ...props }: MockLinkProps) => {
    const query = new URLSearchParams(
      Object.entries(search ?? {})
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, String(value)])
    ).toString();
    return (
      <a href={query ? `${to}?${query}` : to} {...props}>
        {children}
      </a>
    );
  },
}));

// as-cast justified: vi.mock swaps each hook for an untyped vi.fn(), structurally
// incompatible with the hook's signature — the casts reach the mock controls.
const mockConvexQuery = convexQuery as unknown as { mock: { calls: unknown[][] } };
const mockUseSuspenseQuery = useSuspenseQuery as unknown as {
  mockReturnValue: (v: unknown) => void;
};

function post(slug: string, title: string) {
  return {
    _id: slug,
    slug,
    title,
    excerpt: `${title} excerpt`,
    publishedAt: Date.UTC(2026, 0, 15),
    readingTime: 3,
  };
}

function primeResult(result: { posts: unknown[]; hasNext: boolean; totalMatches?: number }) {
  mockUseSuspenseQuery.mockReturnValue({ data: result });
}

describe("BlogContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks the backend for the requested page and filter", () => {
    primeResult({ posts: [post("shipping-fast", "Shipping fast")], hasNext: false });

    render(<BlogContent page={2} category="devops" tag="react" />);

    const [query, args] = mockConvexQuery.mock.calls.at(-1) as [unknown, unknown];
    expect(query).toBe("blog.listPublished");
    expect(args).toEqual({
      page: 2,
      pageSize: 9,
      categorySlug: "devops",
      tagSlug: "react",
    });
  });

  it("renders the posts the server returned instead of re-filtering them", () => {
    // `reactive-ui` contains the tag text but is not tagged with it. If the component
    // ever goes back to filtering by slug, this post disappears and the test fails.
    primeResult({
      posts: [post("shipping-fast", "Shipping fast"), post("reactive-ui", "Reactive UI")],
      hasNext: false,
    });

    render(<BlogContent page={1} tag="react" />);

    expect(screen.getByText("Shipping fast")).toBeInTheDocument();
    expect(screen.getByText("Reactive UI")).toBeInTheDocument();
  });

  it("shows the empty state and no pagination when nothing matches on page 1", () => {
    primeResult({ posts: [], hasNext: false });

    render(<BlogContent page={1} tag="unknown" />);

    expect(screen.getByText(/no posts found/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /next page/i })).not.toBeInTheDocument();
  });

  it("keeps Prev available on a beyond-end page with the empty state", () => {
    primeResult({ posts: [], hasNext: false });

    render(<BlogContent page={5} />);

    expect(screen.getByText(/no posts found/i)).toBeInTheDocument();
    expect(screen.getByText("Page 5")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /previous page/i })).toHaveAttribute(
      "href",
      "/blog?page=4"
    );
    const next = screen.getByRole("link", { name: /next page/i });
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveAttribute("tabindex", "-1");
    expect(next).toHaveAttribute("href", "/blog?page=5");
  });

  it("renders prev/current/next pagination from hasNext", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: true });

    render(<BlogContent page={1} />);

    expect(screen.getByText("Page 1")).toHaveAttribute("aria-current", "page");
    const prev = screen.getByRole("link", { name: /previous page/i });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    expect(prev).toHaveAttribute("tabindex", "-1");
    expect(prev).toHaveAttribute("href", "/blog?page=1");
    expect(screen.getByRole("link", { name: /next page/i })).toHaveAttribute(
      "href",
      "/blog?page=2"
    );
  });

  it("links to ?page=N while preserving category and tag", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: true });

    render(<BlogContent page={2} category="devops" tag="react" />);

    expect(screen.getByRole("link", { name: /next page/i })).toHaveAttribute(
      "href",
      "/blog?page=3&category=devops&tag=react"
    );
    expect(screen.getByRole("link", { name: /previous page/i })).toHaveAttribute(
      "href",
      "/blog?page=1&category=devops&tag=react"
    );
  });

  it("threads the search query to the backend alongside page and filters", () => {
    primeResult({
      posts: [post("post-1", "Post one")],
      hasNext: false,
      totalMatches: 1,
    });

    render(<BlogContent page={2} category="devops" tag="react" query="convex" />);

    const [, args] = mockConvexQuery.mock.calls.at(-1) as [unknown, unknown];
    expect(args).toEqual({
      page: 2,
      pageSize: 9,
      categorySlug: "devops",
      tagSlug: "react",
      query: "convex",
    });
  });

  it("seeds the search input from the active query and shows the clear control", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false, totalMatches: 1 });

    render(<BlogContent page={1} query="convex" />);

    expect(screen.getByLabelText(/search blog posts/i)).toHaveValue("convex");
    expect(screen.getByRole("button", { name: /clear search/i })).toBeInTheDocument();
  });

  it("shows the exact-match count line while a query is active", () => {
    primeResult({
      posts: [post("post-1", "Post one")],
      hasNext: true,
      totalMatches: 26,
    });

    render(<BlogContent page={2} query="convex deploy" />);

    expect(screen.getByText('26 results for "convex deploy"')).toBeInTheDocument();
  });

  it("uses the singular count line for exactly one match", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false, totalMatches: 1 });

    render(<BlogContent page={1} query="redis" />);

    expect(screen.getByText('1 result for "redis"')).toBeInTheDocument();
  });

  it("shows no count line and the plain empty state for a whitespace-only query", () => {
    primeResult({ posts: [], hasNext: false });

    render(<BlogContent page={1} query="   " />);

    expect(screen.getByText("No posts found.")).toBeInTheDocument();
    expect(screen.queryByText(/results? for/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /clear search/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /clear search/i })).not.toBeInTheDocument();
  });

  it("keeps pagination unchanged for a whitespace-only query", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: true });

    render(<BlogContent page={1} query="   " />);

    expect(screen.getByRole("link", { name: /next page/i })).toHaveAttribute(
      "href",
      "/blog?page=2"
    );
  });

  it("renders the query-named empty state with a clear-search action on zero matches", () => {
    primeResult({ posts: [], hasNext: false, totalMatches: 0 });

    render(<BlogContent page={1} category="devops" tag="react" query="zzzz" />);

    expect(screen.getByText('No posts found for "zzzz".')).toBeInTheDocument();
    expect(screen.getByText('0 results for "zzzz"')).toBeInTheDocument();
    // Clearing drops `q`, resets to page 1, and preserves the active filters.
    expect(screen.getByRole("link", { name: /clear search/i })).toHaveAttribute(
      "href",
      "/blog?page=1&category=devops&tag=react"
    );
  });

  it("keeps the exact count and Prev (with q) on a beyond-end page under a query", () => {
    primeResult({ posts: [], hasNext: false, totalMatches: 26 });

    render(<BlogContent page={5} query="convex" />);

    expect(screen.getByText('26 results for "convex"')).toBeInTheDocument();
    expect(screen.getByText("No posts found.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /clear search/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /previous page/i })).toHaveAttribute(
      "href",
      "/blog?page=4&q=convex"
    );
  });

  it("preserves q in pagination links alongside category and tag", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: true, totalMatches: 30 });

    render(<BlogContent page={2} category="devops" tag="react" query="convex" />);

    expect(screen.getByRole("link", { name: /next page/i })).toHaveAttribute(
      "href",
      "/blog?page=3&category=devops&tag=react&q=convex"
    );
    expect(screen.getByRole("link", { name: /previous page/i })).toHaveAttribute(
      "href",
      "/blog?page=1&category=devops&tag=react&q=convex"
    );
  });

  it("debounces typed input and resets to page 1, preserving category and tag", () => {
    vi.useFakeTimers();
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false });

    render(<BlogContent page={3} category="devops" tag="react" />);
    const input = screen.getByLabelText(/search blog posts/i);

    fireEvent.change(input, { target: { value: "con" } });
    vi.advanceTimersByTime(200);
    fireEvent.change(input, { target: { value: "convex" } });
    vi.advanceTimersByTime(299);
    expect(mockNavigate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/blog",
      search: { page: 1, category: "devops", tag: "react", q: "convex" },
      replace: true,
    });
  });

  it("does not navigate for whitespace-only typed input", () => {
    vi.useFakeTimers();
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false });

    render(<BlogContent page={2} />);
    fireEvent.change(screen.getByLabelText(/search blog posts/i), {
      target: { value: "   " },
    });

    vi.advanceTimersByTime(1000);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("clears the query immediately, returning to page 1 with filters preserved", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false, totalMatches: 1 });

    render(<BlogContent page={2} category="devops" tag="react" query="convex" />);
    fireEvent.click(screen.getByRole("button", { name: /clear search/i }));

    expect(screen.getByLabelText(/search blog posts/i)).toHaveValue("");
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    const call = mockNavigate.mock.calls[0]?.[0] as {
      to: string;
      search: Record<string, unknown>;
      replace?: boolean;
    };
    expect(call.to).toBe("/blog");
    expect(call.search.page).toBe(1);
    expect(call.search.category).toBe("devops");
    expect(call.search.tag).toBe("react");
    expect(call.search.q).toBeUndefined();
  });

  it("renders a visible label for the search input, with the placeholder as a hint only", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false, totalMatches: 1 });

    render(<BlogContent page={1} query="convex" />);

    const label = screen.getByText(/search blog posts/i);
    expect(label.tagName).toBe("LABEL");
    expect(label).not.toHaveClass("sr-only");
    expect(label).toHaveClass("input-label");
    expect(label).toBeVisible();

    const input = screen.getByLabelText(/search blog posts/i);
    expect(label).toHaveAttribute("for", input.id);
    expect(screen.getByPlaceholderText("Search posts...")).toBe(input);
  });

  it("gives the clear button a 44px touch target", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false, totalMatches: 1 });

    render(<BlogContent page={1} query="convex" />);

    const clear = screen.getByRole("button", { name: /clear search/i });
    expect(clear).toHaveClass("size-11");
    expect(clear).not.toHaveClass("size-8");
  });

  it("carries the latest category and tag when a prop change lands mid-debounce", () => {
    vi.useFakeTimers();
    primeResult({ posts: [post("post-1", "Post one")], hasNext: false });

    const { rerender } = render(<BlogContent page={1} category="devops" tag="react" />);
    fireEvent.change(screen.getByLabelText(/search blog posts/i), {
      target: { value: "convex" },
    });
    vi.advanceTimersByTime(100);

    rerender(<BlogContent page={1} category="writing" tag="docker" />);
    vi.advanceTimersByTime(200);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/blog",
      search: { page: 1, category: "writing", tag: "docker", q: "convex" },
      replace: true,
    });
  });
});
