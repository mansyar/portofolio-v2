import { createFileRoute } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../convex/_generated/api";
import { Seo } from "../components/seo";
import { Terminal } from "lucide-react";
import { z } from "zod";
import { Suspense } from "react";
import { BlogContent, BLOG_PAGE_SIZE } from "../components/features/blog/BlogContent";
import { SectionSkeleton } from "../components/ui/section-skeleton";
import { TagCloud } from "../components/features/TagCloud";
import { degradeQuery } from "../lib/convex/degrade-query";

const blogSearchSchema = z.object({
  page: z.number().default(1),
  category: z.string().optional(),
  tag: z.string().optional(),
  q: z.string().optional(),
});

export const Route = createFileRoute("/blog/")({
  component: Blog,
  validateSearch: blogSearchSchema,
  loaderDeps: ({ search: { page, category, tag, q } }) => ({ page, category, tag, q }),
  loader: async ({ context, deps: { page, category, tag, q } }) => {
    // `BlogContent` normalizes `?q=` the same way (trimmed, whitespace-only is
    // no query), so the prefetch key matches the key the listing reads.
    const query = q?.trim() || undefined;
    // Seed the same query the listing reads. `useSuspenseQuery` then resolves on the
    // first render instead of falling back to the skeleton after hydration.
    await degradeQuery(
      context.queryClient,
      convexQuery(api.blog.listPublished, {
        page,
        pageSize: BLOG_PAGE_SIZE,
        categorySlug: category,
        tagSlug: tag,
        query,
      }),
      { posts: [], hasNext: false, totalMatches: 0 }
    );
  },
});

function Blog() {
  const { page, category, tag, q } = Route.useSearch();

  return (
    <div className="container flex flex-col gap-8 px-4 pt-10 pb-20 md:px-6">
      <Seo
        title="Blog"
        description="Thoughts, tutorials, and insights on web development and DevOps by Muhammad Ansyar Rafi Putra."
      />

      <div className="flex flex-col gap-4">
        <h1 className="flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <Terminal className="text-(--color-ubuntu-orange)" />
          Blog
        </h1>
        <p className="max-w-2xl text-(--color-text-secondary)">
          Writings on code, infrastructure, and the tech industry.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <Suspense fallback={<SectionSkeleton items={6} />}>
          <BlogContent page={page} category={category} tag={tag} query={q} />
        </Suspense>

        <aside className="space-y-8">
          <Suspense fallback={<div className="h-48 animate-pulse bg-(--color-surface) rounded" />}>
            <TagCloud />
          </Suspense>
        </aside>
      </div>
    </div>
  );
}
