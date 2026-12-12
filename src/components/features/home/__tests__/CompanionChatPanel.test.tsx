import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../../../../../convex/_generated/api";
import { CompanionChatPanel } from "../CompanionChatPanel";
import { FALLBACK_TEXT } from "../companion-qa";

const mocks = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  calls: [] as string[],
}));

// The generated `api` refs are opaque proxies that cannot be stringified or
// used as stable map keys, so the module is replaced with plain string refs
// (same resolved module the panel imports).
vi.mock("../../../../../convex/_generated/api", () => ({
  api: {
    projects: { listFeatured: "projects:listFeatured" },
    blog: { listRecent: "blog:listRecent" },
    skills: { listVisible: "skills:listVisible" },
    resume: {
      getProfile: "resume:getProfile",
      getExperiences: "resume:getExperiences",
    },
    settings: { getPublic: "settings:getPublic" },
  },
}));

vi.mock("convex/react", () => ({
  useQuery: (ref: unknown) => {
    const key = String(ref);
    mocks.calls.push(key);
    return mocks.data.get(key);
  },
}));

function setQuery(ref: unknown, value: unknown) {
  mocks.data.set(String(ref), value);
}

function setSettledEmptyData() {
  setQuery(api.projects.listFeatured, []);
  setQuery(api.blog.listRecent, []);
  setQuery(api.skills.listVisible, []);
  setQuery(api.resume.getProfile, null);
  setQuery(api.resume.getExperiences, []);
  setQuery(api.settings.getPublic, {});
}

function setPopulatedData() {
  setQuery(api.projects.listFeatured, [
    { slug: "alpha", title: "Alpha", summary: "Alpha summary line." },
    { slug: "beta", title: "Beta", summary: "Beta summary line." },
  ]);
  setQuery(api.blog.listRecent, [
    { slug: "hello-world", title: "Hello World", excerpt: "First post." },
  ]);
  setQuery(api.skills.listVisible, [
    { name: "TypeScript", category: "Languages" },
    { name: "React", category: "Languages" },
    { name: "Docker", category: "DevOps" },
  ]);
  setQuery(api.resume.getProfile, {
    fullName: "Ansyar Test",
    title: "Software Developer",
    summary: "Builds delightful things.",
    email: "profile@example.com",
  });
  setQuery(api.resume.getExperiences, [{ role: "Developer", company: "Acme", current: true }]);
  setQuery(api.settings.getPublic, {
    email: "me@example.com",
    socialGitHub: "https://github.com/example",
  });
}

function renderPanel(seed = "morning, human.") {
  const onClose = vi.fn();
  const result = render(<CompanionChatPanel id="test-panel" seed={seed} onClose={onClose} />);
  return { onClose, ...result };
}

function submitQuestion(text: string) {
  const input = screen.getByLabelText("Ask a question");
  fireEvent.change(input, { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send question" }));
}

beforeEach(() => {
  mocks.data.clear();
  mocks.calls.length = 0;
});

describe("CompanionChatPanel", () => {
  it("seeds the arrival greeting, focuses the input, and shows suggestion chips", () => {
    renderPanel();

    const dialog = screen.getByRole("dialog", { name: "$ ask-the-robot" });
    expect(dialog).toHaveTextContent("morning, human.");
    expect(screen.getByLabelText("Ask a question")).toHaveFocus();
    expect(screen.getByText("show me his projects")).toBeInTheDocument();
    expect(screen.getByText("show me the blog")).toBeInTheDocument();
    expect(screen.getByText("what are his skills?")).toBeInTheDocument();
    expect(screen.getByText("how do i contact him?")).toBeInTheDocument();
  });

  it("lazily queries live data on mount via non-suspense useQuery", () => {
    expect(mocks.calls).toHaveLength(0);

    renderPanel();

    expect(mocks.calls).toContain(api.projects.listFeatured);
    expect(mocks.calls).toContain(api.blog.listRecent);
    expect(mocks.calls).toContain(api.skills.listVisible);
    expect(mocks.calls).toContain(api.resume.getProfile);
    expect(mocks.calls).toContain(api.resume.getExperiences);
    expect(mocks.calls).toContain(api.settings.getPublic);
  });

  it("answers a typed projects question with lines then project link chips", () => {
    setPopulatedData();
    renderPanel();

    submitQuestion("show me his projects");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("show me his projects");
    expect(dialog).toHaveTextContent("featured builds, fresh from the workshop:");
    expect(dialog).toHaveTextContent("tap a chip for the full case study.");

    const alpha = screen.getByRole("link", { name: "Alpha" });
    expect(alpha).toHaveAttribute("href", "/projects/alpha");
    expect(screen.getByRole("link", { name: "Beta" })).toHaveAttribute("href", "/projects/beta");
    // Settled non-fallback answers hide the suggestion chips again.
    expect(screen.queryByText("what are his skills?")).toBeNull();
  });

  it("submits a suggestion chip as a question and answers from the blog query", () => {
    setPopulatedData();
    renderPanel();

    fireEvent.click(screen.getByText("show me the blog"));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("show me the blog");
    expect(dialog).toHaveTextContent("fresh off the keyboard, human:");
    expect(screen.getByRole("link", { name: "Hello World" })).toHaveAttribute(
      "href",
      "/blog/hello-world"
    );
  });

  it("groups skills by category in the answer lines", () => {
    setPopulatedData();
    renderPanel();

    submitQuestion("what are his skills?");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Languages");
    expect(dialog).toHaveTextContent("TypeScript, React");
    expect(dialog).toHaveTextContent("DevOps");
    expect(dialog).toHaveTextContent("Docker");
  });

  it("answers about from profile + experiences with a resume link", () => {
    setPopulatedData();
    renderPanel();

    submitQuestion("who is he?");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Ansyar Test — Software Developer");
    expect(dialog).toHaveTextContent("Builds delightful things.");
    expect(dialog).toHaveTextContent("latest gig: Developer at Acme.");
    expect(screen.getByRole("link", { name: "résumé" })).toHaveAttribute("href", "/resume");
  });

  it("answers contact with mailto and social link chips", () => {
    setPopulatedData();
    renderPanel();

    submitQuestion("how do i contact him?");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("ways to reach this human:");
    expect(screen.getByRole("link", { name: "email" })).toHaveAttribute(
      "href",
      "mailto:me@example.com"
    );
    expect(screen.getByRole("link", { name: "github" })).toHaveAttribute(
      "href",
      "https://github.com/example"
    );
  });

  it("shows thinking… while the relevant query is pending, then resolves in place", () => {
    // No settled data: every query reads as pending (undefined).
    const { onClose, rerender } = renderPanel();

    submitQuestion("show me his projects");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("thinking…");
    expect(dialog).not.toHaveTextContent("featured builds");
    expect(screen.queryByRole("link", { name: "Alpha" })).toBeNull();

    setPopulatedData();
    rerender(<CompanionChatPanel id="test-panel" seed="morning, human." onClose={onClose} />);

    expect(screen.getByRole("dialog")).not.toHaveTextContent("thinking…");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "featured builds, fresh from the workshop:"
    );
    expect(screen.getByRole("link", { name: "Alpha" })).toHaveAttribute("href", "/projects/alpha");
  });

  it("renders the settled-empty one-liners when data has loaded empty", () => {
    setSettledEmptyData();
    renderPanel();

    submitQuestion("show me his projects");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "no featured projects yet. check back soon."
    );

    submitQuestion("what are his skills?");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "no skill modules loaded yet. check back soon."
    );

    submitQuestion("who is he?");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "no profile filed yet. the robot does not know this human that well yet."
    );

    submitQuestion("show me the blog");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "no posts filed yet. the robot is waiting for inspiration."
    );

    submitQuestion("how do i contact him?");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "no contact info filed yet. check back soon."
    );
  });

  it("guards empty submits: no bubble appended, draft kept", () => {
    setPopulatedData();
    const { container } = renderPanel();

    submitQuestion("   ");

    expect(container.querySelectorAll(".companion-chat__bubble--user")).toHaveLength(0);
    expect(screen.getByLabelText("Ask a question")).toHaveValue("   ");
  });

  it("falls back with suggestion chips, and a chip then submits as a question", () => {
    setPopulatedData();
    renderPanel();

    submitQuestion("what is the meaning of life?");

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(FALLBACK_TEXT);
    expect(screen.getByText("what are his skills?")).toBeInTheDocument();

    fireEvent.click(screen.getByText("what are his skills?"));

    expect(dialog).toHaveTextContent("TypeScript, React");
    expect(screen.queryByText("show me the blog")).toBeNull();
  });

  it("closes on Escape and on the close button", () => {
    const { onClose } = renderPanel();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close chat panel" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("keeps bubbles in submission order inside a polite live log", () => {
    setPopulatedData();
    renderPanel();

    submitQuestion("show me his projects");
    submitQuestion("what are his skills?");

    const log = screen.getByRole("log");
    expect(log).toHaveAttribute("aria-live", "polite");
    const text = log.textContent ?? "";
    expect(text.indexOf("show me his projects")).toBeLessThan(text.indexOf("featured builds"));
    expect(text.indexOf("featured builds")).toBeLessThan(text.indexOf("what are his skills?"));
    expect(text.indexOf("what are his skills?")).toBeLessThan(text.indexOf("TypeScript, React"));
  });
});
