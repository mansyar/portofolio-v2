import type { ComponentType, ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { Dashboard } from "../admin/index";
import { Route as ProjectsRoute } from "../admin/projects/index";
import { Route as BlogRoute } from "../admin/blog/index";

// as-cast justified: TanStack's createFileRoute() return type does not expose
// .component — the cast reads it off the route module for rendering.
const AdminProjectsList = (ProjectsRoute as unknown as { component: ComponentType }).component;
const BlogAdmin = (BlogRoute as unknown as { component: ComponentType }).component;

vi.mock("convex/react", () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(() => vi.fn()),
}));

vi.mock("../../../convex/_generated/api", () => ({
  api: {
    dashboard: {
      getStats: "dashboard.getStats",
      getRecentMessages: "dashboard.getRecentMessages",
      getFreshnessSummary: "dashboard.getFreshnessSummary",
    },
    projects: {
      listAll: "projects.listAll",
      toggleVisibility: "projects.toggleVisibility",
      remove: "projects.remove",
      removeBulk: "projects.removeBulk",
      toggleVisibilityBulk: "projects.toggleVisibilityBulk",
      toggleFeaturedBulk: "projects.toggleFeaturedBulk",
    },
    blog: {
      listAll: "blog.listAll",
      togglePublish: "blog.togglePublish",
      deletePost: "blog.deletePost",
      removePostsBulk: "blog.removePostsBulk",
      toggleStatusBulk: "blog.toggleStatusBulk",
    },
  },
}));

vi.mock("@/components/features/AnalyticsWidget", () => ({
  AnalyticsWidget: () => <div data-testid="analytics-widget" />,
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
  Link: ({
    children,
    to,
    params,
    "aria-label": ariaLabel,
  }: {
    children: ReactNode;
    to: string;
    params?: Record<string, string>;
    "aria-label"?: string;
  }) => (
    <a href={params?.id ? to.replace("$id", params.id) : to} aria-label={ariaLabel}>
      {children}
    </a>
  ),
}));

// as-cast justified: vi.mock swaps the hooks for untyped vi.fn()s, structurally
// incompatible with the hooks' signatures — the casts reach mockImplementation.
const mockUseQuery = useQuery as unknown as {
  mockImplementation: (implementation: (query: unknown) => unknown) => void;
};
const mockUseMutation = useMutation as unknown as {
  mockImplementation: (implementation: () => () => Promise<unknown>) => void;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const allFreshSummary = {
  projects: { total: 4, staleCount: 0 },
  posts: { total: 7, staleCount: 0 },
  resume: { total: 1, staleCount: 0, present: true },
  staleItems: [],
};

function staleSummary() {
  const now = Date.now();
  const projectTs = now - 214 * DAY_MS;
  const postTs = now - 200 * DAY_MS;
  const resumeTs = now - 120 * DAY_MS;
  return {
    projectTs,
    postTs,
    resumeTs,
    summary: {
      projects: { total: 3, staleCount: 1 },
      posts: { total: 2, staleCount: 1 },
      resume: { total: 1, staleCount: 1, present: true },
      staleItems: [
        {
          type: "project",
          id: "proj-stale",
          title: "Old Project",
          slug: "old-project",
          effectiveTimestamp: projectTs,
          ageDays: 214,
        },
        {
          type: "post",
          id: "post-stale",
          title: "Old Post",
          slug: "old-post",
          effectiveTimestamp: postTs,
          ageDays: 200,
        },
        {
          type: "resume",
          id: "resume-1",
          title: "Jane Doe",
          slug: null,
          effectiveTimestamp: resumeTs,
          ageDays: 120,
        },
      ],
    },
  };
}

describe("admin dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMutation.mockImplementation(() => vi.fn());
    mockUseQuery.mockImplementation((query) => {
      if (query === "dashboard.getStats") {
        return { projects: 4, skills: 12, blogPosts: 7, unreadMessages: 2 };
      }
      if (query === "dashboard.getFreshnessSummary") {
        return allFreshSummary;
      }
      return [];
    });
  });

  it("links View All to the messages inbox", () => {
    render(<Dashboard />);

    expect(screen.getByRole("link", { name: /view all/i })).toHaveAttribute(
      "href",
      "/admin/messages"
    );
  });

  it("links Draft New Post to the blog editor", () => {
    render(<Dashboard />);

    expect(screen.getByRole("link", { name: /draft new post/i })).toHaveAttribute(
      "href",
      "/admin/blog/new"
    );
  });

  it("does not render invented system metrics", () => {
    render(<Dashboard />);

    for (const text of [/99\.9%/, /456\s?mb/i, /cpu:/i, /memory:/i, /disk:/i, /system status/i]) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
  });

  it("renders stale queue rows with type, age, and last-updated date", () => {
    const { summary } = staleSummary();
    mockUseQuery.mockImplementation((query) => {
      if (query === "dashboard.getStats") {
        return { projects: 4, skills: 12, blogPosts: 7, unreadMessages: 2 };
      }
      if (query === "dashboard.getFreshnessSummary") {
        return summary;
      }
      return [];
    });

    render(<Dashboard />);

    expect(screen.getByText("1 stale / 3 total")).toBeInTheDocument();
    expect(screen.getByText("1 stale / 2 total")).toBeInTheDocument();
    expect(screen.getByText("1 stale / 1 total")).toBeInTheDocument();

    expect(screen.getByText("Old Project")).toBeInTheDocument();
    expect(screen.getByText(/Project · 214d/)).toBeInTheDocument();
    expect(
      screen.getByText(
        new RegExp(
          format(summary.staleItems[0].effectiveTimestamp, "d MMM yyyy").replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          )
        )
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(format(summary.staleItems[1].effectiveTimestamp, "d MMM yyyy")))
    ).toBeInTheDocument();

    expect(screen.getByText("Old Post")).toBeInTheDocument();
    expect(screen.getByText(/Post · 200d/)).toBeInTheDocument();

    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByText(/Resume · 120d/)).toBeInTheDocument();
  });

  it("links stale queue rows to the editor for each type", () => {
    const { summary } = staleSummary();
    mockUseQuery.mockImplementation((query) => {
      if (query === "dashboard.getStats") {
        return { projects: 4, skills: 12, blogPosts: 7, unreadMessages: 2 };
      }
      if (query === "dashboard.getFreshnessSummary") {
        return summary;
      }
      return [];
    });

    render(<Dashboard />);

    expect(screen.getByRole("link", { name: /edit old project/i })).toHaveAttribute(
      "href",
      "/admin/projects/proj-stale"
    );
    expect(screen.getByRole("link", { name: /edit old post/i })).toHaveAttribute(
      "href",
      "/admin/blog/post-stale"
    );
    expect(screen.getByRole("link", { name: /edit jane doe/i })).toHaveAttribute(
      "href",
      "/admin/resume"
    );
  });

  it("renders the all-fresh empty state when nothing is stale", () => {
    render(<Dashboard />);

    expect(screen.getByText(/all fresh/i)).toBeInTheDocument();
    expect(screen.getByText("0 stale / 4 total")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /edit old/i })).not.toBeInTheDocument();
  });

  it("reports an absent resume as absent, not stale", () => {
    mockUseQuery.mockImplementation((query) => {
      if (query === "dashboard.getStats") {
        return { projects: 4, skills: 12, blogPosts: 7, unreadMessages: 2 };
      }
      if (query === "dashboard.getFreshnessSummary") {
        return {
          projects: { total: 0, staleCount: 0 },
          posts: { total: 0, staleCount: 0 },
          resume: { total: 0, staleCount: 0, present: false },
          staleItems: [],
        };
      }
      return [];
    });

    render(<Dashboard />);

    expect(screen.getByText("Absent")).toBeInTheDocument();
  });

  it("shows a loading skeleton while freshness is loading", () => {
    mockUseQuery.mockImplementation((query) => {
      if (query === "dashboard.getStats") {
        return { projects: 4, skills: 12, blogPosts: 7, unreadMessages: 2 };
      }
      if (query === "dashboard.getFreshnessSummary") {
        return undefined;
      }
      return [];
    });

    render(<Dashboard />);

    expect(screen.getByTestId("freshness-skeleton")).toBeInTheDocument();
    expect(screen.queryByText(/all fresh/i)).not.toBeInTheDocument();
  });

  describe("admin list freshness badges", () => {
    it("shows stale and fresh badge text on project rows", () => {
      const now = Date.now();
      const projects = [
        {
          _id: "proj-stale",
          title: "Stale Project",
          slug: "stale-project",
          displayOrder: 1,
          thumbnailUrl: null,
          techStack: [],
          isVisible: true,
          isFeatured: false,
          _creationTime: now - 214 * DAY_MS,
        },
        {
          _id: "proj-fresh",
          title: "Fresh Project",
          slug: "fresh-project",
          displayOrder: 2,
          thumbnailUrl: null,
          techStack: [],
          isVisible: true,
          isFeatured: false,
          updatedAt: now - 12 * DAY_MS,
          _creationTime: now - 400 * DAY_MS,
        },
      ];
      mockUseQuery.mockImplementation((query) => (query === "projects.listAll" ? projects : []));

      render(<AdminProjectsList />);

      expect(screen.getByText("Stale · 214d")).toBeInTheDocument();
      expect(screen.getByText("Fresh · 12d")).toBeInTheDocument();
    });

    it("shows stale and fresh badge text on blog rows", () => {
      const now = Date.now();
      const posts = [
        {
          _id: "post-stale",
          title: "Stale Post",
          slug: "stale-post",
          status: "published",
          readingTime: 4,
          publishedAt: now - 214 * DAY_MS,
          _creationTime: now - 300 * DAY_MS,
        },
        {
          _id: "post-fresh",
          title: "Fresh Post",
          slug: "fresh-post",
          status: "published",
          readingTime: 5,
          publishedAt: now - 10 * DAY_MS,
          _creationTime: now - 300 * DAY_MS,
        },
      ];
      mockUseQuery.mockImplementation((query) => (query === "blog.listAll" ? posts : []));

      render(<BlogAdmin />);

      expect(screen.getByText("Stale · 214d")).toBeInTheDocument();
      expect(screen.getByText("Fresh · 10d")).toBeInTheDocument();
    });
  });
});
