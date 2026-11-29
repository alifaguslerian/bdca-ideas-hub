"use client";

import { useMemo, useState } from "react";
import { ArrowUp, ChevronRight, Layers, MessageSquare, Pin } from "lucide-react";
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

function formatShortDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return "Baru saja";
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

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
    <div
      className={`bdca-atmosphere h-full w-full overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 ${
        selectedIdeaId ? "lg:pr-[464px] xl:pr-8" : ""
      }`}
    >
      <div
        className={`mx-auto max-w-3xl space-y-5 xl:max-w-[540px] min-[1340px]:max-w-[620px] 2xl:max-w-[760px] xl:transition-transform xl:duration-300 xl:ease-[cubic-bezier(0.32,0.72,0,1)] ${
          selectedIdeaId ? "xl:-translate-x-[220px]" : "xl:translate-x-0"
        }`}
      >
        {/* Clean Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#385886]">
              Menampilkan{" "}
              <span className="font-bold text-[#0E2957] tabular-nums">
                {sortedIdeas.length}
              </span>{" "}
              gagasan aktif
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByStatus((prev) => !prev)}
              aria-pressed={groupByStatus}
              className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                groupByStatus
                  ? "border-[#1889F4]/45 bg-[#E8F3FE] text-[#104CB5]"
                  : "border-[#8DB3E3]/40 bg-white text-[#385886] hover:border-[#8DB3E3]/70 hover:text-[#0E2957]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Grup Status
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
                      : "text-[#4B6487] hover:text-[#0E2957]"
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
          <div className="space-y-6">
            {groupedSections.map((section) => (
              <section key={section.id} className="space-y-3">
                {section.label && (
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-[#0E2957] uppercase">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: section.dotColor ?? "#5690D4" }}
                      />
                      <span>{section.label}</span>
                    </div>
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-[#4B6487] tabular-nums">
                      {section.items.length}
                    </span>
                  </div>
                )}

                <ul className="space-y-3">
                  {section.items.map((idea) => {
                    const selected = selectedIdeaId === idea.id;
                    const catMeta = IDEA_CATEGORIES[idea.category];

                    return (
                      <li
                        key={idea.id}
                        className={`group flex items-start gap-4 rounded-2xl border bg-white p-4 transition-all duration-200 sm:p-5 ${
                          selected
                            ? "border-[#1889F4] bg-[#F5FAFF] shadow-md shadow-[#1151D8]/8"
                            : "border-[#8DB3E3]/30 shadow-xs hover:border-[#5690D4]/55 hover:shadow-md hover:shadow-[#0E2957]/6"
                        }`}
                      >
                        {/* Left Upvote Pill — instant visual priority */}
                        <button
                          type="button"
                          onClick={() => onToggleVote(idea.id)}
                          aria-label={`Dukung ${idea.title}, saat ini ${idea.upvotesCount} dukungan`}
                          aria-pressed={idea.hasVoted}
                          className="flex w-[54px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border py-2.5 transition-all duration-200 active:scale-[0.96]"
                          style={
                            idea.hasVoted
                              ? {
                                  background:
                                    "linear-gradient(155deg, #1151D8, #1889F4)",
                                  borderColor: "#1151D8",
                                  color: "#FFFFFF",
                                }
                              : {
                                  backgroundColor: "#F6F9FE",
                                  borderColor: "rgba(141, 179, 227, 0.42)",
                                  color: "#0E2957",
                                }
                          }
                        >
                          <ArrowUp
                            className={`h-4 w-4 ${
                              idea.hasVoted ? "stroke-[2.5]" : "text-[#2F5588]"
                            }`}
                          />
                          <span className="text-sm font-bold tabular-nums">
                            {idea.upvotesCount}
                          </span>
                        </button>

                        {/* Main Clickable Content */}
                        <button
                          type="button"
                          onClick={() => onSelectIdea(idea)}
                          className="min-w-0 flex-1 text-left"
                        >
                          {/* Top Row: Title + Status */}
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              {idea.isPinned && (
                                <span
                                  title="Ide prioritas"
                                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#E8F3FE] text-[#1151D8]"
                                >
                                  <Pin className="h-3 w-3" />
                                </span>
                              )}
                              <h3 className="font-display truncate text-[16px] font-semibold tracking-tight text-[#0E2957] transition-colors group-hover:text-[#1151D8]">
                                {idea.title}
                              </h3>
                            </div>

                            {!groupByStatus && (
                              <div className="shrink-0">
                                <StatusBadge status={idea.status} />
                              </div>
                            )}
                          </div>

                          {/* Description */}
                          <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-[#385886]">
                            {idea.description}
                          </p>

                          {/* Footer Metadata Row */}
                          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <CategoryBadge category={idea.category} />

                              {idea.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md bg-[#F2F6FD] px-2 py-0.5 text-[11px] font-medium text-[#2F5588]"
                                >
                                  #{tag}
                                </span>
                              ))}

                              <span className="text-xs text-[#4B6487]">
                                · {idea.authorName}
                                {idea.authorDivision ? ` (${idea.authorDivision})` : ""}
                                {" · "}
                                {formatShortDate(idea.createdAt)}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs font-medium text-[#4B6487]">
                              <span className="inline-flex items-center gap-1.5">
                                <MessageSquare
                                  className="h-3.5 w-3.5"
                                  style={{ color: catMeta.accent }}
                                />
                                <span className="tabular-nums">
                                  {idea.commentsCount}
                                </span>
                              </span>
                              <span className="hidden items-center gap-0.5 text-[#1151D8] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-flex">
                                Detail
                                <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
