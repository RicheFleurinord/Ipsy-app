"""Space Gradio du service vocal IPsy (API seule, Space privé recommandé), sur matériel ZeroGPU.

Comme le Space Routyo, l'identification de la langue et la transcription s'exécutent dans une
fonction @spaces.GPU : ZeroGPU réserve une durée courte et la décompte du quota quotidien.
Tout ce qui peut être fait avant (téléchargements, vérification, décodage du WAV, refus des
entrées invalides) l'est dans le processus principal, donc sans consommer de quota.

API : POST /gradio_api/call/transcribe  {"data": ["<WAV 16 kHz mono en base64>"]}
      → {"event_id"} ; puis GET /gradio_api/call/transcribe/<event_id> (SSE)
      → event: complete, data: [{"language", "rates", "transcript"}] ou [{"error": "<code>"}]
"""
import os

os.environ["CACTUS_TELEMETRY"] = "0"
os.environ.setdefault("DO_NOT_TRACK", "1")
os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")

import spaces  # noqa: E402  (avant les autres paquets lourds, comme le recommande ZeroGPU)
import gradio as gr  # noqa: E402

import transcriber  # noqa: E402

# Durée GPU demandée par appel, calculée selon la longueur de l'audio (durée dynamique de `spaces`).
# Mesure locale, 8 threads CPU (voir DEPLOIEMENT.md) : 0,13 s pour 2 s d'audio, 0,8 s pour 7 s,
# 3,8 s pour 30 s. ZeroGPU vérifie le quota restant par rapport à la durée DEMANDÉE (× 1,5 sur la
# carte par défaut, `duration_factor` du paquet `spaces`) : on demande peu, avec une marge pour un
# worker neuf (chargement des modèles) et un CPU plus lent que celui de la mesure.
GPU_MIN_S = 5
GPU_MAX_S = 15


def gpu_duration(samples) -> int:
    seconds = len(samples) / transcriber.RATE
    return int(min(GPU_MAX_S, GPU_MIN_S + 0.35 * seconds))  # 2 s → 5 s ; 10 s → 8 s ; 30 s → 15 s


# Téléchargement + vérification une seule fois, au démarrage, dans le processus principal.
transcriber.prepare()


@spaces.GPU(duration=gpu_duration)
def _identify_and_transcribe(samples):
    return transcriber.transcribe_samples(samples)


def transcribe(audio_b64: str) -> dict:
    """WAV 16 kHz mono PCM 16 bits (≤ 30 s) en base64 → langue, taux et transcription."""
    try:
        samples = transcriber.decode_b64(audio_b64)  # sans quota : refus immédiat si invalide
    except transcriber.VoiceError as e:
        return transcriber.error(e.code)
    try:
        return _identify_and_transcribe(samples)
    except transcriber.VoiceError as e:
        return transcriber.error(e.code)
    except Exception as e:  # noqa: BLE001
        name = type(e).__name__
        # Erreurs ZeroGPU (paquet `spaces`) : quota épuisé, crédits en attente, file trop longue.
        if name in ("ZeroGPUQuotaExceeded", "ZeroGPUPendingCreditsExceeded"):
            return transcriber.error("quota")
        if name.startswith("ZeroGPU"):
            return transcriber.error("gpu_busy")
        print(f"[ipsy-voice] erreur interne : {name}", flush=True)
        return {"error": "internal"}


with gr.Blocks(title="IPsy — service vocal", analytics_enabled=False) as demo:
    gr.Markdown(
        "### IPsy — service vocal (bêta)\n"
        "API privée utilisée par le serveur d'IPsy. L'audio est traité en mémoire et n'est pas conservé."
    )
    gr.api(transcribe, api_name="transcribe", concurrency_limit=1)

demo.queue(default_concurrency_limit=1, max_size=8)

if __name__ == "__main__":
    demo.launch(show_api=False)
