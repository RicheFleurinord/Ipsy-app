"use client";

/**
 * Lecture à voix haute des réponses d'IPsy avec la synthèse vocale du navigateur.
 * Règle : CLAUDE.md § « Voix (bêta) » — français uniquement ; le kreyòl n'est pas annoncé sans voix « ht » testée.
 * Statut : bêta.
 */

import { useCallback, useEffect, useState } from "react";

/**
 * Lecture à voix haute via la synthèse vocale du navigateur, en FRANÇAIS UNIQUEMENT.
 * Aucune voix kreyòl (ht) n'a été testée : même si le navigateur en propose une, elle n'est
 * pas utilisée et le kreyòl n'est pas annoncé comme pris en charge.
 */
function pickFrenchVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("fr"));
  return voices.find((v) => v.lang === "fr-FR" && v.localService) ?? voices.find((v) => v.lang === "fr-FR") ?? voices[0] ?? null;
}

/**
 * Gère la lecture à voix haute, un message à la fois.
 * @returns available (une voix française existe), speakingId (message en cours), speak(id, texte) et stop().
 *   Aucun texte ne passe par un serveur IPsy ; une voix locale du navigateur est préférée, mais certaines
 *   voix proposées par le navigateur fonctionnent en ligne.
 */
export function useSpeech() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const update = () => setVoice(pickFrenchVoice());
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", update);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: string, text: string) => {
      if (!voice) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, "").replace(/^\s*[-*]\s+/gm, ""));
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.95;
      u.onend = u.onerror = () => setSpeakingId((cur) => (cur === id ? null : cur));
      setSpeakingId(id);
      window.speechSynthesis.speak(u);
    },
    [voice],
  );

  return { available: !!voice, speakingId, speak, stop };
}
