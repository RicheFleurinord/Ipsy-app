/**
 * Lecture du flux SSE de l'API HTTP Gradio (GET /gradio_api/call/<api>/<event_id>).
 * Format vérifié dans gradio 5.49.1 (routes.py, simple_predict_get) :
 *   "event: complete|error|heartbeat|generating\ndata: <json>\n\n"
 */
export type SseEvent = { event: string; data: string };

/** Découpe un tampon SSE en événements complets ; renvoie aussi le reste non terminé. */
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

/** Valide la sortie du Space : [{language, rates, transcript}] ou [{error}]. */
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
