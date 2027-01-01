import { eq } from "drizzle-orm";
import { db } from "@/db";
import { branding } from "@/db/schema";
import { requireAdmin } from "@/lib/server";

export const dynamic = "force-dynamic";

const MAX_BYTES = 1_000_000;
const ALLOWED = ["image/png", "image/jpeg", "image/webp"] as const;

/** Vérifie que le contenu binaire correspond bien au type annoncé (signature du fichier). */
function hasMagicBytes(buf: Buffer, type: string): boolean {
  if (type === "image/png") return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (type === "image/webp") return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

/** Téléversement du logo officiel (données encodées en data URL, images uniquement). */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = (await req.json().catch(() => ({}))) as { dataUrl?: unknown };
  const dataUrl = typeof body.dataUrl === "string" ? body.dataUrl : "";
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match || !ALLOWED.includes(match[1] as (typeof ALLOWED)[number])) {
    return Response.json({ error: "Format non accepté : PNG, JPEG ou WebP." }, { status: 400 });
  }
  const buf = Buffer.from(match[2], "base64");
  if (buf.length === 0 || buf.length > MAX_BYTES) {
    return Response.json({ error: "Image trop lourde (1 Mo maximum après optimisation)." }, { status: 400 });
  }
  if (!hasMagicBytes(buf, match[1])) {
    return Response.json({ error: "Le fichier ne correspond pas à une image valide." }, { status: 400 });
  }

  const now = Date.now();
  await db
    .insert(branding)
    .values({ key: "logo", contentType: match[1], data: buf.toString("base64"), updatedAt: now })
    .onConflictDoUpdate({
      target: branding.key,
      set: { contentType: match[1], data: buf.toString("base64"), updatedAt: now },
    });
  return Response.json({ ok: true, version: now });
}

/** Retour au logo par défaut (fichier public/logo-vino.* ou reproduction vectorielle). */
export async function DELETE() {
  const denied = await requireAdmin();
  if (denied) return denied;
  await db.delete(branding).where(eq(branding.key, "logo"));
  return Response.json({ ok: true });
}
