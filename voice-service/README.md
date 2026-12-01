---
title: IPsy Voice
emoji: 🎙️
colorFrom: blue
colorTo: indigo
sdk: gradio
sdk_version: 5.49.1
python_version: "3.11"
app_file: app.py
pinned: false
license: apache-2.0
short_description: Service vocal privé d'IPsy (langue + transcription kreyòl/français)
models:
  - jsbeaudry/Routyo
  - Cactus-Compute/whistle
---

# IPsy — service vocal (bêta)

API privée utilisée par le serveur d'IPsy (`/api/voice`). Elle reçoit un WAV 16 kHz mono (≤ 30 s),
identifie la langue avec [Routyo](https://huggingface.co/jsbeaudry/Routyo) puis transcrit avec Whistle kreyòl,
sur le moteur [Cactus](https://github.com/cactus-compute/cactus). Tout est Apache-2.0.

- Audio traité en mémoire, jamais écrit sur disque ni journalisé.
- Télémétrie de cactus-compute désactivée (`CACTUS_TELEMETRY=0`).
- Modèles téléchargés une fois au démarrage, à révision figée, contrôlés par SHA-256.
- Identification + transcription dans une fonction `@spaces.GPU` à durée courte (5 à 15 s selon l'audio) :
  chaque dictée consomme un peu du quota ZeroGPU quotidien (voir `DEPLOIEMENT.md`).

Guide de déploiement : voir `DEPLOIEMENT.md`.
