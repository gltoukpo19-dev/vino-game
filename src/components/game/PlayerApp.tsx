"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Backdrop } from "@/components/Backdrop";
import { LogoMark } from "@/components/Logo";
import { AvatarBadge } from "@/components/Symbols";
import { AudioSettings } from "@/components/AudioSettings";
import { Hourglass } from "@/components/Hourglass";
import { Podium } from "@/components/Podium";
import { Confetti } from "@/components/Confetti";
import { AuthorCredit } from "@/components/Credit";
import {
  COLLECTIVE_MESSAGE,
  CORRECT_MESSAGES,
  MINISTRY_NAME,
  MINISTRY_SHORT,
  TIMEOUT_MESSAGE,
  WINNER_MESSAGE,
  WRONG_MESSAGES,
  avatarLabel,
} from "@/lib/constants";
import { audio } from "@/lib/audio";
import {
  clearSession,
  loadSession,
  useGame,
  useGameAudio,
  type GameState,
  type StoredSession,
} from "@/lib/use-game";

const REVEAL_SECONDS = 12;
const LETTERS = ["A", "B", "C", "D"];
const OPTION_CLASS = ["answer-a", "answer-b", "answer-c", "answer-d"];

type Rules = GameState["game"]["speedRules"];

const fmt = (n: number) => n.toLocaleString("fr-FR");

function multiplierOf(elapsedMs: number, r: Rules): number {
  const s = elapsedMs / 1000;
  if (s <= r.t1) return r.m1;
  if (s <= r.t2) return r.m2;
  if (s <= r.t3) return r.m3;
  return r.mDefault;
}

/* ============================================================
 * Écrans génériques
 * ============================================================ */
function Splash({ text = "Chargement de la partie…" }: { text?: string }) {
  return (
    <main className="relative grid min-h-dvh place-items-center px-6">
      <Backdrop />
      <div className="text-center">
        <LogoMark size={96} className="mx-auto pop-in" />
        <p className="mt-6 font-display text-xl text-[#ffe08a]">
          {text}
          <span className="wait-dots">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
      </div>
    </main>
  );
}

function Message({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <main className="relative grid min-h-dvh place-items-center px-6 py-10">
      <Backdrop />
      <div className="card-night w-full max-w-lg rounded-3xl p-8 text-center">
        <LogoMark size={80} className="mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-bold text-[#ffe08a]">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-white/85">{text}</p>
        {action ? <div className="mt-6">{action}</div> : null}
        <Link href="/" className="mt-6 inline-block text-sm text-white/60 underline-offset-4 hover:underline">
          Retour à l&apos;accueil
        </Link>
      </div>
    </main>
  );
}

/* ============================================================
 * Vues par phase
 * ============================================================ */
function GiftShowcase({ state }: { state: GameState }) {
  return (
    <div className="glass rounded-3xl p-5">
      <h2 className="font-display text-xl font-bold text-[#ffe08a]">🎁 Objets à gagner</h2>
      {state.gifts.length === 0 ? (
        <p className="mt-3 text-base text-white/70">Les souvenirs du ministère seront annoncés par l&apos;organisateur.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {state.gifts.map((g) => (
            <div key={g.id} className="flex flex-col overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10">
              <div className="grid aspect-square place-items-center bg-[#050b1f]/60">
                {g.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.imageUrl} alt={g.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-5xl">🎁</span>
                )}
              </div>
              <div className="p-3">
                <p className="font-bold leading-tight">{g.name}</p>
                {g.description ? <p className="mt-1 line-clamp-2 text-xs text-white/70">{g.description}</p> : null}
                <p className={`mt-2 text-xs font-bold ${g.remaining > 0 ? "text-[#86efac]" : "text-[#fca5a5]"}`}>
                  {g.remaining > 0 ? `${g.remaining} disponible(s)` : "Épuisé"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Lobby({ state, onLeave }: { state: GameState; onLeave: () => void }) {
  const me = state.me!;
  return (
    <section className="space-y-6 pt-6">
      <div className="card-night rounded-3xl p-6 text-center sm:p-8">
        <p className="font-display text-sm tracking-[0.22em] text-[#ffe08a]">{MINISTRY_NAME}</p>
        <h1 className="gold-text mt-2 font-display text-[clamp(2rem,6vw,3.2rem)] font-black leading-tight">
          {state.game.title}
        </h1>
        <div className="mt-6 flex flex-col items-center gap-3">
          <AvatarBadge kind={me.avatar} size={104} ring="gold" />
          <p className="text-2xl font-bold">{me.name}</p>
          <p className="text-sm text-white/70">{avatarLabel(me.avatar)}</p>
        </div>
        <p className="mt-6 text-lg text-white/90">Tu es dans la salle d&apos;attente. L&apos;organisateur lancera la partie.</p>
        <p className="mt-3 font-semibold text-[#ffe08a]">
          En attente du lancement
          <span className="wait-dots">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
      </div>

      <div className="glass rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#ffe08a]">Participants</h2>
          <span className="rounded-full bg-[#22c55e]/20 px-3 py-1 text-sm font-bold text-[#86efac]">
            {state.onlineCount} connecté(s)
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
          {state.players.map((p) => (
            <div key={p.id} className="pop-in flex flex-col items-center gap-1 text-center">
              <div className="relative">
                <AvatarBadge kind={p.avatar} size={60} ring={p.id === me.id ? "gold" : "none"} />
                <span
                  className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-[#0a1433] ${p.online ? "bg-[#22c55e]" : "bg-white/30"}`}
                />
              </div>
              <span className="w-full truncate text-sm font-semibold">{p.name}</span>
            </div>
          ))}
        </div>
      </div>

      <GiftShowcase state={state} />

      <div className="glass rounded-3xl p-5 text-center">
        <p className="text-base leading-relaxed text-white/85">{COLLECTIVE_MESSAGE}</p>
      </div>

      <button
        type="button"
        onClick={onLeave}
        className="w-full rounded-2xl border border-white/20 py-3 text-base font-semibold text-white/80 hover:bg-white/10"
      >
        Quitter la partie
      </button>
    </section>
  );
}

function Countdown({ state, nowFn }: { state: GameState; nowFn: () => number }) {
  const elapsed = nowFn() - state.game.phaseStartedAt;
  const label = elapsed < 1000 ? "3" : elapsed < 2000 ? "2" : elapsed < 3000 ? "1" : "GO";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#050b1f]/90 px-6 backdrop-blur-sm">
      <div key={label} className="count-pop text-center">
        {label === "GO" ? (
          <p className="gold-text font-display text-[clamp(2.4rem,9vw,5rem)] font-black leading-tight">
            QUE LE JEU COMMENCE !
          </p>
        ) : (
          <p className="gold-text font-display text-[clamp(8rem,38vw,16rem)] font-black leading-none">{label}</p>
        )}
      </div>
    </div>
  );
}

function MiniBoard({ state }: { state: GameState }) {
  const me = state.me!;
  return (
    <div className="glass rounded-2xl p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-bold text-[#ffe08a]">🏆 Top 3</span>
        <span className="font-semibold">
          Toi : <span className="text-[#ffe08a]">{me.rank ?? "—"}ᵉ</span> · {fmt(me.score)} pts
        </span>
      </div>
      <ol className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
        {state.top3.map((p) => (
          <li key={p.id} className="flex flex-col items-center rounded-xl bg-white/5 px-2 py-2">
            <AvatarBadge kind={p.avatar} size={34} ring="none" />
            <span className="mt-1 w-full truncate font-semibold">{p.name}</span>
            <span className="text-xs text-white/70">{fmt(p.score)} pts</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function QuestionView({
  state,
  nowFn,
  pendingChoice,
  onAnswer,
}: {
  state: GameState;
  nowFn: () => number;
  pendingChoice: number | null;
  onAnswer: (choice: number) => void;
}) {
  const q = state.question!;
  const me = state.me!;
  const g = state.game;
  const refNow = g.pausedAt && g.phase === "paused" ? g.pausedAt : nowFn();
  const remainingMs = Math.max(0, (g.deadline ?? 0) - refNow);
  const sec = Math.ceil(remainingMs / 1000);
  const progress = Math.min(1, remainingMs / (g.timeLimitSec * 1000));
  const answered = me.answered || pendingChoice !== null;
  const chosen = pendingChoice ?? me.choice;
  const open = g.phase === "question" && remainingMs > 0;
  const canAnswer = open && !answered && me.isParticipant && !(g.phase === "paused");
  const urgent = sec <= 5 && sec > 0 && !answered;
  const names = q.participants?.map((p) => p.name).join(", ") ?? "";

  return (
    <section className="space-y-4 pt-4">
      <div className="flex items-center justify-between text-sm font-semibold text-white/80">
        <span>
          {q.isTiebreak ? "⚔️ Manche de départage" : `Question ${q.position + 1} / ${g.questionCount}`}
        </span>
        <span>
          🏅 {me.rank ? `${me.rank}ᵉ` : "—"} · {fmt(me.score)} pts
        </span>
      </div>

      <div className="glass flex items-center gap-4 rounded-3xl p-4">
        <Hourglass progress={progress} className="h-20 w-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between">
            <span className={`font-display text-5xl font-black ${urgent ? "pulse-urgent" : "text-[#ffe08a]"}`}>{sec}</span>
            <span className="text-sm text-white/70">secondes</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ef4444] via-[#f5c542] to-[#22c55e] transition-[width] duration-200"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="card-night rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#f5c542] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0a1433]">
            {q.book} {q.chapter}
          </span>
          {q.kind === "mystere" ? (
            <span className="rounded-full bg-[#8b93ff]/30 px-3 py-1 text-xs font-bold">🔍 Verset mystère</span>
          ) : null}
          {q.isParchemin ? (
            <span className="rounded-full bg-[#fb923c]/30 px-3 py-1 text-xs font-bold">
              📜 Défi du parchemin · +{fmt(q.bonusPoints)} pts
            </span>
          ) : null}
        </div>
        <p className="mt-4 font-display text-[clamp(1.3rem,4vw,2.2rem)] font-bold leading-snug">{q.prompt}</p>
      </div>

      {!me.isParticipant ? (
        <div className="glass rounded-3xl p-6 text-center">
          <p className="text-lg font-semibold">Manche réservée aux joueurs à égalité : {names}.</p>
          <p className="mt-2 text-white/75">Tu peux assister à cette manche, sans pouvoir influencer le résultat.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {q.options.map((opt, i) => {
            const isChosen = chosen === i;
            const dim = answered && !isChosen;
            return (
              <button
                key={i}
                type="button"
                disabled={!canAnswer}
                onClick={() => onAnswer(i)}
                aria-pressed={isChosen}
                className={`answer-card ${OPTION_CLASS[i]} flex min-h-[14vh] items-center gap-4 rounded-3xl p-5 text-left text-[clamp(1.05rem,3.2vw,1.5rem)] font-bold shadow-xl ${
                  isChosen ? "scale-[1.02] ring-4 ring-white" : ""
                } ${dim ? "answer-dim" : ""}`}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/25 font-display text-2xl font-black">
                  {LETTERS[i]}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {answered && me.isParticipant ? (
        <div className="rounded-2xl bg-white/10 p-4 text-center text-base font-semibold">
          ✔ Réponse enregistrée. Elle ne peut plus être modifiée.
          <span className="mt-1 block text-sm font-normal text-white/70">
            {q.answeredCount} / {Math.max(q.onlineCount, 1)} joueur(s) ont répondu
          </span>
        </div>
      ) : null}

      {!answered && me.isParticipant && remainingMs <= 0 ? (
        <p className="text-center text-lg font-bold text-[#fca5a5]">{TIMEOUT_MESSAGE}</p>
      ) : null}

      <MiniBoard state={state} />
    </section>
  );
}

function RevealView({ state, nowFn }: { state: GameState; nowFn: () => number }) {
  const q = state.question!;
  const me = state.me!;
  const g = state.game;
  const spectator = !me.isParticipant;
  const tone = spectator ? "neutral" : me.timedOut ? "timeout" : me.isCorrect ? "correct" : "wrong";
  const toneClass = { correct: "screen-correct", wrong: "screen-wrong", timeout: "screen-timeout", neutral: "vino-bg" }[tone];
  const bonus = q.isParchemin ? q.bonusPoints : 0;
  const mult = me.elapsedMs !== null ? multiplierOf(me.elapsedMs, g.speedRules) : null;
  const remaining = Math.max(0, Math.ceil((g.phaseStartedAt + REVEAL_SECONDS * 1000 - nowFn()) / 1000));
  const pick = (list: string[], seed: number) => list[Math.abs(seed) % list.length];
  const counts = q.counts ?? [0, 0, 0, 0];

  return (
    <section className={`fixed inset-0 z-40 overflow-y-auto ${toneClass} flash-in`}>
      <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-5 px-5 pb-10 pt-8">
        <div className="text-center">
          <div className="pop-in mx-auto grid h-24 w-24 place-items-center rounded-full bg-white/15 text-6xl ring-4 ring-white/40">
            {tone === "correct" ? "✔" : tone === "wrong" ? "✖" : tone === "timeout" ? "⏰" : "📖"}
          </div>
          <h1 className="mt-4 font-display text-[clamp(2.2rem,7vw,3.6rem)] font-black leading-tight text-white drop-shadow-lg">
            {spectator
              ? "Manche de départage"
              : tone === "correct"
                ? "Bonne réponse !"
                : tone === "wrong"
                  ? "Mauvaise réponse"
                  : "Temps écoulé"}
          </h1>
          {tone === "correct" && me.points !== null ? (
            <p className="mt-2 font-display text-[clamp(1.8rem,5vw,2.6rem)] font-black text-[#fff3c4]">
              +{fmt(me.points)} pts{" "}
              {mult !== null && !q.isTiebreak ? (
                <span className="text-xl">
                  (×{mult}
                  {bonus ? ` + ${fmt(bonus)} parchemin` : ""})
                </span>
              ) : null}
            </p>
          ) : null}
          <p className="mx-auto mt-3 max-w-xl text-lg leading-relaxed text-white/95">
            {spectator
              ? "Tu assistes à cette manche : le classement se décide entre les joueurs concernés."
              : tone === "correct"
                ? pick(CORRECT_MESSAGES, me.id)
                : tone === "wrong"
                  ? pick(WRONG_MESSAGES, me.id)
                  : tone === "timeout"
                    ? TIMEOUT_MESSAGE
                    : ""}
          </p>
          {!spectator && me.encouragement ? (
            <p className="mx-auto mt-3 max-w-xl text-base italic text-white/85">« {me.encouragement} »</p>
          ) : null}
        </div>

        <div className="rounded-3xl bg-[#052e16]/55 p-5 ring-2 ring-[#22c55e]/70 sm:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#bbf7d0]">Bonne réponse</p>
          <p className="mt-2 text-[clamp(1.2rem,3.4vw,1.6rem)] font-bold leading-snug">
            {LETTERS[q.correctIndex ?? 0]}. {q.options[q.correctIndex ?? 0]}
          </p>
          <p className="mt-4 font-display text-lg font-bold text-[#ffe08a]">📖 Référence : {q.reference}</p>
          {q.explanation ? (
            <div className="mt-4 rounded-2xl bg-black/30 p-4 text-base leading-relaxed">
              <span className="font-bold text-[#ffe08a]">💡 Petite leçon : </span>
              {q.explanation}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {q.options.map((opt, i) => {
            const isCorrect = i === q.correctIndex;
            const isMine = me.choice === i;
            return (
              <div
                key={i}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-base ${
                  isCorrect ? "bg-[#16a34a] font-bold" : isMine ? "bg-[#dc2626]/80" : "bg-black/25 text-white/80"
                }`}
              >
                <span className="font-display text-lg font-black">{LETTERS[i]}</span>
                <span className="flex-1 leading-snug">{opt}</span>
                <span className="text-sm opacity-90">{counts[i] ?? 0}</span>
              </div>
            );
          })}
        </div>

        <MiniBoard state={state} />

        <p className="text-center text-sm text-white/80">Prochaine étape dans {remaining} s</p>
      </div>
    </section>
  );
}

function Distinctions({ state }: { state: GameState }) {
  if (state.distinctions.length === 0) return null;
  return (
    <div className="glass rounded-3xl p-5 text-left">
      <h3 className="font-display text-xl font-bold text-[#ffe08a]">🏅 Distinctions bibliques</h3>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {state.distinctions.map((d) => (
          <li key={d.playerId} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
            <AvatarBadge kind={d.avatar} size={44} ring="none" />
            <div>
              <p className="font-bold">{d.name}</p>
              <p className="text-sm text-[#ffe08a]">{d.title}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FinaleVerse({ state }: { state: GameState }) {
  if (!state.finale) return null;
  return (
    <div className="card-night rounded-3xl p-6 text-center">
      <p className="font-display text-sm tracking-[0.25em] text-[#ffe08a]">MESSAGE SPIRITUEL</p>
      <p className="mt-3 font-display text-xl italic leading-relaxed sm:text-2xl">« {state.finale.text} »</p>
      <p className="mt-2 font-bold text-[#ffe08a]">{state.finale.reference}</p>
      <p className="mt-4 text-base leading-relaxed text-white/85">{state.finale.exhortation}</p>
    </div>
  );
}

function PodiumView({ state }: { state: GameState }) {
  const me = state.me!;
  const onPodium = me.finalRank !== null && me.finalRank <= 3;
  return (
    <section className="space-y-6 pt-6 text-center">
      <Confetti trigger={1} />
      <p className="font-display text-sm tracking-[0.3em] text-[#ffe08a]">CÉRÉMONIE DE RÉCOMPENSES</p>
      <h1 className="gold-text font-display text-[clamp(2.2rem,7vw,3.6rem)] font-black">Podium VINO Game</h1>
      <Podium winners={state.winners} />
      <p className="text-xl font-bold">
        {onPodium
          ? `Félicitations ${me.name} ! Tu es ${me.finalRank === 1 ? "le" : "le"} ${me.finalRank}${me.finalRank === 1 ? "ᵉʳ" : "ᵉ"} du classement !`
          : `Ton classement final : ${me.finalRank ?? me.rank ?? "—"}ᵉ avec ${fmt(me.score)} pts`}
      </p>
      <Distinctions state={state} />
      <div className="glass rounded-3xl p-6">
        <p className="text-lg leading-relaxed text-white/90">{state.collective}</p>
      </div>
      <FinaleVerse state={state} />
      <p className="text-sm text-white/70">La remise des souvenirs va bientôt commencer…</p>
    </section>
  );
}

function GiftsView({
  state,
  code,
  token,
  onDone,
  onError,
}: {
  state: GameState;
  code: string;
  token: string;
  onDone: () => void;
  onError: (msg: string) => void;
}) {
  const me = state.me!;
  const turnRank = state.giftTurn.rank;
  const winner = state.giftTurn.winner;
  const isMyTurn = me.finalRank !== null && me.finalRank === turnRank;
  const myClaim = state.claims.find((c) => c.playerId === me.id);
  const hasLeft = state.gifts.some((g) => g.remaining > 0);
  const [busy, setBusy] = useState(false);
  const alreadyConfirmed = myClaim && myClaim.status !== "selected";

  const post = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/games/${code}/gift`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-player-token": token },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) onError(data.error ?? "Action impossible.");
      else onDone();
      return res.ok;
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-6 pt-6 text-center">
      <Confetti trigger={1} />
      <p className="font-display text-sm tracking-[0.3em] text-[#ffe08a]">REMISE DES SOUVENIRS</p>
      <Podium winners={state.winners} />

      {isMyTurn && !alreadyConfirmed ? (
        <div className="card-night rounded-3xl p-6 text-left">
          <p className="font-display text-xl font-bold leading-relaxed text-[#fff3c4]">
            {turnRank === 1 ? WINNER_MESSAGE : `Félicitations ! Tu fais partie du podium : choisis ton souvenir parmi les cadeaux restants.`}
          </p>
          <p className="mt-2 text-base text-white/80">
            {myClaim ? `Ton choix : ${myClaim.giftName}. Confirme-le pour valider.` : "Touche un objet pour le choisir."}
          </p>
        </div>
      ) : alreadyConfirmed ? (
        <div className="card-night rounded-3xl p-6">
          <p className="text-lg text-white/85">Ton souvenir est choisi :</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#ffe08a]">🎁 {myClaim?.giftName ?? "Aucun cadeau"}</p>
          <p className="mt-2 text-base text-white/75">Le ministère te le remettra. Patiente pendant que les autres gagnants choisissent.</p>
        </div>
      ) : (
        <div className="glass rounded-3xl p-6">
          <p className="text-lg text-white/90">
            Au tour de <span className="font-bold text-[#ffe08a]">{winner?.name ?? "…"}</span>
            {winner ? ` (${turnRank}ᵉ du classement)` : ""} de choisir son souvenir.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 text-left sm:grid-cols-3">
        {state.gifts.map((g) => {
          const mine = myClaim?.giftName === g.name && myClaim.status === "selected";
          const selectable = isMyTurn && !alreadyConfirmed && g.remaining > 0 && !busy;
          return (
            <button
              key={g.id}
              type="button"
              disabled={!selectable}
              onClick={() => post({ action: "select", giftId: g.id })}
              className={`answer-card flex flex-col overflow-hidden rounded-3xl bg-white/5 text-left ring-1 ring-white/15 ${
                mine ? "scale-[1.02] ring-4 ring-[#f5c542]" : ""
              } ${g.remaining === 0 ? "opacity-45 grayscale" : ""}`}
            >
              <div className="grid aspect-[4/3] place-items-center bg-[#050b1f]/60">
                {g.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.imageUrl} alt={g.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-6xl">🎁</span>
                )}
              </div>
              <div className="p-4">
                <p className="text-lg font-bold leading-tight">{g.name}</p>
                {g.description ? <p className="mt-1 line-clamp-2 text-sm text-white/70">{g.description}</p> : null}
                <p className={`mt-2 text-sm font-bold ${g.remaining > 0 ? "text-[#86efac]" : "text-[#fca5a5]"}`}>
                  {g.remaining > 0 ? `${g.remaining} disponible(s)` : "Épuisé"}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {isMyTurn && !alreadyConfirmed ? (
        myClaim?.status === "selected" ? (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (await post({ action: "confirm" })) audio.sfx("gift");
            }}
            className="btn-gold w-full rounded-2xl py-5 text-xl font-extrabold uppercase tracking-wide disabled:opacity-50"
          >
            Confirmer mon choix
          </button>
        ) : !hasLeft ? (
          <div className="space-y-3">
            <p className="text-base text-white/80">Il ne reste plus de souvenir disponible.</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => post({ action: "confirm" })}
              className="btn-royal w-full rounded-2xl py-4 text-lg font-bold"
            >
              Continuer
            </button>
          </div>
        ) : null
      ) : null}

      {state.claims.filter((c) => c.status !== "selected").length > 0 ? (
        <div className="glass rounded-3xl p-5 text-left">
          <p className="font-display text-lg font-bold text-[#ffe08a]">Souvenirs déjà choisis</p>
          <ul className="mt-2 space-y-1 text-base">
            {state.claims
              .filter((c) => c.status !== "selected")
              .map((c) => (
                <li key={c.playerId}>
                  <span className="font-semibold">{c.playerName}</span> → {c.giftName}
                </li>
              ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function FinishedView({ state }: { state: GameState }) {
  const me = state.me!;
  const myClaim = state.claims.find((c) => c.playerId === me.id);
  return (
    <section className="space-y-6 pt-6 text-center">
      <p className="font-display text-sm tracking-[0.3em] text-[#ffe08a]">PARTIE TERMINÉE</p>
      <h1 className="gold-text font-display text-[clamp(2.2rem,7vw,3.4rem)] font-black">Merci pour ta participation !</h1>
      <Podium winners={state.winners} />
      <div className="glass rounded-3xl p-6">
        <p className="text-lg">
          Ton score final : <span className="font-bold text-[#ffe08a]">{fmt(me.score)} pts</span> · Classement :{" "}
          <span className="font-bold text-[#ffe08a]">{me.finalRank ?? me.rank ?? "—"}ᵉ</span>
        </p>
        {myClaim ? (
          <p className="mt-3 text-base text-white/85">
            🎁 Ton souvenir : <span className="font-bold">{myClaim.giftName}</span>
            {myClaim.status === "handed_over" ? " — remis ✔" : " — à récupérer auprès du ministère"}
          </p>
        ) : null}
      </div>
      <Distinctions state={state} />
      <FinaleVerse state={state} />
      <div className="glass rounded-3xl p-6">
        <p className="text-base leading-relaxed text-white/90">{state.collective}</p>
      </div>
      <AuthorCredit className="text-sm" />
      <Link href="/" className="btn-gold inline-block w-full rounded-2xl py-4 text-lg font-extrabold uppercase">
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}

/* ============================================================
 * Application participant
 * ============================================================ */
export function PlayerApp({ code }: { code: string }) {
  const router = useRouter();
  const [session, setSession] = useState<StoredSession | null | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, setPending] = useState<{ pos: number; choice: number } | null>(null);

  useEffect(() => {
    setSession(loadSession(code) ?? null);
  }, [code]);

  const token = session?.token ?? null;
  const { state, error, notFound, now, refresh } = useGame(code, token, 1000);
  useGameAudio(state, now, "player");

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(id);
  }, [toast]);

  if (session === undefined) return <Splash />;
  if (session === null) {
    return (
      <Message
        title="Pas encore inscrit"
        text="Pour participer à cette partie, entre d'abord ton nom et choisis ton icône biblique."
        action={
          <Link href={`/rejoindre?code=${code}`} className="btn-gold inline-block rounded-2xl px-8 py-4 text-lg font-extrabold uppercase">
            Rejoindre la partie
          </Link>
        }
      />
    );
  }
  if (notFound) {
    return <Message title="Partie introuvable" text="Ce code ne correspond à aucune partie en cours. Vérifie le code auprès de l'organisateur." />;
  }
  if (!state) return error ? <Splash text={error} /> : <Splash />;

  if (state.meStatus !== "active" || !state.me) {
    const removed = state.meStatus === "kicked";
    return (
      <Message
        title={removed ? "Retiré de la partie" : "Ta place n'est plus disponible"}
        text={
          removed
            ? "L'organisateur t'a retiré de cette partie."
            : "Tu as quitté la partie ou ta session n'est plus valide. Tu peux rejoindre à nouveau la salle d'attente si elle est ouverte."
        }
        action={
          <button
            type="button"
            onClick={() => {
              clearSession(code);
              router.push(`/rejoindre?code=${code}`);
            }}
            className="btn-gold rounded-2xl px-8 py-4 text-lg font-extrabold uppercase"
          >
            Rejoindre à nouveau
          </button>
        }
      />
    );
  }

  const g = state.game;
  const phase = g.effectivePhase;
  const nowFn = () => (g.phase === "paused" && g.pausedAt ? g.pausedAt : now());
  const pendingChoice = pending && state.question && pending.pos === state.question.position ? pending.choice : null;

  const onAnswer = async (choice: number) => {
    if (!token || !state.question) return;
    audio.unlock();
    audio.sfx("select");
    setPending({ pos: state.question.position, choice });
    try {
      const res = await fetch(`/api/games/${code}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-player-token": token },
        body: JSON.stringify({ choice }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setToast(data.error ?? "Réponse non enregistrée.");
        setPending(null);
      }
      void refresh();
    } catch {
      setToast("Connexion interrompue : ta réponse n'a pas pu être envoyée.");
      setPending(null);
    }
  };

  const onLeave = async () => {
    if (!token) return;
    if (!window.confirm("Quitter la partie ? Ta place sera libérée.")) return;
    await fetch(`/api/games/${code}/leave`, { method: "POST", headers: { "x-player-token": token } });
    clearSession(code);
    router.push("/");
  };

  return (
    <main className="relative min-h-dvh pb-10">
      <Backdrop />
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-[#0a1433]/85 px-4 py-3 ring-1 ring-white/10 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark size={40} />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-none text-[#ffe08a]">VINO Game</p>
            <p className="truncate text-[10px] tracking-[0.18em] text-white/60">{MINISTRY_SHORT}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-white/10 px-3 py-1.5 font-mono text-sm font-bold sm:inline">{code}</span>
          <span className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3">
            <AvatarBadge kind={state.me.avatar} size={30} ring="none" />
            <span className="max-w-[7rem] truncate text-sm font-bold">{state.me.name}</span>
          </span>
          <AudioSettings />
        </div>
      </header>

      {error ? (
        <div className="bg-[#f59e0b]/20 px-4 py-2 text-center text-sm font-semibold text-[#fde68a]">{error}</div>
      ) : null}
      {toast ? (
        <div className="fixed inset-x-4 top-20 z-[70] mx-auto max-w-md rounded-2xl bg-[#dc2626] px-5 py-3 text-center font-semibold shadow-2xl">
          {toast}
        </div>
      ) : null}
      {g.phase === "paused" ? (
        <div className="sticky top-[68px] z-20 mx-auto mt-2 max-w-md rounded-2xl bg-[#1e4fd8] px-4 py-3 text-center font-bold shadow-xl">
          ⏸ Partie suspendue : l&apos;organisateur va reprendre dans un instant.
        </div>
      ) : null}

      <div className="relative z-10 mx-auto max-w-3xl px-4">
        {g.phase === "lobby" ? <Lobby state={state} onLeave={onLeave} /> : null}
        {phase === "countdown" ? <Countdown state={state} nowFn={nowFn} /> : null}
        {phase === "question" ? (
          <QuestionView state={state} nowFn={nowFn} pendingChoice={pendingChoice} onAnswer={onAnswer} />
        ) : null}
        {phase === "reveal" ? <RevealView state={state} nowFn={nowFn} /> : null}
        {g.phase === "podium" ? <PodiumView state={state} /> : null}
        {g.phase === "gifts" && token ? (
          <GiftsView
            state={state}
            code={code}
            token={token}
            onDone={() => void refresh()}
            onError={(m) => setToast(m)}
          />
        ) : null}
        {g.phase === "finished" ? <FinishedView state={state} /> : null}
      </div>
    </main>
  );
}
