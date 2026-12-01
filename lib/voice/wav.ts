/**
 * Encodage WAV PCM 16 bits mono — format attendu par le service vocal (16 kHz).
 * Fonction pure (sans API navigateur) pour pouvoir être testée avec `node --test`.
 */
export const VOICE_RATE = 16000;
export const VOICE_MAX_SECONDS = 30;

export function encodeWav(samples: Float32Array, sampleRate = VOICE_RATE): Uint8Array {
  const n = samples.length;
  const out = new Uint8Array(44 + n * 2);
  const v = new DataView(out.buffer);
  const ascii = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  ascii(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  v.setUint32(16, 16, true); // taille du bloc fmt
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true); // octets / seconde
  v.setUint16(32, 2, true); // alignement
  v.setUint16(34, 16, true); // bits / échantillon
  ascii(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] || 0));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return out;
}
