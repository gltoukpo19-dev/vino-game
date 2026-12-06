import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";
import { ApiError, buildGameState, loadGameByCode } from "@/lib/engine";
import { clientKey, jsonError, rateLimitFail, rateLimitWait } from "@/lib/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

/** État temps réel de la partie. Le jeton joueur (en-tête) est optionnel : l'écran géant n'en a pas. */
export async function GET(req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  const ip = await clientKey();
  const lookupKey = `lookup:${ip}`;
  if (!/^\d{6}$/.test(code)) return jsonError("Code de partie invalide.", 400);
  const wait = rateLimitWait(lookupKey);
  if (wait > 0) return jsonError("Trop de requêtes. Patiente un instant.", 429);

  const token = req.headers.get("x-player-token");
  try {
    const game = await loadGameByCode(code);
    if (!game) {
      rateLimitFail(lookupKey, 60, 5 * 60 * 1000, 10 * 60 * 1000);
      return jsonError("Code de partie introuvable.", 404);
    }
    if (token) {
      // Présence : mise à jour légère de la dernière activité du joueur.
      await db
        .update(players)
        .set({ lastSeenAt: Date.now() })
        .where(eq(players.token, token));
    }
    const state = await buildGameState(code, token);
    return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof ApiError) return jsonError(e.message, e.status);
    throw e;
  }
}
