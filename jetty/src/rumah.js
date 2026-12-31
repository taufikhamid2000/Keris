import * as THREE from "three";
import { box, face, strip } from "./istana.js";
import { blade, GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { wedge } from "./shapes.js";
import { mix } from "./sums.js";
const V3 = THREE.Vector3, { abs, atan2, cos, hypot, max, min, PI, round, sin } = Math;

const POST = [0.62, 0.48, 0.38], DARK = [0.5, 0.4, 0.32], PLANK = [0.92, 0.78, 0.64], MAT = [0.62, 0.5, 0.27], BAMBOO = [0.95, 0.88, 0.78], STONE = [0.62, 0.36, 0.25];
export const STUFF = ["roof", "wood", "wall", "stone", "cloth"];

export class Frame {
  constructor(seed, low = false) {
    Object.assign(this, Object.fromEntries(STUFF.map((k) => [k, new GB()])), { r: rng(seed), low, boxes: [], circles: [], floors: [], roofs: [], props: [], lamps: [], spots: [] });
  }
  tone(c, a = 0.75, b = 1.1) {
    const k = a + this.r() * (b - a);
    return c.map((v) => v * k);
  }
  bar(gb, a, b, w, tint) {
    const p = new V3(...a), d = new V3(...b).sub(p), l = d.length();
    gb.add(new THREE.CylinderGeometry(w * 0.9, w, l, this.low ? 4 : 7, 1, true), new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), { tint });
  }
  block(x0, x1, z0, z1, y0, y1) {
    this.boxes.push({ x0, x1, z0, z1, y0, y1 });
  }
  pad(x0, x1, z0, z1, y, at) {
    this.floors.push({ x0, x1, z0, z1, y, at });
  }
  post(x, z, y0, y1, w = 0.16) {
    box(this.wood, x, (y0 + y1) / 2, z, w, y1 - y0, w, this.tone(POST, 0.8));
    this.circles.push({ x, z, r: w * 0.62, y0, y1 });
  }
  slope(P, n, nu, flip) {
    const gb = this.roof, { r } = this;
    for (let c = 0; c < n; c++) {
      const t0 = max(0, c / n - 0.02), t1 = (c + 1) / n, at = gb.p.length / 3, g = 0.62 + 0.38 * r();
      for (let k = 0; k <= nu; k++) {
        const u = k / nu * 2 - 1, p = P(u, t0), q = P(u, t1), N = new V3(0, abs(q[2] - p[2]), (p[2] - q[2] > 0 ? 1 : -1) * (q[1] - p[1])).normalize().multiplyScalar(flip), f = g * (0.85 + 0.3 * r()) * (flip > 0 ? 1 : 0.6);
        for (const [v, y] of [[p, -0.05], [p, 0.09], [q, 0]]) {
          gb.p.push(v[0], v[1] + (flip > 0 ? y : -0.06), v[2]);
          gb.n.push(N.x, N.y, N.z);
          gb.u.push(v[0] * 0.36, (v === q ? t1 : t0) * n * 0.2);
          gb.c.push(f, f * 0.93, f * 0.86);
        }
        const side = (p[2] - q[2] > 0 ? 1 : -1) * flip;
        if (k) for (const e of [at + k * 3, at + k * 3 + 1]) side > 0 ? gb.i.push(e - 3, e, e + 1, e - 3, e + 1, e - 2) : gb.i.push(e - 3, e + 1, e, e - 3, e - 2, e + 1);
      }
    }
  }
  top({ x0, x1, z0, z1, y, rise, over = 0.85, side = 0.6, sway = 0.3, part = 1, gable = "wall" }) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = (x1 - x0) / 2 + side, b = (z1 - z0) / 2, high = y + rise, lowest = y - over * rise / b * 0.62, { r, low } = this;
    const at = (x, z) => {
      const u = min(1, abs(x - cx) / a), t = max(0, 1 - abs(z - cz) / (b + over));
      return mix(lowest, high, min(part, t) ** 1.12) + sway * u ** 2.4 * (0.3 + 0.7 * t);
    };
    this.roofs.push({ x0: cx - a, x1: cx + a, z0: cz - b - over, z1: cz + b + over, h: (x, z) => at(x, z) + 0.08 });
    const P = (s) => (u, t) => [cx + u * a, mix(lowest, high, (t * part) ** 1.12) + sway * abs(u) ** 2.4 * (0.3 + 0.7 * t * part), cz + s * (b + over) * (1 - t * part)];
    for (const s of [-1, 1]) {
      const p = P(s);
      this.slope(p, low ? 2 : max(3, round((b + over) * part * 1.9)), low ? 3 : 10, 1);
      this.slope(p, 1, low ? 1 : 6, -1);
      if (low) continue;
      for (let i = 0; i < a * 2 * 20; i++) {
        const u = r() * 2 - 1, v = p(u, 0), d = new V3((r() - 0.5) * 0.5, -0.6 - r() * 0.3, s * 0.8).normalize(), g = 0.45 + r() * 0.8;
        blade(this.roof, new V3(v[0], v[1] + 0.06, v[2] - s * 0.12), d, new V3(1, 0, (r() - 0.5) * 0.6).normalize(), new V3(0, 0.6, s * 0.8), 0.13 + r() * 0.17, 0.018 + r() * 0.026, 0.4 + r(), [g * 1.05, g, g * 0.8], r(), r(), 2, (r() - 0.5) * 1.5);
      }
      for (let i = 0; i <= 6; i++) {
        const e = p(i / 3 - 1, 0.02), k = p(i / 3 - 1, 0.98);
        box(this.wood, e[0], (e[1] + k[1]) / 2 - 0.13, (e[2] + k[2]) / 2, 0.07, 0.07, hypot(k[1] - e[1], k[2] - e[2]), this.tone(DARK), 0, s * atan2(k[1] - e[1], abs(k[2] - e[2])));
      }
      if (part === 1) for (const e of [-1, 1]) {
        const m = p(e, 0), n = p(e, 1), l = hypot(n[1] - m[1], n[2] - m[2]);
        box(this.wood, m[0] + e * 0.05, (m[1] + n[1]) / 2 + 0.05, (m[2] + n[2]) / 2 - s * 0.14, 0.06, 0.2, l + 0.6, DARK, 0, s * atan2(n[1] - m[1], abs(n[2] - m[2])));
      }
    }
    if (part < 1) return at;
    const n = low ? 1 : 6;
    for (let i = 0; i < n; i++) {
      const p = P(1)(i / n * 2 - 1, 1), q = P(1)((i + 1) / n * 2 - 1, 1);
      this.bar(this.wood, [p[0], p[1] + 0.04, cz], [q[0], q[1] + 0.04, cz], 0.12, [0.42, 0.34, 0.29]);
    }
    for (const [e, x] of [[-1, x0], [1, x1]]) {
      const lift = P(1)(e * 0.86, 1)[1] - 0.12;
      if (gable) face(this[gable], [[x, y, z0], [x, y, z1], [x, lift, cz]], [[0, 0], [(z1 - z0) / 1.75, 0], [(z1 - z0) / 3.5, (lift - y) / 1.75]], [0.8, 0.74, 0.66]);
      if (gable && !low) box(this.wood, x, y, cz, 0.15, 0.15, z1 - z0 + 0.3, POST), this.bar(this.wood, [x, y, cz], [x, lift, cz], 0.06, POST);
      if (gable) wedge((p, q, lo, hi) => this.block(x - 0.06, x + 0.06, p, q, lo, hi), z0, z1, y, (z) => at(x, z) - 0.08, 3);
    }
    if (!low) for (const z of [z0, z1]) box(this.wood, cx, y, z, x1 - x0 + 0.9, 0.16, 0.14, POST);
    return at;
  }
  panel(kind, x0, z0, x1, z1, y0, y1) {
    const l = hypot(x1 - x0, z1 - z0);
    strip(this[kind], this.low ? 1 : max(1, round(l / 1.3)), (t) => [mix(x0, x1, t), mix(z0, z1, t)], () => y0, () => y1, this.tone(kind === "stone" ? STONE : kind === "wood" ? PLANK : BAMBOO, 0.88, 1.06), kind === "stone" ? 1.2 : 1.75);
  }
  screen(kind, x0, z0, x1, z1, f, h, holes = []) {
    const l = hypot(x1 - x0, z1 - z0), at = (d) => [mix(x0, x1, d / l), mix(z0, z1, d / l)], thick = kind === "stone" ? 0.16 : 0.06, along = z0 === z1;
    const hit = (a, b, y0, y1) => {
      const [p, q] = [at(a), at(b)];
      this.block(min(p[0], q[0]) - (along ? 0 : thick), max(p[0], q[0]) + (along ? 0 : thick), min(p[1], q[1]) - (along ? thick : 0), max(p[1], q[1]) + (along ? thick : 0), y0, y1);
    };
    let from = 0;
    for (const [a, b, lo, hi, shut] of [...holes, [l, l, 0, h]]) {
      if (a > from) this.panel(kind, ...at(from), ...at(a), f, f + h), hit(from, a, f - 0.3, f + h);
      from = b;
      if (a === b) continue;
      if (lo) this.panel(kind, ...at(a), ...at(b), f, f + lo);
      hit(a, b, lo || shut ? f - 0.3 : f + hi, f + h);
      if (hi < h) this.panel(kind, ...at(a), ...at(b), f + hi, f + h);
      if (shut) {
        const [x, z] = at((a + b) / 2), n = this.low ? 1 : 4;
        for (let i = 0; i < n; i++) {
          const [px, pz] = at(mix(a, b, (i + 0.5) / n));
          box(this.wood, px, f + (lo + hi) / 2, pz, along ? (b - a) / n - 0.015 : 0.05, hi - lo, along ? 0.05 : (b - a) / n - 0.015, this.tone([0.6, 0.42, 0.3]));
        }
        if (!this.low) for (const y of [0.25, 0.75]) box(this.wood, x, f + mix(lo, hi, y), z, along ? b - a : 0.09, 0.09, along ? 0.09 : b - a, DARK);
      }
      if (this.low) continue;
      for (const d of [a, b]) {
        const [x, z] = at(d);
        box(this.wood, x, f + (lo + hi) / 2, z, 0.12, hi - lo + 0.1, 0.12, POST);
      }
      for (const y of lo ? [lo, hi] : [hi]) {
        const [x, z] = at((a + b) / 2);
        box(this.wood, x, f + y, z, along ? b - a + 0.2 : 0.14, 0.1, along ? 0.14 : b - a + 0.2, POST);
      }
      if (lo && !shut) for (let i = 1; i < 5; i++) {
        const [x, z] = at(mix(a, b, i / 5));
        box(this.wood, x, f + (lo + hi) / 2, z, 0.045, hi - lo, 0.045, POST);
      }
    }
  }
  deck(x0, x1, z0, z1, f, under = true) {
    const n = this.low ? 1 : round((x1 - x0) / 0.36), w = (x1 - x0) / n, { r } = this;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w + 0.008, b = a + w - 0.016, k = r(), v = r(), u = this.low ? (x1 - x0) / 1.6 : 0.22;
      face(this.wood, [[a, f, z1], [b, f, z1], [b, f, z0], [a, f, z0]], [[k, v], [k + u, v], [k + u, v + (z1 - z0) / 1.6], [k, v + (z1 - z0) / 1.6]], this.tone(PLANK));
    }
    for (const z of [z0, z1]) box(this.wood, (x0 + x1) / 2, f - 0.1, z, x1 - x0 + 0.24, 0.2, 0.14, DARK);
    for (const x of [x0, x1]) box(this.wood, x, f - 0.1, (z0 + z1) / 2, 0.14, 0.2, z1 - z0, DARK);
    this.pad(x0 - 0.05, x1 + 0.05, z0 - 0.05, z1 + 0.05, f);
    if (f > 0.2 && under) this.block(x0, x1, z0, z1, -0.6, f - 0.02);
  }
  steps(x, z, f, w) {
    const run = f * 1.45 + 0.25, n = max(2, round(f / 0.17)), ramp = (q) => f * min(1, max(0, 1 - (q - z - 0.25) / (run - 0.25)));
    this.pad(x - w / 2, x + w / 2, z - 0.06, z + run, f, (_, q) => ramp(q));
    for (let i = 0; i < n; i++) {
      const q = z + run * (i + 0.5) / n, y = ramp(q), top = ramp(q + run / n / 2 + 0.24) - 0.03;
      if (!this.low || i % 2) box(this.wood, x, y, q, w, 0.07, run / n + 0.05, this.tone(PLANK));
      if (top > 0.12 && i % 2) this.block(x - w / 2, x + w / 2, q - run / n * 1.5, q + run / n / 2, -0.6, top);
    }
    if (!this.low) for (const s of [-1, 1]) this.bar(this.wood, [x + s * w / 2, f - 0.06, z], [x + s * w / 2, -0.08, z + run], 0.07, DARK);
  }
  mat(x, y, z, w, d, tint = MAT, ry = 0) {
    box(this.cloth, x, y + 0.012, z, w, 0.016, d, tint, ry);
    if (!this.low) box(this.cloth, x, y + 0.018, z, w * 0.86, 0.016, d * 0.88, tint.map((c, i) => c * [1.25, 1.2, 1.1][i]), ry);
  }
  rail(x0, z0, x1, z1, f) {
    const l = hypot(x1 - x0, z1 - z0), n = round(l / 0.34), along = z0 === z1;
    box(this.wood, (x0 + x1) / 2, f + 0.62, (z0 + z1) / 2, along ? l : 0.1, 0.07, along ? 0.1 : l, POST);
    if (this.low) box(this.wood, (x0 + x1) / 2, f + 0.3, (z0 + z1) / 2, along ? l : 0.04, 0.05, along ? 0.04 : l, DARK);
    else for (let i = 0; i <= n; i++) box(this.wood, mix(x0, x1, i / n), f + 0.32, mix(z0, z1, i / n), 0.04, 0.6, 0.04, DARK);
    this.block(min(x0, x1) - 0.07, max(x0, x1) + 0.07, min(z0, z1) - 0.07, max(z0, z1) + 0.07, f, f + 0.66);
  }
  grid(xs, zs, y0, y1, w) {
    for (const x of xs) for (const z of zs) this.post(x, z, y0, y1, w);
  }
  goods(k, x, y, z, s = 1, ry = this.r() * 6, c) {
    this.props.push({ k, x, y, z, s, ry, c });
  }
}

const KINDS = {
  kedai(k) {
    const X = 2.8, Z = 3.2, f = 0.42, h = 2.45, m = 0.1;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 1.95, over: 1.05 });
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, X], [-Z, m, Z], -0.7, f + h);
    k.post(0, Z, -0.7, f + h, 0.14);
    k.screen("wall", -X, -Z, X, -Z, f, h, [[2.2, 3.4, 0.9, 1.8]]);
    for (const s of [-1, 1]) k.screen("wall", s * X, -Z, s * X, Z - 0.9, f, h);
    k.screen("wood", -X, m, X, m, f, h, [[3.6, 4.7, 0, 1.95]]);
    k.pad(-X, X, Z, Z + 0.8, f, (_, z) => f * max(0, 1 - (z - Z) / 0.8));
    box(k.wood, 0, f * 0.5, Z + 0.35, X * 1.5, 0.08, 0.5, PLANK);
    for (const [x, w, y] of [[-1.55, 2.1, 0.62], [1.95, 1.3, 0.44]]) {
      box(k.wood, x, f + y, 2.35, w, 0.07, 1.2, k.tone(PLANK, 0.9));
      if (!k.low) for (const a of [-1, 1]) for (const b of [-1, 1]) box(k.wood, x + a * (w / 2 - 0.08), f + y / 2, 2.35 + b * 0.5, 0.08, y, 0.08, DARK);
      k.block(x - w / 2, x + w / 2, 1.75, 2.95, f, f + y + 0.03);
    }
    box(k.wood, -1.4, f + h - 0.35, Z + 0.62, 2.5, 0.05, 1.2, k.tone([0.8, 0.62, 0.46]), 0, 0.32);
    box(k.wood, 1.4, f + h - 0.35, Z + 0.62, 2.5, 0.05, 1.2, k.tone([0.8, 0.62, 0.46]), 0, 0.32);
    if (!k.low) for (const x of [-2.5, -0.3, 0.3, 2.5]) k.bar(k.wood, [x, f + h - 0.95, Z], [x, f + h - 0.52, Z + 1.05], 0.025, POST);
    if (!k.low) for (const y of [0.9, 1.45]) box(k.wood, -1.2, f + y, m + 0.2, 2.6, 0.05, 0.34, k.tone(PLANK));
    const t = f + 0.66, any = ["jar", "pot", "basket", "vase", "jar", "basket"];
    for (let i = 0; i < 6; i++) k.goods(any[i], -2.35 + i * 0.34, t, 2.1 + (i % 2) * 0.45, 1 + k.r() * 0.6);
    for (let i = 0; i < 5; i++) k.goods(["vase", "jar", "pot", "vase", "jar"][i], -2.2 + i * 0.5, f + 0.925 + (i % 2) * 0.55, m + 0.2, 0.9);
    k.goods("sack0", 1.7, f + 0.48, 2.3, 1, 0.2);
    k.goods("sack1", 2.15, f + 0.48, 2.45, 1, 1.4);
    k.goods("barrel01", 2.35, f, 0.65);
    k.goods("crate", -2.3, f, 0.75, 1.1, 0.1);
    k.lamps.push([0.1, f + 1.95, 2.5]);
    k.spots.push([-0.35, f, 1.2, 0]);
  },
  rumah(k) {
    const X = 3.7, Z = 3, f = 1.3, h = 2.3, m = 1.1;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 2.45, over: 0.95, side: 0.75, sway: 0.42 });
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, 0, X], [-Z], -0.8, f + h);
    k.grid([-X, -0.78, 0.78, X], [m], -0.8, f + h);
    k.grid([-X, -1.25, 1.25, X], [Z], -0.8, f + h, 0.14);
    k.screen("wall", -X, m, X, m, f, h, [[0.9, 2.1, 0.75, 1.7], [3.1, 4.3, 0, 1.95], [5.3, 6.5, 0.75, 1.7]]);
    k.screen("wall", -X, -Z, X, -Z, f, h, [[1.4, 2.5, 0.8, 1.7], [4.9, 6, 0.8, 1.7]]);
    for (const s of [-1, 1]) k.screen("wood", s * X, -Z, s * X, m, f, h, [[1.5, 2.6, 0.8, 1.7]]), k.rail(s * X, m, s * X, Z, f);
    k.rail(-X, Z, -0.8, Z, f);
    k.rail(0.8, Z, X, Z, f);
    k.steps(0, Z + 0.05, f, 1.35);
    k.mat(-1.8, f, -1.1, 2.2, 1.6);
    k.mat(2.2, f, 2.1, 1.3, 1.1, [0.5, 0.42, 0.24]);
    box(k.wood, 2.5, f + 0.2, -2.3, 1.3, 0.4, 0.6, [0.55, 0.32, 0.2]);
    k.block(1.85, 3.15, -2.6, -2, f, f + 0.4);
    for (const [g, x, z, s] of [["jar", -3.2, 2.6, 2], ["basket", 3.2, 1.5, 1.6], ["pot", -2.9, -2.5, 1.2], ["jar", -2.4, -2.6, 1.4]]) k.goods(g, x, f, z, s);
    k.goods("jar", 1.2, 0, Z + 1.3, 2.3);
    k.lamps.push([1.25, f + 1.85, Z - 0.35]);
    k.spots.push([-1.9, f, 2, 0.3], [1.9, 0, Z + 2.6, 0]);
  },
  kecil(k) {
    const X = 2.7, Z = 2.4, f = 0.9, h = 2.1;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 1.95, over: 0.8 });
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, 0, X], [-Z, Z], -0.8, f + h);
    k.screen("wall", -X, Z, X, Z, f, h, [[0.7, 1.8, 0.75, 1.6], [2.9, 4, 0, 1.9]]);
    k.screen("wall", -X, -Z, X, -Z, f, h, [[2, 3.2, 0.8, 1.6]]);
    for (const s of [-1, 1]) k.screen("wall", s * X, -Z, s * X, Z, f, h, s > 0 ? [[1.8, 2.9, 0.8, 1.6]] : []);
    k.steps(0.75, Z + 0.05, f, 1.2);
    k.mat(-1.2, f, -0.6, 1.9, 1.5);
    for (const [g, x, y, z, s] of [["jar", 2.2, f, -1.9, 1.7], ["pot", 1.7, f, -2, 1.1], ["basket", -2.2, f, 1.8, 1.5], ["jar", -0.7, 0, Z + 0.7, 2.2], ["bucket", -1.4, 0, Z + 0.8, 1]]) k.goods(g, x, y, z, s);
    k.lamps.push([-0.1, f + 1.75, Z + 0.35]);
    k.spots.push([-1.5, 0, Z + 1.5, 0]);
  },
  pondok(k) {
    const X = 1.8, Z = 1.7, f = 0.75, h = 1.85;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 1.25, over: 0.7, side: 0.45, sway: 0.16 });
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, X], [-Z, 0.1, Z], -0.8, f + h, 0.13);
    k.screen("wall", -X, -Z, X, -Z, f, h);
    k.screen("wall", X, -Z, X, 0.1, f, h);
    k.screen("wall", -X, -Z, -X, 0.1, f, h, [[0.5, 1.3, 0.8, 1.45]]);
    k.rail(X, 0.1, X, Z, f);
    k.steps(-0.5, Z + 0.05, f, 1.05);
    k.mat(0.2, f, -0.6, 1.9, 1.3);
    k.goods("jar", 1.4, f, -1.3, 1.6);
    k.goods("basket", -1.4, f, -1.3, 1.5);
    k.goods("bucket", 1.2, 0, Z + 0.6, 1);
    k.lamps.push([1.1, f + 1.55, Z - 0.1]);
    k.spots.push([0.8, f, 0.9, 0]);
  },
  gudang(k) {
    const X = 4.7, Z = 3.5, h = 2.9;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: h, rise: 2.35, over: 0.8, side: 0.7, gable: "wood" });
    for (const z of [-Z, Z]) {
      const holes = z > 0 ? [[X - 1.15, X + 1.15, 0, 2.35, true]] : [];
      k.screen("stone", -X, z, X, z, 0, 1.35, holes.map(([a, b, lo, , s]) => [a, b, lo, 1.35, s]));
      k.screen("wood", -X, z, X, z, 1.35, h - 1.35, z > 0 ? [[1.4, 2.2, 0.45, 1], [X - 1.15, X + 1.15, 0, 1, true], [X * 2 - 2.2, X * 2 - 1.4, 0.45, 1]] : [[2, 2.8, 0.45, 1], [6.6, 7.4, 0.45, 1]]);
    }
    for (const x of [-X, X]) k.screen("stone", x, -Z, x, Z, 0, 1.35), k.screen("wood", x, -Z, x, Z, 1.35, h - 1.35);
    for (const x of [-X, X]) for (const z of [-Z, Z]) k.post(x, z, -0.5, h, 0.2);
    k.block(-X, X, -Z, Z, -0.4, h - 0.1);
    for (const [g, x, y, s, ry] of [["crate", -2.9, 0, 1.3, 0.1], ["crate", -3.6, 0, 1.2, -0.2], ["crate", -3.2, 0.46, 1.1, 0.3], ["barrel01", 2, 0, 1, 1], ["barrel02", 2.75, 0, 1, 2], ["barrel01", 3.5, 0, 0.95, 3], ["sack0", -1.8, 0, 1, 0.2], ["sack1", -1.75, 0.17, 1, 0.6]]) k.goods(g, x, y, Z + 0.62, s, ry);
    k.lamps.push([1.6, 2.1, Z + 0.45]);
    k.spots.push([0.2, 0, Z + 1.3, 0]);
  },
  balai(k) {
    const X = 5.7, Z = 3.1, f = 0.24, h = 2.95;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 2.5, over: 1.1, side: 0.8, sway: 0.4, gable: "wood" });
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, -X / 3, X / 3, X], [-Z, Z], -0.7, f + h, 0.2);
    for (const x of [-X / 3, X / 3]) box(k.wood, x, f + h, 0, 0.16, 0.18, Z * 2, DARK);
    for (const [x0, x1] of [[-5.2, -2.4], [2.4, 5.2]]) {
      box(k.wood, (x0 + x1) / 2, f + 0.44, -2.5, x1 - x0, 0.07, 0.8, k.tone(PLANK));
      if (!k.low) for (const x of [x0 + 0.2, x1 - 0.2]) box(k.wood, x, f + 0.2, -2.5, 0.1, 0.42, 0.7, DARK);
      k.block(x0, x1, -2.9, -2.1, f, f + 0.48);
    }
    k.mat(0, f, 0.6, 3, 2);
    k.lamps.push([-1.9, f + 2.2, 0.2], [1.9, f + 2.2, 0.2]);
    k.spots.push([-1, f, 0.8, 0.5], [1.2, f, 0.4, -0.6]);
  },
  besar(k) {
    const X = 5.5, Z = 4.2, f = 1.5, h = 2.55, m = 1.7;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 3, over: 1.1, side: 0.95, sway: 0.4, part: 0.62 });
    const y = f + h + 1.62;
    k.top({ x0: -X + 0.8, x1: X - 0.8, z0: -1.75, z1: 1.75, y: y + 0.55, rise: 1.75, over: 0.75, side: 0.85, sway: 0.62, gable: "wood" });
    for (const z of [-1.75, 1.75]) k.panel("wood", -X + 0.8, z, X - 0.8, z, y - 0.4, y + 0.6);
    for (const x of [-X + 0.8, X - 0.8]) k.panel("wood", x, -1.75, x, 1.75, y - 0.4, y + 0.6);
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, -X / 3, X / 3, X], [-Z, m], -0.8, f + h, 0.2);
    k.grid([-X, -1.4, 1.4, X], [Z], -0.8, f + h, 0.18);
    k.screen("wood", -X, m, X, m, f, h, [[1, 2.2, 0.7, 1.75], [3, 4.2, 0.7, 1.75], [4.8, 6.2, 0, 2.1], [6.8, 8, 0.7, 1.75], [8.8, 10, 0.7, 1.75]]);
    k.screen("wood", -X, -Z, X, -Z, f, h, [[2, 3.2, 0.8, 1.7], [7.8, 9, 0.8, 1.7]]);
    for (const s of [-1, 1]) k.screen("wood", s * X, -Z, s * X, m, f, h, [[2.2, 3.4, 0.8, 1.7]]), k.rail(s * X, m, s * X, Z, f);
    k.rail(-X, Z, -1, Z, f);
    k.rail(1, Z, X, Z, f);
    k.steps(0, Z + 0.05, f, 1.8);
    k.mat(-2.8, f, 2.9, 2.6, 1.6, [0.62, 0.2, 0.12]);
    k.mat(2.8, f, 2.9, 2.6, 1.6, [0.62, 0.2, 0.12]);
    k.mat(0, f, -1.2, 4, 2.6);
    for (const [g, x, z, s] of [["vase", -5, 3.7, 1.5], ["vase", 5, 3.7, 1.5], ["jar", -4.8, -3.6, 2.2], ["crate", 4.6, -3.4, 1.3], ["pot", 4.5, 2.4, 1.3]]) k.goods(g, x, f, z, s);
    k.lamps.push([-1.4, f + 2.05, Z - 0.3], [1.4, f + 2.05, Z - 0.3]);
    k.spots.push([-2.6, f, 2.7, 0.2], [2.4, f, 2.8, -0.3]);
  },
  nelayan(k) {
    const X = 2.6, Z = 2.5, f = 1.65, h = 1.95;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 1.6, over: 0.75, side: 0.5 });
    k.deck(-X, X, -Z, Z, f, false);
    k.grid([-X, 0, X], [-Z, 0.8, Z], -1.6, f + h, 0.14);
    k.screen("wall", -X, 0.8, X, 0.8, f, h, [[0.7, 1.6, 0.75, 1.5], [2.7, 3.7, 0, 1.8]]);
    k.screen("wall", -X, -Z, X, -Z, f, h, [[2, 3, 0.8, 1.5]]);
    for (const s of [-1, 1]) k.screen("wall", s * X, -Z, s * X, 0.8, f, h), k.rail(s * X, 0.8, s * X, Z, f);
    k.rail(-X, Z, 0, Z, f);
    k.steps(0.9, Z + 0.05, f, 1.1);
    if (!k.low) for (const s of [-1, 1]) k.bar(k.wood, [s * X, -0.3, -Z], [s * X, f - 0.2, 0.8], 0.05, DARK);
    k.goods("basket", -2.1, f, 1.4, 1.8);
    k.goods("jar", -2.2, f, 2, 1.7);
    k.goods("bucket", 2.2, 0, Z + 0.5, 1);
    k.goods("basket", -1.2, 0, Z + 0.9, 2);
    k.lamps.push([-0.6, f + 1.6, Z - 0.1]);
    k.spots.push([-1.3, 0, Z + 1.4, 0.2]);
  },
  dapur(k) {
    const A = -4, B = 1.4, Z = 2.4, f = 1.1, h = 2.15, C = 4.3, g = 0.55, t = 1.75;
    k.top({ x0: A, x1: B, z0: -Z, z1: Z, y: f + h, rise: 2.15, over: 0.8, side: 0.5, sway: 0.36 });
    k.deck(A, B, -Z, Z, f);
    k.grid([A, -1.3, B], [-Z, Z], -0.8, f + h);
    k.screen("wall", A, Z, B, Z, f, h, [[0.7, 1.8, 0.75, 1.6], [3.2, 4.3, 0, 1.9]]);
    k.screen("wall", A, -Z, B, -Z, f, h, [[2, 3.2, 0.8, 1.6]]);
    k.screen("wood", A, -Z, A, Z, f, h, [[1.8, 3, 0.8, 1.6]]);
    k.screen("wood", B, -Z, B, Z, f, h);
    k.steps(-0.25, Z + 0.05, f, 1.25);
    k.top({ x0: B + 0.15, x1: C, z0: -Z, z1: 0.6, y: g + t, rise: 1.05, over: 0.5, side: 0.25, sway: 0.12, gable: "wood" });
    k.deck(B, C, -Z, 0.6, g);
    k.grid([C], [-Z, 0.6], -0.8, g + t, 0.13);
    k.screen("wood", B, -Z, C, -Z, g, t, [[1, 1.9, 0.7, 1.35]]);
    k.screen("wood", C, -Z, C, 0.6, g, t, [[1, 2, 0.7, 1.35]]);
    k.steps(2.2, 0.65, g, 0.95);
    k.rail(2.8, 0.6, C, 0.6, g);
    k.mat(-2.4, f, -0.5, 2, 1.5);
    for (const [q, x, y, z, s] of [["jar", 3.9, g, -2, 1.6], ["pot", 3.4, g, -2.05, 1.3], ["basket", 2.1, g, -2, 1.5], ["bucket", 3.5, 0, 1.5, 1], ["jar", -3.4, 0, Z + 0.8, 2.2], ["basket", -2.6, 0, Z + 0.8, 1.7]]) k.goods(q, x, y, z, s);
    k.lamps.push([0.6, f + 1.7, Z + 0.3]);
    k.spots.push([-2.2, 0, Z + 1.7, 0], [3, g, -0.6, 0.2]);
  },
  tinggi(k) {
    const X = 2.9, Z = 2.7, f = 2, h = 2.1, m = 1.1;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 2.7, over: 0.7, side: 0.65, sway: 0.5, gable: "wood" });
    k.deck(-X, X, -Z, Z, f, false);
    k.grid([-X, 0, X], [-Z, m], -1, f + h, 0.17);
    k.grid([-X, 0.2, X], [Z], -1, f + h, 0.15);
    k.screen("wood", -X, m, X, m, f, h, [[1, 2.1, 0, 1.9], [3.7, 4.8, 0.75, 1.65]]);
    k.screen("wood", -X, -Z, X, -Z, f, h, [[2.3, 3.5, 0.8, 1.6]]);
    for (const s of [-1, 1]) k.screen("wood", s * X, -Z, s * X, m, f, h, s > 0 ? [[1.3, 2.4, 0.8, 1.6]] : []), k.rail(s * X, m, s * X, Z, f);
    k.rail(-0.6, Z, X, Z, f);
    k.steps(-1.6, Z + 0.05, f, 1.15);
    k.mat(1.3, f, 1.9, 1.7, 1, [0.5, 0.42, 0.24]);
    if (!k.low) for (const s of [-1, 1]) k.bar(k.wood, [s * X, -0.2, -Z], [s * X, f - 0.2, m], 0.06, DARK);
    for (const [q, x, y, z, s] of [["crate", 1.8, 0, -1.4, 1.2], ["basket", 0.9, 0, -1.7, 2], ["jar", 2.4, f, 2.2, 1.6], ["bucket", -0.5, 0, Z + 0.7, 1]]) k.goods(q, x, y, z, s);
    k.lamps.push([-0.2, f + 1.65, Z - 0.1]);
    k.spots.push([1.4, 0, Z + 1.4, 0], [1.3, f, 1.9, 0]);
  },
  serambi(k) {
    const X = 4, Z = 2.4, f = 0.5, h = 2.15, m = -0.1;
    k.top({ x0: -X, x1: X, z0: -Z, z1: Z, y: f + h, rise: 1.7, over: 0.9, side: 0.55, sway: 0.24 });
    k.deck(-X, X, -Z, Z, f);
    k.grid([-X, 0, X], [-Z, m], -0.7, f + h);
    k.grid([-X, -1.4, 1.4, X], [Z], -0.7, f + h, 0.14);
    k.screen("wood", -X, m, X, m, f, h, [[1.1, 2.3, 0.75, 1.6], [3.4, 4.6, 0, 1.9], [5.7, 6.9, 0.75, 1.6]]);
    k.screen("wall", -X, -Z, X, -Z, f, h, [[1.6, 2.8, 0.8, 1.6], [5.2, 6.4, 0.8, 1.6]]);
    for (const s of [-1, 1]) k.screen("wall", s * X, -Z, s * X, m, f, h), k.rail(s * X, m, s * X, Z, f);
    k.steps(0, Z + 0.05, f, 2.2);
    k.mat(-2.6, f, 1.1, 2, 1.6);
    k.mat(2.6, f, 1.1, 2, 1.6, [0.5, 0.42, 0.24]);
    for (const [q, x, y, z, s] of [["vase", -3.6, f, 0.3, 1.4], ["jar", 3.6, f, 0.3, 1.8], ["basket", 3.4, f, 2, 1.5], ["jar", -2.8, 0, Z + 0.7, 2.2]]) k.goods(q, x, y, z, s);
    k.lamps.push([1.4, f + 1.75, Z - 0.1]);
    k.spots.push([-2.6, f, 1.1, 0.2], [2.6, f, 1.1, -0.2], [2.4, 0, Z + 1.5, 0]);
  },
  lapak(k) {
    const X = 1.3, Z = 0.95, h = 2.15, y = 0.8;
    for (const x of [-X, X]) for (const [z, t] of [[-Z, h - 0.3], [Z, h]]) k.post(x, z, -0.4, t, 0.09);
    const awn = [[-X - 0.35, h - 0.42, -Z - 0.35], [X + 0.35, h - 0.42, -Z - 0.35], [X + 0.35, h + 0.12, Z + 0.7], [-X - 0.35, h + 0.12, Z + 0.7]], n = k.low ? 2 : 7;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, sag = (t) => -0.12 * sin(t * PI), P = (t, e) => [mix(awn[e ? 3 : 0][0], awn[e ? 2 : 1][0], t), awn[e ? 3 : 0][1] + sag(t), awn[e ? 3 : 0][2]], c = i % 2 && !k.low ? [0.8, 0.78, 0.74] : [1, 1, 1];
      face(k.cloth, [P(a, 1), P(b, 1), P(b, 0), P(a, 0)], [[a, 0], [b, 0], [b, 1], [a, 1]], c);
      face(k.cloth, [P(a, 0), P(b, 0), P(b, 1), P(a, 1)].map(([p, q, z]) => [p, q - 0.02, z]), [[a, 0], [b, 0], [b, 1], [a, 1]], c.map((v) => v * 0.6));
    }
    k.roofs.push({ x0: -X - 0.35, x1: X + 0.35, z0: -Z - 0.35, z1: Z + 0.7, h: (_, z) => h - 0.42 + 0.54 * (z + Z + 0.35) / (2 * Z + 1.05) });
    box(k.wood, 0, y - 0.04, 0.3, X * 2 - 0.1, 0.07, 1.1, k.tone(PLANK, 0.9));
    if (!k.low) for (const x of [-1.1, 1.1]) for (const z of [-0.15, 0.75]) box(k.wood, x, y / 2, z, 0.08, y, 0.08, DARK);
    k.block(-X, X, -0.25, 0.85, 0, y);
    k.spots.push([0, 0, -0.75, 0]);
    if (k.r() < 0.75) k.lamps.push([k.r() < 0.5 ? -1.35 : 1.35, 1.78, 0.75]);
  }
};

export function frame(kind, seed, low) {
  const k = new Frame(seed, low);
  KINDS[kind](k);
  return k;
}
export const kinds = Object.keys(KINDS);

const LOOK = { kedai: [2.8, 3.2, 0.42, 2.45, 1.95, 1.05, 0.6], rumah: [3.7, 3, 1.3, 2.3, 2.45, 0.95, 0.75], dapur: [4.1, 2.4, 1, 2.1, 2.1, 0.8, 0.5], tinggi: [2.9, 2.7, 2, 2.1, 2.7, 0.7, 0.65], serambi: [4, 2.4, 0.5, 2.15, 1.7, 0.9, 0.55], kecil: [2.7, 2.4, 0.9, 2.1, 1.95, 0.8, 0.6], pondok: [1.8, 1.7, 0.75, 1.85, 1.25, 0.7, 0.45], gudang: [4.7, 3.5, 0, 2.9, 2.35, 0.8, 0.7], balai: [5.7, 3.1, 0.24, 2.95, 2.5, 1.1, 0.8], besar: [5.5, 4.2, 1.5, 2.55, 3.9, 1.1, 0.95], nelayan: [2.6, 2.5, 1.65, 1.95, 1.6, 0.75, 0.5], lapak: [1.3, 0.95, 0, 1.9, 0.3, 0.5, 0.35] };
export function speck(kind) {
  const [X, Z, f, h, rise, over, side] = LOOK[kind], gb = new GB(), wall = kind === "gudang" ? [0.13, 0.085, 0.06] : kind === "lapak" ? [0.1, 0.1, 0.1] : [0.115, 0.085, 0.052], thatch = kind === "lapak" ? [0.6, 0.6, 0.6] : [0.088, 0.072, 0.056], y = f + h, a = X + side, b = Z + over, low = y - over * rise / Z * 0.55, top = y + rise + 0.25, uv = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const quad = (p, c) => face(gb, p, uv, c), base = kind === "gudang" ? -0.4 : f * 0.55;
  quad([[-X, base, Z], [X, base, Z], [X, y, Z], [-X, y, Z]], wall);
  quad([[X, base, -Z], [-X, base, -Z], [-X, y, -Z], [X, y, -Z]], wall);
  for (const s of [-1, 1]) {
    const p = [[s * X, base, s * Z], [s * X, base, -s * Z], [s * X, y, -s * Z], [s * X, y, s * Z]];
    quad(p, wall.map((v) => v * 0.9));
    face(gb, s > 0 ? [[X, y, Z], [X, y, -Z], [X, top - 0.3, 0]] : [[-X, y, -Z], [-X, y, Z], [-X, top - 0.3, 0]], uv, wall.map((v) => v * 0.8));
    quad(s > 0 ? [[-a, low, b], [a, low, b], [a, top, 0], [-a, top, 0]] : [[a, low, -b], [-a, low, -b], [-a, top, 0], [a, top, 0]], thatch);
  }
  if (f > 0.5) for (const x of [-X, 0, X]) box(gb, x, f * 0.2, Z * 0.95, 0.22, f, 0.22, wall.map((v) => v * 0.6));
  return gb.build();
}
export const spin = (h, x, z) => [h.x + x * cos(h.yaw) + z * sin(h.yaw), h.z - x * sin(h.yaw) + z * cos(h.yaw)];
export function settle(k, h, add) {
  const c = cos(h.yaw), s = sin(h.yaw), into = (wx, wz) => {
    const dx = wx - h.x, dz = wz - h.z;
    return [dx * c - dz * s, dx * s + dz * c];
  }, area = (o) => {
    const p = [[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1]].map(([x, z]) => spin(h, x, z)), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    return { x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs) };
  };
  for (const b of k.boxes) {
    const [x, z] = spin(h, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
    add("boxes", { x, z, hx: (b.x1 - b.x0) / 2, hz: (b.z1 - b.z0) / 2, a: h.yaw, y0: h.y + b.y0, y1: h.y + b.y1 });
  }
  for (const o of k.circles) {
    const [x, z] = spin(h, o.x, o.z);
    add("circles", { x, z, r: o.r, y0: h.y + o.y0, y1: h.y + o.y1 });
  }
  for (const f of k.floors) add("floors", { ...area(f), y: h.y + f.y, at: (wx, wz) => {
    const [x, z] = into(wx, wz);
    return x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1 ? -Infinity : h.y + (f.at ? f.at(x, z) : f.y);
  } });
  for (const r of k.roofs) add("roofs", { ...area(r), h: (wx, wz) => {
    const [x, z] = into(wx, wz);
    return x < r.x0 - 1e-6 || x > r.x1 + 1e-6 || z < r.z0 - 1e-6 || z > r.z1 + 1e-6 ? -Infinity : h.y + r.h(x, z);
  } });
}
export { mat4 };
