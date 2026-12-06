import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server";
import { ApiError, adminAction } from "@/lib/engine";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string } & Record<string, unknown>;
    const game = await adminAction(Number(id), String(body.action ?? ""), body);
    return NextResponse.json({ ok: true, phase: game.phase });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
