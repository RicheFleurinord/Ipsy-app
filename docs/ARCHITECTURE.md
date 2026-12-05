# Comment fonctionne IPsy

*Écouter. Comprendre. Soutenir.* Ce document explique, sans jargon, comment IPsy est construit et comment il protège les personnes qui l'utilisent. IPsy est un prototype réalisé pour l'Ayiti AI Hackathon 2026. Il ne remplace ni un professionnel de santé mentale ni les services d'urgence.

## 1. Le chat et l'assistant IA

- **Qui répond ?** Un modèle d'intelligence artificielle accessible gratuitement : **Google Gemini** en principal, **Groq** en secours si le premier est indisponible. La clé d'accès reste sur le serveur et n'est jamais visible dans le navigateur.
- **Quelle langue ?** IPsy répond dans la langue du message : français, kreyòl ayisyen, ou la langue dominante d'un mélange.
- **Ce que l'IA n'a pas le droit de faire.** Ses consignes interdisent de poser un diagnostic, de prescrire un médicament, de promettre une guérison, de se faire passer pour un psychologue, de demander les détails d'un traumatisme ou de prétendre avoir contacté les secours.
- **Trois niveaux de vigilance.** Chaque échange est classé **vert** (difficulté sans signe de danger), **orange** (détresse importante) ou **rouge** (danger immédiat ou intention de se faire du mal). Ce sont des indicateurs de prudence, pas des diagnostics. Deux contrôles se combinent :
  1. avant l'appel à l'IA, une liste de mots-clés en français et en kreyòl fixe un niveau minimal ;
  2. l'IA indique son propre niveau au début de sa réponse.
  Le plus élevé des deux l'emporte : l'IA ne peut jamais abaisser le niveau. En orange ou en rouge, une carte de sécurité s'affiche et l'avatar passe en alerte.
- **Aucun numéro inventé.** Un filtre retire de chaque réponse tout ce qui ressemble à un numéro de téléphone, avant qu'il s'affiche. IPsy ne publie un numéro que s'il a été vérifié auprès d'une source officielle, avec sa date de vérification. Aujourd'hui, aucun numéro n'est publié.
- **Pannes.** Si l'IA ne répond pas, IPsy affiche un message d'erreur honnête. Il ne présente jamais une réponse écrite à l'avance comme une réponse de l'IA.
- **Avatar.** L'avatar officiel change d'état pendant l'échange : écoute, réflexion, parole, soutien, alerte, repos.

## 2. La sécurité et le parcours de crise

- Le bouton **« Besoin d'aide maintenant ? »** (« Ou bezwen èd kounye a ? ») est accessible depuis toutes les pages.
- La **page d'aide** donne des étapes concrètes : rejoindre un lieu sûr, contacter une personne de confiance. Elle affiche aussi les ressources vérifiées, ou un message transparent tant qu'il n'y en a pas.
- La **simulation de crise** montre ce que ferait une version future. Elle porte la mention « Simulation — aucun appel réel n'est effectué ». **IPsy ne passe aucun appel et ne contacte personne.**

## 3. L'auto-évaluation

- Il s'agit d'un questionnaire facultatif de 46 questions, en 8 domaines (A à H), en kreyòl et en français. Il affiche une question par écran, et chaque question peut être passée.
- **Le calcul se fait sans IA**, dans le navigateur, avec des règles simples et lisibles. Le résultat est une **orientation indicative** (niveaux 1 à 4), jamais un diagnostic, et aucun trouble n'est nommé.
- **Écran de sécurité :** un seul « Oui » à l'une des questions de risque (Q42 à Q46) interrompt le questionnaire, quel que soit le score, et ouvre l'écran de sécurité.
- **Seuils provisoires :** ils doivent encore être validés par des psychologues avant tout usage réel.
- Les réponses ne sont ni enregistrées ni envoyées. La personne peut choisir de partager avec le chat un résumé limité au niveau et aux domaines difficiles. Ce partage est désactivé par défaut et ne contient jamais les réponses.

## 4. La voix (bêta)

- **Dictée :** la personne parle (30 secondes au plus), puis IPsy envoie l'enregistrement à un service privé hébergé sur **Hugging Face**. **Routyo** reconnaît la langue et **Whistle kreyòl** transcrit le message.
- Le texte s'affiche dans la zone de saisie. La personne le relit et le corrige, puis l'envoie elle-même : rien ne part automatiquement vers l'IA.
- La transcription reste **approximative**, et l'audio n'est jamais conservé.
- Le service tourne sur une offre gratuite. Il peut être **en veille** (premier essai plus lent) et il dispose d'un **quota quotidien** de calcul.
- **Lecture à voix haute** des réponses : seulement en français, avec la voix du navigateur. Aucune voix kreyòl n'a encore été testée.

## 5. Les écrans

| Écran | Rôle |
|---|---|
| **Accueil** | Mission, pensée du jour, encadré des limites, choix de la langue |
| **Discuter** | Notice de confidentialité à accepter, puis conversation avec IPsy et son avatar |
| **Auto-évaluation** | Questionnaire facultatif et orientation indicative |
| **Journal** | Notes personnelles avec humeur, à créer, modifier ou supprimer |
| **Évolution** | Courbe des humeurs sur 7 ou 30 jours, avec des données fictives clairement signalées |
| **Bien-être** | Respiration guidée, ancrage, pause |
| **Profil** | Langue, thème clair ou sombre, effacement des données de l'appareil (aucun compte) |
| **Aide** | Étapes de sécurité, ressources vérifiées, simulation de crise |

## 6. Les données

| Où ? | Quoi ? | Combien de temps ? |
|---|---|---|
| **En mémoire** (onglet ouvert) | Conversation, réponses à l'auto-évaluation | Effacées au rechargement ou à la fermeture |
| **Sur l'appareil** (navigateur) | Langue, thème, journal, humeurs, compteur de signalements | Jusqu'à ce que la personne les efface (page Profil) |
| **Envoyé à un service externe** | Messages du chat → Gemini ou Groq ; résumé d'auto-évaluation → Gemini ou Groq, seulement si la personne l'active ; enregistrement vocal → service Hugging Face | Selon les conditions de chaque fournisseur |

- **Rien n'est stocké sur un serveur IPsy :** il n'y a ni base de données ni compte, et le contenu des conversations n'est jamais écrit dans les journaux du serveur.
- **Le journal n'est jamais envoyé à l'IA.**
- Sur l'offre gratuite de Gemini, Google peut utiliser les contenus pour améliorer ses produits. Pour cette raison, la démonstration n'utilise que des exemples fictifs.

## 7. Un hébergement gratuit

| Service | Usage |
|---|---|
| **GitHub** | Code source (`RicheFleurinord/Ipsy-app`) |
| **Vercel (offre Hobby)** | Site web et routes serveur du chat et de la voix |
| **Hugging Face (Space ZeroGPU)** | Service vocal privé de transcription |
| **Gemini / Groq** | Modèles d'IA, via leurs offres gratuites |

Coût total du prototype : **zéro**. Les limites des offres gratuites changent souvent et doivent être vérifiées avant chaque démonstration.
