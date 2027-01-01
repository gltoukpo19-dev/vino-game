import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { gifts } from "@/db/schema";
import { requireAdmin } from "@/lib/server";
import { parseGift } from "@/lib/validation";
import { ApiError } from "@/lib/engine";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    const data = parseGift((await req.json()) as Record<string, unknown>);
    const rows = await db.update(gifts).set(data).where(eq(gifts.id, Number(id))).returning();
    if (!rows[0]) return NextResponse.json({ error: "Objet introuvable." }, { status: 404 });
    return NextResponse.json({ gift: rows[0] });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  await db.delete(gifts).where(eq(gifts.id, Number(id)));
  return NextResponse.json({ ok: true });
}
