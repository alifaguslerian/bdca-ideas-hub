"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("BDCA Ideas Hub runtime error:", error);
  }, [error]);

  return (
    <div className="bdca-atmosphere flex min-h-[100dvh] w-full items-center justify-center p-6">
      <div className="surface-card w-full max-w-md rounded-2xl p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F3FE] text-[#1151D8]">
          <RefreshCw className="h-5 w-5" />
        </div>
        <h1 className="font-display mt-4 text-lg font-semibold text-[#0E2957]">
          Koneksi Sementara Terganggu
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#385886]">
          BDCA Ideas Hub belum dapat memuat data gagasan dari server. Coba muat
          ulang beberapa saat lagi.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="bdca-primary-btn mt-5 inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
        >
          <RefreshCw className="h-4 w-4" />
          Coba Muat Ulang
        </button>
      </div>
    </div>
  );
}
