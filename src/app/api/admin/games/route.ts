import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { games, players } from "@/db/schema";
import { requireAdmin } from "@/lib/server";
import { createGame, ApiError } from "@/lib/engine";
import { parseGameInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const rows = await db.select().from(games).orderBy(desc(games.id)).limit(200);
  const counts = new Map<number, number>();
  if (rows.length) {
    const ps = await db.select({ gameId: players.gameId, status: players.status }).from(players);
    for (const p of ps) {
      if (p.status === "active") counts.set(p.gameId, (counts.get(p.gameId) ?? 0) + 1);
    }
  }
  return NextResponse.json({
    games: rows.map((g) => ({
      id: g.id,
      code: g.code,
      title: g.title,
      testament: g.testament,
      phase: g.phase,
      questionCount: g.questionCount,
      questionIndex: g.questionIndex,
      books: Object.keys(g.scope),
      playerCount: counts.get(g.id) ?? 0,
      createdAt: g.createdAt,
      finishedAt: g.finishedAt,
    })),
  });
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const input = parseGameInput((await req.json()) as Record<string, unknown>);
    const game = await createGame(input);
    return NextResponse.json({ game: { id: game.id, code: game.code } }, { status: 201 });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
