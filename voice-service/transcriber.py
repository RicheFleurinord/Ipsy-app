"""Service vocal IPsy : identification de la langue (Routyo) puis transcription (Whistle kreyòl).

Chaîne : WAV 16 kHz mono (PCM 16 bits, ≤ 30 s), décodé en mémoire
    → Routyo (son seul) donne les taux ht / fr / en / es
    → la langue retenue est la plus probable entre ht et fr (les deux langues d'IPsy)
    → Whistle kreyòl transcrit en imposant cette langue (la détection automatique de Whistle
      s'est trompée sur du français lors de nos essais, d'où ce choix).

Confidentialité : l'audio n'est jamais écrit sur disque ni journalisé ; seuls des codes d'erreur
sont imprimés. La télémétrie de cactus-compute est coupée AVANT tout import du moteur.

Versions figées : chaque fichier est téléchargé à une révision fixe puis contrôlé par SHA-256.
Le moteur natif est épinglé et contrôlé par cactus-compute lui-même (manifeste + empreintes).
"""
from __future__ import annotations

import base64
import binascii
import hashlib
import importlib.util
import io
import os
import threading
import time
import wave

os.environ["CACTUS_TELEMETRY"] = "0"  # télémétrie désactivée (activée par défaut dans cactus-compute)
os.environ.setdefault("DO_NOT_TRACK", "1")

import numpy as np  # noqa: E402
from huggingface_hub import hf_hub_download  # noqa: E402

RATE = 16000
MAX_SECONDS = 30
MIN_SECONDS = 0.3
# 30 s de PCM 16 bits mono = 960 000 octets + en-tête ; base64 ≈ × 4/3. Petite marge.
MAX_B64_CHARS = 1_400_000

ROUTYO_REPO = "jsbeaudry/Routyo"
ROUTYO_REVISION = "41943eac6b69b5060ef77bc1bda9d9ac924a15f7"
ROUTYO_FILES = {
    "routyo.py": "e27cada4f8661b62c680c14ae7ba281b158b86c2c15c3fa683260d003df308d8",
    "routyo.npz": "df467bdad444b517db8f7a5a74175832a219471ea1a3b14a4389dedf257227b8",
    "word_check.json": "8bd7adad86f5d880b40a5b23b66515d83a014b9fa13122919fca659cbc614e6e",
    "whistle-kreyol.cact": "14af8b435978a48e9daa13006934cecc57478ed32ae55ac05025e6c329b5fee9",
}
STOCK_REPO = "Cactus-Compute/whistle"
STOCK_REVISION = "741118687e1f008f06d1351a402a731274789790"
STOCK_FILE = ("whistle.cact", "b6e02f048568ac5d01a2042556c658061e699acbc0aa2a1439f52f3d461dffeb")

LANGS = ("ht", "fr")  # langues prises en charge par IPsy


class VoiceError(Exception):
    """Erreur attendue : seul son code est renvoyé au client."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


_paths: dict = {}  # fichiers vérifiés (processus principal, au démarrage)
_state: dict = {}  # modèles chargés (dans le processus qui exécute l'appel GPU)
_lock = threading.Lock()


def _sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _fetch(repo: str, filename: str, revision: str, sha: str) -> str:
    path = hf_hub_download(repo_id=repo, filename=filename, revision=revision)
    if _sha256(path) != sha:
        raise RuntimeError(f"empreinte invalide pour {repo}/{filename}")
    return path


def _cpus() -> int:
    """CPU réellement alloués au conteneur (quota cgroup), comme dans le Space Routyo."""
    try:
        with open("/sys/fs/cgroup/cpu.max") as f:
            quota, period = f.read().split()
        if quota != "max":
            return max(1, int(int(quota) / int(period)))
    except (OSError, ValueError):
        pass
    try:
        return len(os.sched_getaffinity(0))
    except AttributeError:
        return os.cpu_count() or 1


def prepare() -> None:
    """Processus principal, au démarrage : télécharge UNE fois les fichiers figés et vérifie leurs empreintes.

    Le moteur natif est aussi récupéré ici (sans être chargé) : ses threads ne survivraient pas au
    fork que ZeroGPU fait pour chaque appel GPU (constat documenté dans le Space Routyo).
    """
    with _lock:
        if _paths:
            return
        t = time.perf_counter()
        _paths.update({name: _fetch(ROUTYO_REPO, name, ROUTYO_REVISION, sha) for name, sha in ROUTYO_FILES.items()})
        _paths["stock"] = _fetch(STOCK_REPO, STOCK_FILE[0], STOCK_REVISION, STOCK_FILE[1])
        from cactus.agent.runtime import _library_path

        _library_path()  # moteur épinglé et vérifié par cactus-compute ; téléchargé, pas chargé
        print(f"[ipsy-voice] fichiers vérifiés en {time.perf_counter() - t:.1f} s", flush=True)


def _ensure_loaded() -> float:
    """Charge les modèles dans le processus courant (le worker GPU) s'ils ne le sont pas. Renvoie la durée."""
    if _state:
        return 0.0
    if not _paths:
        raise VoiceError("not_ready")
    t = time.perf_counter()
    spec = importlib.util.spec_from_file_location("routyo", _paths["routyo.py"])
    routyo = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(routyo)  # module vérifié par SHA-256, importé sans toucher sys.path

    import cactus

    cactus.set_threads(_cpus())
    r = routyo.Routyo(os.path.dirname(_paths["routyo.npz"]), stock=_paths["stock"])
    decoder = routyo.whistle_module().Whistle(r.kreyol.model.weights)
    _state.update(routyo=r, decoder=decoder)
    return time.perf_counter() - t


def decode_wav(data: bytes) -> np.ndarray:
    """WAV PCM 16 bits, mono, 16 kHz → float32 dans [-1, 1], entièrement en mémoire."""
    try:
        with wave.open(io.BytesIO(data), "rb") as w:
            if w.getnchannels() != 1 or w.getsampwidth() != 2 or w.getframerate() != RATE:
                raise VoiceError("bad_format")
            n = w.getnframes()
            if n > (MAX_SECONDS + 0.5) * RATE:
                raise VoiceError("too_long")
            pcm = w.readframes(n)
    except (wave.Error, EOFError):
        raise VoiceError("bad_format") from None
    x = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768.0
    if len(x) < MIN_SECONDS * RATE:
        raise VoiceError("too_short")
    return np.ascontiguousarray(x)


def transcribe_samples(x: np.ndarray) -> dict:
    """Identification de la langue puis transcription. À exécuter dans l'appel @spaces.GPU."""
    with _lock:  # le moteur ne tient qu'un modèle à la fois : appels sérialisés
        load_s = _ensure_loaded()
        t = time.perf_counter()
        r, decoder = _state["routyo"], _state["decoder"]
        rates = {d["language"]: d["rate"] for d in r.rates(x)}
        language = max(LANGS, key=lambda k: rates.get(k, 0.0))
        out = decoder.transcribe(x, language=language)
        run_s = time.perf_counter() - t
    # Durées seulement (aucun contenu) : utiles pour ajuster la durée GPU demandée.
    print(f"[ipsy-voice] appel : {len(x) / RATE:.1f} s d'audio, chargement {load_s:.1f} s, calcul {run_s:.2f} s", flush=True)
    return {
        "language": language,
        "rates": rates,
        "transcript": (out.get("text") or "").strip(),
    }


def decode_b64(audio_b64: str) -> np.ndarray:
    """Validation dans le processus principal, AVANT l'appel GPU : une entrée invalide ne consomme pas de quota."""
    if not isinstance(audio_b64, str) or not audio_b64:
        raise VoiceError("bad_request")
    if len(audio_b64) > MAX_B64_CHARS:
        raise VoiceError("too_long")
    try:
        data = base64.b64decode(audio_b64, validate=True)
    except (binascii.Error, ValueError):
        raise VoiceError("bad_request") from None
    return decode_wav(data)


def error(code: str) -> dict:
    print(f"[ipsy-voice] refus : {code}", flush=True)  # code seul, jamais le contenu
    return {"error": code}
