import { createFileRoute } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../convex/_generated/api";
import { Seo } from "../components/seo";
import { Suspense } from "react";
import { ProfileSection } from "../components/features/about/ProfileSection";
import { ExperienceSection } from "../components/features/about/ExperienceSection";
import { EducationSection } from "../components/features/about/EducationSection";
import { SectionSkeleton } from "../components/ui/section-skeleton";
import { degradeQuery } from "../lib/convex/degrade-query";

export const Route = createFileRoute("/about")({
  component: About,
  loader: async ({ context }) => {
    const [profile, experiences, education] = await Promise.all([
      degradeQuery(context.queryClient, convexQuery(api.resume.getProfile, {}), null),
      degradeQuery(context.queryClient, convexQuery(api.resume.getExperiences, {}), []),
      degradeQuery(context.queryClient, convexQuery(api.resume.getEducation, {}), []),
    ]);
    // Return the degraded results as loader data: TanStack Start serializes
    // loader data into the SSR stream, so the sections can seed their queries
    // with it at hydration. The server query-cache seed alone never reaches
    // the client (no query dehydration is wired up), and a disconnected
    // client's suspense query would then pend forever.
    return { profile: profile.data, experiences: experiences.data, education: education.data };
  },
});

function About() {
  const { profile, experiences, education } = Route.useLoaderData();

  return (
    <div className="flex flex-col gap-12 pb-20">
      <Seo
        title="About Me"
        description="Learn about Muhammad Ansyar Rafi Putra — Full-Stack Developer and DevOps Engineer. Explore my professional journey, experience, technical skills, and educational background."
      />

      <Suspense
        fallback={
          <div className="container px-4 pt-10 md:px-6">
            <div className="h-64 animate-pulse rounded-lg bg-(--color-surface-brighter)" />
          </div>
        }
      >
        <ProfileSection initialProfile={profile} />
      </Suspense>

      <Suspense fallback={<SectionSkeleton title="Experience" variant="timeline" />}>
        <ExperienceSection initialExperiences={experiences} />
      </Suspense>

      <Suspense fallback={<SectionSkeleton title="Education" variant="timeline" />}>
        <EducationSection initialEducation={education} />
      </Suspense>
    </div>
  );
}
