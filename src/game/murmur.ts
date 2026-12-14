// The murmur of the town: many people talking at once, too many to make out a word. Drawn once into a loop, with no
// recording in it: a few throats (a buzz, through the two resonances that make a vowel) saying syllables of no language,
// with pauses. How much of it is heard follows the people really near the player, ambience.ts mixing it in.
import type { Vec2 } from "./logic";

/** voices lose little by a low rate, and it keeps the loop small: 6 s in under 270 KiB */
export const MURMUR = { rate: 11025, seconds: 6, voices: 7, hear: 28 };

/** the first two resonances of a, e, i, o, u (Hz) */
const VOWELS = [[780, 1250], [480, 1850], [310, 2150], [500, 900], [340, 780]] as const;

/**
 * Fill `out` (mono, MURMUR.rate) so that its end runs on into its beginning. `noise` is white, -1..1, only read, and the
 * only chance in it. One voice a step, so a slow phone never waits for all of them at once: it is ready when done.
 */
export function* renderMurmur(out: Float32Array, noise: Float32Array): Generator<void, void> {
  const R = MURMUR.rate;
  const size = out.length;
  out.fill(0);
  // how long each resonance rings
  const r1 = Math.exp((-Math.PI * 110) / R);
  const r2 = Math.exp((-Math.PI * 170) / R);
  let k = 0;
  const any = (a: number, b: number) => a + ((noise[(k += 37) % noise.length] + 1) / 2) * (b - a);
  for (let v = 0; v < MURMUR.voices; v++) {
    // men and women, some nearer than others
    const pitch = v % 2 ? any(175, 235) : any(95, 140);
    const near = any(0.5, 1);
    let phase = 0;
    let was = 0;
    let edge = 0;
    let [a1, a2, b1, b2] = [0, 0, 0, 0];
    let at = Math.floor(any(0, size));
    const end = at + size;
    // once round the loop, a syllable at a time
    while (at < end) {
      const words = Math.round(any(4, 12));
      for (let w = 0; w < words && at < end; w++) {
        const n = Math.min(end - at, Math.floor(any(0.11, 0.24) * R));
        const [f1, f2] = VOWELS[Math.min(VOWELS.length - 1, Math.floor(any(0, VOWELS.length)))];
        const loud = near * any(0.5, 1);
        // the voice falls through what is said
        const hz = pitch * (1.12 - (0.22 * w) / words) * any(0.95, 1.06);
        const c1 = 2 * r1 * Math.cos((2 * Math.PI * f1) / R);
        const c2 = 2 * r2 * Math.cos((2 * Math.PI * f2) / R);
        const step = hz / R;
        let o = at % size;
        let z = at % noise.length;
        for (let i = 0; i < n; i++) {
          phase += step;
          if (phase >= 1) phase--;
          const u = i / n;
          // opens quickly, closes slowly; a little breath in the buzz
          const gate = Math.min(1, u * 6) * Math.min(1, (1 - u) * 2.5);
          const buzz = (phase < 0.6 ? phase : (1 - phase) * 1.5) - 0.3 + 0.08 * noise[z];
          // lips lose the low end: what is left is the vowel, not the hum
          const lip = buzz - 0.97 * was;
          const x = (lip - 0.8 * edge) * gate * loud;
          was = buzz;
          edge = lip;
          const y1 = x * 0.1 + c1 * a1 - r1 * r1 * a2;
          a2 = a1;
          a1 = y1;
          const y2 = x * 0.09 + c2 * b1 - r2 * r2 * b2;
          b2 = b1;
          b1 = y2;
          out[o] += y1 + y2;
          if (++o === size) o = 0;
          if (++z === noise.length) z = 0;
        }
        at += n;
      }
      at += Math.floor(any(0.25, 1.3) * R);
    }
    yield;
  }
  // heard across a street: the edge taken off, the filter run round once first so the loop has no seam; then the level
  let sum = 0;
  let last = 0;
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < size; i++) {
      last += 0.5 * (out[i] - last);
      if (pass) out[i] = last;
    }
  for (const s of out) sum += s * s;
  const gain = 0.1 / Math.sqrt(sum / size);
  for (let i = 0; i < size; i++) out[i] = Math.max(-0.9, Math.min(0.9, out[i] * gain));
}

/** one of the townsfolk, as the murmur hears them (folk.ts Person) */
export interface Talker extends Vec2 {
  fear: number;
  cower: boolean;
  lie?: boolean;
  busy?: boolean;
  with?: unknown;
}

/**
 * How loud the murmur is round the player (0..1), and on which side. Two who have stopped to talk count for more than
 * two walking by; whoever is afraid, asleep or on the way to prayer says nothing. One alone is no crowd. At night (dark
 * 0..1) people keep their voices down.
 */
export function crowdSound(p: Vec2, yaw: number, people: Iterable<Talker | null>, dark: number): { volume: number; pan: number } {
  const rightX = -Math.cos(yaw);
  const rightZ = Math.sin(yaw);
  let talk = 0;
  let side = 0;
  for (const q of people) {
    if (!q || q.fear > 0 || q.cower || q.lie || q.busy) continue;
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d >= MURMUR.hear) continue;
    const w = (1 - d / MURMUR.hear) ** 2 * (q.with ? 1 : 0.5);
    talk += w;
    // someone at arm's length is on no side
    side += (w * (dx * rightX + dz * rightZ)) / Math.max(d, 3);
  }
  if (!talk) return { volume: 0, pan: 0 };
  return { volume: (1 - Math.exp(-(talk * talk) / 4)) * (1 - 0.65 * Math.max(0, Math.min(1, dark))), pan: (0.7 * side) / talk };
}
