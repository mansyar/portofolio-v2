import {
  convexReactMock,
  renderA11y,
  resetMockReturns,
  routerMock,
  screen,
  useToastMutationMock,
} from "../../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BlogPostForm } from "../BlogPostForm";
import { useQuery } from "convex/react";
import { useRouter } from "@tanstack/react-router";

vi.mock("convex/react", () => convexReactMock({ useQuery: true, useMutation: true }));

vi.mock("@tanstack/react-router", () => routerMock({ useRouter: true }));

vi.mock("../../hooks/use-toast-mutation", () => useToastMutationMock());

// The editor surface itself (contenteditable + aria-labelledby) is covered in
// src/components/editor/__tests__; stubbed here to keep this suite focused on
// the native form fields.
vi.mock("../editor/RichTextEditor", () => ({
  RichTextEditor: () => <div data-testid="rich-text-editor" />,
}));

describe("BlogPostForm label association (Phase 2 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [useQuery, []],
      [useRouter, { navigate: vi.fn() }],
    ]);
  });

  it("associates the main content fields with their visible labels", () => {
    renderA11y(<BlogPostForm mode="create" />);

    expect(screen.getByLabelText("Title")).toHaveAttribute("id", "blogpost-title");
    expect(screen.getByLabelText("Slug")).toHaveAttribute("id", "blogpost-slug");
    expect(screen.getByLabelText("Excerpt")).toHaveAttribute("id", "blogpost-excerpt");
  });

  it("associates the publishing sidebar fields with their visible labels", () => {
    renderA11y(<BlogPostForm mode="create" />);

    expect(screen.getByLabelText(/Schedule Publish/)).toHaveAttribute("id", "blogpost-scheduledAt");
    expect(screen.getByLabelText("Category")).toBe(screen.getByRole("combobox"));
    expect(screen.getByLabelText("Cover Image URL")).toBeInTheDocument();
  });
});
