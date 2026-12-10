/**
 * Pure freshness rules for content staleness signals.
 *
 * This module has no Convex (or any other) imports so the threshold and
 * fallback logic can be unit-tested without a database. Callers pass in
 * the relevant timestamps of a document plus an explicit `now`.
 */

export type FreshnessKind = "project" | "post" | "resume";

/** The timestamps freshness is computed from. Structural, so Convex `Doc`s fit. */
export interface FreshnessTimestamps {
  updatedAt?: number;
  publishedAt?: number;
  _creationTime: number;
}

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Days since the effective timestamp after which a project counts as stale. */
export const PROJECT_STALE_DAYS = 90;

/** Days since the effective timestamp after which the resume counts as stale. */
export const RESUME_STALE_DAYS = 90;

/** Days since the effective timestamp after which a post counts as stale. */
export const POST_STALE_DAYS = 180;

/** Staleness threshold (in days) per content kind. */
export const STALE_THRESHOLDS_DAYS: Record<FreshnessKind, number> = {
  project: PROJECT_STALE_DAYS,
  post: POST_STALE_DAYS,
  resume: RESUME_STALE_DAYS,
};

/** Returns the staleness threshold in days for a content kind. */
export function thresholdDaysFor(kind: FreshnessKind): number {
  return STALE_THRESHOLDS_DAYS[kind];
}

/**
 * The timestamp freshness is measured from.
 *
 * Posts fall back `updatedAt ?? publishedAt ?? _creationTime`; projects and
 * the resume fall back `updatedAt ?? _creationTime`. `??` (not `||`) is used
 * so a legitimate `0` timestamp is never skipped.
 */
export function effectiveTimestamp(item: FreshnessTimestamps, kind: FreshnessKind): number {
  if (item.updatedAt !== undefined) return item.updatedAt;
  if (kind === "post" && item.publishedAt !== undefined) {
    return item.publishedAt;
  }
  return item._creationTime;
}

/**
 * Whole days between the effective timestamp and `now`, clamped at >= 0 so
 * future timestamps (clock skew, scheduled content) never yield negative ages.
 */
export function ageDays(item: FreshnessTimestamps, kind: FreshnessKind, now: number): number {
  const ageMs = now - effectiveTimestamp(item, kind);
  return Math.max(0, Math.floor(ageMs / MS_PER_DAY));
}

/**
 * Whether the item is past its kind's threshold. An item exactly at the
 * threshold is still fresh; it becomes stale one day past it.
 */
export function isStale(item: FreshnessTimestamps, kind: FreshnessKind, now: number): boolean {
  return ageDays(item, kind, now) > thresholdDaysFor(kind);
}
