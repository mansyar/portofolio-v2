import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Timeline } from "../../ui/timeline";

interface CertificationsSectionProps {
  /** Loader result carried across SSR hydration; spread only when defined. */
  initialCertifications?: Doc<"certifications">[];
}

export function CertificationsSection({ initialCertifications }: CertificationsSectionProps = {}) {
  // Same hydration carry as the About sections: the loader result rides across
  // SSR as initialData so a never-settling disconnected query renders the
  // (possibly degraded) loader data instead of suspending forever.
  const { data: certifications } = useSuspenseQuery({
    ...convexQuery(api.resume.getCertifications, {}),
    ...(initialCertifications !== undefined ? { initialData: initialCertifications } : {}),
  });

  // The public query already filters to visible certifications in order, so
  // this only maps them to the shared Timeline's shape (as the PDF does).
  const certItems = certifications.map((cert) => ({
    _id: cert._id,
    year: cert.issueDate.split("-")[0],
    title: cert.name,
    subtitle: cert.issuer,
  }));

  return (
    <section className="container px-4 md:px-6">
      <h2 className="mb-8 text-3xl font-bold">Certifications</h2>
      <div className="rounded-lg border border-(--color-border) bg-(--color-surface)/50 p-6 md:p-10">
        {certItems.length > 0 ? (
          <Timeline items={certItems} />
        ) : (
          <p className="text-(--color-text-secondary)">No certifications data found.</p>
        )}
      </div>
    </section>
  );
}
