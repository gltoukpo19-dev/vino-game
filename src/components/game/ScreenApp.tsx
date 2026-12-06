"use client";

import { useState } from "react";
import { Backdrop } from "@/components/Backdrop";
import { LogoMark } from "@/components/Logo";
import { AvatarBadge } from "@/components/Symbols";
import { AudioSettings } from "@/components/AudioSettings";
import { Hourglass } from "@/components/Hourglass";
import { Podium } from "@/components/Podium";
import { Confetti } from "@/components/Confetti";
import { COLLECTIVE_MESSAGE, MINISTRY_NAME, WINNER_MESSAGE } from "@/lib/constants";
import { AuthorCredit } from "@/components/Credit";
import { useGame, useGameAudio, type GameState, type PlayerLite } from "@/lib/use-game";

const LETTERS = ["A", "B", "C", "D"];
const OPTION_CLASS = ["answer-a", "answer-b", "answer-c", "answer-d"];
const fmt = (n: number) => n.toLocaleString("fr-FR");
const REVEAL_SECONDS = 12;

function Splash({ text }: { text: string }) {
  return (
    <main className="relative grid min-h-dvh place-items-center">
      <Backdrop />
      <div className="text-center">
        <LogoMark size={140} className="mx-auto pop-in" />
        <p className="mt-6 font-display text-3xl text-[#ffe08a]">{text}</p>
      </div>
    </main>
  );
}

/** Classement général, mis à jour après chaque question. */
function Ranking({ players, limit = 10 }: { players: PlayerLite[]; limit?: number }) {
  const list = [...players].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || b.score - a.score).slice(0, limit);
  return (
    <aside className="glass flex h-full flex-col rounded-3xl p-5">
      <h2 className="font-display text-2xl font-bold text-[#ffe08a]">Classement général</h2>
      <ol className="mt-4 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
        {list.map((p) => (
          <li
            key={p.id}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${
              (p.rank ?? 99) <= 3 ? "bg-[#f5c542]/15 ring-1 ring-[#f5c542]/40" : "bg-white/5"
            }`}
          >
            <span className="w-9 text-center font-display text-2xl font-black text-[#ffe08a]">{p.rank ?? "—"}</span>
            <AvatarBadge kind={p.avatar} size={44} ring="none" />
            <span className="min-w-0 flex-1 truncate text-xl font-bold">{p.name}</span>
            <span className="text-xl font-extrabold tabular-nums">{fmt(p.score)}</span>
          </li>
        ))}
        {list.length === 0 ? <li className="text-white/60">En attente des joueurs…</li> : null}
      </ol>
    </aside>
  );
}

function ScreenLobby({ state, origin }: { state: GameState; origin: string }) {
  return (
    <section className="grid flex-1 gap-8 lg:grid-cols-[1fr_1.4fr]">
      <div className="flex flex-col justify-center text-center lg:text-left">
        <p className="font-display text-xl tracking-[0.25em] text-[#ffe08a]">SALLE D&apos;ATTENTE</p>
        <h1 className="gold-text mt-3 font-display text-[clamp(3rem,7vw,6.5rem)] font-black leading-none">{state.game.title}</h1>
        <p className="mt-6 text-[clamp(1.2rem,2.2vw,1.9rem)] text-white/85">Entre le code sur ton téléphone pour rejoindre :</p>
        <p className="mt-4 rounded-3xl bg-black/30 px-8 py-6 text-center font-display text-[clamp(4rem,11vw,9rem)] font-black tracking-[0.12em] text-white ring-2 ring-[#f5c542]/60 shadow-[0_0_60px_rgba(245,197,66,0.25)]">
          {state.game.code.slice(0, 3)} {state.game.code.slice(3)}
        </p>
        <p className="mt-4 text-lg text-white/70">{origin}/rejoindre</p>
        <p className="mt-8 text-[clamp(1.1rem,2vw,1.6rem)] font-semibold text-[#86efac]">
          {state.onlineCount} joueur(s) connecté(s) · Lancement par l&apos;organisateur
        </p>
      </div>
      <div className="flex flex-col gap-6">
        <div className="glass rounded-3xl p-6">
          <h2 className="font-display text-2xl font-bold text-[#ffe08a]">Participants</h2>
          <div className="mt-4 grid grid-cols-3 gap-5 sm:grid-cols-4 xl:grid-cols-5">
            {state.players.map((p) => (
              <div key={p.id} className="pop-in flex flex-col items-center text-center">
                <div className="relative">
                  <AvatarBadge kind={p.avatar} size={96} ring="gold" />
                  <span className={`absolute bottom-1 right-1 h-4 w-4 rounded-full ring-2 ring-[#0a1433] ${p.online ? "bg-[#22c55e]" : "bg-white/30"}`} />
                </div>
                <span className="mt-2 w-full truncate text-xl font-bold">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass rounded-3xl p-6">
          <h2 className="font-display text-2xl font-bold text-[#ffe08a]">🎁 Objets à gagner</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {state.gifts.map((g) => (
              <div key={g.id} className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-[#050b1f]/60">
                  {g.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.imageUrl} alt={g.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-6xl">🎁</span>
                  )}
                </div>
                <p className="mt-2 text-lg font-bold leading-tight">{g.name}</p>
                <p className="text-sm text-white/70">{g.remaining} disponible(s)</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ScreenCountdown({ state, nowFn }: { state: GameState; nowFn: () => number }) {
  const elapsed = nowFn() - state.game.phaseStartedAt;
  const label = elapsed < 1000 ? "3" : elapsed < 2000 ? "2" : elapsed < 3000 ? "1" : "GO";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#050b1f]/90">
      <div key={label} className="count-pop text-center">
        {label === "GO" ? (
          <p className="gold-text font-display text-[clamp(3rem,10vw,9rem)] font-black leading-tight">QUE LE JEU COMMENCE !</p>
        ) : (
          <p className="gold-text font-display text-[clamp(12rem,45vw,30rem)] font-black leading-none">{label}</p>
        )}
      </div>
    </div>
  );
}

function ScreenQuestion({ state, nowFn }: { state: GameState; nowFn: () => number }) {
  const q = state.question!;
  const g = state.game;
  const refNow = g.phase === "paused" && g.pausedAt ? g.pausedAt : nowFn();
  const remainingMs = Math.max(0, (g.deadline ?? 0) - refNow);
  const sec = Math.ceil(remainingMs / 1000);
  const progress = Math.min(1, remainingMs / (g.timeLimitSec * 1000));
  const urgent = sec <= 5 && sec > 0;
  const names = q.participants?.map((p) => p.name).join(" · ") ?? "";

  return (
    <section className="grid flex-1 gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 rounded-full bg-black/30 px-5 py-2 ring-1 ring-white/15">
            <span className="font-display text-xl font-bold text-[#ffe08a]">
              {q.isTiebreak ? "⚔️ MANCHE DE DÉPARTAGE" : `QUESTION ${q.position + 1} / ${g.questionCount}`}
            </span>
          </div>
          <span className="rounded-full bg-[#f5c542] px-5 py-2 text-lg font-extrabold uppercase tracking-wide text-[#0a1433]">
            {q.book} {q.chapter}
          </span>
          {q.kind === "mystere" ? <span className="rounded-full bg-[#8b93ff]/40 px-4 py-2 text-lg font-bold">🔍 Verset mystère</span> : null}
          {q.isParchemin ? (
            <span className="rounded-full bg-[#fb923c]/40 px-4 py-2 text-lg font-bold">📜 Défi du parchemin · +{fmt(q.bonusPoints)}</span>
          ) : null}
          <div className="ml-auto flex items-center gap-4">
            <Hourglass progress={progress} className="h-24 w-16" />
            <span className={`font-display text-[clamp(4rem,9vw,7rem)] font-black leading-none ${urgent ? "pulse-urgent" : "text-[#ffe08a]"}`}>
              {sec}
            </span>
          </div>
        </div>

        <div className="h-4 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ef4444] via-[#f5c542] to-[#22c55e] transition-[width] duration-200"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        {q.isTiebreak ? (
          <div className="rounded-3xl bg-[#e11d48]/20 p-5 text-center ring-1 ring-[#e11d48]/50">
            <p className="text-xl font-bold">Réservée aux joueurs à égalité : {names}</p>
            <p className="text-lg text-white/80">Les autres participants assistent à la manche.</p>
          </div>
        ) : null}

        <div className="card-night flex flex-1 items-center justify-center rounded-3xl p-8 text-center">
          <p className="font-display text-[clamp(1.8rem,4.2vw,4rem)] font-bold leading-tight">{q.prompt}</p>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-5">
          {q.options.map((opt, i) => (
            <div
              key={i}
              className={`answer-card ${OPTION_CLASS[i]} flex items-center gap-5 rounded-3xl p-6 text-[clamp(1.4rem,2.8vw,2.6rem)] font-bold shadow-2xl`}
            >
              <span className="grid h-[clamp(3.5rem,6vw,5.5rem)] w-[clamp(3.5rem,6vw,5.5rem)] shrink-0 place-items-center rounded-2xl bg-white/25 font-display text-[clamp(2rem,3.5vw,3.5rem)] font-black">
                {LETTERS[i]}
              </span>
              <span className="leading-snug">{opt}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-xl font-semibold text-white/85">
          <span>
            <span className="font-display text-3xl font-black text-[#86efac]">{q.answeredCount}</span> / {Math.max(q.onlineCount, 1)} ont répondu
          </span>
          <span className="text-white/60">Réponse la plus rapide = plus de points</span>
        </div>
      </div>
      <Ranking players={state.players} limit={8} />
    </section>
  );
}

function ScreenReveal({ state, nowFn }: { state: GameState; nowFn: () => number }) {
  const q = state.question!;
  const g = state.game;
  const counts = q.counts ?? [0, 0, 0, 0];
  const total = Math.max(1, counts.reduce((a, b) => a + b, 0));
  const remaining = Math.max(0, Math.ceil((g.phaseStartedAt + REVEAL_SECONDS * 1000 - nowFn()) / 1000));
  return (
    <section className="grid flex-1 gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex items-center justify-between">
          <span className="font-display text-2xl font-bold text-[#ffe08a]">
            {q.isTiebreak ? "⚔️ CORRECTION DU DÉPARTAGE" : `CORRECTION · Question ${q.position + 1} / ${g.questionCount}`}
          </span>
          <span className="rounded-full bg-[#f5c542] px-5 py-2 text-lg font-extrabold uppercase text-[#0a1433]">
            {q.book} {q.chapter}
          </span>
        </div>
        <p className="font-display text-[clamp(1.5rem,3vw,2.6rem)] font-bold leading-snug">{q.prompt}</p>

        <div className="grid flex-1 grid-cols-2 gap-5">
          {q.options.map((opt, i) => {
            const isCorrect = i === q.correctIndex;
            const pct = Math.round(((counts[i] ?? 0) / total) * 100);
            return (
              <div
                key={i}
                className={`relative overflow-hidden rounded-3xl p-6 text-[clamp(1.3rem,2.6vw,2.4rem)] font-bold transition-all duration-500 ${
                  isCorrect
                    ? "bg-gradient-to-br from-[#4ade80] to-[#15803d] text-white ring-4 ring-[#bbf7d0] shadow-[0_0_60px_rgba(34,197,94,0.7)]"
                    : "bg-black/35 text-white/55 grayscale-[0.5]"
                }`}
              >
                <div className="relative z-10 flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/25 font-display text-3xl font-black">
                    {LETTERS[i]}
                  </span>
                  <span className="flex-1 leading-snug">{opt}</span>
                  <span className="font-display text-3xl font-black">{isCorrect ? "✔" : ""}</span>
                </div>
                <div className="relative z-10 mt-4 h-3 overflow-hidden rounded-full bg-black/30">
                  <div className="h-full rounded-full bg-white/80 transition-[width] duration-1000" style={{ width: `${pct}%` }} />
                </div>
                <p className="relative z-10 mt-1 text-right text-base font-semibold">
                  {counts[i] ?? 0} réponse(s) · {pct} %
                </p>
              </div>
            );
          })}
        </div>

        <div className="card-night rounded-3xl p-6">
          <p className="font-display text-2xl font-bold text-[#ffe08a]">📖 {q.reference}</p>
          {q.explanation ? (
            <p className="mt-3 text-xl leading-relaxed text-white/90">
              <span className="font-bold text-[#ffe08a]">💡 Petite leçon : </span>
              {q.explanation}
            </p>
          ) : null}
        </div>
        <p className="text-right text-lg text-white/70">Prochaine étape dans {remaining} s</p>
      </div>
      <Ranking players={state.players} limit={8} />
    </section>
  );
}

function ScreenPodium({ state }: { state: GameState }) {
  return (
    <section className="flex flex-1 flex-col items-center gap-8 text-center">
      <Confetti trigger={1} />
      <p className="font-display text-2xl tracking-[0.3em] text-[#ffe08a]">CÉRÉMONIE DE RÉCOMPENSES</p>
      <h1 className="gold-text font-display text-[clamp(3rem,7vw,6rem)] font-black">Félicitations !</h1>
      <Podium winners={state.winners} size="xl" />
      <div className="grid w-full max-w-6xl gap-6 md:grid-cols-2">
        <div className="glass rounded-3xl p-6 text-left">
          <p className="text-2xl leading-relaxed text-white/95">{state.collective}</p>
        </div>
        {state.finale ? (
          <div className="card-night rounded-3xl p-6 text-left">
            <p className="font-display text-xl italic leading-relaxed">« {state.finale.text} »</p>
            <p className="mt-2 font-bold text-[#ffe08a]">{state.finale.reference}</p>
            <p className="mt-3 text-lg text-white/85">{state.finale.exhortation}</p>
          </div>
        ) : null}
      </div>
      {state.distinctions.length ? (
        <div className="flex flex-wrap justify-center gap-4">
          {state.distinctions.map((d) => (
            <span key={d.playerId} className="rounded-full bg-[#f5c542]/20 px-5 py-2 text-lg font-semibold text-[#fff3c4] ring-1 ring-[#f5c542]/50">
              🏅 {d.name} — {d.title}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ScreenGifts({ state }: { state: GameState }) {
  const winner = state.giftTurn.winner;
  return (
    <section className="flex flex-1 flex-col gap-8">
      <div className="text-center">
        <p className="font-display text-2xl tracking-[0.3em] text-[#ffe08a]">REMISE DES SOUVENIRS</p>
        {winner ? (
          <p className="mt-3 text-[clamp(1.6rem,3.4vw,3rem)] font-bold">
            {state.giftTurn.rank === 1 ? WINNER_MESSAGE : `${winner.name}, choisis ton souvenir parmi les cadeaux restants.`}
          </p>
        ) : null}
      </div>
      <div className="grid flex-1 gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          {state.gifts.map((g) => (
            <div key={g.id} className={`flex flex-col overflow-hidden rounded-3xl bg-white/5 ring-1 ring-white/15 ${g.remaining === 0 ? "opacity-40 grayscale" : ""}`}>
              <div className="grid aspect-[4/3] place-items-center bg-[#050b1f]/60">
                {g.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.imageUrl} alt={g.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-7xl">🎁</span>
                )}
              </div>
              <div className="p-5">
                <p className="text-2xl font-bold leading-tight">{g.name}</p>
                <p className={`mt-2 text-lg font-bold ${g.remaining > 0 ? "text-[#86efac]" : "text-[#fca5a5]"}`}>
                  {g.remaining > 0 ? `${g.remaining} disponible(s)` : "Épuisé"}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="glass rounded-3xl p-6">
          <h2 className="font-display text-2xl font-bold text-[#ffe08a]">Podium</h2>
          <ul className="mt-4 space-y-4">
            {state.winners.map((w) => {
              const claim = state.claims.find((c) => c.playerId === w.id);
              return (
                <li key={w.id} className="flex items-center gap-4 rounded-2xl bg-white/5 p-3">
                  <AvatarBadge kind={w.avatar} size={60} ring="gold" />
                  <div className="min-w-0">
                    <p className="text-xl font-bold">
                      {w.rank}ᵉ · {w.name}
                    </p>
                    <p className="truncate text-lg text-[#ffe08a]">{claim ? `🎁 ${claim.giftName}` : "Choisit…"}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function ScreenFinished({ state }: { state: GameState }) {
  return (
    <section className="grid flex-1 gap-8 xl:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col justify-center gap-6 text-center xl:text-left">
        <p className="font-display text-2xl tracking-[0.3em] text-[#ffe08a]">PARTIE TERMINÉE</p>
        <h1 className="gold-text font-display text-[clamp(3rem,6vw,5.5rem)] font-black leading-tight">Merci à tous !</h1>
        {state.finale ? (
          <div className="card-night rounded-3xl p-8">
            <p className="font-display text-[clamp(1.4rem,2.6vw,2.2rem)] italic leading-relaxed">« {state.finale.text} »</p>
            <p className="mt-3 text-xl font-bold text-[#ffe08a]">{state.finale.reference}</p>
            <p className="mt-4 text-xl leading-relaxed text-white/90">{state.finale.exhortation}</p>
          </div>
        ) : null}
        <p className="text-xl leading-relaxed text-white/90">{COLLECTIVE_MESSAGE}</p>
        <p className="font-display text-lg tracking-[0.2em] text-white/70">{MINISTRY_NAME}</p>
        <AuthorCredit className="text-lg" />
      </div>
      <div className="flex flex-col gap-6">
        <Podium winners={state.winners} />
        <Ranking players={state.players} limit={10} />
      </div>
    </section>
  );
}

/* ============================================================
 * Écran géant (projection, TV, grand écran)
 * ============================================================ */
export function ScreenApp({ code }: { code: string }) {
  const { state, error, notFound, now } = useGame(code, null, 1000);
  useGameAudio(state, now, "screen");
  const [origin] = useState(() => (typeof window !== "undefined" ? window.location.host : ""));

  if (notFound) return <Splash text="Partie introuvable" />;
  if (!state) return <Splash text={error ?? "Connexion à la partie…"} />;

  const g = state.game;
  const phase = g.effectivePhase;
  const nowFn = () => (g.phase === "paused" && g.pausedAt ? g.pausedAt : now());

  return (
    <main className="relative flex min-h-dvh flex-col gap-6 overflow-hidden p-6 xl:p-8">
      <Backdrop />
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <LogoMark size={76} />
          <div>
            <p className="font-display text-base tracking-[0.2em] text-[#ffe08a] xl:text-lg">{MINISTRY_NAME}</p>
            <p className="gold-text font-display text-3xl font-black xl:text-4xl">VINO Game · {g.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden rounded-full bg-black/30 px-5 py-2 font-mono text-xl font-bold text-white/90 ring-1 ring-white/15 md:inline">
            Code {g.code}
          </span>
          <span className="rounded-full bg-white/10 px-4 py-2 text-lg font-semibold">👥 {state.onlineCount}</span>
          <AudioSettings />
        </div>
      </header>

      {g.phase === "paused" ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#050b1f]/80 backdrop-blur">
          <p className="font-display text-[clamp(2.5rem,7vw,6rem)] font-black text-[#ffe08a]">⏸ PARTIE SUSPENDUE</p>
        </div>
      ) : null}

      {g.phase === "lobby" ? <ScreenLobby state={state} origin={origin} /> : null}
      {phase === "countdown" ? <ScreenCountdown state={state} nowFn={nowFn} /> : null}
      {phase === "question" ? <ScreenQuestion state={state} nowFn={nowFn} /> : null}
      {phase === "reveal" ? <ScreenReveal state={state} nowFn={nowFn} /> : null}
      {g.phase === "podium" ? <ScreenPodium state={state} /> : null}
      {g.phase === "gifts" ? <ScreenGifts state={state} /> : null}
      {g.phase === "finished" ? <ScreenFinished state={state} /> : null}
    </main>
  );
}
