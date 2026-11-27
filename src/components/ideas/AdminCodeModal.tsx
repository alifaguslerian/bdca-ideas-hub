"use client";

import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";

interface AdminCodeModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (code: string) => void;
}

export function AdminCodeModal({
  open,
  onClose,
  onConfirm,
}: AdminCodeModalProps) {
  const [code, setCode] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
    setCode("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E2957]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#8DB3E3]/45 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#0D9488]/30 bg-[#E6F7F6] text-[#0F6B64]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="admin-modal-title"
                className="text-sm font-bold text-[#0E2957]"
              >
                Mode Pengurus BDCA
              </h2>
              <p className="text-[11px] text-[#4671AA]">
                Ubah status, sematkan prioritas, atau moderasi ide.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4671AA] hover:bg-[#E8F3FE] hover:text-[#0E2957]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="admin-access-code"
              className="mb-1.5 block text-xs font-semibold text-[#0E2957]"
            >
              Kode Akses Pengurus
            </label>
            <input
              id="admin-access-code"
              type="password"
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Masukkan ADMIN_ACCESS_CODE"
              className="h-10 w-full rounded-xl border border-[#8DB3E3]/50 bg-[#F8FAFF] px-3.5 text-sm text-[#0E2957] placeholder:text-[#647C9E] focus:border-[#1889F4] focus:bg-white focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[#647C9E]">
              Kode diverifikasi di server pada setiap aksi PATCH/DELETE.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-[#8DB3E3]/45 bg-white px-3.5 text-xs font-semibold text-[#335585] hover:bg-[#F4F8FE]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bdca-primary-btn h-9 rounded-xl px-4 text-xs font-semibold"
            >
              Aktifkan Mode
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
