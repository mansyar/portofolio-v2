// biome-ignore-all lint/a11y/useValidAriaRole: ProjectCaseStudyMeta's `role` prop is the project role (job title), not an ARIA role attribute.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProjectCaseStudyMeta } from "../ProjectCaseStudyMeta";

describe("ProjectCaseStudyMeta", () => {
  it("renders only the role when timeline is absent", () => {
    render(<ProjectCaseStudyMeta role="Lead Developer" />);

    expect(screen.getByText("ROLE")).toBeInTheDocument();
    expect(screen.getByText("Lead Developer")).toBeInTheDocument();
    expect(screen.queryByText("TIMELINE")).not.toBeInTheDocument();
  });

  it("renders only the timeline when role is absent", () => {
    render(<ProjectCaseStudyMeta timeline="Jan 2025 - Jun 2025" />);

    expect(screen.getByText("TIMELINE")).toBeInTheDocument();
    expect(screen.getByText("Jan 2025 - Jun 2025")).toBeInTheDocument();
    expect(screen.queryByText("ROLE")).not.toBeInTheDocument();
  });

  it("renders both role and timeline when both are present", () => {
    render(<ProjectCaseStudyMeta role="Lead Developer" timeline="6 months" />);

    expect(screen.getByText("Lead Developer")).toBeInTheDocument();
    expect(screen.getByText("6 months")).toBeInTheDocument();
  });

  it("renders nothing when neither role nor timeline nor metrics are present", () => {
    const { container } = render(<ProjectCaseStudyMeta />);

    expect(container.firstChild).toBeNull();
  });

  it("renders metrics as a Markdown block when present", async () => {
    render(<ProjectCaseStudyMeta metrics="**50%** faster" />);

    expect(await screen.findByText("50%")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /METRICS/ })).toBeInTheDocument();
  });

  it("renders metrics without an outcome", async () => {
    render(<ProjectCaseStudyMeta metrics="3x conversions" />);

    expect(await screen.findByText("3x conversions")).toBeInTheDocument();
  });

  it("renders nothing when metrics is absent", () => {
    const { container } = render(<ProjectCaseStudyMeta role="Contributor" />);

    expect(screen.queryByRole("heading", { name: /METRICS/ })).not.toBeInTheDocument();
    expect(container.querySelector("h2")).toBeNull();
  });

  it("renders nothing for whitespace-only role, timeline, and metrics", () => {
    const { container } = render(<ProjectCaseStudyMeta role="   " timeline="    " metrics="  " />);

    expect(container.firstChild).toBeNull();
  });
});
