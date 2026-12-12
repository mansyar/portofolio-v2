import {
  convexReactMock,
  renderA11y,
  resetMockReturns,
  routeComponent,
  routerMock,
  screen,
} from "../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Route as BlogRoute } from "../admin/blog";
import { useQuery, useMutation } from "convex/react";

const BlogAdmin = routeComponent(BlogRoute);

vi.mock("convex/react", () => convexReactMock({ useQuery: true, useMutation: true }));

vi.mock("@tanstack/react-router", () => routerMock({ createFileRoute: true, link: "simple" }));

const posts = [
  {
    _id: "p1",
    title: "First Post",
    slug: "first-post",
    status: "published",
    readingTime: 4,
    publishedAt: Date.UTC(2026, 0, 1),
  },
];

describe("Blog admin status region and action types (Phase 6 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [useQuery, posts],
      [useMutation, vi.fn()],
    ]);
  });

  it("exposes the post count as a status region", () => {
    renderA11y(<BlogAdmin />);

    expect(screen.getByRole("status")).toHaveTextContent("1 posts found.");
  });

  it("keeps the row action buttons explicit-typed and reachable by name", () => {
    renderA11y(<BlogAdmin />);

    expect(screen.getByRole("button", { name: "PUBLISHED" })).toHaveAttribute("type", "button");
    expect(screen.getByRole("button", { name: "Delete Post" })).toHaveAttribute("type", "button");
  });
});
