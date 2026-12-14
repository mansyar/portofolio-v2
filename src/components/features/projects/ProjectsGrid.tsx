import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../../../convex/_generated/api";
import { ProjectCard } from "../../ui/project-card";

interface ProjectsGridProps {
  /** Loader result carried across SSR hydration; spread only when defined. */
  initialProjects?: FunctionReturnType<typeof api.projects.listVisible>;
}

export function ProjectsGrid({ initialProjects }: ProjectsGridProps) {
  // initialData carries the loader result across SSR hydration: the server
  // query-cache seed does not reach the client cache (no query dehydration
  // is wired up), and a disconnected client's query promise never settles.
  // Once connected, the live query result wins over the seeded value.
  const { data: projects } = useSuspenseQuery({
    ...convexQuery(api.projects.listVisible, {}),
    ...(initialProjects !== undefined ? { initialData: initialProjects } : {}),
  });

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
      {projects.length > 0 ? (
        projects.map((project) => (
          <ProjectCard
            key={project._id}
            title={project.title}
            slug={project.slug}
            shortDescription={project.shortDescription}
            techStack={project.techStack}
            thumbnailUrl={project.thumbnailUrl || project.images?.[0]}
            liveDemoUrl={project.liveDemoUrl}
            githubUrl={project.githubUrl}
            fullDescription={project.fullDescription}
            challenge={project.challenge}
            approach={project.approach}
            outcome={project.outcome}
            metrics={project.metrics}
          />
        ))
      ) : (
        <div className="col-span-full rounded border border-dashed border-(--color-border) py-12 text-center">
          <p className="font-mono text-(--color-text-secondary)">No projects found.</p>
        </div>
      )}
    </div>
  );
}
