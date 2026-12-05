/**
 * Lecture du flux SSE de l'API HTTP Gradio (GET /gradio_api/call/<api>/<event_id>).
 * Utilisé côté serveur par /api/voice pour relayer la dictée vers le Space Hugging Face privé.
 * Règle : CLAUDE.md § « Voix (bêta) » — jeton HF côté serveur, audio jamais stocké ni journalisé.
 * Statut : bêta.
 * Format vérifié dans gradio 5.49.1 (routes.py, simple_predict_get) :
 *   "event: complete|error|heartbeat|generating\ndata: <json>\n\n"
 */
export type SseEvent = { event: string; data: string };

/**
 * Découpe un tampon SSE en événements complets.
 * @param buffer Texte reçu jusqu'ici (fins de ligne CRLF ou LF).
 * @returns Les événements complets et le reste non terminé, à recoller au morceau suivant.
 */
export function parseSse(buffer: string): { events: SseEvent[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: SseEvent[] = [];
  for (const block of blocks) {
    let event = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
    }
    if (data.length || event !== "message") events.push({ event, data: data.join("\n") });
  }
  return { events, rest };
}

export type VoiceResult = { language: "ht" | "fr"; transcript: string; rates: Record<string, number> };

/**
 * Valide la sortie du Space : [{language, rates, transcript}] ou [{error}].
 * @param data Champ data de l'événement « complete ».
 * @returns La langue (ht/fr), la transcription coupée à 2000 caractères et les taux connus, ou un code
 *   d'erreur court ; aucun autre champ n'est transmis. Le navigateur affiche la transcription pour
 *   relecture : elle n'est jamais envoyée automatiquement à l'IA.
 */
export function readVoiceOutput(data: string): VoiceResult | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return { error: "voice_unavailable" };
  }
  const first = Array.isArray(parsed) ? parsed[0] : null;
  if (!first || typeof first !== "object") return { error: "voice_unavailable" };
  const o = first as Record<string, unknown>;
  if (typeof o.error === "string") return { error: o.error.slice(0, 40) };
  if ((o.language !== "ht" && o.language !== "fr") || typeof o.transcript !== "string") {
    return { error: "voice_unavailable" };
  }
  const rates: Record<string, number> = {};
  if (o.rates && typeof o.rates === "object") {
    for (const [k, v] of Object.entries(o.rates as Record<string, unknown>)) {
      if (["ht", "fr", "en", "es"].includes(k) && typeof v === "number" && Number.isFinite(v)) rates[k] = v;
    }
  }
  return { language: o.language, transcript: o.transcript.trim().slice(0, 2000), rates };
}
