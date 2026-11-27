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
  const [category, setCategory] = useState<IdeaCategory>("dev");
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
      setCategory("dev");
      setTagInput("");
      setTags([]);
      setDescription("");
      onCreated(payload.idea as IdeaItem);
      onClose();
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setSubmitting(false);
    }
  };

  const titleLength = title.trim().length;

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
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#8DB3E3]/45 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#8DB3E3]/30 bg-[#F8FAFF] px-5 py-4">
          <div>
            <h2
              id="submit-idea-title"
              className="text-base font-bold tracking-tight text-[#0E2957]"
            >
              Kirim Ide Baru
            </h2>
            <p className="mt-0.5 text-xs text-[#4671AA]">
              Bubble baru akan langsung muncul dan terhubung di peta gagasan BDCA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4671AA] transition-colors hover:bg-[#E8F3FE] hover:text-[#0E2957]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[78dvh] space-y-4 overflow-y-auto px-5 py-4"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          {/* Judul Ide */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="idea-title"
                className="text-xs font-semibold text-[#0E2957]"
              >
                Judul Ide <span className="text-[#1889F4]">*</span>
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  titleLength > 60 ? "text-rose-600" : "text-[#647C9E]"
                }`}
              >
                {titleLength}/60
              </span>
            </div>
            <input
              id="idea-title"
              type="text"
              required
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Klinik Code Review Mingguan BDCA"
              className="h-10 w-full rounded-xl border border-[#8DB3E3]/50 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#647C9E] focus:border-[#1889F4] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Kategori */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#0E2957]">
              Kategori Divisi <span className="text-[#1889F4]">*</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_LIST.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className="flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors duration-200"
                    style={
                      selected
                        ? {
                            backgroundColor: cat.badgeBg,
                            borderColor: cat.strokeActive,
                            color: cat.badgeText,
                          }
                        : {
                            backgroundColor: "#F8FAFF",
                            borderColor: "rgba(141, 179, 227, 0.4)",
                            color: "#335585",
                          }
                    }
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.accent }}
                    />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="idea-tags"
                className="text-xs font-semibold text-[#0E2957]"
              >
                Tags Koneksi{" "}
                <span className="font-normal text-[#647C9E]">
                  (opsional, maks. 3)
                </span>
              </label>
              <span className="font-mono text-[11px] text-[#647C9E]">
                {tags.length}/3
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#8DB3E3]/50 bg-[#F8FAFF] px-2.5 py-2 focus-within:border-[#1889F4] focus-within:bg-white">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-md border border-[#1889F4]/30 bg-[#E8F3FE] px-2 py-0.5 font-mono text-[11px] font-medium text-[#104CB5]"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() =>
                      setTags((prev) => prev.filter((item) => item !== tag))
                    }
                    aria-label={`Hapus tag ${tag}`}
                    className="text-[#4671AA] hover:text-[#0E2957]"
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
                      ? "Ketik tag lalu tekan Enter (mis. ctf, workshop)"
                      : "Tambah tag…"
                  }
                  className="min-w-[140px] flex-1 bg-transparent px-1 text-xs text-[#0E2957] placeholder:text-[#647C9E] focus:outline-none"
                />
              )}
            </div>

            {suggestedTags.length > 0 && tags.length < 3 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#647C9E]">Tag aktif:</span>
                {suggestedTags
                  .filter((t) => !tags.includes(t))
                  .slice(0, 6)
                  .map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => addTag(tag)}
                      className="rounded-md border border-[#8DB3E3]/35 bg-[#F4F8FE] px-2 py-0.5 font-mono text-[10px] font-medium text-[#335585] transition-colors hover:border-[#1889F4]/50 hover:text-[#104CB5]"
                    >
                      +{tag}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Identitas Pengirim */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="idea-author"
                className="mb-1.5 block text-xs font-semibold text-[#0E2957]"
              >
                Nama Pengirim <span className="text-[#1889F4]">*</span>
              </label>
              <input
                id="idea-author"
                type="text"
                required
                maxLength={100}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="h-10 w-full rounded-xl border border-[#8DB3E3]/50 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#647C9E] focus:border-[#1889F4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="idea-division"
                className="mb-1.5 block text-xs font-semibold text-[#0E2957]"
              >
                Divisi / Angkatan
              </label>
              <input
                id="idea-division"
                type="text"
                maxLength={50}
                value={authorDivision}
                onChange={(e) => setAuthorDivision(e.target.value)}
                placeholder="Mis. Software Dev · 2024"
                className="h-10 w-full rounded-xl border border-[#8DB3E3]/50 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#647C9E] focus:border-[#1889F4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Deskripsi */}
          <div>
            <label
              htmlFor="idea-description"
              className="mb-1.5 block text-xs font-semibold text-[#0E2957]"
            >
              Deskripsi & Konsep Eksekusi <span className="text-[#1889F4]">*</span>
            </label>
            <textarea
              id="idea-description"
              required
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan masalah yang ingin diselesaikan, konsep singkat, dan manfaatnya untuk anggota BDCA."
              className="w-full resize-none rounded-xl border border-[#8DB3E3]/50 bg-[#F8FAFF] px-3.5 py-2.5 text-sm leading-relaxed text-[#0E2957] placeholder:text-[#647C9E] focus:border-[#1889F4] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-2 border-t border-[#8DB3E3]/30 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-9 rounded-xl border border-[#8DB3E3]/45 bg-white px-4 text-xs font-semibold text-[#335585] transition-colors hover:bg-[#F4F8FE]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bdca-primary-btn flex h-9 items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? "Mengirim…" : "Publikasikan Ide"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
