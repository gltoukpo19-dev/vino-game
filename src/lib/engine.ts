import { and, asc, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { randomBytes, randomInt } from "crypto";
import { db } from "@/db";
import {
  answers,
  gameGifts,
  gameQuestions,
  games,
  giftClaims,
  gifts,
  players,
  questions,
} from "@/db/schema";
import type { Scope, SpeedRules } from "@/db/schema";
import {
  AVATAR_KEYS,
  COLLECTIVE_MESSAGE,
  DISTINCTION_TITLES,
  ENCOURAGEMENTS,
  VERSES,
  distinctionGroup,
} from "./constants";

/* ============================================================
 * Constantes de temps (côté serveur, source de vérité)
 * ============================================================ */
export const COUNTDOWN_MS = 4000;
export const REVEAL_MS = 12000;
export const ONLINE_WINDOW_MS = 9000;
const ANSWER_GRACE_MS = 800;

export type GameRow = typeof games.$inferSelect;
export type GqRow = typeof gameQuestions.$inferSelect;
export type PlayerRow = typeof players.$inferSelect;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code === "23505" || err?.cause?.code === "23505";
}

/* ============================================================
 * Scoring
 * ============================================================ */
export function multiplierFor(elapsedMs: number, r: SpeedRules): number {
  const s = elapsedMs / 1000;
  if (s <= r.t1) return r.m1;
  if (s <= r.t2) return r.m2;
  if (s <= r.t3) return r.m3;
  return r.mDefault;
}

export function pointsFor(elapsedMs: number, r: SpeedRules, base: number): number {
  return base * multiplierFor(elapsedMs, r);
}

export function inScope(book: string, chapter: number, scope: Scope): boolean {
  const chs = scope[book];
  return Array.isArray(chs) && (chs.length === 0 || chs.includes(chapter));
}

/* ============================================================
 * Chargements et utilitaires
 * ============================================================ */
export async function generateUniqueCode(): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const code = String(randomInt(100000, 1000000));
    const ex = await db.select({ id: games.id }).from(games).where(eq(games.code, code)).limit(1);
    if (ex.length === 0) return code;
  }
  throw new ApiError(500, "Impossible de générer un code de partie.");
}

async function loadGameById(id: number): Promise<GameRow | null> {
  const rows = await db.select().from(games).where(eq(games.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function loadGameByCode(code: string): Promise<GameRow | null> {
  const rows = await db.select().from(games).where(eq(games.code, code)).limit(1);
  return rows[0] ?? null;
}

async function loadGqs(gameId: number): Promise<GqRow[]> {
  return db
    .select()
    .from(gameQuestions)
    .where(eq(gameQuestions.gameId, gameId))
    .orderBy(asc(gameQuestions.position));
}

async function currentGq(game: GameRow): Promise<GqRow | null> {
  const rows = await db
    .select()
    .from(gameQuestions)
    .where(and(eq(gameQuestions.gameId, game.id), eq(gameQuestions.position, game.questionIndex)))
    .limit(1);
  return rows[0] ?? null;
}

/** Transition atomique : n'agit que si la phase est encore celle attendue. */
async function setPhase(
  game: { id: number },
  from: string,
  fromStartedAt: number,
  set: Partial<typeof games.$inferInsert>,
): Promise<boolean> {
  const rows = await db
    .update(games)
    .set(set)
    .where(
      and(
        eq(games.id, game.id),
        eq(games.phase, from),
        eq(games.phaseStartedAt, fromStartedAt),
      ),
    )
    .returning({ id: games.id });
  return rows.length > 0;
}

async function loadPlayerForGame(game: GameRow, token: string | null | undefined): Promise<PlayerRow> {
  if (!token) throw new ApiError(401, "Session joueur absente. Rejoins la partie.");
  const rows = await db
    .select()
    .from(players)
    .where(and(eq(players.token, token), eq(players.gameId, game.id)))
    .limit(1);
  const p = rows[0];
  if (!p) throw new ApiError(404, "Joueur introuvable. Rejoins la partie à nouveau.");
  if (p.status !== "active") throw new ApiError(403, "Tu ne fais plus partie de cette partie.");
  return p;
}

/* ============================================================
 * Classement et départage
 * ============================================================ */
export type Standing = { player: PlayerRow; rank: number; key: number[] };

/** Clé de départage : liste des places obtenues dans chaque manche de départage. */
function tiebreakKey(playerId: number, rounds: GqRow[]): number[] {
  const key: number[] = [];
  for (const gq of rounds) {
    const places = gq.tiebreakPlaces;
    if (places && places[String(playerId)] !== undefined) key.push(places[String(playerId)]);
  }
  return key;
}

function compareKeys(a: number[], b: number[]): number {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** Classement : score décroissant, puis résultats des manches de départage, puis ordre d'arrivée. */
export function rankPlayers(list: PlayerRow[], gqs: GqRow[]): Standing[] {
  const rounds = gqs
    .filter((g) => g.kind === "tiebreak" && g.tiebreakPlaces)
    .sort((a, b) => a.position - b.position);
  const active = list.filter((p) => p.status === "active");
  const items = active.map((p) => ({ p, key: tiebreakKey(p.id, rounds) }));
  items.sort(
    (a, b) =>
      b.p.score - a.p.score ||
      compareKeys(a.key, b.key) ||
      a.p.joinedAt - b.p.joinedAt,
  );
  const out: Standing[] = [];
  let rank = 0;
  items.forEach((it, i) => {
    const prev = items[i - 1];
    const sameAsPrev = prev && prev.p.score === it.p.score && compareKeys(prev.key, it.key) === 0;
    if (!sameAsPrev) rank = i + 1;
    out.push({ player: it.p, rank, key: it.key });
  });
  return out;
}

/** Premier groupe d'égalité touchant le podium (places 1 à 3), ou null. */
export function findTieGroup(standings: Standing[]): number[] | null {
  let s = 0;
  while (s < standings.length) {
    let e = s + 1;
    while (e < standings.length && standings[e].rank === standings[s].rank) e++;
    if (e - s > 1 && s < 3) return standings.slice(s, e).map((x) => x.player.id);
    s = e;
  }
  return null;
}

async function computeTiebreakPlaces(gq: GqRow): Promise<void> {
  const ids = gq.participantIds ?? [];
  const rows = await db.select().from(answers).where(eq(answers.gameQuestionId, gq.id));
  const entries = ids.map((pid) => {
    const a = rows.find((r) => r.playerId === pid);
    // Ordre : bonne réponse la plus rapide, puis mauvaise réponse, puis aucune réponse.
    const cat = a ? (a.isCorrect ? 0 : 1) : 2;
    const ms = a ? a.elapsedMs : Number.MAX_SAFE_INTEGER;
    return { pid, cat, ms };
  });
  entries.sort((a, b) => a.cat - b.cat || a.ms - b.ms);
  const places: Record<string, number> = {};
  entries.forEach((e, i) => {
    const prev = entries[i - 1];
    if (prev && prev.cat === e.cat && prev.ms === e.ms) places[String(e.pid)] = places[String(prev.pid)];
    else places[String(e.pid)] = i + 1;
  });
  await db.update(gameQuestions).set({ tiebreakPlaces: places }).where(eq(gameQuestions.id, gq.id));
}

async function pickTiebreakQuestion(game: GameRow, gqs: GqRow[]) {
  const used = new Set(gqs.map((g) => g.questionId).filter((x): x is number => x !== null));
  const pool = await db.select().from(questions).where(eq(questions.testament, game.testament));
  const scoped = pool.filter((q) => inScope(q.book, q.chapter, game.scope));
  const fresh = scoped.filter((q) => !used.has(q.id));
  const chosen = fresh.length
    ? fresh[randomInt(fresh.length)]
    : scoped.length
      ? scoped[randomInt(scoped.length)]
      : null;
  if (chosen) {
    return {
      questionId: chosen.id as number | null,
      book: chosen.book,
      chapter: chosen.chapter,
      prompt: chosen.prompt,
      options: chosen.options,
      correctIndex: chosen.correctIndex,
      reference: chosen.reference,
      explanation: chosen.explanation ?? null,
    };
  }
  // Repli : rejouer une question déjà posée dans cette partie.
  const regular = gqs.filter((g) => g.kind !== "tiebreak");
  const src = regular[randomInt(regular.length)];
  return {
    questionId: src.questionId,
    book: src.book,
    chapter: src.chapter,
    prompt: src.prompt,
    options: src.options,
    correctIndex: src.correctIndex,
    reference: src.reference,
    explanation: src.explanation,
  };
}

async function winnerRanks(gameId: number): Promise<Set<number>> {
  const rows = await db
    .select({ rank: players.finalRank })
    .from(players)
    .where(and(eq(players.gameId, gameId), isNotNull(players.finalRank)));
  return new Set(rows.map((r) => r.rank as number));
}

/** Calcule le classement final : crée une manche de départage ou ouvre le podium. */
async function resolveRanking(game: GameRow, from: string, fromStartedAt: number, now: number): Promise<void> {
  const allPlayers = await db.select().from(players).where(eq(players.gameId, game.id));
  const gqs = await loadGqs(game.id);
  const standings = rankPlayers(allPlayers, gqs);
  const group = findTieGroup(standings);

  if (group) {
    const pos = Math.max(-1, ...gqs.map((g) => g.position)) + 1;
    const pick = await pickTiebreakQuestion(game, gqs);
    await db.insert(gameQuestions).values({
      gameId: game.id,
      position: pos,
      kind: "tiebreak",
      isParchemin: false,
      bonusPoints: 0,
      questionId: pick.questionId,
      book: pick.book,
      chapter: pick.chapter,
      prompt: pick.prompt,
      options: pick.options,
      correctIndex: pick.correctIndex,
      reference: pick.reference,
      explanation: pick.explanation,
      participantIds: group,
    });
    await setPhase(game, from, fromStartedAt, {
      phase: "question",
      phaseStartedAt: now,
      questionIndex: pos,
    });
    return;
  }

  for (const p of allPlayers) {
    const s = standings.find((x) => x.player.id === p.id);
    await db
      .update(players)
      .set({ finalRank: s ? s.rank : null })
      .where(eq(players.id, p.id));
  }
  await setPhase(game, from, fromStartedAt, {
    phase: "podium",
    phaseStartedAt: now,
    giftTurn: 1,
    pausedAt: null,
    pausedFrom: null,
  });
}

/* ============================================================
 * Machine à états (transitions évaluées côté serveur)
 * ============================================================ */
async function allAnswered(game: GameRow, gq: GqRow, now: number): Promise<boolean> {
  const rows = await db
    .select({ pid: answers.playerId })
    .from(answers)
    .where(eq(answers.gameQuestionId, gq.id));
  const answered = new Set(rows.map((r) => r.pid));
  let targets: number[];
  if (gq.kind === "tiebreak") {
    targets = gq.participantIds ?? [];
  } else {
    const online = await db
      .select({ id: players.id })
      .from(players)
      .where(
        and(
          eq(players.gameId, game.id),
          eq(players.status, "active"),
          gte(players.lastSeenAt, now - ONLINE_WINDOW_MS),
        ),
      );
    targets = online.map((p) => p.id);
  }
  return targets.length > 0 && targets.every((id) => answered.has(id));
}

async function closeQuestion(game: GameRow, gq: GqRow, at: number): Promise<void> {
  const ok = await setPhase(game, "question", game.phaseStartedAt, { phase: "reveal", phaseStartedAt: at });
  if (!ok) return;
  await db.update(gameQuestions).set({ revealedAt: at }).where(eq(gameQuestions.id, gq.id));
  if (gq.kind === "tiebreak") await computeTiebreakPlaces(gq);
}

async function afterReveal(game: GameRow, at: number): Promise<void> {
  const gq = await currentGq(game);
  if (!gq) return;
  const isTiebreak = gq.kind === "tiebreak";
  if (!isTiebreak && game.questionIndex + 1 < game.questionCount) {
    await setPhase(game, "reveal", game.phaseStartedAt, {
      phase: "question",
      phaseStartedAt: at,
      questionIndex: game.questionIndex + 1,
    });
    return;
  }
  await resolveRanking(game, "reveal", game.phaseStartedAt, at);
}

/** Fait avancer la partie selon l'horloge serveur. Appelée à chaque requête d'état. */
export async function tick(gameId: number): Promise<GameRow | null> {
  const game = await loadGameById(gameId);
  if (!game) return null;
  const now = Date.now();
  // Si le serveur a été inactif longtemps, on repart de l'instant présent.
  const at = (scheduled: number) => (now - scheduled > 3000 ? now : scheduled);
  try {
    if (game.phase === "countdown") {
      const due = game.phaseStartedAt + COUNTDOWN_MS;
      if (now >= due) {
        await setPhase(game, "countdown", game.phaseStartedAt, {
          phase: "question",
          phaseStartedAt: at(due),
          questionIndex: 0,
        });
      }
    } else if (game.phase === "question") {
      const gq = await currentGq(game);
      if (gq) {
        const deadline = game.phaseStartedAt + game.timeLimitSec * 1000;
        if (now >= deadline) await closeQuestion(game, gq, at(deadline));
        else if (await allAnswered(game, gq, now)) await closeQuestion(game, gq, now);
      }
    } else if (game.phase === "reveal") {
      const due = game.phaseStartedAt + REVEAL_MS;
      if (now >= due) await afterReveal(game, at(due));
    }
  } catch (err) {
    console.error("[vino] tick:", err);
  }
  return loadGameById(gameId);
}

async function tickByCode(code: string): Promise<GameRow> {
  const g = await loadGameByCode(code);
  if (!g) throw new ApiError(404, "Code de partie introuvable.");
  return (await tick(g.id)) ?? g;
}

/* ============================================================
 * Création de partie (administrateur)
 * ============================================================ */
export type CreateGameInput = {
  title: string;
  testament: "AT" | "NT";
  scope: Scope;
  questionCount: number;
  timeLimitSec: number;
  speedRules: SpeedRules;
  basePoints: number;
  scrollCount: number;
  scrollBonus: number;
  gifts: { giftId: number; quantity: number }[];
};

export async function createGame(input: CreateGameInput): Promise<GameRow> {
  const pool = await db.select().from(questions).where(eq(questions.testament, input.testament));
  const scoped = pool.filter((q) => inScope(q.book, q.chapter, input.scope));
  if (scoped.length < input.questionCount) {
    throw new ApiError(
      400,
      `Pas assez de questions dans la banque pour ce périmètre : ${scoped.length} disponible(s), ${input.questionCount} demandée(s).`,
    );
  }
  // Tirage aléatoire sans remise (Fisher-Yates).
  const shuffled = [...scoped];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const picked = shuffled.slice(0, input.questionCount);

  // Positions des défis « parchemin » (jamais en première position).
  const slots = Array.from({ length: input.questionCount - 1 }, (_, i) => i + 1);
  const scrollPositions = new Set<number>();
  const want = Math.min(input.scrollCount, slots.length);
  while (scrollPositions.size < want) {
    scrollPositions.add(slots[randomInt(slots.length)]);
  }

  const code = await generateUniqueCode();
  const now = Date.now();
  const [game] = await db
    .insert(games)
    .values({
      code,
      title: input.title,
      testament: input.testament,
      scope: input.scope,
      questionCount: input.questionCount,
      timeLimitSec: input.timeLimitSec,
      speedRules: input.speedRules,
      basePoints: input.basePoints,
      scrollCount: scrollPositions.size,
      scrollBonus: input.scrollBonus,
      phase: "lobby",
      phaseStartedAt: now,
      questionIndex: 0,
      giftTurn: 1,
      createdAt: now,
    })
    .returning();

  await db.insert(gameQuestions).values(
    picked.map((q, i) => ({
      gameId: game.id,
      position: i,
      kind: q.kind === "mystere" ? "mystere" : "standard",
      isParchemin: scrollPositions.has(i),
      bonusPoints: scrollPositions.has(i) ? input.scrollBonus : 0,
      questionId: q.id,
      book: q.book,
      chapter: q.chapter,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      reference: q.reference,
      explanation: q.explanation,
    })),
  );

  if (input.gifts.length) {
    const catalog = await db
      .select()
      .from(gifts)
      .where(inArray(gifts.id, input.gifts.map((g) => g.giftId)));
    const rows = input.gifts
      .map((sel) => {
        const g = catalog.find((c) => c.id === sel.giftId);
        if (!g || sel.quantity <= 0) return null;
        return {
          gameId: game.id,
          giftId: g.id,
          name: g.name,
          description: g.description,
          imageData: g.imageData,
          total: sel.quantity,
          remaining: sel.quantity,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
    if (rows.length) await db.insert(gameGifts).values(rows);
  }
  return game;
}

/* ============================================================
 * Actions administrateur
 * ============================================================ */
export async function adminAction(
  gameId: number,
  action: string,
  payload: Record<string, unknown>,
): Promise<GameRow> {
  let game = await tick(gameId);
  if (!game) throw new ApiError(404, "Partie introuvable.");
  const now = Date.now();

  switch (action) {
    case "start": {
      if (game.phase !== "lobby") throw new ApiError(409, "La partie a déjà été lancée.");
      const active = await db
        .select({ id: players.id })
        .from(players)
        .where(and(eq(players.gameId, gameId), eq(players.status, "active")));
      if (active.length === 0) throw new ApiError(409, "Aucun joueur n'a encore rejoint la partie.");
      await setPhase(game, "lobby", game.phaseStartedAt, {
        phase: "countdown",
        phaseStartedAt: now,
        startedAt: now,
      });
      break;
    }
    case "pause": {
      if (!["countdown", "question", "reveal"].includes(game.phase)) {
        throw new ApiError(409, "La partie ne peut pas être suspendue à cet instant.");
      }
      await setPhase(game, game.phase, game.phaseStartedAt, {
        phase: "paused",
        pausedAt: now,
        pausedFrom: game.phase,
      });
      break;
    }
    case "resume": {
      if (game.phase !== "paused" || !game.pausedFrom || game.pausedAt == null) {
        throw new ApiError(409, "La partie n'est pas suspendue.");
      }
      const shift = now - game.pausedAt;
      await setPhase(game, "paused", game.phaseStartedAt, {
        phase: game.pausedFrom,
        phaseStartedAt: game.phaseStartedAt + shift,
        pausedAt: null,
        pausedFrom: null,
      });
      break;
    }
    case "reveal": {
      if (game.phase !== "question") throw new ApiError(409, "Aucune question n'est ouverte.");
      const gq = await currentGq(game);
      if (gq) await closeQuestion(game, gq, now);
      break;
    }
    case "next": {
      if (game.phase !== "reveal") throw new ApiError(409, "Affiche d'abord la correction.");
      await afterReveal(game, now);
      break;
    }
    case "finish": {
      if (!["question", "reveal"].includes(game.phase)) {
        throw new ApiError(409, "Termine la question en cours avant de conclure la partie.");
      }
      if (game.phase === "question") {
        const gq = await currentGq(game);
        if (gq) await closeQuestion(game, gq, now);
        game = (await loadGameById(gameId)) ?? game;
      }
      if (game.phase === "reveal") await resolveRanking(game, "reveal", game.phaseStartedAt, now);
      break;
    }
    case "gifts": {
      if (game.phase !== "podium") throw new ApiError(409, "La cérémonie du podium doit être affichée.");
      const ranks = await winnerRanks(gameId);
      let t = 1;
      while (t <= 3 && !ranks.has(t)) t++;
      if (t > 3) {
        await setPhase(game, "podium", game.phaseStartedAt, {
          phase: "finished",
          phaseStartedAt: now,
          finishedAt: now,
          giftTurn: 4,
        });
      } else {
        await setPhase(game, "podium", game.phaseStartedAt, {
          phase: "gifts",
          phaseStartedAt: now,
          giftTurn: t,
        });
      }
      break;
    }
    case "skipTurn": {
      if (game.phase !== "gifts") throw new ApiError(409, "La remise des cadeaux n'est pas ouverte.");
      await advanceGiftTurn(game);
      break;
    }
    case "handover": {
      const claimId = Number(payload.claimId);
      const rows = await db
        .update(giftClaims)
        .set({ status: "handed_over", handedOverAt: now, updatedAt: now })
        .where(
          and(
            eq(giftClaims.id, claimId),
            eq(giftClaims.gameId, gameId),
            eq(giftClaims.status, "confirmed"),
          ),
        )
        .returning({ id: giftClaims.id });
      if (rows.length === 0) throw new ApiError(409, "Ce cadeau ne peut pas être marqué comme remis.");
      break;
    }
    case "kick": {
      const pid = Number(payload.playerId);
      await db
        .update(players)
        .set({ status: "kicked" })
        .where(and(eq(players.id, pid), eq(players.gameId, gameId)));
      break;
    }
    default:
      throw new ApiError(400, "Action inconnue.");
  }
  return (await loadGameById(gameId)) ?? game;
}

/* ============================================================
 * Participants
 * ============================================================ */
export async function joinGame(code: string, rawName: string, avatar: string) {
  const game = await loadGameByCode(code);
  if (!game) throw new ApiError(404, "Code de partie introuvable.");
  if (game.phase !== "lobby") {
    throw new ApiError(409, "La partie a déjà commencé. Demande à l'organisateur le code de la prochaine partie.");
  }
  if (!AVATAR_KEYS.includes(avatar)) throw new ApiError(400, "Choisis une icône valide.");
  const name = rawName.trim().replace(/\s+/g, " ").slice(0, 24);
  if (name.length < 2) throw new ApiError(400, "Indique ton nom ou ton prénom (2 caractères minimum).");

  const taken = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.gameId, game.id), eq(players.avatar, avatar), eq(players.status, "active")))
    .limit(1);
  if (taken.length) throw new ApiError(409, "Cette icône est déjà choisie. Choisis-en une autre.");

  const token = randomBytes(24).toString("hex");
  const now = Date.now();
  try {
    const [row] = await db
      .insert(players)
      .values({ gameId: game.id, name, avatar, token, score: 0, status: "active", joinedAt: now, lastSeenAt: now })
      .returning({ id: players.id });
    return { playerId: row.id, token, gameId: game.id };
  } catch (e) {
    if (isUniqueViolation(e)) throw new ApiError(409, "Cette icône vient d'être choisie. Choisis-en une autre.");
    throw e;
  }
}

export async function leaveGame(code: string, token: string | null) {
  const game = await loadGameByCode(code);
  if (!game) throw new ApiError(404, "Code de partie introuvable.");
  const p = await loadPlayerForGame(game, token);
  await db.update(players).set({ status: "left" }).where(eq(players.id, p.id));
  return { ok: true };
}

export async function submitAnswer(code: string, token: string | null, choice: number) {
  const game0 = await loadGameByCode(code);
  if (!game0) throw new ApiError(404, "Code de partie introuvable.");
  const game = (await tick(game0.id)) ?? game0;
  const player = await loadPlayerForGame(game, token);

  if (game.phase !== "question") throw new ApiError(409, "Aucune question n'est ouverte pour le moment.");
  const now = Date.now();
  const deadline = game.phaseStartedAt + game.timeLimitSec * 1000;
  if (now > deadline + ANSWER_GRACE_MS) throw new ApiError(409, "Le temps est écoulé.");
  const gq = await currentGq(game);
  if (!gq) throw new ApiError(409, "Question introuvable.");
  if (gq.kind === "tiebreak" && !(gq.participantIds ?? []).includes(player.id)) {
    throw new ApiError(403, "Cette manche de départage est réservée aux joueurs concernés.");
  }
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new ApiError(400, "Choix invalide.");

  const elapsedMs = Math.max(0, now - game.phaseStartedAt);
  const isCorrect = choice === gq.correctIndex;
  let points = 0;
  if (isCorrect && gq.kind !== "tiebreak") {
    points = pointsFor(elapsedMs, game.speedRules, game.basePoints) + (gq.isParchemin ? gq.bonusPoints : 0);
  }

  try {
    await db.transaction(async (tx) => {
      await tx.insert(answers).values({
        gameId: game.id,
        gameQuestionId: gq.id,
        playerId: player.id,
        choice,
        elapsedMs,
        isCorrect,
        points,
        createdAt: now,
      });
      if (points > 0) {
        await tx
          .update(players)
          .set({ score: sql`${players.score} + ${points}`, lastSeenAt: now })
          .where(eq(players.id, player.id));
      }
    });
  } catch (e) {
    if (isUniqueViolation(e)) throw new ApiError(409, "Ta réponse a déjà été enregistrée.");
    throw e;
  }
  await tick(game.id);
  return { ok: true, recorded: true, choice };
}

/* ============================================================
 * Cadeaux (sélection atomique, aucun doublon possible)
 * ============================================================ */
export async function selectGift(code: string, token: string | null, giftId: number) {
  const game = await tickByCode(code);
  const player = await loadPlayerForGame(game, token);
  if (game.phase !== "gifts") throw new ApiError(409, "La remise des cadeaux n'est pas ouverte.");
  if (player.finalRank !== game.giftTurn) throw new ApiError(403, "Ce n'est pas ton tour de choisir.");

  const now = Date.now();
  await db.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(giftClaims)
      .where(and(eq(giftClaims.gameId, game.id), eq(giftClaims.playerId, player.id)))
      .limit(1);
    const cur = existing[0];
    if (cur && cur.status !== "selected") throw new ApiError(409, "Ton cadeau est déjà confirmé.");
    if (cur) {
      if (cur.gameGiftId) {
        await tx
          .update(gameGifts)
          .set({ remaining: sql`${gameGifts.remaining} + 1` })
          .where(eq(gameGifts.id, cur.gameGiftId));
      }
      await tx.delete(giftClaims).where(eq(giftClaims.id, cur.id));
    }
    const taken = await tx
      .update(gameGifts)
      .set({ remaining: sql`${gameGifts.remaining} - 1` })
      .where(and(eq(gameGifts.id, giftId), eq(gameGifts.gameId, game.id), gte(gameGifts.remaining, 1)))
      .returning({ id: gameGifts.id });
    if (taken.length === 0) throw new ApiError(409, "Ce cadeau n'est plus disponible. Choisis-en un autre.");
    await tx.insert(giftClaims).values({
      gameId: game.id,
      playerId: player.id,
      gameGiftId: giftId,
      status: "selected",
      createdAt: now,
      updatedAt: now,
    });
  });
  return { ok: true };
}

export async function confirmGift(code: string, token: string | null) {
  const game = await tickByCode(code);
  const player = await loadPlayerForGame(game, token);
  if (game.phase !== "gifts") throw new ApiError(409, "La remise des cadeaux n'est pas ouverte.");
  if (player.finalRank !== game.giftTurn) throw new ApiError(403, "Ce n'est pas ton tour de choisir.");

  const claims = await db
    .select()
    .from(giftClaims)
    .where(and(eq(giftClaims.gameId, game.id), eq(giftClaims.playerId, player.id)))
    .limit(1);
  const claim = claims[0];
  if (claim) {
    if (claim.status === "selected") {
      await db
        .update(giftClaims)
        .set({ status: "confirmed", updatedAt: Date.now() })
        .where(eq(giftClaims.id, claim.id));
    }
  } else {
    const left = await db
      .select({ id: gameGifts.id })
      .from(gameGifts)
      .where(and(eq(gameGifts.gameId, game.id), gte(gameGifts.remaining, 1)))
      .limit(1);
    if (left.length) throw new ApiError(409, "Choisis un cadeau avant de confirmer.");
  }
  await advanceGiftTurn(game);
  return { ok: true };
}

async function advanceGiftTurn(game: GameRow): Promise<void> {
  const ranks = await winnerRanks(game.id);
  let next = game.giftTurn + 1;
  while (next <= 3 && !ranks.has(next)) next++;
  const now = Date.now();
  if (next > 3) {
    await db
      .update(games)
      .set({ phase: "finished", phaseStartedAt: now, finishedAt: now, giftTurn: 4 })
      .where(and(eq(games.id, game.id), eq(games.phase, "gifts"), eq(games.giftTurn, game.giftTurn)));
  } else {
    await db
      .update(games)
      .set({ giftTurn: next })
      .where(and(eq(games.id, game.id), eq(games.phase, "gifts"), eq(games.giftTurn, game.giftTurn)));
  }
}

/* ============================================================
 * Construction des états publics (participants & écran géant)
 * Aucune bonne réponse n'est jamais transmise avant la correction.
 * ============================================================ */
function pickEncouragement(rank: number | null, seed: number): string {
  const list = rank !== null && rank <= 3 ? ENCOURAGEMENTS.top : rank !== null && rank <= 6 ? ENCOURAGEMENTS.near : ENCOURAGEMENTS.low;
  return list[Math.abs(seed) % list.length];
}

export async function buildGameState(code: string, token: string | null) {
  const loaded = await loadGameByCode(code);
  if (!loaded) throw new ApiError(404, "Code de partie introuvable.");
  const game = (await tick(loaded.id)) ?? loaded;
  const now = Date.now();

  const allPlayers = await db
    .select()
    .from(players)
    .where(eq(players.gameId, game.id))
    .orderBy(asc(players.joinedAt));
  const gqs = await loadGqs(game.id);
  const standings = rankPlayers(allPlayers, gqs);
  const rankOf = new Map(standings.map((s) => [s.player.id, s.rank]));
  const visible = allPlayers.filter((p) => p.status === "active");
  const onlineIds = new Set(visible.filter((p) => p.lastSeenAt >= now - ONLINE_WINDOW_MS).map((p) => p.id));

  const meRow = token ? allPlayers.find((p) => p.token === token) : undefined;
  const me = meRow && meRow.status === "active" ? meRow : undefined;
  const meStatus = token ? (meRow ? meRow.status : "unknown") : null;

  // Phase effective (une partie suspendue affiche la phase qu'elle a interrompue).
  const effPhase = game.phase === "paused" ? (game.pausedFrom ?? "paused") : game.phase;
  const showsQuestion = ["question", "reveal"].includes(effPhase);
  const gq = showsQuestion ? gqs.find((g) => g.position === game.questionIndex) ?? null : null;
  const revealed = effPhase === "reveal";

  const qAnswers = gq ? await db.select().from(answers).where(eq(answers.gameQuestionId, gq.id)) : [];
  const myAnswer = me ? qAnswers.find((a) => a.playerId === me.id) : undefined;
  const counts = [0, 0, 0, 0];
  qAnswers.forEach((a) => {
    if (a.choice >= 0 && a.choice <= 3) counts[a.choice] += 1;
  });
  const nameOf = new Map(allPlayers.map((p) => [p.id, p]));

  const question = gq
    ? {
        position: gq.position,
        kind: gq.kind,
        isParchemin: gq.isParchemin,
        bonusPoints: gq.bonusPoints,
        book: gq.book,
        chapter: gq.chapter,
        prompt: gq.prompt,
        options: gq.options,
        isTiebreak: gq.kind === "tiebreak",
        participants:
          gq.kind === "tiebreak"
            ? (gq.participantIds ?? []).map((id) => {
                const p = nameOf.get(id);
                return { id, name: p?.name ?? "Joueur", avatar: p?.avatar ?? "star" };
              })
            : null,
        answeredCount: qAnswers.length,
        onlineCount: onlineIds.size,
        ...(revealed
          ? {
              correctIndex: gq.correctIndex,
              reference: gq.reference,
              explanation: gq.explanation,
              counts,
            }
          : {}),
      }
    : null;

  const meOut = me
    ? {
        id: me.id,
        name: me.name,
        avatar: me.avatar,
        score: me.score,
        rank: rankOf.get(me.id) ?? null,
        finalRank: me.finalRank,
        answered: !!myAnswer,
        choice: myAnswer ? myAnswer.choice : null,
        elapsedMs: myAnswer ? myAnswer.elapsedMs : null,
        isParticipant: gq?.kind === "tiebreak" ? (gq.participantIds ?? []).includes(me.id) : true,
        isCorrect: revealed && myAnswer ? myAnswer.isCorrect : null,
        points: revealed ? (myAnswer ? myAnswer.points : 0) : null,
        timedOut: revealed && !myAnswer,
        encouragement: pickEncouragement(rankOf.get(me.id) ?? null, me.id + game.questionIndex),
      }
    : null;

  const top3 = standings.slice(0, 3).map((s) => ({
    id: s.player.id,
    name: s.player.name,
    avatar: s.player.avatar,
    score: s.player.score,
    rank: s.rank,
    online: onlineIds.has(s.player.id),
  }));

  const playerList = visible.map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    score: p.score,
    rank: rankOf.get(p.id) ?? null,
    online: onlineIds.has(p.id),
  }));

  const giftRows = await db.select().from(gameGifts).where(eq(gameGifts.gameId, game.id)).orderBy(asc(gameGifts.id));
  const gifts = giftRows.map((g) => ({
    id: g.id,
    name: g.name,
    description: g.description,
    total: g.total,
    remaining: g.remaining,
    imageUrl: g.imageData ? `/api/media/game-gift/${g.id}` : null,
  }));

  const finalPhase = ["podium", "gifts", "finished"].includes(game.phase);
  let winners: { rank: number; id: number; name: string; avatar: string; score: number }[] = [];
  let distinctions: { playerId: number; name: string; avatar: string; title: string; count: number }[] = [];
  let claims: { playerId: number; playerName: string; avatar: string; rank: number | null; giftName: string | null; status: string }[] = [];
  let finale: { text: string; reference: string; exhortation: string; collective: string } | null = null;

  if (finalPhase) {
    winners = visible
      .filter((p) => p.finalRank !== null && p.finalRank <= 3)
      .sort((a, b) => (a.finalRank ?? 9) - (b.finalRank ?? 9))
      .map((p) => ({ rank: p.finalRank as number, id: p.id, name: p.name, avatar: p.avatar, score: p.score }));

    const claimRows = await db.select().from(giftClaims).where(eq(giftClaims.gameId, game.id));
    claims = claimRows.flatMap((c) => {
      const p = nameOf.get(c.playerId);
      if (!p) return [];
      const g = giftRows.find((x) => x.id === c.gameGiftId);
      return [
        {
          playerId: p.id,
          playerName: p.name,
          avatar: p.avatar,
          rank: p.finalRank,
          giftName: g?.name ?? null,
          status: c.status,
        },
      ];
    });

    // Distinctions bibliques : au moins 2 bonnes réponses sur un même livre (évangiles regroupés).
    const correct = await db
      .select({ playerId: answers.playerId, gqId: answers.gameQuestionId })
      .from(answers)
      .where(and(eq(answers.gameId, game.id), eq(answers.isCorrect, true)));
    const bookOf = new Map(gqs.map((g) => [g.id, g]));
    const perPlayer = new Map<number, Map<string, number>>();
    for (const row of correct) {
      const q = bookOf.get(row.gqId);
      if (!q || q.kind === "tiebreak") continue;
      const group = distinctionGroup(q.book);
      const m = perPlayer.get(row.playerId) ?? new Map<string, number>();
      m.set(group, (m.get(group) ?? 0) + 1);
      perPlayer.set(row.playerId, m);
    }
    for (const [pid, m] of perPlayer) {
      const p = nameOf.get(pid);
      if (!p || p.status !== "active") continue;
      let best: [string, number] | null = null;
      for (const entry of m) if (!best || entry[1] > best[1]) best = entry;
      if (best && best[1] >= 2 && DISTINCTION_TITLES[best[0]]) {
        distinctions.push({ playerId: pid, name: p.name, avatar: p.avatar, title: DISTINCTION_TITLES[best[0]], count: best[1] });
      }
    }
    distinctions.sort((a, b) => b.count - a.count);

    const verse = VERSES[game.id % VERSES.length];
    finale = { ...verse, collective: COLLECTIVE_MESSAGE };
  }

  const giftTurnWinner = winners.find((w) => w.rank === game.giftTurn) ?? null;
  const deadline = game.phase === "question" ? game.phaseStartedAt + game.timeLimitSec * 1000 : null;

  return {
    serverNow: now,
    game: {
      id: game.id,
      code: game.code,
      title: game.title,
      testament: game.testament,
      books: Object.keys(game.scope),
      phase: game.phase,
      effectivePhase: effPhase,
      phaseStartedAt: game.phaseStartedAt,
      pausedAt: game.pausedAt,
      deadline,
      questionIndex: game.questionIndex,
      questionCount: game.questionCount,
      timeLimitSec: game.timeLimitSec,
      speedRules: game.speedRules,
      basePoints: game.basePoints,
      scrollCount: game.scrollCount,
      scrollBonus: game.scrollBonus,
    },
    question,
    me: meOut,
    meStatus,
    players: playerList,
    top3,
    takenAvatars: visible.map((p) => p.avatar),
    onlineCount: onlineIds.size,
    gifts,
    giftTurn: { rank: game.giftTurn, winner: giftTurnWinner },
    winners,
    claims,
    distinctions,
    finale,
    collective: COLLECTIVE_MESSAGE,
  };
}

/* ============================================================
 * Vue administrateur (données complètes)
 * ============================================================ */
export async function buildAdminGame(gameId: number) {
  const game = await tick(gameId);
  if (!game) throw new ApiError(404, "Partie introuvable.");
  const now = Date.now();
  const gqs = await loadGqs(gameId);
  const allPlayers = await db.select().from(players).where(eq(players.gameId, gameId)).orderBy(asc(players.joinedAt));
  const giftRows = await db.select().from(gameGifts).where(eq(gameGifts.gameId, gameId)).orderBy(asc(gameGifts.id));
  const claimRows = await db.select().from(giftClaims).where(eq(giftClaims.gameId, gameId));
  const allAnswers = await db
    .select({ gq: answers.gameQuestionId, choice: answers.choice, isCorrect: answers.isCorrect })
    .from(answers)
    .where(eq(answers.gameId, gameId));
  const standings = rankPlayers(allPlayers, gqs);
  const rankOf = new Map(standings.map((s) => [s.player.id, s.rank]));
  const online = (p: PlayerRow) => p.status === "active" && p.lastSeenAt >= now - ONLINE_WINDOW_MS;

  return {
    game,
    questions: gqs.map((q) => {
      const rows = allAnswers.filter((a) => a.gq === q.id);
      const counts = [0, 0, 0, 0];
      rows.forEach((r) => (counts[r.choice] = (counts[r.choice] ?? 0) + 1));
      return {
        id: q.id,
        position: q.position,
        kind: q.kind,
        isParchemin: q.isParchemin,
        bonusPoints: q.bonusPoints,
        book: q.book,
        chapter: q.chapter,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        reference: q.reference,
        explanation: q.explanation,
        isTiebreak: q.kind === "tiebreak",
        participantIds: q.participantIds ?? [],
        revealed: q.revealedAt !== null,
        answered: rows.length,
        correctCount: rows.filter((r) => r.isCorrect).length,
        counts,
      };
    }),
    players: allPlayers.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      status: p.status,
      online: online(p),
      rank: rankOf.get(p.id) ?? null,
      finalRank: p.finalRank,
      joinedAt: p.joinedAt,
    })),
    gifts: giftRows.map((g) => ({
      id: g.id,
      name: g.name,
      total: g.total,
      remaining: g.remaining,
      imageUrl: g.imageData ? `/api/media/game-gift/${g.id}` : null,
    })),
    claims: claimRows.map((c) => ({
      id: c.id,
      playerId: c.playerId,
      playerName: allPlayers.find((p) => p.id === c.playerId)?.name ?? "—",
      rank: allPlayers.find((p) => p.id === c.playerId)?.finalRank ?? null,
      giftName: giftRows.find((g) => g.id === c.gameGiftId)?.name ?? null,
      status: c.status,
    })),
    onlineCount: allPlayers.filter(online).length,
    now,
  };
}

/* ============================================================
 * Historique des parties terminées
 * ============================================================ */
export async function buildHistory() {
  const finished = await db
    .select()
    .from(games)
    .where(eq(games.phase, "finished"))
    .orderBy(desc(games.finishedAt))
    .limit(100);

  return Promise.all(
    finished.map(async (g) => {
      const gqs = await loadGqs(g.id);
      const ps = await db.select().from(players).where(eq(players.gameId, g.id));
      const gifts = await db.select().from(gameGifts).where(eq(gameGifts.gameId, g.id));
      const claims = await db.select().from(giftClaims).where(eq(giftClaims.gameId, g.id));
      const ranking = rankPlayers(ps, gqs)
        .slice(0, 10)
        .map((s) => ({ name: s.player.name, avatar: s.player.avatar, score: s.player.score, rank: s.rank }));
      return {
        id: g.id,
        code: g.code,
        title: g.title,
        testament: g.testament,
        books: Object.keys(g.scope),
        createdAt: g.createdAt,
        startedAt: g.startedAt,
        finishedAt: g.finishedAt,
        playerCount: ps.filter((p) => p.status !== "left").length,
        winners: ps
          .filter((p) => p.finalRank !== null && p.finalRank <= 3)
          .sort((a, b) => (a.finalRank ?? 9) - (b.finalRank ?? 9))
          .map((p) => ({
            rank: p.finalRank,
            name: p.name,
            avatar: p.avatar,
            score: p.score,
            gift: (() => {
              const c = claims.find((x) => x.playerId === p.id);
              const gi = gifts.find((x) => x.id === c?.gameGiftId);
              return c && gi ? { name: gi.name, status: c.status } : null;
            })(),
          })),
        ranking,
        questions: gqs.map((q) => ({
          position: q.position,
          kind: q.kind,
          isParchemin: q.isParchemin,
          isTiebreak: q.kind === "tiebreak",
          book: q.book,
          chapter: q.chapter,
          reference: q.reference,
          prompt: q.prompt,
        })),
        gifts: gifts.map((gi) => ({ name: gi.name, total: gi.total, remaining: gi.remaining })),
      };
    }),
  );
}
