import type { Stance } from "./logic";

export type Cue = "dirt" | "timber" | "splash" | "parry";

// Two contacts per walk, jog or crouch loop. Count actual travel so pushing against
// a wall goes quiet. Start partway through the stride for a prompt first step.
export const FIRST_STEP = 0.8;
export function stepPhase(phase: number, metres: number, stance: Stance) {
  if (metres < 0.0001) return FIRST_STEP;
  const stride = stance.crouched ? 1.7 : stance.running ? 2.9 : 2.27;
  return phase + metres / stride;
}

export function stepVolume(stance: Stance) {
  return stance.crouched ? 0.24 : stance.sprinting ? 1 : stance.running ? 0.85 : 0.58;
}

// The ground follows the terrain, including hills. Raised floors, bridges and
// jetties have their own collision tops. Mud can drop below the ground.
export function stepSurface(feet: number, terrain: number) {
  return feet > terrain + 0.04 ? "timber" : "dirt";
}

// Render once from the town's noise. All four mono buffers together use under 120 KiB.
export const CUE_RATE = 22050;
export const CUE_SECONDS = { dirt: 0.19, timber: 0.2, splash: 0.52, parry: 0.45 };

export function renderCue(cue: Cue, out: Float32Array, noise: Float32Array) {
  let low = 0, mid = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / CUE_RATE;
    const angle = 2 * Math.PI * t;
    const n = noise[i];
    low += 0.08 * (n - low);
    mid += 0.42 * (n - mid);
    let sample: number;
    if (cue === "dirt") {
      // Weight on the heel, then a softer gravel scuff as the foot settles.
      const scuff = Math.max(0, 1 - Math.abs(t - 0.065) / 0.055);
      sample = (0.5 * low + 0.12 * Math.sin(angle * (112 - 260 * t))) * Math.exp(-34 * t)
        + (mid - low) * (0.17 * Math.exp(-50 * t) + 0.09 * scuff);
    } else if (cue === "timber") {
      // A dry tap and two short, hollow plank resonances.
      sample = (0.2 * n + 0.35 * low) * Math.exp(-105 * t)
        + 0.13 * Math.sin(angle * 192) * Math.exp(-28 * t)
        + 0.075 * Math.sin(angle * 467) * Math.exp(-44 * t);
    } else if (cue === "splash") {
      // A low plunge, then a broader wash of spray and scattered rising bubbles.
      sample = 0.85 * low * Math.exp(-10 * t)
        + (mid - low) * 3.6 * t * Math.exp(-11 * t)
        + (n - mid) * 0.08 * Math.exp(-25 * t);
    } else {
      // A sharp contact with a sustained, inharmonic ring above the surf.
      sample = 0.3 * (n - low) * Math.exp(-105 * t)
        + 0.14 * Math.sin(angle * 1180) * Math.exp(-12 * t)
        + 0.1 * Math.sin(angle * 1931) * Math.exp(-18 * t)
        + 0.075 * Math.sin(angle * 3287) * Math.exp(-33 * t);
    }
    out[i] = sample * Math.min(1, i / 20, (out.length - 1 - i) / 220);
  }
  if (cue === "splash") {
    for (let j = 0; j < 15; j++) {
      const start = Math.floor((0.04 + j * 0.022 + 0.01 * noise[j]) * CUE_RATE);
      const hz = 670 + 430 * noise[j + 15];
      for (let i = 0; i < 0.1 * CUE_RATE; i++) {
        const t = i / CUE_RATE;
        out[start + i] += 0.065 * Math.sin(2 * Math.PI * hz * t * (1 + 4 * t)) * Math.exp(-63 * t);
      }
    }
  }
}
