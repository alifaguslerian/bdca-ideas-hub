"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { CATEGORY_LIST } from "@/lib/constants";
import type { IdeaCategory, IdeaItem } from "@/lib/types";

interface SubmitIdeaModalProps {
  open: boolean;
  suggestedTags: string[];
  onClose: () => void;
  onCreated: (idea: IdeaItem) => void;
}

export function SubmitIdeaModal({
  open,
  suggestedTags,
  onClose,
  onCreated,
}: SubmitIdeaModalProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<IdeaCategory>("cyber");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [authorDivision, setAuthorDivision] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const addTag = (raw: string) => {
    const normalized = raw
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/[^a-z0-9-_ ]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 24);
    if (normalized.length < 2) return;
    if (tags.includes(normalized) || tags.length >= 3) return;
    setTags((prev) => [...prev, normalized]);
    setTagInput("");
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const pendingTags = [...tags];
    if (tagInput.trim().length >= 2 && pendingTags.length < 3) {
      const normalized = tagInput
        .trim()
        .toLowerCase()
        .replace(/^#+/, "")
        .replace(/[^a-z0-9-_ ]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 24);
      if (normalized.length >= 2 && !pendingTags.includes(normalized)) {
        pendingTags.push(normalized);
      }
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          tags: pendingTags,
          authorName,
          authorDivision: authorDivision.trim() || null,
          description,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        const firstFieldError = payload?.details
          ? Object.values(payload.details as Record<string, string[]>)
              .flat()
              .find(Boolean)
          : null;
        setErrorMessage(
          firstFieldError || payload?.error || "Gagal mengirim ide."
        );
        return;
      }

      setTitle("");
      setCategory("cyber");
      setTagInput("");
      setTags([]);
      setDescription("");
      onCreated(payload.idea as IdeaItem);
      onClose();
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const titleLength = title.trim().length;
  const quickTags = suggestedTags.filter((t) => !tags.includes(t)).slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E2957]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-idea-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border border-[#8DB3E3]/40 bg-white shadow-2xl"
      >
        {/* Clean Header */}
        <div className="flex items-center justify-between border-b border-[#8DB3E3]/25 px-6 py-4">
          <div>
            <h2
              id="submit-idea-title"
              className="font-display text-lg font-semibold tracking-tight text-[#0E2957]"
            >
              Kirim Ide Baru
            </h2>
            <p className="text-xs text-[#4B6487]">
              Ide kamu akan langsung muncul di kanvas BDCA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#4B6487] transition-colors hover:bg-[#EDF4FE] hover:text-[#0E2957]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body (fits without scrolling on standard desktop) */}
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          {/* 1. Judul */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="idea-title"
                className="text-[13px] font-semibold text-[#0E2957]"
              >
                Judul Ide <span className="text-[#1889F4]">*</span>
              </label>
              <span
                className={`text-xs tabular-nums ${
                  titleLength > 60 ? "font-semibold text-rose-600" : "text-[#4B6487]"
                }`}
              >
                {titleLength}/60
              </span>
            </div>
            <input
              id="idea-title"
              type="text"
              required
              autoFocus
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Mis. Klinik Code Review Mingguan BDCA"
              className="h-10 w-full rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#6C83A3] transition-colors focus:border-[#1889F4] focus:bg-white focus:outline-none"
            />
          </div>

          {/* 2. Deskripsi */}
          <div>
            <label
              htmlFor="idea-description"
              className="mb-1.5 block text-[13px] font-semibold text-[#0E2957]"
            >
              Deskripsi <span className="text-[#1889F4]">*</span>
            </label>
            <textarea
              id="idea-description"
              required
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan singkat masalah, konsep eksekusi, dan manfaatnya untuk anggota BDCA."
              className="w-full resize-none rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3.5 py-2.5 text-sm leading-relaxed text-[#0E2957] placeholder:text-[#6C83A3] transition-colors focus:border-[#1889F4] focus:bg-white focus:outline-none"
            />
          </div>

          {/* 3. Kategori (compact 4-col on sm+) */}
          <div>
            <span className="mb-1.5 block text-[13px] font-semibold text-[#0E2957]">
              Kategori <span className="text-[#1889F4]">*</span>
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CATEGORY_LIST.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors"
                    style={
                      selected
                        ? {
                            backgroundColor: cat.badgeBg,
                            borderColor: cat.strokeActive,
                            color: cat.badgeText,
                          }
                        : {
                            backgroundColor: "#F8FAFF",
                            borderColor: "rgba(141, 179, 227, 0.38)",
                            color: "#385886",
                          }
                    }
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.accent }}
                    />
                    <span className="truncate">{cat.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Identitas Pengirim */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="idea-author"
                className="mb-1.5 block text-[13px] font-semibold text-[#0E2957]"
              >
                Nama <span className="text-[#1889F4]">*</span>
              </label>
              <input
                id="idea-author"
                type="text"
                required
                maxLength={100}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Nama lengkap kamu"
                className="h-10 w-full rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#6C83A3] transition-colors focus:border-[#1889F4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="idea-division"
                className="mb-1.5 block text-[13px] font-semibold text-[#0E2957]"
              >
                Divisi / Angkatan
              </label>
              <input
                id="idea-division"
                type="text"
                maxLength={50}
                value={authorDivision}
                onChange={(e) => setAuthorDivision(e.target.value)}
                placeholder="Mis. Cyber · 2024"
                className="h-10 w-full rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#6C83A3] transition-colors focus:border-[#1889F4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* 5. Tag (Opsional) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="idea-tags"
                className="text-[13px] font-semibold text-[#0E2957]"
              >
                Tag{" "}
                <span className="font-normal text-[#4B6487]">
                  (opsional, maks. 3)
                </span>
              </label>
              <span className="text-xs text-[#4B6487] tabular-nums">
                {tags.length}/3
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#8DB3E3]/45 bg-[#F8FAFF] px-3 py-2 transition-colors focus-within:border-[#1889F4] focus-within:bg-white">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E8F3FE] px-2 py-0.5 text-xs font-medium text-[#104CB5]"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() =>
                      setTags((prev) => prev.filter((item) => item !== tag))
                    }
                    aria-label={`Hapus tag ${tag}`}
                    className="text-[#2F5588] hover:text-[#0E2957]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {tags.length < 3 && (
                <input
                  id="idea-tags"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder={
                    tags.length === 0
                      ? "Ketik tag lalu Enter (mis. ctf, workshop)"
                      : "Tambah tag…"
                  }
                  className="min-w-[140px] flex-1 bg-transparent text-sm text-[#0E2957] placeholder:text-[#6C83A3] focus:outline-none"
                />
              )}
            </div>

            {quickTags.length > 0 && tags.length < 3 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {quickTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => addTag(tag)}
                    className="rounded-lg border border-[#8DB3E3]/35 bg-[#F6F9FE] px-2.5 py-0.5 text-xs font-medium text-[#2F5588] transition-colors hover:border-[#1889F4]/50 hover:bg-[#E8F3FE] hover:text-[#104CB5]"
                  >
                    +{tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer — Submit button always visible */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#8DB3E3]/25 bg-[#F8FAFF] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-10 rounded-xl border border-[#8DB3E3]/45 bg-white px-4 text-sm font-medium text-[#2F5588] transition-colors hover:bg-[#EDF4FE]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="bdca-primary-btn flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Mengirim…" : "Kirim Ide"}
          </button>
        </div>
      </form>
    </div>
  );
}
