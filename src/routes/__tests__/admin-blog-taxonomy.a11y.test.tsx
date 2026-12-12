import {
  convexReactMock,
  renderA11y,
  resetMockReturns,
  routerMock,
  within,
} from "../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { CategoriesAdmin } from "../admin/blog/categories";
import { TagsAdmin } from "../admin/blog/tags";
import { useQuery, useMutation } from "convex/react";

vi.mock("convex/react", () => convexReactMock({ useQuery: true, useMutation: true }));

vi.mock("@tanstack/react-router", () => routerMock({ createFileRoute: true, link: "simple" }));

describe("Blog taxonomy create-form label association (Phase 2 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [useQuery, []],
      [useMutation, vi.fn()],
    ]);
  });

  it("associates the category form labels with their inputs", () => {
    const { container } = renderA11y(<CategoriesAdmin />);
    const form = container.querySelector("form");
    expect(form).not.toBeNull();

    const scoped = within(form as HTMLElement);
    expect(scoped.getByLabelText(/Name/)).toHaveAttribute("id", "category-name");
    expect(scoped.getByLabelText(/Slug/)).toHaveAttribute("id", "category-slug");
  });

  it("associates the tag form labels with their inputs", () => {
    const { container } = renderA11y(<TagsAdmin />);
    const form = container.querySelector("form");
    expect(form).not.toBeNull();

    const scoped = within(form as HTMLElement);
    expect(scoped.getByLabelText(/Name/)).toHaveAttribute("id", "tag-name");
    expect(scoped.getByLabelText(/Slug/)).toHaveAttribute("id", "tag-slug");
  });
});
