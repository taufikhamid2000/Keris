// The sounds of getting about and of things thrown: hooves, a climb, a landing, a winded man, and a stone, a knife or an
// obor coming down. Drawn once each from the town's noise, like the rest (actionSounds.ts); recipes and their timing only.
import { after, brush, slide } from "./actionSounds";
import { CUE_RATE } from "./gameplayAudio";

/** how long each is (s); all seven together use under 180 KiB */
export const MOVE_SECONDS = { hoof: 0.14, climb: 0.26, land: 0.2, winded: 0.52, stone: 0.16, knife: 0.2, flame: 0.42 };

export type MoveCue = keyof typeof MOVE_SECONDS;

const FROM: Record<MoveCue, number> = { hoof: 2300, climb: 8700, land: 15100, winded: 22300, stone: 31700, knife: 36100, flame: 47300 };
/** how loud each is beside the parry */
const LEVEL: Record<MoveCue, number> = { hoof: 0.42, climb: 0.33, land: 0.35, winded: 0.11, stone: 0.4, knife: 0.45, flame: 0.55 };

/** a horse's stride (m), as its legs keep it at a walk and at a gallop (horse.ts) */
const STRIDE = 4;
/** where in the stride each hoof falls: four even beats at a walk, three quick ones and a breath at a gallop */
const WALK = [0, 0.25, 0.5, 0.75];
const GALLOP = [0, 0.18, 0.36];

/** Move a stride (0..1) on by `metres`: where it is now, and whether a hoof came down on the way. */
export function hoofStep(phase: number, metres: number, gallop: boolean): { phase: number; beat: boolean } {
  const to = phase + metres / STRIDE;
  const beat = (gallop ? GALLOP : WALK).some((b) => Math.floor(to - b) > Math.floor(phase - b));
  return { phase: to % 1, beat };
}

/** how loud a landing is for the speed it is met at (m/s): a hop is light, a drop off a roof is not */
export const landVolume = (speed: number) => Math.max(0.3, Math.min(1, (speed - 3) / 10));

/** how loud something is that comes down this far off (m): always to be heard, as it was thrown to be */
export const thrownVolume = (metres: number) => Math.max(0.3, Math.min(1, 1.1 - metres / 45));

/** Fill `out` (mono, CUE_RATE) with one cue. `noise` is white, -1..1, and only read. */
export function renderMove(cue: MoveCue, out: Float32Array, noise: Float32Array): void {
  let low = 0;
  let mid = 0;
  // a throat: the noise through one resonance, for breath
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / CUE_RATE;
    const n = noise[(i + FROM[cue]) % noise.length];
    low += 0.08 * (n - low);
    mid += 0.42 * (n - mid);
    const cloth = mid - low;
    const edge = n - mid;
    let s: number;
    if (cue === "hoof") {
      // the weight into the earth, and the hollow of the hoof over it
      s = (1.3 * low + 0.7 * cloth) * after(t, 0.004, 44) + 0.36 * slide(t, 0.004, 260, 130, 40) * after(t, 0.004, 36) + 0.3 * slide(t, 0.004, 690, 560, 40) * after(t, 0.004, 62);
    } else if (cue === "climb") {
      // a hand slapped on the edge, then the body drawn up over it
      s = 1.1 * cloth * after(t, 0.006, 70) + 0.7 * low * after(t, 0.006, 40) + 0.75 * cloth * brush(t, 0.15, 0.1) + 0.8 * low * after(t, 0.19, 40);
    } else if (cue === "land") {
      // both feet, not quite together, and the knees taking it
      const feet = after(t, 0.004, 40) + 0.7 * after(t, 0.032, 40);
      s = (1.5 * low + 1.0 * cloth) * feet + 0.45 * slide(t, 0.004, 300, 95, 34) * after(t, 0.004, 22);
    } else if (cue === "winded") {
      // a short breath in, a longer one out and lower
      const out2 = t > 0.2;
      const hz = out2 ? 780 : 1350;
      const y = n * 0.12 + 1.86 * Math.cos((2 * Math.PI * hz) / CUE_RATE) * y1 - 0.865 * y2;
      y2 = y1;
      y1 = y;
      s = y * (0.7 * brush(t, 0.1, 0.095) + 1.15 * brush(t, 0.34, 0.14)) + 0.12 * edge * brush(t, 0.1, 0.095);
    } else if (cue === "stone") {
      // it strikes, and skips once
      s = 0;
      for (const [at, k] of [[0.004, 1], [0.085, 0.45]]) s += k * ((1.3 * cloth + 0.5 * edge) * after(t, at, 130) + 0.5 * slide(t, at, 820, 700, 40) * after(t, at, 85) + 0.8 * low * after(t, at, 60));
    } else if (cue === "knife") {
      // thin iron on the ground: higher and shorter than the parry, and it rattles to a stop
      s = 0;
      for (const [at, k] of [[0.004, 1], [0.062, 0.6], [0.105, 0.4], [0.134, 0.25]])
        s += k * ((0.3 * slide(t, at, 4300, 4300, 1) + 0.22 * slide(t, at, 6150, 6150, 1)) * after(t, at, 55) + 0.8 * cloth * after(t, at, 150) + 0.2 * slide(t, at, 560, 480, 40) * after(t, at, 90));
    } else {
      // pitch catching: a soft rush of air, then the fire licking
      const lick = 0.65 + 0.35 * Math.sin(2 * Math.PI * 23 * t) * Math.sin(2 * Math.PI * 9 * t);
      const spit = noise[(Math.floor(t * 70) * 977 + FROM.flame) % noise.length] > 0.62 ? Math.exp(-420 * ((t * 70) % 1) / 70) : 0;
      s = (1.5 * low + 0.6 * cloth) * lick * Math.min(1, t / 0.07) * after(t, 0, 5.5) + 0.7 * edge * spit * after(t, 0.06, 3);
    }
    out[i] = s * LEVEL[cue] * Math.min(1, i / 20, (out.length - 1 - i) / 220);
  }
}
