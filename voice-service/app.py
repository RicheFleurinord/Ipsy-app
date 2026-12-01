"""Space Gradio du service vocal IPsy (API seule, Space privé recommandé).

Quota ZeroGPU : la transcription tourne sur le CPU du processus principal, SANS @spaces.GPU.
Dans le paquet `spaces`, le quota n'est décompté que lorsqu'une fonction décorée @spaces.GPU
est appelée (réservation via l'API ZeroGPU). La fonction décorée ci-dessous n'est jamais
appelée : elle existe seulement pour qu'un Space sur matériel ZeroGPU ait au moins une
fonction GPU déclarée. Coût en quota : zéro.

API : POST /gradio_api/call/transcribe  {"data": ["<WAV 16 kHz mono en base64>"]}
      → {"event_id"} ; puis GET /gradio_api/call/transcribe/<event_id> (SSE)
      → event: complete, data: [{"language", "rates", "transcript"}] ou [{"error": "<code>"}]
"""
import os

os.environ["CACTUS_TELEMETRY"] = "0"
os.environ.setdefault("DO_NOT_TRACK", "1")
os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")

import spaces  # noqa: E402  (avant tout autre paquet lourd, comme le recommande ZeroGPU)
import gradio as gr  # noqa: E402

import transcriber  # noqa: E402


@spaces.GPU(duration=1)
def _zerogpu_placeholder():  # pragma: no cover — jamais appelée, ne consomme aucun quota
    return None


# Téléchargement + vérification + chargement une seule fois, au démarrage, sur CPU.
transcriber.load()


def transcribe(audio_b64: str) -> dict:
    """WAV 16 kHz mono PCM 16 bits (≤ 30 s) en base64 → langue, taux et transcription."""
    return transcriber.transcribe_b64(audio_b64)


with gr.Blocks(title="IPsy — service vocal", analytics_enabled=False) as demo:
    gr.Markdown(
        "### IPsy — service vocal (bêta)\n"
        "API privée utilisée par le serveur d'IPsy. L'audio est traité en mémoire et n'est pas conservé."
    )
    gr.api(transcribe, api_name="transcribe", concurrency_limit=1)

demo.queue(default_concurrency_limit=1, max_size=8)

if __name__ == "__main__":
    demo.launch(show_api=False)
