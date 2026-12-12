import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery_experimental } from "convex/react";
import { X } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { cn } from "../../lib/utils";
import {
  buildPostEntries,
  buildProjectEntries,
  filterEntries,
  groupEntries,
  PAGE_ENTRIES,
  type PaletteEntry,
} from "./entries";
import {
  CommandPaletteContext,
  isAdminPathname,
  isTypingTarget,
  type CommandPaletteContextValue,
} from "./use-command-palette";

/**
 * Owns the palette's open state, the global Cmd/Ctrl+K shortcut, and the
 * lazily loaded project/post data. Mounted once in the root route beside
 * `ToastProvider`; inert on `/admin` (no dialog, no shortcut, no queries).
 *
 * Data loads on first open only: both queries stay `"skip"`-disabled until
 * then, and from then on the provider keeps them subscribed for the session
 * so reopening reuses the results. A failed load leaves the static pages
 * searchable; closing after a failure disables the queries again so the
 * next open retries. The object-form `useQuery_experimental` is used so the
 * error state surfaces inside the dialog instead of throwing to a boundary
 * that would take the working pages down with it.
 */
export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isAdmin = isAdminPathname(pathname);
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const invokerRef = useRef<HTMLElement | null>(null);

  const queriesEnabled = hasOpened && !isAdmin;
  const projectsQuery = useQuery_experimental({
    query: api.projects.listVisible,
    args: queriesEnabled ? {} : "skip",
  });
  const postsQuery = useQuery_experimental({
    query: api.blog.listPublished,
    args: queriesEnabled ? { page: 1, pageSize: 50 } : "skip",
  });

  const loadFailed = projectsQuery.status === "error" || postsQuery.status === "error";
  const isLoadingData =
    queriesEnabled && (projectsQuery.status === "pending" || postsQuery.status === "pending");

  const allEntries = useMemo<PaletteEntry[]>(
    () => [
      ...PAGE_ENTRIES,
      ...(projectsQuery.status === "success" ? buildProjectEntries(projectsQuery.data) : []),
      ...(postsQuery.status === "success" ? buildPostEntries(postsQuery.data.posts) : []),
    ],
    [projectsQuery, postsQuery]
  );

  const close = useCallback(() => {
    setIsOpen(false);
    if (loadFailed) setHasOpened(false);
  }, [loadFailed]);

  const open = useCallback(
    (invoker?: HTMLElement) => {
      if (isAdmin) return;
      invokerRef.current =
        invoker ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setHasOpened(true);
      setIsOpen(true);
    },
    [isAdmin]
  );

  // Close on route change (including navigation caused by selecting an
  // entry), following the render-phase adjustment pattern in MobileNav.
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    if (isOpen) {
      setIsOpen(false);
      if (loadFailed) setHasOpened(false);
    }
  }

  // Global shortcut + Escape. While open, Cmd/Ctrl+K toggles closed from
  // anywhere (including the palette input itself); while closed, the
  // typing guard keeps the shortcut out of other text fields.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isOpen && !isAdmin) {
          event.preventDefault();
          close();
        }
        return;
      }
      const isShortcut =
        (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k";
      if (!isShortcut || event.repeat || isAdmin) return;
      if (isOpen) {
        event.preventDefault();
        close();
        return;
      }
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      open();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close, isAdmin, isOpen, open]);

  const value = useMemo<CommandPaletteContextValue>(
    () => ({ isOpen: isOpen && !isAdmin, open, close }),
    [close, isAdmin, isOpen, open]
  );

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      {isOpen && !isAdmin ? (
        <CommandPaletteDialog
          entries={allEntries}
          isLoading={isLoadingData}
          projectsFailed={projectsQuery.status === "error"}
          postsFailed={postsQuery.status === "error"}
          invokerRef={invokerRef}
          onClose={close}
        />
      ) : null}
    </CommandPaletteContext.Provider>
  );
}

interface CommandPaletteDialogProps {
  entries: PaletteEntry[];
  isLoading: boolean;
  projectsFailed: boolean;
  postsFailed: boolean;
  invokerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}

function getFocusableElements(panel: HTMLElement | null): HTMLElement[] {
  if (!panel) return [];
  return Array.from(
    panel.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
}

// Moves focus to the next (or previous, for Shift+Tab) focusable element in
// the panel, wrapping at both ends. Returns false when there is nothing to
// move focus to, so callers can leave the event alone in that case.
function moveFocusForTab(panel: HTMLElement | null, shiftKey: boolean): boolean {
  const focusables = getFocusableElements(panel);
  if (focusables.length === 0) return false;
  const active = document.activeElement;
  const focusIndex = active instanceof HTMLElement ? focusables.indexOf(active) : -1;
  const nextIndex = shiftKey
    ? focusIndex <= 0
      ? focusables.length - 1
      : focusIndex - 1
    : focusIndex === -1
      ? 0
      : (focusIndex + 1) % focusables.length;
  focusables[nextIndex].focus();
  return true;
}

/**
 * Modal dialog: a labelled search input above a grouped listbox of results.
 * Focus stays in the input (`aria-activedescendant` names the active entry)
 * while arrows move the active entry across groups; Enter/click activates
 * through the router, then closes. On unmount — however it was closed —
 * focus returns to the element that opened the palette.
 */
function CommandPaletteDialog({
  entries,
  isLoading,
  projectsFailed,
  postsFailed,
  invokerRef,
  onClose,
}: CommandPaletteDialogProps) {
  const navigate = useNavigate();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const listId = `${baseId}-listbox`;
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef(new Map<string, HTMLDivElement>());
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const groups = useMemo(() => groupEntries(filterEntries(entries, query)), [entries, query]);
  const flatEntries = useMemo(() => groups.flatMap((group) => group.entries), [groups]);
  const activeEntry = flatEntries[activeIndex] ?? null;

  const optionId = (entry: PaletteEntry) => `${baseId}-option-${entry.id}`;

  useEffect(() => {
    if (flatEntries.length > 0 && activeIndex >= flatEntries.length) setActiveIndex(0);
  }, [activeIndex, flatEntries.length]);

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      const invoker = invokerRef.current;
      if (invoker && document.contains(invoker)) invoker.focus();
    };
  }, [invokerRef]);

  // Document-level guards while the dialog is mounted. The Tab trap here is
  // the fallback for focus that has left the panel (for example on <body>
  // after a backdrop press): the in-panel React handler below runs first
  // during bubbling and preventDefaults, so this listener only moves focus
  // when the panel handler did not already handle the Tab. A pointer/mouse
  // press that lands exactly on the backdrop (not the panel) dismisses the
  // dialog; unmount then restores focus to the invoker.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Tab" || event.defaultPrevented) return;
      if (moveFocusForTab(panelRef.current, event.shiftKey)) event.preventDefault();
    };
    const onBackdropPointerDown = (event: Event) => {
      const backdrop = backdropRef.current;
      if (backdrop && event.target === backdrop) {
        // Cancel before closing: the mousedown default would move focus to
        // the backdrop/body after unmount, overriding the focus restore to
        // the invoker. Canceling pointerdown also suppresses the
        // compatibility mousedown that would otherwise do the same.
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onBackdropPointerDown);
    document.addEventListener("mousedown", onBackdropPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onBackdropPointerDown);
      document.removeEventListener("mousedown", onBackdropPointerDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!activeEntry) return;
    const element = optionRefs.current.get(activeEntry.id);
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ block: "nearest" });
    }
  }, [activeEntry]);

  const activateEntry = (entry: PaletteEntry) => {
    navigate({ to: entry.path });
    onClose();
  };

  const moveActive = (delta: number) => {
    if (flatEntries.length === 0) return;
    setActiveIndex((current) => (current + delta + flatEntries.length) % flatEntries.length);
  };

  const trapTab = (event: ReactKeyboardEvent<HTMLElement>) => {
    // Deterministically move focus to the next/previous focusable element
    // (wrapping at the ends) instead of swallowing the natural Tab step.
    if (moveFocusForTab(panelRef.current, event.shiftKey)) event.preventDefault();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        if (flatEntries.length > 0) setActiveIndex(flatEntries.length - 1);
        break;
      case "Enter": {
        // The close button keeps its native Enter behaviour; Enter anywhere
        // else in the dialog activates the current entry.
        const target = event.target;
        const onEntrySurface =
          target === inputRef.current ||
          (target instanceof HTMLElement && target.getAttribute("role") === "option");
        if (onEntrySurface && activeEntry) {
          event.preventDefault();
          activateEntry(activeEntry);
        }
        break;
      }
      case "Tab":
        trapTab(event);
        break;
      default:
        break;
    }
  };

  const trimmedQuery = query.trim();
  const hasListbox = flatEntries.length > 0;
  const loadFailed = projectsFailed || postsFailed;
  const failedSources = [
    ...(projectsFailed ? ["projects"] : []),
    ...(postsFailed ? ["posts"] : []),
  ];
  const workingSources = [
    ...(projectsFailed ? [] : ["projects"]),
    ...(postsFailed ? [] : ["posts"]),
  ];
  const failedLabel = failedSources.join(" and ");
  const loadFailureText = failedLabel
    ? `${failedLabel.charAt(0).toUpperCase()}${failedLabel.slice(1)} could not be loaded. Pages${
        workingSources.length > 0 ? ` and ${workingSources.join(" and ")}` : ""
      } still work — close and reopen to retry.`
    : "";

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[100] flex items-start justify-center bg-(--color-aubergine)/70 px-4 pt-[10vh]"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-xl overflow-hidden rounded-lg border border-(--color-border) bg-(--color-bg-primary) shadow-xl"
      >
        <h2 id={titleId} className="sr-only">
          Command palette
        </h2>

        <div className="flex items-center gap-2 border-b border-(--color-border) px-4 transition-colors focus-within:border-(--color-ubuntu-orange) focus-within:ring-1 focus-within:ring-(--color-ubuntu-orange)">
          <span aria-hidden="true" className="font-mono font-bold text-(--color-terminal-green)">
            &gt;
          </span>
          <label htmlFor={`${baseId}-input`} className="sr-only">
            Search pages, projects, posts
          </label>
          <input
            ref={inputRef}
            id={`${baseId}-input`}
            type="text"
            role="combobox"
            aria-expanded={hasListbox}
            aria-controls={hasListbox ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={activeEntry ? optionId(activeEntry) : undefined}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search pages, projects, posts"
            autoComplete="off"
            spellCheck={false}
            className="min-h-11 min-w-0 flex-1 bg-transparent py-3 font-mono text-(--color-text-primary) outline-none placeholder:text-(--color-placeholder-text)"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={onClose}
            onKeyDown={handleKeyDown}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded text-(--color-text-secondary) transition-colors hover:text-(--color-text-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ubuntu-orange)"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        {loadFailed ? (
          <p
            role="alert"
            className="border-b border-(--color-border) px-4 py-2.5 text-sm text-(--color-text-secondary)"
          >
            {loadFailureText}
          </p>
        ) : null}
        {isLoading ? (
          <p
            role="status"
            className="border-b border-(--color-border) px-4 py-2.5 font-mono text-sm text-(--color-text-secondary)"
          >
            Loading projects and posts…
          </p>
        ) : null}

        {hasListbox ? (
          <div
            id={listId}
            role="listbox"
            aria-label="Results"
            className="max-h-[50vh] overflow-y-auto py-1"
          >
            {groups.map((group) => (
              <fieldset key={group.id} aria-labelledby={`${baseId}-heading-${group.id}`}>
                <div
                  id={`${baseId}-heading-${group.id}`}
                  className="px-4 pt-2 pb-1 font-mono text-xs tracking-wide text-(--color-text-secondary)"
                >
                  {group.label}
                </div>
                {group.entries.map((entry) => {
                  const isActive = entry === activeEntry;
                  const index = flatEntries.indexOf(entry);
                  return (
                    <div
                      key={entry.id}
                      ref={(element) => {
                        if (element) optionRefs.current.set(entry.id, element);
                        else optionRefs.current.delete(entry.id);
                      }}
                      id={optionId(entry)}
                      role="option"
                      aria-selected={isActive}
                      tabIndex={-1}
                      onClick={() => activateEntry(entry)}
                      onMouseEnter={() => setActiveIndex(index)}
                      onKeyDown={handleKeyDown}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2.5",
                        isActive
                          ? "border-l-2 border-(--color-ubuntu-orange) bg-(--color-surface) text-(--color-text-primary)"
                          : "border-l-2 border-transparent text-(--color-text-secondary)"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="w-3 shrink-0 font-mono font-bold text-(--color-terminal-green)"
                      >
                        {isActive ? ">" : " "}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{entry.title}</span>
                        {entry.excerpt ? (
                          <span className="block truncate text-sm">{entry.excerpt}</span>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </fieldset>
            ))}
          </div>
        ) : isLoading ? null : (
          <p role="status" className="px-4 py-6 text-sm text-(--color-text-secondary)">
            No results for “{trimmedQuery}”. Try another search, or press Escape to close.
          </p>
        )}

        <p
          aria-hidden="true"
          className="border-t border-(--color-border) px-4 py-2 font-mono text-xs text-(--color-text-secondary)"
        >
          ↑↓ navigate · Enter select · Esc close
        </p>
      </div>
    </div>
  );
}
