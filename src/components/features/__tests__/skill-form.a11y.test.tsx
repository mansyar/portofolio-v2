import {
  renderA11y,
  resetMockReturns,
  routerMock,
  screen,
  useToastMutationMock,
} from "../../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SkillForm } from "../SkillForm";
import { useRouter } from "@tanstack/react-router";

vi.mock("../../../hooks/use-toast-mutation", () => useToastMutationMock());

vi.mock("@tanstack/react-router", () => routerMock({ useRouter: true }));

describe("SkillForm label association (Phase 6 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([[useRouter, { navigate: vi.fn() }]]);
  });

  it("associates the form labels with their controls through htmlFor/id", () => {
    renderA11y(<SkillForm mode="create" />);

    expect(screen.getByLabelText("Name")).toHaveAttribute("id", "name");
    expect(screen.getByLabelText("Icon (React Icon Name)")).toHaveAttribute("id", "icon");
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveAttribute("id", "category");
  });

  it("keeps the select chevron decorative so it cannot pollute the accessible name", () => {
    renderA11y(<SkillForm mode="create" />);

    const select = screen.getByRole("combobox", { name: "Category" });
    const chevron = select.parentElement?.querySelector("svg");
    expect(chevron).not.toBeNull();
    expect(chevron).toHaveAttribute("aria-hidden", "true");
  });
});
