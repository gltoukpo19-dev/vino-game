"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "./audio";

/* ============================================================
 * Types des états renvoyés par /api/games/[code]
 * ============================================================ */
export type Phase = "lobby" | "countdown" | "question" | "reveal" | "paused" | "podium" | "gifts" | "finished";

export type PlayerLite = {
  id: number;
  name: string;
  avatar: string;
  score: number;
  rank: number | null;
  online: boolean;
};

export type GiftView = {
  id: number;
  name: string;
  description: string;
  total: number;
  remaining: number;
  imageUrl: string | null;
};

export type WinnerView = { rank: number; id: number; name: string; avatar: string; score: number };

export type GameState = {
  serverNow: number;
  game: {
    id: number;
    code: string;
    title: string;
    testament: string;
    books: string[];
    phase: Phase;
    effectivePhase: Phase;
    phaseStartedAt: number;
    pausedAt: number | null;
    deadline: number | null;
    questionIndex: number;
    questionCount: number;
    timeLimitSec: number;
    speedRules: { t1: number; m1: number; t2: number; m2: number; t3: number; m3: number; mDefault: number };
    basePoints: number;
    scrollCount: number;
    scrollBonus: number;
  };
  question: null | {
    position: number;
    kind: string;
    isParchemin: boolean;
    bonusPoints: number;
    book: string;
    chapter: number;
    prompt: string;
    options: string[];
    isTiebreak: boolean;
    participants: { id: number; name: string; avatar: string }[] | null;
    answeredCount: number;
    onlineCount: number;
    correctIndex?: number;
    reference?: string;
    explanation?: string | null;
    counts?: number[];
  };
  me: null | {
    id: number;
    name: string;
    avatar: string;
    score: number;
    rank: number | null;
    finalRank: number | null;
    answered: boolean;
    choice: number | null;
    elapsedMs: number | null;
    isParticipant: boolean;
    isCorrect: boolean | null;
    points: number | null;
    timedOut: boolean;
    encouragement: string;
  };
  meStatus: string | null;
  players: PlayerLite[];
  top3: PlayerLite[];
  takenAvatars: string[];
  onlineCount: number;
  gifts: GiftView[];
  giftTurn: { rank: number; winner: WinnerView | null };
  winners: WinnerView[];
  claims: { playerId: number; playerName: string; avatar: string; rank: number | null; giftName: string | null; status: string }[];
  distinctions: { playerId: number; name: string; avatar: string; title: string; count: number }[];
  finale: { text: string; reference: string; exhortation: string; collective: string } | null;
  collective: string;
};

/* ============================================================
 * Session locale d'un participant (reconnexion sans perte de score)
 * ============================================================ */
const SESSION_PREFIX = "vino:session:";

export type StoredSession = { token: string; playerId: number; code: string };

export function saveSession(code: string, token: string, playerId: number): void {
  localStorage.setItem(SESSION_PREFIX + code, JSON.stringify({ token, playerId, code }));
}

export function loadSession(code: string): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_PREFIX + code);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function clearSession(code: string): void {
  localStorage.removeItem(SESSION_PREFIX + code);
}

export function listSessions(): StoredSession[] {
  const out: StoredSession[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(SESSION_PREFIX)) {
      try {
        out.push(JSON.parse(localStorage.getItem(k) ?? "null") as StoredSession);
      } catch {
        /* ignorer */
      }
    }
  }
  return out.filter(Boolean);
}

/* ============================================================
 * Hook de synchronisation : polling léger + horloge serveur
 * ============================================================ */
export function useGame(code: string, token: string | null, pollMs = 1000) {
  const [state, setState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [clock, setClock] = useState(0);
  const offset = useRef(0);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const sent = Date.now();
    try {
      const res = await fetch(`/api/games/${code}`, {
        headers: token ? { "x-player-token": token } : {},
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as GameState & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Erreur de synchronisation.");
        if (res.status === 404) setNotFound(true);
        return;
      }
      const received = Date.now();
      offset.current = data.serverNow - (sent + received) / 2;
      setState(data);
      setError(null);
      setNotFound(false);
    } catch {
      setError("Connexion perdue. Reconnexion automatique…");
    } finally {
      inFlight.current = false;
    }
  }, [code, token]);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), pollMs);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [refresh, pollMs]);

  // Horloge d'affichage (rafraîchit les chronomètres ~5 fois par seconde).
  useEffect(() => {
    const id = setInterval(() => setClock((c) => c + 1), 200);
    return () => clearInterval(id);
  }, []);

  const now = useCallback(() => Date.now() + offset.current, []);
  return { state, error, notFound, now, refresh, clock };
}

/* ============================================================
 * Musique et effets sonores synchronisés avec les phases
 * ============================================================ */
export function useGameAudio(state: GameState | null, nowFn: () => number, role: "player" | "screen") {
  const ref = useRef({ state, nowFn, role });
  ref.current = { state, nowFn, role };
  const prevPhase = useRef<string | null>(null);
  const prevPos = useRef<number | null>(null);
  const lastStep = useRef(-1);
  const lastTick = useRef(-1);

  // Déverrouillage audio au premier geste de l'utilisateur.
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const run = () => {
      const { state: s, nowFn: now, role: r } = ref.current;
      if (!s) return;
      const g = s.game;
      const phase = g.phase;
      const t = now();

      if (phase !== prevPhase.current) {
        const before = prevPhase.current;
        prevPhase.current = phase;
        if (phase === "countdown") {
          lastStep.current = -1;
          audio.sfx("start");
        }
        if (phase === "question" && before === "paused") audio.startMusic("worship");
        if (phase === "reveal") {
          if (r === "player" && s.me) {
            if (s.me.timedOut) audio.sfx("timeout");
            else if (s.me.answered && s.me.isCorrect) audio.sfx("correct");
            else if (s.me.answered) audio.sfx("wrong");
            else audio.sfx("reveal");
          } else {
            audio.sfx("reveal");
          }
        }
        if (phase === "paused") audio.stopMusic();
        if (phase === "podium") {
          audio.startMusic("celebration");
          audio.sfx("victory");
          setTimeout(() => audio.sfx("applause"), 1400);
        }
        if (phase === "finished") audio.stopMusic();
      }

      if (phase === "countdown") {
        const step = Math.floor((t - g.phaseStartedAt) / 1000);
        if (step > lastStep.current && step <= 3) {
          lastStep.current = step;
          if (step < 3) audio.sfx("countdown");
          else audio.sfx("go");
        }
      }

      if (phase === "question" && s.question) {
        if (s.question.position !== prevPos.current) {
          prevPos.current = s.question.position;
          lastTick.current = -1;
          audio.sfx("question");
          audio.startMusic("worship");
        }
        if (g.deadline) {
          const left = Math.ceil((g.deadline - t) / 1000);
          const answered = r === "player" ? !!s.me?.answered : false;
          if (left >= 1 && left <= 5 && left !== lastTick.current && !answered) {
            lastTick.current = left;
            audio.sfx("tick");
          }
        }
      }
    };
    const id = setInterval(run, 200);
    return () => clearInterval(id);
  }, []);
}
