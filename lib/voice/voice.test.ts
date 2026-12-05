/**
 * Tests de la voix (bêta) : encodage WAV, lecture du flux Gradio, détection de langue pour la lecture.
 * Règle : CLAUDE.md § « Voix (bêta) ». Lancer avec npm test.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeWav } from "./wav.ts";
import { parseSse, readVoiceOutput } from "./gradio.ts";
import { guessLang } from "./lang.ts";

test("encodeWav produit un WAV PCM 16 bits mono 16 kHz valide", () => {
  const wav = encodeWav(new Float32Array([0, 1, -1, 0.5, 2]), 16000);
  const v = new DataView(wav.buffer);
  const str = (o: number, n: number) => String.fromCharCode(...wav.slice(o, o + n));
  assert.equal(str(0, 4), "RIFF");
  assert.equal(str(8, 4), "WAVE");
  assert.equal(v.getUint16(20, true), 1); // PCM
  assert.equal(v.getUint16(22, true), 1); // mono
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(v.getUint16(34, true), 16);
  assert.equal(v.getUint32(40, true), 10);
  assert.equal(wav.length, 44 + 10);
  assert.equal(v.getInt16(46, true), 32767);
  assert.equal(v.getInt16(48, true), -32768);
  assert.equal(v.getInt16(52, true), 32767); // valeur > 1 bornée
});

test("parseSse découpe les événements Gradio et garde le reste incomplet", () => {
  const { events, rest } = parseSse(
    'event: heartbeat\ndata: null\n\nevent: complete\ndata: [{"language": "ht"}]\n\nevent: comp',
  );
  assert.deepEqual(events, [
    { event: "heartbeat", data: "null" },
    { event: "complete", data: '[{"language": "ht"}]' },
  ]);
  assert.equal(rest, "event: comp");
});

test("readVoiceOutput valide la réponse du Space", () => {
  assert.deepEqual(
    readVoiceOutput('[{"language":"ht","rates":{"ht":0.9,"fr":0.1,"xx":1},"transcript":"  mwen byen  "}]'),
    { language: "ht", transcript: "mwen byen", rates: { ht: 0.9, fr: 0.1 } },
  );
  assert.deepEqual(readVoiceOutput('[{"error":"too_long"}]'), { error: "too_long" });
  assert.deepEqual(readVoiceOutput('[{"language":"en","transcript":"hi"}]'), { error: "voice_unavailable" });
  assert.deepEqual(readVoiceOutput("pas du json"), { error: "voice_unavailable" });
  assert.deepEqual(readVoiceOutput("null"), { error: "voice_unavailable" });
});

test("guessLang : lecture proposée seulement pour un français net", () => {
  assert.equal(guessLang("Merci de demander. Je suis une IA, donc je ne ressens pas d'émotions comme toi."), "fr");
  assert.equal(guessLang("Mèsi paske ou mande. Mwen se yon entèlijans atifisyèl, mwen pa santi emosyon tankou ou."), "ht");
  assert.equal(guessLang("Kijan ou santi w jodi a ?"), "ht");
  assert.equal(guessLang("ok"), "ht"); // doute → pas de lecture
});
