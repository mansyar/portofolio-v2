import { Component, type ComponentType, type ReactNode } from "react";
import { Suspense } from "react";
import { act, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../../convex/_generated/api";
import { degradeQuery } from "../../lib/convex/degrade-query";
import { Route as AboutRoute } from "../about";
import { Route as BlogIndexRoute } from "../blog.index";
import { Route as BlogSlugRoute } from "../blog.$slug";
import { Route as ProjectsIndexRoute } from "../projects.index";
import { Route as ProjectsSlugRoute } from "../projects.$slug";
import { Route as ResumeRoute } from "../resume";
import { Route as SkillsRoute } from "../skills";
import { Route as UsesRoute } from "../uses";
import { ProfileSection } from "../../components/features/about/ProfileSection";
import { ExperienceSection } from "../../components/features/about/ExperienceSection";
import { EducationSection } from "../../components/features/about/EducationSection";
import { BlogContent } from "../../components/features/blog/BlogContent";
import { TagCloud } from "../../components/features/TagCloud";
import { ProjectsGrid } from "../../components/features/projects/ProjectsGrid";
import { SkillsGrid } from "../../components/features/skills/SkillsGrid";
import { UsesContent } from "../../components/features/uses/UsesContent";

// Mutable loader-data seam for the createFileRoute mock below: hydration tests
// set what `Route.useLoaderData()` returns, mimicking serialized SSR loader
// data arriving on an empty client cache.
const loaderData = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

afterEach(() => {
  loaderData.current = {};
});

// The route-test convention in this repository: return the options object so the
// loader is reachable without booting a router. `useParams`/`useSearch` are
// stubbed so the slug components can render their empty state under test.
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    ...(options as Record<string, unknown>),
    useParams: () => ({ slug: "missing-slug" }),
    useSearch: () => ({ page: 1 }),
    useLoaderData: () => loaderData.current,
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

// Seo likewise reads Convex/router state this harness does not provide; the
// blog index route component renders it, and it is unrelated to degradation.
vi.mock("../../components/seo", () => ({
  Seo: () => null,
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
const resumeLoader = loaderOf(ResumeRoute);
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

/**
 * A client whose fetch never settles — the disconnected ConvexReactClient
 * case (query promise queued until the websocket connects). Combined with an
 * empty cache it simulates client hydration after SSR.
 */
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

/**
 * A client that rejects until `recover()` is called, then succeeds with the
 * given record — models a backend that comes back mid-session (F4).
 */
function flipClient(record: unknown) {
  let recovered = false;
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: async () => {
          if (!recovered) throw new Error("backend unreachable");
          return record;
        },
        staleTime: Infinity,
        retry: false,
      },
    },
  });
  return {
    client,
    recover: () => {
      recovered = true;
    },
  };
}

/** Stands in for the route-level error component in the F5 render test. */
class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? <p>route-error-fallback</p> : this.props.children;
  }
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

  it("blog index resolves and seeds the empty listing and tag fallbacks", async () => {
    const queryClient = rejectingClient();

    // Loader data carries both results across SSR hydration as initialData.
    await expect(blogIndexLoader({ context: { queryClient }, deps: { page: 1 } })).resolves.toEqual(
      {
        listing: { posts: [], hasNext: false, totalMatches: 0 },
        tags: [],
      }
    );

    expect(
      queryClient.getQueryData(
        convexQuery(api.blog.listPublished, { page: 1, pageSize: 9 }).queryKey
      )
    ).toEqual({ posts: [], hasNext: false, totalMatches: 0 });
    expect(queryClient.getQueryData(convexQuery(api.blog.getTagsWithCounts, {}).queryKey)).toEqual(
      []
    );
  });

  it("blog slug resolves (no notFound) and seeds null when the query rejects", async () => {
    const queryClient = rejectingClient();

    await expect(
      blogSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } })
    ).resolves.toEqual({ post: null, degraded: true });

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

    await expect(projectsIndexLoader({ context: { queryClient } })).resolves.toEqual({
      projects: [],
    });

    expect(queryClient.getQueryData(convexQuery(api.projects.listVisible, {}).queryKey)).toEqual(
      []
    );
  });

  it("projects slug resolves (no notFound) and seeds null when the query rejects", async () => {
    const queryClient = rejectingClient();

    await expect(
      projectsSlugLoader({ context: { queryClient }, params: { slug: "missing-slug" } })
    ).resolves.toEqual({ project: null, degraded: true });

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

    await expect(skillsLoader({ context: { queryClient } })).resolves.toEqual({ skills: [] });

    expect(queryClient.getQueryData(convexQuery(api.skills.listVisible, {}).queryKey)).toEqual([]);
  });

  it("resume resolves and seeds empty fallbacks for all five queries", async () => {
    const queryClient = rejectingClient();

    // All five degraded results ride across SSR as loader data; each fallback
    // is also seeded under its query key for the matching section component.
    await expect(resumeLoader({ context: { queryClient } })).resolves.toEqual({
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
  });

  it("uses resolves and seeds the empty fallback", async () => {
    const queryClient = rejectingClient();

    await expect(usesLoader({ context: { queryClient } })).resolves.toEqual({ items: [] });

    expect(queryClient.getQueryData(convexQuery(api.uses.listVisible, {}).queryKey)).toEqual([]);
  });
});

describe("slug empty states from degraded loads", () => {
  it("renders the blog post empty state from the seeded fallback", async () => {
    const queryClient = rejectingClient();
    const result = await blogSlugLoader({
      context: { queryClient },
      params: { slug: "missing-slug" },
    });
    loaderData.current = result as Record<string, unknown>;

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
    const result = await projectsSlugLoader({
      context: { queryClient },
      params: { slug: "missing-slug" },
    });
    loaderData.current = result as Record<string, unknown>;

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

describe("slug loaders do not poison the cache with a degraded null (F4)", () => {
  it("blog slug resolves degraded twice on one rejecting client, then real data after recovery", async () => {
    const record = { _id: "post-1", title: "Recovered Post", slug: "recovered" };
    const { client, recover } = flipClient(record);
    const args = { context: { queryClient: client }, params: { slug: "recovered" } };

    await expect(blogSlugLoader(args)).resolves.toEqual({ post: null, degraded: true });
    // Second call on the same client: the seeded degraded null is still in
    // the cache, but must not be mistaken for a genuine null (no notFound).
    await expect(blogSlugLoader(args)).resolves.toEqual({ post: null, degraded: true });

    recover();
    await expect(blogSlugLoader(args)).resolves.toEqual({ post: record, degraded: false });
  });

  it("projects slug resolves degraded twice on one rejecting client, then real data after recovery", async () => {
    const record = { _id: "project-1", title: "Recovered Project", slug: "recovered" };
    const { client, recover } = flipClient(record);
    const args = { context: { queryClient: client }, params: { slug: "recovered" } };

    await expect(projectsSlugLoader(args)).resolves.toEqual({ project: null, degraded: true });
    await expect(projectsSlugLoader(args)).resolves.toEqual({ project: null, degraded: true });

    recover();
    await expect(projectsSlugLoader(args)).resolves.toEqual({
      project: record,
      degraded: false,
    });
  });
});

describe("reading components render from loader data on an empty client cache (F1)", () => {
  it("blog index listing and tag cloud render empty states without suspending", () => {
    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>blog-skeleton</p>}>
          <BlogContent page={1} initialListing={{ posts: [], hasNext: false, totalMatches: 0 }} />
        </Suspense>
        <Suspense fallback={<p>tags-skeleton</p>}>
          <TagCloud initialTags={[]} />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("No posts found.")).toBeInTheDocument();
    expect(screen.queryByText("blog-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByText("tags-skeleton")).not.toBeInTheDocument();
  });

  it("projects grid renders its empty state without suspending", () => {
    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>projects-skeleton</p>}>
          <ProjectsGrid initialProjects={[]} />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("No projects found.")).toBeInTheDocument();
    expect(screen.queryByText("projects-skeleton")).not.toBeInTheDocument();
  });

  it("skills grid renders its empty state without suspending", () => {
    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>skills-skeleton</p>}>
          <SkillsGrid category="all" initialSkills={[]} />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("No skills found in this category.")).toBeInTheDocument();
    expect(screen.queryByText("skills-skeleton")).not.toBeInTheDocument();
  });

  it("resume renders every section empty state from loader data without suspending", () => {
    loaderData.current = {
      profile: null,
      experiences: [],
      education: [],
      certifications: [],
      skills: [],
    };
    const Resume = componentOf(ResumeRoute);

    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>resume-skeleton</p>}>
          <Resume />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByRole("heading", { level: 1, name: "Full Name" })).toBeInTheDocument();
    expect(screen.getByText("No experience data found.")).toBeInTheDocument();
    expect(screen.getByText("No education data found.")).toBeInTheDocument();
    expect(screen.getByText("No certifications data found.")).toBeInTheDocument();
    expect(screen.getByText("No skills found in this category.")).toBeInTheDocument();
    expect(screen.queryByText("resume-skeleton")).not.toBeInTheDocument();
  });

  it("uses content renders its empty state without suspending", () => {
    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>uses-skeleton</p>}>
          <UsesContent initialItems={[]} />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("No items found.")).toBeInTheDocument();
    expect(screen.queryByText("uses-skeleton")).not.toBeInTheDocument();
  });

  it("blog slug detail renders its empty state from loader data without suspending", () => {
    loaderData.current = { post: null, degraded: true };
    const BlogPostDetail = componentOf(BlogSlugRoute);

    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>post-skeleton</p>}>
          <BlogPostDetail />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("Post unavailable")).toBeInTheDocument();
    expect(screen.queryByText("post-skeleton")).not.toBeInTheDocument();
  });

  it("project slug detail renders its empty state from loader data without suspending", () => {
    loaderData.current = { project: null, degraded: true };
    const ProjectDetail = componentOf(ProjectsSlugRoute);

    render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Suspense fallback={<p>project-skeleton</p>}>
          <ProjectDetail />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("Project unavailable")).toBeInTheDocument();
    expect(screen.queryByText("project-skeleton")).not.toBeInTheDocument();
  });

  it("real data wins over initialData once the client query resolves", async () => {
    const recovered = {
      _id: "project-1",
      title: "Recovered Project",
      slug: "recovered",
      shortDescription: "Back online",
      techStack: ["React"],
      thumbnailUrl: "",
      images: [],
      liveDemoUrl: "",
      githubUrl: "",
      fullDescription: "",
      challenge: "",
      approach: "",
      outcome: "",
      metrics: "",
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <Suspense fallback={<p>projects-skeleton</p>}>
          <ProjectsGrid initialProjects={[]} />
        </Suspense>
      </QueryClientProvider>
    );

    expect(screen.getByText("No projects found.")).toBeInTheDocument();

    // Once connected, real data pushed into the cache replaces the
    // initialData empty state.
    act(() => {
      queryClient.setQueryData(convexQuery(api.projects.listVisible, {}).queryKey, [recovered]);
    });

    expect(await screen.findByText("Recovered Project")).toBeInTheDocument();
    expect(screen.queryByText("No projects found.")).not.toBeInTheDocument();
  });
});

describe("blog index with a rejecting backend (F5)", () => {
  it("renders the listing empty state and no route error fallback", () => {
    loaderData.current = {
      listing: { posts: [], hasNext: false, totalMatches: 0 },
      tags: [],
    };
    const Blog = componentOf(BlogIndexRoute);

    render(
      <QueryClientProvider client={rejectingClient()}>
        <RouteErrorBoundary>
          <Blog />
        </RouteErrorBoundary>
      </QueryClientProvider>
    );

    expect(screen.queryByText("route-error-fallback")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Blog" })).toBeInTheDocument();
    expect(screen.getByText("No posts found.")).toBeInTheDocument();
  });
});
