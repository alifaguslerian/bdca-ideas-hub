import { IDEA_CATEGORIES, IDEA_STATUSES } from "@/lib/constants";
import type { IdeaCategory, IdeaStatus } from "@/lib/types";

export function CategoryBadge({
  category,
  compact = false,
}: {
  category: IdeaCategory;
  compact?: boolean;
}) {
  const meta = IDEA_CATEGORIES[category];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight"
      style={{
        backgroundColor: meta.badgeBg,
        color: meta.badgeText,
        borderColor: meta.badgeBorder,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.accent }}
      />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: IdeaStatus }) {
  const meta = IDEA_STATUSES[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium"
      style={{
        backgroundColor: meta.bg,
        color: meta.text,
        borderColor: meta.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.dotColor }}
      />
      {meta.label}
    </span>
  );
}
