import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "../pagination";

describe("Pagination", () => {
  it("disables Prev on the first page and enables Next when a further page exists", () => {
    render(<Pagination page={1} hasNext onPageChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: /previous page/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next page/i })).toBeEnabled();
    expect(screen.getByText("Page 1")).toHaveAttribute("aria-current", "page");
  });

  it("disables Next when hasNext is false and enables Prev past page 1", () => {
    render(<Pagination page={3} hasNext={false} onPageChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: /previous page/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /next page/i })).toBeDisabled();
    expect(screen.getByText("Page 3")).toHaveAttribute("aria-current", "page");
  });

  it("reports the adjacent page numbers through onPageChange", () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} hasNext onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole("button", { name: /previous page/i }));
    fireEvent.click(screen.getByRole("button", { name: /next page/i }));

    expect(onPageChange.mock.calls).toEqual([[1], [3]]);
  });

  it("keeps the current page on the AA filled token, never the raw orange", () => {
    render(<Pagination page={1} hasNext onPageChange={vi.fn()} />);

    const current = screen.getByText("Page 1");
    expect(current.className).toContain("bg-ubuntu-orange-filled");
    expect(current.className.split(" ")).not.toContain("bg-ubuntu-orange");
    expect(current.className).toContain("text-white");
  });
});
