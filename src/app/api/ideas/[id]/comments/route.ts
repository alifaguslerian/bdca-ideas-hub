import { NextRequest, NextResponse } from "next/server";
import { createComment, listComments } from "@/db/repository";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createCommentSchema, uuidSchema } from "@/lib/validation";

const COMMENT_LIMIT = 12;
const COMMENT_WINDOW_MS = 5 * 60 * 1000;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const validId = uuidSchema.safeParse(id);
    if (!validId.success) {
      return NextResponse.json({ error: "ID ide tidak valid." }, { status: 400 });
    }

    const comments = await listComments(validId.data);
    if (!comments) {
      return NextResponse.json({ error: "Ide tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ comments });
  } catch (error) {
    console.error("GET /api/ideas/[id]/comments error:", error);
    return NextResponse.json(
      { error: "Gagal memuat komentar." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(
      "create-comment",
      clientIp,
      COMMENT_LIMIT,
      COMMENT_WINDOW_MS
    );

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak komentar dalam waktu singkat. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Body request harus berupa JSON yang valid." },
        { status: 400 }
      );
    }

    const parsed = createCommentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data komentar tidak valid.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = await createComment(validId.data, parsed.data);
    if (!created) {
      return NextResponse.json({ error: "Ide tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ comment: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/ideas/[id]/comments error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim komentar." },
      { status: 500 }
    );
  }
}
