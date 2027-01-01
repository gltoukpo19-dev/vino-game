"use client";

import { useEffect, useState } from "react";
import { AvatarBadge } from "@/components/Symbols";
import { api, btnGhost, cardCls, Notice } from "./ui";

type HistoryGame = {
  id: number;
  code: string;
  title: string;
  testament: string;
  books: string[];
  createdAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  playerCount: number;
  winners: { rank: number | null; name: string; avatar: string; score: number; gift: { name: string; status: string } | null }[];
  ranking: { name: string; avatar: string; score: number; rank: number | null }[];
  questions: { position: number; kind: string; isParchemin: boolean; isTiebreak: boolean; book: string; chapter: number; reference: string; prompt: string }[];
  gifts: { name: string; total: number; remaining: number }[];
};

const fmtDate = (ms: number | null) => (ms ? new Date(ms).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "—");
const MEDAL = ["🥇", "🥈", "🥉"];
const STATUS: Record<string, string> = { selected: "choisi", confirmed: "confirmé", handed_over: "remis ✔" };

export function History() {
  const [games, setGames] = useState<HistoryGame[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    api<{ games: HistoryGame[] }>("/api/admin/history")
      .then((r) => setGames(r.games))
      .catch((e) => setError(e instanceof Error ? e.message : "Chargement impossible."));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-black">Historique des parties</h1>
        <p className="text-base text-white/70">Gagnants, scores, questions jouées et cadeaux distribués.</p>
      </div>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {games === null && !error ? <p className="text-white/70">Chargement…</p> : null}
      {games && games.length === 0 ? <div className={`${cardCls} text-white/70`}>Aucune partie terminée pour le moment.</div> : null}

      {(games ?? []).map((g) => {
        const open = openId === g.id;
        return (
          <article key={g.id} className={cardCls}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-bold text-[#ffe08a]">{g.title}</p>
                <p className="text-sm text-white/70">
                  Code {g.code} · {fmtDate(g.finishedAt ?? g.createdAt)} · {g.playerCount} participant(s) · {g.questions.length} question(s)
                </p>
                <p className="text-sm text-white/60">{g.books.join(", ")}</p>
              </div>
              <button type="button" className={btnGhost} onClick={() => setOpenId(open ? null : g.id)}>
                {open ? "Masquer" : "Détails"}
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {g.winners.map((w) => (
                <div key={w.name + w.rank} className="flex items-center gap-3 rounded-2xl bg-[#f5c542]/10 p-3 ring-1 ring-[#f5c542]/30">
                  <span className="text-2xl">{MEDAL[(w.rank ?? 1) - 1] ?? "🏅"}</span>
                  <AvatarBadge kind={w.avatar} size={44} ring="none" />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{w.name}</p>
                    <p className="text-sm text-[#ffe08a]">{w.score} pts</p>
                    <p className="truncate text-xs text-white/70">{w.gift ? `🎁 ${w.gift.name} (${STATUS[w.gift.status] ?? w.gift.status})` : "Pas de cadeau"}</p>
                  </div>
                </div>
              ))}
              {g.winners.length === 0 ? <p className="text-white/60">Pas encore de podium.</p> : null}
            </div>

            {open ? (
              <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <div>
                  <p className="mb-2 font-display text-lg font-bold">Classement</p>
                  <ol className="space-y-1.5 text-sm">
                    {g.ranking.map((r, i) => (
                      <li key={i} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5">
                        <span className="w-7 font-bold text-[#ffe08a]">{r.rank}</span>
                        <span className="flex-1 truncate">{r.name}</span>
                        <span className="font-bold tabular-nums">{r.score}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="mb-2 font-display text-lg font-bold">Questions jouées</p>
                  <ol className="max-h-80 space-y-1.5 overflow-y-auto pr-1 text-sm scrollbar-thin">
                    {g.questions.map((q) => (
                      <li key={q.position} className="rounded-lg bg-white/5 px-3 py-1.5">
                        <span className="font-bold text-[#ffe08a]">{q.book} {q.chapter}</span>{" "}
                        <span className="text-white/60">· {q.reference}</span>
                        {q.isTiebreak ? <span className="ml-2 text-rose-300">(départage)</span> : null}
                        {q.isParchemin ? <span className="ml-2 text-orange-200">(parchemin)</span> : null}
                        <p className="line-clamp-2 text-white/80">{q.prompt}</p>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="mb-2 font-display text-lg font-bold">Cadeaux</p>
                  <ul className="space-y-1.5 text-sm">
                    {g.gifts.map((gi, i) => (
                      <li key={i} className="flex justify-between rounded-lg bg-white/5 px-3 py-1.5">
                        <span>{gi.name}</span>
                        <span className="font-bold">{gi.total - gi.remaining} remis / {gi.total}</span>
                      </li>
                    ))}
                    {g.gifts.length === 0 ? <li className="text-white/60">Aucun objet prévu.</li> : null}
                  </ul>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
