import { ApiError, submitAnswer } from "@/lib/engine";
import { jsonError } from "@/lib/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  const token = req.headers.get("x-player-token");
  const body = (await req.json().catch(() => ({}))) as { choice?: unknown };
  try {
    const result = await submitAnswer(code, token, Number(body.choice));
    return Response.json(result);
  } catch (e) {
    if (e instanceof ApiError) return jsonError(e.message, e.status);
    throw e;
  }
}
