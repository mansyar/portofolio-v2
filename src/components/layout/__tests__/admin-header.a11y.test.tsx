import { asMock, renderA11y, screen, useAuthMock } from "../../../test-utils/a11y-harness";
import { describe, it, expect, vi } from "vitest";
import { AdminHeader } from "../AdminHeader";
import { useAuth } from "../../../hooks/use-auth";

vi.mock("../../../hooks/use-auth", () => useAuthMock());

describe("AdminHeader icon-only control (Phase 2 a11y)", () => {
  it("resolves an accessible name for the icon-only sidebar toggle button", () => {
    asMock(useAuth).mockReturnValue({ isLoading: false });
    renderA11y(<AdminHeader onToggleSidebar={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Toggle navigation sidebar" })).toBeInTheDocument();
  });
});
