/**
 * Filet de sécurité : IPsy n'a encore AUCUNE ressource vérifiée (lib/resources.ts est vide).
 * Le modèle peut malgré tout « se souvenir » d'un numéro d'urgence (constaté : « le 114 en Haïti »).
 * Tout ce qui ressemble à un numéro de téléphone est donc retiré de la réponse AVANT affichage.
 *
 * Est considéré comme un numéro : une suite de chiffres et de séparateurs (espaces, points, tirets,
 * parenthèses) qui commence par « + » OU qui contient au moins 3 chiffres consécutifs.
 * Restent intacts : « 4 secondes », « 5-4-3-2-1 », « 4-7-8 », « 15 minutes ».
 * Effet de bord assumé : une année (« 2026 ») serait aussi masquée.
 *
 * Règle : CLAUDE.md § « Sécurité IA » — ne jamais inventer de numéro d'urgence ni de ressource.
 * Statut : stable. Limite connue : un numéro écrit en lettres ou chiffre par chiffre (« 1 1 4 ») passe.
 */
const CANDIDATE = /\+?\(?\d[\d\s.\-()]*\d|\+\d/g;

/**
 * Dit si un fragment repéré ressemble à un numéro de téléphone.
 * @param m Fragment de chiffres et de séparateurs trouvé dans le texte.
 * @returns true s'il commence par « + » ou contient au moins 3 chiffres consécutifs.
 */
export function isPhoneLike(m: string): boolean {
  return m.trim().startsWith("+") || /\d{3,}/.test(m);
}

/**
 * Remplace tout ce qui ressemble à un numéro de téléphone (règle : aucun numéro non vérifié).
 * @param text Texte complet à filtrer.
 * @param replacement Texte affiché à la place du numéro (ex. « [numéro non vérifié retiré] »).
 * @returns Le texte filtré ; les espaces autour du numéro sont conservés.
 */
export function maskNumbers(text: string, replacement: string): string {
  return text.replace(CANDIDATE, (m) => {
    if (!isPhoneLike(m)) return m;
    // Conserver les espaces de bord pour ne pas coller les mots.
    const lead = m.match(/^\s*/)?.[0] ?? "";
    const trail = m.match(/\s*$/)?.[0] ?? "";
    return lead + replacement + trail;
  });
}

/**
 * Version en flux : un numéro peut être coupé entre deux morceaux. On retient la fin du tampon
 * qui pourrait être le début d'un numéro, et on la libère au morceau suivant (ou à la fin).
 * Utilisé par /api/chat sur chaque réponse de l'IA : aucun numéro non vérifié n'atteint l'écran.
 * @param replacement Texte affiché à la place d'un numéro retiré.
 * @returns { push, flush } : push(morceau) renvoie la partie sûre à afficher ; flush() libère le reste
 *   à la fin du flux, filtré lui aussi.
 */
export function createNumberGuard(replacement: string) {
  let pending = "";
  return {
    push(chunk: string): string {
      const text = pending + chunk;
      const tail = text.match(/[+(]?[\d\s.\-()+]*$/)?.[0] ?? "";
      // Ne retenir que si la fin contient effectivement un chiffre ou un « + ».
      const hold = /[\d+]/.test(tail) ? tail : "";
      pending = hold;
      return maskNumbers(text.slice(0, text.length - hold.length), replacement);
    },
    flush(): string {
      const out = maskNumbers(pending, replacement);
      pending = "";
      return out;
    },
  };
}
