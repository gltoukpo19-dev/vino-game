"use client";

import { useCallback, useEffect, useState } from "react";
import { PHASE_LABELS } from "@/lib/constants";
import { api, btnDanger, btnGhost, btnPrimary, cardCls, Notice, PhaseBadge, Section, ApiErr } from "./ui";

type AdminGame = {
  game: {
    id: number;
    code: string;
    title: string;
    testament: string;
    phase: string;
    phaseStartedAt: number;
    pausedAt: number | null;
    pausedFrom: string | null;
    questionIndex: number;
    questionCount: number;
    timeLimitSec: number;
    speedRules: { t1: number; m1: number; t2: number; m2: number; t3: number; m3: number; mDefault: number };
    basePoints: number;
    scrollCount: number;
    scrollBonus: number;
    scope: Record<string, number[]>;
    giftTurn: number;
  };
  questions: {
    id: number;
    position: number;
    kind: string;
    isParchemin: boolean;
    bonusPoints: number;
    book: string;
    chapter: number;
    prompt: string;
    options: string[];
    correctIndex: number;
    reference: string;
    explanation: string | null;
    isTiebreak: boolean;
    revealed: boolean;
    answered: number;
    correctCount: number;
    counts: number[];
  }[];
  players: {
    id: number;
    name: string;
    avatar: string;
    score: number;
    status: string;
    online: boolean;
    rank: number | null;
    finalRank: number | null;
  }[];
  gifts: { id: number; name: string; total: number; remaining: number; imageUrl: string | null }[];
  claims: { id: number; playerId: number; playerName: string; rank: number | null; giftName: string | null; status: string }[];
  onlineCount: number;
  now: number;
};

const LETTERS = ["A", "B", "C", "D"];
const STATUS_LABEL: Record<string, string> = {
  selected: "Choisi (à confirmer)",
  confirmed: "Confirmé — à remettre",
  handed_over: "Remis ✔",
};

export function GameControl({ gameId, onBack }: { gameId: number; onBack: () => void }) {
  const [data, setData] = useState<AdminGame | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      setData(await api<AdminGame>(`/api/admin/games/${gameId}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chargement impossible.");
    }
  }, [gameId]);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 1500);
    const clock = setInterval(() => setTick((t) => t + 1), 250);
    return () => {
      clearInterval(id);
      clearInterval(clock);
    };
  }, [load]);

  const act = async (action: string, payload: Record<string, unknown> = {}) => {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/admin/games/${gameId}/action`, { json: { action, ...payload } });
      await load();
    } catch (e) {
      setError(e instanceof ApiErr ? e.message : "Action impossible.");
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={onBack} className={btnGhost}>← Retour aux parties</button>
        {error ? <Notice kind="error">{error}</Notice> : <p className="text-white/70">Chargement de la partie…</p>}
      </div>
    );
  }

  const g = data.game;
  const current = data.questions.find((q) => q.position === g.questionIndex) ?? null;
  const activePlayers = data.players.filter((p) => p.status === "active");
  const remainingSec =
    g.phase === "question" ? Math.max(0, Math.ceil((g.phaseStartedAt + g.timeLimitSec * 1000 - Date.now()) / 1000)) : null;
  void tick;
  const ranking = [...activePlayers].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || b.score - a.score);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={btnGhost}>← Retour aux parties</button>
        <div className="flex flex-wrap gap-2">
          <a href={`/ecran/${g.code}`} target="_blank" rel="noreferrer" className={btnGhost}>🖥️ Ouvrir l&apos;écran géant</a>
          <a href={`/rejoindre?code=${g.code}`} target="_blank" rel="noreferrer" className={btnGhost}>📱 Page participants</a>
        </div>
      </div>

      <div className={`${cardCls} grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center`}>
        <div>
          <p className="font-display text-sm tracking-[0.2em] text-white/60">{g.testament === "AT" ? "ANCIEN TESTAMENT" : "NOUVEAU TESTAMENT"}</p>
          <h1 className="font-display text-3xl font-black text-[#ffe08a] sm:text-4xl">{g.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <PhaseBadge phase={g.phase} label={PHASE_LABELS[g.phase] ?? g.phase} />
            {g.phase === "paused" ? <span className="text-sm text-white/70">(suspendue pendant : {PHASE_LABELS[g.pausedFrom ?? ""] ?? "—"})</span> : null}
            {remainingSec !== null ? <span className="font-display text-xl font-bold text-[#fff3c4]">⏱ {remainingSec} s</span> : null}
          </div>
          <p className="mt-4 text-base text-white/75">
            Question {Math.min(g.questionIndex + 1, g.questionCount)} / {g.questionCount} · {activePlayers.length} joueur(s) inscrit(s) ·{" "}
            <span className="text-[#86efac]">{data.onlineCount} connecté(s)</span>
          </p>
        </div>
        <div className="rounded-3xl bg-black/35 p-6 text-center ring-2 ring-[#f5c542]/50">
          <p className="text-sm uppercase tracking-[0.25em] text-white/60">Code de participation</p>
          <p className="mt-2 font-display text-[clamp(2.8rem,8vw,4.5rem)] font-black tracking-[0.15em] text-white">
            {g.code.slice(0, 3)} {g.code.slice(3)}
          </p>
          <p className="mt-2 text-sm text-white/60">{origin}/rejoindre</p>
        </div>
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}

      {/* Commandes de la partie */}
      <Section title="Pilotage">
        <div className="flex flex-wrap gap-3">
          {g.phase === "lobby" ? (
            <button type="button" disabled={busy || activePlayers.length === 0} onClick={() => act("start")} className={`${btnPrimary} px-8 py-4 text-lg`}>
              🚀 Lancer la partie ({activePlayers.length} joueur(s))
            </button>
          ) : null}
          {["countdown", "question", "reveal"].includes(g.phase) ? (
            <button type="button" disabled={busy} onClick={() => act("pause")} className={btnGhost}>⏸ Suspendre</button>
          ) : null}
          {g.phase === "paused" ? (
            <button type="button" disabled={busy} onClick={() => act("resume")} className={`${btnPrimary}`}>▶ Reprendre</button>
          ) : null}
          {g.phase === "question" ? (
            <button type="button" disabled={busy} onClick={() => act("reveal")} className={btnPrimary}>✅ Afficher la correction</button>
          ) : null}
          {g.phase === "reveal" ? (
            <button type="button" disabled={busy} onClick={() => act("next")} className={btnPrimary}>
              ⏭ Question suivante
            </button>
          ) : null}
          {g.phase === "question" || g.phase === "reveal" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Terminer la partie maintenant et passer au podium ?")) act("finish");
              }}
              className={btnDanger}
            >
              🏁 Terminer la partie
            </button>
          ) : null}
          {g.phase === "podium" ? (
            <button type="button" disabled={busy} onClick={() => act("gifts")} className={btnPrimary}>🎁 Ouvrir la remise des cadeaux</button>
          ) : null}
          {g.phase === "gifts" ? (
            <button type="button" disabled={busy} onClick={() => act("skipTurn")} className={btnGhost}>Passer le gagnant suivant</button>
          ) : null}
          {g.phase === "lobby" || g.phase === "finished" ? (
            <p className="self-center text-sm text-white/65">
              {g.phase === "lobby" ? "Les participants rejoignent avec le code. Lance quand tout le monde est prêt." : "Partie terminée : consulte l'historique."}
            </p>
          ) : null}
        </div>
        <p className="mt-4 text-sm text-white/60">
          Les questions, réponses et chronomètres sont calculés par le serveur. Le passage automatique à la question suivante
          intervient après 12 secondes de correction.
        </p>
      </Section>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Question en cours */}
        <Section title="Question en cours">
          {current ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 text-xs font-bold uppercase">
                <span className="rounded-full bg-[#f5c542] px-3 py-1 text-[#0a1433]">{current.book} {current.chapter}</span>
                {current.isTiebreak ? <span className="rounded-full bg-[#e11d48]/40 px-3 py-1">Départage</span> : null}
                {current.isParchemin ? <span className="rounded-full bg-[#fb923c]/40 px-3 py-1">Parchemin +{current.bonusPoints}</span> : null}
                {current.kind === "mystere" ? <span className="rounded-full bg-[#8b93ff]/40 px-3 py-1">Verset mystère</span> : null}
              </div>
              <p className="text-lg font-semibold">{current.prompt}</p>
              <ul className="space-y-2">
                {current.options.map((o, i) => (
                  <li
                    key={i}
                    className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 ${
                      i === current.correctIndex ? "bg-emerald-600/35 ring-1 ring-emerald-300/60" : "bg-white/5"
                    }`}
                  >
                    <span>
                      <b>{LETTERS[i]}.</b> {o} {i === current.correctIndex ? <span className="text-emerald-200">✔ bonne réponse</span> : null}
                    </span>
                    <span className="shrink-0 rounded-lg bg-black/30 px-2.5 py-1 text-sm font-bold">{current.counts[i] ?? 0}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-white/70">
                Réponses : <b className="text-white">{current.answered}</b> / {Math.max(1, data.onlineCount)} connecté(s) · correctes : {current.correctCount}
              </p>
              <p className="text-sm text-[#ffe08a]">📖 {current.reference}</p>
              {current.explanation ? <p className="text-sm text-white/75">💡 {current.explanation}</p> : null}
            </div>
          ) : (
            <p className="text-white/70">Aucune question active.</p>
          )}
        </Section>

        {/* Participants */}
        <Section title={`Participants (${activePlayers.length})`}>
          {activePlayers.length === 0 ? (
            <p className="text-white/70">Aucun participant connecté pour le moment. Partage le code {g.code}.</p>
          ) : (
            <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1 scrollbar-thin">
              {data.players
                .filter((p) => p.status !== "left")
                .map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${p.online ? "bg-emerald-400" : "bg-white/25"}`} />
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {p.name} {p.status === "kicked" ? <span className="text-xs text-red-300">(retiré)</span> : null}
                    </span>
                    <span className="font-mono text-sm text-white/70">#{p.rank ?? "—"}</span>
                    <span className="w-20 text-right font-bold tabular-nums">{p.score} pts</span>
                    {g.phase === "lobby" && p.status === "active" ? (
                      <button type="button" onClick={() => act("kick", { playerId: p.id })} className="rounded-lg bg-red-600/70 px-2 py-1 text-xs font-bold">
                        Retirer
                      </button>
                    ) : null}
                  </li>
                ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Classement */}
        <Section title="Classement en direct">
          <ol className="space-y-2">
            {ranking.slice(0, 12).map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <span className="w-8 font-display text-xl font-black text-[#ffe08a]">{p.rank ?? "—"}</span>
                <span className="flex-1 truncate font-semibold">{p.name}</span>
                <span className="font-bold tabular-nums">{p.score} pts</span>
              </li>
            ))}
            {ranking.length === 0 ? <li className="text-white/60">—</li> : null}
          </ol>
        </Section>

        {/* Parcours des questions */}
        <Section title="Déroulé des questions">
          <ol className="max-h-[360px] space-y-2 overflow-y-auto pr-1 scrollbar-thin">
            {data.questions.map((q) => {
              const state = q.position < g.questionIndex || (q.position === g.questionIndex && q.revealed && g.phase !== "question") ? "terminée" : q.position === g.questionIndex && g.phase !== "lobby" ? "en cours" : "à venir";
              return (
                <li key={q.id} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2 text-sm">
                  <span className="w-8 font-bold text-white/70">{q.position + 1}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {q.isTiebreak ? "⚔️ Départage · " : ""}
                    {q.book} {q.chapter} — {q.prompt}
                  </span>
                  {q.isParchemin ? <span className="text-orange-200">📜</span> : null}
                  <span className={`shrink-0 text-xs font-bold uppercase ${state === "en cours" ? "text-emerald-300" : "text-white/55"}`}>{state}</span>
                </li>
              );
            })}
            {data.questions.length === 0 ? <li className="text-white/60">Aucune question.</li> : null}
          </ol>
        </Section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Cadeaux */}
        <Section title="Objets à gagner et remises">
          {data.gifts.length === 0 ? <p className="text-white/70">Aucun objet pour cette partie.</p> : null}
          <ul className="space-y-2">
            {data.gifts.map((gi) => (
              <li key={gi.id} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-lg bg-black/30">
                  {gi.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={gi.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    "🎁"
                  )}
                </div>
                <span className="flex-1 font-semibold">{gi.name}</span>
                <span className={`font-bold ${gi.remaining > 0 ? "text-emerald-300" : "text-red-300"}`}>
                  {gi.remaining}/{gi.total}
                </span>
              </li>
            ))}
          </ul>
          {data.claims.length > 0 ? (
            <ul className="mt-5 space-y-2">
              {data.claims
                .slice()
                .sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9))
                .map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f5c542]/10 px-3 py-2">
                    <span className="font-bold">{c.rank}ᵉ · {c.playerName}</span>
                    <span className="flex-1">🎁 {c.giftName ?? "—"}</span>
                    <span className="text-xs text-white/75">{STATUS_LABEL[c.status] ?? c.status}</span>
                    {c.status === "confirmed" ? (
                      <button type="button" disabled={busy} onClick={() => act("handover", { claimId: c.id })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold">
                        Marquer remis
                      </button>
                    ) : null}
                  </li>
                ))}
            </ul>
          ) : null}
        </Section>

        {/* Paramètres */}
        <Section title="Règles de cette partie">
          <ul className="space-y-2 text-base text-white/85">
            <li>⏱ {g.timeLimitSec} secondes par question</li>
            <li>
              ⚡ Rapide ≤ {g.speedRules.t1} s → ×{g.speedRules.m1} · Moyen ≤ {g.speedRules.t2} s → ×{g.speedRules.m2} · Lent ≤ {g.speedRules.t3} s → ×{g.speedRules.m3} · Après → ×{g.speedRules.mDefault}
            </li>
            <li>🎯 Points de base : {g.basePoints}</li>
            <li>📜 Défis du parchemin : {g.scrollCount} (bonus +{g.scrollBonus})</li>
            <li>📖 Périmètre : {Object.keys(g.scope).join(", ")}</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
