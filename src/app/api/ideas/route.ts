import { NextRequest, NextResponse } from "next/server";
import { createIdea, getStorageMode, listIdeas } from "@/db/repository";
import { attachVoterCookie, resolveVoterSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createIdeaSchema, listIdeasQuerySchema } from "@/lib/validation";

const CREATE_IDEA_LIMIT = 8;
const CREATE_IDEA_WINDOW_MS = 10 * 60 * 1000;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = listIdeasQuerySchema.safeParse({
      category: searchParams.get("category") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      q: searchParams.get("q") ?? undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        {
          error: "Parameter filter tidak valid.",
          details: parsedQuery.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { fingerprint, cookieToSet } = resolveVoterSession(request);
    const items = await listIdeas(
      {
        category: parsedQuery.data.category,
        status: parsedQuery.data.status,
        search: parsedQuery.data.q,
      },
      fingerprint
    );

    const response = NextResponse.json({
      ideas: items,
      meta: {
        total: items.length,
        storageMode: getStorageMode(),
      },
    });
    return attachVoterCookie(response, cookieToSet, request);
  } catch (error) {
    console.error("GET /api/ideas error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar ide. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(
      "create-idea",
      clientIp,
      CREATE_IDEA_LIMIT,
      CREATE_IDEA_WINDOW_MS
    );

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak pengiriman ide. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Body request harus berupa JSON yang valid." },
        { status: 400 }
      );
    }

    const parsed = createIdeaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data ide belum memenuhi ketentuan.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { cookieToSet } = resolveVoterSession(request);
    const created = await createIdea(parsed.data);

    const response = NextResponse.json(
      {
        idea: created,
        meta: { storageMode: getStorageMode() },
      },
      { status: 201 }
    );
    return attachVoterCookie(response, cookieToSet, request);
  } catch (error) {
    console.error("POST /api/ideas error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan ide baru. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
