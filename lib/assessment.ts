/**
 * Auto-évaluation IPsy — structure du questionnaire et calcul déterministe (sans IA).
 *
 * ⚠️ SEUILS PROVISOIRES À VALIDER PAR DES PROFESSIONNELS DE SANTÉ MENTALE.
 * Ce calcul produit une ORIENTATION INDICATIVE, jamais un diagnostic. Les règles
 * ci-dessous sont volontairement simples et lisibles pour être revues par des
 * psychologues haïtiens (cf. docs/PROPOSITION_QUESTIONNAIRE.md, § 6 et § 8).
 *
 * Règle : CLAUDE.md § « Auto-évaluation » — tout « Oui » en Q42–Q46 donne l'écran de sécurité et le
 * niveau 4 ; aucun appel à l'IA ; seul {level, sections} peut être partagé, si la personne l'active.
 * Statut : provisoire (seuils non validés).
 *
 * Les textes (FR/HT) sont dans lib/i18n/assessment.ts ; ce fichier ne contient
 * que la structure et la logique, sans dépendance, pour être testé avec `node --test`.
 */

export type SectionId = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
export const SECTION_IDS: SectionId[] = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** freq = Jamais…Presque toujours (0–4) ; exp = Oui / Non / Je préfère ne pas répondre ; open = texte libre. */
export type Scale = "freq" | "exp" | "open";

/**
 * Rôle de la question dans le calcul :
 * - distress : plus la réponse est élevée (ou « Oui »), plus c'est difficile ;
 * - reverse  : « Non » = difficulté (ex. « Te sens-tu en sécurité ? ») ;
 * - info     : non compté (ressources, souhait d'accompagnement, texte libre) ;
 * - heavy    : Q41 — « Oui » impose au moins le niveau 3 ;
 * - risk     : Q42–Q46 — « Oui » déclenche l'écran de sécurité et le niveau 4.
 */
export type Role = "distress" | "reverse" | "info" | "heavy" | "risk";

export type Question = { n: number; section: SectionId; scale: Scale; role: Role };

export type FreqValue = 0 | 1 | 2 | 3 | 4;
export type Answer = FreqValue | "yes" | "no" | "na" | "skip" | { text: string };

const q = (n: number, section: SectionId, scale: Scale, role: Role): Question => ({ n, section, scale, role });

export const QUESTIONS: Question[] = [
  // A. Insécurité et violence
  q(1, "A", "exp", "distress"),
  q(2, "A", "exp", "reverse"),
  q(3, "A", "exp", "distress"),
  q(4, "A", "exp", "distress"),
  q(5, "A", "freq", "distress"),
  // B. Stress et anxiété
  q(6, "B", "freq", "distress"),
  q(7, "B", "freq", "distress"),
  q(8, "B", "freq", "distress"),
  q(9, "B", "freq", "distress"),
  q(10, "B", "freq", "distress"),
  // C. Conséquences des expériences difficiles
  q(11, "C", "freq", "distress"),
  q(12, "C", "freq", "distress"),
  q(13, "C", "freq", "distress"),
  q(14, "C", "freq", "distress"),
  q(15, "C", "freq", "distress"),
  // D. État émotionnel
  q(16, "D", "freq", "distress"),
  q(17, "D", "freq", "distress"),
  q(18, "D", "freq", "distress"),
  q(19, "D", "freq", "distress"),
  q(20, "D", "freq", "distress"),
  q(21, "D", "freq", "distress"),
  // E. Sommeil et corps
  q(22, "E", "freq", "distress"),
  q(23, "E", "freq", "distress"),
  q(24, "E", "freq", "distress"),
  q(25, "E", "freq", "distress"),
  q(26, "E", "exp", "distress"),
  q(27, "E", "freq", "distress"),
  // F. Vie quotidienne
  q(28, "F", "freq", "distress"),
  q(29, "F", "exp", "distress"),
  q(30, "F", "freq", "distress"),
  q(31, "F", "exp", "distress"),
  q(32, "F", "freq", "distress"),
  q(33, "F", "freq", "distress"),
  // G. Soutien (score élevé = PEU de soutien)
  q(34, "G", "exp", "reverse"),
  q(35, "G", "exp", "reverse"),
  q(36, "G", "exp", "reverse"),
  q(37, "G", "open", "info"),
  q(38, "G", "exp", "info"), // ressource protectrice : non comptée (ne pas pénaliser l'absence de foi)
  q(39, "G", "exp", "info"),
  q(40, "G", "exp", "info"),
  // H. Risque et besoin d'aide urgente
  q(41, "H", "exp", "heavy"),
  q(42, "H", "exp", "risk"),
  q(43, "H", "exp", "risk"),
  q(44, "H", "exp", "risk"),
  q(45, "H", "exp", "risk"),
  q(46, "H", "exp", "risk"),
];

export const TOTAL_QUESTIONS = QUESTIONS.length; // 46

/** SEUILS PROVISOIRES — à valider par des professionnels. Scores normalisés entre 0 et 1. */
export const THRESHOLDS = {
  /** Niveau 3 si l'indice global (moyenne des sections B à F) atteint cette valeur… */
  level3Global: 0.6,
  /** …ou si une section B à F atteint cette valeur. */
  level3Section: 0.75,
  /** Niveau 2 si l'indice global atteint cette valeur… */
  level2Global: 0.35,
  /** …ou si une section B à F atteint cette valeur. */
  level2Section: 0.5,
  /** Une section A à G apparaît dans « les plus difficiles » à partir de cette valeur. */
  hardSection: 0.5,
  /** En dessous de ce nombre de réponses comptées, le résultat est signalé comme peu fiable. */
  minScoredAnswers: 10,
} as const;

/** Sections qui composent l'indice global de difficulté. A (exposition) et G (soutien) sont affichées à part. */
export const DISTRESS_SECTIONS: SectionId[] = ["B", "C", "D", "E", "F"];

export type Level = 1 | 2 | 3 | 4;

export type AssessmentResult = {
  level: Level;
  /** Score 0–1 par section (A à G), seulement si au moins une réponse comptée. */
  sectionScores: Partial<Record<SectionId, number>>;
  /** Moyenne des sections B à F renseignées, ou null si aucune. */
  globalIndex: number | null;
  /** Jusqu'à 3 sections A à G les plus difficiles (score ≥ seuil), de la plus haute à la plus basse. */
  hardestSections: SectionId[];
  /** Au moins un « Oui » en Q42–Q46. */
  riskFlag: boolean;
  /** « Oui » à Q41. */
  heavyFlag: boolean;
  /** Au moins une question Q42–Q46 sans « Non » explicite (passée, « préfère ne pas répondre », non vue). */
  riskUnanswered: boolean;
  scoredCount: number;
  lowData: boolean;
  /** « Oui » à Q40 (souhaite un accompagnement). */
  wantsSupport: boolean;
};

/**
 * @param n Numéro de la question (1 à 46).
 * @returns La question correspondante, ou undefined.
 */
export const questionByNumber = (n: number) => QUESTIONS.find((x) => x.n === n);

/**
 * Vrai si la réponse signale un risque immédiat (section H, Q42–Q46, « Oui »).
 * @param n Numéro de la question.
 * @param a Réponse donnée, ou undefined.
 * @returns true dès un seul « Oui » à risque : l'interface interrompt alors le questionnaire et affiche
 *   l'écran de sécurité, quel que soit le score.
 */
export function isRiskAnswer(n: number, a: Answer | undefined): boolean {
  return questionByNumber(n)?.role === "risk" && a === "yes";
}

/**
 * Valeur 0–4 d'une réponse pour le calcul, ou null si elle n'est pas comptée.
 * @param question Question concernée (son rôle et son échelle).
 * @param a Réponse ; « Passer », « Je préfère ne pas répondre » et le texte libre ne comptent jamais.
 * @returns 0 à 4 (4 = le plus difficile, inversé pour les questions « reverse »), ou null.
 */
export function answerValue(question: Question, a: Answer | undefined): number | null {
  if (a === undefined || a === "skip" || a === "na" || typeof a === "object") return null;
  if (question.role !== "distress" && question.role !== "reverse") return null;
  if (question.scale === "freq") return typeof a === "number" ? a : null;
  if (question.scale === "exp") {
    if (a === "yes") return question.role === "reverse" ? 0 : 4;
    if (a === "no") return question.role === "reverse" ? 4 : 0;
  }
  return null;
}

/**
 * Calcule l'orientation indicative, sans IA et sans réseau (SEUILS PROVISOIRES).
 * @param answers Réponses par numéro de question ; elles restent en mémoire et ne sont envoyées nulle part.
 * @returns Niveau 1 à 4, scores par section, sections les plus difficiles et indicateurs. Niveau 4 dès
 *   un « Oui » en Q42–Q46 ; riskUnanswered empêche de conclure à la sécurité sans « Non » explicite.
 *   Ce n'est jamais un diagnostic.
 */
export function computeResult(answers: Record<number, Answer>): AssessmentResult {
  const sums: Partial<Record<SectionId, { s: number; c: number }>> = {};
  let scoredCount = 0;
  for (const question of QUESTIONS) {
    const v = answerValue(question, answers[question.n]);
    if (v === null) continue;
    const acc = (sums[question.section] ??= { s: 0, c: 0 });
    acc.s += v;
    acc.c += 1;
    scoredCount += 1;
  }

  const sectionScores: Partial<Record<SectionId, number>> = {};
  for (const id of SECTION_IDS) {
    const acc = sums[id];
    if (acc && acc.c > 0) sectionScores[id] = acc.s / (4 * acc.c);
  }

  const distress = DISTRESS_SECTIONS.map((id) => sectionScores[id]).filter((v): v is number => v !== undefined);
  const globalIndex = distress.length ? distress.reduce((a, b) => a + b, 0) / distress.length : null;
  const maxDistressSection = distress.length ? Math.max(...distress) : 0;

  const riskFlag = QUESTIONS.some((x) => isRiskAnswer(x.n, answers[x.n]));
  const heavyFlag = answers[41] === "yes";
  // On ne conclut jamais que la personne est en sécurité si elle n'a pas répondu « Non » aux questions de risque.
  const riskUnanswered = !riskFlag && QUESTIONS.some((x) => x.role === "risk" && answers[x.n] !== "no");

  // Règles d'orientation (SEUILS PROVISOIRES), évaluées de la plus grave à la moins grave :
  let level: Level = 1;
  if (riskFlag) {
    level = 4; // toute réponse à risque en section H, quel que soit le score
  } else if (
    heavyFlag ||
    (globalIndex ?? 0) >= THRESHOLDS.level3Global ||
    maxDistressSection >= THRESHOLDS.level3Section
  ) {
    level = 3;
  } else if ((globalIndex ?? 0) >= THRESHOLDS.level2Global || maxDistressSection >= THRESHOLDS.level2Section) {
    level = 2;
  }

  const hardestSections = (Object.entries(sectionScores) as [SectionId, number][])
    .filter(([id, v]) => id !== "H" && v >= THRESHOLDS.hardSection)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

  return {
    level,
    sectionScores,
    globalIndex,
    hardestSections,
    riskFlag,
    heavyFlag,
    riskUnanswered,
    scoredCount,
    lowData: scoredCount < THRESHOLDS.minScoredAnswers,
    wantsSupport: answers[40] === "yes",
  };
}

/** Résumé minimal partageable avec IPsy : niveau + sections, jamais les réponses. */
export type AssessmentSummary = { level: Level; sections: SectionId[] };

/**
 * Réduit un résultat au strict minimum partageable avec le chat.
 * @param r Résultat de computeResult.
 * @returns {level, sections} (avec « H » en cas de risque), jamais les réponses. Envoyé seulement si la
 *   personne active le partage, désactivé par défaut.
 */
export function toSummary(r: AssessmentResult): AssessmentSummary {
  return { level: r.level, sections: r.riskFlag ? [...r.hardestSections, "H"] : r.hardestSections };
}

/**
 * Validation côté serveur d'un résumé reçu du client, avant son ajout au prompt.
 * @param x Valeur brute reçue par /api/chat.
 * @returns {level, sections} nettoyé (niveau 1–4, sections A–H connues, sans doublon), ou null si
 *   invalide. Tout autre champ est ignoré : aucune réponse au questionnaire ne peut atteindre l'IA.
 */
export function parseSummary(x: unknown): AssessmentSummary | null {
  if (!x || typeof x !== "object") return null;
  const { level, sections } = x as { level?: unknown; sections?: unknown };
  if (level !== 1 && level !== 2 && level !== 3 && level !== 4) return null;
  if (!Array.isArray(sections)) return null;
  const clean = [...new Set(sections.filter((s): s is SectionId => SECTION_IDS.includes(s as SectionId)))];
  return { level, sections: clean.slice(0, 8) };
}
