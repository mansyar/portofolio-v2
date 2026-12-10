import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useNavigate: () => mockNavigate,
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

function primeResult(result: { posts: unknown[]; hasNext: boolean }) {
  mockUseSuspenseQuery.mockReturnValue({ data: result });
}

describe("BlogContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    expect(screen.queryByRole("button", { name: /next page/i })).not.toBeInTheDocument();
  });

  it("keeps Prev available on a beyond-end page with the empty state", () => {
    primeResult({ posts: [], hasNext: false });

    render(<BlogContent page={5} />);

    expect(screen.getByText(/no posts found/i)).toBeInTheDocument();
    expect(screen.getByText("Page 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous page/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /next page/i })).toBeDisabled();
  });

  it("renders prev/current/next pagination from hasNext", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: true });

    render(<BlogContent page={1} />);

    expect(screen.getByText("Page 1")).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: /previous page/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next page/i })).toBeEnabled();
  });

  it("navigates with ?page=N while preserving category and tag", () => {
    primeResult({ posts: [post("post-1", "Post one")], hasNext: true });

    render(<BlogContent page={2} category="devops" tag="react" />);

    fireEvent.click(screen.getByRole("button", { name: /next page/i }));
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/blog",
      search: { page: 3, category: "devops", tag: "react" },
    });

    fireEvent.click(screen.getByRole("button", { name: /previous page/i }));
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/blog",
      search: { page: 1, category: "devops", tag: "react" },
    });
  });
});
