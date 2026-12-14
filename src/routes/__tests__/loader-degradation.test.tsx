import type { ComponentType, ReactNode } from "react";
import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../../convex/_generated/api";
import { degradeQuery } from "../../lib/convex/degrade-query";
import { Route as AboutRoute } from "../about";
import { Route as BlogIndexRoute } from "../blog.index";
import { Route as BlogSlugRoute } from "../blog.$slug";
import { Route as ProjectsIndexRoute } from "../projects.index";
import { Route as ProjectsSlugRoute } from "../projects.$slug";
import { Route as SkillsRoute } from "../skills";
import { Route as UsesRoute } from "../uses";
import { ProfileSection } from "../../components/features/about/ProfileSection";
import { ExperienceSection } from "../../components/features/about/ExperienceSection";
import { EducationSection } from "../../components/features/about/EducationSection";

// The route-test convention in this repository: return the options object so the
// loader is reachable without booting a router. `useParams`/`useSearch` are
// stubbed so the slug components can render their empty state under test.
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    ...(options as Record<string, unknown>),
    useParams: () => ({ slug: "missing-slug" }),
    useSearch: () => ({ page: 1 }),
  }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  notFound: () => new Error("NOT_FOUND"),
  useNavigate: () => vi.fn(),
}));

// DownloadResumeButton reads Convex via convex/react, which needs a
// ConvexReactClient context this harness does not provide; the button is
// unrelated to loader degradation, so stub it out.
vi.mock("../../components/features/DownloadResumeButton", () => ({
  DownloadResumeButton: () => null,
}));

interface LoaderArgs {
  context: { queryClient: QueryClient };
  deps?: { page: number; category?: string; tag?: string; q?: string };
  params?: { slug: string };
}

type LoaderFn = (args: LoaderArgs) => Promise<unknown>;

// as-cast justified: the createFileRoute mock above returns the route's options
// object at runtime, while the imports keep the real route types.
function loaderOf(route: unknown): LoaderFn {
  return (route as { loader: LoaderFn }).loader;
}

// as-cast justified: same mock seam — the raw options object carries the
// component the router would render.
function componentOf(route: unknown): ComponentType {
  return (route as { component: ComponentType }).component;
}

const aboutLoader = loaderOf(AboutRoute);
const blogIndexLoader = loaderOf(BlogIndexRoute);
const blogSlugLoader = loaderOf(BlogSlugRoute);
const projectsIndexLoader = loaderOf(ProjectsIndexRoute);
const projectsSlugLoader = loaderOf(ProjectsSlugRoute);
const skillsLoader = loaderOf(SkillsRoute);
const usesLoader = loaderOf(UsesRoute);

/**
 * A query client whose every fetch rejects, simulating an unreachable Convex
 * backend. `convexQuery` supplies only a key, so `ensureQueryData` in the
 * loaders resolves through this default `queryFn`.
 */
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

/** A query client whose fetch succeeds with `null` (a genuine missing record). */
function nullClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: async () => null,
        staleTime: Infinity,
        retry: false,
      },
    },
  });
}

describe("degradeQuery helper", () => {
  it("resolves real data with degraded: false on success", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const result = await degradeQuery(
      queryClient,
      { queryKey: ["helper-success"], queryFn: async (): Promise<string[]> => ["real"] },
      []
    );

    expect(result).toEqual({ data: ["real"], degraded: false });
    expect(queryClient.getQueryData(["helper-success"])).toEqual(["real"]);
  });

  it("resolves the fallback with degraded: true and seeds the cache on rejection", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const result = await degradeQuery(
      queryClient,
      {
        queryKey: ["helper-failure"],
        queryFn: async (): Promise<string[]> => {
          throw new Error("backend unreachable");
        },
      },
      []
    );

    expect(result).toEqual({ data: [], degraded: true });
    expect(queryClient.getQueryData(["helper-failure"])).toEqual([]);
  });

  it("degrades after a single attempt even when retries are allowed", async () => {
    // No retry:false client defaults here: degradeQuery must force a single
    // attempt itself, despite a caller-supplied retry, so an unreachable
    // backend degrades promptly instead of after the retry backoff.
    const queryClient = new QueryClient();
    const queryFn = vi.fn(async (): Promise<string[]> => {
      throw new Error("backend unreachable");
    });

    const result = await degradeQuery(
      queryClient,
      { queryKey: ["helper-no-retry"], queryFn, retry: 3 },
      []
    );

    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ data: [], degraded: true });
    expect(queryClient.getQueryData(["helper-no-retry"])).toEqual([]);
  });

  it("degrades a never-settling query at the timeout bound", async () => {
    // A disconnected ConvexReactClient leaves its query promise pending
    // forever (queued until the websocket connects, never rejecting), so
    // only the timeout race can settle the load. A short bound override
    // keeps this deterministic and fast — no real multi-second wait.
    const queryClient = new QueryClient();
    const queryFn = vi.fn((): Promise<string[]> => new Promise<string[]>(() => undefined));

    const result = await degradeQuery(
      queryClient,
      { queryKey: ["helper-never-settles"], queryFn },
      [],
      50
    );

    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ data: [], degraded: true });
    expect(queryClient.getQueryData(["helper-never-settles"])).toEqual([]);
  });
});

describe("public loaders degrade when Convex rejects", () => {
  it("about resolves and seeds empty fallbacks for all three queries", async () => {
    const queryClient = rejectingClient();

    // The loader also returns the degraded data: loader data is serialized
    // through SSR, so the sections receive it at hydration even though the
    // server query-cache seed never reaches the client cache.
    await expect(aboutLoader({ context: { queryClient } })).resolves.toEqual({
      profile: null,
      experiences: [],
      education: [],
    });

    expect(queryClient.getQueryData(convexQuery(api.resume.getProfile, {}).queryKey)).toBeNull();
    expect(queryClient.getQueryData(convexQuery(api.resume.getExperiences, {}).queryKey)).toEqual(
      []
    );
    expect(queryClient.getQueryData(convexQuery(api.resume.getEducation, {}).queryKey)).toEqual([]);
  });

  it("blog index resolves and seeds the empty listing fallback", async () => {
    const queryClient = rejectingClient();

    await expect(
      blogIndexLoader({ context: { queryClient }, deps: { page: 1 } })
    ).resolves.toBeUndefined();

    expect(
      queryClient.getQueryData(
        convexQuery(api.blog.listPublished, { page: 1, pageSize: 9 }).queryKey
      )
    ).toEqual({ posts: [], hasNext: false, totalMatches: 0 });
  });

  it("blog slug resolves (no notFound) and seeds null when the query rejects", async () => {
    const queryClient = rejectingClient();

    await expect(
      blogSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } })
    ).resolves.toBeUndefined();

    expect(
      queryClient.getQueryData(convexQuery(api.blog.bySlug, { slug: "missing-slug" }).queryKey)
    ).toBeNull();
  });

  it("blog slug still throws notFound when a successful query returns null", async () => {
    const queryClient = nullClient();

    await expect(
      blogSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } })
    ).rejects.toThrow("NOT_FOUND");
  });

  it("projects index resolves and seeds the empty fallback", async () => {
    const queryClient = rejectingClient();

    await expect(projectsIndexLoader({ context: { queryClient } })).resolves.toBeUndefined();

    expect(queryClient.getQueryData(convexQuery(api.projects.listVisible, {}).queryKey)).toEqual(
      []
    );
  });

  it("projects slug resolves (no notFound) and seeds null when the query rejects", async () => {
    const queryClient = rejectingClient();

    await expect(
      projectsSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } })
    ).resolves.toBeUndefined();

    expect(
      queryClient.getQueryData(convexQuery(api.projects.bySlug, { slug: "missing-slug" }).queryKey)
    ).toBeNull();
  });

  it("projects slug still throws notFound when a successful query returns null", async () => {
    const queryClient = nullClient();

    await expect(
      projectsSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } })
    ).rejects.toThrow("NOT_FOUND");
  });

  it("skills resolves and seeds the empty fallback", async () => {
    const queryClient = rejectingClient();

    await expect(skillsLoader({ context: { queryClient } })).resolves.toBeUndefined();

    expect(queryClient.getQueryData(convexQuery(api.skills.listVisible, {}).queryKey)).toEqual([]);
  });

  it("uses resolves and seeds the empty fallback", async () => {
    const queryClient = rejectingClient();

    await expect(usesLoader({ context: { queryClient } })).resolves.toBeUndefined();

    expect(queryClient.getQueryData(convexQuery(api.uses.listVisible, {}).queryKey)).toEqual([]);
  });
});

describe("slug empty states from degraded loads", () => {
  it("renders the blog post empty state from the seeded fallback", async () => {
    const queryClient = rejectingClient();
    await blogSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } });

    const BlogPostDetail = componentOf(BlogSlugRoute);
    render(
      <QueryClientProvider client={queryClient}>
        <Suspense fallback={<p>post-skeleton</p>}>
          <BlogPostDetail />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("Post unavailable")).toBeInTheDocument();
    expect(screen.queryByText("post-skeleton")).not.toBeInTheDocument();
  });

  it("renders the project empty state from the seeded fallback", async () => {
    const queryClient = rejectingClient();
    await projectsSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } });

    const ProjectDetail = componentOf(ProjectsSlugRoute);
    render(
      <QueryClientProvider client={queryClient}>
        <Suspense fallback={<p>project-skeleton</p>}>
          <ProjectDetail />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("Project unavailable")).toBeInTheDocument();
    expect(screen.queryByText("project-skeleton")).not.toBeInTheDocument();
  });
});

describe("about sections render from loader data on an empty client cache", () => {
  it("renders empty states from initialData without suspending when the query never settles", () => {
    // Client-hydration simulation: the client QueryClient starts empty (the
    // server cache seed is not dehydrated across SSR) and the disconnected
    // client's query promise never settles. The loader-provided initialData
    // must carry the degraded fallbacks so the sections render immediately
    // instead of suspending behind their fallbacks forever.
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          queryFn: () => new Promise<never>(() => undefined),
          retry: false,
        },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <Suspense fallback={<p>profile-skeleton</p>}>
          <ProfileSection initialProfile={null} />
        </Suspense>
        <Suspense fallback={<p>experience-skeleton</p>}>
          <ExperienceSection initialExperiences={[]} />
        </Suspense>
        <Suspense fallback={<p>education-skeleton</p>}>
          <EducationSection initialEducation={[]} />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByRole("heading", { level: 1, name: "Full Name" })).toBeInTheDocument();
    expect(screen.getByText("No experience data found.")).toBeInTheDocument();
    expect(screen.getByText("No education data found.")).toBeInTheDocument();
    expect(screen.queryByText("profile-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByText("experience-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByText("education-skeleton")).not.toBeInTheDocument();
  });
});
