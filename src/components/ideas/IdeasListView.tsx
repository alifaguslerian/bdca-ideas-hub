"use client";

import { useMemo, useState } from "react";
import { ArrowUp, Layers, MessageSquare, Pin } from "lucide-react";
import { CategoryBadge, StatusBadge } from "@/components/ui/Badges";
import { IDEA_CATEGORIES, STATUS_LIST } from "@/lib/constants";
import type { IdeaItem } from "@/lib/types";

interface IdeasListViewProps {
  ideas: IdeaItem[];
  selectedIdeaId: string | null;
  hasActiveFilter: boolean;
  onSelectIdea: (idea: IdeaItem) => void;
  onToggleVote: (ideaId: string) => Promise<void>;
  onResetFilters: () => void;
}

type SortKey = "votes" | "newest" | "comments";

export function IdeasListView({
  ideas,
  selectedIdeaId,
  hasActiveFilter,
  onSelectIdea,
  onToggleVote,
  onResetFilters,
}: IdeasListViewProps) {
  const [sortBy, setSortBy] = useState<SortKey>("votes");
  const [groupByStatus, setGroupByStatus] = useState(false);

  const sortedIdeas = useMemo(() => {
    return [...ideas].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      if (sortBy === "votes") return b.upvotesCount - a.upvotesCount;
      if (sortBy === "comments") return b.commentsCount - a.commentsCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [ideas, sortBy]);

  const groupedSections = useMemo(() => {
    if (!groupByStatus) {
      return [
        {
          id: "all",
          label: null as string | null,
          dotColor: null as string | null,
          items: sortedIdeas,
        },
      ];
    }
    return STATUS_LIST.map((st) => ({
      id: st.id,
      label: st.label,
      dotColor: st.dotColor,
      items: sortedIdeas.filter((item) => item.status === st.id),
    })).filter((group) => group.items.length > 0);
  }, [groupByStatus, sortedIdeas]);

  return (
    <div className="bdca-atmosphere h-full w-full overflow-y-auto overscroll-contain px-5 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#385886]">
            Menampilkan{" "}
            <span className="font-semibold text-[#0E2957] tabular-nums">
              {sortedIdeas.length}
            </span>{" "}
            gagasan
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByStatus((prev) => !prev)}
              aria-pressed={groupByStatus}
              className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                groupByStatus
                  ? "border-[#1889F4]/45 bg-[#E8F3FE] text-[#104CB5]"
                  : "border-[#8DB3E3]/40 bg-white text-[#385886] hover:text-[#0E2957]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Kelompokkan Status
            </button>

            <div className="flex items-center gap-1 rounded-xl border border-[#8DB3E3]/40 bg-white p-1 text-xs">
              {(
                [
                  ["votes", "Populer"],
                  ["newest", "Terbaru"],
                  ["comments", "Diskusi"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSortBy(key)}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    sortBy === key
                      ? "bg-[#E8F3FE] text-[#104CB5]"
                      : "text-[#4671AA] hover:text-[#0E2957]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Empty state */}
        {sortedIdeas.length === 0 ? (
          <div className="surface-card rounded-2xl px-6 py-16 text-center">
            <p className="font-display text-base font-semibold text-[#0E2957]">
              {hasActiveFilter
                ? "Tidak ada ide yang cocok dengan filter saat ini."
                : "Belum ada ide yang dikirimkan."}
            </p>
            <p className="mt-1.5 text-sm text-[#4B6487]">
              {hasActiveFilter
                ? "Coba ubah kata kunci pencarian atau reset filter di sisi kiri."
                : "Klik tombol Kirim Ide di kanan atas untuk memulai."}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 rounded-xl border border-[#8DB3E3]/50 bg-white px-4 py-2 text-sm font-semibold text-[#0E2957] hover:bg-[#EAF3FD]"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {groupedSections.map((section) => (
              <div
                key={section.id}
                className="surface-card overflow-hidden rounded-2xl"
              >
                {section.label && (
                  <div className="flex items-center justify-between border-b border-[#8DB3E3]/25 bg-[#F6F9FE] px-5 py-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0E2957]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: section.dotColor ?? "#5690D4" }}
                      />
                      <span>{section.label}</span>
                    </div>
                    <span className="text-xs font-medium text-[#4B6487] tabular-nums">
                      {section.items.length}
                    </span>
                  </div>
                )}

                <ul className="divide-y divide-[#8DB3E3]/20">
                  {section.items.map((idea) => {
                    const selected = selectedIdeaId === idea.id;
                    const catMeta = IDEA_CATEGORIES[idea.category];

                    return (
                      <li
                        key={idea.id}
                        className={`flex flex-col gap-4 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                          selected ? "bg-[#E8F3FE]/60" : "hover:bg-[#F8FAFF]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectIdea(idea)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            {idea.isPinned && (
                              <Pin
                                className="h-3.5 w-3.5 shrink-0 text-[#1889F4]"
                                aria-label="Ide prioritas"
                              />
                            )}
                            <h3 className="font-display text-[15px] font-semibold text-[#0E2957]">
                              {idea.title}
                            </h3>
                          </div>

                          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#385886]">
                            {idea.description}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <CategoryBadge category={idea.category} compact />
                            {!groupByStatus && <StatusBadge status={idea.status} />}
                            <span className="text-xs text-[#4B6487]">
                              {idea.authorName}
                              {idea.authorDivision ? ` · ${idea.authorDivision}` : ""}
                            </span>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectIdea(idea)}
                            className="flex h-9 items-center gap-1.5 rounded-xl border border-[#8DB3E3]/40 bg-white px-3 text-xs font-medium text-[#385886] transition-colors hover:border-[#1889F4]/50 hover:text-[#0E2957]"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span className="tabular-nums">{idea.commentsCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleVote(idea.id)}
                            className="flex h-9 min-w-[76px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors"
                            style={
                              idea.hasVoted
                                ? {
                                    background: "linear-gradient(95deg, #1151D8, #1889F4)",
                                    borderColor: "#1151D8",
                                    color: "#FFFFFF",
                                  }
                                : {
                                    backgroundColor: "#FFFFFF",
                                    borderColor: catMeta.badgeBorder,
                                    color: "#0E2957",
                                  }
                            }
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                            <span className="tabular-nums">{idea.upvotesCount}</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
