"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Backdrop } from "@/components/Backdrop";
import { LogoMark } from "@/components/Logo";
import { AvatarBadge } from "@/components/Symbols";
import { AVATARS, MINISTRY_NAME } from "@/lib/constants";
import { audio } from "@/lib/audio";
import { loadSession, saveSession, type GameState } from "@/lib/use-game";

type Preview = {
  phase: string;
  title: string;
  players: { id: number; name: string; avatar: string }[];
  takenAvatars: string[];
  meStatus: string | null;
};

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [checking, setChecking] = useState(false);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const available = useMemo(
    () => AVATARS.filter((a) => !(preview?.takenAvatars ?? []).includes(a.key)),
    [preview],
  );

  const checkCode = async (value: string) => {
    if (!/^\d{6}$/.test(value)) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${value}`, { cache: "no-store" });
      const data = (await res.json()) as GameState & { error?: string };
      if (!res.ok) {
        setPreview(null);
        setError(data.error ?? "Code introuvable.");
        return;
      }
      const existing = loadSession(value);
      if (existing && data.meStatus === "active") {
        router.replace(`/jeu/${value}`);
        return;
      }
      setPreview({
        phase: data.game.phase,
        title: data.game.title,
        players: data.players,
        takenAvatars: data.takenAvatars,
        meStatus: data.meStatus,
      });
    } catch {
      setError("Impossible de vérifier le code. Vérifie ta connexion.");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("code")?.replace(/\D/g, "").slice(0, 6) ?? "";
    if (initial) {
      setCode(initial);
      void checkCode(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    audio.unlock();
    void checkCode(code);
  };

  const onJoin = async (e: FormEvent) => {
    e.preventDefault();
    audio.unlock();
    if (!avatar) return setError("Choisis ton icône biblique.");
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/games/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, avatar }),
      });
      const data = (await res.json()) as { token?: string; playerId?: number; error?: string };
      if (!res.ok || !data.token || !data.playerId) {
        setError(data.error ?? "Impossible de rejoindre la partie.");
        if (res.status === 409) void checkCode(code);
        return;
      }
      saveSession(code, data.token, data.playerId);
      router.push(`/jeu/${code}`);
    } catch {
      setError("Connexion interrompue. Réessaie.");
    } finally {
      setSubmitting(false);
    }
  };

  const canJoin = preview?.phase === "lobby";

  return (
    <main className="relative min-h-dvh px-5 pb-12 pt-6">
      <Backdrop />
      <nav className="mx-auto flex max-w-3xl items-center justify-between">
        <Link href="/" className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/20 hover:bg-white/20">
          ← Accueil
        </Link>
        <span className="font-display text-sm font-semibold tracking-[0.2em] text-[#ffe08a]">VINO Game</span>
      </nav>

      <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center text-center">
        <LogoMark size={96} />
        <p className="mt-3 font-display text-[11px] font-semibold tracking-[0.28em] text-[#ffe08a] sm:text-xs">{MINISTRY_NAME}</p>
        <h1 className="gold-text mt-2 font-display text-[clamp(2.4rem,7vw,4rem)] font-black">Rejoindre la partie</h1>
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-6">
        {/* Étape 1 : code */}
        <form onSubmit={onCodeSubmit} className="card-night rounded-3xl p-6 sm:p-8">
          <label htmlFor="code" className="block font-display text-xl font-bold text-[#ffe08a]">
            1. Code de la partie
          </label>
          <div className="mt-4 flex gap-3">
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(v);
                setPreview(null);
              }}
              placeholder="000000"
              className="min-w-0 flex-1 rounded-2xl border-2 border-white/15 bg-[#050b1f]/70 px-4 py-4 text-center font-display text-[clamp(1.8rem,6vw,2.5rem)] font-bold tracking-[0.3em] placeholder:text-white/25 focus:border-[#f5c542] focus:outline-none"
            />
            <button
              type="submit"
              disabled={code.length !== 6 || checking}
              className="btn-gold rounded-2xl px-6 text-base font-extrabold uppercase disabled:opacity-50"
            >
              {checking ? "…" : "Vérifier"}
            </button>
          </div>
          {preview ? (
            <p className="mt-4 text-base text-white/85">
              Partie <span className="font-bold text-[#ffe08a]">{preview.title}</span> —{" "}
              {canJoin ? (
                <span className="text-[#86efac]">salle d&apos;attente ouverte ✔</span>
              ) : (
                <span className="text-[#fca5a5]">la partie a déjà commencé</span>
              )}
            </p>
          ) : null}
        </form>

        {/* Étape 2 : profil */}
        {preview && canJoin ? (
          <form onSubmit={onJoin} className="card-night space-y-7 rounded-3xl p-6 sm:p-8">
            <div>
              <label htmlFor="name" className="block font-display text-xl font-bold text-[#ffe08a]">
                2. Ton nom ou prénom
              </label>
              <input
                id="name"
                value={name}
                maxLength={24}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Grace"
                autoComplete="given-name"
                className="mt-4 w-full rounded-2xl border-2 border-white/15 bg-[#050b1f]/70 px-4 py-4 text-[clamp(1.2rem,3vw,1.6rem)] font-semibold placeholder:text-white/30 focus:border-[#f5c542] focus:outline-none"
              />
            </div>

            <div>
              <p className="font-display text-xl font-bold text-[#ffe08a]">3. Choisis ton icône biblique</p>
              <p className="mt-1 text-sm text-white/65">Les icônes déjà choisies par d&apos;autres joueurs n&apos;apparaissent plus.</p>
              {available.length === 0 ? (
                <p className="mt-4 text-base text-[#fca5a5]">Toutes les icônes sont prises. Demande à l&apos;organisateur d&apos;ouvrir une nouvelle partie.</p>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {available.map((a) => {
                    const selected = avatar === a.key;
                    return (
                      <button
                        key={a.key}
                        type="button"
                        onClick={() => setAvatar(a.key)}
                        aria-pressed={selected}
                        className={`flex flex-col items-center gap-2 rounded-2xl p-3 text-center transition ${
                          selected ? "bg-[#f5c542]/20 ring-2 ring-[#f5c542]" : "bg-white/5 ring-1 ring-white/10 hover:bg-white/10"
                        }`}
                      >
                        <AvatarBadge kind={a.key} size={68} ring={selected ? "gold" : "none"} />
                        <span className="text-xs font-semibold leading-tight text-white/90 sm:text-sm">{a.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {error ? <p className="rounded-xl bg-red-500/15 p-3 text-center text-base font-semibold text-[#fecaca]">{error}</p> : null}

            <button
              type="submit"
              disabled={submitting || !name.trim() || !avatar}
              className="btn-gold w-full rounded-2xl py-5 text-xl font-extrabold uppercase tracking-wide disabled:opacity-50"
            >
              {submitting ? "Connexion…" : "Entrer dans la salle d'attente"}
            </button>
          </form>
        ) : null}

        {preview && !canJoin ? (
          <div className="glass rounded-3xl p-6 text-center">
            <p className="text-lg">La partie a déjà commencé. Demande à l&apos;organisateur le code de la prochaine partie.</p>
          </div>
        ) : null}

        {!preview && error ? (
          <p className="rounded-xl bg-red-500/15 p-4 text-center text-base font-semibold text-[#fecaca]">{error}</p>
        ) : null}

        {preview && preview.players.length > 0 ? (
          <div className="glass rounded-3xl p-6">
            <p className="font-display text-lg font-bold text-[#ffe08a]">Déjà dans la salle d&apos;attente ({preview.players.length})</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {preview.players.map((p) => (
                <span key={p.id} className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold">
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
