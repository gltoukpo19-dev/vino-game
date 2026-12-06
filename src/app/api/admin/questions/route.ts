import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { questions } from "@/db/schema";
import { requireAdmin } from "@/lib/server";
import { parseQuestion } from "@/lib/validation";
import { ApiError } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const url = new URL(req.url);
  const testament = url.searchParams.get("testament");
  const book = url.searchParams.get("book");
  const chapter = url.searchParams.get("chapter");
  const q = url.searchParams.get("q")?.trim();

  const conditions = [];
  if (testament === "AT" || testament === "NT") conditions.push(eq(questions.testament, testament));
  if (book) conditions.push(eq(questions.book, book));
  if (chapter && Number.isInteger(Number(chapter))) conditions.push(eq(questions.chapter, Number(chapter)));
  if (q) {
    const pattern = `%${q.replace(/[%_]/g, "")}%`;
    conditions.push(or(ilike(questions.prompt, pattern), ilike(questions.reference, pattern))!);
  }

  const rows = await db
    .select()
    .from(questions)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(questions.id))
    .limit(500);
  return NextResponse.json({ questions: rows });
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const data = parseQuestion(body);
    const now = Date.now();
    const [row] = await db
      .insert(questions)
      .values({ ...data, createdAt: now, updatedAt: now })
      .returning();
    return NextResponse.json({ question: row }, { status: 201 });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
