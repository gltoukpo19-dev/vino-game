import { ApiError } from "./engine";
import type { CreateGameInput } from "./engine";
import { BOOKS, bookInfo } from "./constants";
import type { Scope, SpeedRules } from "@/db/schema";

function int(value: unknown, min: number, max: number, label: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ApiError(400, `${label} doit être un nombre entier entre ${min} et ${max}.`);
  }
  return n;
}

function text(value: unknown, min: number, max: number, label: string): string {
  const s = String(value ?? "").trim();
  if (s.length < min || s.length > max) {
    throw new ApiError(400, `${label} doit contenir entre ${min} et ${max} caractères.`);
  }
  return s;
}

export type QuestionInput = {
  testament: "AT" | "NT";
  book: string;
  chapter: number;
  kind: "standard" | "mystere";
  prompt: string;
  options: string[];
  correctIndex: number;
  reference: string;
  explanation: string | null;
};

export function parseQuestion(body: Record<string, unknown>): QuestionInput {
  const testament = body.testament === "NT" ? "NT" : body.testament === "AT" ? "AT" : null;
  if (!testament) throw new ApiError(400, "Sélectionne le testament.");
  const book = String(body.book ?? "");
  const info = bookInfo(book);
  if (!info) throw new ApiError(400, "Sélectionne un livre biblique valide.");
  if (info.testament !== testament) throw new ApiError(400, "Ce livre n'appartient pas à ce testament.");
  const chapter = int(body.chapter, 1, info.chapters, `Le chapitre de ${book}`);
  const prompt = text(body.prompt, 5, 500, "La question");
  if (!Array.isArray(body.options) || body.options.length !== 4) {
    throw new ApiError(400, "Chaque question doit comporter exactement quatre propositions.");
  }
  const options = body.options.map((o, i) => text(o, 1, 200, `La proposition ${i + 1}`));
  const correctIndex = int(body.correctIndex, 0, 3, "La bonne réponse");
  const reference = text(body.reference, 2, 80, "La référence biblique");
  const explanation = String(body.explanation ?? "").trim();
  if (explanation.length > 1000) throw new ApiError(400, "L'explication ne doit pas dépasser 1000 caractères.");
  return {
    testament,
    book,
    chapter,
    kind: body.kind === "mystere" ? "mystere" : "standard",
    prompt,
    options,
    correctIndex,
    reference,
    explanation: explanation || null,
  };
}

export type GiftInput = { name: string; description: string; imageData: string | null; quantity: number };

export function parseGift(body: Record<string, unknown>): GiftInput {
  const name = text(body.name, 2, 80, "Le nom de l'objet");
  const description = String(body.description ?? "").trim().slice(0, 300);
  let imageData: string | null = null;
  if (typeof body.imageData === "string" && body.imageData.length > 0) {
    if (!body.imageData.startsWith("data:image/")) throw new ApiError(400, "Image invalide.");
    if (body.imageData.length > 400_000) throw new ApiError(400, "Image trop lourde (400 Ko maximum).");
    imageData = body.imageData;
  }
  const quantity = int(body.quantity, 0, 999, "La quantité");
  return { name, description, imageData, quantity };
}

function speedRules(raw: unknown, timeLimit: number): SpeedRules {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rules: SpeedRules = {
    t1: int(r.t1, 1, timeLimit, "Le seuil rapide"),
    m1: int(r.m1, 1, 100, "Le multiplicateur rapide"),
    t2: int(r.t2, 1, timeLimit, "Le seuil moyen"),
    m2: int(r.m2, 1, 100, "Le multiplicateur moyen"),
    t3: int(r.t3, 1, timeLimit, "Le seuil lent"),
    m3: int(r.m3, 1, 100, "Le multiplicateur lent"),
    mDefault: int(r.mDefault, 0, 100, "Le multiplicateur de base"),
  };
  if (!(rules.t1 <= rules.t2 && rules.t2 <= rules.t3)) {
    throw new ApiError(400, "Les seuils de rapidité doivent être croissants (rapide ≤ moyen ≤ lent).");
  }
  return rules;
}

export function parseGameInput(body: Record<string, unknown>): CreateGameInput {
  const testament = body.testament === "NT" ? "NT" : "AT";
  const timeLimitSec = int(body.timeLimitSec ?? 20, 5, 120, "Le temps par question");
  const rawScope = (body.scope ?? {}) as Record<string, unknown>;
  const scope: Scope = {};
  for (const [book, chaptersRaw] of Object.entries(rawScope)) {
    const info = bookInfo(book);
    if (!info || info.testament !== testament) {
      throw new ApiError(400, `Le livre « ${book} » ne fait pas partie de ce testament.`);
    }
    const list = Array.isArray(chaptersRaw) ? chaptersRaw : [];
    const chapters = Array.from(new Set(list.map((c) => int(c, 1, info.chapters, `Le chapitre de ${book}`)))).sort(
      (a, b) => a - b,
    );
    scope[book] = chapters;
  }
  if (Object.keys(scope).length === 0) throw new ApiError(400, "Sélectionne au moins un livre.");
  const giftsRaw = Array.isArray(body.gifts) ? body.gifts : [];
  const gifts = giftsRaw
    .map((g) => {
      const o = g as Record<string, unknown>;
      return { giftId: int(o.giftId, 1, 1_000_000, "Le cadeau"), quantity: int(o.quantity, 0, 999, "La quantité de cadeaux") };
    })
    .filter((g) => g.quantity > 0);

  return {
    title: String(body.title ?? "").trim().slice(0, 80) || "VINO Game",
    testament,
    scope,
    questionCount: int(body.questionCount, 1, 50, "Le nombre de questions"),
    timeLimitSec,
    speedRules: speedRules(body.speedRules, timeLimitSec),
    basePoints: int(body.basePoints ?? 100, 10, 1000, "Les points de base"),
    scrollCount: int(body.scrollCount ?? 0, 0, 10, "Le nombre de défis du parchemin"),
    scrollBonus: int(body.scrollBonus ?? 300, 0, 2000, "Les points bonus du parchemin"),
    gifts,
  };
}

export { BOOKS };
