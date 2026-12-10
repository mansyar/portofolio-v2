import { v } from "convex/values";
import { query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/auth";
import { ageDays, effectiveTimestamp, isStale, type FreshnessKind } from "./lib/freshness";

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const projectsCount = await ctx.db
      .query("projects")
      .collect()
      .then((res) => res.length);
    const skillsCount = await ctx.db
      .query("skills")
      .collect()
      .then((res) => res.length);
    const blogPostsCount = await ctx.db
      .query("blogPosts")
      .collect()
      .then((res) => res.length);

    // Unread messages
    const unreadMessagesCount = await ctx.db
      .query("contactSubmissions")
      .withIndex("by_read", (q) => q.eq("isRead", false))
      .collect()
      .then((res) => res.length);

    return {
      projects: projectsCount,
      skills: skillsCount,
      blogPosts: blogPostsCount,
      unreadMessages: unreadMessagesCount,
    };
  },
});

interface StaleItem {
  type: FreshnessKind;
  id: Id<"projects"> | Id<"blogPosts"> | Id<"resumeProfile">;
  title: string;
  slug: string | null;
  effectiveTimestamp: number;
  ageDays: number;
}

/**
 * Freshness summary for the admin dashboard: per-type totals and stale
 * counts, plus a bounded queue of stale items ordered oldest effective
 * timestamp first. Only visible projects and published posts are counted;
 * an absent resume profile is reported as absent, never stale.
 */
export const getFreshnessSummary = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const now = Date.now();
    const requestedLimit = args.limit ?? 10;
    const limit = Math.min(50, Math.max(1, Math.floor(requestedLimit)));
    const staleItems: StaleItem[] = [];

    const visibleProjects = (await ctx.db.query("projects").collect()).filter(
      (project) => project.isVisible
    );
    let staleProjects = 0;
    for (const project of visibleProjects) {
      if (!isStale(project, "project", now)) continue;
      staleProjects += 1;
      staleItems.push({
        type: "project",
        id: project._id,
        title: project.title,
        slug: project.slug,
        effectiveTimestamp: effectiveTimestamp(project, "project"),
        ageDays: ageDays(project, "project", now),
      });
    }

    const publishedPosts = await ctx.db
      .query("blogPosts")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    let stalePosts = 0;
    for (const post of publishedPosts) {
      if (!isStale(post, "post", now)) continue;
      stalePosts += 1;
      staleItems.push({
        type: "post",
        id: post._id,
        title: post.title,
        slug: post.slug,
        effectiveTimestamp: effectiveTimestamp(post, "post"),
        ageDays: ageDays(post, "post", now),
      });
    }

    const resume = await ctx.db.query("resumeProfile").first();
    let staleResume = 0;
    if (resume && isStale(resume, "resume", now)) {
      staleResume = 1;
      staleItems.push({
        type: "resume",
        id: resume._id,
        title: resume.fullName,
        slug: null,
        effectiveTimestamp: effectiveTimestamp(resume, "resume"),
        ageDays: ageDays(resume, "resume", now),
      });
    }

    staleItems.sort((a, b) => a.effectiveTimestamp - b.effectiveTimestamp);

    return {
      projects: { total: visibleProjects.length, staleCount: staleProjects },
      posts: { total: publishedPosts.length, staleCount: stalePosts },
      resume: {
        total: resume ? 1 : 0,
        staleCount: staleResume,
        present: resume !== null,
      },
      staleItems: staleItems.slice(0, limit),
    };
  },
});

export const getRecentMessages = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const messages = await ctx.db
      .query("contactSubmissions")
      .order("desc") // default order by _creationTime
      .take(5);

    return messages;
  },
});
