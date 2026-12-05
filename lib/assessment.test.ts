/**
 * Tests du calcul de l'auto-évaluation (niveaux, écran de sécurité, partage minimal).
 * Règle : CLAUDE.md § « Auto-évaluation ». Seuils provisoires : mettre à jour ces tests s'ils changent.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeResult,
  isRiskAnswer,
  parseSummary,
  QUESTIONS,
  toSummary,
  TOTAL_QUESTIONS,
  type Answer,
} from "./assessment.ts";

/** Remplit toutes les questions comptées : fréquence = f, Oui/Non selon le sens « difficile ». */
function fill(f: 0 | 1 | 2 | 3 | 4, hard: boolean): Record<number, Answer> {
  const a: Record<number, Answer> = {};
  for (const q of QUESTIONS) {
    if (q.role === "risk" || q.role === "heavy") a[q.n] = "no";
    else if (q.scale === "freq") a[q.n] = f;
    else if (q.scale === "exp") a[q.n] = q.role === "reverse" ? (hard ? "no" : "yes") : hard ? "yes" : "no";
  }
  return a;
}

test("46 questions, 8 sections, Q37 en réponse libre", () => {
  assert.equal(TOTAL_QUESTIONS, 46);
  assert.deepEqual(QUESTIONS.map((q) => q.n), Array.from({ length: 46 }, (_, i) => i + 1));
  assert.equal(new Set(QUESTIONS.map((q) => q.section)).size, 8);
  assert.equal(QUESTIONS.find((q) => q.n === 37)?.scale, "open");
  assert.deepEqual(QUESTIONS.filter((q) => q.role === "risk").map((q) => q.n), [42, 43, 44, 45, 46]);
});

test("aucune réponse → niveau 1, résultat signalé peu fiable", () => {
  const r = computeResult({});
  assert.equal(r.level, 1);
  assert.equal(r.globalIndex, null);
  assert.equal(r.lowData, true);
  assert.deepEqual(r.hardestSections, []);
});

test("réponses faibles → niveau 1", () => {
  const r = computeResult(fill(0, false));
  assert.equal(r.level, 1);
  assert.equal(r.globalIndex, 0);
  assert.equal(r.lowData, false);
});

test("réponses « Parfois » → niveau 2", () => {
  const r = computeResult(fill(2, false));
  assert.equal(r.level, 2);
  assert.ok(r.globalIndex! >= 0.35 && r.globalIndex! < 0.6);
});

test("réponses « Souvent » → niveau 3, sections difficiles triées", () => {
  const r = computeResult(fill(3, true));
  assert.equal(r.level, 3);
  assert.equal(r.hardestSections.length, 3);
  assert.ok(!r.hardestSections.includes("H"));
});

test("une seule section très élevée suffit pour le niveau 3", () => {
  const a = fill(0, false);
  for (const n of [6, 7, 8, 9, 10]) a[n] = 4; // section B au maximum
  const r = computeResult(a);
  assert.equal(r.level, 3);
  assert.deepEqual(r.hardestSections, ["B"]);
});

test("Q41 « Oui » impose au moins le niveau 3", () => {
  const a = fill(0, false);
  a[41] = "yes";
  assert.equal(computeResult(a).level, 3);
});

for (const n of [42, 43, 44, 45, 46]) {
  test(`Q${n} « Oui » → niveau 4 même si tout le reste est faible`, () => {
    const a = fill(0, false);
    a[n] = "yes";
    const r = computeResult(a);
    assert.equal(r.level, 4);
    assert.equal(r.riskFlag, true);
    assert.ok(isRiskAnswer(n, "yes"));
    assert.deepEqual(toSummary(r).sections, ["H"]);
  });
}

test("niveau 4 déclenché même avec une seule réponse au total", () => {
  assert.equal(computeResult({ 44: "yes" }).level, 4);
});

test("« Non », « Je préfère ne pas répondre » et « Passer » en section H ne déclenchent pas le niveau 4", () => {
  for (const v of ["no", "na", "skip"] as const) {
    assert.equal(isRiskAnswer(43, v), false);
    assert.notEqual(computeResult({ 42: v, 43: v, 44: v, 45: v, 46: v }).level, 4);
  }
});

test("une réponse « Oui » hors section H n'est jamais un signal de risque", () => {
  assert.equal(isRiskAnswer(1, "yes"), false);
  assert.equal(isRiskAnswer(41, "yes"), false);
});

test("questions passées ou « préfère ne pas répondre » exclues du calcul", () => {
  const a = fill(0, false);
  for (const n of [6, 7, 8, 9]) a[n] = "skip";
  a[10] = 4; // seule réponse comptée en B
  const r = computeResult(a);
  assert.equal(r.sectionScores.B, 1);
});

test("questions inversées : « Non » à « Te sens-tu en sécurité ? » compte comme difficulté", () => {
  assert.equal(computeResult({ 2: "no" }).sectionScores.A, 1);
  assert.equal(computeResult({ 2: "yes" }).sectionScores.A, 0);
});

test("texte libre (Q37) et questions d'information non comptés", () => {
  const r = computeResult({ 37: { text: "Prier, parler à ma sœur" }, 38: "no", 39: "no", 40: "yes" });
  assert.equal(r.scoredCount, 0);
  assert.equal(r.wantsSupport, true);
});

test("questions de sécurité passées → riskUnanswered, sans niveau 4", () => {
  const a = fill(0, false);
  a[43] = "skip";
  const r = computeResult(a);
  assert.equal(r.riskUnanswered, true);
  assert.equal(r.level, 1);
  assert.equal(computeResult({}).riskUnanswered, true);
  assert.equal(computeResult(fill(0, false)).riskUnanswered, false);
  assert.equal(computeResult({ 42: "yes" }).riskUnanswered, false); // déjà niveau 4
});

test("parseSummary n'accepte que niveau et sections valides", () => {
  assert.deepEqual(parseSummary({ level: 2, sections: ["B", "X", "B", "D"] }), { level: 2, sections: ["B", "D"] });
  assert.equal(parseSummary({ level: 5, sections: [] }), null);
  assert.equal(parseSummary({ level: "2", sections: [] }), null);
  assert.equal(parseSummary({ level: 2 }), null);
  assert.equal(parseSummary(null), null);
});
