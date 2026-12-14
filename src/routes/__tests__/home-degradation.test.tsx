import type { ComponentType, ReactNode } from "react";
import { convexQuery } from "@convex-dev/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../convex/_generated/api";
import { Route } from "../index";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => config,
  Link: ({ children, to }: { children?: ReactNode; to?: string }) => (
    <a href={typeof to === "string" ? to : undefined}>{children}</a>
  ),
  useLocation: () => ({ pathname: "/" }),
}));

vi.mock("convex/react", () => ({
  useQuery: () => undefined,
}));

const Home = (Route as unknown as { component: ComponentType }).component;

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
});
