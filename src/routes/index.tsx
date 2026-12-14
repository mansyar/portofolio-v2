import { Suspense } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { degradeQuery } from "../lib/convex/degrade-query";
import { Button } from "../components/ui/button";
import { TypingEffect } from "../components/ui/typing-effect";
import { ArrowRight } from "lucide-react";
import { TerminalWindow } from "../components/ui/terminal-window";
import { Seo } from "../components/seo";
import { SkillsSection } from "../components/features/home/SkillsSection";
import { PixelCompanion } from "../components/features/home/PixelCompanion";
import { TerminalSession } from "../components/features/home/TerminalSession";
import { ProjectsSection } from "../components/features/home/ProjectsSection";
import { BlogSection } from "../components/features/home/BlogSection";
import {
  HomeSectionErrorBoundary,
  useHomeSectionRecoveryKey,
} from "../components/features/home/HomeSectionErrorBoundary";
import { SectionSkeleton } from "../components/ui/section-skeleton";

type FeaturedProjects = FunctionReturnType<typeof api.projects.listFeatured>;

interface TerminalSessionWithDataProps {
  /** Loader result carried across SSR hydration; spread only when defined. */
  initialProjects?: FeaturedProjects;
}

export const Route = createFileRoute("/")({
  component: App,
  loader: async ({ context }) => {
    // Bounded and parallel (degradeQuery's default 2000ms cap each, all
    // three raced concurrently). Trade-off: App awaits this loader via
    // useLoaderData, so on the degraded path the hero sits behind the
    // router pending spinner for up to ~2s instead of streaming instantly;
    // that bounded wait is what lets the sections render their empty
    // states (below) rather than suspending forever. Results ride
    // to the client as loader data (`initialData` in each reading
    // component): a never-settling disconnected client query would
    // otherwise suspend the sections forever and the section error
    // boundaries would never fire. On the happy path this is a no-op
    // beyond the prefetches it replaces — real data still wins once the
    // client connects.
    const [skills, featuredProjects, recentPosts] = await Promise.all([
      degradeQuery(context.queryClient, convexQuery(api.skills.listVisible, {}), []),
      degradeQuery(context.queryClient, convexQuery(api.projects.listFeatured, {}), []),
      degradeQuery(context.queryClient, convexQuery(api.blog.listRecent, { limit: 3 }), []),
    ]);
    return {
      skills: skills.data,
      featuredProjects: featuredProjects.data,
      recentPosts: recentPosts.data,
    };
  },
});

// Same featured query ProjectsSection reads; the terminal owns its
// Suspense boundary so streaming titles never block the hero (NFR-1).
function TerminalSessionWithData({ initialProjects }: TerminalSessionWithDataProps) {
  const { data: featuredProjects } = useSuspenseQuery({
    ...convexQuery(api.projects.listFeatured, {}),
    ...(initialProjects !== undefined ? { initialData: initialProjects } : {}),
  });
  return (
    <TerminalSession
      projects={featuredProjects.map((project) => ({ id: project._id, title: project.title }))}
    />
  );
}

function App() {
  const { skills, featuredProjects, recentPosts } = Route.useLoaderData();
  const featuredRecoveryKey = useHomeSectionRecoveryKey(
    convexQuery(api.projects.listFeatured, {}).queryKey
  );
  return (
    <div className="animate-fade-in flex flex-col gap-16 pb-20 md:gap-24">
      <Seo
        title="Home"
        description="Muhammad Ansyar Rafi Putra — Senior Full-Stack Developer & DevOps Engineer. Building scalable applications with React, TanStack Start, Convex, and modern infrastructure. Explore my projects and technical deep dives."
      />
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-10 md:pt-20 lg:pt-32">
        <div className="relative z-10 container px-4 md:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
            <div className="max-w-3xl">
              <div className="mb-6 inline-flex items-center rounded border border-(--color-border) bg-(--color-surface) px-3 py-1 font-mono text-sm text-(--color-terminal-green)">
                <span className="mr-2 h-2 w-2 animate-pulse rounded-full bg-(--color-terminal-green)"></span>
                System Online
              </div>

              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-6xl lg:text-7xl">
                Muhammad Ansyar Rafi Putra
                <br />
                <span className="text-(--color-ubuntu-orange) text-2xl md:text-5xl lg:text-[2.625rem] xl:text-[3.5rem]">
                  &{" "}
                  <span aria-hidden="true">
                    <TypingEffect
                      phrases={["DevOps Engineer", "Full-Stack Developer", "Creative Technologist"]}
                      speed={100}
                      startDelay={200}
                    />
                  </span>
                  <span className="sr-only">
                    DevOps Engineer, Full-Stack Developer, Creative Technologist
                  </span>
                </span>
              </h1>

              <p className="mb-8 max-w-2xl text-lg leading-relaxed text-(--color-text-secondary) md:text-xl">
                Building scalable applications and robust infrastructure with modern technologies.
                Focused on performance, user experience, and clean code.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link to="/projects">
                  <Button size="lg" className="h-12 px-8 text-base">
                    View Projects <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg" className="h-12 px-8 text-base">
                    Contact Me
                  </Button>
                </Link>
              </div>
            </div>

            {/* Terminal Illustration - Responsive visibility handled by CSS to prevent CLS */}
            <div className="hidden lg:block perspective-1000">
              <div className="relative transform transition-transform duration-500 hover:rotate-1">
                <PixelCompanion />
                <TerminalWindow title="ansyar@portfolio:~/about" className="shadow-2xl">
                  {/* The fallback reuses the session's 9-line viewport class so
                      streaming titles reserve the same height as the loop. */}
                  <HomeSectionErrorBoundary
                    fallback={<TerminalSession projects={[]} />}
                    resetKeys={[featuredRecoveryKey]}
                  >
                    <Suspense
                      fallback={<div aria-hidden="true" className="terminal-session__viewport" />}
                    >
                      <TerminalSessionWithData initialProjects={featuredProjects} />
                    </Suspense>
                  </HomeSectionErrorBoundary>
                </TerminalWindow>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Skills Preview */}
      <Suspense fallback={<SectionSkeleton title="Technical Skills" items={4} columns={4} />}>
        <SkillsSection initialSkills={skills} />
      </Suspense>

      {/* Featured Projects */}
      <Suspense fallback={<SectionSkeleton title="Featured Projects" />}>
        <ProjectsSection initialProjects={featuredProjects} />
      </Suspense>

      {/* Latest Blog */}
      <Suspense fallback={<SectionSkeleton title="Latest from Blog" />}>
        <BlogSection initialPosts={recentPosts} />
      </Suspense>

      {/* CTA */}
      <section className="container px-4 md:px-6">
        <div className="relative overflow-hidden rounded-lg border border-(--color-border) bg-(--color-surface) p-8 text-center md:p-12">
          <div className="relative z-10">
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">Let's Work Together</h2>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-(--color-text-secondary)">
              I'm currently available for freelance projects and remote roles. If you have a project
              that needs some creative engineering, I'd love to hear about it.
            </p>
            <Link to="/contact">
              <Button
                size="lg"
                className="shadow-[0_0_20px_-5px_var(--color-ubuntu-orange)] h-12 px-8 text-base"
              >
                Get in Touch
              </Button>
            </Link>
          </div>

          <div className="pointer-events-none absolute -top-24 -left-24 opacity-5">
            <div className="h-64 w-64 rounded-full bg-(--color-ubuntu-orange) blur-3xl"></div>
          </div>
        </div>
      </section>
    </div>
  );
}
