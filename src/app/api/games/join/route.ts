import { NextResponse } from "next/server";
import { ApiError, joinGame } from "@/lib/engine";
import { clientKey, jsonError, rateLimitFail, rateLimitWait } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const key = `join:${await clientKey()}`;
  const wait = rateLimitWait(key);
  if (wait > 0) {
    return jsonError(`Trop de tentatives de code. Réessaie dans ${Math.ceil(wait / 60)} minute(s).`, 429);
  }
  const body = (await req.json().catch(() => ({}))) as { code?: unknown; name?: unknown; avatar?: unknown };
  const code = String(body.code ?? "").replace(/\D/g, "");
  if (!/^\d{6}$/.test(code)) {
    rateLimitFail(key, 10, 10 * 60 * 1000, 10 * 60 * 1000);
    return jsonError("Le code de partie comporte 6 chiffres.", 400);
  }
  try {
    const result = await joinGame(code, String(body.name ?? ""), String(body.avatar ?? ""));
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 404) rateLimitFail(key, 10, 10 * 60 * 1000, 10 * 60 * 1000);
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
