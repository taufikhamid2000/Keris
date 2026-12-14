import { describe, expect, it } from "vitest";
import { ACTION_SECONDS, KNOCKS, renderAction, type ActionCue } from "./actionSounds";
import { CUE_RATE, CUE_SECONDS, renderCue } from "./gameplayAudio";

const CUES = Object.keys(ACTION_SECONDS) as ActionCue[];
const noiseOf = (length: number) => {
  let a = 7;
  return Float32Array.from({ length }, () => (a = (a * 1103515245 + 12345) % 2 ** 31) / 2 ** 30 - 1);
};
const noise = noiseOf(44100 * 3);
const render = (cue: ActionCue, from = noise) => {
  const out = new Float32Array(Math.round(ACTION_SECONDS[cue] * CUE_RATE));
  renderAction(cue, out, from);
  return out;
};
const parry = new Float32Array(Math.round(CUE_SECONDS.parry * CUE_RATE));
renderCue("parry", parry, noise);

const peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
/** how loud it is between two times (s) */
const level = (x: Float32Array, a: number, b: number) => {
  const part = x.slice(Math.round(a * CUE_RATE), Math.round(b * CUE_RATE));
  return Math.sqrt(part.reduce((e, v) => e + v * v, 0) / part.length);
};
/** its loudest 50 ms, about what the ear goes by for a short sound */
const loudness = (x: Float32Array) => {
  let m = 0;
  for (let t = 0; t + 0.05 <= x.length / CUE_RATE; t += 0.01) m = Math.max(m, level(x, t, t + 0.05));
  return m;
};
/** the share of it between two pitches (Hz), in steps finer than a ringing tone is wide */
const share = (x: Float32Array, lo: number, hi: number) => {
  let inside = 0;
  let all = 0;
  for (let f = 40; f < 9000; f += 10) {
    // Goertzel: the energy at one pitch
    const k = 2 * Math.cos((2 * Math.PI * f) / CUE_RATE);
    let a = 0;
    let b = 0;
    for (let i = 0; i < x.length; i++) {
      const next = x[i] + k * a - b;
      b = a;
      a = next;
    }
    const e = a * a + b * b - k * a * b;
    all += e;
    if (f >= lo && f < hi) inside += e;
  }
  return inside / all;
};

describe("the sounds of a fight", () => {
  it("are audible, leave headroom, start and end in silence, and fit in 180 KiB", () => {
    let bytes = 0;
    for (const cue of CUES) {
      const x = render(cue);
      bytes += x.byteLength;
      expect(x.every(Number.isFinite), cue).toBe(true);
      expect(peak(x), cue).toBeGreaterThan(0.1);
      expect(peak(x), cue).toBeLessThan(0.7);
      expect(Math.abs(x[0]) + Math.abs(x[x.length - 1]), cue).toBe(0);
    }
    expect(bytes).toBeLessThan(180 * 1024);
  });

  it("only read the noise, and take a short one too", () => {
    const short = noiseOf(1000);
    const before = short.slice();
    for (const cue of CUES) {
      expect(render(cue, short).every(Number.isFinite), cue).toBe(true);
      expect(render(cue), cue).toEqual(render(cue));
    }
    expect(short).toEqual(before);
  });

  it("weigh what they mean: a heavy blow over a light one, a takedown and a roll kept down, the alarm over all the guards' other sounds", () => {
    const l = Object.fromEntries(CUES.map((c) => [c, loudness(render(c))])) as Record<ActionCue, number>;
    expect(l.heavyHit).toBeGreaterThan(l.lightHit * 1.3);
    expect(l.takedown).toBeLessThan(l.lightHit);
    expect(l.roll).toBeLessThan(l.lightHit);
    expect(l.alarm).toBeGreaterThan(l.notice * 1.8);
    for (const c of ["takedown", "roll", "notice"] as const) expect(l[c], c).toBeLessThan(loudness(parry));
  });

  it("leave the bright ring to the parry", () => {
    expect(share(parry, 1000, 3500)).toBeGreaterThan(0.8);
    for (const cue of CUES) expect(share(render(cue), 1000, 3500), cue).toBeLessThan(0.5);
  });

  it("carry on a phone's small speaker, which has little below 300 Hz", () => {
    for (const cue of CUES) expect(share(render(cue), 300, 9000), cue).toBeGreaterThan(0.4);
  });
});

describe("the guards", () => {
  it("knock once when one notices, and three times for the alarm", () => {
    const alarm = render("alarm");
    for (const at of KNOCKS) {
      expect(level(alarm, at, at + 0.02)).toBeGreaterThan(0.1);
      if (at > 0.1) expect(level(alarm, at - 0.02, at)).toBeLessThan(level(alarm, at, at + 0.02) / 3);
    }
    // one knock, dying away from the start
    const notice = render("notice");
    const parts = [0, 0.04, 0.08, 0.12].map((t) => level(notice, t, t + 0.04));
    for (let i = 1; i < parts.length; i++) expect(parts[i]).toBeLessThan(parts[i - 1]);
  });
});
