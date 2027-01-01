import { eq } from "drizzle-orm";
import { db } from "@/db";
import { branding } from "@/db/schema";

export const dynamic = "force-dynamic";

/** Sert le logo officiel téléversé. L'URL contient la version (?v=) : le cache se renouvelle à chaque mise à jour. */
export async function GET() {
  const rows = await db.select().from(branding).where(eq(branding.key, "logo")).limit(1);
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(row.data, "base64"), {
    headers: {
      "Content-Type": row.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
