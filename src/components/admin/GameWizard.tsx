"use client";

import { useEffect, useMemo, useState } from "react";
import { AVATARS, BOOKS, DEFAULT_SPEED_RULES, TESTAMENTS, booksOf, bookInfo, type Testament } from "@/lib/constants";
import { api, btnPrimary, cardCls, inputCls, labelCls, Notice, Section, ApiErr } from "./ui";

type GiftRow = { id: number; name: string; description: string; imageData: string | null; quantity: number };
type QRow = { id: number; testament: string; book: string; chapter: number };

type Rules = typeof DEFAULT_SPEED_RULES;

export function GameWizard({ onCreated }: { onCreated: (id: number) => void }) {
  const [title, setTitle] = useState("VINO Game – Compétition biblique");
  const [testament, setTestament] = useState<Testament>("AT");
  const [scope, setScope] = useState<Record<string, number[]>>({});
  const [openBook, setOpenBook] = useState<string | null>(null);
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimitSec, setTimeLimitSec] = useState(20);
  const [basePoints, setBasePoints] = useState(100);
  const [rules, setRules] = useState<Rules>({ ...DEFAULT_SPEED_RULES });
  const [scrollCount, setScrollCount] = useState(1);
  const [scrollBonus, setScrollBonus] = useState(300);
  const [catalog, setCatalog] = useState<GiftRow[]>([]);
  const [giftQty, setGiftQty] = useState<Record<number, number>>({});
  const [bank, setBank] = useState<QRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ questions: QRow[] }>("/api/admin/questions")
      .then((r) => setBank(r.questions))
      .catch(() => setBank([]));
    api<{ gifts: GiftRow[] }>("/api/admin/gifts")
      .then((r) => setCatalog(r.gifts))
      .catch(() => setCatalog([]));
  }, []);

  const books = booksOf(testament);
  const allChapters = (book: string) => Array.from({ length: bookInfo(book)?.chapters ?? 0 }, (_, i) => i + 1);

  const available = useMemo(
    () =>
      bank.filter((q) => {
        if (q.testament !== testament) return false;
        const chs = scope[q.book];
        return chs !== undefined && (chs.length === 0 || chs.includes(q.chapter));
      }).length,
    [bank, scope, testament],
  );

  const bankCountFor = (book: string) => bank.filter((q) => q.book === book).length;

  const toggleBook = (book: string) => {
    setScope((prev) => {
      const next = { ...prev };
      if (next[book] !== undefined) {
        delete next[book];
        if (openBook === book) setOpenBook(null);
      } else {
        next[book] = [];
        setOpenBook(book);
      }
      return next;
    });
  };

  const toggleChapter = (book: string, chapter: number) => {
    const total = allChapters(book);
    setScope((prev) => {
      const current = prev[book] && prev[book].length ? prev[book] : total;
      const set = new Set(current);
      if (set.has(chapter)) set.delete(chapter);
      else set.add(chapter);
      const list = Array.from(set).sort((a, b) => a - b);
      const next = { ...prev };
      if (list.length === 0) delete next[book];
      else next[book] = list.length === total.length ? [] : list;
      return next;
    });
  };

  const chapterSelected = (book: string, chapter: number) => {
    const chs = scope[book];
    return !chs || chs.length === 0 || chs.includes(chapter);
  };

  const setRule = (key: keyof Rules, value: string) => setRules((r) => ({ ...r, [key]: Number(value) }));

  const create = async () => {
    setError(null);
    if (Object.keys(scope).length === 0) return setError("Sélectionne au moins un livre.");
    if (available < questionCount) {
      return setError(`La banque ne contient que ${available} question(s) pour ce périmètre. Ajoute des questions ou réduis le nombre.`);
    }
    setBusy(true);
    try {
      const res = await api<{ game: { id: number; code: string } }>("/api/admin/games", {
        json: {
          title,
          testament,
          scope,
          questionCount,
          timeLimitSec,
          speedRules: rules,
          basePoints,
          scrollCount,
          scrollBonus,
          gifts: Object.entries(giftQty)
            .filter(([, q]) => q > 0)
            .map(([id, quantity]) => ({ giftId: Number(id), quantity })),
        },
      });
      onCreated(res.game.id);
    } catch (e) {
      setError(e instanceof ApiErr ? e.message : "Création impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-black">Nouvelle partie</h1>
        <p className="text-base text-white/70">Choisis le périmètre biblique, le rythme et les souvenirs à gagner.</p>
      </div>

      <Section title="1. Titre et testament">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div>
            <label className={labelCls} htmlFor="title">Titre de la compétition</label>
            <input id="title" className={inputCls} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {TESTAMENTS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  if (t.key !== testament) {
                    setTestament(t.key);
                    setScope({});
                    setOpenBook(null);
                  }
                }}
                className={`rounded-2xl px-5 py-4 text-left transition ring-2 ${
                  testament === t.key ? "bg-[#f5c542]/20 ring-[#f5c542]" : "bg-white/5 ring-white/15 hover:bg-white/10"
                }`}
              >
                <span className="block font-display text-lg font-bold">{t.label}</span>
                <span className="text-sm text-white/70">{t.key === "AT" ? "46 livres · Genèse – Malachie" : "27 livres · Matthieu – Apocalypse"}</span>
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section
        title="2. Livres et chapitres"
        right={
          <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold">
            Banque : <span className="text-[#86efac]">{available}</span> question(s) disponibles
          </span>
        }
      >
        <div className="flex flex-wrap gap-3">
          {books.map((b) => {
            const selected = scope[b.name] !== undefined;
            return (
              <button
                key={b.name}
                type="button"
                onClick={() => toggleBook(b.name)}
                className={`rounded-2xl px-4 py-3 text-left ring-1 transition ${
                  selected ? "bg-[#1e4fd8]/50 ring-[#4f7dff]" : "bg-white/5 ring-white/15 hover:bg-white/10"
                }`}
              >
                <span className="block text-base font-bold">{selected ? "✔ " : ""}{b.name}</span>
                <span className="text-xs text-white/65">
                  {b.chapters} chap. · {bankCountFor(b.name)} question(s)
                </span>
              </button>
            );
          })}
        </div>

        {openBook && scope[openBook] !== undefined ? (
          <div className="mt-5 rounded-2xl bg-black/25 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg font-bold text-[#ffe08a]">Chapitres de {openBook}</p>
              <div className="flex gap-2">
                <button type="button" className="rounded-lg bg-white/10 px-3 py-1.5 text-sm" onClick={() => setScope((s) => ({ ...s, [openBook]: [] }))}>
                  Tous
                </button>
                <button type="button" className="rounded-lg bg-white/10 px-3 py-1.5 text-sm" onClick={() => setOpenBook(null)}>
                  Fermer
                </button>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
              {allChapters(openBook).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleChapter(openBook, c)}
                  className={`rounded-lg py-2 text-sm font-bold transition ${
                    chapterSelected(openBook, c) ? "bg-[#f5c542] text-[#0a1433]" : "bg-white/10 text-white/60"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-white/65">Par défaut, tous les chapitres sont inclus. Décoche pour restreindre.</p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-white/65">
            Clique sur un livre sélectionné pour choisir ses chapitres (ex. Genèse, chapitre 3).
          </p>
        )}
        {Object.keys(scope).length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.keys(scope).map((b) => (
              <button key={b} type="button" onClick={() => setOpenBook(b)} className="rounded-full bg-white/10 px-3 py-1 text-sm hover:bg-white/20">
                {b}
                {scope[b].length ? ` (${scope[b].length} ch.)` : ""}
              </button>
            ))}
          </div>
        ) : null}
      </Section>

      <Section title="3. Questions et rythme">
        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <label className={labelCls} htmlFor="qc">Nombre de questions</label>
            <input id="qc" type="number" min={1} max={50} className={inputCls} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} />
            <p className="mt-1 text-xs text-white/60">Tirage aléatoire dans la banque.</p>
          </div>
          <div>
            <label className={labelCls} htmlFor="tl">Temps par question (secondes)</label>
            <input id="tl" type="number" min={5} max={120} className={inputCls} value={timeLimitSec} onChange={(e) => setTimeLimitSec(Number(e.target.value))} />
          </div>
          <div>
            <label className={labelCls} htmlFor="bp">Points de base</label>
            <input id="bp" type="number" min={10} max={1000} className={inputCls} value={basePoints} onChange={(e) => setBasePoints(Number(e.target.value))} />
          </div>
        </div>

        <div className="mt-6">
          <p className="font-display text-lg font-bold text-[#ffe08a]">Système de rapidité</p>
          <p className="text-sm text-white/65">Points = points de base × multiplicateur selon le temps réellement utilisé.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              { t: "t1" as const, m: "m1" as const, label: "Réponse rapide (jusqu'à … s)" },
              { t: "t2" as const, m: "m2" as const, label: "Réponse moyenne (jusqu'à … s)" },
              { t: "t3" as const, m: "m3" as const, label: "Réponse lente (jusqu'à … s)" },
            ].map((row) => (
              <div key={row.t} className="flex flex-wrap items-center gap-3 rounded-2xl bg-black/25 p-4">
                <span className="min-w-[14rem] flex-1 text-sm font-semibold">{row.label}</span>
                <input aria-label={`${row.label} secondes`} type="number" min={1} max={timeLimitSec} className={`${inputCls} w-24`} value={rules[row.t]} onChange={(e) => setRule(row.t, e.target.value)} />
                <span className="text-sm text-white/70">→ ×</span>
                <input aria-label={`${row.label} multiplicateur`} type="number" min={1} max={100} className={`${inputCls} w-24`} value={rules[row.m]} onChange={(e) => setRule(row.m, e.target.value)} />
              </div>
            ))}
            <div className="flex items-center gap-3 rounded-2xl bg-black/25 p-4">
              <span className="min-w-[14rem] flex-1 text-sm font-semibold">Réponse après le seuil lent → multiplicateur</span>
              <input aria-label="Multiplicateur de base" type="number" min={0} max={100} className={`${inputCls} w-24`} value={rules.mDefault} onChange={(e) => setRule("mDefault", e.target.value)} />
            </div>
          </div>
          <p className="mt-3 text-sm text-white/70">
            Exemple : réponse en moins de {rules.t1} s = {basePoints * rules.m1} pts · moyenne = {basePoints * rules.m2} pts · lente = {basePoints * rules.m3} pts.
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="sc">Défis « parchemin » (questions bonus)</label>
            <input id="sc" type="number" min={0} max={10} className={inputCls} value={scrollCount} onChange={(e) => setScrollCount(Number(e.target.value))} />
          </div>
          <div>
            <label className={labelCls} htmlFor="sb">Points bonus par défi du parchemin</label>
            <input id="sb" type="number" min={0} max={2000} className={inputCls} value={scrollBonus} onChange={(e) => setScrollBonus(Number(e.target.value))} />
          </div>
        </div>
      </Section>

      <Section title="4. Objets à gagner">
        {catalog.length === 0 ? (
          <p className="text-base text-white/70">Aucun objet dans le catalogue. Ajoute-les dans l&apos;onglet « Cadeaux » (facultatif).</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {catalog.map((g) => {
              const qty = giftQty[g.id] ?? 0;
              return (
                <div key={g.id} className={`flex items-center gap-3 rounded-2xl p-3 ring-1 ${qty > 0 ? "bg-[#f5c542]/10 ring-[#f5c542]/60" : "bg-white/5 ring-white/10"}`}>
                  <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-black/30">
                    {g.imageData ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.imageData} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl">🎁</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{g.name}</p>
                    <p className="text-xs text-white/60">Stock catalogue : {g.quantity}</p>
                  </div>
                  <input
                    aria-label={`Quantité pour ${g.name}`}
                    type="number"
                    min={0}
                    max={999}
                    value={qty}
                    onChange={(e) => setGiftQty((s) => ({ ...s, [g.id]: Math.max(0, Number(e.target.value)) }))}
                    className={`${inputCls} w-20 text-center`}
                  />
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <div className={`${cardCls} space-y-4`}>
        <h2 className="font-display text-xl font-bold text-[#ffe08a]">5. Lancer la préparation</h2>
        <p className="text-base text-white/80">
          {questionCount} question(s) · {timeLimitSec} s par question · {AVATARS.length} icônes disponibles · {BOOKS.length} livres au total.
        </p>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <button type="button" disabled={busy} onClick={create} className={`${btnPrimary} w-full py-4 text-lg`}>
          {busy ? "Création…" : "Créer la partie et générer le code"}
        </button>
      </div>
    </div>
  );
}
