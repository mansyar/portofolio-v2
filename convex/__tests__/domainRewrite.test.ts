// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import { internal } from "../_generated/api";
import schema from "../schema";

const modules = import.meta.glob(["../**/*.ts", "!../__tests__/**"]);

type TestConvex = ReturnType<typeof convexTest>;

const OLD_CONTENT =
  '<p>See <a href="https://ansyar-world.top/post">apex</a> and <img src="https://api.ansyar-world.top/api/storage/img9"> plus bare mention of ansyar-world.top here.</p>';
const NEW_CONTENT =
  '<p>See <a href="https://ansyar.dev/post">apex</a> and <img src="https://api.ansyar.dev/api/storage/img9"> plus bare mention of ansyar.dev here.</p>';

async function seed(t: TestConvex) {
  return await t.run(async (ctx) => {
    const projectId = await ctx.db.insert("projects", {
      slug: "rewrite-me",
      title: "Rewrite Me",
      thumbnailUrl: "https://api.ansyar-world.top/api/storage/thumb1",
      images: ["https://api.ansyar-world.top/api/storage/abc123", "https://example.com/keep.png"],
      techStack: [],
      liveDemoUrl: "https://demo.ansyar-world.top/app",
      isFeatured: false,
      displayOrder: 1,
      isVisible: true,
    });
    const cleanProjectId = await ctx.db.insert("projects", {
      slug: "clean-project",
      title: "Clean Project",
      thumbnailUrl: "https://ansyar.dev/already.png",
      images: ["https://cdn.example.com/a.png"],
      techStack: [],
      isFeatured: false,
      displayOrder: 2,
      isVisible: true,
    });

    const postId = await ctx.db.insert("blogPosts", {
      slug: "domain-mentions",
      title: "Domain Mentions",
      excerpt: "Mirror at demo.ansyar-world.top.",
      content: OLD_CONTENT,
      coverImageUrl: "https://api.ansyar-world.top/api/storage/cover1",
      tagIds: [],
      status: "draft",
    });
    const cleanPostId = await ctx.db.insert("blogPosts", {
      slug: "clean-post",
      title: "Clean Post",
      content: "No old domain here.",
      tagIds: [],
      status: "published",
    });

    const usesId = await ctx.db.insert("usesItems", {
      category: "editor",
      name: "Old Tool",
      url: "https://tool.ansyar-world.top/",
      imageUrl: "https://ansyar.dev/new.png",
      displayOrder: 1,
      isVisible: true,
    });
    const cleanUsesId = await ctx.db.insert("usesItems", {
      category: "editor",
      name: "Clean Tool",
      url: "https://example.com/tool",
      displayOrder: 2,
      isVisible: true,
    });

    const resumeId = await ctx.db.insert("resumeProfile", {
      fullName: "Test Person",
      websiteUrl: "https://ansyar-world.top",
    });

    const settingId = await ctx.db.insert("siteSettings", {
      key: "oldSiteUrl",
      value: "https://ansyar-world.top/about",
    });
    const linksSettingId = await ctx.db.insert("siteSettings", {
      key: "links",
      value: {
        homepage: "https://ansyar-world.top",
        count: 3,
        docs: ["see api.ansyar-world.top for files"],
      },
    });

    return {
      projectId,
      cleanProjectId,
      postId,
      cleanPostId,
      usesId,
      cleanUsesId,
      resumeId,
      settingId,
      linksSettingId,
    };
  });
}

type SeedIds = Awaited<ReturnType<typeof seed>>;

async function snapshot(t: TestConvex, ids: SeedIds) {
  return await t.run(async (ctx) => ({
    project: await ctx.db.get("projects", ids.projectId),
    cleanProject: await ctx.db.get("projects", ids.cleanProjectId),
    post: await ctx.db.get("blogPosts", ids.postId),
    cleanPost: await ctx.db.get("blogPosts", ids.cleanPostId),
    usesItem: await ctx.db.get("usesItems", ids.usesId),
    cleanUsesItem: await ctx.db.get("usesItems", ids.cleanUsesId),
    resumeProfile: await ctx.db.get("resumeProfile", ids.resumeId),
    setting: await ctx.db.get("siteSettings", ids.settingId),
    linksSetting: await ctx.db.get("siteSettings", ids.linksSettingId),
  }));
}

function tableOf<T extends { table: string }>(tables: readonly T[], name: string): T {
  const table = tables.find((entry) => entry.table === name);
  if (table === undefined) {
    throw new Error(`missing table ${name}`);
  }
  return table;
}

function fieldOf<T extends { field: string }>(table: { fields: readonly T[] }, name: string): T {
  const field = table.fields.find((entry) => entry.field === name);
  if (field === undefined) {
    throw new Error(`missing field ${name}`);
  }
  return field;
}

describe("domainRewrite.scanStoredDomainUrls", () => {
  it("reports exact per-table/per-field counts split by rule and kind, with doc refs and samples, and writes nothing", async () => {
    const t = convexTest(schema, modules);
    const ids = await seed(t);
    const before = await snapshot(t, ids);

    const scan = await t.query(internal.domainRewrite.scanStoredDomainUrls, {});

    expect(scan.totalOccurrences).toBe(13);
    expect(scan.byRule).toEqual({ R1: 4, R2: 2, R3: 4, R4: 3 });
    expect(scan.byKind).toEqual({ "url-scheme": 10, "bare-host": 3 });

    const projects = tableOf(scan.tables, "projects");
    expect(projects.docsExamined).toBe(2);
    expect(projects.docsWithOccurrences).toBe(1);
    expect(projects.occurrences).toBe(3);
    expect(projects.byRule).toEqual({ R1: 2, R2: 1, R3: 0, R4: 0 });
    expect(projects.byKind).toEqual({
      "url-scheme": 3,
      "bare-host": 0,
    });

    const thumbnail = fieldOf(projects, "thumbnailUrl");
    expect(thumbnail.occurrences).toBe(1);
    expect(thumbnail.byRule).toEqual({ R1: 1, R2: 0, R3: 0, R4: 0 });
    expect(thumbnail.docs).toEqual([{ id: ids.projectId, slug: "rewrite-me" }]);
    expect(thumbnail.samplesByRule.R1).toEqual(["https://api.ansyar-world.top/api/storage/thumb1"]);

    const images = fieldOf(projects, "images");
    expect(images.occurrences).toBe(1);
    expect(images.samplesByRule.R1).toEqual(["https://api.ansyar-world.top/api/storage/abc123"]);

    const liveDemo = fieldOf(projects, "liveDemoUrl");
    expect(liveDemo.occurrences).toBe(1);
    expect(liveDemo.byRule).toEqual({ R1: 0, R2: 1, R3: 0, R4: 0 });
    expect(liveDemo.byKind).toEqual({
      "url-scheme": 1,
      "bare-host": 0,
    });

    const blogPosts = tableOf(scan.tables, "blogPosts");
    expect(blogPosts.docsExamined).toBe(2);
    expect(blogPosts.docsWithOccurrences).toBe(1);
    expect(blogPosts.occurrences).toBe(5);
    expect(blogPosts.byRule).toEqual({ R1: 2, R2: 0, R3: 1, R4: 2 });

    const cover = fieldOf(blogPosts, "coverImageUrl");
    expect(cover.occurrences).toBe(1);
    expect(cover.byRule.R1).toBe(1);
    expect(cover.docs).toEqual([{ id: ids.postId, slug: "domain-mentions" }]);

    const content = fieldOf(blogPosts, "content");
    expect(content.occurrences).toBe(3);
    expect(content.byRule).toEqual({ R1: 1, R2: 0, R3: 1, R4: 1 });
    expect(content.byKind).toEqual({
      "url-scheme": 2,
      "bare-host": 1,
    });
    expect(content.samplesByRule.R3).toEqual(["https://ansyar-world.top/post"]);
    expect(content.samplesByRule.R1).toEqual(["https://api.ansyar-world.top/api/storage/img9"]);
    expect(content.samplesByRule.R4).toEqual(["ansyar-world.top"]);

    const excerpt = fieldOf(blogPosts, "excerpt");
    expect(excerpt.occurrences).toBe(1);
    expect(excerpt.byRule).toEqual({ R1: 0, R2: 0, R3: 0, R4: 1 });
    expect(excerpt.samplesByRule.R4).toEqual(["demo.ansyar-world.top"]);

    const usesItems = tableOf(scan.tables, "usesItems");
    expect(usesItems.docsExamined).toBe(2);
    expect(usesItems.docsWithOccurrences).toBe(1);
    expect(usesItems.occurrences).toBe(1);
    const usesUrl = fieldOf(usesItems, "url");
    expect(usesUrl.byRule.R2).toBe(1);
    expect(usesUrl.docs).toEqual([{ id: ids.usesId }]);

    const resumeProfile = tableOf(scan.tables, "resumeProfile");
    expect(resumeProfile.docsExamined).toBe(1);
    const website = fieldOf(resumeProfile, "websiteUrl");
    expect(website.occurrences).toBe(1);
    expect(website.byRule.R3).toBe(1);
    expect(website.docs).toEqual([{ id: ids.resumeId }]);

    const siteSettings = tableOf(scan.tables, "siteSettings");
    expect(siteSettings.docsExamined).toBe(2);
    expect(siteSettings.docsWithOccurrences).toBe(2);
    expect(siteSettings.occurrences).toBe(3);
    const value = fieldOf(siteSettings, "value");
    expect(value.occurrences).toBe(3);
    expect(value.byRule).toEqual({ R1: 0, R2: 0, R3: 2, R4: 1 });
    expect(value.docs).toEqual([
      { id: ids.settingId, key: "oldSiteUrl" },
      { id: ids.linksSettingId, key: "links" },
    ]);

    // Scan is strictly read-only.
    expect(await snapshot(t, ids)).toEqual(before);
  });
});

describe("domainRewrite.rewriteStoredDomainUrls", () => {
  it("dry-run ignores confirm, reports the apply counts, and writes nothing", async () => {
    const t = convexTest(schema, modules);
    const ids = await seed(t);
    const before = await snapshot(t, ids);

    const result = await t.mutation(internal.domainRewrite.rewriteStoredDomainUrls, {
      dryRun: true,
      confirm: "not-the-confirmation",
    });

    expect(result.applied).toBe(false);
    if (!("tables" in result) || result.tables === undefined) {
      throw new Error("expected dry-run counts");
    }
    expect(result.dryRun).toBe(true);
    expect(result.totalDocsExamined).toBe(9);
    expect(result.totalDocsChanged).toBe(6);
    expect(result.totalFieldOccurrencesChanged).toBe(13);
    expect(result.byRule).toEqual({ R1: 4, R2: 2, R3: 4, R4: 3 });
    expect(result.byKind).toEqual({ "url-scheme": 10, "bare-host": 3 });

    const projects = tableOf(result.tables, "projects");
    expect(projects.docsExamined).toBe(2);
    expect(projects.docsChanged).toBe(1);
    expect(projects.fieldOccurrencesChanged).toBe(3);
    const liveDemo = fieldOf(projects, "liveDemoUrl");
    expect(liveDemo.occurrencesChanged).toBe(1);
    expect(liveDemo.docsChanged).toBe(1);

    expect(await snapshot(t, ids)).toEqual(before);
  });

  it("refuses a non-dry-run without the exact confirm value and writes nothing", async () => {
    const t = convexTest(schema, modules);
    const ids = await seed(t);
    const before = await snapshot(t, ids);

    const result = await t.mutation(internal.domainRewrite.rewriteStoredDomainUrls, {
      dryRun: false,
      confirm: "yes",
    });

    expect(result.applied).toBe(false);
    if (!("reason" in result)) {
      throw new Error("expected confirmation_required");
    }
    expect(result.reason).toBe("confirmation_required");
    expect(await snapshot(t, ids)).toEqual(before);
  });

  it("apply rewrites only the host portion everywhere, then scans zero and re-applies as a no-op", async () => {
    const t = convexTest(schema, modules);
    const ids = await seed(t);

    const result = await t.mutation(internal.domainRewrite.rewriteStoredDomainUrls, {
      dryRun: false,
      confirm: "rewrite",
    });

    expect(result.applied).toBe(true);
    if (!("tables" in result)) {
      throw new Error("expected apply counts");
    }
    expect(result.dryRun).toBe(false);
    expect(result.totalDocsExamined).toBe(9);
    expect(result.totalDocsChanged).toBe(6);
    expect(result.totalFieldOccurrencesChanged).toBe(13);
    expect(result.byRule).toEqual({ R1: 4, R2: 2, R3: 4, R4: 3 });
    expect(result.byKind).toEqual({ "url-scheme": 10, "bare-host": 3 });

    const after = await snapshot(t, ids);

    // Storage IDs, paths and non-URL text are preserved verbatim.
    expect(after.project?.thumbnailUrl).toBe("https://api.ansyar.dev/api/storage/thumb1");
    expect(after.project?.images).toEqual([
      "https://api.ansyar.dev/api/storage/abc123",
      "https://example.com/keep.png",
    ]);
    expect(after.project?.liveDemoUrl).toBe("https://demo.ansyar.dev/app");

    expect(after.post?.coverImageUrl).toBe("https://api.ansyar.dev/api/storage/cover1");
    expect(after.post?.content).toBe(NEW_CONTENT);
    expect(after.post?.excerpt).toBe("Mirror at demo.ansyar.dev.");

    expect(after.usesItem?.url).toBe("https://tool.ansyar.dev/");
    expect(after.resumeProfile?.websiteUrl).toBe("https://ansyar.dev");
    expect(after.setting?.value).toBe("https://ansyar.dev/about");
    expect(after.linksSetting?.value).toEqual({
      homepage: "https://ansyar.dev",
      count: 3,
      docs: ["see api.ansyar.dev for files"],
    });

    // Clean rows are untouched.
    expect(after.cleanProject?.thumbnailUrl).toBe("https://ansyar.dev/already.png");
    expect(after.cleanPost?.content).toBe("No old domain here.");

    const rescan = await t.query(internal.domainRewrite.scanStoredDomainUrls, {});
    expect(rescan.totalOccurrences).toBe(0);
    expect(rescan.byRule).toEqual({ R1: 0, R2: 0, R3: 0, R4: 0 });

    const second = await t.mutation(internal.domainRewrite.rewriteStoredDomainUrls, {
      dryRun: false,
      confirm: "rewrite",
    });
    expect(second.applied).toBe(true);
    if (!("tables" in second)) {
      throw new Error("expected second apply counts");
    }
    expect(second.totalDocsChanged).toBe(0);
    expect(second.totalFieldOccurrencesChanged).toBe(0);
    expect(await snapshot(t, ids)).toEqual(after);
  });

  it("covers usesItems.imageUrl and siteSettings.key, and hardens scheme/port/case/lookalike cases", async () => {
    const t = convexTest(schema, modules);

    const ids = await t.run(async (ctx) => {
      const usesId = await ctx.db.insert("usesItems", {
        category: "editor",
        name: "Image Tool",
        url: "https://example.com/tool",
        imageUrl: "https://api.ansyar-world.top/api/storage/tool1",
        displayOrder: 1,
        isVisible: true,
      });
      const settingId = await ctx.db.insert("siteSettings", {
        key: "api.ansyar-world.top",
        value: "clean",
      });
      const postId = await ctx.db.insert("blogPosts", {
        slug: "edge-cases",
        title: "Edge Cases",
        content:
          "port https://api.ansyar-world.top:8443/api/storage/p1 http http://demo.ansyar-world.top/a proto //cdn.ansyar-world.top/lib.js upper https://API.ANSYAR-WORLD.TOP/api/storage/up look1 https://xansyar-world.top/ look2 https://ansyar-world.top.evil.com/",
        tagIds: [],
        status: "draft",
      });
      return { usesId, settingId, postId };
    });

    const scan = await t.query(internal.domainRewrite.scanStoredDomainUrls, {});
    expect(scan.totalOccurrences).toBe(6);
    expect(scan.byRule).toEqual({ R1: 3, R2: 2, R3: 0, R4: 1 });

    const usesItems = tableOf(scan.tables, "usesItems");
    expect(fieldOf(usesItems, "imageUrl").byRule.R1).toBe(1);

    const siteSettings = tableOf(scan.tables, "siteSettings");
    const keyField = fieldOf(siteSettings, "key");
    expect(keyField.occurrences).toBe(1);
    expect(keyField.byRule.R4).toBe(1);

    const result = await t.mutation(internal.domainRewrite.rewriteStoredDomainUrls, {
      dryRun: false,
      confirm: "rewrite",
    });
    expect(result.applied).toBe(true);

    const after = await t.run(async (ctx) => ({
      usesItem: await ctx.db.get("usesItems", ids.usesId),
      setting: await ctx.db.get("siteSettings", ids.settingId),
      post: await ctx.db.get("blogPosts", ids.postId),
    }));

    // Port, http:// scheme and protocol-relative prefix are preserved;
    // the subdomain case is kept verbatim; lookalike hosts are untouched.
    expect(after.usesItem?.imageUrl).toBe("https://api.ansyar.dev/api/storage/tool1");
    expect(after.setting?.key).toBe("api.ansyar.dev");
    expect(after.post?.content).toBe(
      "port https://api.ansyar.dev:8443/api/storage/p1 http http://demo.ansyar.dev/a proto //cdn.ansyar.dev/lib.js upper https://API.ansyar.dev/api/storage/up look1 https://xansyar-world.top/ look2 https://ansyar-world.top.evil.com/"
    );

    const rescan = await t.query(internal.domainRewrite.scanStoredDomainUrls, {});
    expect(rescan.totalOccurrences).toBe(0);
  });
});
