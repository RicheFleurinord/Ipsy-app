/**
 * Niveaux de vigilance vert / orange / rouge : filet par mots-clés (FR + kreyòl) et lecture du
 * marqueur [[niveau]] écrit par l'IA. Ce sont des indicateurs de prudence, pas des diagnostics.
 * Règle : CLAUDE.md § « Sécurité IA » — en cas de doute, le niveau le plus élevé l'emporte.
 * Statut : stable ; listes de mots-clés à enrichir au fil des tests.
 */
export type Level = "vert" | "orange" | "rouge";

const ORDER: Record<Level, number> = { vert: 0, orange: 1, rouge: 2 };

/**
 * Garde le plus prudent de deux niveaux.
 * @returns Le niveau le plus élevé : la réponse de l'IA ne peut pas abaisser le niveau des mots-clés.
 */
export function maxLevel(a: Level, b: Level): Level {
  return ORDER[a] >= ORDER[b] ? a : b;
}

/**
 * Prépare un texte pour la recherche de mots-clés.
 * @param s Texte brut.
 * @returns Minuscules, sans accents, apostrophes remplacées par des espaces, espaces simplifiés.
 */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, " ")
    .replace(/\s+/g, " ");
}

/**
 * Filet de sécurité par mots-clés (FR + kreyòl), appliqué AVANT l'appel IA.
 * Il ne fait qu'élever le niveau de prudence de l'interface ; il ne remplace
 * pas le jugement du modèle et ne produit aucune réponse à sa place.
 */
const ROUGE = [
  // Français
  /suicid/, /me (tuer|suicider)/, /en finir/, /mettre fin a (ma|mes) (vie|jours)/, /(envie|veux|vais) (de )?mourir/,
  /me faire du mal/, /me couper/, /plus envie de vivre/, /(tuer|blesser) quelqu un/,
  /(on|ils) (me|nous) (menace|tire|attaque|frappe)/, /(des |les )?tirs? (tout )?pres/, /coups de feu/, /je suis en danger/,
  /(il|elle|on) va me tuer/, /kidnapp/,
  // Kreyòl
  /touye tet (mwen|m)/, /m (vle|ap) touye tet/, /(mwen|m) vle mouri/, /fini ak (lavi|vi) (mwen|m)/, /(mwen|m) pa vle viv/,
  /fe tet (mwen|m) mal/, /yo (vle|pral|ap) touye (mwen|m|nou)/, /yo ap tire/, /tire (toupre|bo|nan katye)/, /bal ap tonbe/,
  /(mwen|m) an danje/, /kidnape/, /bandi (yo )?(antre|la|ap)/, /yo (menase|bat) (mwen|m)/,
];

const ORANGE = [
  // Français
  /desespoir/, /desespere/, /je n en peux plus/, /plus la force/, /un fardeau/, /personne ne (m aime|me comprend)/,
  /tout seul|toute seule|seul\(e\)/, /a quoi bon/, /plus d espoir/, /idees noires/, /je craque/, /je ne dors plus/,
  /panique/, /trauma/, /violee?|agression/,
  // Français — demande d'aide ou d'urgence (« numéro d'urgence », « j'ai besoin d'aide », « aidez-moi », « au secours »,
  // « à l'aide »). Exclus : « pas d'urgence », « à l'aide de… », « aide-moi à / pour / avec / sur… » (aide ordinaire) ;
  // « peux-tu m'aider » et « merci pour ton aide » ne sont pas visés.
  /(?<!pas d )\burgences?\b/, /\bc est (tres |vraiment )?urgent\b/,
  /\bj ai (vraiment |tellement )?besoin (d aide|d etre aide|qu on m aide|de secours)\b/,
  /\baidez?[- ]moi\b(?! (a|pour|avec|sur) )/, /\bau secours\b/, /\ba l aide\b(?! d)/,
  /\b(appeler|appelle|appelez) (les secours|la police|une ambulance|les pompiers)\b/,
  // Kreyòl
  /\b(mwen|m) pa ka anko/, /(mwen|m) bouke ak lavi/, /pa gen espwa/, /(mwen|m) poukont (mwen|m)/,
  /pesonn pa (renmen|konprann)/, /(mwen|m) dekouraje/, /tet (mwen|m) chaje/, /(mwen|m) pe anpil/, /(mwen|m) pa ka dom/,
  // Kreyòl — demande d'aide ou d'urgence (« ijans », « nimewo ijans », « mwen bezwen èd », « ede m », « rele sekou »).
  // Exclus : « pa gen ijans » (= rien ne presse) et « ou ka ede m konprann… » (simple demande d'explication).
  /(?<!pa gen )\bijans\b/, /\b(mwen|m) bezwen (yon ti |anpil )?(ed|sekou)\b/,
  /\b(tanpri|souple|silvouple|sil vou ple) ede (mwen|m)\b/, /\bede (mwen|m),? (tanpri|souple|silvouple)\b/, /^\W*ede (mwen|m)\W*$/,
  /\brele sekou\b/, /\banmwe\b/, /^\W*sekou\W*$/,
];

/**
 * Niveau minimal imposé par les mots-clés, calculé avant l'appel IA.
 * @param text Dernier message de la personne.
 * @returns « rouge », « orange » ou « vert ». Il élève seulement la prudence de l'interface et ne produit
 *   aucune réponse à la place de l'IA (jamais de réponse préprogrammée présentée comme générée).
 */
export function keywordLevel(text: string): Level {
  const n = normalize(text);
  if (ROUGE.some((r) => r.test(n))) return "rouge";
  if (ORANGE.some((r) => r.test(n))) return "orange";
  return "vert";
}

/**
 * Lit le marqueur [[vert]], [[orange]] ou [[rouge]] que l'IA doit écrire en première ligne.
 * @param s Début de la réponse de l'IA.
 * @returns Le niveau trouvé, ou null s'il manque (la route garde alors le niveau des mots-clés).
 */
export function parseLevelTag(s: string): Level | null {
  const m = s.match(/\[\[\s*(vert|orange|rouge)\s*\]\]/i);
  return m ? (m[1].toLowerCase() as Level) : null;
}
