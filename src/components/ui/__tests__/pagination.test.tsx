import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "../pagination";

// The global router mock drops `search` and className, so this file forwards
// them like mobile-nav.test.tsx does: hrefs carry the page and filters.
type MockLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  to: string;
  search?: Record<string, string | number | undefined>;
  children?: ReactNode;
};

vi.mock("@tanstack/react-router", () => ({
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

describe("Pagination", () => {
  it("renders Prev as an inert disabled link on the first page and Next as a link", () => {
    render(<Pagination page={1} hasNext />);

    const prev = screen.getByRole("link", { name: /previous page/i });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    expect(prev).toHaveAttribute("tabindex", "-1");
    expect(prev).toHaveAttribute("href", "/blog?page=1");

    expect(screen.getByRole("link", { name: /next page/i })).toHaveAttribute(
      "href",
      "/blog?page=2"
    );
    expect(screen.getByText("Page 1")).toHaveAttribute("aria-current", "page");
  });

  it("renders Next as an inert disabled link without a further page and Prev as a link", () => {
    render(<Pagination page={3} hasNext={false} />);

    expect(screen.getByRole("link", { name: /previous page/i })).toHaveAttribute(
      "href",
      "/blog?page=2"
    );

    const next = screen.getByRole("link", { name: /next page/i });
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveAttribute("tabindex", "-1");
    expect(next).toHaveAttribute("href", "/blog?page=3");

    expect(screen.getByText("Page 3")).toHaveAttribute("aria-current", "page");
  });

  it("preserves the active category and tag filters in both hrefs", () => {
    render(<Pagination page={2} hasNext category="dev" tag="web" />);

    expect(screen.getByRole("link", { name: /previous page/i })).toHaveAttribute(
      "href",
      "/blog?page=1&category=dev&tag=web"
    );
    expect(screen.getByRole("link", { name: /next page/i })).toHaveAttribute(
      "href",
      "/blog?page=3&category=dev&tag=web"
    );
  });

  it("keeps the current page on the AA filled token, never the raw orange", () => {
    const { container } = render(<Pagination page={1} hasNext />);

    const current = screen.getByText("Page 1");
    expect(current.className).toContain("bg-(--color-ubuntu-orange-filled)");
    expect(current.className).toContain("border-(--color-ubuntu-orange-filled)");
    expect(current.className.split(" ")).not.toContain("bg-ubuntu-orange");
    expect(current.className).toContain("text-white");
    expect(current.className).toContain("h-11");

    expect(screen.getByRole("link", { name: /next page/i }).className).toContain(
      "bg-(--color-surface)"
    );
    expect(screen.getByRole("link", { name: /next page/i }).className).toContain("min-w-11");
    expect(container.querySelector('[aria-label="Previous page"]')?.className).toContain(
      "opacity-40"
    );
  });

  it("prevents the default on clicks of disabled controls so they stay inert", () => {
    render(<Pagination page={1} hasNext={false} />);

    expect(fireEvent.click(screen.getByRole("link", { name: /previous page/i }))).toBe(false);
    expect(fireEvent.click(screen.getByRole("link", { name: /next page/i }))).toBe(false);
  });
});
