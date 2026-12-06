import type { SpeedRules } from "@/db/schema";

export const APP_NAME = "VINO Game";
export const APP_TAGLINE = "Recevoir un souvenir du ministère";
export const MINISTRY_NAME = "VIE NOUVELLE – ESPÉRANCE VIVANTE";
export const MINISTRY_SHORT = "VINO-ESVI";

export type Testament = "AT" | "NT";

export const TESTAMENTS: { key: Testament; label: string }[] = [
  { key: "AT", label: "Ancien Testament" },
  { key: "NT", label: "Nouveau Testament" },
];

/** Ancien Testament : 46 livres (canon de la tradition catholique). */
/** Nouveau Testament : 27 livres (4 évangiles, Actes, 21 épîtres, Apocalypse). */
export const BOOKS: { name: string; testament: Testament; chapters: number }[] = [
  // Ancien Testament (46)
  { name: "Genèse", testament: "AT", chapters: 50 },
  { name: "Exode", testament: "AT", chapters: 40 },
  { name: "Lévitique", testament: "AT", chapters: 27 },
  { name: "Nombres", testament: "AT", chapters: 36 },
  { name: "Deutéronome", testament: "AT", chapters: 34 },
  { name: "Josué", testament: "AT", chapters: 24 },
  { name: "Juges", testament: "AT", chapters: 21 },
  { name: "Ruth", testament: "AT", chapters: 4 },
  { name: "1 Samuel", testament: "AT", chapters: 31 },
  { name: "2 Samuel", testament: "AT", chapters: 24 },
  { name: "1 Rois", testament: "AT", chapters: 22 },
  { name: "2 Rois", testament: "AT", chapters: 25 },
  { name: "1 Chroniques", testament: "AT", chapters: 29 },
  { name: "2 Chroniques", testament: "AT", chapters: 36 },
  { name: "Esdras", testament: "AT", chapters: 10 },
  { name: "Néhémie", testament: "AT", chapters: 13 },
  { name: "Tobie", testament: "AT", chapters: 14 },
  { name: "Judith", testament: "AT", chapters: 16 },
  { name: "Esther", testament: "AT", chapters: 16 },
  { name: "Job", testament: "AT", chapters: 42 },
  { name: "Psaumes", testament: "AT", chapters: 150 },
  { name: "Proverbes", testament: "AT", chapters: 31 },
  { name: "Ecclésiaste", testament: "AT", chapters: 12 },
  { name: "Cantique des Cantiques", testament: "AT", chapters: 8 },
  { name: "Sagesse", testament: "AT", chapters: 19 },
  { name: "Siracide", testament: "AT", chapters: 51 },
  { name: "Ésaïe", testament: "AT", chapters: 66 },
  { name: "Jérémie", testament: "AT", chapters: 52 },
  { name: "Lamentations", testament: "AT", chapters: 5 },
  { name: "Baruch", testament: "AT", chapters: 6 },
  { name: "Ézéchiel", testament: "AT", chapters: 48 },
  { name: "Daniel", testament: "AT", chapters: 14 },
  { name: "Osée", testament: "AT", chapters: 14 },
  { name: "Joël", testament: "AT", chapters: 4 },
  { name: "Amos", testament: "AT", chapters: 9 },
  { name: "Abdias", testament: "AT", chapters: 1 },
  { name: "Jonas", testament: "AT", chapters: 4 },
  { name: "Michée", testament: "AT", chapters: 7 },
  { name: "Nahum", testament: "AT", chapters: 3 },
  { name: "Habacuc", testament: "AT", chapters: 3 },
  { name: "Sophonie", testament: "AT", chapters: 3 },
  { name: "Aggée", testament: "AT", chapters: 2 },
  { name: "Zacharie", testament: "AT", chapters: 14 },
  { name: "Malachie", testament: "AT", chapters: 3 },
  { name: "1 Maccabées", testament: "AT", chapters: 16 },
  { name: "2 Maccabées", testament: "AT", chapters: 15 },
  // Nouveau Testament (27)
  { name: "Matthieu", testament: "NT", chapters: 28 },
  { name: "Marc", testament: "NT", chapters: 16 },
  { name: "Luc", testament: "NT", chapters: 24 },
  { name: "Jean", testament: "NT", chapters: 21 },
  { name: "Actes", testament: "NT", chapters: 28 },
  { name: "Romains", testament: "NT", chapters: 16 },
  { name: "1 Corinthiens", testament: "NT", chapters: 16 },
  { name: "2 Corinthiens", testament: "NT", chapters: 13 },
  { name: "Galates", testament: "NT", chapters: 6 },
  { name: "Éphésiens", testament: "NT", chapters: 6 },
  { name: "Philippiens", testament: "NT", chapters: 4 },
  { name: "Colossiens", testament: "NT", chapters: 4 },
  { name: "1 Thessaloniciens", testament: "NT", chapters: 5 },
  { name: "2 Thessaloniciens", testament: "NT", chapters: 3 },
  { name: "1 Timothée", testament: "NT", chapters: 6 },
  { name: "2 Timothée", testament: "NT", chapters: 4 },
  { name: "Tite", testament: "NT", chapters: 3 },
  { name: "Philémon", testament: "NT", chapters: 1 },
  { name: "Hébreux", testament: "NT", chapters: 13 },
  { name: "Jacques", testament: "NT", chapters: 5 },
  { name: "1 Pierre", testament: "NT", chapters: 5 },
  { name: "2 Pierre", testament: "NT", chapters: 3 },
  { name: "1 Jean", testament: "NT", chapters: 5 },
  { name: "2 Jean", testament: "NT", chapters: 1 },
  { name: "3 Jean", testament: "NT", chapters: 1 },
  { name: "Jude", testament: "NT", chapters: 1 },
  { name: "Apocalypse", testament: "NT", chapters: 22 },
];

export const bookInfo = (name: string) => BOOKS.find((b) => b.name === name);
export const booksOf = (t: Testament) => BOOKS.filter((b) => b.testament === t);

export const AVATARS = [
  { key: "bible", label: "Bible" },
  { key: "dove", label: "Colombe" },
  { key: "cross", label: "Crucifix" },
  { key: "crown", label: "Couronne" },
  { key: "harp", label: "Harpe" },
  { key: "lamp", label: "Lampe" },
  { key: "ark", label: "Arche" },
  { key: "olive", label: "Branche d'olivier" },
  { key: "fish", label: "Poisson chrétien" },
  { key: "scroll", label: "Parchemin" },
  { key: "lamb", label: "Agneau" },
  { key: "star", label: "Étoile de Bethléhem" },
] as const;

export const AVATAR_KEYS: string[] = AVATARS.map((a) => a.key);
export const avatarLabel = (key: string) => AVATARS.find((a) => a.key === key)?.label ?? key;

export const DEFAULT_SPEED_RULES: SpeedRules = {
  t1: 5,
  m1: 10,
  t2: 10,
  m2: 5,
  t3: 15,
  m3: 2,
  mDefault: 1,
};
export const DEFAULT_BASE_POINTS = 100;
export const DEFAULT_TIME_LIMIT = 20;
export const DEFAULT_SCROLL_BONUS = 300;

/** Titre de distinction pour un livre (ou groupe) ; titre générique si non défini. */
export function distinctionTitleOf(group: string): string {
  return DISTINCTION_TITLES[group] ?? `Connaisseur de ${group}`;
}

/** Regroupe les quatre évangiles pour les distinctions. */
export function distinctionGroup(book: string): string {
  return ["Matthieu", "Marc", "Luc", "Jean"].includes(book) ? "Évangiles" : book;
}

export const DISTINCTION_TITLES: Record<string, string> = {
  Genèse: "Explorateur de la Genèse",
  Exode: "Compagnon de l'Exode",
  Lévitique: "Gardien du Lévitique",
  Psaumes: "Connaisseur des Psaumes",
  Proverbes: "Sage des Proverbes",
  Ésaïe: "Messager attentif d'Ésaïe",
  Évangiles: "Maître des Évangiles",
  Actes: "Témoin des Actes",
  Romains: "Penseur de Romains",
  Apocalypse: "Veilleur de l'Apocalypse",
};

export const ENCOURAGEMENTS = {
  top: [
    "Excellent ! Tu progresses dans la connaissance de la Parole !",
    "Continue ainsi, tu es en tête : garde le cap avec humilité !",
    "Magnifique ! La Parole porte du fruit en toi.",
  ],
  near: [
    "Tu es à deux pas du podium !",
    "Courage, la prochaine question peut changer ton classement !",
    "Tu peux encore remonter, ne lâche rien !",
  ],
  low: [
    "Continue, ne baisse pas les bras !",
    "La persévérance est une grande qualité !",
    "Chaque question est une occasion d'apprendre : avance pas à pas.",
  ],
};

export const CORRECT_MESSAGES = [
  "Bravo, tu connais bien ta Bible !",
  "Réponse juste, la Parole demeure dans ton cœur !",
  "Excellent, continue sur cette lancée !",
];

export const WRONG_MESSAGES = [
  "Ce n'est pas la bonne réponse, mais chaque erreur est une leçon. Relis la référence et reprends courage !",
  "Pas cette fois ! La Parole se découvre patiemment : continue, tu vas y arriver.",
];

export const TIMEOUT_MESSAGE =
  "Le temps est écoulé ! Prépare-toi mieux pour la prochaine question : ouvre ta Bible et médite la Parole.";

export const COLLECTIVE_MESSAGE =
  "Le véritable trésor de VINO Game, ce n'est pas le score mais la Parole de Dieu qui s'enracine dans nos cœurs. Merci à chacun d'avoir joué, appris et partagé. Que la connaissance de Dieu se traduise en actes concrets !";

export const WINNER_MESSAGE =
  "Félicitations ! Tu es le grand gagnant de VINO Game. Quel souvenir souhaites-tu recevoir du ministère VINO-ESVI ?";

export const VERSES: { text: string; reference: string; exhortation: string }[] = [
  {
    text: "Mais soyez exécuteurs de la parole, et non auditeurs seulement, en vous trompant vous-mêmes.",
    reference: "Jacques 1 : 22",
    exhortation: "Le vrai trésor n'est pas seulement de connaître la Parole, mais de la mettre en pratique chaque jour.",
  },
  {
    text: "Ta parole est une lampe à mes pieds, et une lumière sur mon sentier.",
    reference: "Psaume 119 : 105",
    exhortation: "Garde la Parole près de toi : elle éclaire chaque décision, chaque pas de ta vie.",
  },
  {
    text: "Heureux plutôt ceux qui écoutent la parole de Dieu, et qui la gardent !",
    reference: "Luc 11 : 28",
    exhortation: "Connaître Dieu, c'est l'écouter, le garder dans son cœur et le servir dans l'humilité.",
  },
  {
    text: "Mais croissez dans la grâce et dans la connaissance de notre Seigneur et Sauveur Jésus-Christ.",
    reference: "2 Pierre 3 : 18",
    exhortation: "La connaissance de Dieu fait grandir : continue d'étudier la Parole avec persévérance.",
  },
  {
    text: "Car l'Éternel donne la sagesse ; de sa bouche sortent la connaissance et l'intelligence.",
    reference: "Proverbes 2 : 6",
    exhortation: "Cherche la sagesse auprès de Dieu, et partage généreusement ce que tu as appris.",
  },
  {
    text: "Je mets ta parole dans mon cœur, afin de ne pas pécher contre toi.",
    reference: "Psaume 119 : 11",
    exhortation: "Cache la Parole dans ton cœur : elle devient un bouclier dans les jours difficiles.",
  },
];

export const PHASE_LABELS: Record<string, string> = {
  lobby: "Salle d'attente",
  countdown: "Lancement",
  question: "Question en cours",
  reveal: "Correction",
  paused: "Partie suspendue",
  podium: "Cérémonie du podium",
  gifts: "Remise des cadeaux",
  finished: "Partie terminée",
};

export const TESTAMENT_LABEL = (t: string) => (t === "AT" ? "Ancien Testament" : "Nouveau Testament");
