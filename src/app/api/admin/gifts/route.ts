import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { gifts } from "@/db/schema";
import { requireAdmin } from "@/lib/server";
import { parseGift } from "@/lib/validation";
import { ApiError } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const rows = await db.select().from(gifts).orderBy(asc(gifts.id));
  return NextResponse.json({ gifts: rows });
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const data = parseGift((await req.json()) as Record<string, unknown>);
    const [row] = await db
      .insert(gifts)
      .values({ ...data, createdAt: Date.now() })
      .returning();
    return NextResponse.json({ gift: row }, { status: 201 });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
