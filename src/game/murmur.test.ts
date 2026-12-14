import { describe, expect, it } from "vitest";
import { MURMUR, crowdSound, renderMurmur, type Talker } from "./murmur";

let seed = 7;
const noise = Float32Array.from({ length: 48000 * 3 }, () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 30 - 1);
const loop = new Float32Array(MURMUR.seconds * MURMUR.rate);
const steps = [...renderMurmur(loop, noise)].length;
const level = (from: number, to: number) => {
  const x = loop.slice(Math.round(from * MURMUR.rate), Math.round(to * MURMUR.rate));
  return Math.sqrt(x.reduce((e, v) => e + v * v, 0) / x.length);
};

describe("the murmur", () => {
  it("is small, has headroom and only reads the noise", () => {
    expect(loop.byteLength).toBeLessThan(270 * 1024);
    expect(loop.every((v) => Number.isFinite(v) && Math.abs(v) < 0.9)).toBe(true);
    const short = noise.slice(0, 2000);
    const before = short.slice();
    for (const _ of renderMurmur(new Float32Array(5000), short)) void _;
    expect(short).toEqual(before);
    expect(steps).toBe(MURMUR.voices);
  });

  it("runs on from its end into its beginning without a click", () => {
    const jumps = Array.from(loop, (v, i) => Math.abs(v - loop[(i + loop.length - 1) % loop.length]));
    expect(jumps[0]).toBeLessThan(Math.max(...jumps.slice(1)));
  });

  it("rises and falls as talk does, but never stops", () => {
    const parts = Array.from({ length: MURMUR.seconds * 4 }, (_, i) => level(i / 4, (i + 1) / 4));
    expect(Math.min(...parts)).toBeGreaterThan(0.02);
    expect(Math.max(...parts)).toBeGreaterThan(Math.min(...parts) * 1.4);
  });

  it("is voices, not a rumble: much of it lies where vowels are", () => {
    const energy = (lo: number, hi: number) => {
      let sum = 0;
      for (let f = lo; f < hi; f += 7) {
        const k = 2 * Math.cos((2 * Math.PI * f) / MURMUR.rate);
        let a = 0;
        let b = 0;
        for (const v of loop) {
          const next = v + k * a - b;
          b = a;
          a = next;
        }
        sum += a * a + b * b - k * a * b;
      }
      return sum;
    };
    expect(energy(300, 2500) / energy(40, 5400)).toBeGreaterThan(0.35);
  });
});

describe("how much of it is heard", () => {
  const at = (x: number, z: number, over: Partial<Talker> = {}): Talker => ({ x, z, fear: 0, cower: false, ...over });
  const ring = (n: number, r: number, over: Partial<Talker> = {}) => Array.from({ length: n }, (_, i) => at(r * Math.sin((i * 2 * Math.PI) / n), r * Math.cos((i * 2 * Math.PI) / n), over));
  const volume = (people: (Talker | null)[], dark = 0) => crowdSound({ x: 0, z: 0 }, 0, people, dark).volume;

  it("grows with the crowd and as one nears it, and is nothing out where nobody is", () => {
    expect(volume([])).toBe(0);
    expect(volume([null, at(MURMUR.hear + 1, 0)])).toBe(0);
    expect(volume([at(6, 0)])).toBeLessThan(0.05);
    expect(volume(ring(12, 8))).toBeGreaterThan(volume(ring(5, 8)));
    expect(volume(ring(12, 8))).toBeGreaterThan(volume(ring(12, 20)));
    expect(volume(ring(60, 3))).toBeLessThanOrEqual(1);
  });

  it("counts those who have stopped to talk for more, and the frightened, the sleeping and those going to prayer for nothing", () => {
    expect(volume(ring(8, 8, { with: {} }))).toBeGreaterThan(volume(ring(8, 8)));
    for (const still of [{ fear: 3 }, { cower: true }, { lie: true }, { busy: true }]) expect(volume(ring(12, 8, still))).toBe(0);
  });

  it("is lower at night", () => {
    expect(volume(ring(12, 8), 1)).toBeLessThan(volume(ring(12, 8), 0) / 2);
    expect(volume(ring(12, 8), 1)).toBeGreaterThan(0);
  });

  it("comes from the side the people are on, and turns with the camera", () => {
    const left = ring(6, 2).map((q) => ({ ...q, x: q.x + 12 }));
    const a = crowdSound({ x: 0, z: 0 }, 0, left, 0).pan;
    const b = crowdSound({ x: 0, z: 0 }, Math.PI, left, 0).pan;
    expect(a).toBeLessThan(-0.4);
    expect(b).toBeCloseTo(-a);
    expect(Math.abs(crowdSound({ x: 0, z: 0 }, 0, ring(8, 8), 0).pan)).toBeLessThan(0.01);
  });
});
