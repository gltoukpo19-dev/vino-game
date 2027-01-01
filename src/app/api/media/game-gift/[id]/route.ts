import { eq } from "drizzle-orm";
import { db } from "@/db";
import { gameGifts } from "@/db/schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Sert la photo d'un objet à gagner (stockée en base sous forme de data URL). */
export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const rows = await db
    .select({ imageData: gameGifts.imageData })
    .from(gameGifts)
    .where(eq(gameGifts.id, Number(id)))
    .limit(1);
  const data = rows[0]?.imageData;
  if (!data) return new Response("Not found", { status: 404 });
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(data);
  if (!match) return new Response("Not found", { status: 404 });
  const bytes = Buffer.from(match[2], "base64");
  return new Response(bytes, {
    headers: {
      "Content-Type": match[1],
      "Cache-Control": "public, max-age=3600",
    },
  });
}
