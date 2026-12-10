import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  /** Current page, 1-based. */
  page: number;
  /** Whether a further page exists (bounded probe from the query). */
  hasNext: boolean;
  onPageChange: (page: number) => void;
  className?: string;
}

const baseLinkClasses =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ubuntu-orange";

/**
 * Prev / current-page / next pagination. Totals are never computed: the
 * listing query probes one extra row, so "no next page" is exact — including
 * on an exact-multiple final page — without counting every match.
 */
export function Pagination({ page, hasNext, onPageChange, className }: PaginationProps) {
  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-2 ${className ?? ""}`}
    >
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={`${baseLinkClasses} border-ink-20 bg-surface text-ink hover:border-ink-30 hover:bg-ink-5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-ink-20 disabled:hover:bg-surface`}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        <span className="ml-1 hidden sm:inline">Prev</span>
      </button>
      <span
        aria-current="page"
        className="inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-ubuntu-orange-filled bg-ubuntu-orange-filled px-3 text-sm font-medium text-white"
      >
        Page {page}
      </span>
      <button
        type="button"
        aria-label="Next page"
        disabled={!hasNext}
        onClick={() => onPageChange(page + 1)}
        className={`${baseLinkClasses} border-ink-20 bg-surface text-ink hover:border-ink-30 hover:bg-ink-5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-ink-20 disabled:hover:bg-surface`}
      >
        <span className="mr-1 hidden sm:inline">Next</span>
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}
