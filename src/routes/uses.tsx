import { createFileRoute } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../convex/_generated/api";
import { Seo } from "../components/seo";
import { Terminal } from "lucide-react";
import { Suspense } from "react";
import { UsesContent } from "../components/features/uses/UsesContent";
import { SectionSkeleton } from "../components/ui/section-skeleton";
import { degradeQuery } from "../lib/convex/degrade-query";

export const Route = createFileRoute("/uses")({
  component: Uses,
  loader: async ({ context }) => {
    // Return the result as loader data so it rides across SSR hydration as
    // initialData (the server cache seed alone never reaches the client
    // cache — a disconnected client's query promise never settles).
    const { data } = await degradeQuery(
      context.queryClient,
      convexQuery(api.uses.listVisible, {}),
      []
    );
    return { items: data };
  },
});

function Uses() {
  const { items } = Route.useLoaderData();
  return (
    <div className="container flex flex-col gap-8 px-4 pt-10 pb-20 md:px-6">
      <Seo
        title="Uses"
        description="A list of hardware, software, and tools Muhammad Ansyar Rafi Putra uses on a daily basis."
      />

      <div className="flex flex-col gap-4">
        <h1 className="flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <Terminal className="text-(--color-ubuntu-orange)" />
          /uses
        </h1>
        <p className="max-w-2xl text-(--color-text-secondary)">
          A curated list of the tech I use, from editor themes to desk setup.
        </p>
      </div>

      <Suspense fallback={<SectionSkeleton variant="list" items={4} />}>
        <UsesContent initialItems={items} />
      </Suspense>
    </div>
  );
}
