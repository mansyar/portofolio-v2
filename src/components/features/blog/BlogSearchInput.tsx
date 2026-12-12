import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { cn } from "../../../lib/utils";
import "../../ui/input.css";

/** Typing updates `?q=` only after this pause, so a burst of keystrokes is one navigation. */
const SEARCH_DEBOUNCE_MS = 300;

export interface BlogSearchInputProps {
  /** Active (trimmed) `?q=` value seeding the input; undefined when no query is active. */
  query?: string;
  /** Active blog category filter, preserved in the search hrefs. */
  category?: string;
  /** Active blog tag filter, preserved in the search hrefs. */
  tag?: string;
  className?: string;
}

/**
 * Inline terminal-styled search for the `/blog` listing. The URL is the source
 * of truth: typing debounces into a `replace` navigation carrying the trimmed
 * query at page 1 (whitespace-only input is no query and never navigates), and
 * the clear control removes `q` the same way. Category/tag ride along so an
 * active filter survives a search.
 */
export function BlogSearchInput({ query, category, tag, className }: BlogSearchInputProps) {
  const navigate = useNavigate();
  const inputId = useId();
  const [value, setValue] = useState(query ?? "");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Adopt external query changes (back button, the empty state's clear-search
  // link) while preserving in-progress typing whose trimmed form already
  // matches the URL — e.g. the trailing space before the next search word.
  useEffect(() => {
    setValue((current) => (current.trim() === (query ?? "").trim() ? current : (query ?? "")));
  }, [query]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const commitSearch = (raw: string) => {
    const nextQuery = raw.trim();
    const currentQuery = query?.trim() ?? "";
    if (nextQuery === currentQuery) return;
    navigate({
      to: "/blog",
      search: { page: 1, category, tag, q: nextQuery || undefined },
      replace: true,
    });
  };

  // The debounce timer outlives the render that scheduled it, so it reads the
  // latest commit (current category/tag/query props) at fire time instead of
  // the closure captured when the timer was set.
  const commitSearchRef = useRef(commitSearch);
  commitSearchRef.current = commitSearch;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    setValue(nextValue);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => commitSearchRef.current(nextValue), SEARCH_DEBOUNCE_MS);
  };

  const handleClear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setValue("");
    commitSearch("");
  };

  const showClear = value.trim().length > 0 || (query?.trim().length ?? 0) > 0;

  return (
    <div className={cn("relative flex flex-col gap-2", className)}>
      <label htmlFor={inputId} className="input-label">
        Search blog posts
      </label>
      <div className="flex items-center gap-2 rounded border border-(--color-border) bg-(--color-surface) px-4 py-3 transition-colors focus-within:border-(--color-ubuntu-orange) focus-within:ring-1 focus-within:ring-(--color-ubuntu-orange)">
        <span aria-hidden="true" className="font-mono font-bold text-(--color-terminal-green)">
          $
        </span>
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={handleChange}
          placeholder="Search posts..."
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent font-mono text-(--color-text-primary) outline-none placeholder:text-(--color-placeholder-text)"
        />
        {showClear && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={handleClear}
            className="-my-1.5 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-(--color-text-secondary) transition-colors hover:bg-(--color-border)/40 hover:text-(--color-text-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ubuntu-orange)"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
