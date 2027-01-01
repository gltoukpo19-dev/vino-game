import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  checkPin,
  clientKey,
  createAdminSession,
  jsonError,
  rateLimitFail,
  rateLimitReset,
  rateLimitWait,
} from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const key = `admin:${await clientKey()}`;
  const wait = rateLimitWait(key);
  if (wait > 0) {
    return jsonError(`Trop de tentatives. Réessaie dans ${Math.ceil(wait / 60)} minute(s).`, 429);
  }
  const body = (await req.json().catch(() => ({}))) as { pin?: unknown };
  if (!checkPin(String(body.pin ?? ""))) {
    rateLimitFail(key, 5, 10 * 60 * 1000, 15 * 60 * 1000);
    return jsonError("Code PIN incorrect.", 401);
  }
  rateLimitReset(key);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createAdminSession(), {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
  return res;
}
