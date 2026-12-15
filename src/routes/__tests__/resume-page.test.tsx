import type { ComponentType, ReactNode } from "react";
import { Suspense } from "react";
import { convexQuery } from "@convex-dev/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../convex/_generated/api";
import { Route as ResumeRoute } from "../resume";

// Mutable loader-data seam for the createFileRoute mock: mimics serialized SSR
// loader data arriving on an empty client cache.
const loaderData = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

afterEach(() => {
  loaderData.current = {};
});

// Route-test convention: createFileRoute returns the options object, so the
// loader and component are reachable without booting a router.
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    ...(options as Record<string, unknown>),
    useLoaderData: () => loaderData.current,
  }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

// The button reads Convex through convex/react, which needs a client context
// this harness does not provide. A marker keeps its single placement visible.
vi.mock("../../components/features/DownloadResumeButton", () => ({
  DownloadResumeButton: () => <button type="button">Download PDF</button>,
}));

// Seo reads router/Convex state; render a marker so its presence is asserted.
vi.mock("../../components/seo", () => ({
  Seo: ({ title, description }: { title: string; description: string }) => (
    <div data-testid="seo" data-title={title} data-description={description} />
  ),
}));

interface LoaderArgs {
  context: { queryClient: QueryClient };
}

type LoaderFn = (args: LoaderArgs) => Promise<unknown>;

// as-cast justified: the createFileRoute mock returns the options object at
// runtime while the import keeps the real route types.
function loaderOf(route: unknown): LoaderFn {
  return (route as { loader: LoaderFn }).loader;
}

// as-cast justified: same mock seam — the raw options object carries the
// component the router would render.
function componentOf(route: unknown): ComponentType {
  return (route as { component: ComponentType }).component;
}

const resumeLoader = loaderOf(ResumeRoute);
const Resume = componentOf(ResumeRoute);

/** Every query rejects — an unreachable Convex backend. */
function rejectingClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: async () => {
          throw new Error("backend unreachable");
        },
        staleTime: Infinity,
        retry: false,
      },
    },
  });
}

/** A disconnected client whose query promise never settles. */
function neverSettlingClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: () => new Promise<never>(() => undefined),
        retry: false,
      },
    },
  });
}

const profile = {
  _id: "profile-1",
  fullName: "Ada Lovelace",
  title: "Software Engineer",
  email: "ada@example.com",
  location: "London",
  summary: "Builds analytical engines.",
  services: ["Consulting"],
  interests: ["Algorithms"],
};

const experiences = [
  {
    _id: "exp-1",
    role: "Senior Engineer",
    company: "Analytical Engines",
    startDate: "2020-01-01",
    description: "Designed the engine.",
  },
];

const education = [
  {
    _id: "edu-1",
    degree: "BSc",
    institution: "University of London",
    field: "Mathematics",
    startDate: "2018-09-01",
  },
];

const skills = [{ _id: "skill-1", name: "TypeScript", category: "frontend", proficiency: 95 }];

const certifications = [
  {
    _id: "cert-1",
    name: "Cloud Architect",
    issuer: "Cloud Org",
    issueDate: "2023-05-01",
  },
];

function renderResume() {
  return render(
    <QueryClientProvider client={neverSettlingClient()}>
      <Suspense fallback={<p>resume-skeleton</p>}>
        <Resume />
      </Suspense>
    </QueryClientProvider>
  );
}

describe("resume page", () => {
  it("renders every section and the PDF button from loader data", () => {
    loaderData.current = { profile, experiences, education, skills, certifications };

    renderResume();

    expect(screen.getByTestId("seo")).toHaveAttribute("data-title", "Resume");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Ada Lovelace" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Experience" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Education" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Certifications" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Senior Engineer" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "BSc" })).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByText("Cloud Architect")).toBeInTheDocument();
    expect(screen.getByText("Cloud Org")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Download PDF" })).toHaveLength(1);
    expect(screen.queryByText("resume-skeleton")).not.toBeInTheDocument();
  });

  it("degraded loader resolves with empty fallbacks and the page renders defined empty states", async () => {
    const queryClient = rejectingClient();
    const result = await resumeLoader({ context: { queryClient } });

    expect(result).toEqual({
      profile: null,
      experiences: [],
      education: [],
      certifications: [],
      skills: [],
    });
    expect(queryClient.getQueryData(convexQuery(api.resume.getProfile, {}).queryKey)).toBeNull();
    expect(queryClient.getQueryData(convexQuery(api.resume.getExperiences, {}).queryKey)).toEqual(
      []
    );
    expect(queryClient.getQueryData(convexQuery(api.resume.getEducation, {}).queryKey)).toEqual([]);
    expect(
      queryClient.getQueryData(convexQuery(api.resume.getCertifications, {}).queryKey)
    ).toEqual([]);
    expect(queryClient.getQueryData(convexQuery(api.skills.listVisible, {}).queryKey)).toEqual([]);

    loaderData.current = result as Record<string, unknown>;
    renderResume();

    expect(screen.getByRole("heading", { level: 1, name: "Full Name" })).toBeInTheDocument();
    expect(screen.getByText("No experience data found.")).toBeInTheDocument();
    expect(screen.getByText("No education data found.")).toBeInTheDocument();
    expect(screen.getByText("No certifications data found.")).toBeInTheDocument();
    expect(screen.getByText("No skills found in this category.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Download PDF" })).toHaveLength(1);
    expect(screen.queryByText("resume-skeleton")).not.toBeInTheDocument();
  });
});
