import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CommandPaletteProvider } from "../CommandPalette";
import Header from "../../Header";

// The generated api proxies cannot be stringified or used as map keys, so
// the api module is replaced with plain string refs (CompanionChatPanel
// test precedent). The convex/react mock emulates subscription caching:
// a "fetch" is counted only when a query ref subscribes, and `skip` args
// unsubscribe it — so fetch counts prove lazy load, session cache reuse,
// and retry-after-error without a real Convex client. Interactions use
// fireEvent throughout: @testing-library/user-event is deliberately not a
// dependency in this repo (NFR-2).
const mocks = vi.hoisted(() => ({
  pathname: "/",
  navigate: vi.fn(),
  results: new Map<string, unknown>(),
  fetchCounts: new Map<string, number>(),
  activeRefs: new Set<string>(),
}));

vi.mock("../../../../convex/_generated/api", () => ({
  api: {
    projects: { listVisible: "projects.listVisible" },
    blog: { listPublished: "blog.listPublished" },
  },
}));

type MockQueryOptions = { query: unknown; args: unknown };

vi.mock("convex/react", () => ({
  useQuery_experimental: (options: MockQueryOptions) => {
    const ref = String(options.query);
    if (options.args === "skip") {
      mocks.activeRefs.delete(ref);
      return { status: "pending" };
    }
    if (!mocks.activeRefs.has(ref)) {
      mocks.activeRefs.add(ref);
      mocks.fetchCounts.set(ref, (mocks.fetchCounts.get(ref) ?? 0) + 1);
    }
    const configured = mocks.results.get(ref);
    if (configured instanceof Error) return { status: "error", error: configured };
    if (configured !== undefined) return { status: "success", data: configured };
    return { status: "pending" };
  },
}));

type MockLinkProps = ComponentPropsWithoutRef<"a"> & { to: string; children?: ReactNode };

vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ pathname: mocks.pathname }),
  useNavigate: () => mocks.navigate,
  Link: ({ to, children, ...props }: MockLinkProps) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

const PROJECTS_REF = "projects.listVisible";
const POSTS_REF = "blog.listPublished";

function seedSuccessData() {
  mocks.results.set(PROJECTS_REF, [
    {
      title: "Portfolio Website",
      slug: "portfolio-website",
      shortDescription: "This very site, built with TanStack Start",
      techStack: ["TanStack Start"],
    },
  ]);
  mocks.results.set(POSTS_REF, {
    posts: [
      {
        title: "Hello Convex",
        slug: "hello-convex",
        excerpt: "Realtime data without the plumbing",
      },
    ],
    hasNext: false,
  });
}

function Harness() {
  return (
    <CommandPaletteProvider>
      <Header />
      <main>
        <label htmlFor="page-search">Page search</label>
        <input id="page-search" />
        <label htmlFor="page-choice">Page choice</label>
        <select id="page-choice">
          <option value="a">Option A</option>
        </select>
        <textarea aria-label="Page notes" />
        {/* biome-ignore lint/a11y/useSemanticElements: typing-guard fixture must be an actual contentEditable element, not a native input */}
        <div
          role="textbox"
          aria-label="Editable region"
          contentEditable={true}
          tabIndex={0}
          suppressContentEditableWarning
        />
      </main>
    </CommandPaletteProvider>
  );
}

function paletteInput(): HTMLElement {
  return screen.getByRole("combobox", { name: /search pages, projects, posts/i });
}

function triggerButtons(): HTMLElement[] {
  return screen.getAllByRole("button", { name: /open command palette/i });
}

function activeOption(): HTMLElement {
  const id = paletteInput().getAttribute("aria-activedescendant");
  const element = id ? document.getElementById(id) : null;
  if (!element) throw new Error("active option not found");
  return element;
}

function typeQuery(value: string) {
  fireEvent.change(paletteInput(), { target: { value } });
}

function pressKey(key: string, init: { shiftKey?: boolean } = {}) {
  fireEvent.keyDown(paletteInput(), { key, ...init });
}

function openPalette() {
  fireEvent.click(triggerButtons()[0]);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
}

beforeEach(() => {
  mocks.pathname = "/";
  mocks.navigate.mockClear();
  mocks.results.clear();
  mocks.fetchCounts.clear();
  mocks.activeRefs.clear();
  seedSuccessData();
});

describe("command palette shortcut and triggers", () => {
  it("opens on Cmd+K and moves focus into the palette input", () => {
    render(<Harness />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: "k", metaKey: true });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(paletteInput()).toHaveFocus();
  });

  it("does not open while typing in an input, textarea, or contentEditable", () => {
    render(<Harness />);

    const pageInput = screen.getByLabelText("Page search");
    pageInput.focus();
    fireEvent.keyDown(pageInput, { key: "k", metaKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const notes = screen.getByLabelText("Page notes");
    notes.focus();
    fireEvent.keyDown(notes, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const region = screen.getByLabelText("Editable region");
    region.focus();
    fireEvent.keyDown(region, { key: "k", metaKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not open while a select element is focused", () => {
    render(<Harness />);

    const choice = screen.getByLabelText("Page choice");
    choice.focus();
    fireEvent.keyDown(choice, { key: "k", metaKey: true });
    fireEvent.keyDown(choice, { key: "k", ctrlKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("toggles closed on Cmd+K from inside the palette input", () => {
    render(<Harness />);
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(paletteInput(), { key: "k", metaKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens from the header buttons and restores focus to the invoker on Escape", () => {
    render(<Harness />);
    const buttons = triggerButtons();
    expect(buttons.length).toBeGreaterThanOrEqual(2);

    fireEvent.click(buttons[0]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(paletteInput()).toHaveFocus();

    fireEvent.keyDown(paletteInput(), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(buttons[0]).toHaveFocus();
  });

  it("closes on Escape fired on the close button", () => {
    render(<Harness />);
    const button = triggerButtons()[0];
    fireEvent.click(button);

    const closeButton = screen.getByRole("button", { name: /close command palette/i });
    closeButton.focus();
    fireEvent.keyDown(closeButton, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("closes on the close button click and restores focus to the invoker", () => {
    render(<Harness />);
    const button = triggerButtons()[0];
    fireEvent.click(button);

    fireEvent.click(screen.getByRole("button", { name: /close command palette/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("renders inert triggers when Header is used without the provider", () => {
    render(<Header />);
    fireEvent.click(triggerButtons()[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("command palette keyboard and mouse selection", () => {
  it("moves the active entry with arrows (wrapping), Home, and End", () => {
    render(<Harness />);
    openPalette();

    expect(activeOption()).toHaveTextContent("Home");
    expect(activeOption()).toHaveAttribute("aria-selected", "true");

    pressKey("ArrowUp");
    expect(activeOption()).toHaveTextContent("Contact");

    pressKey("Home");
    expect(activeOption()).toHaveTextContent("Home");

    pressKey("End");
    expect(activeOption()).toHaveTextContent("Contact");
  });

  it("navigates across groups with Enter, then closes", () => {
    render(<Harness />);
    openPalette();

    typeQuery("o");
    pressKey("End");
    expect(activeOption()).toHaveTextContent("Hello Convex");

    pressKey("ArrowUp");
    expect(activeOption()).toHaveTextContent("Portfolio Website");

    pressKey("Enter");
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/projects/portfolio-website" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("navigates on click, then closes", () => {
    render(<Harness />);
    openPalette();

    typeQuery("convex");
    fireEvent.click(screen.getByRole("option", { name: /Hello Convex/ }));

    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/blog/hello-convex" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a no-results state naming the query and the next action", () => {
    render(<Harness />);
    openPalette();

    typeQuery("zzzzqqqq");

    expect(screen.getByText(/No results for/)).toHaveTextContent("zzzzqqqq");
    expect(screen.getByText(/Try another search/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/No results for/);
    expect(paletteInput()).toHaveAttribute("aria-expanded", "false");
    expect(paletteInput()).not.toHaveAttribute("aria-controls");
  });

  it("reports aria-expanded with a listbox control while entries are shown", () => {
    render(<Harness />);
    openPalette();

    const listbox = screen.getByRole("listbox");
    expect(paletteInput()).toHaveAttribute("aria-expanded", "true");
    expect(paletteInput()).toHaveAttribute("aria-controls", listbox.id);
  });
});

describe("command palette data states", () => {
  it("does not query before first open and reuses the session cache on reopen", () => {
    render(<Harness />);
    expect(mocks.fetchCounts.size).toBe(0);

    const button = triggerButtons()[0];
    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(1);
    expect(mocks.fetchCounts.get(POSTS_REF)).toBe(1);

    typeQuery("convex");
    expect(screen.getByRole("option", { name: /Hello Convex/ })).toBeInTheDocument();

    fireEvent.keyDown(paletteInput(), { key: "Escape" });
    fireEvent.click(button);
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(1);
    expect(mocks.fetchCounts.get(POSTS_REF)).toBe(1);

    typeQuery("convex");
    expect(screen.getByRole("option", { name: /Hello Convex/ })).toBeInTheDocument();
  });

  it("filters pages while projects and posts are still loading", () => {
    mocks.results.clear();
    render(<Harness />);
    openPalette();

    typeQuery("skill");

    expect(screen.getByRole("option", { name: /Skills/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading projects and posts");
  });

  it("does not show no-results while loading, then shows the settled entry", () => {
    mocks.results.clear();
    const { rerender } = render(<Harness />);
    openPalette();

    typeQuery("convex");

    expect(screen.queryByText(/No results for/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading projects and posts");

    seedSuccessData();
    rerender(<Harness />);

    expect(screen.getByRole("option", { name: /Hello Convex/ })).toBeInTheDocument();
    expect(screen.queryByText(/No results for/)).not.toBeInTheDocument();
  });

  it("keeps pages working on load failure and retries on reopen", () => {
    mocks.results.set(PROJECTS_REF, new Error("boom"));
    mocks.results.set(POSTS_REF, new Error("boom"));
    render(<Harness />);

    const button = triggerButtons()[0];
    fireEvent.click(button);
    expect(screen.getByRole("alert")).toHaveTextContent("could not be loaded");
    expect(screen.getByRole("option", { name: /Home/ })).toBeInTheDocument();
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(1);

    fireEvent.keyDown(paletteInput(), { key: "Escape" });
    fireEvent.click(button);
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(2);
    expect(mocks.fetchCounts.get(POSTS_REF)).toBe(2);
    expect(screen.getByRole("alert")).toHaveTextContent("could not be loaded");
  });

  it("names only posts when just the posts load fails, keeping projects", () => {
    mocks.results.set(POSTS_REF, new Error("boom"));
    render(<Harness />);
    openPalette();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Posts could not be loaded");
    expect(alert).toHaveTextContent("Pages and projects still work");
    expect(alert).toHaveTextContent("close and reopen to retry");
    expect(alert).not.toHaveTextContent("Projects could not be loaded");
    typeQuery("portfolio");
    expect(screen.getByRole("option", { name: /Portfolio Website/ })).toBeInTheDocument();
  });

  it("names only projects when just the projects load fails, keeping posts", () => {
    mocks.results.set(PROJECTS_REF, new Error("boom"));
    render(<Harness />);
    openPalette();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Projects could not be loaded");
    expect(alert).toHaveTextContent("Pages and posts still work");
    expect(alert).toHaveTextContent("close and reopen to retry");
    expect(alert).not.toHaveTextContent("Posts could not be loaded");
    typeQuery("convex");
    expect(screen.getByRole("option", { name: /Hello Convex/ })).toBeInTheDocument();
  });
});

describe("command palette focus behaviour", () => {
  // fireEvent does not move focus on Tab the way a browser does, so every
  // Tab assertion goes through the dialog's own handlers, which now move
  // focus explicitly instead of swallowing the natural Tab step.
  it("traps Tab inside the dialog", () => {
    render(<Harness />);
    openPalette();

    const input = paletteInput();
    expect(input).toHaveFocus();

    const closeButton = screen.getByRole("button", { name: /close command palette/i });
    closeButton.focus();
    fireEvent.keyDown(closeButton, { key: "Tab" });
    expect(input).toHaveFocus();

    fireEvent.keyDown(input, { key: "Tab", shiftKey: true });
    expect(closeButton).toHaveFocus();
  });

  it("moves focus to the next focusable on Tab and back on Shift+Tab", () => {
    render(<Harness />);
    openPalette();

    const input = paletteInput();
    const closeButton = screen.getByRole("button", { name: /close command palette/i });
    expect(input).toHaveFocus();

    fireEvent.keyDown(input, { key: "Tab" });
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(closeButton, { key: "Tab", shiftKey: true });
    expect(input).toHaveFocus();
  });

  it("closes when the backdrop itself is pressed and restores focus to the invoker", () => {
    render(<Harness />);
    const button = triggerButtons()[0];
    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    const backdrop = screen.getByRole("dialog").parentElement;
    if (!backdrop) throw new Error("palette backdrop not found");
    // Dispatch cancelable events as a browser would: jsdom does not perform
    // the mousedown default focus shift itself, so asserting the event was
    // prevented is what guards the live-browser regression where that
    // default focus change (to the backdrop/body) ran after unmount and
    // overrode the restore to the invoker.
    const mousedown = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    act(() => {
      backdrop.dispatchEvent(mousedown);
    });
    expect(mousedown.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();

    // Same guarantee on the pointerdown path, which fires first in a real
    // press and must suppress the compatibility mousedown that follows.
    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const reopenedBackdrop = screen.getByRole("dialog").parentElement;
    if (!reopenedBackdrop) throw new Error("palette backdrop not found");
    const pointerdown = new MouseEvent("pointerdown", { bubbles: true, cancelable: true });
    act(() => {
      reopenedBackdrop.dispatchEvent(pointerdown);
    });
    expect(pointerdown.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("brings focus back into the panel when Tab is pressed after focus reaches the body", () => {
    render(<Harness />);
    openPalette();

    const input = paletteInput();
    const closeButton = screen.getByRole("button", { name: /close command palette/i });

    input.blur();
    expect(document.body).toHaveFocus();
    fireEvent.keyDown(document.body, { key: "Tab" });
    expect(input).toHaveFocus();

    input.blur();
    fireEvent.keyDown(document.body, { key: "Tab", shiftKey: true });
    expect(closeButton).toHaveFocus();
  });

  it("closes on route change", () => {
    const { rerender } = render(<Harness />);
    openPalette();

    mocks.pathname = "/about";
    rerender(<Harness />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("command palette on admin routes", () => {
  it("never mounts, triggers, or fetches on /admin", () => {
    mocks.pathname = "/admin";
    render(<Harness />);

    expect(screen.queryAllByRole("button", { name: /open command palette/i })).toHaveLength(0);
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mocks.fetchCounts.size).toBe(0);
  });

  it("does not fetch again after a public-to-admin transition following a successful open", () => {
    const { rerender } = render(<Harness />);
    openPalette();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(1);
    expect(mocks.fetchCounts.get(POSTS_REF)).toBe(1);

    // The harness cannot exercise a live router-driven route change beyond
    // swapping the mocked pathname and re-rendering, which is exactly the
    // provider's render-phase route-tracking path; no remount is involved.
    mocks.pathname = "/admin";
    rerender(<Harness />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: /open command palette/i })).toHaveLength(0);
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(1);
    expect(mocks.fetchCounts.get(POSTS_REF)).toBe(1);

    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mocks.fetchCounts.get(PROJECTS_REF)).toBe(1);
    expect(mocks.fetchCounts.get(POSTS_REF)).toBe(1);
  });
});
