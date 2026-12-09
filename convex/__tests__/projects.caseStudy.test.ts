// @vitest-environment edge-runtime
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { api } from "../_generated/api";
import schema from "../schema";

// `convex-test` loads a function's module out of this map, so every Convex
// module has to be listed. The `_generated` directory is what lets the library
// work out the module root; the test files are excluded so they are not
// mistaken for Convex modules.
const modules = import.meta.glob(["../**/*.ts", "!../__tests__/**"]);

// `convex/lib/auth.ts` reads `ADMIN_EMAIL` once, when the module is first imported.
// Stubbing it in `beforeEach` means it is set before the first handler call pulls
// `projects.ts` (and therefore `lib/auth.ts`) into the module graph.
const ADMIN_EMAIL = "admin@example.com";
const adminIdentity = { subject: "admin-user", email: ADMIN_EMAIL };

interface ProjectArgs {
  title: string;
  slug: string;
  images: string[];
  techStack: string[];
  isFeatured: boolean;
  displayOrder: number;
  isVisible: boolean;
  role?: string;
  timeline?: string;
  metrics?: string;
}

const baseProject = (overrides: Partial<ProjectArgs> = {}): ProjectArgs => ({
  title: "Case Study Project",
  slug: "case-study-project",
  images: [],
  techStack: ["TypeScript"],
  isFeatured: false,
  displayOrder: 1,
  isVisible: true,
  ...overrides,
});

describe("projects case-study fields", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_EMAIL", ADMIN_EMAIL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("persists role, timeline, and metrics on create and returns them via bySlug", async () => {
    const t = convexTest(schema, modules);

    await t.withIdentity(adminIdentity).mutation(
      api.projects.create,
      baseProject({
        role: "Solo developer",
        timeline: "Jan 2026 - Mar 2026",
        metrics: "- Cut build time by 50%",
      })
    );

    const project = await t.query(api.projects.bySlug, { slug: "case-study-project" });

    expect(project?.role).toBe("Solo developer");
    expect(project?.timeline).toBe("Jan 2026 - Mar 2026");
    expect(project?.metrics).toBe("- Cut build time by 50%");
  });

  it("stores omitted case-study fields as undefined", async () => {
    const t = convexTest(schema, modules);

    await t.withIdentity(adminIdentity).mutation(api.projects.create, baseProject());

    const project = await t.query(api.projects.bySlug, { slug: "case-study-project" });

    expect(project).not.toBeNull();
    expect(project?.role).toBeUndefined();
    expect(project?.timeline).toBeUndefined();
    expect(project?.metrics).toBeUndefined();
  });

  it("persists role, timeline, and metrics on update", async () => {
    const t = convexTest(schema, modules);

    const id = await t.withIdentity(adminIdentity).mutation(api.projects.create, baseProject());

    await t.withIdentity(adminIdentity).mutation(api.projects.update, {
      id,
      role: "Lead developer",
      timeline: "Apr 2026 - Jun 2026",
      metrics: "- Doubled throughput",
    });

    const project = await t.query(api.projects.bySlug, { slug: "case-study-project" });

    expect(project?.role).toBe("Lead developer");
    expect(project?.timeline).toBe("Apr 2026 - Jun 2026");
    expect(project?.metrics).toBe("- Doubled throughput");
  });

  it("keeps bySlug gated by isVisible for projects carrying case-study fields", async () => {
    const t = convexTest(schema, modules);

    await t.withIdentity(adminIdentity).mutation(
      api.projects.create,
      baseProject({
        slug: "hidden-case-study",
        isVisible: false,
        role: "Solo developer",
        timeline: "Jan 2026 - Mar 2026",
        metrics: "- Cut build time by 50%",
      })
    );

    const project = await t.query(api.projects.bySlug, { slug: "hidden-case-study" });

    expect(project).toBeNull();
  });
});
