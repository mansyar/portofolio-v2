import { createFileRoute } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../convex/_generated/api";
import { Seo } from "../components/seo";
import { Suspense } from "react";
import { ProfileSection } from "../components/features/about/ProfileSection";
import { ExperienceSection } from "../components/features/about/ExperienceSection";
import { EducationSection } from "../components/features/about/EducationSection";
import { SkillsGrid } from "../components/features/skills/SkillsGrid";
import { CertificationsSection } from "../components/features/resume/CertificationsSection";
import { SectionSkeleton } from "../components/ui/section-skeleton";
import { degradeQuery } from "../lib/convex/degrade-query";

export const Route = createFileRoute("/resume")({
  component: Resume,
  loader: async ({ context }) => {
    const [profile, experiences, education, certifications, skills] = await Promise.all([
      degradeQuery(context.queryClient, convexQuery(api.resume.getProfile, {}), null),
      degradeQuery(context.queryClient, convexQuery(api.resume.getExperiences, {}), []),
      degradeQuery(context.queryClient, convexQuery(api.resume.getEducation, {}), []),
      degradeQuery(context.queryClient, convexQuery(api.resume.getCertifications, {}), []),
      degradeQuery(context.queryClient, convexQuery(api.skills.listVisible, {}), []),
    ]);
    // Return the degraded results as loader data: TanStack Start serializes
    // loader data into the SSR stream, so the sections can seed their queries
    // with it at hydration. The server query-cache seed alone never reaches
    // the client (no query dehydration is wired up), and a disconnected
    // client's suspense query would then pend forever.
    return {
      profile: profile.data,
      experiences: experiences.data,
      education: education.data,
      certifications: certifications.data,
      skills: skills.data,
    };
  },
});

function Resume() {
  const { profile, experiences, education, certifications, skills } = Route.useLoaderData();

  return (
    <div className="flex flex-col gap-12 pb-20">
      <Seo
        title="Resume"
        description="Professional resume of Muhammad Ansyar Rafi Putra — experience, education, skills, and certifications, with a downloadable PDF."
      />

      {/* ProfileSection renders the page h1 and the single DownloadResumeButton
          in the profile area; rendering another here would duplicate it. */}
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

      <Suspense fallback={<SectionSkeleton title="Certifications" variant="timeline" />}>
        <CertificationsSection initialCertifications={certifications} />
      </Suspense>

      <section className="container px-4 md:px-6">
        <h2 className="mb-8 text-3xl font-bold">Skills</h2>
        <Suspense fallback={<SectionSkeleton items={4} />}>
          <SkillsGrid category="all" initialSkills={skills} />
        </Suspense>
      </section>
    </div>
  );
}
