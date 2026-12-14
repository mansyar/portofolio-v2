import type { ComponentType, ReactNode } from "react";
import { convexQuery } from "@convex-dev/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../convex/_generated/api";
import { SkillsSection } from "../../components/features/home/SkillsSection";
import { Route } from "../index";

// Mutable loader-data seam: hydration tests set what `Route.useLoaderData()`
// returns, mimicking serialized SSR loader data on an empty client cache.
const loaderData = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => ({
    ...(config as Record<string, unknown>),
    useLoaderData: () => loaderData.current,
  }),
  Link: ({ children, to }: { children?: ReactNode; to?: string }) => (
    <a href={typeof to === "string" ? to : undefined}>{children}</a>
  ),
  useLocation: () => ({ pathname: "/" }),
}));

vi.mock("convex/react", () => ({
  useQuery: () => undefined,
}));

const Home = (Route as unknown as { component: ComponentType }).component;
const homeLoader = (Route as unknown as { loader: (args: unknown) => Promise<unknown> }).loader;

/** A client whose fetch never settles (disconnected ConvexReactClient). */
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

function rejectingClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: () => Promise.reject(new Error("Convex unreachable")),
        retry: false,
      },
    },
  });
}

function seededClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: Infinity,
      },
    },
  });
  queryClient.setQueryData(convexQuery(api.skills.listVisible, {}).queryKey, [
    { _id: "skill-1", name: "TypeScript", category: "frontend", proficiency: 95 },
  ]);
  queryClient.setQueryData(convexQuery(api.projects.listFeatured, {}).queryKey, [
    {
      _id: "project-1",
      title: "Seeded Project",
      slug: "seeded-project",
      shortDescription: "Seeded description",
      techStack: [],
    },
  ]);
  queryClient.setQueryData(convexQuery(api.blog.listRecent, { limit: 3 }).queryKey, [
    {
      _id: "post-1",
      title: "Seeded Post",
      slug: "seeded-post",
      excerpt: "Seeded excerpt",
      publishedAt: 1700000000000,
      readingTime: 3,
    },
  ]);
  return queryClient;
}

async function flushSettledQueries() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe("home degradation with backend unreachable", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    loaderData.current = {};
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders section empty states and the static shell when queries reject", async () => {
    // The per-section boundaries log the caught rejection like any error
    // boundary; silence the expected noise (same pattern as
    // TerminalSession.test.tsx).
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { container, unmount } = render(
        <QueryClientProvider client={rejectingClient()}>
          <Home />
        </QueryClientProvider>
      );
      await flushSettledQueries();

      // Each rejected section shows its empty state, not the route error
      // fallback and not a blank crash.
      expect(screen.getByText("No skills found.")).toBeTruthy();
      expect(screen.getByText("No featured projects found.")).toBeTruthy();
      expect(screen.getByText("No blog posts found.")).toBeTruthy();
      expect(screen.queryByText(/Something went wrong/)).toBeNull();

      // Section headings (and their links) survive with the empty state.
      expect(screen.getByRole("heading", { name: "Technical Skills" })).toBeTruthy();
      expect(screen.getByRole("heading", { name: "Featured Projects" })).toBeTruthy();
      expect(screen.getByRole("heading", { name: "Latest from Blog" })).toBeTruthy();

      // The terminal tolerates the missing featured projects: its session
      // renders with an empty project list instead of the error fallback.
      // Advance the fake timers so the typed session reaches its first
      // command line.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });
      const terminalViewport = container.querySelector(".terminal-session__viewport");
      expect(terminalViewport).not.toBeNull();
      expect(terminalViewport?.textContent).toContain("ls projects");

      // Static shell intact: hero and contact CTA are outside the data
      // sections and render regardless of the backend.
      expect(screen.getByRole("heading", { name: /Muhammad Ansyar Rafi Putra/ })).toBeTruthy();
      expect(screen.getByText("Let's Work Together")).toBeTruthy();
      expect(screen.getByText("Get in Touch")).toBeTruthy();
      unmount();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("still renders real data when queries succeed (happy path unchanged)", async () => {
    const { unmount } = render(
      <QueryClientProvider client={seededClient()}>
        <Home />
      </QueryClientProvider>
    );
    await flushSettledQueries();

    expect(screen.getByText("TypeScript")).toBeTruthy();
    expect(screen.getByText("Seeded Project")).toBeTruthy();
    expect(screen.getByText("Seeded Post")).toBeTruthy();
    expect(screen.queryByText("No skills found.")).toBeNull();
    expect(screen.queryByText("No featured projects found.")).toBeNull();
    expect(screen.queryByText("No blog posts found.")).toBeNull();
    unmount();
  });

  it("loader resolves empty fallbacks when queries reject (bounded degradeQuery)", async () => {
    const queryClient = rejectingClient();

    await expect(homeLoader({ context: { queryClient } })).resolves.toEqual({
      skills: [],
      featuredProjects: [],
      recentPosts: [],
    });

    expect(queryClient.getQueryData(convexQuery(api.skills.listVisible, {}).queryKey)).toEqual([]);
    expect(queryClient.getQueryData(convexQuery(api.projects.listFeatured, {}).queryKey)).toEqual(
      []
    );
    expect(
      queryClient.getQueryData(convexQuery(api.blog.listRecent, { limit: 3 }).queryKey)
    ).toEqual([]);
  });

  it("loader resolves within the degrade timeout when queries never settle", async () => {
    const promise = homeLoader({ context: { queryClient: neverSettlingClient() } });

    // The never-settling fetches lose the 2000ms degrade race (parallel).
    await vi.advanceTimersByTimeAsync(2000);
    await expect(promise).resolves.toEqual({
      skills: [],
      featuredProjects: [],
      recentPosts: [],
    });
  });

  it("renders section empty states from loader data with a never-settling client, shell intact", async () => {
    loaderData.current = { skills: [], featuredProjects: [], recentPosts: [] };
    const { container, unmount } = render(
      <QueryClientProvider client={neverSettlingClient()}>
        <Home />
      </QueryClientProvider>
    );
    await flushSettledQueries();

    expect(screen.getByText("No skills found.")).toBeTruthy();
    expect(screen.getByText("No featured projects found.")).toBeTruthy();
    expect(screen.getByText("No blog posts found.")).toBeTruthy();
    expect(screen.queryByText(/Something went wrong/)).toBeNull();

    // Static shell streams regardless of the backend.
    expect(screen.getByRole("heading", { name: /Muhammad Ansyar Rafi Putra/ })).toBeTruthy();

    // Terminal receives the empty featured-projects list as loader data.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    const terminalViewport = container.querySelector(".terminal-session__viewport");
    expect(terminalViewport).not.toBeNull();
    expect(terminalViewport?.textContent).toContain("ls projects");
    unmount();
  });

  it("replaces the section fallback with real data when the query recovers, without remount (F3)", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      let recovered = false;
      const skills = [
        { _id: "skill-1", name: "TypeScript", category: "frontend", proficiency: 95 },
      ];
      const queryClient = new QueryClient({
        defaultOptions: {
          queries: {
            queryFn: async () => {
              if (!recovered) throw new Error("Convex unreachable");
              return skills;
            },
            retry: false,
          },
        },
      });
      const queryKey = convexQuery(api.skills.listVisible, {}).queryKey;

      const { unmount } = render(
        <QueryClientProvider client={queryClient}>
          <SkillsSection />
        </QueryClientProvider>
      );
      await flushSettledQueries();

      // Boundary fallback while the query rejects.
      expect(screen.getByText("No skills found.")).toBeTruthy();

      // Backend recovers: the next successful fetch pushes data into the
      // cache, which resets the boundary — no remount required.
      recovered = true;
      await act(async () => {
        await queryClient.fetchQuery({ queryKey });
      });
      await flushSettledQueries();

      expect(screen.getByText("TypeScript")).toBeTruthy();
      expect(screen.queryByText("No skills found.")).toBeNull();
      unmount();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
