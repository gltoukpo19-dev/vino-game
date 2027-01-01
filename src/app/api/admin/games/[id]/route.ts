import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { games } from "@/db/schema";
import { requireAdmin } from "@/lib/server";
import { ApiError, buildAdminGame } from "@/lib/engine";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    const data = await buildAdminGame(Number(id));
    return NextResponse.json(data);
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  const rows = await db.select({ phase: games.phase }).from(games).where(eq(games.id, Number(id))).limit(1);
  if (!rows[0]) return NextResponse.json({ error: "Partie introuvable." }, { status: 404 });
  if (!["lobby", "finished"].includes(rows[0].phase)) {
    return NextResponse.json({ error: "Termine la partie avant de la supprimer." }, { status: 409 });
  }
  await db.delete(games).where(eq(games.id, Number(id)));
  return NextResponse.json({ ok: true });
}
