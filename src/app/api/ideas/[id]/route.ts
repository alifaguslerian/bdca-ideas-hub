import { NextRequest, NextResponse } from "next/server";
import { deleteIdea, getIdeaById, updateIdea } from "@/db/repository";
import {
  attachVoterCookie,
  isAdminAuthorized,
  resolveVoterSession,
} from "@/lib/auth";
import { updateIdeaSchema, uuidSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const validId = uuidSchema.safeParse(id);
    if (!validId.success) {
      return NextResponse.json({ error: "ID ide tidak valid." }, { status: 400 });
    }

    const { fingerprint, cookieToSet } = resolveVoterSession(request);
    const idea = await getIdeaById(validId.data, fingerprint);
    if (!idea) {
      return NextResponse.json({ error: "Ide tidak ditemukan." }, { status: 404 });
    }

    const response = NextResponse.json({ idea });
    return attachVoterCookie(response, cookieToSet, request);
  } catch (error) {
    console.error("GET /api/ideas/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail ide." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    if (!isAdminAuthorized(request)) {
      return NextResponse.json(
        { error: "Akses ditolak. Kode pengurus tidak valid." },
        { status: 403 }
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

    const parsed = updateIdeaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data pembaruan tidak valid.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { fingerprint, cookieToSet } = resolveVoterSession(request);
    const updated = await updateIdea(validId.data, parsed.data, fingerprint);
    if (!updated) {
      return NextResponse.json({ error: "Ide tidak ditemukan." }, { status: 404 });
    }

    const response = NextResponse.json({ idea: updated });
    return attachVoterCookie(response, cookieToSet, request);
  } catch (error) {
    console.error("PATCH /api/ideas/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui ide." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    if (!isAdminAuthorized(request)) {
      return NextResponse.json(
        { error: "Akses ditolak. Kode pengurus tidak valid." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const validId = uuidSchema.safeParse(id);
    if (!validId.success) {
      return NextResponse.json({ error: "ID ide tidak valid." }, { status: 400 });
    }

    const removed = await deleteIdea(validId.data);
    if (!removed) {
      return NextResponse.json({ error: "Ide tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id: validId.data });
  } catch (error) {
    console.error("DELETE /api/ideas/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus ide." },
      { status: 500 }
    );
  }
}
