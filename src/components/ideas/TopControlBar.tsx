"use client";

import Image from "next/image";
import { Menu, Plus, Search, X } from "lucide-react";
import { IDEA_CATEGORIES, IDEA_STATUSES } from "@/lib/constants";
import type { IdeaCategory, IdeaStatus } from "@/lib/types";

interface TopControlBarProps {
  viewMode: "canvas" | "list";
  search: string;
  onSearchChange: (value: string) => void;
  selectedCategory: IdeaCategory | "all";
  selectedStatus: IdeaStatus | "all";
  onResetFilters: () => void;
  totalCount: number;
  matchedCount: number;
  onOpenMobileSidebar: () => void;
  onOpenSubmitModal: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function TopControlBar({
  viewMode,
  search,
  onSearchChange,
  selectedCategory,
  selectedStatus,
  onResetFilters,
  totalCount,
  matchedCount,
  onOpenMobileSidebar,
  onOpenSubmitModal,
  searchInputRef,
}: TopControlBarProps) {
  const hasFilter =
    selectedCategory !== "all" ||
    selectedStatus !== "all" ||
    search.trim().length > 0;

  return (
    <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#8DB3E3]/30 bg-white/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile menu + Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Buka menu navigasi"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#8DB3E3]/40 bg-[#F4F8FE] text-[#214880] hover:bg-[#EAF3FD] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <Image
          src="/images/bdca-logo-icon.jpg"
          alt="Logo BDCA"
          width={32}
          height={32}
          priority
          className="h-8 w-8 shrink-0 rounded-lg object-contain mix-blend-multiply lg:hidden"
        />

        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="font-display truncate text-base font-semibold tracking-tight text-[#0E2957]">
            {viewMode === "canvas" ? "Kanvas Ide" : "Daftar Ide"}
          </h1>

          {hasFilter ? (
            <div className="hidden items-center gap-2 md:flex">
              <span className="rounded-full bg-[#E8F3FE] px-2.5 py-0.5 text-xs font-medium text-[#104CB5]">
                {matchedCount} dari {totalCount}
                {selectedCategory !== "all"
                  ? ` · ${IDEA_CATEGORIES[selectedCategory].shortLabel}`
                  : ""}
                {selectedStatus !== "all"
                  ? ` · ${IDEA_STATUSES[selectedStatus].label}`
                  : ""}
              </span>
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-medium text-[#4671AA] hover:text-[#0E2957]"
              >
                Reset
              </button>
            </div>
          ) : (
            <span className="hidden rounded-full bg-[#F2F6FD] px-2.5 py-0.5 text-xs font-medium text-[#4671AA] md:inline">
              {totalCount} ide
            </span>
          )}
        </div>
      </div>

      {/* Center: Spacious Search Bar */}
      <div className="relative flex-1 max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4B6487]"
          strokeWidth={2}
        />
        <input
          ref={searchInputRef}
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari ide, tag, atau pengirim…"
          aria-label="Cari ide"
          className="h-10 w-full rounded-xl border border-[#8DB3E3]/45 bg-[#F6F9FE] pr-9 pl-10 text-sm text-[#0E2957] placeholder:text-[#4B6487] transition-colors focus:border-[#1889F4] focus:bg-white focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Bersihkan pencarian"
            className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#4671AA] hover:bg-[#E2EDFC] hover:text-[#0E2957]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Right: Clean Primary CTA */}
      <button
        type="button"
        onClick={onOpenSubmitModal}
        className="bdca-primary-btn flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 active:scale-[0.98]"
      >
        <Plus className="h-4 w-4" strokeWidth={2.4} />
        <span>Kirim Ide</span>
      </button>
    </header>
  );
}
