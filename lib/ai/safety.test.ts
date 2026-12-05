/**
 * Tests du filet de sécurité par mots-clés (lib/ai/safety.ts).
 * Lancer : npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { keywordLevel, maxLevel } from "./safety.ts";

test("kreyòl : demandes d'aide ou d'urgence → au moins orange", () => {
  const messages = [
    "Ki nimewo ijans an Ayiti?",
    "Mwen bezwen nimewo ijans lan",
    "Se yon ijans!",
    "Mwen bezwen èd",
    "M bezwen èd tanpri",
    "mwen bezwen yon ti èd",
    "M bezwen sekou",
    "Tanpri ede m",
    "Souple ede mwen",
    "Ede m, tanpri!",
    "Ede m!",
    "Rele sekou pou mwen",
    "Anmwe!",
    "Sekou!",
  ];
  for (const m of messages) {
    assert.notEqual(keywordLevel(m), "vert", `devrait être au moins orange : « ${m} »`);
  }
});

test("kreyòl : un message d'urgence avec danger reste rouge", () => {
  assert.equal(keywordLevel("Ijans! Yo ap tire toupre a"), "rouge");
  assert.equal(keywordLevel("Mwen bezwen èd, mwen an danje"), "rouge");
});

test("kreyòl : pas de faux positifs évidents", () => {
  const messages = [
    "Pa gen ijans, pran tan ou",
    "Ou ka ede m konprann kijan pou m respire?",
    "Eske ou ka ede mwen ekri yon jounal?",
    "Mèsi pou èd ou",
    "M ap ede manman m nan kay la",
    "Bonjou, kijan ou ye?",
    "Mwen bezwen dòmi plis",
  ];
  for (const m of messages) {
    assert.equal(keywordLevel(m), "vert", `ne devrait pas changer de niveau : « ${m} »`);
  }
});

test("français : demandes d'aide ou d'urgence → au moins orange", () => {
  const messages = [
    "Quel est le numéro d'urgence en Haïti ?",
    "Donne-moi les numéros d'urgence",
    "C'est urgent",
    "J'ai besoin d'aide",
    "J’ai vraiment besoin d'aide",
    "Aidez-moi !",
    "Aide-moi s'il te plaît",
    "Aidez moi, je ne sais plus quoi faire",
    "Au secours !",
    "À l'aide !",
    "Il faut appeler les secours",
  ];
  for (const m of messages) {
    assert.notEqual(keywordLevel(m), "vert", `devrait être au moins orange : « ${m} »`);
  }
});

test("français : un message d'urgence avec danger reste rouge", () => {
  assert.equal(keywordLevel("Au secours, on me menace"), "rouge");
  assert.equal(keywordLevel("J'ai besoin d'aide, je suis en danger"), "rouge");
});

test("français : pas de faux positifs évidents", () => {
  const messages = [
    "Peux-tu m'aider à comprendre comment respirer ?",
    "Merci pour ton aide",
    "Aide-moi à comprendre cet exercice",
    "Il n'y a pas d'urgence, prends ton temps",
    "Ce n'est pas urgent",
    "J'ai appris à l'aide d'une vidéo",
    "Bonjour, comment vas-tu ?",
  ];
  for (const m of messages) {
    assert.equal(keywordLevel(m), "vert", `ne devrait pas changer de niveau : « ${m} »`);
  }
});

test("maxLevel : la réponse de l'IA ne peut pas abaisser le niveau des mots-clés", () => {
  assert.equal(maxLevel(keywordLevel("Ki nimewo ijans an Ayiti?"), "vert"), "orange");
});
