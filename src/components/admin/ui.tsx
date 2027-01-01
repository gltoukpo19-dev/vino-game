"use client";

import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-xl border border-white/15 bg-[#050b1f]/70 px-3 py-2.5 text-base text-white placeholder:text-white/35 focus:border-[#f5c542] focus:outline-none";
export const labelCls = "mb-1.5 block text-sm font-semibold text-white/80";
export const btnPrimary =
  "btn-gold rounded-xl px-5 py-3 text-base font-extrabold transition disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15 transition hover:bg-white/20 disabled:opacity-40";
export const btnRoyal =
  "btn-royal rounded-xl px-5 py-3 text-base font-bold transition disabled:cursor-not-allowed disabled:opacity-50";
export const btnDanger =
  "rounded-xl bg-red-600/85 px-4 py-2.5 text-sm font-semibold transition hover:bg-red-600 disabled:opacity-40";
export const cardCls = "card-night rounded-3xl p-5 sm:p-6";

export class ApiErr extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Appel JSON vers l'API administrateur. */
export async function api<T>(url: string, opts: { method?: string; json?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.json !== undefined ? "POST" : "GET"),
    headers: opts.json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new ApiErr(data.error ?? `Erreur ${res.status}`, res.status);
  return data as T;
}

export const PHASE_TONE: Record<string, string> = {
  lobby: "bg-sky-500/20 text-sky-200 ring-sky-400/40",
  countdown: "bg-amber-500/20 text-amber-200 ring-amber-400/40",
  question: "bg-emerald-500/20 text-emerald-200 ring-emerald-400/40",
  reveal: "bg-violet-500/20 text-violet-200 ring-violet-400/40",
  paused: "bg-blue-500/25 text-blue-100 ring-blue-300/50",
  podium: "bg-[#f5c542]/20 text-[#ffe08a] ring-[#f5c542]/50",
  gifts: "bg-orange-500/20 text-orange-200 ring-orange-400/40",
  finished: "bg-white/10 text-white/80 ring-white/25",
};

export function PhaseBadge({ phase, label }: { phase: string; label: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ring-1 ${PHASE_TONE[phase] ?? ""}`}>
      {label}
    </span>
  );
}

export function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-[#ffe08a] sm:text-2xl">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Notice({ kind, children }: { kind: "error" | "ok" | "info"; children: ReactNode }) {
  const cls = {
    error: "bg-red-500/15 text-red-100 ring-red-400/40",
    ok: "bg-emerald-500/15 text-emerald-100 ring-emerald-400/40",
    info: "bg-sky-500/15 text-sky-100 ring-sky-400/40",
  }[kind];
  return <div className={`rounded-xl px-4 py-3 text-sm font-semibold ring-1 ${cls}`}>{children}</div>;
}
