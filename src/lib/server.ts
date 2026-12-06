import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE = "vino_admin";
const SESSION_MS = 8 * 60 * 60 * 1000;

function pinValue(): string {
  return process.env.ADMIN_PIN || "8462";
}

function sessionSecret(): string {
  return (
    process.env.ADMIN_SECRET ||
    createHash("sha256").update(`vino-admin|${pinValue()}`).digest("hex")
  );
}

/** Comparaison à temps constant du PIN administrateur. */
export function checkPin(input: string): boolean {
  const a = createHash("sha256").update(String(input ?? "")).digest();
  const b = createHash("sha256").update(pinValue()).digest();
  return timingSafeEqual(a, b);
}

export function createAdminSession(): string {
  const exp = String(Date.now() + SESSION_MS);
  const sig = createHmac("sha256", sessionSecret()).update(exp).digest("hex");
  return `${exp}.${sig}`;
}

export function verifyAdminSession(value?: string | null): boolean {
  if (!value) return false;
  const [expStr, sig] = value.split(".");
  if (!expStr || !sig) return false;
  if (Number(expStr) < Date.now()) return false;
  const expected = createHmac("sha256", sessionSecret()).update(expStr).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const ADMIN_SESSION_MAX_AGE = SESSION_MS / 1000;

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifyAdminSession(jar.get(ADMIN_COOKIE)?.value);
}

/** Retourne une réponse 401 si la session administrateur est absente ou expirée. */
export async function requireAdmin(): Promise<NextResponse | null> {
  if (await isAdmin()) return null;
  return NextResponse.json({ error: "Accès administrateur requis." }, { status: 401 });
}

/* ---------- Limitation des tentatives (mémoire du serveur) ---------- */
type Bucket = { count: number; resetAt: number; blockedUntil: number };
const globalForLimits = globalThis as typeof globalThis & { __vinoBuckets?: Map<string, Bucket> };
const buckets = globalForLimits.__vinoBuckets ?? new Map<string, Bucket>();
globalForLimits.__vinoBuckets = buckets;

/** Retourne le nombre de secondes d'attente restantes (0 si autorisé). */
export function rateLimitWait(key: string): number {
  const b = buckets.get(key);
  const now = Date.now();
  if (b && b.blockedUntil > now) return Math.ceil((b.blockedUntil - now) / 1000);
  return 0;
}

export function rateLimitFail(key: string, max: number, windowMs: number, blockMs: number): void {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt < now) {
    b = { count: 0, resetAt: now + windowMs, blockedUntil: 0 };
    buckets.set(key, b);
  }
  b.count += 1;
  if (b.count >= max) {
    b.blockedUntil = now + blockMs;
    b.count = 0;
    b.resetAt = now + windowMs;
  }
}

export function rateLimitReset(key: string): void {
  buckets.delete(key);
}

export async function clientKey(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for")?.split(",")[0];
  return (fwd ?? h.get("x-real-ip") ?? "local").trim() || "local";
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...(extra ?? {}) }, { status });
}
