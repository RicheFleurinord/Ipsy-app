"use client";

/**
 * Enregistrement au micro pour la dictée, converti en WAV 16 kHz mono dans le navigateur.
 * Règle : CLAUDE.md § « Voix (bêta) » — micro demandé au clic, 30 s au maximum, audio jamais conservé.
 * Statut : bêta.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { encodeWav, VOICE_MAX_SECONDS, VOICE_RATE } from "./wav";

export type RecorderState = "idle" | "recording" | "converting";
export type RecorderError = "unsupported" | "denied" | "no_mic" | "too_short" | "failed";

/** Rééchantillonne n'importe quel enregistrement du navigateur en WAV 16 kHz mono, en mémoire. */
async function toWav16k(blob: Blob): Promise<{ wav: Blob; seconds: number }> {
  const Ctx: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const seconds = Math.min(decoded.duration, VOICE_MAX_SECONDS);
    const length = Math.max(1, Math.ceil(seconds * VOICE_RATE));
    // Destination mono : le navigateur mélange les canaux et rééchantillonne à 16 kHz.
    const off = new OfflineAudioContext(1, length, VOICE_RATE);
    const src = off.createBufferSource();
    src.buffer = decoded;
    src.connect(off.destination);
    src.start();
    const rendered = await off.startRendering();
    const bytes = encodeWav(rendered.getChannelData(0), VOICE_RATE);
    return { wav: new Blob([bytes.buffer as ArrayBuffer], { type: "audio/wav" }), seconds };
  } finally {
    void ctx.close();
  }
}

/**
 * Enregistrement au micro : l'autorisation n'est demandée qu'au clic (start), le micro est libéré
 * dès l'arrêt, l'enregistrement s'arrête seul à 30 s. Rien n'est conservé après conversion.
 * @param onDone Reçoit le WAV (0,5 s au moins) ; c'est l'appelant qui décide de l'envoyer pour transcription.
 * @returns state, elapsed (secondes), error, setError, start, stop et cancel (annule sans rien transmettre).
 */
export function useRecorder(onDone: (wav: Blob) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<RecorderError | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  const cancelled = useRef(false);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  const release = useCallback(() => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  const stop = useCallback(() => {
    if (rec.current?.state === "recording") rec.current.stop();
  }, []);

  const cancel = useCallback(() => {
    cancelled.current = true;
    stop();
    release();
  }, [release, stop]);

  useEffect(() => () => cancel(), [cancel]);

  const start = useCallback(async () => {
    setError(null);
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("unsupported");
      return;
    }
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
    } catch (e) {
      const name = (e as DOMException)?.name;
      setError(name === "NotAllowedError" || name === "SecurityError" ? "denied" : name === "NotFoundError" ? "no_mic" : "failed");
      return;
    }
    stream.current = media;
    cancelled.current = false;
    const chunks: Blob[] = [];
    const r = new MediaRecorder(media);
    rec.current = r;
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = async () => {
      release();
      if (cancelled.current) {
        setState("idle");
        return;
      }
      setState("converting");
      try {
        const { wav, seconds } = await toWav16k(new Blob(chunks, { type: r.mimeType }));
        chunks.length = 0;
        if (seconds < 0.5) setError("too_short");
        else doneRef.current(wav);
      } catch {
        setError("failed");
      } finally {
        setState("idle");
      }
    };
    const t0 = Date.now();
    setElapsed(0);
    timer.current = window.setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      setElapsed(Math.min(VOICE_MAX_SECONDS, Math.floor(s)));
      if (s >= VOICE_MAX_SECONDS) stop();
    }, 250);
    r.start();
    setState("recording");
  }, [release, stop]);

  return { state, elapsed, error, setError, start, stop, cancel };
}
