import {
  convexReactMock,
  fireEvent,
  renderA11y,
  resetMockReturns,
  screen,
  useToastMutationMock,
} from "../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AdminSettings } from "../admin/settings";
import { useQuery } from "convex/react";

vi.mock("convex/react", () => convexReactMock({ useQuery: true }));

vi.mock("../../hooks/use-toast-mutation", () => useToastMutationMock());

const emptySettings = {
  siteTitle: "",
  metaDescription: "",
  defaultOgImage: "",
  socialTwitter: "",
  socialLinkedIn: "",
  socialGitHub: "",
};

describe("AdminSettings label association (Phase 2 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([[useQuery, emptySettings]]);
  });

  it("associates the site title field with its visible label", () => {
    renderA11y(<AdminSettings />);

    expect(screen.getByLabelText(/Site Title/)).toHaveAttribute("id", "settings-siteTitle");
  });

  it("associates every social-link field with its visible label", async () => {
    renderA11y(<AdminSettings />);

    fireEvent.click(screen.getByRole("button", { name: "SOCIAL_LINKS" }));

    expect(await screen.findByLabelText(/Twitter URL/)).toHaveAttribute(
      "id",
      "settings-socialTwitter"
    );
    expect(screen.getByLabelText(/LinkedIn URL/)).toHaveAttribute("id", "settings-socialLinkedIn");
    expect(screen.getByLabelText(/GitHub URL/)).toHaveAttribute("id", "settings-socialGitHub");
  });

  it("associates the seo-tab fields after switching tabs", async () => {
    renderA11y(<AdminSettings />);

    fireEvent.click(screen.getByRole("button", { name: "SEO_DEFAULTS" }));

    expect(await screen.findByLabelText(/Global Meta Description/)).toHaveAttribute(
      "id",
      "settings-metaDescription"
    );
    expect(screen.getByLabelText(/Default OG Image URL/)).toHaveAttribute(
      "id",
      "settings-defaultOgImage"
    );
  });
});
