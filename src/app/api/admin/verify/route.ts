import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppConfig, verifyAdminCode } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const VERIFY_LIMIT = 5;
const VERIFY_WINDOW_MS = 10 * 60 * 1000;

const verifySchema = z.object({
  code: z.string().trim().min(1, "Kode akses wajib diisi.").max(128),
});

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const rateLimit = checkRateLimit(
    "admin-verify",
    clientIp,
    VERIFY_LIMIT,
    VERIFY_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  if (!getAppConfig().adminAccessCode) {
    return NextResponse.json(
      { error: "Mode Pengurus belum dikonfigurasi di server (ADMIN_ACCESS_CODE kosong)." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format request tidak valid." },
      { status: 400 }
    );
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Kode akses pengurus wajib diisi." },
      { status: 400 }
    );
  }

  if (!verifyAdminCode(parsed.data.code)) {
    return NextResponse.json(
      { error: "Kode akses pengurus tidak valid." },
      { status: 403 }
    );
  }

  return NextResponse.json({ authorized: true });
}
