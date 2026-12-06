"use client";

import { useEffect, useState } from "react";
import { BOOKS, booksOf, bookInfo, TESTAMENTS, type Testament } from "@/lib/constants";
import { api, ApiErr, btnDanger, btnGhost, btnPrimary, cardCls, inputCls, labelCls, Notice } from "./ui";

type QRow = {
  id: number;
  testament: string;
  book: string;
  chapter: number;
  kind: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  reference: string;
  explanation: string | null;
};

type Form = {
  testament: Testament;
  book: string;
  chapter: number;
  kind: "standard" | "mystere";
  prompt: string;
  options: string[];
  correctIndex: number;
  reference: string;
  explanation: string;
};

const emptyForm = (): Form => ({
  testament: "AT",
  book: "Genèse",
  chapter: 1,
  kind: "standard",
  prompt: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  reference: "",
  explanation: "",
});

const LETTERS = ["A", "B", "C", "D"];

export function QuestionBank() {
  const [list, setList] = useState<QRow[]>([]);
  const [fTest, setFTest] = useState<"" | Testament>("");
  const [fBook, setFBook] = useState("");
  const [fChapter, setFChapter] = useState("");
  const [fQuery, setFQuery] = useState("");
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const params = new URLSearchParams();
    if (fTest) params.set("testament", fTest);
    if (fBook) params.set("book", fBook);
    if (fChapter) params.set("chapter", fChapter);
    if (fQuery) params.set("q", fQuery);
    try {
      const r = await api<{ questions: QRow[] }>(`/api/admin/questions?${params.toString()}`);
      setList(r.questions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chargement impossible.");
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fTest, fBook, fChapter, fQuery]);

  const startNew = () => {
    setEditing("new");
    setForm(emptyForm());
    setError(null);
    setInfo(null);
  };

  const startEdit = (q: QRow) => {
    setEditing(q.id);
    setForm({
      testament: q.testament as Testament,
      book: q.book,
      chapter: q.chapter,
      kind: q.kind === "mystere" ? "mystere" : "standard",
      prompt: q.prompt,
      options: [...q.options],
      correctIndex: q.correctIndex,
      reference: q.reference,
      explanation: q.explanation ?? "",
    });
    setError(null);
    setInfo(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      if (editing === "new") {
        await api("/api/admin/questions", { json: form });
        setInfo("Question ajoutée à la banque.");
      } else if (typeof editing === "number") {
        await api(`/api/admin/questions/${editing}`, { method: "PUT", json: form });
        setInfo("Question mise à jour.");
      }
      setEditing(null);
      void load();
    } catch (e) {
      setError(e instanceof ApiErr ? e.message : "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (q: QRow) => {
    if (!window.confirm("Supprimer cette question de la banque ? Les parties déjà créées conservent leur copie.")) return;
    try {
      await api(`/api/admin/questions/${q.id}`, { method: "DELETE" });
      setInfo("Question supprimée.");
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Suppression impossible.");
    }
  };

  const runImport = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const items = JSON.parse(importText) as Partial<Form>[];
      if (!Array.isArray(items)) throw new Error("Le JSON doit être un tableau de questions.");
      let ok = 0;
      const errors: string[] = [];
      for (const [i, item] of items.entries()) {
        try {
          await api("/api/admin/questions", { json: { testament: "AT", kind: "standard", explanation: "", ...item } });
          ok++;
        } catch (e) {
          errors.push(`#${i + 1} : ${e instanceof Error ? e.message : "erreur"}`);
        }
      }
      setInfo(`${ok} question(s) importée(s).`);
      if (errors.length) setError(errors.slice(0, 6).join(" · "));
      setImportText("");
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "JSON invalide.");
    } finally {
      setBusy(false);
    }
  };

  const formBooks = booksOf(form.testament);
  const maxChapter = bookInfo(form.book)?.chapters ?? 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black">Banque de questions</h1>
          <p className="text-base text-white/70">
            Questions réutilisables pour toutes les compétitions. {list.length} affichée(s).
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={btnGhost} onClick={() => setShowImport((s) => !s)}>
            📥 Import en lot (JSON)
          </button>
          <button type="button" className={btnPrimary} onClick={startNew}>
            ➕ Nouvelle question
          </button>
        </div>
      </div>

      {info ? <Notice kind="ok">{info}</Notice> : null}
      {error ? <Notice kind="error">{error}</Notice> : null}

      {showImport ? (
        <div className={`${cardCls} space-y-3`}>
          <p className="font-display text-lg font-bold text-[#ffe08a]">Import en lot</p>
          <p className="text-sm text-white/70">
            Tableau JSON : chaque élément contient <code>testament</code> (AT/NT), <code>book</code>, <code>chapter</code>,{" "}
            <code>prompt</code>, <code>options</code> (4 textes), <code>correctIndex</code> (0 à 3), <code>reference</code>,{" "}
            <code>explanation</code> (facultatif).
          </p>
          <textarea
            className={`${inputCls} min-h-[160px] font-mono text-sm`}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={`[{"testament":"AT","book":"Genèse","chapter":3,"prompt":"Qui a parlé au serpent ?","options":["Adam","Ève","Caïn","Noé"],"correctIndex":1,"reference":"Genèse 3 : 1","explanation":"..."}]`}
          />
          <button type="button" disabled={busy || !importText.trim()} onClick={runImport} className={btnPrimary}>
            Importer
          </button>
        </div>
      ) : null}

      {editing !== null ? (
        <div className={`${cardCls} space-y-5`}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#ffe08a]">
              {editing === "new" ? "Nouvelle question" : "Modifier la question"}
            </h2>
            <button type="button" className={btnGhost} onClick={() => setEditing(null)}>
              Annuler
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className={labelCls}>Testament</label>
              <select
                className={inputCls}
                value={form.testament}
                onChange={(e) => {
                  const t = e.target.value as Testament;
                  const first = booksOf(t)[0];
                  setForm({ ...form, testament: t, book: first.name, chapter: 1 });
                }}
              >
                {TESTAMENTS.map((t) => (
                  <option key={t.key} value={t.key}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Livre</label>
              <select className={inputCls} value={form.book} onChange={(e) => setForm({ ...form, book: e.target.value, chapter: 1 })}>
                {formBooks.map((b) => (
                  <option key={b.name} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Chapitre (1 à {maxChapter})</label>
              <input
                type="number"
                min={1}
                max={maxChapter}
                className={inputCls}
                value={form.chapter}
                onChange={(e) => setForm({ ...form, chapter: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as "standard" | "mystere" })}>
                <option value="standard">Question biblique</option>
                <option value="mystere">Verset mystère</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls} htmlFor="prompt">
              {form.kind === "mystere" ? "Extrait biblique (verset mystère)" : "Question biblique"}
            </label>
            <textarea id="prompt" className={`${inputCls} min-h-[90px]`} value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
          </div>

          <div>
            <p className={labelCls}>Quatre propositions — coche la bonne réponse</p>
            <div className="grid gap-3 md:grid-cols-2">
              {form.options.map((opt, i) => (
                <label
                  key={i}
                  className={`flex items-center gap-3 rounded-xl p-3 ring-1 ${form.correctIndex === i ? "bg-emerald-600/20 ring-emerald-400/60" : "bg-white/5 ring-white/15"}`}
                >
                  <input type="radio" name="correct" checked={form.correctIndex === i} onChange={() => setForm({ ...form, correctIndex: i })} className="h-5 w-5 accent-emerald-400" />
                  <span className="font-bold">{LETTERS[i]}</span>
                  <input
                    className={`${inputCls} flex-1`}
                    value={opt}
                    placeholder={`Proposition ${LETTERS[i]}`}
                    onChange={(e) => {
                      const options = [...form.options];
                      options[i] = e.target.value;
                      setForm({ ...form, options });
                    }}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="ref">Référence biblique précise</label>
              <input id="ref" className={inputCls} placeholder="Ex. Genèse 3 : 1" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="expl">Explication ou petite leçon (facultatif)</label>
              <textarea id="expl" className={`${inputCls} min-h-[60px]`} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={save} className={btnPrimary}>
              {busy ? "Enregistrement…" : "Enregistrer la question"}
            </button>
          </div>
        </div>
      ) : null}

      <div className={`${cardCls} grid gap-3 md:grid-cols-4`}>
        <select className={inputCls} value={fTest} onChange={(e) => { setFTest(e.target.value as "" | Testament); setFBook(""); }}>
          <option value="">Tous les testaments</option>
          {TESTAMENTS.map((t) => (
            <option key={t.key} value={t.key}>{t.label}</option>
          ))}
        </select>
        <select className={inputCls} value={fBook} onChange={(e) => setFBook(e.target.value)}>
          <option value="">Tous les livres</option>
          {(fTest ? booksOf(fTest) : BOOKS).map((b) => (
            <option key={b.name} value={b.name}>{b.name}</option>
          ))}
        </select>
        <input className={inputCls} type="number" min={1} placeholder="Chapitre" value={fChapter} onChange={(e) => setFChapter(e.target.value)} />
        <input className={inputCls} placeholder="Rechercher (question ou référence)" value={fQuery} onChange={(e) => setFQuery(e.target.value)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {list.map((q) => (
          <article key={q.id} className="card-night flex flex-col gap-3 rounded-3xl p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase">
              <span className="rounded-full bg-[#f5c542] px-3 py-1 text-[#0a1433]">{q.book} {q.chapter}</span>
              <span className="rounded-full bg-white/10 px-3 py-1">{q.testament === "AT" ? "AT" : "NT"}</span>
              {q.kind === "mystere" ? <span className="rounded-full bg-[#8b93ff]/40 px-3 py-1">Verset mystère</span> : null}
              <span className="ml-auto text-[#ffe08a]">📖 {q.reference}</span>
            </div>
            <p className="text-lg font-semibold leading-snug">{q.prompt}</p>
            <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
              {q.options.map((o, i) => (
                <li key={i} className={`rounded-lg px-3 py-1.5 ${i === q.correctIndex ? "bg-emerald-600/30 font-semibold text-emerald-50" : "bg-white/5 text-white/80"}`}>
                  <b>{LETTERS[i]}.</b> {o}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex gap-2 pt-2">
              <button type="button" onClick={() => startEdit(q)} className={btnGhost}>✏️ Modifier</button>
              <button type="button" onClick={() => remove(q)} className={btnDanger}>Supprimer</button>
            </div>
          </article>
        ))}
        {list.length === 0 ? (
          <div className={`${cardCls} text-center text-white/70 xl:col-span-2`}>
            Aucune question ne correspond à ces filtres. Ajoute ta première question !
          </div>
        ) : null}
      </div>
    </div>
  );
}
