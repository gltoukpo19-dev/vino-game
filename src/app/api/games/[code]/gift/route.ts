import { ApiError, confirmGift, selectGift } from "@/lib/engine";
import { jsonError } from "@/lib/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  const token = req.headers.get("x-player-token");
  const body = (await req.json().catch(() => ({}))) as { action?: string; giftId?: unknown };
  try {
    if (body.action === "select") {
      return Response.json(await selectGift(code, token, Number(body.giftId)));
    }
    if (body.action === "confirm") {
      return Response.json(await confirmGift(code, token));
    }
    return jsonError("Action inconnue.", 400);
  } catch (e) {
    if (e instanceof ApiError) return jsonError(e.message, e.status);
    throw e;
  }
}
