/**
 * Estimation grossière de la langue d'une réponse (français ou kreyòl), uniquement pour décider
 * si la lecture à voix haute est proposée : elle ne l'est qu'en français, car aucune voix
 * kreyòl de navigateur n'a été testée. En cas de doute, on considère que c'est du kreyòl
 * (donc pas de lecture) plutôt que de lire du kreyòl avec une voix française.
 * Règle : CLAUDE.md § « Voix (bêta) » — lecture en français seulement, kreyòl non annoncé.
 * Statut : bêta.
 */
const HT = new Set([
  "mwen", "m", "ou", "w", "li", "nou", "yo", "se", "pa", "nan", "ak", "pou", "ki", "sa", "gen", "kounye",
  "konnen", "kijan", "santi", "anpil", "tankou", "lè", "kote", "moun", "fè", "bagay", "byen", "kapab", "ka", "tou",
]);
const FR = new Set([
  "je", "tu", "il", "elle", "nous", "vous", "les", "des", "est", "que", "qui", "une", "dans", "pour", "avec",
  "mais", "ce", "cette", "tes", "ton", "ta", "j", "c", "ne", "pas", "plus", "moi", "toi", "être", "suis", "es",
  "peux", "sens", "comme", "aussi", "très", "ça", "du", "le", "et", "au", "aux", "sont", "on",
  // « la », « de », « te », « bien »… existent aussi en kreyòl : volontairement absents.
]);

/**
 * Devine si une réponse est en français ou en kreyòl, à partir de mots fréquents.
 * @param text Réponse de l'IA.
 * @returns « fr » seulement avec au moins 3 mots français et une nette majorité ; sinon « ht »
 *   (dans le doute, pas de lecture à voix haute).
 */
export function guessLang(text: string): "fr" | "ht" {
  const words = text.toLowerCase().normalize("NFC").split(/[^a-zàâçéèêëîïôûùüÿòœ]+/).filter(Boolean);
  let fr = 0;
  let ht = 0;
  for (const w of words) {
    if (FR.has(w)) fr += 1;
    if (HT.has(w)) ht += 1;
  }
  // « pas » existe dans les deux langues ; une marge nette est exigée pour le français.
  return fr >= 3 && fr > ht * 1.5 ? "fr" : "ht";
}
