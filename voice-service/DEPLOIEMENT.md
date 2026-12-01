# Déployer le service vocal IPsy sur Hugging Face (gratuit)

Le service tourne dans un **Space Gradio privé sur matériel ZeroGPU**, seule option gratuite pour un Space
Gradio d'un compte personnel. D'après la documentation Hugging Face (consultée le 1er décembre 2026), un compte gratuit
en règle (e-mail vérifié, compte de plus de 30 jours) peut héberger jusqu'à 2 Spaces ZeroGPU.

Comme dans le Space Routyo, l'identification de la langue et la transcription s'exécutent dans une fonction
`@spaces.GPU` : chaque dictée consomme un peu du **quota ZeroGPU quotidien**. Voir la section « Quota ZeroGPU »
plus bas.

---

## 1. Créer un jeton d'accès (pour que Vercel appelle le Space privé)

1. https://huggingface.co/settings/tokens → **Create new token**.
2. Type de jeton : **Read**. Nom : `ipsy-vercel-voice`.
3. Copier le jeton `hf_…` et le garder de côté : il ira **uniquement** dans Vercel (étape 6). Ne pas le committer.

> Un jeton « Read » donne accès en lecture à tous tes dépôts privés. Pour limiter ce risque, utilise un
> jeton dédié et révoque-le après le hackathon.

## 2. Créer le Space

https://huggingface.co/new-space

| Champ | Valeur |
|---|---|
| Owner | `RicheFleurinord` |
| Space name | `ipsy-voice` |
| License | `apache-2.0` |
| Select the Space SDK | **Gradio**, modèle **Blank** |
| Space hardware | **ZeroGPU** (option gratuite) |
| Visibility | **Private** |

Cliquer sur **Create Space**.

## 3. Envoyer les fichiers

Les fichiers à envoyer sont dans `voice-service/` : `app.py`, `transcriber.py`, `requirements.txt` et `README.md`.
Le `README.md` d'IPsy **remplace** celui que Hugging Face génère, car son en-tête fixe `sdk_version: 5.49.1` et
`python_version: "3.11"`.

**Option A — navigateur :** onglet **Files** → **Add file** → **Upload files** → glisser les 4 fichiers → **Commit changes to main**.

**Option B — git :**
```bash
git clone https://huggingface.co/spaces/RicheFleurinord/ipsy-voice
cp voice-service/{app.py,transcriber.py,requirements.txt,README.md} ipsy-voice/
cd ipsy-voice && git add . && git commit -m "Service vocal IPsy" && git push
# Identifiant : RicheFleurinord ; mot de passe : un jeton avec le droit Write (pas celui de Vercel).
```

## 4. Attendre le démarrage et vérifier les logs

Onglet **Logs** (ou le statut en haut de la page du Space). Au premier démarrage, le Space :
- installe `cactus-compute==4.1.0` ;
- télécharge environ 50 Mo de modèles, à révision figée, et vérifie leur empreinte SHA-256 ;
- télécharge le moteur natif, que `cactus-compute` épingle et vérifie lui-même.

On doit voir :
```
[ipsy-voice] prêt : N threads, XX.X s
* Running on local URL:  http://0.0.0.0:7860
```
Si un message `empreinte invalide pour …` apparaît, **ne pas contourner** : un fichier amont a changé et il
faut revérifier avant de mettre à jour l'empreinte dans `transcriber.py`.

Les logs ne doivent contenir que des lignes `[ipsy-voice] prêt`, `refus : <code>` ou `erreur interne : <type>`,
jamais de texte ni d'audio.

## 5. Récupérer l'URL directe

Sur la page du Space : menu **⋮** → **Embed this Space** → **Direct URL**.
Elle ressemble à `https://richefleurinord-ipsy-voice.hf.space` (sans barre finale).

Test depuis un terminal bash, avec un court WAV 16 kHz mono sous la main (`clip.wav`) :
```bash
URL=https://richefleurinord-ipsy-voice.hf.space
TOKEN=hf_xxx   # le jeton Read de l'étape 1
printf '{"data":["%s"]}' "$(base64 -w0 clip.wav)" > body.json
EID=$(curl -s -X POST "$URL/gradio_api/call/transcribe" -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" --data-binary @body.json | sed 's/.*"event_id":"\([^"]*\)".*/\1/')
curl -s "$URL/gradio_api/call/transcribe/$EID" -H "Authorization: Bearer $TOKEN"
# → event: complete / data: [{"language": "ht", "rates": {...}, "transcript": "..."}]
```
Sans l'en-tête `Authorization`, un Space privé répond 404 : c'est normal.

## 6. Configurer Vercel

Vercel → projet IPsy → **Settings** → **Environment Variables** :

| Nom | Valeur | Environnements |
|---|---|---|
| `VOICE_API_URL` | l'URL directe de l'étape 5 | Production, Preview |
| `VOICE_API_TOKEN` | le jeton `hf_…` de l'étape 1, marqué **Sensitive** | Production, Preview |

Puis **Deployments** → dernier déploiement → **Redeploy**, car les variables ne s'appliquent qu'aux nouveaux déploiements.

La route `/api/voice` déclare `maxDuration = 60` s, en dessous du maximum Hobby de 300 s (Fluid compute).

## 7. Vérifier dans IPsy

Page **Discuter** → bouton micro **Bêta** → autoriser le micro → parler → **Arrêter**.
Le texte apparaît dans la zone de saisie, modifiable, avec « Langue détectée ». Il n'est **jamais envoyé automatiquement**.

| Message affiché | Cause probable |
|---|---|
| « Le service vocal démarre ou est en veille… » | Space en cours de build, en démarrage ou en veille. Ouvrir la page du Space le réveille ; réessayer une minute plus tard. |
| « …n'est pas configuré sur ce serveur » | `VOICE_API_URL` manquante, URL erronée ou jeton invalide (le Space répond 401, 403 ou 404). |
| « …indisponible pour le moment » | Erreur réseau ou erreur interne du Space : regarder ses logs. |
| « La limite quotidienne gratuite du service vocal est atteinte… » | Quota ZeroGPU épuisé : voir ci-dessous. |
| « …très sollicité en ce moment » | File ZeroGPU saturée : réessayer un peu plus tard. |

## Quota ZeroGPU

**Ce qui est documenté** (documentation ZeroGPU de Hugging Face, consultée le 1er décembre 2026) :
- compte gratuit : **5 minutes de GPU par jour** ; visiteurs non authentifiés : 2 minutes ;
- le quota se réinitialise 24 h après la première utilisation du GPU.

**Ce que montre le code du paquet `spaces` (0.53.0)** :
- Le quota restant est comparé à la durée **demandée**, pas à la durée réelle. Sur la carte par défaut
  (RTX Pro 6000), cette durée est multipliée par **1,5** (`duration_factor`).
- Le quota est rattaché à l'en-tête `X-IP-Token` que Hugging Face ajoute aux requêtes.
- **Non documenté :**
  - quel quota s'applique aux appels de serveur à serveur faits par Vercel avec le jeton du propriétaire (tes 5 min, ou le niveau non authentifié à 2 min) ;
  - si le décompte final se fait sur la durée réelle ou sur la durée demandée.

**Durée demandée par IPsy** (`gpu_duration` dans `app.py`) : `5 s + 0,35 × durée de l'audio`, 15 s au maximum.

**Mesure locale** (8 threads CPU, worker déjà chargé) :

| Audio | Calcul réel | Durée demandée | Demandée × 1,5 |
|---|---|---|---|
| 2 s | 0,13 s | 5 s | 7,5 s |
| 7 s | 0,8 s | 7 s | 10,5 s |
| 30 s | 3,8 s | 15 s | 22,5 s |

**Estimation du nombre de dictées par jour**, pour un quota de 300 s (5 min) :

| Hypothèse de décompte | Dictées courtes (~5 s) | Dictées de 30 s |
|---|---|---|
| Pessimiste : durée demandée × 1,5 | **~33** | **~13** |
| Optimiste : durée réelle (+ ~1 s de démarrage) | ~150 | ~60 |

Avec le quota non authentifié (2 min), il faut diviser ces chiffres par 2,5 (≈ 13 dictées courtes dans le cas
pessimiste). **Pour la démo, compter sur une quinzaine de dictées par jour au minimum.** Tester la voix la
veille consomme du quota : éviter les essais inutiles le jour J.

**Quand le quota est épuisé :**
- le paquet `spaces` lève `ZeroGPUQuotaExceeded` *avant* toute exécution ;
- le Space le traduit en `{"error": "quota"}`, et `/api/voice` répond `429 voice_quota` ;
- IPsy affiche : « La limite quotidienne gratuite du service vocal est atteinte. La dictée reviendra plus tard
  (au plus tard dans 24 h). Ton texte reste disponible : tu peux écrire ton message. » (et l'équivalent en kreyòl) ;
- **le texte déjà saisi n'est pas touché** et le chat écrit fonctionne normalement.

J'ai vérifié ce comportement en local, en simulant l'exception de `spaces`.

Les entrées invalides (mauvais format, plus de 30 s, trop court) sont refusées dans le processus principal,
**avant** l'appel GPU : elles ne consomment pas de quota.

## Limites connues (bêta)

- La transcription est imparfaite. Routyo annonce 14,6 % d'erreurs de mots en kreyòl sur son jeu de test, et nos essais
  sur des voix synthétiques courtes ont produit des erreurs visibles. La relecture avant envoi est indispensable.
- Langues : seuls le kreyòl et le français sont retenus. De l'anglais ou de l'espagnol sera transcrit comme du français ou du kreyòl.
- 30 s d'audio au maximum par envoi.
- La mise en veille des Spaces ZeroGPU n'est pas documentée : prévoir un premier appel lent après une inactivité.
- Nombre de threads CPU d'un worker ZeroGPU : non documenté. Chaque appel affiche dans les logs la durée de
  chargement et de calcul (jamais le contenu) : si le calcul dépasse régulièrement la durée demandée, augmenter
  `GPU_MAX_S` dans `app.py`.
