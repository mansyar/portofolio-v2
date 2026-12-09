import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

/**
 * One-time rewrite of stored `ansyar-world.top` URLs to `ansyar.dev`.
 *
 * These are internal functions meant to be run by an operator from the
 * Convex dashboard (Functions tab) or via a deploy script:
 *
 *   1. Call `scanStoredDomainUrls` first and review the per-table /
 *      per-field counts and sample URLs. It never writes.
 *   2. Call `rewriteStoredDomainUrls` with `{ dryRun: true, confirm: "" }`
 *      to preview exactly what an apply would change. It never writes.
 *   3. Call `rewriteStoredDomainUrls` with
 *      `{ dryRun: false, confirm: "rewrite" }` to apply. Any other
 *      `confirm` value returns `{ applied: false, reason:
 *      "confirmation_required" }` and writes nothing. `dryRun: true`
 *      ignores `confirm` entirely.
 *
 * Only the host portion of a match is rewritten; storage IDs, paths,
 * query strings and surrounding prose are preserved verbatim. Re-running
 * an apply is a no-op once nothing matches (idempotent).
 *
 * Rules, in order (a single pass, so a matched URL is classified once):
 *
 *   R1 `https://api.ansyar-world.top/api/storage/<id>`
 *      -> `https://api.ansyar.dev/api/storage/<id>`
 *   R2 any other `https://<subdomain>.ansyar-world.top`
 *      -> same subdomain on `ansyar.dev`
 *   R3 apex `https://ansyar-world.top` -> `https://ansyar.dev`
 *   R4 any remaining bare `ansyar-world.top` mention (no scheme),
 *      including the bare storage host -> `ansyar.dev` equivalent
 *
 * R1-R3 with a scheme prefix are kind `url-scheme`; R4 is kind
 * `bare-host`. `http://` URLs keep their scheme and protocol-relative
 * `//host` URLs keep the `//`.
 */

type RuleId = "R1" | "R2" | "R3" | "R4";
type OccurrenceKind = "url-scheme" | "bare-host";

type RuleCounts = Record<RuleId, number>;
type KindCounts = Record<OccurrenceKind, number>;

interface Occurrence {
  rule: RuleId;
  kind: OccurrenceKind;
  /** The exact matched text (scheme prefix + host + port/path suffix). */
  sample: string;
}

interface DocRef {
  id: string;
  slug?: string;
  key?: string;
}

interface FieldOccurrences {
  field: string;
  occurrences: Occurrence[];
}

const TABLE_NAMES = [
  "projects",
  "blogPosts",
  "usesItems",
  "resumeProfile",
  "siteSettings",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

const FIELDS_BY_TABLE: Record<TableName, string[]> = {
  projects: ["thumbnailUrl", "images", "liveDemoUrl"],
  blogPosts: ["coverImageUrl", "content", "excerpt"],
  usesItems: ["url", "imageUrl"],
  resumeProfile: ["websiteUrl"],
  siteSettings: ["key", "value"],
};

const NEW_HOST = "ansyar.dev";
const OLD_APEX_HOST = "ansyar-world.top";
const MAX_SAMPLES_PER_RULE = 3;

function emptyRuleCounts(): RuleCounts {
  return { R1: 0, R2: 0, R3: 0, R4: 0 };
}

function emptyKindCounts(): KindCounts {
  return { "url-scheme": 0, "bare-host": 0 };
}

function emptySamplesByRule(): Record<RuleId, string[]> {
  return { R1: [], R2: [], R3: [], R4: [] };
}

/**
 * Rewrite every old-domain host in `value`, returning the new string and
 * one occurrence per rewritten host.
 *
 * The match is: an optional scheme prefix (`https://`, `http://` or
 * `//`), any subdomain labels, the apex `ansyar-world.top`, and an
 * optional port/path suffix (kept verbatim and included in the sample).
 * The lookbehind / lookahead keep longer hostnames such as
 * `xansyar-world.top` or `ansyar-world.top.evil.com` from matching, while
 * a sentence-final period after the host still does.
 */
function rewriteString(value: string): {
  value: string;
  occurrences: Occurrence[];
} {
  const occurrences: Occurrence[] = [];
  const pattern =
    /(?<![A-Za-z0-9.-])(https?:\/\/|\/\/)?((?:[A-Za-z0-9-]+\.)*)ansyar-world\.top(?![A-Za-z0-9-]|\.[A-Za-z0-9-])((?::\d+)?(?:\/[^\s"'<>)\]}]*)?)/gi;

  const rewritten = value.replace(
    pattern,
    (match, prefix: string | undefined, subdomain: string, suffix: string) => {
      const schemePrefix = prefix ?? "";
      const host = `${subdomain}${OLD_APEX_HOST}`.toLowerCase();
      const path = suffix.replace(/^:\d+/, "");

      let rule: RuleId;
      let kind: OccurrenceKind;
      if (schemePrefix === "") {
        rule = "R4";
        kind = "bare-host";
      } else if (host === `api.${OLD_APEX_HOST}` && path.startsWith("/api/storage/")) {
        rule = "R1";
        kind = "url-scheme";
      } else if (subdomain !== "") {
        rule = "R2";
        kind = "url-scheme";
      } else {
        rule = "R3";
        kind = "url-scheme";
      }

      occurrences.push({ rule, kind, sample: match });
      return `${schemePrefix}${subdomain}${NEW_HOST}${suffix}`;
    }
  );

  return { value: rewritten, occurrences };
}

/**
 * Recursively rewrite every string inside an arbitrary `siteSettings`
 * value (strings, arrays and plain objects, including object keys).
 * Non-string leaves are returned unchanged.
 */
function rewriteUnknownValue(value: unknown): {
  value: unknown;
  occurrences: Occurrence[];
} {
  if (typeof value === "string") {
    return rewriteString(value);
  }
  if (Array.isArray(value)) {
    const occurrences: Occurrence[] = [];
    const rewritten = value.map((item) => {
      const result = rewriteUnknownValue(item);
      occurrences.push(...result.occurrences);
      return result.value;
    });
    return { value: rewritten, occurrences };
  }
  if (value !== null && typeof value === "object") {
    const occurrences: Occurrence[] = [];
    const rewritten: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      const rewrittenKey = rewriteString(key);
      occurrences.push(...rewrittenKey.occurrences);
      const result = rewriteUnknownValue(item);
      occurrences.push(...result.occurrences);
      rewritten[rewrittenKey.value] = result.value;
    }
    return { value: rewritten, occurrences };
  }
  return { value, occurrences: [] };
}

function analyzeStringField(value: string | undefined): {
  value: string | undefined;
  occurrences: Occurrence[];
} {
  if (value === undefined) {
    return { value: undefined, occurrences: [] };
  }
  return rewriteString(value);
}

function analyzeProject(doc: Doc<"projects">): {
  patch: Partial<Doc<"projects">>;
  fields: FieldOccurrences[];
} {
  const patch: Partial<Doc<"projects">> = {};
  const fields: FieldOccurrences[] = [];

  const thumbnail = analyzeStringField(doc.thumbnailUrl);
  fields.push({ field: "thumbnailUrl", occurrences: thumbnail.occurrences });
  if (thumbnail.occurrences.length > 0) {
    patch.thumbnailUrl = thumbnail.value;
  }

  const imageOccurrences: Occurrence[] = [];
  const images = doc.images.map((image) => {
    const result = rewriteString(image);
    imageOccurrences.push(...result.occurrences);
    return result.value;
  });
  fields.push({ field: "images", occurrences: imageOccurrences });
  if (imageOccurrences.length > 0) {
    patch.images = images;
  }

  const liveDemo = analyzeStringField(doc.liveDemoUrl);
  fields.push({ field: "liveDemoUrl", occurrences: liveDemo.occurrences });
  if (liveDemo.occurrences.length > 0) {
    patch.liveDemoUrl = liveDemo.value;
  }

  return { patch, fields };
}

function analyzeBlogPost(doc: Doc<"blogPosts">): {
  patch: Partial<Doc<"blogPosts">>;
  fields: FieldOccurrences[];
} {
  const patch: Partial<Doc<"blogPosts">> = {};
  const fields: FieldOccurrences[] = [];

  const cover = analyzeStringField(doc.coverImageUrl);
  fields.push({ field: "coverImageUrl", occurrences: cover.occurrences });
  if (cover.occurrences.length > 0) {
    patch.coverImageUrl = cover.value;
  }

  const content = rewriteString(doc.content);
  fields.push({ field: "content", occurrences: content.occurrences });
  if (content.occurrences.length > 0) {
    patch.content = content.value;
  }

  const excerpt = analyzeStringField(doc.excerpt);
  fields.push({ field: "excerpt", occurrences: excerpt.occurrences });
  if (excerpt.occurrences.length > 0) {
    patch.excerpt = excerpt.value;
  }

  return { patch, fields };
}

function analyzeUsesItem(doc: Doc<"usesItems">): {
  patch: Partial<Doc<"usesItems">>;
  fields: FieldOccurrences[];
} {
  const patch: Partial<Doc<"usesItems">> = {};
  const fields: FieldOccurrences[] = [];

  const url = analyzeStringField(doc.url);
  fields.push({ field: "url", occurrences: url.occurrences });
  if (url.occurrences.length > 0) {
    patch.url = url.value;
  }

  const image = analyzeStringField(doc.imageUrl);
  fields.push({ field: "imageUrl", occurrences: image.occurrences });
  if (image.occurrences.length > 0) {
    patch.imageUrl = image.value;
  }

  return { patch, fields };
}

function analyzeResumeProfile(doc: Doc<"resumeProfile">): {
  patch: Partial<Doc<"resumeProfile">>;
  fields: FieldOccurrences[];
} {
  const patch: Partial<Doc<"resumeProfile">> = {};

  const website = analyzeStringField(doc.websiteUrl);
  if (website.occurrences.length > 0) {
    patch.websiteUrl = website.value;
  }

  return {
    patch,
    fields: [{ field: "websiteUrl", occurrences: website.occurrences }],
  };
}

function analyzeSiteSetting(doc: Doc<"siteSettings">): {
  patch: Partial<Doc<"siteSettings">>;
  fields: FieldOccurrences[];
} {
  const patch: Partial<Doc<"siteSettings">> = {};

  const key = rewriteString(doc.key);
  if (key.occurrences.length > 0) {
    patch.key = key.value;
  }

  const value = rewriteUnknownValue(doc.value);
  if (value.occurrences.length > 0) {
    patch.value = value.value;
  }

  return {
    patch,
    fields: [
      { field: "key", occurrences: key.occurrences },
      { field: "value", occurrences: value.occurrences },
    ],
  };
}

interface FieldStats {
  field: string;
  occurrences: number;
  docsChanged: number;
  byRule: RuleCounts;
  byKind: KindCounts;
  docs: DocRef[];
  samplesByRule: Record<RuleId, string[]>;
}

interface ScanStats {
  fieldsByTable: Map<TableName, Map<string, FieldStats>>;
  docsExaminedByTable: Map<TableName, number>;
}

function createScanStats(): ScanStats {
  const fieldsByTable = new Map<TableName, Map<string, FieldStats>>();
  const docsExaminedByTable = new Map<TableName, number>();

  for (const table of TABLE_NAMES) {
    const fields = new Map<string, FieldStats>();
    for (const field of FIELDS_BY_TABLE[table]) {
      fields.set(field, {
        field,
        occurrences: 0,
        docsChanged: 0,
        byRule: emptyRuleCounts(),
        byKind: emptyKindCounts(),
        docs: [],
        samplesByRule: emptySamplesByRule(),
      });
    }
    fieldsByTable.set(table, fields);
    docsExaminedByTable.set(table, 0);
  }

  return { fieldsByTable, docsExaminedByTable };
}

function recordDoc(
  stats: ScanStats,
  table: TableName,
  docRef: DocRef,
  fields: FieldOccurrences[]
): void {
  stats.docsExaminedByTable.set(table, (stats.docsExaminedByTable.get(table) ?? 0) + 1);

  const tableFields = stats.fieldsByTable.get(table);
  if (tableFields === undefined) {
    return;
  }

  for (const { field, occurrences } of fields) {
    if (occurrences.length === 0) {
      continue;
    }
    const fieldStats = tableFields.get(field);
    if (fieldStats === undefined) {
      continue;
    }

    fieldStats.occurrences += occurrences.length;
    fieldStats.docsChanged += 1;
    if (!fieldStats.docs.some((doc) => doc.id === docRef.id)) {
      fieldStats.docs.push(docRef);
    }

    for (const occurrence of occurrences) {
      fieldStats.byRule[occurrence.rule] += 1;
      fieldStats.byKind[occurrence.kind] += 1;
      const samples = fieldStats.samplesByRule[occurrence.rule];
      if (samples.length < MAX_SAMPLES_PER_RULE && !samples.includes(occurrence.sample)) {
        samples.push(occurrence.sample);
      }
    }
  }
}

function slugDocRef(id: string, slug: string): DocRef {
  return { id, slug };
}

function finalizeTables(stats: ScanStats) {
  return TABLE_NAMES.map((table) => {
    const tableFields = stats.fieldsByTable.get(table);
    const fields = [...(tableFields?.values() ?? [])].map((fieldStats) => ({
      field: fieldStats.field,
      occurrences: fieldStats.occurrences,
      occurrencesChanged: fieldStats.occurrences,
      docsChanged: fieldStats.docsChanged,
      byRule: fieldStats.byRule,
      byKind: fieldStats.byKind,
      docs: fieldStats.docs,
      samplesByRule: fieldStats.samplesByRule,
    }));

    let docsChanged = 0;
    const docsChangedIds = new Set<string>();
    for (const fieldStats of tableFields?.values() ?? []) {
      for (const doc of fieldStats.docs) {
        docsChangedIds.add(doc.id);
      }
    }
    docsChanged = docsChangedIds.size;

    return {
      table,
      docsExamined: stats.docsExaminedByTable.get(table) ?? 0,
      docsWithOccurrences: docsChanged,
      docsChanged,
      occurrences: fields.reduce((sum, field) => sum + field.occurrences, 0),
      fieldOccurrencesChanged: fields.reduce((sum, field) => sum + field.occurrencesChanged, 0),
      byRule: fields.reduce(
        (counts, field) => ({
          R1: counts.R1 + field.byRule.R1,
          R2: counts.R2 + field.byRule.R2,
          R3: counts.R3 + field.byRule.R3,
          R4: counts.R4 + field.byRule.R4,
        }),
        emptyRuleCounts()
      ),
      byKind: fields.reduce(
        (counts, field) => ({
          "url-scheme": counts["url-scheme"] + field.byKind["url-scheme"],
          "bare-host": counts["bare-host"] + field.byKind["bare-host"],
        }),
        emptyKindCounts()
      ),
      fields,
    };
  });
}

function totals(tables: ReturnType<typeof finalizeTables>) {
  return {
    byRule: tables.reduce(
      (counts, table) => ({
        R1: counts.R1 + table.byRule.R1,
        R2: counts.R2 + table.byRule.R2,
        R3: counts.R3 + table.byRule.R3,
        R4: counts.R4 + table.byRule.R4,
      }),
      emptyRuleCounts()
    ),
    byKind: tables.reduce(
      (counts, table) => ({
        "url-scheme": counts["url-scheme"] + table.byKind["url-scheme"],
        "bare-host": counts["bare-host"] + table.byKind["bare-host"],
      }),
      emptyKindCounts()
    ),
    docsExamined: tables.reduce((sum, table) => sum + table.docsExamined, 0),
    docsChanged: tables.reduce((sum, table) => sum + table.docsChanged, 0),
    occurrences: tables.reduce((sum, table) => sum + table.occurrences, 0),
  };
}

/**
 * Read-only count of every stored old-domain occurrence, per table and
 * per field, split by rule (R1-R4) and kind (`url-scheme` / `bare-host`),
 * with the matching doc ids (plus slugs for projects/blog posts) and up
 * to 3 sample URLs per field and rule. Writes nothing.
 */
export const scanStoredDomainUrls = internalQuery({
  args: {},
  handler: async (ctx) => {
    const stats = createScanStats();

    for (const doc of await ctx.db.query("projects").collect()) {
      const { fields } = analyzeProject(doc);
      recordDoc(stats, "projects", slugDocRef(doc._id, doc.slug), fields);
    }

    for (const doc of await ctx.db.query("blogPosts").collect()) {
      const { fields } = analyzeBlogPost(doc);
      recordDoc(stats, "blogPosts", slugDocRef(doc._id, doc.slug), fields);
    }

    for (const doc of await ctx.db.query("usesItems").collect()) {
      const { fields } = analyzeUsesItem(doc);
      recordDoc(stats, "usesItems", { id: doc._id }, fields);
    }

    for (const doc of await ctx.db.query("resumeProfile").collect()) {
      const { fields } = analyzeResumeProfile(doc);
      recordDoc(stats, "resumeProfile", { id: doc._id }, fields);
    }

    for (const doc of await ctx.db.query("siteSettings").collect()) {
      const { fields } = analyzeSiteSetting(doc);
      recordDoc(stats, "siteSettings", { id: doc._id, key: doc.key }, fields);
    }

    const tables = finalizeTables(stats);
    const tableTotals = totals(tables);

    return {
      totalOccurrences: tableTotals.occurrences,
      totalDocsExamined: tableTotals.docsExamined,
      byRule: tableTotals.byRule,
      byKind: tableTotals.byKind,
      tables,
    };
  },
});

/**
 * Rewrite stored old-domain URLs to `ansyar.dev`, patching only the
 * fields that changed. Pass `dryRun: true` to preview the exact counts
 * an apply would produce without writing. An apply
 * (`dryRun: false`) requires `confirm: "rewrite"` exactly; anything else
 * returns `{ applied: false, reason: "confirmation_required" }` and
 * writes nothing. Internal-only by design (dashboard-invoked, like the
 * seed helper), so there is no `requireAdmin` gate; the exact-confirm
 * check above is the write protection.
 */
export const rewriteStoredDomainUrls = internalMutation({
  args: {
    dryRun: v.boolean(),
    confirm: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.dryRun && args.confirm !== "rewrite") {
      return { applied: false, reason: "confirmation_required" };
    }

    const stats = createScanStats();
    const shouldApply = !args.dryRun;

    for (const doc of await ctx.db.query("projects").collect()) {
      const { patch, fields } = analyzeProject(doc);
      recordDoc(stats, "projects", slugDocRef(doc._id, doc.slug), fields);
      if (shouldApply && Object.keys(patch).length > 0) {
        await ctx.db.patch(doc._id, patch);
      }
    }

    for (const doc of await ctx.db.query("blogPosts").collect()) {
      const { patch, fields } = analyzeBlogPost(doc);
      recordDoc(stats, "blogPosts", slugDocRef(doc._id, doc.slug), fields);
      if (shouldApply && Object.keys(patch).length > 0) {
        await ctx.db.patch(doc._id, patch);
      }
    }

    for (const doc of await ctx.db.query("usesItems").collect()) {
      const { patch, fields } = analyzeUsesItem(doc);
      recordDoc(stats, "usesItems", { id: doc._id }, fields);
      if (shouldApply && Object.keys(patch).length > 0) {
        await ctx.db.patch(doc._id, patch);
      }
    }

    for (const doc of await ctx.db.query("resumeProfile").collect()) {
      const { patch, fields } = analyzeResumeProfile(doc);
      recordDoc(stats, "resumeProfile", { id: doc._id }, fields);
      if (shouldApply && Object.keys(patch).length > 0) {
        await ctx.db.patch(doc._id, patch);
      }
    }

    for (const doc of await ctx.db.query("siteSettings").collect()) {
      const { patch, fields } = analyzeSiteSetting(doc);
      recordDoc(stats, "siteSettings", { id: doc._id, key: doc.key }, fields);
      if (shouldApply && Object.keys(patch).length > 0) {
        await ctx.db.patch(doc._id, patch);
      }
    }

    const tables = finalizeTables(stats);
    const tableTotals = totals(tables);

    return {
      applied: shouldApply,
      dryRun: args.dryRun,
      totalDocsExamined: tableTotals.docsExamined,
      totalDocsChanged: tableTotals.docsChanged,
      totalFieldOccurrencesChanged: tableTotals.occurrences,
      byRule: tableTotals.byRule,
      byKind: tableTotals.byKind,
      tables,
    };
  },
});
