import { parseSse, readVoiceOutput } from "@/lib/voice/gradio";

/**
 * Relais serveur vers le Space Hugging Face du service vocal (voice-service/).
 * - Le jeton HF (VOICE_API_TOKEN) reste côté serveur ; le Space peut donc rester privé.
 * - L'audio n'est ni stocké ni journalisé : seuls des codes d'erreur apparaissent dans les logs.
 * - API HTTP Gradio vérifiée dans gradio 5.49.1 : POST /gradio_api/call/<api> → {event_id},
 *   puis GET /gradio_api/call/<api>/<event_id> en SSE (event: complete | error | heartbeat).
 */

// Vercel Hobby (Fluid compute) : 300 s maximum. 60 s couvrent un réveil lent sans bloquer l'interface.
export const maxDuration = 60;

const MAX_BYTES = 1_100_000; // 30 s de WAV 16 kHz mono 16 bits ≈ 960 Ko + marge
const UPSTREAM_TIMEOUT_MS = 50_000;
const RATE_LIMIT = 10; // requêtes / minute / IP
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_LIMIT;
}

const fail = (status: number, code: string) =>
  Response.json({ error: code }, { status, headers: { "Cache-Control": "no-store" } });

/** Codes renvoyés par le Space → statut HTTP côté IPsy. */
const SPACE_ERRORS: Record<string, number> = {
  too_long: 413,
  too_short: 422,
  bad_format: 415,
  bad_request: 400,
  not_ready: 503,
  quota: 429, // quota ZeroGPU quotidien épuisé
  gpu_busy: 503, // file ZeroGPU saturée ou durée refusée
};
const SPACE_CODES: Record<string, string> = { not_ready: "voice_sleeping", quota: "voice_quota", gpu_busy: "voice_busy" };

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return fail(429, "rate");

  const base = process.env.VOICE_API_URL?.trim().replace(/\/+$/, "");
  const token = process.env.VOICE_API_TOKEN?.trim();
  // Sans jeton, le Space serait public (appelable par tous, quota partagé) : refusé par conception.
  if (!base || !token) return fail(503, "voice_config");

  if (!(req.headers.get("content-type") ?? "").startsWith("audio/wav")) return fail(415, "bad_format");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return fail(413, "too_long");
  const audio = await req.arrayBuffer();
  if (audio.byteLength > MAX_BYTES) return fail(413, "too_long");
  if (audio.byteLength < 44) return fail(415, "bad_format");

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)]);

  try {
    const start = await fetch(`${base}/gradio_api/call/transcribe`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ data: [Buffer.from(audio).toString("base64")] }),
      signal,
      cache: "no-store",
    });
    if (start.status === 401 || start.status === 403 || start.status === 404) {
      console.warn(`[ipsy] voice: space refused (${start.status})`);
      return fail(503, "voice_config");
    }
    const isJson = (start.headers.get("content-type") ?? "").includes("application/json");
    if (!start.ok || !isJson) {
      // Un Space en veille ou en démarrage renvoie une page HTML ou un 5xx.
      console.warn(`[ipsy] voice: space not ready (${start.status})`);
      return fail(503, "voice_sleeping");
    }
    const { event_id } = (await start.json()) as { event_id?: unknown };
    if (typeof event_id !== "string" || !/^[\w-]{1,128}$/.test(event_id)) return fail(502, "voice_unavailable");

    const stream = await fetch(`${base}/gradio_api/call/transcribe/${event_id}`, { headers, signal, cache: "no-store" });
    if (!stream.ok || !stream.body) return fail(502, "voice_unavailable");

    const reader = stream.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (value) buf += dec.decode(value, { stream: true });
      const { events, rest } = parseSse(done ? buf + "\n\n" : buf);
      buf = rest;
      for (const ev of events) {
        if (ev.event === "error") {
          console.warn("[ipsy] voice: space error event");
          return fail(502, "voice_unavailable");
        }
        if (ev.event === "complete") {
          await reader.cancel().catch(() => {});
          const out = readVoiceOutput(ev.data);
          if ("error" in out) {
            console.warn(`[ipsy] voice: ${out.error}`);
            const status = SPACE_ERRORS[out.error] ?? 502;
            const code = SPACE_CODES[out.error] ?? (status === 502 ? "voice_unavailable" : out.error);
            return fail(status, code);
          }
          return Response.json(out, { headers: { "Cache-Control": "no-store" } });
        }
      }
      if (done) break;
    }
    return fail(502, "voice_unavailable");
  } catch (e) {
    if (req.signal.aborted) return fail(499, "aborted");
    const timeout = e instanceof DOMException && e.name === "TimeoutError";
    console.warn(`[ipsy] voice: ${timeout ? "timeout" : "network error"}`);
    return fail(timeout ? 504 : 502, timeout ? "voice_sleeping" : "voice_unavailable");
  }
}
