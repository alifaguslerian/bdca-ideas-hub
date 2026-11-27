"use client";

import { useEffect, useState } from "react";
import {
  ArrowUp,
  Loader2,
  MessageSquare,
  Pin,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { CategoryBadge, StatusBadge } from "@/components/ui/Badges";
import { IDEA_CATEGORIES, STATUS_LIST } from "@/lib/constants";
import type { IdeaComment, IdeaItem, IdeaStatus } from "@/lib/types";

export interface RelatedIdeaEntry {
  idea: IdeaItem;
  sharedTags: string[];
  sameCategory: boolean;
}

interface IdeaDetailDrawerProps {
  idea: IdeaItem | null;
  relatedIdeas: RelatedIdeaEntry[];
  isAdminMode: boolean;
  adminCode: string;
  onClose: () => void;
  onSelectIdea: (idea: IdeaItem) => void;
  onToggleVote: (ideaId: string) => Promise<void>;
  onSelectTag: (tag: string) => void;
  onCommentAdded: (ideaId: string) => void;
  onIdeaUpdated: (updated: IdeaItem) => void;
  onIdeaDeleted: (ideaId: string) => void;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function IdeaDetailDrawer({
  idea,
  relatedIdeas,
  isAdminMode,
  adminCode,
  onClose,
  onSelectIdea,
  onToggleVote,
  onSelectTag,
  onCommentAdded,
  onIdeaUpdated,
  onIdeaDeleted,
}: IdeaDetailDrawerProps) {
  const [comments, setComments] = useState<IdeaComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentAuthor, setCommentAuthor] = useState("");
  const [commentContent, setCommentContent] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [voting, setVoting] = useState(false);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const activeIdeaId = idea?.id ?? null;

  useEffect(() => {
    if (!activeIdeaId) return;
    setConfirmDelete(false);
    setAdminError(null);
    setCommentError(null);

    let cancelled = false;
    setLoadingComments(true);

    fetch(`/api/ideas/${activeIdeaId}/comments`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setComments(Array.isArray(data.comments) ? data.comments : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setComments([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingComments(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeIdeaId]);

  useEffect(() => {
    if (!idea) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [idea, onClose]);

  if (!idea) return null;

  const categoryMeta = IDEA_CATEGORIES[idea.category];

  const handleVoteClick = async () => {
    if (voting) return;
    setVoting(true);
    try {
      await onToggleVote(idea.id);
    } finally {
      setVoting(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError(null);
    setSubmittingComment(true);

    try {
      const response = await fetch(`/api/ideas/${idea.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: commentAuthor,
          content: commentContent,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        const firstErr = payload?.details
          ? Object.values(payload.details as Record<string, string[]>)
              .flat()
              .find(Boolean)
          : null;
        setCommentError(firstErr || payload?.error || "Gagal mengirim komentar.");
        return;
      }

      setComments((prev) => [...prev, payload.comment as IdeaComment]);
      setCommentContent("");
      onCommentAdded(idea.id);
    } catch {
      setCommentError("Gagal terhubung ke server.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleAdminPatch = async (patch: {
    status?: IdeaStatus;
    isPinned?: boolean;
  }) => {
    setAdminBusy(true);
    setAdminError(null);
    try {
      const response = await fetch(`/api/ideas/${idea.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-code": adminCode,
        },
        body: JSON.stringify(patch),
      });
      const payload = await response.json();
      if (!response.ok) {
        setAdminError(payload?.error || "Gagal memperbarui ide.");
        return;
      }
      onIdeaUpdated(payload.idea as IdeaItem);
    } catch {
      setAdminError("Gagal terhubung ke server.");
    } finally {
      setAdminBusy(false);
    }
  };

  const handleAdminDelete = async () => {
    setAdminBusy(true);
    setAdminError(null);
    try {
      const response = await fetch(`/api/ideas/${idea.id}`, {
        method: "DELETE",
        headers: { "x-admin-code": adminCode },
      });
      const payload = await response.json();
      if (!response.ok) {
        setAdminError(payload?.error || "Gagal menghapus ide.");
        return;
      }
      onIdeaDeleted(idea.id);
      onClose();
    } catch {
      setAdminError("Gagal terhubung ke server.");
    } finally {
      setAdminBusy(false);
    }
  };

  return (
    <aside
      aria-label="Detail Ide"
      className="animate-drawer-enter fixed inset-x-0 bottom-0 z-40 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl border-t border-[#8DB3E3]/40 bg-white/96 shadow-2xl backdrop-blur-md lg:absolute lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:z-30 lg:h-full lg:max-h-none lg:w-[440px] lg:rounded-none lg:border-t-0 lg:border-l lg:border-[#8DB3E3]/35 lg:shadow-[-12px_0_32px_rgba(14,41,87,0.08)]"
    >
      {/* Mobile grab handle */}
      <div className="flex justify-center pt-3 pb-1 lg:hidden">
        <div className="h-1 w-10 rounded-full bg-[#8DB3E3]/50" />
      </div>

      {/* Header */}
      <div
        key={`hdr-${idea.id}`}
        className="animate-idea-switch flex items-start justify-between gap-4 border-b border-[#8DB3E3]/25 px-6 pt-4 pb-5 lg:pt-5"
      >
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={idea.category} />
            <StatusBadge status={idea.status} />
            {idea.isPinned && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#1889F4]/30 bg-[#E8F3FE] px-2 py-0.5 text-[11px] font-semibold text-[#104CB5]">
                <Pin className="h-3 w-3" />
                Prioritas
              </span>
            )}
          </div>
          <h2 className="font-display text-xl font-semibold leading-snug tracking-tight text-[#0E2957]">
            {idea.title}
          </h2>
          <p className="text-xs text-[#4B6487]">
            <span className="font-semibold text-[#214880]">{idea.authorName}</span>
            {idea.authorDivision ? ` · ${idea.authorDivision}` : ""}
            {" · "}
            {formatRelativeTime(idea.createdAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel detail"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#4671AA] transition-colors hover:bg-[#E8F3FE] hover:text-[#0E2957]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div
        key={`body-${idea.id}`}
        className="animate-idea-switch flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 py-5"
      >
        {/* Description */}
        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#1B3661]">
          {idea.description}
        </p>

        {/* Tags */}
        {idea.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {idea.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className="rounded-lg border border-[#8DB3E3]/40 bg-[#F6F9FE] px-2.5 py-1 text-xs font-medium text-[#214880] transition-colors hover:border-[#1889F4] hover:bg-[#E8F3FE] hover:text-[#104CB5]"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Upvote CTA */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#8DB3E3]/30 bg-[#F6F9FE] p-4">
          <p className="text-xs leading-relaxed text-[#385886]">
            Suka dengan gagasan ini? Beri dukungan agar masuk prioritas.
          </p>
          <button
            type="button"
            disabled={voting}
            onClick={handleVoteClick}
            className="flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97]"
            style={
              idea.hasVoted
                ? {
                    background: "linear-gradient(95deg, #1151D8, #1889F4)",
                    borderColor: "#1151D8",
                    color: "#FFFFFF",
                  }
                : {
                    backgroundColor: "#FFFFFF",
                    borderColor: categoryMeta.badgeBorder,
                    color: "#0E2957",
                  }
            }
          >
            <ArrowUp
              className={`h-4 w-4 ${idea.hasVoted ? "stroke-[2.5]" : ""}`}
            />
            <span className="tabular-nums">{idea.upvotesCount}</span>
            <span>{idea.hasVoted ? "Didukung" : "Dukung"}</span>
          </button>
        </div>

        {/* Admin moderation controls */}
        {isAdminMode && (
          <div className="space-y-3 rounded-2xl border border-[#0D9488]/30 bg-[#E6F7F6]/65 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F6B64]">
                Moderasi Pengurus
              </span>
              {adminBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F6B64]" />}
            </div>

            {adminError && <p className="text-xs text-rose-600">{adminError}</p>}

            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_LIST.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={adminBusy || idea.status === st.id}
                  onClick={() => handleAdminPatch({ status: st.id })}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    idea.status === st.id
                      ? "border-[#1151D8] bg-[#1151D8] text-white"
                      : "border-[#8DB3E3]/45 bg-white text-[#214880] hover:bg-[#EAF3FD]"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={adminBusy}
                onClick={() => handleAdminPatch({ isPinned: !idea.isPinned })}
                className="flex items-center gap-1.5 rounded-lg border border-[#8DB3E3]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#0E2957] hover:bg-[#EAF3FD]"
              >
                <Pin className="h-3.5 w-3.5" />
                {idea.isPinned ? "Lepas Pin" : "Sematkan"}
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  disabled={adminBusy}
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={adminBusy}
                    onClick={handleAdminDelete}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Yakin Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-[#8DB3E3]/45 bg-white px-3 py-1.5 text-xs text-[#385886]"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Related Ideas */}
        {relatedIdeas.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#4B6487]">
              Ide Terkait ({relatedIdeas.length})
            </h3>
            <div className="space-y-2">
              {relatedIdeas.slice(0, 3).map(({ idea: rel, sharedTags }) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectIdea(rel)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#8DB3E3]/30 bg-[#F8FAFF] px-3.5 py-2.5 text-left transition-colors hover:border-[#1889F4]/50 hover:bg-[#EAF3FD]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#0E2957]">
                      {rel.title}
                    </p>
                    {sharedTags.length > 0 && (
                      <p className="mt-0.5 truncate text-[11px] text-[#4671AA]">
                        {sharedTags.map((t) => `#${t}`).join(" ")}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[#4671AA] tabular-nums">
                    ▲ {rel.upvotesCount}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Discussion / Comments */}
        <div className="space-y-3.5 border-t border-[#8DB3E3]/25 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0E2957]">
            <MessageSquare className="h-4 w-4 text-[#1889F4]" />
            Diskusi ({comments.length})
          </h3>

          {loadingComments ? (
            <div className="flex items-center gap-2 py-3 text-xs text-[#4671AA]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Memuat komentar…
            </div>
          ) : comments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#8DB3E3]/45 bg-[#F8FAFF] px-4 py-5 text-center text-xs text-[#4B6487]">
              Belum ada tanggapan. Jadilah yang pertama berdiskusi.
            </p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl border border-[#8DB3E3]/25 bg-[#F8FAFF] px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#0E2957]">
                      {c.authorName}
                    </span>
                    <span className="text-[11px] text-[#4B6487]">
                      {formatRelativeTime(c.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[#385886]">
                    {c.content}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {/* Add comment form */}
          <form onSubmit={handleSubmitComment} className="space-y-2.5 pt-1">
            {commentError && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {commentError}
              </p>
            )}
            <input
              type="text"
              required
              maxLength={100}
              value={commentAuthor}
              onChange={(e) => setCommentAuthor(e.target.value)}
              placeholder="Nama Anda"
              aria-label="Nama pengomentar"
              className="h-10 w-full rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#4B6487] focus:border-[#1889F4] focus:bg-white focus:outline-none"
            />
            <div className="flex items-end gap-2">
              <textarea
                required
                rows={2}
                maxLength={1000}
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder="Tulis tanggapan atau masukan…"
                aria-label="Isi komentar"
                className="flex-1 resize-none rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-[#0E2957] placeholder:text-[#4B6487] focus:border-[#1889F4] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingComment}
                aria-label="Kirim komentar"
                className="bdca-primary-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
              >
                {submittingComment ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}
