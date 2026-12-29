import { Vector3 } from "three";
import { walking } from "./devout.js";
const { sin, cos, max, abs, PI } = Math;
const BASE = { hip: [0.87, 0], lean: 1, bend: 3, head: 4, turn: 0, l: [0.1, 0.07, 0.03, 0], r: [-0.1, 0.07, 0, 0], knee: [0.2, 0.15, 1], L: [0.25, 0.8, 0.05], R: [-0.25, 0.8, 0.05], tips: [0, -1, 0.1], palm: [-1, 0, 0], w: 0 };
export const pack = (o) => {
  const k = { ...BASE, ...o };
  return [...k.hip, k.lean, k.bend, k.head, k.turn, ...k.l, ...k.r, ...k.knee, ...k.L, ...k.R, ...k.tips, ...k.palm, k.w];
};
const HEELS = { l: [0.1, 0.1, 0, 72], r: [-0.1, 0.1, 0, 72], knee: [0.12, 0, 1], hip: [0.31, 0.06] };
const CROSS = { hip: [0.14, -0.06], lean: -4, bend: 16, l: [-0.13, 0.08, 0.2, 30], r: [0.13, 0.07, 0.27, 30], knee: [1, 0.35, 0.25] };
const sat = (o, folded) => folded ? { ...o, ...HEELS, lean: o.lean + 8, L: o.L.map((v, i) => i === 1 ? v + 0.17 : v), R: o.R.map((v, i) => i === 1 ? v + 0.17 : v) } : o;
const beat = (t, n) => max(0, sin(t * n)) ** 0.6;
const work = (f, o = {}) => ({ pose: (t, folded) => pack(o.sits ? sat(f(t), folded) : f(t)), ...o });
export const WORK = {
  stir: work((t) => ({ ...HEELS, lean: 13, bend: 10, head: 18, L: [0.16, 0.42, 0.34], R: [-0.08 + 0.07 * cos(t * 2.2), 0.86, 0.5 + 0.07 * sin(t * 2.2)] }), { tool: "ladle" }),
  prep: work((t) => ({ ...HEELS, lean: 12, bend: 16, head: 24, L: [0.13, 0.26, 0.5], R: [-0.07 + 0.03 * sin(t * 0.7), 0.27 + 0.07 * abs(sin(t * 5)), 0.44], tips: [-0.3, -0.2, 1], palm: [0, -1, 0], w: 0.5 }), { tool: "knife", rate: 18 }),
  wash: work((t) => ({ ...HEELS, lean: 26 + 5 * sin(t * 3.6), bend: 16, head: 14, L: [0.12, 0.3, 0.6 + 0.12 * sin(t * 3.6)], R: [-0.12, 0.3, 0.6 + 0.12 * sin(t * 3.6)], tips: [0, -0.3, 1], palm: [0, -1, 0], w: 0.8 }), { tool: "linen" }),
  weave: work((t) => {
    const s = sin(t * 1.5), k = beat(t + 2.1, 1.5);
    return { hip: [0.13, -0.05], lean: -2 - 5 * k, bend: 14, head: 22, l: [0.13, 0.1, 0.8, -20], r: [-0.13, 0.1, 0.8, -20], knee: [0.3, 1, 0.1], L: [0.2 + 0.12 * max(0, s), 0.42, 0.42 - 0.08 * k], R: [-0.2 - 0.12 * max(0, -s), 0.42, 0.42 - 0.08 * k], tips: [-0.3, 0, 1], palm: [0, -1, 0], w: 0.7 };
  }),
  wind: work((t) => ({ ...CROSS, head: 24, L: [0.12, 0.44, 0.34], R: [-0.1 + 0.08 * cos(t * 4), 0.46 + 0.08 * sin(t * 4), 0.36] }), { sits: true }),
  eat: work((t) => {
    const k = 0.5 - 0.5 * cos(t * 1.15), up = k * k * (3 - 2 * k);
    return { ...CROSS, lean: 2 + 5 * (1 - up), head: 12 + 8 * (1 - up), L: [0.3, 0.24, 0.24], R: [-0.14 + 0.1 * up, 0.24 + 0.2 * up, 0.52 - 0.15 * up] };
  }, { sits: true }),
  rest: work((t) => ({ ...CROSS, head: 3 + 2 * sin(t * 0.6), L: [0.3, 0.22, 0.26], R: [-0.3, 0.22, 0.26], tips: [0, -0.2, 1], palm: [0, -1, -0.2], w: 0.9 }), { sits: true }),
  sleep: work((t) => ({ hip: [0.13, 0], lean: -87, bend: 2 + 1.5 * sin(t * 1.3), head: 10, l: [0.1, 0.09, 0.83, -68], r: [-0.1, 0.09, 0.83, -68], knee: [0.15, 1, 0], L: [0.1, 0.3, -0.2], R: [-0.1, 0.3, -0.18], tips: [-0.8, 0, 0.5], palm: [0, -1, 0], w: 0.8 }), { rate: 4 }),
  draw: work((t) => ({ lean: 12, bend: 10, head: 14, l: [0.14, 0.07, 0.08, 0], r: [-0.14, 0.07, -0.08, 0], L: [0.06, 1.05 - 0.18 * sin(t * 2.4), 0.42], R: [-0.04, 1.05 + 0.18 * sin(t * 2.4), 0.44] }), { up: true, tool: "pail" }),
  pour: work((t) => ({ lean: 24, bend: 14, head: 12, L: [0.13, 0.86, 0.46], R: [-0.13, 0.92 + 0.05 * sin(t * 2), 0.44], tips: [0, -0.2, 1], palm: [0.6, -0.6, 0], w: 0.6 }), { up: true, tool: "pail" }),
  pound: work((t) => {
    const k = 0.5 + 0.5 * sin(t * 4.2);
    return { lean: 9 - 5 * k, bend: 10, head: 14, l: [0.15, 0.07, 0.05, 0], r: [-0.15, 0.07, -0.05, 0], L: [0.03, 1.08 + 0.26 * k, 0.42], R: [-0.03, 0.88 + 0.26 * k, 0.46] };
  }, { up: true, tool: "pestle", rate: 20 }),
  chop: work((t) => {
    const p = t * 0.55 % 1, k = p < 0.55 ? p / 0.55 : p < 0.68 ? 1 - (p - 0.55) / 0.13 : 0;
    return { lean: 22 - 20 * k, bend: 14 - 12 * k, head: 8, l: [0.17, 0.07, 0.12, 0], r: [-0.17, 0.07, -0.1, 0], L: [0.05, 0.78 + 0.86 * k, 0.5 - 0.3 * k], R: [-0.05, 0.86 + 0.86 * k, 0.44 - 0.3 * k] };
  }, { up: true, tool: "axe", rate: 24 }),
  lay: work((t) => ({ hip: [0.72, -0.12], lean: 38, bend: 18, head: -4, L: [0.16, 0.7 + 0.12 * sin(t * 1.8), 0.5], R: [-0.16, 0.7 + 0.12 * sin(t * 1.8), 0.5] }), { up: true }),
  scoop: work((t) => ({ lean: 26 + 6 * sin(t * 1.6), bend: 14, head: 12, L: [0.24, 1.02, 0.4], R: [-0.12, 1 + 0.12 * sin(t * 1.6), 0.5 + 0.08 * cos(t * 1.6)] }), { up: true, tool: "bowl" }),
  feed: work((t) => {
    const s = sin(t * 2.4);
    return { lean: 10, bend: 8, head: 16, L: [0.12, 1.02, 0.28], R: [-0.16 - 0.16 * s, 1 + 0.05 * s, 0.34 + 0.14 * s], tips: [0, -0.1, 1], palm: [0.2, 0.9, 0], w: 0.6 };
  }, { up: true, tool: "bowl" }),
  plant: work((t) => {
    const k = t * 0.62 % 1, d = k < 0.35 ? k / 0.35 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4, e = d * d * (3 - 2 * d);
    return { hip: [0.8, -0.24], lean: 58, bend: 24, head: -6, l: [0.17, 0.07, 0.1, 0], r: [-0.17, 0.07, -0.12, 10], knee: [0.15, 0.1, 1], L: [0.16, 0.62, 0.5], R: [-0.1 - 0.06 * sin(t * 1.3), 0.62 - 0.48 * e, 0.5 + 0.14 * e] };
  }, { up: true, rate: 10 }),
  sell: work((t) => {
    const g = max(0, sin(t * 0.31)) ** 6, w = sin(t * 5.2) * 0.05 * g;
    return { lean: 5 + 3 * g, bend: 5, head: 5 - 4 * g, turn: 4 * sin(t * 0.21), L: [0.24, 0.96, 0.26], R: [-0.24 - 0.05 * g + w, 0.96 + 0.28 * g, 0.27 + 0.14 * g] };
  }, { up: true, rate: 7 }),
  sweep: work((t) => {
    const s = sin(t * 2.1);
    return { hip: [0.85, 0], lean: 20, bend: 14, head: 12, turn: 5 * s, L: [0.1, 0.98, 0.2], R: [-0.08 + 0.2 * s, 0.8, 0.42] };
  }, { up: true, tool: "broom" })
};
const ARMS = {
  tray: [0.2, 1.02, 0.36, -0.2, 1.02, 0.36, 0, 0.1, 1, 0, 1, 0, 0.9],
  basket: [0.2, 0.98, 0.34, -0.2, 0.98, 0.34, 0, 0.1, 1, 0.2, 0.9, 0, 0.8],
  pails: [0.24, 0.84, 0.1, -0.2, 1.42, 0.3, 0, 0.5, 0.8, 0, -1, 0, 0],
  wood: [0.24, 0.84, 0.1, -0.24, 1.5, 0.28, 0, 0.5, 0.8, 0, -1, 0, 0]
};
export const walks = (a, on, carry) => {
  const k = on ? walking(a) : pack({}), arms = ARMS[carry];
  if (arms) k.splice(17, 13, ...arms);
  return k;
};
const V = (x, y, z) => new Vector3(x, y, z);
export const CARRY = {
  tray: { both: V(0, 0.04, 0.08) },
  basket: { both: V(0, -0.04, 0.08) },
  linen: { both: V(0, -0.05, 0.1) },
  pails: { over: 0.02 },
  wood: { over: 0.05 },
  ladle: { at: V(0, -0.02, 0.08) },
  knife: { at: V(0, -0.03, 0.08) },
  broom: { at: V(0, -0.02, 0.07) },
  pestle: { at: V(0.03, 0, 0.08) },
  pail: { at: V(0, -0.05, 0.08) },
  axe: { at: V(0.03, 0, 0.07), tilt: (t) => {
    const p = t * 0.55 % 1, k = p < 0.55 ? p / 0.55 : p < 0.68 ? 1 - (p - 0.55) / 0.13 : 0;
    return 0.35 - 1.5 * k;
  } },
  bowl: { left: true, at: V(-0.03, 0.02, 0.08) }
};
