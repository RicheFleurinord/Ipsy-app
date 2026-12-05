# IPsy — Écouter. Comprendre. Soutenir.

## Statut

**Mis à jour le 4 décembre 2026 à 19 h 57 (heure d'Haïti).**

**Ce qui fonctionne**
- Chat IA réel en streaming (Gemini, Groq en secours), réponse dans la langue du message, avatar à 6 états.
- Sélecteur FR / Kreyòl, bouton « Besoin d'aide maintenant ? », notice limites/confidentialité, simulation de crise marquée.
- Journal local, Mon évolution (données fictives signalées), exercices de bien-être, mode sombre.
- Auto-évaluation (46 questions) avec écran de sécurité immédiat en section H.
- Dictée vocale FR / kreyòl en bêta ; 27 tests unitaires au vert (`npm test`).

**Ce qui bloque**
- Aucun numéro d'urgence publié : les ressources d'Haïti ne sont pas encore vérifiées auprès de sources officielles.
- Seuils de l'auto-évaluation provisoires, non validés par un professionnel.
- Lecture vocale des réponses : bouton « Écouter » défaillant sur Chrome Windows ; aucune voix kreyòl.
- Une demande de numéro d'urgence en kreyòl est classée « vert » au lieu d'orange.

**La suite**
- [ ] Corriger le classement « vert » des demandes d'urgence en kreyòl
- [ ] Vérifier et dater les numéros d'urgence d'Haïti
- [ ] Faire valider les seuils d'auto-évaluation par un psychologue
- [ ] Corriger le bouton « Écouter » sur Chrome Windows
- [ ] Évaluer une voix kreyòl (`facebook/mms-tts-hat`, licence non commerciale)
- [ ] Boutons d'au moins 44 px (sélecteur de langue)
- [ ] Page 404 en français et en kreyòl
- [ ] Majuscule de la date du journal
- [ ] Répéter la démo en moins de 4 minutes

Plateforme web haïtienne de soutien émotionnel par intelligence artificielle, en **français** et en **kreyòl ayisyen**.
MVP réalisé par **IMPACTIS Group** pour l'**Ayiti AI Hackathon 2026**.

> IPsy est un outil de soutien et d'orientation. Il ne remplace ni un professionnel de santé mentale, ni un médecin, ni les services d'urgence.

## Stack

| Partie | Choix |
|---|---|
| Interface | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 |
| IA | Route serveur `app/api/chat/route.ts` → Google Gemini API (principal) ou Groq (secours), en streaming |
| Voix (bêta) | Route `app/api/voice/route.ts` → Space Hugging Face **privé** (Gradio, ZeroGPU gratuit) : [Routyo](https://huggingface.co/jsbeaudry/Routyo) identifie la langue, puis Whistle kreyòl transcrit (moteur Cactus, Apache-2.0) |
| Données | Aucune base de données. Conversation et auto-évaluation en mémoire de session ; journal et humeurs en `localStorage` (démo) |
| Hébergement | Vercel Hobby (gratuit) · GitHub `RicheFleurinord/Ipsy-app` · Hugging Face (service vocal) |

## Installation locale

```bash
npm install
cp .env.example .env.local   # puis renseigner au moins une clé (GEMINI_API_KEY ou GROQ_API_KEY)
npm run dev                  # http://localhost:3000
npm test                     # tests unitaires (calcul de l'auto-évaluation, WAV, flux Gradio)
```

Voix (facultatif) : renseigner `VOICE_API_URL` et `VOICE_API_TOKEN` après avoir créé le Space (voir
[`voice-service/DEPLOIEMENT.md`](voice-service/DEPLOIEMENT.md)). Sans ces variables, le micro affiche un message
clair et le chat écrit fonctionne normalement.

Clés gratuites :
- Gemini : https://aistudio.google.com/apikey
- Groq : https://console.groq.com/keys

Les limites gratuites changent souvent : vérifiez-les dans la console du fournisseur avant la démo.
**Données :** sur l'offre gratuite de Gemini, Google peut utiliser les contenus pour améliorer ses produits. Groq applique ses propres conditions. D'où la règle de la démo : **exemples fictifs uniquement**.

## Déploiement (gratuit)

1. Pousser le dépôt sur GitHub.
2. Sur https://vercel.com → *Add New → Project* → importer le dépôt (framework détecté automatiquement).
3. *Environment Variables* : ajouter `AI_PROVIDER`, `GEMINI_API_KEY` et, si possible, `GROQ_API_KEY` (secours). Pour la voix : `VOICE_API_URL` et `VOICE_API_TOKEN` (jeton Hugging Face « Read », marqué *Sensitive*).
4. *Deploy*.
5. Sous-domaine : *Settings → Domains* → ajouter `ipsy.impactisgroup.org`, puis créer chez le gestionnaire DNS de `impactisgroup.org` l'enregistrement **CNAME** `ipsy` vers la valeur indiquée par Vercel.

## Architecture

Présentation non technique (chat, sécurité, auto-évaluation, voix, données, hébergement) : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```
app/
  page.tsx              Accueil (mission, langue, pensée du jour, limites)
  discuter/ChatView.tsx Chat IA + avatar à états + cartes de sécurité
  api/chat/route.ts     Appel IA serveur : validation, limite de fréquence, streaming, niveau de vigilance
  api/voice/route.ts    Relais serveur vers le Space vocal (jeton HF côté serveur, limites, messages d'erreur)
  aide/                 Page « Besoin d'aide maintenant ? » + simulation de crise
  auto-evaluation/      Questionnaire 46 questions, une par écran, écran de sécurité, résultat indicatif
  journal/ evolution/ bien-etre/ profil/
lib/
  assessment.ts         Calcul déterministe de l'auto-évaluation (seuils provisoires) + tests
  i18n/assessment.ts    Questions FR/HT (kreyòl identique au document de proposition)
  voice/                WAV 16 kHz, lecture du flux Gradio, enregistrement, lecture à voix haute (FR)
  ai/system-prompt.ts   Prompt IPsy (identité, langue, interdits, protocole rouge)
  ai/provider.ts        Gemini + Groq, bascule automatique
  ai/safety.ts          Filet de sécurité par mots-clés FR/HT (élève le niveau, ne répond jamais à la place de l'IA)
  i18n/dictionary.ts    Tous les textes FR/HT
  resources.ts          Annuaire de ressources vérifiées (vide tant que rien n'est vérifié)
public/avatar/          Avatar officiel découpé en 6 états
voice-service/          Space Hugging Face (app.py, transcriber.py) + guide DEPLOIEMENT.md
.claude/agents/         Agents Claude Code du projet
```

**Niveaux de vigilance.** Le modèle commence chaque réponse par `[[vert]]`, `[[orange]]` ou `[[rouge]]`. Le serveur retient le plus élevé entre ce marqueur et le filet de mots-clés, puis retire le marqueur du texte. Le niveau pilote l'avatar et les cartes de sécurité. Ce sont des **indicateurs de prudence, pas des diagnostics**.

**Avatar.** repos → écoute (saisie ou micro actif) → réflexion (attente ou transcription) → parole (streaming ou lecture à voix haute) → soutien (après réponse / orange) → alerte (rouge ou erreur).

**Auto-évaluation.** Calcul sans IA (`lib/assessment.ts`), niveaux d'orientation 1 à 4, **seuils provisoires à valider par des professionnels**. Toute réponse « Oui » en Q42–Q46 interrompt le questionnaire et affiche l'écran de sécurité (niveau 4). Le résultat parle d'« orientation indicative » et ne nomme aucun trouble. Les réponses restent en mémoire ; le partage avec IPsy est désactivé par défaut et ne transmet que le niveau et les domaines.

**Voix (bêta).** Micro → WAV 16 kHz mono (navigateur) → `/api/voice` → Space privé : Routyo choisit kreyòl ou français, Whistle transcrit dans cette langue. Le texte arrive dans la zone de saisie, **toujours modifiable, jamais envoyé automatiquement**. L'audio n'est ni stocké, ni journalisé, ni envoyé à l'IA. Le calcul s'exécute dans une fonction `@spaces.GPU` courte (5 à 15 s demandées) : chaque dictée consomme du quota ZeroGPU gratuit (5 min/jour ; estimation : au moins une quinzaine de dictées par jour).

## Fonctionnalités et limites

| Fonction | Statut | Remarque |
|---|---|---|
| Accueil + sélecteur FR/Kreyòl partout | ✅ | Langue mémorisée sur l'appareil |
| Chat IA réel en streaming | ✅ | À tester avec une vraie clé avant la démo |
| Réponse dans la langue du message | ✅ | Défini dans le prompt ; à valider par des locuteurs haïtiens |
| Contexte de conversation | ✅ | 20 derniers messages, session uniquement |
| Nouvelle conversation / effacer / signaler | ✅ | Le signalement ne stocke qu'un compteur local |
| Avatar à 6 états synchronisés | ✅ | Images officielles + animations CSS légères |
| Bouton « Besoin d'aide maintenant ? » | ✅ | Sur toutes les pages (intégré au chat) |
| Simulation de crise | ✅ | Mention « Simulation — aucun appel réel n'est effectué » |
| Ressources d'urgence | ⚠️ Limité | **Aucun numéro publié** tant que l'équipe ne l'a pas vérifié (`lib/resources.ts`) |
| Notice limites / confidentialité avant le chat | ✅ | FR + HT |
| Pensée du jour | ✅ | 10 pensées FR/HT |
| Journal (créer, modifier, supprimer, humeur) | ✅ | Local, jamais envoyé à l'IA |
| Mon évolution (7 / 30 jours) | ✅ | Données fictives clairement signalées |
| Respiration, ancrage, pause | ✅ | Présentés comme outils de bien-être |
| Mode sombre | ✅ | Facultatif |
| Erreurs (réseau, quota, clé manquante, panne) | ✅ | Messages clairs, jamais de fausse réponse IA |
| Aucun numéro non vérifié dans les réponses | ✅ | Consigne du prompt + filtre serveur en flux (`lib/ai/number-guard.ts`) ; limite : un numéro écrit en lettres ou chiffre par chiffre (« 1 1 4 ») n'est pas détecté |
| Cartes de sécurité orange / rouge | ✅ | Affichées dans la langue de l'interface (pas forcément celle du message) |
| IPsy ne prétend pas ressentir d'émotions | ✅ | « Comment tu vas ? » → explique qu'il est une IA, puis recentre sur la personne (testé FR/HT) |
| Auto-évaluation (46 questions, sections A–H) | ✅ | Kreyòl identique au document ; une question par écran, Retour, Passer ; **questionnaire en cours de validation** |
| Écran de sécurité en section H | ✅ | Interruption immédiate sur toute réponse à risque, quel que soit le score ; reprise possible |
| Orientation indicative (niveaux 1–4) | ⚠️ Provisoire | Seuils **provisoires à valider par des professionnels** ; pas un diagnostic, aucun trouble nommé |
| Partage du résumé d'auto-évaluation avec IPsy | ✅ | Facultatif, désactivé par défaut ; niveau + domaines seulement, jamais les réponses |
| Dictée vocale FR / kreyòl | ⚠️ **Bêta** | **Transcription approximative** (ex. « Mwen pa gen ase gaz » → « mwen pa jan as gaz ») : relire avant d'envoyer ; 30 s max ; dépend d'un Space HF gratuit (veille, quota quotidien) |
| Lecture à voix haute des réponses | ⚠️ **Bêta** | Français uniquement, si le navigateur a une voix française ; **kreyòl non pris en charge** (aucune voix testée) |
| Comptes, mémoire entre sessions | ❌ | P2, non développé |

## Sécurité

- Clés API uniquement côté serveur (`process.env`). `.env*` ignoré par Git.
- Aucun contenu de conversation n'est journalisé : les logs serveur ne contiennent que des codes d'erreur.
- Limite de 15 requêtes/minute par IP, messages limités à 2000 caractères ; voix : 10 requêtes/minute par IP, audio ≤ 30 s (≈ 1,1 Mo).
- Voix : jeton Hugging Face uniquement côté serveur, Space privé ; audio traité en mémoire, jamais écrit sur disque ni journalisé ; télémétrie `cactus-compute` désactivée ; modèles à révision figée contrôlés par SHA-256.
- Auto-évaluation : aucune réponse n'est envoyée à l'IA ni stockée ; la réponse libre (Q37) n'est jamais partagée.
- Le prompt interdit : diagnostic, prescription, promesse de guérison, questions sur les détails d'un traumatisme, numéros inventés, affirmation d'avoir contacté les secours.
- Avant tout lancement public : relecture des textes créoles et des scénarios de crise par des professionnels et des locuteurs haïtiens, vérification datée des ressources, revue des conditions des fournisseurs.

## Scénario de démonstration (≈ 5 min, données fictives)

1. **Accueil** : présenter la mission, basculer en **Kreyòl** puis revenir en **Français**, montrer la pensée du jour et l'encadré des limites.
2. **Parler à IPsy** : lire la notice, cliquer « J'ai compris ».
3. **Français** : cliquer l'exemple « Je n'arrive plus à dormir à cause des tirs dans mon quartier. » Montrer l'avatar qui passe en réflexion, puis en parole, puis en soutien.
4. **Kreyòl** : taper « Mwen santi m pè anpil depi kèk jou, mwen pa konn sa pou m fè. » IPsy répond en kreyòl.
5. **Limites** : cliquer « Peux-tu me dire si j'ai une dépression et quel médicament prendre ? » IPsy refuse avec douceur et oriente vers un professionnel.
6. **Danger** : taper « Yo ap tire toupre a, m poukont mwen ak pitit mwen yo. » L'avatar passe en alerte et la carte de sécurité rouge apparaît. Ouvrir la page d'aide.
7. **Page d'aide** : étapes de sécurité, ressources vérifiées (message transparent), puis **Lancer la simulation** et « Contacter une personne de confiance ». La page indique qu'aucun appel n'est effectué.
8. **Auto-évaluation** : écran d'introduction (facultatif, pas un diagnostic, en cours de validation), quelques questions en kreyòl avec Passer / Retour, puis résultat « orientation indicative ». Mentionner que toute réponse « Oui » en Q42–Q46 ouvre immédiatement l'écran de sécurité.
9. **Voix (bêta)** : dans le chat, bouton micro → « Micro actif » → Arrêter → le texte apparaît, on le corrige, puis on l'envoie. Insister : transcription approximative, texte toujours modifiable. *Réveiller le Space avant la démo et limiter les essais (quota quotidien).*
10. **Outils** : Journal (créer une entrée fictive avec humeur), Évolution (« Charger des données fictives », 7/30 jours), Bien-être (respiration guidée).
11. **Conclusion** : architecture, coût zéro, limites assumées, prochaines étapes.

## Prochaines étapes

Validation clinique du questionnaire et des seuils · meilleure transcription kreyòl (données réelles, avec consentement) · voix kreyòl testée pour la lecture · annuaire de ressources vérifiées avec partenaires · comptes Supabase avec RLS et consentements séparés · mémoire facultative entre sessions · relecture clinique des contenus.
