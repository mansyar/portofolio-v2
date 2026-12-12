import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  /** Current page, 1-based. */
  page: number;
  /** Whether a further page exists (bounded probe from the query). */
  hasNext: boolean;
  /** Active blog category filter, preserved in the prev/next hrefs. */
  category?: string;
  /** Active blog tag filter, preserved in the prev/next hrefs. */
  tag?: string;
  /** Active blog search query (`?q=`), preserved in the prev/next hrefs. */
  query?: string;
  className?: string;
}

const baseLinkClasses =
  "inline-flex h-11 min-w-11 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ubuntu-orange)";

const enabledLinkClasses =
  "border-(--color-border) bg-(--color-surface) text-(--color-text-primary) hover:bg-(--color-surface)";

// A disabled control has nowhere to go, so it stays a link to the current
// page but inert: `aria-disabled` carries the state `disabled` had on the
// old buttons, tabIndex -1 keeps it out of the tab order, and the click is
// prevented. The visible control and its accessible name stay stable.
const disabledLinkClasses =
  "cursor-not-allowed border-(--color-border) bg-(--color-surface) text-(--color-text-primary) opacity-40";

/**
 * Prev / current-page / next pagination. Totals are never computed: the
 * listing query probes one extra row, so "no next page" is exact — including
 * on an exact-multiple final page — without counting every match.
 *
 * The sole consumer is the blog listing, so prev/next are `Link`s to `/blog`
 * carrying the active category/tag/`q` search: real hrefs keep open-in-new-tab,
 * copy-link, and no-JS navigation working.
 */
export function Pagination({ page, hasNext, category, tag, query, className }: PaginationProps) {
  const prevContent = (
    <>
      <ChevronLeft aria-hidden="true" className="size-4" />
      <span className="ml-1 hidden sm:inline">Prev</span>
    </>
  );
  const nextContent = (
    <>
      <span className="mr-1 hidden sm:inline">Next</span>
      <ChevronRight aria-hidden="true" className="size-4" />
    </>
  );

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-2 ${className ?? ""}`}
    >
      {page > 1 ? (
        <Link
          to="/blog"
          search={{ page: page - 1, category, tag, q: query }}
          aria-label="Previous page"
          className={`${baseLinkClasses} ${enabledLinkClasses}`}
        >
          {prevContent}
        </Link>
      ) : (
        <Link
          to="/blog"
          search={{ page, category, tag, q: query }}
          aria-label="Previous page"
          aria-disabled="true"
          tabIndex={-1}
          onClick={(event) => event.preventDefault()}
          className={`${baseLinkClasses} ${disabledLinkClasses}`}
        >
          {prevContent}
        </Link>
      )}
      <span
        aria-current="page"
        className="inline-flex h-11 min-w-10 items-center justify-center rounded-full border border-(--color-ubuntu-orange-filled) bg-(--color-ubuntu-orange-filled) px-3 text-sm font-medium text-white"
      >
        Page {page}
      </span>
      {hasNext ? (
        <Link
          to="/blog"
          search={{ page: page + 1, category, tag, q: query }}
          aria-label="Next page"
          className={`${baseLinkClasses} ${enabledLinkClasses}`}
        >
          {nextContent}
        </Link>
      ) : (
        <Link
          to="/blog"
          search={{ page, category, tag, q: query }}
          aria-label="Next page"
          aria-disabled="true"
          tabIndex={-1}
          onClick={(event) => event.preventDefault()}
          className={`${baseLinkClasses} ${disabledLinkClasses}`}
        >
          {nextContent}
        </Link>
      )}
    </nav>
  );
}
