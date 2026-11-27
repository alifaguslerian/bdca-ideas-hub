import { NextRequest, NextResponse } from "next/server";
import { toggleIdeaVote } from "@/db/repository";
import { attachVoterCookie, resolveVoterSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { uuidSchema } from "@/lib/validation";

const VOTE_LIMIT = 40;
const VOTE_WINDOW_MS = 60 * 1000;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit("vote-idea", clientIp, VOTE_LIMIT, VOTE_WINDOW_MS);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak interaksi vote. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    const { id } = await context.params;
    const validId = uuidSchema.safeParse(id);
    if (!validId.success) {
      return NextResponse.json({ error: "ID ide tidak valid." }, { status: 400 });
    }

    const { fingerprint, cookieToSet } = resolveVoterSession(request);
    const result = await toggleIdeaVote(validId.data, fingerprint);
    if (!result) {
      return NextResponse.json({ error: "Ide tidak ditemukan." }, { status: 404 });
    }

    const response = NextResponse.json(result);
    return attachVoterCookie(response, cookieToSet, request);
  } catch (error) {
    console.error("POST /api/ideas/[id]/vote error:", error);
    return NextResponse.json(
      { error: "Gagal memproses dukungan (upvote)." },
      { status: 500 }
    );
  }
}
