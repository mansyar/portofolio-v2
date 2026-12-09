import { TrendingUp } from "lucide-react";
import { MarkdownContent } from "../ui/markdown-content";

interface ProjectCaseStudyMetaProps {
  role?: string;
  timeline?: string;
  metrics?: string;
}

export function ProjectCaseStudyMeta({ role, timeline, metrics }: ProjectCaseStudyMetaProps) {
  const displayRole = role?.trim() ? role.trim() : undefined;
  const displayTimeline = timeline?.trim() ? timeline.trim() : undefined;
  const displayMetrics = metrics?.trim() ? metrics.trim() : undefined;

  const hasMeta = Boolean(displayRole || displayTimeline);

  if (!hasMeta && !displayMetrics) return null;

  return (
    <div className="space-y-8">
      {hasMeta && (
        <div className="flex flex-wrap gap-x-10 gap-y-4">
          {displayRole && (
            <div>
              <span className="block font-mono text-xs text-(--color-text-secondary)">ROLE</span>
              <span className="text-(--color-text-secondary)">{displayRole}</span>
            </div>
          )}
          {displayTimeline && (
            <div>
              <span className="block font-mono text-xs text-(--color-text-secondary)">
                TIMELINE
              </span>
              <span className="text-(--color-text-secondary)">{displayTimeline}</span>
            </div>
          )}
        </div>
      )}

      {displayMetrics && (
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold font-mono text-(--color-terminal-green)">
            <TrendingUp size={20} />
            METRICS
          </h2>
          <MarkdownContent content={displayMetrics} className="text-(--color-text-secondary)" />
        </div>
      )}
    </div>
  );
}
