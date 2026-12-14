import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "../../convex/_generated/api";
import { Seo } from "../components/seo";
import {
  ChevronLeft,
  ExternalLink,
  Github,
  Code2,
  Layers,
  Target,
  Lightbulb,
  CheckCircle,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { TerminalWindow } from "../components/ui/terminal-window";
import { lazy, Suspense } from "react";
import { ErrorFallback } from "../components/ui/error-fallback";

const MarkdownContent = lazy(() =>
  import("../components/ui/markdown-content").then((m) => ({ default: m.MarkdownContent }))
);

import { OptimizedImage } from "../components/ui/optimized-image";
import { RelatedProjects } from "../components/features/RelatedProjects";
import { ProjectCaseStudyMeta } from "../components/features/ProjectCaseStudyMeta";
import { degradeQuery } from "../lib/convex/degrade-query";

export const Route = createFileRoute("/projects/$slug")({
  component: ProjectDetail,
  loader: async ({ context, params: { slug } }) => {
    const queryOptions = convexQuery(api.projects.bySlug, { slug });
    // A degraded `null` seeded into the cache must never be mistaken for a
    // genuine null on the next loader call (that would throw a spurious
    // notFound). `ensureQueryData` only fetches when the cached data is
    // `undefined`, so a seeded `null` would short-circuit as a successful
    // load forever (staleness settings do not matter). Remove a cached
    // `null` entry to force a real fetch: degraded loads stay degraded,
    // and a recovered backend returns the real record. A genuine null
    // never reaches a second call (it throws below), and removing it
    // would still refetch into notFound.
    if (context.queryClient.getQueryData(queryOptions.queryKey) === null) {
      context.queryClient.removeQueries({ queryKey: queryOptions.queryKey, exact: true });
    }
    const { data: project, degraded } = await degradeQuery(
      context.queryClient,
      { ...queryOptions, staleTime: 0 },
      null
    );
    // A null from a successful query is a genuine 404; null from a degraded
    // load means the backend was unreachable, so the component renders its
    // empty state from the seeded fallback instead.
    if (!project && !degraded) throw notFound();
    // Carry the result across SSR hydration as initialData (see ProjectsGrid).
    return { project, degraded };
  },
  errorComponent: ({ error, reset }) => (
    <ErrorFallback error={error} reset={reset} title="PROJECT_FETCH_FAILED" />
  ),
});

function ProjectDetail() {
  const { slug } = Route.useParams();
  const { project: initialProject } = Route.useLoaderData();
  // initialData carries the loader result across SSR hydration: the server
  // cache seed does not reach the client cache, and a disconnected client's
  // query promise never settles. Once connected, the live result wins.
  const { data: project } = useSuspenseQuery({
    ...convexQuery(api.projects.bySlug, { slug }),
    ...(initialProject !== undefined ? { initialData: initialProject } : {}),
  });

  if (!project) {
    return (
      <div className="container px-4 pt-10 pb-20 md:px-6">
        <Link
          to="/projects"
          className="mb-8 flex items-center gap-2 text-sm text-(--color-text-secondary) hover:text-(--color-ubuntu-orange) transition-colors font-mono"
        >
          <ChevronLeft size={16} />
          <span>BACK_TO_PROJECTS</span>
        </Link>
        <h1 className="mb-4 text-4xl font-bold md:text-5xl">Project unavailable</h1>
        <p className="max-w-2xl text-(--color-text-secondary)">
          This project is temporarily unavailable. Please check back later, or browse the{" "}
          <Link
            to="/projects"
            className="text-(--color-ubuntu-orange) underline underline-offset-4"
          >
            projects index
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="container px-4 pt-10 pb-20 md:px-6">
      <Seo
        title={`${project.title} | Projects`}
        description={project.shortDescription || ""}
        image={project.thumbnailUrl || ""}
      />

      <Link
        to="/projects"
        className="mb-8 flex items-center gap-2 text-sm text-(--color-text-secondary) hover:text-(--color-ubuntu-orange) transition-colors font-mono"
      >
        <ChevronLeft size={16} />
        <span>BACK_TO_PROJECTS</span>
      </Link>

      <div className="grid gap-12 lg:grid-cols-2">
        <div className="space-y-8">
          <div>
            <h1 className="mb-4 text-4xl font-bold md:text-5xl">{project.title}</h1>
            <p className="text-xl text-(--color-text-secondary) leading-relaxed">
              {project.shortDescription}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            {project.liveDemoUrl && (
              <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="gap-2 h-12 px-6">
                  <ExternalLink size={18} /> Live Demo
                </Button>
              </a>
            )}
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="lg" className="gap-2 h-12 px-6">
                  <Github size={18} /> View Source
                </Button>
              </a>
            )}
          </div>

          <div className="space-y-6">
            <h2 className="flex items-center gap-2 text-xl font-bold font-mono">
              <Layers className="text-(--color-ubuntu-orange)" size={20} />
              TECH_STACK
            </h2>
            <div className="flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <Badge key={tech} variant="outline" className="px-3 py-1 font-mono text-sm">
                  {tech}
                </Badge>
              ))}
            </div>
          </div>

          {project.fullDescription && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold font-mono text-(--color-terminal-green)">
                <Code2 size={20} />
                PROJECT_OVERVIEW
              </h2>
              <Suspense
                fallback={<div className="h-32 animate-pulse rounded bg-(--color-surface)" />}
              >
                <MarkdownContent
                  content={project.fullDescription}
                  className="text-(--color-text-secondary)"
                />
              </Suspense>
            </div>
          )}

          {project.challenge && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold font-mono text-(--color-ubuntu-orange)">
                <Target size={20} />
                THE_CHALLENGE
              </h2>
              <Suspense
                fallback={<div className="h-32 animate-pulse rounded bg-(--color-surface)" />}
              >
                <MarkdownContent
                  content={project.challenge}
                  className="text-(--color-text-secondary)"
                />
              </Suspense>
            </div>
          )}

          {project.approach && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold font-mono text-(--color-terminal-blue)">
                <Lightbulb size={20} />
                OUR_APPROACH
              </h2>
              <Suspense
                fallback={<div className="h-32 animate-pulse rounded bg-(--color-surface)" />}
              >
                <MarkdownContent
                  content={project.approach}
                  className="text-(--color-text-secondary)"
                />
              </Suspense>
            </div>
          )}

          {project.outcome && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold font-mono text-(--color-terminal-green)">
                <CheckCircle size={20} />
                THE_OUTCOME
              </h2>
              <Suspense
                fallback={<div className="h-32 animate-pulse rounded bg-(--color-surface)" />}
              >
                <MarkdownContent
                  content={project.outcome}
                  className="text-(--color-text-secondary)"
                />
              </Suspense>
            </div>
          )}

          <ProjectCaseStudyMeta
            role={project.role}
            timeline={project.timeline}
            metrics={project.metrics}
          />
        </div>

        <div className="space-y-6">
          <TerminalWindow title={`project-preview://${project.slug}`} className="sticky top-24">
            {project.thumbnailUrl ? (
              <div className="overflow-hidden rounded border border-(--color-border) bg-(--color-surface)">
                <OptimizedImage
                  src={project.thumbnailUrl}
                  alt={project.title}
                  aspectRatio="16/9"
                  priority
                  className="transition-transform duration-500 hover:scale-105"
                />
              </div>
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded border border-dashed border-(--color-border) bg-(--color-surface) font-mono text-(--color-text-secondary)">
                NO_PREVIEW_AVAILABLE
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-4">
              {project.images
                ?.filter((img) => img !== project.thumbnailUrl)
                .map((img, idx) => (
                  <OptimizedImage
                    key={idx}
                    src={img}
                    alt={`${project.title} screenshot ${idx + 1}`}
                    aspectRatio="16/9"
                    className="rounded border border-(--color-border)"
                  />
                ))}
            </div>
          </TerminalWindow>
        </div>
      </div>

      <Suspense
        fallback={<div className="h-48 animate-pulse bg-(--color-surface) rounded mt-16" />}
      >
        <RelatedProjects currentProjectId={project._id} />
      </Suspense>
    </div>
  );
}
