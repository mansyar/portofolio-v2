// @vitest-environment edge-runtime
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { api, internal } from "../_generated/api";
import schema from "../schema";
import {
  MS_PER_DAY,
  POST_STALE_DAYS,
  PROJECT_STALE_DAYS,
  RESUME_STALE_DAYS,
  ageDays,
  effectiveTimestamp,
  isStale,
} from "../lib/freshness";
import { installFakeTimers, restoreRealTimers } from "../../vitest.fake-timers";

const modules = import.meta.glob(["../**/*.ts", "!../__tests__/**"]);

// `convex/lib/auth.ts` reads `ADMIN_EMAIL` once, when the module is first
// imported. Stubbing it in `beforeEach` means it is set before the first
// handler call pulls the module into the graph.
const ADMIN_EMAIL = "admin@example.com";
const adminIdentity = { subject: "admin-user", email: ADMIN_EMAIL };

const NOW = 1_800_000_000_000;

describe("freshness library fallback chain", () => {
  it("posts fall back updatedAt ?? publishedAt ?? _creationTime", () => {
    expect(
      effectiveTimestamp({ updatedAt: 300, publishedAt: 200, _creationTime: 100 }, "post")
    ).toBe(300);
    expect(effectiveTimestamp({ publishedAt: 200, _creationTime: 100 }, "post")).toBe(200);
    expect(effectiveTimestamp({ _creationTime: 100 }, "post")).toBe(100);
  });

  it("projects and resume fall back updatedAt ?? _creationTime, ignoring publishedAt", () => {
    for (const kind of ["project", "resume"] as const) {
      expect(
        effectiveTimestamp({ updatedAt: 300, publishedAt: 200, _creationTime: 100 }, kind)
      ).toBe(300);
      expect(effectiveTimestamp({ publishedAt: 200, _creationTime: 100 }, kind)).toBe(100);
    }
  });
});

describe("freshness thresholds and age clamping", () => {
  it("is fresh exactly at the threshold and stale one day past it", () => {
    const cases = [
      { kind: "project" as const, days: PROJECT_STALE_DAYS },
      { kind: "resume" as const, days: RESUME_STALE_DAYS },
      { kind: "post" as const, days: POST_STALE_DAYS },
    ];
    for (const { kind, days } of cases) {
      const oneBefore = { _creationTime: NOW - (days - 1) * MS_PER_DAY };
      expect(isStale(oneBefore, kind, NOW)).toBe(false);
      expect(ageDays(oneBefore, kind, NOW)).toBe(days - 1);

      const atThreshold = { _creationTime: NOW - days * MS_PER_DAY };
      expect(isStale(atThreshold, kind, NOW)).toBe(false);
      expect(ageDays(atThreshold, kind, NOW)).toBe(days);

      const onePast = { _creationTime: NOW - (days + 1) * MS_PER_DAY };
      expect(isStale(onePast, kind, NOW)).toBe(true);
      expect(ageDays(onePast, kind, NOW)).toBe(days + 1);
    }
  });

  it("uses updatedAt over _creationTime when deciding staleness", () => {
    const recentlyEdited = {
      updatedAt: NOW - 1 * MS_PER_DAY,
      _creationTime: NOW - 500 * MS_PER_DAY,
    };
    expect(isStale(recentlyEdited, "project", NOW)).toBe(false);
    expect(ageDays(recentlyEdited, "project", NOW)).toBe(1);
  });

  it("clamps future timestamps to age 0 and never marks them stale", () => {
    const future = { updatedAt: NOW + 30 * MS_PER_DAY, _creationTime: NOW };
    expect(ageDays(future, "post", NOW)).toBe(0);
    expect(isStale(future, "post", NOW)).toBe(false);
    expect(ageDays({ _creationTime: NOW + MS_PER_DAY }, "resume", NOW)).toBe(0);
  });

  it("floors partial days when computing age", () => {
    const item = { _creationTime: NOW - 10 * MS_PER_DAY - 12 * 60 * 60 * 1000 };
    expect(ageDays(item, "project", NOW)).toBe(10);
  });
});

describe("dashboard.getFreshnessSummary", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_EMAIL", ADMIN_EMAIL);
    // Freeze "now" at NOW (setSystemTime via the shared helper) so handler
    // Date.now() calls and every age assertion are independent of run date.
    installFakeTimers(NOW);
  });

  afterEach(() => {
    restoreRealTimers();
    vi.unstubAllEnvs();
  });

  it("counts only visible projects and published posts, oldest stale first", async () => {
    const t = convexTest(schema, modules);
    const now = NOW;
    const day = MS_PER_DAY;

    await t.run(async (ctx) => {
      // Visible + stale (200d)
      await ctx.db.insert("projects", {
        title: "Old Visible",
        slug: "old-visible",
        images: [],
        techStack: [],
        isFeatured: false,
        displayOrder: 1,
        isVisible: true,
        updatedAt: now - 200 * day,
      });
      // Hidden + stale: excluded
      await ctx.db.insert("projects", {
        title: "Old Hidden",
        slug: "old-hidden",
        images: [],
        techStack: [],
        isFeatured: false,
        displayOrder: 2,
        isVisible: false,
        updatedAt: now - 300 * day,
      });
      // Visible + fresh (10d)
      await ctx.db.insert("projects", {
        title: "Fresh Visible",
        slug: "fresh-visible",
        images: [],
        techStack: [],
        isFeatured: false,
        displayOrder: 3,
        isVisible: true,
        updatedAt: now - 10 * day,
      });
      // Published + stale via publishedAt fallback (250d, no updatedAt)
      await ctx.db.insert("blogPosts", {
        slug: "old-post",
        title: "Old Post",
        content: "body",
        status: "published",
        tagIds: [],
        publishedAt: now - 250 * day,
      });
      // Draft + stale: excluded
      await ctx.db.insert("blogPosts", {
        slug: "old-draft",
        title: "Old Draft",
        content: "body",
        status: "draft",
        tagIds: [],
        publishedAt: now - 400 * day,
      });
      // Published + fresh
      await ctx.db.insert("blogPosts", {
        slug: "fresh-post",
        title: "Fresh Post",
        content: "body",
        status: "published",
        tagIds: [],
        publishedAt: now - 5 * day,
      });
      // Stale resume (120d)
      await ctx.db.insert("resumeProfile", {
        fullName: "Ada Lovelace",
        updatedAt: now - 120 * day,
      });
    });

    const summary = await t
      .withIdentity(adminIdentity)
      .query(api.dashboard.getFreshnessSummary, {});

    expect(summary.projects).toEqual({ total: 2, staleCount: 1 });
    expect(summary.posts).toEqual({ total: 2, staleCount: 1 });
    expect(summary.resume).toEqual({ total: 1, staleCount: 1, present: true });

    expect(summary.staleItems.map((item) => item.type)).toEqual(["post", "project", "resume"]);
    expect(summary.staleItems.map((item) => item.slug)).toEqual(["old-post", "old-visible", null]);
    const ages = summary.staleItems.map((item) => item.ageDays);
    // Frozen clock: the oldest stale post is exactly 250 days old.
    expect(ages[0]).toBe(250);

    const limited = await t
      .withIdentity(adminIdentity)
      .query(api.dashboard.getFreshnessSummary, { limit: 1 });
    expect(limited.staleItems).toHaveLength(1);
    expect(limited.staleItems[0]?.type).toBe("post");
  });

  it("reports an absent resume as absent, never stale", async () => {
    const t = convexTest(schema, modules);

    const summary = await t
      .withIdentity(adminIdentity)
      .query(api.dashboard.getFreshnessSummary, {});

    expect(summary.resume).toEqual({ total: 0, staleCount: 0, present: false });
    expect(summary.staleItems).toEqual([]);
    expect(summary.projects.total).toBe(0);
    expect(summary.posts.total).toBe(0);
  });

  it("rejects non-admin callers", async () => {
    const t = convexTest(schema, modules);

    await expect(t.query(api.dashboard.getFreshnessSummary, {})).rejects.toThrow();
    await expect(
      t
        .withIdentity({ subject: "user-1", email: "someone@example.com" })
        .query(api.dashboard.getFreshnessSummary, {})
    ).rejects.toThrow();
  });

  it("projects.create sets updatedAt, update bumps it, toggleVisibility does not", async () => {
    const t = convexTest(schema, modules);
    const past = NOW - 1000 * MS_PER_DAY;

    const id = await t.withIdentity(adminIdentity).mutation(api.projects.create, {
      title: "Wiring Project",
      slug: "wiring-project",
      images: [],
      techStack: [],
      isFeatured: false,
      displayOrder: 1,
      isVisible: true,
    });
    const created = await t.run(async (ctx) => ctx.db.get(id));
    expect(created?.updatedAt).toBeTypeOf("number");
    expect(created?.updatedAt).toBeGreaterThan(past);

    // Rewind updatedAt, then a content edit must bump it.
    await t.run(async (ctx) => {
      await ctx.db.patch(id, { updatedAt: past });
    });
    await t.withIdentity(adminIdentity).mutation(api.projects.update, { id, title: "Renamed" });
    const afterUpdate = await t.run(async (ctx) => ctx.db.get(id));
    expect(afterUpdate?.title).toBe("Renamed");
    expect(afterUpdate?.updatedAt).toBeGreaterThan(past);

    // Rewind again; a visibility toggle must leave updatedAt untouched.
    await t.run(async (ctx) => {
      await ctx.db.patch(id, { updatedAt: past });
    });
    await t.withIdentity(adminIdentity).mutation(api.projects.toggleVisibility, { id });
    const afterToggle = await t.run(async (ctx) => ctx.db.get(id));
    expect(afterToggle?.isVisible).toBe(false);
    expect(afterToggle?.updatedAt).toBe(past);

    // Bulk toggles also leave it untouched.
    await t
      .withIdentity(adminIdentity)
      .mutation(api.projects.toggleVisibilityBulk, { ids: [id], isVisible: true });
    const afterBulk = await t.run(async (ctx) => ctx.db.get(id));
    expect(afterBulk?.updatedAt).toBe(past);
  });

  it("blog createPost sets updatedAt and updatePost bumps it", async () => {
    const t = convexTest(schema, modules);
    const past = NOW - 1000 * MS_PER_DAY;

    const id = await t.withIdentity(adminIdentity).mutation(api.blog.createPost, {
      slug: "wiring-post",
      title: "Wiring Post",
      content: "hello world",
      tagIds: [],
      status: "published",
      publishedAt: NOW,
    });
    const created = await t.run(async (ctx) => ctx.db.get(id));
    expect(created?.updatedAt).toBeTypeOf("number");
    expect(created?.updatedAt).toBeGreaterThan(past);

    await t.run(async (ctx) => {
      await ctx.db.patch(id, { updatedAt: past });
    });
    await t.withIdentity(adminIdentity).mutation(api.blog.updatePost, {
      id,
      slug: "wiring-post",
      title: "Wiring Post Edited",
      content: "hello again",
      tagIds: [],
      status: "published",
    });
    const afterUpdate = await t.run(async (ctx) => ctx.db.get(id));
    expect(afterUpdate?.title).toBe("Wiring Post Edited");
    expect(afterUpdate?.updatedAt).toBeGreaterThan(past);
  });

  it("publishScheduled stamps updatedAt when publishing a due post", async () => {
    const t = convexTest(schema, modules);
    const past = NOW - 1000 * MS_PER_DAY;

    const id = await t.run(async (ctx) =>
      ctx.db.insert("blogPosts", {
        slug: "scheduled-post",
        title: "Scheduled Post",
        content: "body",
        status: "draft",
        tagIds: [],
        scheduledAt: past,
      })
    );

    await t.mutation(internal.blog.publishScheduled, {});

    const published = await t.run(async (ctx) => ctx.db.get(id));
    expect(published?.status).toBe("published");
    expect(published?.updatedAt).toBeTypeOf("number");
    expect(published?.updatedAt).toBeGreaterThan(past);
  });

  it("resume updateProfile sets updatedAt on insert and bumps it on update", async () => {
    const t = convexTest(schema, modules);
    const past = NOW - 1000 * MS_PER_DAY;

    await t
      .withIdentity(adminIdentity)
      .mutation(api.resume.updateProfile, { fullName: "Ada Lovelace" });
    const inserted = await t.run(async (ctx) => ctx.db.query("resumeProfile").first());
    expect(inserted?.updatedAt).toBeTypeOf("number");
    expect(inserted?.updatedAt).toBeGreaterThan(past);

    if (!inserted) throw new Error("resume profile missing after insert");
    await t.run(async (ctx) => {
      await ctx.db.patch(inserted._id, { updatedAt: past });
    });
    await t.withIdentity(adminIdentity).mutation(api.resume.updateProfile, { fullName: "Ada L." });
    const updated = await t.run(async (ctx) => ctx.db.query("resumeProfile").first());
    expect(updated?.fullName).toBe("Ada L.");
    expect(updated?.updatedAt).toBeGreaterThan(past);
  });
});
