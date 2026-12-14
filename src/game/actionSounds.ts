// The sounds of a fight and of the guards, drawn once each from the town's noise like the steps and the parry
// (gameplayAudio.ts). Recipes only: ambience.ts owns the voices and the mix, the engine says when.
//
// Blows are dull and dry, cloth and body, so the bright ring stays the parry's alone. The guards have wood: one knock
// when a man notices something, three hard ones when he raises the alarm, as a kentung (a slit drum) is beaten.
import { CUE_RATE } from "./gameplayAudio";

/** how long each is (s); all seven together use under 180 KiB */
export const ACTION_SECONDS = { lightHit: 0.16, heavyHit: 0.3, takedown: 0.34, hurt: 0.24, roll: 0.34, notice: 0.18, alarm: 0.48 };

export type ActionCue = keyof typeof ACTION_SECONDS;

/** when the alarm's three knocks fall (s) */
export const KNOCKS = [0.004, 0.144, 0.284];

/** each cue reads its own stretch of the noise, so no two blows share a grain */
const FROM: Record<ActionCue, number> = { lightHit: 0, heavyHit: 4100, takedown: 11300, hurt: 19700, roll: 26100, notice: 34500, alarm: 38900 };

/** how loud each is beside the parry: the alarm and the heavy blow above it, a takedown and a roll well under */
const LEVEL: Record<ActionCue, number> = { lightHit: 0.4, heavyHit: 0.35, takedown: 0.45, hurt: 0.48, roll: 0.35, notice: 0.56, alarm: 0.6 };

const TAU = 2 * Math.PI;
/** a blow at `at`, dying away */
export const after = (t: number, at: number, decay: number) => (t < at ? 0 : Math.exp(-decay * (t - at)));
/** a brush of cloth about `at`, `half` seconds either side */
export const brush = (t: number, at: number, half: number) => Math.max(0, 1 - Math.abs(t - at) / half);
/** a tone from `at` that slides from one pitch towards another (Hz), `rate` times a second */
export function slide(t: number, at: number, from: number, to: number, rate: number) {
  const s = t - at;
  return s < 0 ? 0 : Math.sin(TAU * (to * s + ((from - to) * (1 - Math.exp(-rate * s))) / rate));
}
/** a knock on hollow wood at `at`: the note, two overtones that are gone at once, and the stick */
export const knock = (t: number, at: number, hz: number, decay: number, stick: number) =>
  slide(t, at, hz, hz, 1) * after(t, at, decay) + 0.45 * slide(t, at, hz * 2.42, hz * 2.42, 1) * after(t, at, decay * 2.2) + 0.2 * slide(t, at, hz * 4.1, hz * 4.1, 1) * after(t, at, decay * 4) + stick * after(t, at, 260);

/** Fill `out` (mono, CUE_RATE) with one cue. `noise` is white, -1..1, and only read. */
export function renderAction(cue: ActionCue, out: Float32Array, noise: Float32Array): void {
  let low = 0;
  let mid = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / CUE_RATE;
    const n = noise[(i + FROM[cue]) % noise.length];
    low += 0.08 * (n - low);
    mid += 0.42 * (n - mid);
    /** rumble, cloth and edge: the noise in three bands */
    const cloth = mid - low;
    const edge = n - mid;
    let s: number;
    if (cue === "lightHit") {
      // a flick of the blade, then a short dry smack
      s = 0.35 * cloth * brush(t, 0.014, 0.014) + (1.5 * cloth + 0.3 * edge) * after(t, 0.02, 75) + 0.34 * slide(t, 0.02, 420, 190, 45) * after(t, 0.02, 42);
    } else if (cue === "heavyHit") {
      // all his weight: a crack, a deep body blow under it, and the man jolted back
      s = (1.9 * cloth + 0.45 * edge) * after(t, 0.024, 42) + 1.5 * low * after(t, 0.024, 15) + 0.5 * slide(t, 0.024, 330, 92, 30) * after(t, 0.024, 15) + 0.9 * cloth * after(t, 0.125, 48);
    } else if (cue === "takedown") {
      // kept quiet: cloth caught, a muffled thrust, and the body let down
      s = 0.6 * cloth * brush(t, 0.04, 0.04) + (1.1 * low + 0.35 * cloth) * after(t, 0.07, 34) + 0.2 * slide(t, 0.07, 260, 130, 30) * after(t, 0.07, 30) + (1.2 * low + 0.3 * cloth) * after(t, 0.205, 30) + 0.17 * slide(t, 0.205, 210, 110, 30) * after(t, 0.205, 26);
    } else if (cue === "hurt") {
      // struck himself: a blunt thud and a sour note falling away, which no blow he deals has
      const fall = slide(t, 0.004, 520, 215, 11);
      s = (1.2 * cloth + 0.9 * low) * after(t, 0.004, 48) + 0.34 * (fall + 0.35 * fall * Math.abs(fall)) * after(t, 0.004, 14);
    } else if (cue === "roll") {
      // shoulder and back across the ground, then the feet
      s = 0.75 * cloth * brush(t, 0.08, 0.08) + 0.6 * cloth * brush(t, 0.2, 0.09) + 0.9 * low * (after(t, 0.05, 34) + after(t, 0.235, 34));
    } else if (cue === "notice") {
      // one soft knock
      s = 0.3 * knock(t, 0.004, 590, 30, 0.2 * n);
    } else {
      // three hard ones, the last left to sound
      s = 0;
      for (const at of KNOCKS) s += 0.5 * knock(t, at, 415, at === KNOCKS[2] ? 16 : 24, 0.6 * n);
    }
    out[i] = s * LEVEL[cue] * Math.min(1, i / 20, (out.length - 1 - i) / 220);
  }
}
