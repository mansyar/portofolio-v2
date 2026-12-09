import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ProjectCard } from "../project-card";

describe("ProjectCard", () => {
  const mockProps = {
    title: "Test Project",
    slug: "test-project",
    shortDescription: "This is a test project",
    techStack: ["React", "TypeScript", "Convex"],
  };

  it("renders project title and description", () => {
    render(<ProjectCard {...mockProps} />);

    expect(screen.getByText("Test Project")).toBeInTheDocument();
    expect(screen.getByText("This is a test project")).toBeInTheDocument();
  });

  it("renders tech stack badges", () => {
    render(<ProjectCard {...mockProps} />);

    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByText("Convex")).toBeInTheDocument();
  });

  it("contains link to project details", () => {
    render(<ProjectCard {...mockProps} />);
    // The title should be wrapped in a link
    const link = screen.getByRole("link", { name: "Test Project" });
    expect(link).toBeInTheDocument();
  });

  it("shows a Read case study CTA when narrative content is present", () => {
    render(<ProjectCard {...mockProps} challenge="A hard problem" />);

    expect(screen.getByRole("link", { name: /Read case study/ })).toBeInTheDocument();
  });

  it("shows the CTA for a metrics-only project", () => {
    render(<ProjectCard {...mockProps} metrics="50% faster" />);

    expect(screen.getByRole("link", { name: /Read case study/ })).toBeInTheDocument();
  });

  it("hides the CTA for a pitch-only project", () => {
    render(<ProjectCard {...mockProps} />);

    expect(screen.queryByRole("link", { name: /Read case study/ })).not.toBeInTheDocument();
  });

  it("hides the CTA when narrative content is whitespace only", () => {
    render(<ProjectCard {...mockProps} outcome="   " />);

    expect(screen.queryByRole("link", { name: /Read case study/ })).not.toBeInTheDocument();
  });

  it("points the CTA at the project detail page", () => {
    render(<ProjectCard {...mockProps} metrics="50% faster" />);

    const cta = screen.getByRole("link", { name: /Read case study/ });
    // Without a RouterProvider the TanStack Link renders the unresolved
    // route template; the production router interpolates { slug } from params.
    expect(cta.getAttribute("href")).toContain("/projects/");
  });
});
