"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Backdrop } from "@/components/Backdrop";
import { LogoMark } from "@/components/Logo";
import { MINISTRY_NAME, PHASE_LABELS } from "@/lib/constants";
import { AuthorCredit } from "@/components/Credit";
import { api, btnDanger, btnGhost, btnPrimary, inputCls, labelCls, Notice, PhaseBadge, ApiErr } from "./ui";
import { GameWizard } from "./GameWizard";
import { GameControl } from "./GameControl";
import { QuestionBank } from "./QuestionBank";
import { GiftCatalog } from "./GiftCatalog";
import { History } from "./History";
import { BrandingPanel } from "./BrandingPanel";

type Tab = "games" | "create" | "bank" | "gifts" | "history" | "brand";

type GameSummary = {
  id: number;
  code: string;
  title: string;
  testament: string;
  phase: string;
  questionCount: number;
  questionIndex: number;
  books: string[];
  playerCount: number;
  createdAt: number;
  finishedAt: number | null;
};

export function AdminApp() {
  const [auth, setAuth] = useState<boolean | null>(null);

  useEffect(() => {
    api<{ authenticated: boolean }>("/api/admin/session")
      .then((r) => setAuth(r.authenticated))
      .catch(() => setAuth(false));
  }, []);

  if (auth === null) {
    return (
      <main className="relative grid min-h-dvh place-items-center">
        <Backdrop />
        <p className="font-display text-xl text-[#ffe08a]">Vérification de la session…</p>
      </main>
    );
  }
  if (!auth) return <Gate onOk={() => setAuth(true)} />;
  return (
    <Dashboard
      onLogout={async () => {
        await api("/api/admin/logout", { method: "POST" }).catch(() => undefined);
        setAuth(false);
      }}
    />
  );
}

/* ============================================================
 * Connexion par code PIN administrateur
 * ============================================================ */
function Gate({ onOk }: { onOk: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/login", { json: { pin } });
      setPin("");
      onOk();
    } catch (err) {
      setError(err instanceof ApiErr ? err.message : "Connexion impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative grid min-h-dvh place-items-center px-5 py-10">
      <Backdrop />
      <form onSubmit={submit} className="card-night w-full max-w-md rounded-3xl p-8 text-center">
        <LogoMark size={96} className="mx-auto" />
        <p className="mt-4 font-display text-xs tracking-[0.25em] text-[#ffe08a]">{MINISTRY_NAME}</p>
        <h1 className="mt-2 font-display text-3xl font-black">Espace organisateur</h1>
        <p className="mt-2 text-base text-white/70">Accès réservé à l&apos;équipe VINO-ESVI.</p>
        <label htmlFor="admin-pin" className={`${labelCls} mt-7 text-left`}>
          Code PIN administrateur
        </label>
        <input
          id="admin-pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          value={pin}
          onChange={(e) => setPin(e.target.value.slice(0, 12))}
          className={`${inputCls} text-center font-display text-2xl tracking-[0.3em]`}
          required
        />
        {error ? (
          <div className="mt-4">
            <Notice kind="error">{error}</Notice>
          </div>
        ) : null}
        <button type="submit" disabled={busy || !pin} className={`${btnPrimary} mt-6 w-full`}>
          {busy ? "Vérification…" : "Accéder à l'espace"}
        </button>
        <Link href="/" className="mt-6 inline-block text-sm text-white/60 underline-offset-4 hover:underline">
          ← Retour à l&apos;accueil
        </Link>
        <AuthorCredit className="mt-6 text-xs" />
      </form>
    </main>
  );
}

/* ============================================================
 * Tableau de bord
 * ============================================================ */
function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("games");
  const [activeGame, setActiveGame] = useState<number | null>(null);

  const tabs: { key: Tab; label: string }[] = [
    { key: "games", label: "🎬 Parties" },
    { key: "create", label: "➕ Nouvelle partie" },
    { key: "bank", label: "📚 Banque de questions" },
    { key: "gifts", label: "🎁 Cadeaux" },
    { key: "history", label: "🗂️ Historique" },
    { key: "brand", label: "🖼️ Identité visuelle" },
  ];

  return (
    <main className="relative min-h-dvh pb-16">
      <Backdrop />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a1433]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <LogoMark size={44} />
            <div>
              <p className="font-display text-lg font-bold leading-none text-[#ffe08a]">VINO Game · Organisation</p>
              <p className="text-[11px] tracking-[0.18em] text-white/60">{MINISTRY_NAME}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className={btnGhost}>
              Accueil
            </Link>
            <button type="button" onClick={onLogout} className={btnGhost}>
              Verrouiller
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                if (t.key !== "games") setActiveGame(null);
              }}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === t.key ? "bg-[#f5c542] text-[#0a1433]" : "bg-white/10 text-white/85 hover:bg-white/20"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pt-6">
        {tab === "games" && activeGame === null ? (
          <GamesList onOpen={(id) => setActiveGame(id)} />
        ) : null}
        {tab === "games" && activeGame !== null ? (
          <GameControl gameId={activeGame} onBack={() => setActiveGame(null)} />
        ) : null}
        {tab === "create" ? (
          <GameWizard
            onCreated={(id) => {
              setActiveGame(id);
              setTab("games");
            }}
          />
        ) : null}
        {tab === "bank" ? <QuestionBank /> : null}
        {tab === "gifts" ? <GiftCatalog /> : null}
        {tab === "history" ? <History /> : null}
        {tab === "brand" ? <BrandingPanel /> : null}
      </div>
    </main>
  );
}

/* ============================================================
 * Liste des parties
 * ============================================================ */
function GamesList({ onOpen }: { onOpen: (id: number) => void }) {
  const [games, setGames] = useState<GameSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await api<{ games: GameSummary[] }>("/api/admin/games");
      setGames(r.games);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 4000);
    return () => clearInterval(id);
  }, [load]);

  const remove = async (g: GameSummary) => {
    if (!window.confirm(`Supprimer définitivement la partie « ${g.title} » (${g.code}) ?`)) return;
    try {
      await api(`/api/admin/games/${g.id}`, { method: "DELETE" });
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Suppression impossible.");
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-white">Parties</h1>
          <p className="text-base text-white/70">Crée une partie, partage le code, puis lance la compétition.</p>
        </div>
      </div>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {games === null ? <p className="text-white/70">Chargement…</p> : null}
      {games && games.length === 0 ? (
        <div className="card-night rounded-3xl p-8 text-center">
          <p className="text-lg">Aucune partie pour le moment.</p>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(games ?? []).map((g) => (
          <article key={g.id} className="card-night flex flex-col rounded-3xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-bold text-[#ffe08a]">{g.title}</p>
                <p className="mt-1 text-sm text-white/70">
                  {g.testament === "AT" ? "Ancien Testament" : "Nouveau Testament"} · {g.books.join(", ")}
                </p>
              </div>
              <PhaseBadge phase={g.phase} label={PHASE_LABELS[g.phase] ?? g.phase} />
            </div>
            <div className="mt-4 flex items-center gap-4">
              <span className="rounded-xl bg-black/30 px-4 py-2 font-mono text-2xl font-black tracking-[0.2em] text-white">
                {g.code}
              </span>
              <div className="text-sm text-white/75">
                <p>{g.questionCount} questions</p>
                <p>{g.playerCount} joueur(s) inscrit(s)</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => onOpen(g.id)} className={`${btnPrimary} flex-1`}>
                Piloter la partie
              </button>
              <a href={`/ecran/${g.code}`} target="_blank" rel="noreferrer" className={btnGhost}>
                🖥️ Écran géant
              </a>
              {g.phase === "lobby" || g.phase === "finished" ? (
                <button type="button" onClick={() => remove(g)} className={btnDanger}>
                  Supprimer
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
