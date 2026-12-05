/**
 * Tests du filtre de numéros : aucun numéro non vérifié, même coupé entre deux morceaux du flux.
 * Règle : CLAUDE.md § « Sécurité IA ». Lancer avec npm test.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createNumberGuard, maskNumbers } from "./number-guard.ts";

const R = "[numéro retiré]";

test("masque les numéros, garde les petits nombres des exercices", () => {
  assert.equal(maskNumbers("appelle le 114 en Haïti", R), `appelle le ${R} en Haïti`);
  assert.equal(maskNumbers("ou le +509 2813-1919.", R), `ou le ${R}.`);
  assert.equal(maskNumbers("compose le (509) 3456 7890", R), `compose le ${R}`);
  assert.equal(maskNumbers("rele 911 kounye a", R), `rele ${R} kounye a`);
  assert.equal(maskNumbers("Inspire 4 secondes, expire 6 secondes.", R), "Inspire 4 secondes, expire 6 secondes.");
  assert.equal(maskNumbers("Ancrage 5-4-3-2-1, respiration 4-7-8, 15 minutes.", R), "Ancrage 5-4-3-2-1, respiration 4-7-8, 15 minutes.");
});

test("flux : un numéro coupé entre deux morceaux est quand même masqué", () => {
  const g = createNumberGuard(R);
  const out = g.push("Appelle le 1") + g.push("1") + g.push("4 tout de suite, puis respire 4 secondes.") + g.flush();
  assert.equal(out, `Appelle le ${R} tout de suite, puis respire 4 secondes.`);
  const g2 = createNumberGuard(R);
  assert.equal(g2.push("ou le +50") + g2.push("9 2813") + g2.push(" 1919") + g2.flush(), `ou le ${R}`);
});

test("flux : rien n'est perdu quand il n'y a pas de numéro", () => {
  const g = createNumberGuard(R);
  const parts = ["Bonjour, ", "je suis là. ", "Compte jusqu'à 5", " doucement."];
  assert.equal(parts.map((p) => g.push(p)).join("") + g.flush(), parts.join(""));
});
