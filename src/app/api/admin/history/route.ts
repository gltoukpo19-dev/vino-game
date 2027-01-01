import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server";
import { buildHistory } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ games: await buildHistory() });
}
