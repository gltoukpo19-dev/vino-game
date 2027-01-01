import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { questions } from "@/db/schema";
import { requireAdmin } from "@/lib/server";
import { parseQuestion } from "@/lib/validation";
import { ApiError } from "@/lib/engine";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const data = parseQuestion(body);
    const rows = await db
      .update(questions)
      .set({ ...data, updatedAt: Date.now() })
      .where(eq(questions.id, Number(id)))
      .returning();
    if (!rows[0]) return NextResponse.json({ error: "Question introuvable." }, { status: 404 });
    return NextResponse.json({ question: rows[0] });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  await db.delete(questions).where(eq(questions.id, Number(id)));
  return NextResponse.json({ ok: true });
}
