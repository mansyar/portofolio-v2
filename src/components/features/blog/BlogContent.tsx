import { Link } from "@tanstack/react-router";
import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../../../convex/_generated/api";
import { BlogCard } from "../../ui/blog-card";
import { Pagination } from "../../ui/pagination";
import { BlogSearchInput } from "./BlogSearchInput";

/** Listing page size. The route loader imports this so its prefetch key matches. */
export const BLOG_PAGE_SIZE = 9;

interface BlogContentProps {
  page: number;
  category?: string;
  tag?: string;
  /** Raw `?q=` value; normalized here so whitespace-only behaves as no query. */
  query?: string;
  /** Loader result carried across SSR hydration; spread only when defined. */
  initialListing?: FunctionReturnType<typeof api.blog.listPublished>;
}

export function BlogContent({ page, category, tag, query, initialListing }: BlogContentProps) {
  const trimmedQuery = query?.trim() ?? "";
  const hasQuery = trimmedQuery.length > 0;
  // The loader normalizes `?q=` the same way, so the prefetch key matches.
  const queryArg = hasQuery ? trimmedQuery : undefined;

  // The listing is filtered and paged by the backend: category and tag resolve to ids
  // there, so a slug that only appears inside a post's own slug never matches, and every
  // published post stays reachable no matter how many there are.
  // initialData carries the loader result across SSR hydration: the server
  // query-cache seed does not reach the client cache (no query dehydration
  // is wired up), and a disconnected client's query promise never settles.
  // Once connected, the live query result wins over the seeded value.
  const { data } = useSuspenseQuery({
    ...convexQuery(api.blog.listPublished, {
      page,
      pageSize: BLOG_PAGE_SIZE,
      categorySlug: category,
      tagSlug: tag,
      query: queryArg,
    }),
    ...(initialListing !== undefined ? { initialData: initialListing } : {}),
  });

  // Zero matches overall (not merely a beyond-end page, whose count is still
  // positive) get the query-named empty state with a way back to unfiltered.
  const isSearchEmpty = hasQuery && data.totalMatches === 0;

  // Prev/next are Pagination links carrying ?page=N plus the active
  // category/tag/query. Beyond-end pages (page > last) still render the empty
  // state above with Prev available, since page > 1 keeps the control mounted.
  return (
    <>
      <div className="mb-6 space-y-3">
        <BlogSearchInput query={queryArg} category={category} tag={tag} />
        {hasQuery && data.totalMatches !== undefined && (
          <p role="status" className="font-mono text-sm text-(--color-text-secondary)">
            {`${data.totalMatches} ${data.totalMatches === 1 ? "result" : "results"} for "${trimmedQuery}"`}
          </p>
        )}
      </div>

      <div className="grid min-h-[50vh] grid-cols-1 content-start gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
        {data.posts.length > 0 ? (
          data.posts.map((post) => (
            <BlogCard
              key={post._id}
              title={post.title}
              slug={post.slug}
              excerpt={post.excerpt}
              publishedAt={post.publishedAt}
              readingTime={post.readingTime}
            />
          ))
        ) : isSearchEmpty ? (
          <div className="col-span-full rounded border border-dashed border-(--color-border) py-12 text-center">
            <p className="font-mono text-(--color-text-secondary)">
              {`No posts found for "${trimmedQuery}".`}
            </p>
            <Link
              to="/blog"
              search={{ page: 1, category, tag }}
              className="mt-4 inline-flex h-11 items-center justify-center rounded-full border border-(--color-border) bg-(--color-surface) px-4 text-sm font-medium text-(--color-text-primary) transition-colors hover:border-(--color-ubuntu-orange) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ubuntu-orange)"
            >
              Clear search
            </Link>
          </div>
        ) : (
          <div className="col-span-full rounded border border-dashed border-(--color-border) py-12 text-center">
            <p className="font-mono text-(--color-text-secondary)">No posts found.</p>
          </div>
        )}
      </div>

      {(page > 1 || data.hasNext) && (
        <Pagination
          page={page}
          hasNext={data.hasNext}
          category={category}
          tag={tag}
          query={queryArg}
          className="mt-8"
        />
      )}
    </>
  );
}
