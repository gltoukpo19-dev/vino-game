import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type SpeedRules = {
  t1: number;
  m1: number;
  t2: number;
  m2: number;
  t3: number;
  m3: number;
  mDefault: number;
};

/** Périmètre : nom du livre -> chapitres retenus (tableau vide = tous les chapitres). */
export type Scope = Record<string, number[]>;

/* ---------- Banque de questions réutilisable ---------- */
export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    testament: text("testament").notNull(),
    book: text("book").notNull(),
    chapter: integer("chapter").notNull(),
    kind: text("kind").notNull().default("standard"),
    prompt: text("prompt").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    correctIndex: integer("correct_index").notNull(),
    reference: text("reference").notNull(),
    explanation: text("explanation"),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (t) => [index("questions_book_idx").on(t.book)],
);

/* ---------- Catalogue de cadeaux réutilisable ---------- */
export const gifts = pgTable("gifts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  imageData: text("image_data"),
  quantity: integer("quantity").notNull().default(0),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});

/* ---------- Parties ---------- */
export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    title: text("title").notNull(),
    testament: text("testament").notNull(),
    scope: jsonb("scope").$type<Scope>().notNull(),
    questionCount: integer("question_count").notNull(),
    timeLimitSec: integer("time_limit_sec").notNull().default(20),
    speedRules: jsonb("speed_rules").$type<SpeedRules>().notNull(),
    basePoints: integer("base_points").notNull().default(100),
    scrollCount: integer("scroll_count").notNull().default(0),
    scrollBonus: integer("scroll_bonus").notNull().default(300),
    phase: text("phase").notNull().default("lobby"),
    phaseStartedAt: bigint("phase_started_at", { mode: "number" }).notNull(),
    pausedAt: bigint("paused_at", { mode: "number" }),
    pausedFrom: text("paused_from"),
    questionIndex: integer("question_index").notNull().default(0),
    giftTurn: integer("gift_turn").notNull().default(1),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    startedAt: bigint("started_at", { mode: "number" }),
    finishedAt: bigint("finished_at", { mode: "number" }),
  },
  (t) => [index("games_phase_idx").on(t.phase)],
);

/* ---------- Questions tirées pour une partie (figées à la création) ---------- */
export const gameQuestions = pgTable(
  "game_questions",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    kind: text("kind").notNull().default("standard"),
    isParchemin: boolean("is_parchemin").notNull().default(false),
    bonusPoints: integer("bonus_points").notNull().default(0),
    questionId: integer("question_id"),
    book: text("book").notNull(),
    chapter: integer("chapter").notNull(),
    prompt: text("prompt").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    correctIndex: integer("correct_index").notNull(),
    reference: text("reference").notNull(),
    explanation: text("explanation"),
    participantIds: jsonb("participant_ids").$type<number[]>(),
    tiebreakPlaces: jsonb("tiebreak_places").$type<Record<string, number>>(),
    revealedAt: bigint("revealed_at", { mode: "number" }),
  },
  (t) => [uniqueIndex("gq_game_pos_idx").on(t.gameId, t.position)],
);

/* ---------- Joueurs ---------- */
export const players = pgTable(
  "players",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    avatar: text("avatar").notNull(),
    token: text("token").notNull().unique(),
    score: integer("score").notNull().default(0),
    status: text("status").notNull().default("active"),
    joinedAt: bigint("joined_at", { mode: "number" }).notNull(),
    lastSeenAt: bigint("last_seen_at", { mode: "number" }).notNull(),
    finalRank: integer("final_rank"),
  },
  (t) => [
    index("players_game_idx").on(t.gameId),
    uniqueIndex("players_avatar_active_idx")
      .on(t.gameId, t.avatar)
      .where(sql`${t.status} = 'active'`),
  ],
);

/* ---------- Réponses (une seule par joueur et par question) ---------- */
export const answers = pgTable(
  "answers",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    gameQuestionId: integer("game_question_id")
      .notNull()
      .references(() => gameQuestions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    choice: integer("choice").notNull(),
    elapsedMs: integer("elapsed_ms").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    points: integer("points").notNull().default(0),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (t) => [
    uniqueIndex("answers_unique_idx").on(t.gameQuestionId, t.playerId),
    index("answers_game_idx").on(t.gameId),
  ],
);

/* ---------- Cadeaux disponibles pour une partie (stock décrémenté atomiquement) ---------- */
export const gameGifts = pgTable("game_gifts", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  giftId: integer("gift_id"),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  imageData: text("image_data"),
  total: integer("total").notNull(),
  remaining: integer("remaining").notNull(),
});

/* ---------- Identité visuelle (logo téléversé par l'administrateur) ---------- */
export const branding = pgTable("branding", {
  key: text("key").primaryKey(),
  contentType: text("content_type").notNull(),
  data: text("data").notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
});

/* ---------- Choix de cadeau par gagnant ---------- */
export const giftClaims = pgTable(
  "gift_claims",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    gameGiftId: integer("game_gift_id").references(() => gameGifts.id, { onDelete: "set null" }),
    status: text("status").notNull().default("selected"),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
    handedOverAt: bigint("handed_over_at", { mode: "number" }),
  },
  (t) => [uniqueIndex("claims_player_idx").on(t.gameId, t.playerId)],
);
