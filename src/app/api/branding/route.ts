import { eq } from "drizzle-orm";
import { db } from "@/db";
import { branding } from "@/db/schema";

export const dynamic = "force-dynamic";

/** Informations publiques sur le logo : présence et version (pour le cache). */
export async function GET() {
  const rows = await db
    .select({ updatedAt: branding.updatedAt })
    .from(branding)
    .where(eq(branding.key, "logo"))
    .limit(1);
  const row = rows[0];
  return Response.json(
    { hasLogo: !!row, version: row?.updatedAt ?? 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
