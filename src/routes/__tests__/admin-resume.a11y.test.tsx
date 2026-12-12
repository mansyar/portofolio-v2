import {
  convexReactMock,
  renderA11y,
  resetMockReturns,
  routeComponent,
  routerMock,
  screen,
} from "../../test-utils/a11y-harness";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Route as ResumeRoute } from "../admin/resume";
import { useQuery, useMutation } from "convex/react";

const AdminResumePage = routeComponent(ResumeRoute);

vi.mock("convex/react", () => convexReactMock({ useQuery: true, useMutation: true }));

vi.mock("@tanstack/react-router", () => routerMock({ createFileRoute: true }));

const profile = {
  fullName: "Ansyar",
  services: ["React"],
  interests: ["Open Source"],
};

describe("AdminResume label association and button types (Phase 6 a11y)", () => {
  beforeEach(() => {
    resetMockReturns([
      [useQuery, profile],
      [useMutation, vi.fn()],
    ]);
  });

  it("gives every tab button an explicit type and a resolved accessible name", () => {
    renderA11y(<AdminResumePage />);

    for (const tab of ["Profile", "Experience", "Education", "Certifications"]) {
      expect(screen.getByRole("button", { name: tab })).toHaveAttribute("type", "button");
    }
  });

  it("associates the profile form labels with their controls through htmlFor/id", () => {
    renderA11y(<AdminResumePage />);

    expect(screen.getByLabelText("Full Name")).toHaveAttribute("id", "resume-profile-fullName");
    expect(screen.getByLabelText("Title")).toHaveAttribute("id", "resume-profile-title");
    expect(screen.getByLabelText("Email")).toHaveAttribute("id", "resume-profile-email");
    expect(screen.getByLabelText("Summary")).toHaveAttribute("id", "resume-profile-summary");
  });

  it("names the dynamic service and interest inputs with aria-label", () => {
    renderA11y(<AdminResumePage />);

    expect(screen.getByLabelText("Service 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Interest 1")).toBeInTheDocument();
  });

  it("keeps the submit button type=submit and the resume download button type=button", async () => {
    renderA11y(<AdminResumePage />);

    expect(screen.getByRole("button", { name: "Save Profile" })).toHaveAttribute("type", "submit");
    // DownloadResumeButton renders after the client-mount effect.
    expect(await screen.findByRole("button", { name: "Download PDF" })).toHaveAttribute(
      "type",
      "button"
    );
  });
});
