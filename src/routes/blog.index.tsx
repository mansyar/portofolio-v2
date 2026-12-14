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
    // Seed the same queries the listing and tag cloud read, and return the
    // results as loader data so they ride across SSR hydration as
    // `initialData` (the server cache seed alone never reaches the client
    // cache — a disconnected client's query promise then never settles and
    // the skeletons would show forever). The tag cloud is seeded here too:
    // unseeded, a rejecting backend took the whole index to the route error
    // fallback. Both run in parallel; TagCloud renders nothing on the
    // degraded `[]` fallback and still shows tags on success.
    const [listing, tags] = await Promise.all([
      degradeQuery(
        context.queryClient,
        convexQuery(api.blog.listPublished, {
          page,
          pageSize: BLOG_PAGE_SIZE,
          categorySlug: category,
          tagSlug: tag,
          query,
        }),
        { posts: [], hasNext: false, totalMatches: 0 }
      ),
      degradeQuery(context.queryClient, convexQuery(api.blog.getTagsWithCounts, {}), []),
    ]);
    return { listing: listing.data, tags: tags.data };
  },
});

function Blog() {
  const { page, category, tag, q } = Route.useSearch();
  const { listing, tags } = Route.useLoaderData();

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
          <BlogContent
            page={page}
            category={category}
            tag={tag}
            query={q}
            initialListing={listing}
          />
        </Suspense>

        <aside className="space-y-8">
          <Suspense fallback={<div className="h-48 animate-pulse bg-(--color-surface) rounded" />}>
            <TagCloud initialTags={tags} />
          </Suspense>
        </aside>
      </div>
    </div>
  );
}
