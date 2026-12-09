"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IdeasCanvas } from "@/components/canvas/IdeasCanvas";
import type {
  IdeaCategory,
  IdeaItem,
  IdeaStatus,
  StorageMode,
} from "@/lib/types";
import type { RelatedIdeaEntry } from "./IdeaDetailDrawer";
import { TopControlBar } from "./TopControlBar";
import { WorkspaceSidebar } from "./WorkspaceSidebar";

const IdeaDetailDrawer = dynamic(
  () => import("./IdeaDetailDrawer").then((m) => m.IdeaDetailDrawer),
  { ssr: false }
);

const IdeasListView = dynamic(
  () => import("./IdeasListView").then((m) => m.IdeasListView),
  { ssr: false }
);

const SubmitIdeaModal = dynamic(
  () => import("./SubmitIdeaModal").then((m) => m.SubmitIdeaModal),
  { ssr: false }
);

const AdminCodeModal = dynamic(
  () => import("./AdminCodeModal").then((m) => m.AdminCodeModal),
  { ssr: false }
);

interface IdeasHubShellProps {
  initialIdeas: IdeaItem[];
  storageMode: StorageMode;
}

export function IdeasHubShell({ initialIdeas }: IdeasHubShellProps) {
  const [ideas, setIdeas] = useState<IdeaItem[]>(initialIdeas);
  const [viewMode, setViewMode] = useState<"canvas" | "list">("canvas");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<IdeaCategory | "all">(
    "all"
  );
  const [selectedStatus, setSelectedStatus] = useState<IdeaStatus | "all">("all");
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [spawnIdeaId, setSpawnIdeaId] = useState<string | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [adminCode, setAdminCode] = useState<string>("");
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Silent power-user keyboard shortcuts ("/" search, "c" new idea, "1" canvas, "2" list)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTyping || submitOpen || adminModalOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        setSubmitOpen(true);
      } else if (e.key === "1") {
        setViewMode("canvas");
      } else if (e.key === "2") {
        setViewMode("list");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitOpen, adminModalOpen]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const hasActiveFilter =
    selectedCategory !== "all" ||
    selectedStatus !== "all" ||
    search.trim().length > 0;

  const filteredIdeas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (selectedCategory !== "all" && idea.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "all" && idea.status !== selectedStatus) {
        return false;
      }
      if (q) {
        const matchesTitle = idea.title.toLowerCase().includes(q);
        const matchesDesc = idea.description.toLowerCase().includes(q);
        const matchesAuthor = idea.authorName.toLowerCase().includes(q);
        const matchesTags = idea.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesDesc && !matchesAuthor && !matchesTags) {
          return false;
        }
      }
      return true;
    });
  }, [ideas, selectedCategory, selectedStatus, search]);

  const matchedIds = useMemo(
    () => new Set(filteredIdeas.map((i) => i.id)),
    [filteredIdeas]
  );

  const selectedIdea = useMemo(
    () => ideas.find((i) => i.id === selectedIdeaId) ?? null,
    [ideas, selectedIdeaId]
  );

  const relatedIdeas = useMemo<RelatedIdeaEntry[]>(() => {
    if (!selectedIdea) return [];
    const activeTags = new Set(selectedIdea.tags);
    return ideas
      .filter((other) => other.id !== selectedIdea.id)
      .map((other) => {
        const sharedTags = other.tags.filter((t) => activeTags.has(t));
        const sameCategory = other.category === selectedIdea.category;
        return {
          idea: other,
          sharedTags,
          sameCategory,
          score: sharedTags.length * 3 + (sameCategory ? 1 : 0),
        };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ idea, sharedTags, sameCategory }) => ({
        idea,
        sharedTags,
        sameCategory,
      }));
  }, [ideas, selectedIdea]);

  const suggestedTags = useMemo(() => {
    const freq = new Map<string, number>();
    for (const idea of ideas) {
      for (const tag of idea.tags) {
        freq.set(tag, (freq.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }, [ideas]);

  const handleResetFilters = useCallback(() => {
    setSelectedCategory("all");
    setSelectedStatus("all");
    setSearch("");
  }, []);

  const handleToggleVote = useCallback(
    async (ideaId: string) => {
      setIdeas((prev) =>
        prev.map((item) => {
          if (item.id !== ideaId) return item;
          const nextVoted = !item.hasVoted;
          return {
            ...item,
            hasVoted: nextVoted,
            upvotesCount: Math.max(0, item.upvotesCount + (nextVoted ? 1 : -1)),
          };
        })
      );

      try {
        const response = await fetch(`/api/ideas/${ideaId}/vote`, {
          method: "POST",
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error || "Gagal memproses vote.");
        }

        setIdeas((prev) =>
          prev.map((item) =>
            item.id === ideaId
              ? {
                  ...item,
                  upvotesCount: payload.upvotesCount,
                  hasVoted: payload.hasVoted,
                }
              : item
          )
        );
      } catch (err) {
        const res = await fetch("/api/ideas");
        if (res.ok) {
          const data = await res.json();
          if (data?.ideas) setIdeas(data.ideas as IdeaItem[]);
        }
        showToast(
          err instanceof Error ? err.message : "Gagal memperbarui dukungan."
        );
      }
    },
    [showToast]
  );

  const handleIdeaCreated = useCallback(
    (created: IdeaItem) => {
      setIdeas((prev) => [created, ...prev]);
      setSelectedCategory("all");
      setSelectedStatus("all");
      setSearch("");
      setSpawnIdeaId(created.id);
      setSelectedIdeaId(created.id);
      showToast("Ide baru berhasil dipublikasikan.");
    },
    [showToast]
  );

  const handleCommentAdded = useCallback((ideaId: string) => {
    setIdeas((prev) =>
      prev.map((item) =>
        item.id === ideaId
          ? { ...item, commentsCount: item.commentsCount + 1 }
          : item
      )
    );
  }, []);

  const handleIdeaUpdated = useCallback(
    (updated: IdeaItem) => {
      setIdeas((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      showToast("Perubahan ide tersimpan.");
    },
    [showToast]
  );

  const handleIdeaDeleted = useCallback(
    (ideaId: string) => {
      setIdeas((prev) => prev.filter((item) => item.id !== ideaId));
      setSelectedIdeaId((curr) => (curr === ideaId ? null : curr));
      showToast("Ide telah dihapus.");
    },
    [showToast]
  );

  const handleToggleAdminPrompt = () => {
    if (adminCode) {
      setAdminCode("");
      showToast("Mode Pengurus dinonaktifkan.");
    } else {
      setAdminModalOpen(true);
    }
  };

  return (
    <div className="bdca-atmosphere flex h-[100dvh] w-full overflow-hidden">
      <WorkspaceSidebar
        openMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        ideas={ideas}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        isAdminMode={Boolean(adminCode)}
        onToggleAdminPrompt={handleToggleAdminPrompt}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopControlBar
          viewMode={viewMode}
          search={search}
          onSearchChange={setSearch}
          selectedCategory={selectedCategory}
          selectedStatus={selectedStatus}
          onResetFilters={handleResetFilters}
          totalCount={ideas.length}
          matchedCount={filteredIdeas.length}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenSubmitModal={() => setSubmitOpen(true)}
          searchInputRef={searchInputRef}
        />

        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          <div className="relative min-w-0 flex-1 overflow-hidden">
            {viewMode === "canvas" ? (
              <IdeasCanvas
                ideas={ideas}
                matchedIds={matchedIds}
                hasActiveFilter={hasActiveFilter}
                selectedIdeaId={selectedIdeaId}
                spawnIdeaId={spawnIdeaId}
                onSelectIdea={(idea) => setSelectedIdeaId(idea.id)}
                onClearSelection={() => setSelectedIdeaId(null)}
                onOpenSubmitModal={() => setSubmitOpen(true)}
              />
            ) : (
              <IdeasListView
                ideas={filteredIdeas}
                selectedIdeaId={selectedIdeaId}
                hasActiveFilter={hasActiveFilter}
                onSelectIdea={(idea) => setSelectedIdeaId(idea.id)}
                onToggleVote={handleToggleVote}
                onResetFilters={handleResetFilters}
              />
            )}
          </div>

          {selectedIdea && (
            <IdeaDetailDrawer
              idea={selectedIdea}
              relatedIdeas={relatedIdeas}
              isAdminMode={Boolean(adminCode)}
              adminCode={adminCode}
              onClose={() => setSelectedIdeaId(null)}
              onSelectIdea={(idea) => setSelectedIdeaId(idea.id)}
              onToggleVote={handleToggleVote}
              onSelectTag={(tag) => setSearch(tag)}
              onCommentAdded={handleCommentAdded}
              onIdeaUpdated={handleIdeaUpdated}
              onIdeaDeleted={handleIdeaDeleted}
            />
          )}
        </main>
      </div>

      {submitOpen && (
        <SubmitIdeaModal
          open={submitOpen}
          suggestedTags={suggestedTags}
          onClose={() => setSubmitOpen(false)}
          onCreated={handleIdeaCreated}
        />
      )}

      {adminModalOpen && (
        <AdminCodeModal
          open={adminModalOpen}
          onClose={() => setAdminModalOpen(false)}
          onConfirm={(code) => {
            setAdminCode(code);
            showToast("Mode Pengurus aktif.");
          }}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="surface-dock fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-sm font-medium text-[#0E2957]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
