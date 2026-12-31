import * as THREE from "three";
import { box, face } from "./istana.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { mix, ss } from "./sums.js";
const { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math, V3 = THREE.Vector3;
export const WATER = -1.45;

const WOOD = { hull: [0.62, 0.4, 0.27], wet: [0.3, 0.22, 0.17], rail: [1.02, 0.76, 0.5], deck: [1.06, 0.84, 0.62], dark: [0.42, 0.29, 0.2], spar: [1.05, 0.8, 0.54], red: [0.62, 0.1, 0.06], gold: [1.25, 0.8, 0.24] };
export const LANCARAN = {
  name: "lancaran", L: 22, B: 4.4, deck: 1.1, draft: 0.95, bow: 1.25, stern: 1.1, rail: 0.56, strakes: 9, full: 2.7, seed: 11,
  masts: [{ z: 1.35, h: 10.6, w: 6.8, s: 6.4, low: 2.2, legs: true }, { z: 6.5, h: 8.3, w: 5.1, s: 4.9, low: 2.1 }],
  cabin: { z0: -6.95, z1: -3.75, w: 1.12, h: 1.2 }, poop: { z0: -9.6, z1: -7.15, up: 0.4 }, hatch: { z0: -2.3, z1: -0.3, w: 0.78, up: 0.28 },
  lamps: [[0, 1.72, -7.3], [0, 2, 0.98], [0, 1.9, 6.14]], gap: [1.5, 2.7], oars: [-3, -1.95, -0.9, 3.3, 4.3, 5.3, 6.3], guns: [-2.48, 3.8, 5.8], chaser: 9, curl: 1, stow: [3.2, -0.3], wood: WOOD,
  title: "Helang Laut", helm: [0, -8.05], posts: { mudi: [[0, -8.2], [0.72, -8.9]], batu: [[0.5, 7.7]], layar: [[-0.62, 0.45]] }, swing: 0.25
};
export const PENJAJAP = {
  name: "penjajap", L: 17, B: 3.1, deck: 0.82, draft: 0.62, bow: 1.35, stern: 1.05, rail: 0.46, strakes: 7, full: 2.55, seed: 23,
  masts: [{ z: 0.95, h: 8.6, w: 5.2, s: 5, low: 1.9, legs: true }, { z: 5.1, h: 6.4, w: 3.7, s: 3.6, low: 1.8 }],
  cabin: { z0: -5.15, z1: -3.45, w: 0.82, h: 1 }, poop: { z0: -7.4, z1: -5.35, up: 0.32 }, lamps: [[0, 1.5, -5.5], [0, 1.8, 0.62]],
  gap: [1.35, 2.4], oars: [-2.7, -1.75, -0.8, 2.85, 3.8], oarLong: 4.1, guns: [-0.35], chaser: 6.8, curl: 0.72, stow: [2.75, 0.26], wood: { ...WOOD, hull: [0.5, 0.34, 0.22], rail: [0.9, 0.62, 0.38] },
  title: "Camar", helm: [0, -6.15], posts: { mudi: [[0, -6.3], [0.55, -6.85]], batu: [[0.35, 5.95]], layar: [[-0.5, 0.2]] }, swing: 0.15
};
export const PERAHU = {
  name: "perahu", L: 11, B: 2.3, deck: 0.5, draft: 0.42, bow: 0.95, stern: 0.85, rail: 0.34, strakes: 6, full: 2.4, seed: 5,
  masts: [{ z: 0.9, h: 5.6, w: 3.7, s: 3.4, low: 1.5 }], oars: [-2.6, -1.7, -0.8, 1.9, 2.8], oarLong: 3.5, guns: [], lamps: [[0, 1.75, 0.6]], chaser: 4.05, curl: 0.55,
  wood: { ...WOOD, hull: [0.36, 0.3, 0.25], rail: [0.6, 0.5, 0.4], red: [0.12, 0.1, 0.09], gold: [0.55, 0.5, 0.42] }
};
export const JONG = {
  name: "jong", L: 27, B: 8, deck: 2.9, draft: 1.7, bow: 1.5, stern: 2.3, rail: 0.85, strakes: 11, full: 3.4, seed: 7,
  lamps: [[0, 2.3, 0.9], [0, 2.1, -1.9], [0, 2, -8.1]], masts: [{ z: 1.4, h: 15.5, w: 9, s: 8.6, low: 3, legs: true }, { z: 8.4, h: 12, w: 6.6, s: 6.4, low: 2.8 }, { z: -8.6, h: 9.6, w: 5, s: 4.6, low: 3.6 }],
  cabin: { z0: -7.4, z1: -2.2, w: 2.3, h: 1.9 }, poop: { z0: -12, z1: -7.6, up: 1.3 }, hatch: { z0: 3.2, z1: 6.4, w: 1.4, up: 0.4 },
  oars: [], guns: [], curl: 0, wood: { ...WOOD, hull: [0.5, 0.36, 0.26], red: [0.4, 0.22, 0.12] }
};

export function shape(k) {
  const H = k.L / 2, part = (z) => max(-1, min(1, z / H)), rise = (z) => {
    const s = part(z);
    return (s > 0 ? k.bow : k.stern) * abs(s) ** 3;
  };
  const half = (z) => {
    const s = abs(part(z));
    return k.B / 2 * max(0, 1 - s ** (z > 0 ? k.full - 0.35 : k.full)) ** 0.8;
  };
  const deck = (z) => k.deck + rise(z), lift = (z) => max(0, abs(part(z)) - 0.74) ** 2, rail = (z) => deck(z) + k.rail + lift(z) * 7 * k.rail;
  const keel = (z) => mix(-k.draft, deck(z) - 0.12, abs(part(z)) ** 4.2);
  const p = k.poop, h = k.hatch, c = k.cabin;
  const floorAt = (x, z) => {
    const w = half(z) - 0.03;
    if (abs(z) > H * 0.96 || abs(x) > w + 0.1) return -Infinity;
    if (p && z >= p.z0 && z <= p.z1) return deck(p.z1) + p.up;
    if (h && z >= h.z0 && z <= h.z1 && abs(x) <= h.w) return deck(z) + h.up;
    return deck(z) - 0.012 * x * x;
  };
  const open = (z) => !!k.gap && z > k.gap[0] && z < k.gap[1];
  return { H, half, deck, rail, keel, floorAt, open, cabin: c };
}

export function sheet(gb, n, m, at, tint, uv = 0.55) {
  const g = new THREE.PlaneGeometry(1, 1, n, m), P = g.attributes.position, U = g.attributes.uv, C = [];
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.5, v = P.getY(i) + 0.5, p = at(u, v);
    P.setXYZ(i, p[0], p[1], p[2]);
    U.setXY(i, p[3] ?? v * 0.3, p[4] ?? p[2] * uv);
    C.push(p[5] ?? 1);
  }
  g.computeVertexNormals();
  const from = gb.p.length / 3;
  gb.add(g, new THREE.Matrix4(), { tint, tris: g.index.array });
  if (C.some((c) => c !== 1)) {
    const map = [...new Set(g.index.array)];
    map.forEach((i, j) => {
      for (let e = 0; e < 3; e++) gb.c[(from + j) * 3 + e] *= C[i];
    });
  }
}

const X = new V3(), Y = new V3(), Z = new V3(), W = new V3();
export function pipe(gb, pts, rad, sides, tint, flat = 1) {
  const P = pts.map((p) => p.isVector3 ? p : new V3(...p)), n = P.length, o = gb.p.length / 3, r = typeof rad === "function" ? rad : () => rad, t = P.map((_, i) => P[min(n - 1, i + 1)].clone().sub(P[max(0, i - 1)]).normalize());
  X.set(abs(t[0].y) > 0.9 ? 1 : 0, abs(t[0].y) > 0.9 ? 0 : 1, 0).cross(t[0]).normalize();
  let run = 0;
  P.forEach((p, i) => {
    X.addScaledVector(t[i], -X.dot(t[i])).normalize();
    Y.crossVectors(t[i], X);
    if (i) run += p.distanceTo(P[i - 1]);
    const w = r(i / (n - 1));
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * 2 * PI, c = cos(a), s = sin(a);
      Z.copy(X).multiplyScalar(c).addScaledVector(Y, s * flat);
      W.copy(p).addScaledVector(Z, w);
      gb.p.push(W.x, W.y, W.z);
      Z.normalize();
      gb.n.push(Z.x, Z.y, Z.z);
      gb.u.push(j / sides * w * 4.5, run * 0.55);
      gb.c.push(...tint);
    }
  });
  const m = sides + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
    const a = o + i * m + j, b = a + m;
    gb.i.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]]) {
    const c = gb.p.length / 3, d = t[i];
    gb.p.push(P[i].x, P[i].y, P[i].z);
    gb.n.push(d.x * s, d.y * s, d.z * s);
    gb.u.push(0, run * 0.55);
    gb.c.push(...tint);
    for (let j = 0; j < sides; j++) {
      const a = o + i * m + j;
      s > 0 ? gb.i.push(c, a, a + 1) : gb.i.push(c, a + 1, a);
    }
  }
}
const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))).getPoints(n);
const cord = (gb, a, b, r = 0.016, slack = 0, tint = [0.42, 0.33, 0.22]) => pipe(gb, slack ? Array.from({ length: 7 }, (_, i) => [mix(a[0], b[0], i / 6), mix(a[1], b[1], i / 6) - slack * 4 * (i / 6) * (1 - i / 6), mix(a[2], b[2], i / 6)]) : [a, b], r, 4, tint);

function hullOf(k, f, wood, band) {
  const { hull, wet, rail, dark, red } = k.wood, N = 44, r = rng(k.seed), up = (z) => f.deck(z) + 0.05, across = (v) => sin(v * PI / 2) ** 0.62, high = (v) => (1 - cos(v * PI / 2)) ** 0.92;
  const at = (z, v) => [f.half(z) * across(v), mix(f.keel(z), up(z), high(v)), z * (0.875 + 0.125 * v)];
  const M = k.strakes, tones = Array.from({ length: M }, () => 0.86 + r() * 0.28);
  for (const s of [-1, 1]) for (let j = 0; j < M; j++) {
    const v0 = j / M, v1 = (j + 1) / M, tone = (j === M - 1 ? red : hull).map((c) => c * tones[j]);
    const p = (u, v, out) => {
      const z = (u * 2 - 1) * f.H * s, q = at(z, v0 + (v1 - v0) * v), g = hypot(q[0], 0.4), y = WATER + q[1];
      return [s * (q[0] + out * min(1, q[0] * 3)), q[1], q[2], v * 0.24 + j * 0.31, q[2] * 0.5 + j * 0.27, mix(wet[0] / hull[0], 1, ss(WATER - 0.05, WATER + 0.3, y + 0.05 * sin(z * 2.3) * g))];
    };
    sheet(wood, N, 1, (u, v) => p(u, v, 0.034 * (1 - v)), tone);
    sheet(wood, N, 1, (u, v) => p(u, 0, 0.06 * v - 0.026), dark);
  }
  const inner = (z) => max(0, f.half(z) - 0.075), runs = k.gap ? [[-f.H, k.gap[0]], [k.gap[1], f.H]] : [[-f.H, f.H]];
  for (const s of [-1, 1]) for (const [a, b] of runs) {
    const n = max(3, round((b - a) * 2.2)), z = (u) => mix(a, b, s > 0 ? u : 1 - u), fore = (q, y) => q * (1 + 0.028 * ss(up(q), f.rail(q), y));
    sheet(wood, n, 1, (u, v) => {
      const q = z(u), y = mix(up(q), f.rail(q), v);
      return [s * (f.half(q) + 0.01), y, fore(q, y), v * 0.4, q * 0.5];
    }, hull.map((c) => c * 0.92));
    sheet(wood, n, 1, (u, v) => {
      const q = z(1 - u), y = mix(f.deck(q) - 0.05, f.rail(q), v);
      return [s * inner(q), y, fore(q, y), v * 0.4 + 2, q * 0.5];
    }, hull.map((c) => c * 0.86));
    if (band) sheet(band, n, 1, (u, v) => {
      const q = z(u), y = mix(up(q) + k.rail * 0.2, f.rail(q) - k.rail * 0.16, v);
      return [s * (f.half(q) + 0.032), y, fore(q, y), q * 0.72, v];
    }, [1, 1, 1]);
    for (const [lift, out, w, h, c] of [[0.015, -0.035, 0.17, 0.075, rail], [-k.rail - 0.01, 0.03, 0.1, 0.12, red]]) {
      const cap = Array.from({ length: n + 1 }, (_, i) => {
        const q = z(i / n), y = f.rail(q) + lift - (lift < 0 ? f.rail(q) - f.deck(q) - k.rail : 0);
        return [s * max(0, f.half(q) + out), y, fore(q, y)];
      });
      for (let i = 0; i < n; i++) {
        const [p, q] = [cap[i], cap[i + 1]], l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        box(wood, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, w, h, l + 0.02, c.map((v) => v * (0.9 + 0.2 * r())), atan2(q[0] - p[0], q[2] - p[2]), -Math.asin((q[1] - p[1]) / l));
      }
    }
    for (let i = 0; i <= n; i += 2) {
      const q = z(i / n);
      if (f.half(q) > 0.35) box(wood, s * (inner(q) - 0.03), (f.deck(q) + f.rail(q)) / 2, fore(q, f.rail(q)), 0.07, f.rail(q) - f.deck(q), 0.09, rail.map((c) => c * 0.72));
    }
    if (k.gap) for (const q of [a, b]) if (abs(q) < f.H) box(wood, s * (f.half(q) - 0.03), (f.deck(q) + f.rail(q)) / 2 + 0.09, q, 0.15, f.rail(q) - f.deck(q) + 0.2, 0.13, rail);
  }
}

function deckOf(k, f, wood) {
  const { deck, dark, rail } = k.wood, r = rng(k.seed + 1), w = 0.27, n = floor(k.B / 2 / w) + 1, step = 0.6;
  for (let i = -n; i < n; i++) {
    const g = 0.82 + r() * 0.32, h = (r() - 0.5) * 0.06, tone = [deck[0] * (g + h), deck[1] * g, deck[2] * (g - h)], shift = r() * 4;
    let line = [];
    const flush = () => {
      if (line.length < 2) return line = [];
      for (let j = 1; j < line.length; j++) {
        const [a, b] = [line[j - 1], line[j]], y = (x, z) => f.deck(z) - 0.012 * x * x + 0.002 * (i & 1), cut = floor((a.z + shift) / 3.1) !== floor((b.z + shift) / 3.1) ? 0.72 : 1;
        face(wood, [[a.x1, y(a.x1, a.z), a.z], [a.x0, y(a.x0, a.z), a.z], [b.x0, y(b.x0, b.z), b.z], [b.x1, y(b.x1, b.z), b.z]], [[0.18, a.z * 0.55], [0, a.z * 0.55], [0, b.z * 0.55], [0.18, b.z * 0.55]].map(([u, v]) => [u + i * 0.37, v + shift]), tone.map((c) => c * cut));
      }
      line = [];
    };
    for (let z = -f.H * 0.97; z <= f.H * 0.97; z += step) {
      const lim = f.half(z) - 0.06, x0 = max(-lim, i * w + 0.006), x1 = min(lim, (i + 1) * w - 0.006);
      if (x1 - x0 < 0.02) flush();
      else line.push({ x0, x1, z });
    }
    flush();
  }
  sheet(wood, 24, 2, (u, v) => {
    const z = (0.5 - u) * 2 * f.H * 0.97, x = (v * 2 - 1) * max(0, f.half(z) - 0.05);
    return [x, f.deck(z) - 0.03, z];
  }, dark.map((c) => c * 0.35));
  const p = k.poop, h = k.hatch;
  if (p) {
    const y = f.deck(p.z1) + p.up, m = round((p.z1 - p.z0) / 0.24);
    for (let i = 0; i < m; i++) {
      const z = mix(p.z0, p.z1, (i + 0.5) / m), g = 0.84 + r() * 0.3;
      box(wood, 0, y - 0.025, z, 2 * max(0.1, f.half(z) - 0.1), 0.05, (p.z1 - p.z0) / m - 0.012, deck.map((c) => c * g));
    }
    box(wood, 0, y - p.up / 2 - 0.03, p.z1 - 0.03, 2 * f.half(p.z1) - 0.24, p.up, 0.06, dark);
    if (p.up > 0.7) for (let i = 1; i < 4; i++) box(wood, 1.5, f.deck(p.z1) + p.up * i / 4, p.z1 + (4 - i) * 0.24, 0.9, 0.06, 0.26, rail);
  }
  if (h) {
    const z = (h.z0 + h.z1) / 2, y = f.deck(z) + h.up, d = h.z1 - h.z0, m = round(h.w * 2 / 0.2);
    for (const s of [-1, 1]) box(wood, s * h.w, y - h.up / 2, z, 0.09, h.up + 0.1, d + 0.09, rail.map((c) => c * 0.75)), box(wood, 0, y - h.up / 2, z + s * d / 2, h.w * 2, h.up + 0.1, 0.09, rail.map((c) => c * 0.75));
    for (let i = 0; i < m; i++) box(wood, mix(-h.w, h.w, (i + 0.5) / m), y, z, h.w * 2 / m - 0.014, 0.045, d, deck.map((c) => c * (0.7 + r() * 0.24)));
  }
}

function cabinOf(k, f, wood, mats, roof) {
  const c = k.cabin;
  if (!c) return;
  const { rail, dark, red, gold } = k.wood, y0 = f.deck((c.z0 + c.z1) / 2), y1 = y0 + c.h, d = c.z1 - c.z0, z = (c.z0 + c.z1) / 2;
  const wall = (a, b, turn = false) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), uv = [[0, 0], [l / 1.5, 0], [l / 1.5, c.h / 1.5], [0, c.h / 1.5]], p = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
    face(mats, turn ? p.reverse() : p, turn ? uv.reverse() : uv, [0.92, 0.84, 0.72]);
  };
  for (const s of [-1, 1]) wall([s * c.w, s > 0 ? c.z1 : c.z0], [s * c.w, s > 0 ? c.z0 : c.z1]);
  wall([c.w, c.z0], [-c.w, c.z0]);
  wall([-c.w, c.z1], [-0.38, c.z1]);
  wall([0.38, c.z1], [c.w, c.z1]);
  box(wood, 0, y0 + c.h * 0.42, c.z1 - 0.05, 0.78, c.h * 0.84, 0.03, dark.map((v) => v * 0.28));
  box(wood, 0, y1 - c.h * 0.08, c.z1, 0.78, c.h * 0.16, 0.05, red);
  for (const x of [-c.w, -0.4, 0.4, c.w]) box(wood, x, (y0 + y1) / 2, c.z1 + 0.01, 0.09, c.h, 0.09, rail);
  for (const x of [-c.w, c.w]) for (let i = 0; i < 3; i++) box(wood, x, (y0 + y1) / 2, c.z0 + i * d / 3 + 0.02, 0.09, c.h, 0.09, rail);
  for (const s of [-1, 1]) box(wood, s * c.w, y1, z, 0.12, 0.12, d + 0.5, red);
  for (const e of [c.z0, c.z1]) box(wood, 0, y1, e, c.w * 2 + 0.2, 0.11, 0.1, red);
  const over = c.w + 0.34, top = 0.5 * c.w, arch = (a) => [over * sin(a), y1 - 0.16 + top * (cos(a) - cos(1.32)) / (1 - cos(1.32))], long = d + 0.76;
  for (let lay = 0; lay < 3; lay++) for (const s of [-1, 1]) {
    const a0 = s * mix(0, 1.32, lay / 3) - (lay ? 0 : s * 0.04), a1 = s * mix(0, 1.32, (lay + 1.12) / 3);
    sheet(roof, 7, 5, (u, v) => {
      const a = mix(a0, a1, s > 0 ? 1 - v : v), q = arch(a), e = 0.05 * (2 - lay) - 0.015 * abs(sin(u * 23 + v * 3 + lay));
      return [q[0] * (1 + e / over), q[1] + e, z + (0.5 - u) * long, (0.5 - u) * long / 1.7 + lay * 0.4, a * over / 1.7];
    }, [0.98, 0.84, 0.62].map((v) => v * (0.92 + lay * 0.06)));
  }
  sheet(roof, 7, 6, (u, v) => {
    const q = arch(mix(-1.4, 1.4, v));
    return [q[0] * 0.985, q[1] - 0.04, z + (u - 0.5) * long * 0.99, u * long / 1.7, v * 2];
  }, [0.3, 0.24, 0.18]);
  for (const e of [-1, 1]) pipe(wood, Array.from({ length: 11 }, (_, i) => {
    const q = arch(mix(-1.38, 1.38, i / 10));
    return [q[0] * 1.02, q[1] + 0.07, z + e * long / 2];
  }), 0.045, 5, gold.map((v) => v * 0.8));
  pipe(wood, [[0, y1 - 0.16 + top + 0.14, z - long / 2 - 0.1], [0, y1 - 0.16 + top + 0.14, z + long / 2 + 0.1]], 0.05, 5, rail);
}

function curl(k, f, s) {
  const size = k.curl * (s > 0 ? 1 : 1.25), N = 34, way = [];
  let px = s * f.H * 0.995, py = f.rail(s * f.H) - 0.05, a = s > 0 ? 0.95 : 1.12, turn = 0;
  for (let i = 0; i <= N; i++) {
    way.push([0, py, px]);
    const t = i / N, l = size * 0.15 * (1 - 0.72 * t);
    px += s * cos(a) * l;
    py += sin(a) * l;
    turn += 0.02 + 0.012 * t;
    a += t < 0.3 ? 0.035 : turn * (0.55 + 0.5 * t);
  }
  return { size, way };
}
export function lampsOf(k, f) {
  const all = (k.lamps ?? []).map(([x, y, z]) => [x, f.deck(z) + y, z]);
  if (k.name !== "lancaran") return all;
  const { way, size } = curl(k, f, -1), [x, y, z] = way.slice(12).reduce((a, b) => b[2] > a[2] ? b : a);
  return [...all, [x, y - 0.36 - size * 0.03, z]];
}
function endsOf(k, f, wood) {
  const { red, gold, rail } = k.wood;
  for (const s of [-1, 1]) {
    const z = s * f.H, y = f.rail(z), stem = Array.from({ length: 12 }, (_, i) => {
      const q = z * mix(0.55, 1, i / 11);
      return [0, f.keel(q), q * 0.875 - s * 0.03];
    });
    pipe(wood, [...stem, [0, f.deck(z) + 0.1, z * 0.985], [0, y, z]], (t) => 0.07 + 0.05 * t, 6, red.map((c) => c * 0.8), 0.7);
    if (!k.curl) {
      box(wood, 0, y + 0.1, z * 0.985, 0.34, 0.5, 0.3, rail);
      continue;
    }
    const { way, size } = curl(k, f, s);
    pipe(wood, way, (t) => size * (0.17 * (1 - t) + 0.035), 7, gold, 0.5);
    for (const e of [-1, 1]) pipe(wood, way.slice(0, 24).map(([, b, c], i) => [e * size * 0.07 * (1 - i / 30), b, c]), (t) => size * 0.028 * (1.2 - t), 4, red);
    for (let i = 5; i < 22; i += 4) {
      const [, b, c] = way[i], [, d, g] = way[i + 1], q = atan2(d - b, s * (g - c)) + PI / 2, l = size * 0.3 * (1 - i / 32);
      pipe(wood, [[0, b, c], [0, b + sin(q) * l * 0.75, c + s * cos(q) * l * 0.75], [0, b + sin(q + 0.75) * l * 1.25, c + s * cos(q + 0.75) * l * 1.25]], (t) => size * 0.06 * (1 - t) + 0.006, 5, gold, 0.5);
    }
  }
}

function mastOf(k, f, m, wood, lines) {
  const { spar, gold, dark } = k.wood, y = f.deck(m.z), t = y + m.h, thick = 0.07 + m.h * 0.0085;
  pipe(wood, [[0, y - 0.3, m.z], [0, y + m.h * 0.4, m.z], [0, t, m.z]], (u) => thick * (1.1 - 0.45 * u), 8, spar);
  for (let i = 1; i < 8; i++) pipe(wood, [[0, y + m.h * i / 8.6, m.z], [0, y + m.h * i / 8.6 + 0.1, m.z]], thick * 1.22, 8, dark);
  if (m.legs) for (const s of [-1, 1]) pipe(wood, [[s * (f.half(m.z) * 0.62), y - 0.1, m.z - 1.35], [s * 0.05, t - 0.5, m.z - 0.08]], (u) => thick * (0.8 - 0.25 * u), 7, spar);
  if (m.legs) for (let i = 1; i < 9; i++) {
    const u = i / 10, w = mix(f.half(m.z) * 0.62, 0.05, u);
    pipe(wood, [[-w - 0.1, mix(y - 0.1, t - 0.5, u), mix(m.z - 1.35, m.z - 0.08, u)], [w + 0.1, mix(y - 0.1, t - 0.5, u), mix(m.z - 1.35, m.z - 0.08, u)]], 0.026, 5, dark.map((c) => c * 1.5));
  }
  pipe(wood, [[0, t, m.z], [0, t + 0.16, m.z], [0, t + 0.3, m.z]], (u) => thick * (u < 0.6 ? 1.5 : 0.4), 8, gold);
  const side = (z) => f.half(z) - 0.02;
  for (const s of [-1, 1]) for (const d of m.legs ? [1.5, 2.3] : [-1.1, -1.9]) cord(lines, [s * 0.05, t - 0.35, m.z], [s * side(m.z + d), f.rail(m.z + d) - 0.05, m.z + d], 0.017, 0.05);
  return { y, t };
}

const BLADE = [[-0.02, 0], [0.16, 0.02], [0.34, 0.26], [0.36, 0.72], [0.3, 1.2], [0.1, 1.34], [-0.12, 1.3], [-0.2, 0.9], [-0.17, 0.4], [-0.09, 0.1]];
export function rudder(k, f) {
  const wood = new GB(), { rail, dark, red } = k.wood, big = k.L / 19, z = -f.H * 0.755, top = f.rail(z) + 0.62 * big, low = -(k.draft + 0.5 * big), long = top - low;
  pipe(wood, [[0, top, 0], [0, low + 0.4 * big, 0]], (u) => (0.06 + 0.02 * u) * big, 7, rail);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(BLADE.map(([a, b]) => new THREE.Vector2(a * 1.5 * big, b * 1.18 * big))), { depth: 0.07 * big, bevelEnabled: false });
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  wood.add(g, mat4([0.035 * big, low - 0.05, 0], PI / 2), { tint: dark.map((c) => c * 1.25) });
  for (const h of [0.35, 0.72]) box(wood, 0, low + h * 1.5 * big, 0, 0.13 * big, 0.07, 0.4 * big, red);
  pipe(wood, [[0, top - 0.07, 0], [0.5 * big, top + 0.02, 0.12], [1.05 * big, top + 0.02, 0.2]], (u) => 0.036 * big * (1.1 - 0.3 * u), 6, rail);
  return { geo: wood.build(), z, x: f.half(z) + 0.2 * big, y: 0, rake: 0.13, long };
}

export const SEAT = 0.42, INBOARD = 0.72;
export const OAR = { long: 4.7, inside: 0.98, handle: 0.62 };
export function oar(k) {
  const wood = new GB(), l = k.oarLong ?? OAR.long, i = OAR.inside;
  pipe(wood, [[0, 0, -i], [0, 0, 0], [0, 0, l - i - 0.7]], (u) => 0.026 + 0.012 * sin(u * PI), 6, k.wood.spar);
  pipe(wood, [[0, 0, -i - 0.02], [0, 0, -i + 0.3]], 0.02, 6, k.wood.dark);
  const g = new THREE.SphereGeometry(1, 10, 8);
  wood.add(g, mat4([0, 0, l - i - 0.42], 0, [0.115, 0.02, 0.46]), { tint: k.wood.red.map((c) => c * 1.2) });
  return wood.build();
}

export function lela() {
  const gb = new GB(), brass = [0.34, 0.225, 0.095], old = [0.22, 0.15, 0.07], prof = [[0, -0.62], [0.045, -0.62], [0.05, -0.56], [0.03, -0.52], [0.062, -0.47], [0.088, -0.42], [0.088, -0.3], [0.076, -0.27], [0.078, -0.02], [0.092, 0], [0.074, 0.03], [0.062, 0.42], [0.074, 0.44], [0.06, 0.47], [0.052, 0.8], [0.062, 0.86], [0.08, 0.91], [0.07, 0.94], [0.036, 0.94], [0.032, 0.7], [0, 0.7]];
  const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 12);
  gb.add(g, mat4([0, 0, 0], 0, 1, PI / 2), { tint: brass });
  for (const s of [-1, 1]) pipe(gb, [[s * 0.03, 0.075, 0.1], [s * 0.03, 0.17, 0.17], [s * 0.03, 0.16, 0.28], [s * 0.03, 0.07, 0.33]], 0.014, 5, old);
  pipe(gb, [[0, 0, -0.6], [0, 0.02, -0.82], [0, 0.05, -1.05]], (u) => 0.022 + 0.01 * u, 6, [0.32, 0.2, 0.12]);
  return gb.build();
}
export function yoke() {
  const gb = new GB(), iron = [0.2, 0.19, 0.18];
  pipe(gb, [[0, -0.42, 0], [0, -0.13, 0]], 0.028, 6, iron);
  for (const s of [-1, 1]) pipe(gb, [[0, -0.14, 0], [s * 0.1, -0.09, 0], [s * 0.115, 0.03, 0]], 0.02, 5, iron);
  pipe(gb, [[-0.13, 0, 0], [0.13, 0, 0]], 0.02, 5, iron);
  return gb.build();
}

export function lantern() {
  const wood = new GB(), glass = new GB(), dark = [0.3, 0.2, 0.13];
  for (const y of [-0.15, 0.13]) box(wood, 0, y, 0, 0.23, 0.035, 0.23, dark);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(wood, x * 0.095, -0.01, z * 0.095, 0.024, 0.28, 0.024, dark);
  wood.add(new THREE.ConeGeometry(0.18, 0.1, 4, 1), mat4([0, 0.19, 0], PI / 4), { tint: dark });
  pipe(wood, [[0, 0.22, 0], [0, 0.36, 0]], 0.012, 5, dark);
  box(glass, 0, -0.01, 0, 0.165, 0.25, 0.165, [0.9, 0.72, 0.44]);
  return [wood.build(), glass.build()];
}

export function packs() {
  const [sack, basket, bale, crate, bar] = Array.from({ length: 5 }, () => new GB()), cream = [1, 1, 1], tie = [0.55, 0.44, 0.3];
  const bag = new THREE.SphereGeometry(1, 10, 7), P = bag.attributes.position;
  for (let i = 0; i < P.count; i++) P.setXYZ(i, Math.sign(P.getX(i)) * abs(P.getX(i)) ** 0.7 * 0.25, 0.15 + Math.sign(P.getY(i)) * abs(P.getY(i)) ** 0.8 * 0.16, Math.sign(P.getZ(i)) * abs(P.getZ(i)) ** 0.7 * 0.27);
  bag.computeVertexNormals();
  sack.add(bag, new THREE.Matrix4(), { tint: cream });
  basket.add(new THREE.CylinderGeometry(0.24, 0.17, 0.32, 10, 1), mat4([0, 0.16, 0]), { tint: cream });
  pipe(basket, Array.from({ length: 13 }, (_, i) => [0.24 * cos(i * PI / 6), 0.31, 0.24 * sin(i * PI / 6)]), 0.022, 5, tie);
  box(bale, 0, 0.16, 0, 0.46, 0.3, 0.5, cream);
  for (const z of [-0.13, 0.13]) box(bale, 0, 0.16, z, 0.475, 0.315, 0.028, tie);
  box(crate, 0, 0.16, 0, 0.44, 0.3, 0.48, cream);
  for (const y of [0.03, 0.29]) for (const x of [-1, 1]) box(crate, x * 0.21, y, 0, 0.05, 0.05, 0.51, tie);
  for (let i = 0; i < 6; i++) bar.add(new THREE.CylinderGeometry(0.045, 0.085, 0.1, 4, 1), mat4([(i % 3 - 1) * 0.15, 0.05, i < 3 ? -0.11 : 0.11], PI / 4, [1, 1, 1.4]), { tint: cream });
  return { sack, basket, bale, crate, bar };
}

export function banner(n = 14) {
  const g = new THREE.PlaneGeometry(1, 1, n, 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.5, v = P.getY(i);
    P.setXYZ(i, 0, v * 0.42 * (1 - 0.86 * u), -u * 2.6);
  }
  g.computeVertexNormals();
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
  return g;
}

const BANDS = 9;
export class Sail {
  constructor(m, material, spars, paint = {}) {
    Object.assign(this, { m, amount: 0, trim: 0, cant: 0, flap: 0, tatter: 0 });
    const NX = this.nx = 18, NY = this.ny = 12, g = this.geo = new THREE.PlaneGeometry(1, 1, NX, NY), U = g.attributes.uv;
    this.at = Array.from({ length: U.count }, (_, i) => [U.getX(i), U.getY(i)]);
    this.at.forEach(([u, v], i) => U.setXY(i, u * m.w / 2.4, v * m.s / 2.4));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(U.count * 3), 3));
    g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    this.cloth = new THREE.Mesh(g, material);
    this.cloth.receiveShadow = this.cloth.castShadow = true;
    this.cloth.frustumCulled = false;
    const gb = new GB(), top = new GB(), half = m.w / 2, r = 0.045 + m.w * 0.004, tint = [1.05, 0.8, 0.54];
    pipe(gb, [[-half - 0.35, 0, 0], [0, 0, 0], [half + 0.35, 0, 0]], (u) => r * (0.7 + 0.5 * sin(u * PI)), 7, tint);
    pipe(top, [[-half - 0.3, 0, 0], [0, 0, 0], [half + 0.3, 0, 0]], (u) => r * (0.6 + 0.5 * sin(u * PI)), 7, tint);
    for (let i = 0; i <= BANDS; i++) for (const q of [gb, top]) pipe(q, [[(i / BANDS - 0.5) * m.w - 0.03, 0, 0], [(i / BANDS - 0.5) * m.w + 0.03, 0, 0]], r * 1.32, 6, [0.5, 0.4, 0.28]);
    this.boom = new THREE.Mesh(gb.build(), spars);
    this.yard = new THREE.Mesh(top.build(), spars);
    const roll = new THREE.CylinderGeometry(1, 1, m.w, 10, 1).rotateZ(PI / 2);
    roll.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(roll.attributes.position.count * 3), 3));
    for (let i = 0, u = roll.attributes.uv; i < u.count; i++) u.setXY(i, u.getY(i) * m.w / 2.4, u.getX(i));
    this.roll = new THREE.Mesh(roll, material);
    this.tilt = new THREE.Group();
    this.turn = new THREE.Group();
    this.tilt.add(this.cloth, this.boom, this.yard, this.roll);
    this.turn.add(this.tilt);
    for (const o of [this.boom, this.yard, this.roll]) o.castShadow = o.receiveShadow = true, o.frustumCulled = false;
    this.dye(paint);
  }
  dye({ sail: main = [1.12, 0.92, 0.64], mark = null } = {}) {
    const C = this.geo.attributes.color, R = this.roll.geometry.attributes.color;
    this.at.forEach(([u, v], i) => {
      const b = min(BANDS - 1, floor(u * BANDS)), tone = 0.88 + 0.2 * ((b * 7) % 5) / 5 - 0.08 * (1 - v), c = mark?.at.includes(b) ? mark.color : main;
      C.setXYZ(i, c[0] * tone, c[1] * tone, c[2] * tone);
    });
    for (let i = 0; i < R.count; i++) R.setXYZ(i, ...main.map((c) => c * 0.82));
    C.needsUpdate = R.needsUpdate = true;
  }
  set(amount, belly, luff, clock) {
    const { m, geo, nx, ny } = this, P = geo.attributes.position, N = geo.attributes.normal, tall = m.s * amount, deep = belly * 0.17 * m.w * (0.35 + 0.65 * amount), hang = 0.07 * m.s * (1 - amount), torn = this.tatter;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, u = i / nx, v = 1 - j / ny, a = sin(u * PI), b = sin(PI * v ** 0.8), wave = luff * 0.11 * sin(u * 9 - clock * 13 + v * 4) * a;
      const rag = torn * max(0, sin(u * 31) * sin(u * 13 + 2)) * (1 - v) * m.s * 0.34;
      P.setXYZ(k, (u - 0.5) * m.w, v * tall + rag * amount - hang * a * (1 - v) * v * 4, (deep * a ** 0.8 * b + wave * m.w * 0.6) + 0.06);
    }
    const w = nx + 1, p = P.array, n = N.array;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = (j * w + i) * 3, l = (j * w + max(0, i - 1)) * 3, r = (j * w + min(nx, i + 1)) * 3, d = (min(ny, j + 1) * w + i) * 3, t = (max(0, j - 1) * w + i) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[t] - p[d], by = p[t + 1] - p[d + 1] + 1e-5, bz = p[t + 2] - p[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, q = hypot(x, y, z) || 1;
      n[k] = x / q;
      n[k + 1] = y / q;
      n[k + 2] = z / q;
    }
    P.needsUpdate = N.needsUpdate = true;
    this.cloth.visible = amount > 0.03;
    this.yard.position.y = tall + 0.05;
    const r = 0.05 + 0.028 * m.s * Math.sqrt(max(0, 1 - amount));
    this.roll.visible = amount < 0.985;
    this.roll.scale.set(0.985, r, r);
    this.roll.position.set(0, r * 0.7, 0.02);
    this.turn.rotation.y = this.trim;
    this.tilt.rotation.z = this.cant;
  }
}

export function build(k) {
  const f = shape(k), wood = new GB(), mats = new GB(), band = new GB(), roof = new GB(), lines = new GB();
  hullOf(k, f, wood, k.name === "jong" ? null : band);
  deckOf(k, f, wood);
  cabinOf(k, f, wood, mats, roof);
  endsOf(k, f, wood);
  const masts = k.masts.map((m) => mastOf(k, f, m, wood, lines)), { rail, dark, red } = k.wood;
  const z = -f.H * 0.755, y = f.rail(z) + 0.1, w = f.half(z);
  box(wood, 0, y, z, 2 * w + 0.9 * k.L / 19, 0.14, 0.16, red);
  for (const s of [-1, 1]) for (const u of k.oars) {
    const q = f.half(u) - 0.05;
    for (const e of [-0.09, 0.09]) pipe(wood, [[s * q, f.rail(u), u + e], [s * q, f.rail(u) + 0.17, u + e]], 0.022, 5, dark);
  }
  if (k.title) for (const s of [-1, 1]) for (const u of k.oars) box(wood, s * (f.half(u + SEAT) - INBOARD), f.deck(u + SEAT) + 0.13, u + SEAT, 0.52, 0.26, 0.26, rail.map((c) => c * 0.8));
  const fore = masts.at(k.masts.length > 1 ? 1 : 0), m = k.masts[k.masts.length > 1 ? 1 : 0], bow = f.H * 0.94;
  cord(lines, [0, fore.t - 0.3, m.z], [0, f.rail(bow) + 0.05, bow], 0.019, 0.04);
  cord(lines, [0, masts[0].t - 0.3, k.masts[0].z], [0, f.rail(-bow) + 0.05, -bow], 0.019, 0.12);
  return { f, wood, mats, band, roof, lines, masts };
}

export function pattern(red = [118, 20, 14], w = 256, h = 64) {
  const d = new Uint8Array(w * h * 4), gold = [206, 158, 62], black = [26, 18, 15], put = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = (y + 0.5) / h, u = (x + 0.5) / w * 4 % 1, edge = min(v, 1 - v), s = u - 0.5;
    let c = red;
    const px = 1.6 / h, on = (q) => ss(px, -px, q);
    const saw = abs(s) * 1.15 - (0.44 - (v - 0.1) * 1.25), shoot = v > 0.1 && v < 0.5 ? max(saw, 0.1 - v) : 1;
    c = put(c, gold, on(shoot * 0.42));
    c = put(c, black, on(max(saw + 0.16, 0.13 - v) * 0.42));
    c = put(c, gold, on(max(saw + 0.3, 0.13 - v) * 0.42));
    const a = s * 2, q = v - 0.7, r = hypot(a * 0.55, q), t = atan2(q, a * 0.55), coil = abs(r - 0.045 - 0.021 * ((t + (a > 0 ? 0 : PI)) / PI + 1)) - 0.013;
    c = put(c, gold, on(min(coil, abs(q + 0.1 * sin(u * 2 * PI)) - 0.012, hypot(abs(a) * 0.55 - 0.27, q) - 0.035)) * (v > 0.52 && v < 0.88 ? 1 : 0));
    if (edge < 0.055) c = black;
    else if (edge < 0.09) c = gold;
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
  const t = new THREE.DataTexture(d, w, h);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: THREE.SRGBColorSpace, needsUpdate: true });
  return t;
}
