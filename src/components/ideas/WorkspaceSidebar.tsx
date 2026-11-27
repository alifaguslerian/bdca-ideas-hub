"use client";

import Image from "next/image";
import { LayoutList, Network, ShieldCheck, X } from "lucide-react";
import { CATEGORY_LIST, STATUS_LIST } from "@/lib/constants";
import type { IdeaCategory, IdeaItem, IdeaStatus } from "@/lib/types";

interface WorkspaceSidebarProps {
  openMobile: boolean;
  onCloseMobile: () => void;
  ideas: IdeaItem[];
  viewMode: "canvas" | "list";
  onChangeViewMode: (mode: "canvas" | "list") => void;
  selectedCategory: IdeaCategory | "all";
  onCategoryChange: (cat: IdeaCategory | "all") => void;
  selectedStatus: IdeaStatus | "all";
  onStatusChange: (status: IdeaStatus | "all") => void;
  isAdminMode: boolean;
  onToggleAdminPrompt: () => void;
}

export function WorkspaceSidebar({
  openMobile,
  onCloseMobile,
  ideas,
  viewMode,
  onChangeViewMode,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  isAdminMode,
  onToggleAdminPrompt,
}: WorkspaceSidebarProps) {
  const categoryCounts = new Map<IdeaCategory, number>();
  const statusCounts = new Map<IdeaStatus, number>();

  for (const idea of ideas) {
    categoryCounts.set(idea.category, (categoryCounts.get(idea.category) ?? 0) + 1);
    statusCounts.set(idea.status, (statusCounts.get(idea.status) ?? 0) + 1);
  }

  const sidebarContent = (
    <div className="flex h-full w-[252px] flex-col border-r border-[#8DB3E3]/30 bg-white/95 backdrop-blur-md select-none">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-[#8DB3E3]/25 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#8DB3E3]/35 bg-white p-0.5">
            <Image
              src="/images/bdca-logo-icon.jpg"
              alt="Logo Bina Darma Cyber Army"
              width={32}
              height={32}
              priority
              className="h-full w-full object-contain mix-blend-multiply"
            />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="font-display truncate text-[15px] font-semibold tracking-tight text-[#0E2957]">
              BDCA Ideas
            </p>
            <p className="truncate text-[11px] font-medium text-[#4B6487]">
              Bina Darma Cyber Army
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4671AA] hover:bg-[#EAF3FD] hover:text-[#0E2957] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation & Filters */}
      <nav
        aria-label="Navigasi dan filter ide"
        className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-4 py-5"
      >
        {/* Views */}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold text-[#4B6487]">
            Tampilan
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onChangeViewMode("canvas");
                onCloseMobile();
              }}
              aria-pressed={viewMode === "canvas"}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                viewMode === "canvas"
                  ? "bg-[#E8F3FE] font-semibold text-[#104CB5]"
                  : "text-[#385886] hover:bg-[#F4F8FE] hover:text-[#0E2957]"
              }`}
            >
              <Network className="h-4 w-4 text-[#1889F4]" strokeWidth={2} />
              Kanvas Ide
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeViewMode("list");
                onCloseMobile();
              }}
              aria-pressed={viewMode === "list"}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-[#E8F3FE] font-semibold text-[#104CB5]"
                  : "text-[#385886] hover:bg-[#F4F8FE] hover:text-[#0E2957]"
              }`}
            >
              <LayoutList className="h-4 w-4 text-[#4671AA]" strokeWidth={2} />
              Daftar Ide
            </button>
          </div>
        </div>

        {/* Categories */}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold text-[#4B6487]">
            Kategori
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onCategoryChange("all");
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] transition-colors ${
                selectedCategory === "all"
                  ? "bg-[#EDF4FE] font-semibold text-[#0E2957]"
                  : "text-[#385886] hover:bg-[#F4F8FE] hover:text-[#0E2957]"
              }`}
            >
              <span>Semua Kategori</span>
              <span className="text-xs text-[#4B6487] tabular-nums">
                {ideas.length}
              </span>
            </button>

            {CATEGORY_LIST.map((cat) => {
              const active = selectedCategory === cat.id;
              const count = categoryCounts.get(cat.id) ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onCategoryChange(active ? "all" : cat.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] transition-colors ${
                    active
                      ? "bg-[#EDF4FE] font-semibold text-[#0E2957]"
                      : "text-[#385886] hover:bg-[#F4F8FE] hover:text-[#0E2957]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.accent }}
                    />
                    {cat.label}
                  </span>
                  <span className="text-xs text-[#4B6487] tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status */}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold text-[#4B6487]">
            Status
          </p>
          <div className="space-y-1">
            {STATUS_LIST.map((st) => {
              const active = selectedStatus === st.id;
              const count = statusCounts.get(st.id) ?? 0;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    onStatusChange(active ? "all" : st.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] transition-colors ${
                    active
                      ? "bg-[#EDF4FE] font-semibold text-[#0E2957]"
                      : "text-[#385886] hover:bg-[#F4F8FE] hover:text-[#0E2957]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: st.dotColor }}
                    />
                    {st.label}
                  </span>
                  <span className="text-xs text-[#4B6487] tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Clean Footer: Admin Toggle Only */}
      <div className="border-t border-[#8DB3E3]/25 p-4">
        <button
          type="button"
          onClick={onToggleAdminPrompt}
          aria-pressed={isAdminMode}
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
            isAdminMode
              ? "border-[#0D9488]/40 bg-[#E6F7F6] text-[#0F6B64]"
              : "border-[#8DB3E3]/40 bg-[#F8FAFF] text-[#214880] hover:border-[#1889F4]/50 hover:bg-[#EDF4FE]"
          }`}
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            {isAdminMode ? "Mode Pengurus Aktif" : "Mode Pengurus"}
          </span>
          <span
            className={`h-2 w-2 rounded-full ${
              isAdminMode ? "bg-[#0D9488]" : "bg-[#8DA6C1]"
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-full shrink-0 lg:block">{sidebarContent}</aside>

      {openMobile && (
        <div
          className="fixed inset-0 z-50 flex bg-[#0E2957]/35 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          {sidebarContent}
        </div>
      )}
    </>
  );
}
