"use client";

/**
 * État de l'auto-évaluation pendant la session : réponses, question affichée, phase, partage.
 * Règle : CLAUDE.md § « Auto-évaluation » — réponses en mémoire seulement, jamais stockées ni envoyées ;
 * seul le résumé {level, sections} peut partir vers le chat, si la personne l'active.
 * Statut : stable (le calcul, lui, est provisoire : voir lib/assessment.ts).
 */

import { useSyncExternalStore } from "react";
import type { Answer, AssessmentSummary } from "./assessment";

/**
 * État du questionnaire, en mémoire uniquement (aucun localStorage, aucun envoi) :
 * il survit à la navigation entre pages et disparaît au rechargement.
 */
export type AssessmentState = {
  answers: Record<number, Answer>;
  /** Index (0–45) de la question affichée. */
  index: number;
  phase: "intro" | "question" | "safety" | "result";
  /** Résumé partagé avec le chat (désactivé par défaut). Jamais les réponses brutes. */
  shared: AssessmentSummary | null;
};

const INITIAL: AssessmentState = { answers: {}, index: 0, phase: "intro", shared: null };
let state: AssessmentState = INITIAL;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const assessmentStore = {
  get: () => state,
  set(patch: Partial<AssessmentState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  /** Efface toutes les réponses ET le résumé partagé. */
  clear() {
    state = INITIAL;
    listeners.forEach((l) => l());
  },
};

export function useAssessment() {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}
