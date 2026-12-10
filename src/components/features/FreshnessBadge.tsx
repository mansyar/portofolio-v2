import {
  ageDays,
  isStale,
  type FreshnessKind,
  type FreshnessTimestamps,
} from "../../../convex/lib/freshness";

interface FreshnessBadgeProps {
  /** Document timestamps from the admin list queries (full Convex docs fit). */
  item: FreshnessTimestamps;
  kind: FreshnessKind;
  /** Reference time; defaults to render time so tests can pin the age. */
  now?: number;
}

/**
 * Text-carried freshness badge: "Stale · 214d" or "Fresh · 12d".
 * State is in the text, not colour alone; colour only reinforces it.
 */
export function FreshnessBadge({ item, kind, now = Date.now() }: FreshnessBadgeProps) {
  const age = ageDays(item, kind, now);
  const stale = isStale(item, kind, now);

  return (
    <span className={`admin-badge ${stale ? "error" : "success"} text-[10px]`}>
      {stale ? `Stale · ${age}d` : `Fresh · ${age}d`}
    </span>
  );
}
