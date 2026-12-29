import * as THREE from "three";
import { rng } from "./noise.js";
import { EDGY } from "./land.js";
import { G, patch } from "./shading.js";
import { mix } from "./sums.js";
export { mix } from "./sums.js";
const V3 = THREE.Vector3, { sin, cos, min, max, abs, PI, sqrt, floor } = Math, UP = new V3(0, 1, 0);
const VEIN = 10, FLAT = 20, BARK = 30;
export const tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k], blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

export class Sprout {
  constructor(seed) {
    Object.assign(this, { p: [], n: [], u: [], c: [], i: [], r: rng(seed) });
  }
  get size() {
    return this.p.length / 3;
  }
  dot(p, n, u, v, c, flex) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.u.push(u, v);
    this.c.push(c[0], c[1], c[2], flex);
    return this.size - 1;
  }
  leaf({ at, dir, len, wide, bend = 1, segs = 4, shape, fold = 0.35, tint, tip = tint, flex = [0, 1], kind = 0, twist = 0, late = 1.2, cup = 0, veins = 1, side: across }) {
    const D = dir.clone().normalize(), side = across?.clone() ?? D.clone().cross(UP), P = at.clone(), dl = len / segs;
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    let last = null;
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, w = wide * 0.5 * shape(t), n = side.clone().cross(D).normalize(), a = twist * t, S = side.clone().multiplyScalar(cos(a)).addScaledVector(n, sin(a)), N = n.clone().multiplyScalar(cos(a)).addScaledVector(side, -sin(a)), c = blend(tint, tip, t * t), fx = mix(flex[0], flex[1], t), row = [];
      if (w < wide * 0.02) row.push(this.dot(P, N, 0, kind + t * len / wide * veins, c, fx));
      else for (const j of [-1, 0, 1]) row.push(this.dot(P.clone().addScaledVector(S, w * j * cos(fold)).addScaledVector(N, j ? w * sin(fold) - cup * w * t : 0), N.clone().addScaledVector(S, -j * sin(fold) * 1.2).normalize(), j, kind + t * len / wide * veins, c, fx));
      if (last) {
        if (last.length === 3 && row.length === 3) this.i.push(last[0], last[1], row[0], last[1], row[1], row[0], last[1], last[2], row[1], last[2], row[2], row[1]);
        else if (last.length === 3) this.i.push(last[0], last[1], row[0], last[1], last[2], row[0]);
        else if (row.length === 3) this.i.push(last[0], row[1], row[0], last[0], row[2], row[1]);
      }
      last = row;
      D.y -= bend / segs * (0.35 + t * late);
      D.normalize();
      P.addScaledVector(D, dl);
    }
    return P;
  }
  kite({ at, dir, side, len, wide, bend = 0.5, tint, tip = tint, flex = [0, 1], kind = 0, puff }) {
    const D = dir.clone().normalize(), S = (side ?? D.clone().cross(UP)).clone().normalize(), n = S.clone().cross(D).normalize(), mid = at.clone().addScaledVector(D, len * 0.42), end = at.clone().addScaledVector(D, len * 0.95);
    end.y -= bend * len * 0.45;
    if (puff) n.multiplyScalar(n.dot(puff) < 0 ? -0.3 : 0.3).add(puff).normalize();
    const a = this.dot(at, n, 0, kind, tint, flex[0]), b = this.dot(mid.clone().addScaledVector(S, -wide / 2), n.clone().addScaledVector(S, -0.4).normalize(), -1, kind + 0.4, tint, mix(...flex, 0.5)), c = this.dot(mid.addScaledVector(S, wide / 2), n.clone().addScaledVector(S, 0.4).normalize(), 1, kind + 0.4, tint, mix(...flex, 0.5)), d = this.dot(end, n, 0, kind + 0.95, tip, flex[1]);
    this.i.push(a, c, b, b, c, d);
  }
  tube(pts, radius, sides, tint, flex = [0, 0], rings = 4) {
    const c = new THREE.CatmullRomCurve3(pts), kind = BARK, n = max(2, (pts.length - 1) * rings), F = c.computeFrenetFrames(n), b = this.size;
    for (let k = 0; k <= n; k++) {
      const t = k / n, q = c.getPointAt(t), rad = typeof radius === "function" ? radius(t) : mix(radius[0], radius[1], t), col = typeof tint === "function" ? tint(t) : tint;
      for (let s = 0; s <= sides; s++) {
        const a = s / sides * 2 * PI, N = F.normals[k].clone().multiplyScalar(cos(a)).addScaledVector(F.binormals[k], sin(a));
        this.dot(q.clone().addScaledVector(N, rad), N, s / sides, kind + t, col, mix(flex[0], flex[1], t));
        if (k && s) {
          const o = this.size - 1, w = sides + 1;
          this.i.push(o - w - 1, o - w, o - 1, o - w, o, o - 1);
        }
      }
    }
  }
  ball(at, rad, tint, flex, stretch = 1, detail = 1) {
    const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, v = new V3(), b = this.size;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const n = v.clone();
      this.dot(v.multiply(new V3(rad, rad * stretch, rad)).add(at), n, 0, BARK, tint, flex);
      this.i.push(b + i);
    }
  }
  build(low, small) {
    const g = new THREE.BufferGeometry();
    if (low) g.userData.low = low;
    if (small) g.userData.small = true;
    for (const [k, a, n] of [["position", this.p, 3], ["normal", this.n, 3], ["uv", this.u, 2], ["color", this.c, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
export const aim = (a, e) => new V3(cos(a) * cos(e), sin(e), sin(a) * cos(e));
const oval = (peak, base = 0.12, end = 0) => (t) => t < peak ? mix(base, 1, sin(t / peak * PI / 2)) : mix(end, 1, sqrt(max(0, 1 - ((t - peak) / (1 - peak)) ** 2)));
const strap = (t) => t < 0.1 ? 0.6 + t * 4 : t < 0.55 ? 1 : max(0, 1 - ((t - 0.55) / 0.45) ** 1.6);

const PETIOLE = [0.2, 0.28, 0.08], BANANA = [0.075, 0.16, 0.024], TORN = [0.24, 0.2, 0.055];
export function banana(seed, { tall = 2.1, fruit = false, low = false } = {}) {
  const g = new Sprout(seed), { r } = g, lean = (r() - 0.5) * 0.25, top = new V3(lean, tall, (r() - 0.5) * 0.2);
  const stem = (at, h, rad, end) => g.tube([at.clone().setY(-0.15), at.clone().lerp(end, 0.5).setY(h * 0.5), end], [rad, rad * 0.62], low ? 5 : 9, (t) => blend(blend([0.12, 0.085, 0.045], [0.135, 0.165, 0.05], min(1, t * 1.5)), [0.09, 0.06, 0.03], r() * 0.35), [0, 0.12], low ? 1 : 4);
  stem(new V3(), tall, 0.12, top);
  const paddle = (at, a, e, len, wide, age, base) => {
    const D = aim(a, e), P = at.clone(), pet = 0.18 * len, side = new V3(-sin(a), 0, cos(a)), segs = low ? 6 : 15, spine = [], bend = 1.25 + age * 0.9;
    for (let k = 0; k <= segs + 2; k++) {
      const t = max(0, (k - 2) / segs);
      spine.push({ p: P.clone(), d: D.clone(), t });
      const s = k < 2 ? pet / 2 : len / segs;
      D.y -= bend / segs * (k < 2 ? 0.25 : 0.3 + t * 1.5);
      D.normalize();
      P.addScaledVector(D, s);
    }
    const width = oval(0.42, 0.22, 0.1), fold = mix(0.55, 0.1, age), rip = age * 0.75, fresh = blend(tone(BANANA, 0.85 + r() * 0.4), TORN, age > 0.8 ? 0.55 : age * 0.15);
    if (!low) g.tube(spine.filter((_, k) => k % 3 === 0 || k === segs + 2).map((q) => q.p.clone().addScaledVector(UP, -0.012)), (t) => 0.024 * (1 - t * 0.9), 3, tone(PETIOLE, 0.8 - age * 0.25), [base, 1], 1);
    for (const s of [-1, 1]) {
      let droop = 0;
      for (let k = 2; k < spine.length - 1; k++) {
        const A = spine[k], B = spine[k + 1], torn = r() < rip;
        if (torn) droop = (r() - 0.25) * 0.9 * age;
        const row = [A, B].map((q, m) => {
          const n = side.clone().cross(q.d).normalize(), w = wide * 0.5 * width(q.t), f = fold - droop, gap = torn && !m ? 0.06 * r() : 0, c = blend(fresh, [0.24, 0.17, 0.06], age > 0.5 && r() < age * 0.35 ? 0.5 : 0), fx = mix(base, 1, q.t * 0.8), out = [];
          for (const [x, y] of [[0, 0], [0.55, 0.55 * sin(f)], [1, sin(f) - 0.18 - droop * 0.3]]) out.push(g.dot(q.p.clone().addScaledVector(side, s * w * x * cos(f)).addScaledVector(n, w * y).addScaledVector(q.d, gap * x * len / segs), n.clone().addScaledVector(side, -s * sin(f - x * 0.4) * 0.9).normalize(), s * x, VEIN + q.t * len / wide, x === 1 && age > 0.4 ? blend(c, [0.3, 0.2, 0.08], 0.35 * age) : c, fx));
          return out;
        });
        const [a0, a1, a2] = row[0], [b0, b1, b2] = row[1];
        s > 0 ? g.i.push(a0, b0, a1, a1, b0, b1, a1, b1, a2, a2, b1, b2) : g.i.push(a0, a1, b0, a1, b1, b0, a1, a2, b1, a2, b2, b1);
      }
    }
  };
  const n = low ? 9 : 11;
  for (let i = 0; i < n; i++) {
    const age = i / (n - 1);
    paddle(top.clone().add(new V3(0, -0.14 * age, 0)), i * 2.45 + r() * 0.5, mix(1.42, 0.55, age) + (r() - 0.5) * 0.12, (i ? 1.55 : 1.1) * (0.9 + r() * 0.3) * tall / 2.1, (i ? 0.54 : 0.34) * (0.9 + r() * 0.25), age, 0.15);
  }
  for (let i = 0; i < (low ? 2 : 4); i++) {
    const a = r() * 6.3;
    g.leaf({ at: top.clone().add(new V3(cos(a) * 0.05, -0.2 - r() * 0.15, sin(a) * 0.05)), dir: aim(a, -0.35), len: 0.8 + r() * 0.6, wide: 0.12, bend: 3.4, segs: 8, shape: (t) => max(0.12, 0.45 + 0.6 * sin(t * PI) + 0.3 * sin(t * 31 + i * 2)), fold: 1, tint: [0.115, 0.07, 0.032], tip: [0.07, 0.042, 0.02], flex: [0.1, 0.7], twist: r() - 0.5 });
  }
  if (fruit) {
    const a = 0.6, d = aim(a, 0), hang = [top.clone(), top.clone().addScaledVector(d, 0.22).add(new V3(0, 0.12, 0)), top.clone().addScaledVector(d, 0.46).add(new V3(0, -0.16, 0)), top.clone().addScaledVector(d, 0.5).add(new V3(0, -0.72, 0)), top.clone().addScaledVector(d, 0.5).add(new V3(0, -1.02, 0))];
    g.tube(hang, [0.03, 0.017], 6, [0.2, 0.26, 0.08], [0.12, 0.3]);
    if (low) g.ball(top.clone().addScaledVector(d, 0.49).add(new V3(0, -0.42, 0)), 0.14, [0.4, 0.34, 0.05], 0.2, 1.9, 0);
    else for (let k = 0; k < 6; k++) for (let j = 0; j < 9; j++) {
      const b = j / 9 * 2 * PI + k, o = aim(b, -0.15), c = top.clone().addScaledVector(d, 0.49).add(new V3(0, -0.2 - k * 0.088, 0)).addScaledVector(o, 0.035), s = 1 - k * 0.09, ripe = k < 2 ? 0.75 : k < 3 ? 0.35 : 0;
      g.tube([c, c.clone().addScaledVector(o, 0.06 * s), c.clone().addScaledVector(o, 0.105 * s).add(new V3(0, 0.05 * s, 0)), c.clone().addScaledVector(o, 0.115 * s).add(new V3(0, 0.12 * s, 0))].filter((_, q) => q !== 1), (t) => 0.021 * s * sin(0.35 + t * 2.45), 5, blend([0.2, 0.3, 0.05], [0.72, 0.47, 0.05], ripe * (0.7 + r() * 0.5)), [0.25, 0.25]);
    }
    const tip = hang.at(-1);
    g.ball(tip.clone().add(new V3(0, -0.09, 0)), 0.062, [0.17, 0.028, 0.045], 0.32, 1.75);
    for (let j = 0; j < 3; j++) g.leaf({ at: tip.clone().add(new V3(0, 0.02, 0)), dir: aim(j * 2.1, -0.7), len: 0.17, wide: 0.1, bend: j ? 0.7 : -1.6, segs: 3, shape: oval(0.45, 0.5), tint: [0.2, 0.03, 0.05], tip: [0.13, 0.03, 0.04], flex: [0.32, 0.35] });
  }
  for (let k = 0; k < 2; k++) {
    const a = 1.5 + k * 2.4, at = new V3(cos(a) * 0.3, 0, sin(a) * 0.3), h = tall * (0.3 + r() * 0.15), end = at.clone().multiplyScalar(1.3).setY(h);
    stem(at, h, 0.055, end);
    for (let i = 0; i < (low ? 2 : 4); i++) paddle(end, i * 2.1 + k, 1.35 - i * 0.2, 0.62 + r() * 0.25, 0.2, i * 0.16, 0.1);
  }
  return g.build(low ? null : () => banana(seed, { tall, fruit, low: true }));
}

const NUT = [[0.2, 0.27, 0.05], [0.42, 0.3, 0.06], [0.17, 0.24, 0.05]];
const RINGS = [0.185, 0.158, 0.122];
const ringed = (t, n, k = 1) => tone(RINGS, k * (0.72 + 0.4 * sin(t * n) ** 2) * (1 - 0.25 * t));
export function bole(low = false) {
  const g = new Sprout(9);
  g.tube(Array.from({ length: 9 }, (_, i) => new V3(0.9 * (i / 8) ** 2, i / 8 * 9, 0)), (t) => (0.2 - 0.085 * t) * (1 + 0.35 * max(0, 0.06 - t) / 0.06) * (low ? 1 : 1 + 0.035 * sin(t * 150)), low ? 5 : 10, (t) => ringed(t, 75), [0, 0.03], low ? 1 : 12);
  return g.build(low ? null : () => bole(true));
}
export function coconut(top, seed, size = 1, low = false, trunk = null) {
  const g = new Sprout(seed), { r } = g, n = low ? 18 : 20;
  if (trunk) g.tube(trunk, (t) => (0.19 - 0.075 * t) * size * (1 + 0.45 * max(0, 0.06 - t) / 0.06) * (low ? 1 : 1 + 0.035 * sin(t * 170)), low ? 5 : 9, (t) => ringed(t, 85), [0, 0.06], low ? 1 : 14);
  for (let i = 0; i < n; i++) {
    const age = i / (n - 1), a = i * 2.399 + r() * 0.3, e = 1.32 - age * 1.7 + (r() - 0.5) * 0.2, len = (2.75 + r() * 0.7) * size * (age < 0.12 ? 0.75 : 1), D = aim(a, e), P = top.clone(), S = low ? 13 : 26, pts = [], dry = age > 0.9, roll = (r() - 0.5) * 0.5;
    for (let k = 0; k <= S; k++) {
      const t = k / S;
      if (k % (low ? 4 : 5) === 0 || k === S) pts.push(P.clone());
      const side = D.clone().cross(UP).normalize(), nn = side.clone().cross(D).normalize();
      if (k > (low ? 1 : 2)) for (const s of [-1, 1]) for (let q = 0; q < (low ? 1 : 2); q++) {
        const L = size * (0.2 + 0.7 * sin(PI * min(1, 0.12 + t * 0.86))) * (0.88 + r() * 0.24), out = D.clone().multiplyScalar(0.55 + t * 0.6).addScaledVector(side, s).addScaledVector(nn, 0.2 - age * 0.42 + s * roll * t + (r() - 0.5) * 0.12).normalize(), across = D.clone().addScaledVector(out, -D.dot(out)).normalize(), k2 = 0.75 + r() * 0.5, c = dry ? tone([0.2, 0.125, 0.05], k2) : blend(tone([0.05, 0.105, 0.017], k2), tone([0.12, 0.135, 0.026], k2), age * age * 0.8);
        if (low) g.kite({ at: P, dir: out, side: across.multiplyScalar(s), len: L * 1.06, wide: 0.15 * size, bend: 0.5 + age * 0.6, tint: tone(c, 1.05), tip: tone(c, 1.3), flex: [0.25 + t * 0.6, 0.45 + t * 0.55] });
        else g.leaf({ at: P.clone().addScaledVector(D, (q + r() * 0.4) * len / S * 0.5), dir: out, side: across.multiplyScalar(-s), len: L, wide: 0.05 * size, bend: 0.55 + age * 0.7 + r() * 0.5, segs: 2, shape: (t) => t < 0.1 ? 0.7 : t < 0.9 ? 1 : 0, fold: 0.42, tint: c, tip: tone(c, 1.35), flex: [0.25 + t * 0.6, 0.45 + t * 0.55] });
      }
      P.addScaledVector(D, len / S);
      D.y -= (0.034 + t * 0.062) * (1 + age * 0.45) * 30 / S * 0.86;
      D.normalize();
    }
    g.tube(pts, (t) => 0.034 * size * (1 - t * 0.85), 3, dry ? [0.18, 0.12, 0.06] : (t) => blend([0.3, 0.27, 0.08], [0.17, 0.23, 0.05], t), [0.1, 0.9], 1);
  }
  if (!low) for (let i = 0; i < 9; i++) {
    const a = i * 2.4, d = 0.2 + r() * 0.08;
    g.ball(top.clone().add(new V3(cos(a) * d, -0.16 - r() * 0.2, sin(a) * d).multiplyScalar(size)), 0.105 * size, tone(NUT[i % 3], 0.8 + r() * 0.4), 0.06, 1.2);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.4;
    g.leaf({ at: top.clone().add(new V3(0, 0.05, 0)), dir: aim(a, -0.2), len: 0.5 * size, wide: 0.3 * size, bend: 1.8, segs: 3, shape: (t) => 1 - t * 0.7, tint: [0.17, 0.11, 0.055], tip: [0.12, 0.075, 0.04], flex: [0.05, 0.2] });
  }
  return g.build(low ? null : () => coconut(top, seed, size, true, trunk));
}

export function pinang(seed, tall = 6.4, low = false) {
  const g = new Sprout(seed), { r } = g, top = new V3((r() - 0.5) * 0.3, tall, (r() - 0.5) * 0.3);
  g.tube([new V3(0, -0.3, 0), new V3(top.x * 0.2, tall * 0.35, top.z * 0.1), new V3(top.x * 0.6, tall * 0.7, top.z * 0.6), top], (t) => 0.075 - t * 0.022, low ? 5 : 8, (t) => tone([0.17, 0.165, 0.125], sin(t * 260) > 0.6 ? 1.35 : 0.85), [0, 0.14], low ? 2 : 6);
  const neck = top.clone().add(new V3(0, 0.6, 0));
  g.tube([top, top.clone().lerp(neck, 0.5), neck], [0.085, 0.05], low ? 5 : 8, [0.085, 0.16, 0.032], [0.14, 0.2], low ? 1 : 3);
  for (let i = 0; i < 8; i++) {
    const age = i / 7, a = i * 2.4 + r() * 0.3, D = aim(a, 1.35 - age * 0.95), P = neck.clone(), S = 13, len = 1.7 + r() * 0.3, pts = [];
    for (let k = 0; k <= S; k++) {
      const t = k / S, side = D.clone().cross(UP).normalize(), nn = side.clone().cross(D).normalize();
      if (k % 3 === 0 || k === S) pts.push(P.clone());
      if (k > 1) for (const s of [-1, 1]) {
        const out = D.clone().multiplyScalar(0.7 + t * 0.5).addScaledVector(side, s).addScaledVector(nn, 0.3 - age * 0.2).normalize(), c = tone([0.05, 0.12, 0.02], 0.8 + r() * 0.5);
        if (low) g.kite({ at: P, dir: out, side: D.clone().addScaledVector(out, -D.dot(out)).multiplyScalar(s), len: 0.6 * (0.55 + 0.6 * sin(PI * min(1, t + 0.12))), wide: 0.15, tint: c, flex: [0.3 + t * 0.5, 0.5 + t * 0.5] });
        else g.leaf({ at: P, dir: out, side: D.clone().addScaledVector(out, -D.dot(out)).normalize().multiplyScalar(-s), len: 0.62 * (0.55 + 0.6 * sin(PI * min(1, t + 0.12))), wide: 0.1, bend: 0.7, segs: 3, shape: (t) => t < 0.1 ? 0.7 : t < 0.75 ? 1 : 0.45, fold: 0.3, tint: c, tip: tone(c, 1.25), flex: [0.3 + t * 0.5, 0.5 + t * 0.5] });
      }
      P.addScaledVector(D, len / S);
      D.y -= 0.05 + t * 0.11;
      D.normalize();
    }
    g.tube(pts, (t) => 0.02 * (1 - t * 0.8), 3, [0.22, 0.28, 0.07], [0.2, 0.9], 1);
  }
  if (low) g.ball(top.clone().add(new V3(0, -0.18, 0)), 0.17, [0.42, 0.2, 0.04], 0.15, 1, 0);
  else for (let i = 0; i < 26; i++) {
    const a = r() * 6.3, d = 0.1 + r() * 0.16;
    g.ball(top.clone().add(new V3(cos(a) * d, -0.05 - r() * 0.32, sin(a) * d)), 0.028, i % 3 ? [0.62, 0.23, 0.03] : [0.25, 0.32, 0.06], 0.15, 1.3, 0);
  }
  return g.build(low ? null : () => pinang(seed, tall, true));
}

const SIDE = (a) => new V3(-sin(a), 0, cos(a));
export function keladi(seed) {
  const g = new Sprout(seed), { r } = g;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * 0.5, h = 0.42 + r() * 0.5, lean = 0.12 + r() * 0.3, base = new V3(cos(a) * 0.05, -0.03, sin(a) * 0.05), end = new V3(cos(a) * lean, h, sin(a) * lean), c = blend(tone([0.07, 0.17, 0.03], 0.8 + r() * 0.5), [0.2, 0.24, 0.04], i > 7 ? 0.7 : 0);
    g.tube([base, base.clone().lerp(end, 0.55).add(new V3(0, h * 0.12, 0)), end], [0.014, 0.008], 5, [0.13, 0.2, 0.05], [0, 0.45]);
    const len = 0.34 + r() * 0.16, wide = len * 0.86, d = aim(a, -0.35 - r() * 0.45), at = end.clone().addScaledVector(d, -len * 0.3), s = SIDE(a), n = s.clone().cross(d).normalize(), hub = g.dot(end.clone().addScaledVector(n, -0.012), n, 0, VEIN + 0.16, blend(c, [0.3, 0.38, 0.12], 0.4), 0.5), ring = [];
    const rim = [[-0.02, 0.1], [-0.1, 0.24], [0, 0.42], [0.2, 0.52], [0.45, 0.46], [0.7, 0.29], [0.88, 0.12], [1.02, 0]];
    for (const m of [1, -1]) for (const [k, [t, w]] of (m > 0 ? rim : rim.slice(0, -1).reverse()).entries()) ring.push(g.dot(at.clone().addScaledVector(d, t * len).addScaledVector(s, m * w * wide).addScaledVector(n, 0.07 * sin(w * 5) * len - (t > 0.6 ? (t - 0.6) * 0.25 * len : 0)), n.clone().addScaledVector(s, -m * w * 0.5).normalize(), m * w * 2, VEIN + t * 0.6, tone(c, 0.9 + (k % 2) * 0.12), 0.5 + t * 0.3));
    for (let k = 0; k < ring.length - 1; k++) g.i.push(hub, ring[k + 1], ring[k]);
  }
  return g.build(null, true);
}
export function pandan(seed, size = 1) {
  const g = new Sprout(seed), { r } = g, n = 22;
  for (let i = 0; i < n; i++) {
    const t = i / n, a = i * 2.1 + r() * 0.2, k = 0.75 + r() * 0.5;
    g.leaf({ at: new V3(cos(a) * 0.03, 0.02 + t * 0.16, sin(a) * 0.03).multiplyScalar(size), dir: aim(a, 0.45 + t * 0.95), len: (0.62 + r() * 0.3) * size, wide: 0.055 * size, bend: 1.5 - t * 0.5, segs: 5, shape: strap, fold: 0.6, tint: tone([0.075, 0.185, 0.03], k), tip: tone([0.15, 0.25, 0.05], k), flex: [0, 0.75] });
  }
  return g.build(null, true);
}
export function serai(seed) {
  const g = new Sprout(seed), { r } = g;
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.3, d = r() * 0.09, k = 0.7 + r() * 0.6;
    g.leaf({ at: new V3(cos(a) * d, -0.02, sin(a) * d), dir: aim(a + r() - 0.5, 1.05 + r() * 0.4), len: 0.6 + r() * 0.4, wide: 0.018, bend: 1.3 + r(), segs: 4, shape: strap, fold: 0.4, tint: tone([0.17, 0.2, 0.07], k), tip: tone([0.26, 0.28, 0.1], k), flex: [0, 1] });
  }
  return g.build(() => tussock(seed, 14, 0.85, [0.2, 0.225, 0.08]), true);
}
export function lalang(seed) {
  const g = new Sprout(seed), { r } = g;
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.3, d = sqrt(r()) * 0.15, k = 0.65 + r() * 0.7, dry = r() < 0.16;
    g.leaf({ at: new V3(cos(a) * d, -0.03, sin(a) * d), dir: aim(r() * 6.3, 1.05 + r() * 0.45), len: 0.22 + r() * 0.26, wide: 0.017, bend: 0.9 + r() * 0.9, segs: 3, shape: strap, fold: 0.35, tint: tone(dry ? [0.22, 0.17, 0.07] : [0.085, 0.15, 0.03], k), tip: tone(dry ? [0.4, 0.31, 0.14] : [0.2, 0.27, 0.06], k), flex: [0, 0.9] });
  }
  return g.build(() => tussock(seed, 11, 0.36, [0.12, 0.17, 0.04]), true);
}
function tussock(seed, n, tall, tint) {
  const g = new Sprout(seed), { r } = g;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.3, k = 0.7 + r() * 0.6;
    g.kite({ at: new V3(cos(a) * 0.06, -0.03, sin(a) * 0.06), dir: aim(a, 0.95 + r() * 0.5), len: tall * (0.7 + r() * 0.5), wide: tall * 0.09, bend: 0.5, tint: tone(tint, k * 0.7), tip: tone(tint, k * 1.3), flex: [0, 0.9] });
  }
  return g.build();
}

const flower = { ixora(g, at, n, r) {
  const u = n.clone().cross(new V3(0.3, 1, 0.2)).normalize(), v = u.clone().cross(n).normalize();
  for (let i = 0; i < 15; i++) {
    const d = sqrt(i / 15) * 0.055, a = i * 2.4, o = u.clone().multiplyScalar(cos(a) * d).addScaledVector(v, sin(a) * d), p = at.clone().add(o).addScaledVector(n, 0.045 - d * d * 7), N = n.clone().addScaledVector(o, 7).normalize(), s = N.clone().cross(u).normalize(), t = s.clone().cross(N), c = tone([0.78, 0.115, 0.03], 0.7 + r() * 0.5), q = 0.0135;
    for (const [x, y] of [[s, t], [t, s]]) {
      const k = [g.dot(p.clone().addScaledVector(x, q), N, 0, 0, c, 0.6), g.dot(p.clone().addScaledVector(y, q * 0.42), N, 0, 0, tone(c, 0.6), 0.6), g.dot(p.clone().addScaledVector(x, -q), N, 0, 0, c, 0.6), g.dot(p.clone().addScaledVector(y, -q * 0.42), N, 0, 0, tone(c, 0.6), 0.6)];
      g.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
    }
  }
}, raya(g, at, n, r) {
  const u = n.clone().cross(new V3(0.3, 1, 0.2)).normalize(), v = u.clone().cross(n).normalize();
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * PI / 5, d = u.clone().multiplyScalar(cos(a)).addScaledVector(v, sin(a)), D = d.clone().multiplyScalar(0.8).addScaledVector(n, 0.62), s = D.clone().cross(n).normalize();
    g.leaf({ at: at.clone(), dir: D, side: s, len: 0.082, wide: 0.076, bend: 0.5, segs: 3, shape: (t) => t < 0.3 ? 0.35 + t * 1.8 : t < 0.95 ? 1 : 0.55, fold: 0.18, tint: [0.3, 0.008, 0.02], tip: [0.72, 0.03, 0.035], flex: [0.6, 0.65] });
  }
  g.tube([at, at.clone().addScaledVector(n, 0.05), at.clone().addScaledVector(n, 0.098)], [0.003, 0.002], 3, [0.8, 0.12, 0.08], [0.6, 0.65]);
  g.ball(at.clone().addScaledVector(n, 0.092), 0.007, [0.9, 0.6, 0.08], 0.65, 1.8, 0);
} };
export function shrub(seed, { size = 0.6, leaf = 0.1, wide = 0.045, tint = [0.045, 0.115, 0.022], bloom, blooms = 14, count = 430, low = false } = {}) {
  const g = new Sprout(seed), { r } = g, lumps = Array.from({ length: 5 }, (_, i) => ({ c: new V3(cos(i * 2.4) * size * 0.42 * (i ? 1 : 0), size * (0.82 + r() * 0.35), sin(i * 2.4) * size * 0.42 * (i ? 1 : 0)), k: size * (0.5 + r() * 0.16) }));
  const skin = (y) => {
    for (;;) {
      const L = lumps[floor(r() * 5)], a = r() * 6.3, e = Math.asin(mix(y, 1, r())), n = aim(a, e), p = L.c.clone().addScaledVector(n, L.k);
      if (lumps.every((o) => o === L || o.c.distanceTo(p) > o.k * 0.92)) return { p, n };
    }
  };
  for (let i = 0; i < (low ? 2 : 6); i++) {
    const L = lumps[i % 5];
    g.tube([new V3((r() - 0.5) * 0.1, -0.08, (r() - 0.5) * 0.1), L.c.clone().multiplyScalar(0.5), L.c], [0.016, 0.006], low ? 3 : 4, [0.11, 0.08, 0.05], [0, 0.3], low ? 1 : 4);
  }
  if (low) count = floor(count / 3);
  for (let i = 0; i < count; i++) {
    const { p, n } = skin(-0.8), inner = i % 3 === 0, a = r() * 6.3, d = n.clone().multiplyScalar(0.6).add(new V3(cos(a) * 0.75, 0.05 + r() * 0.35, sin(a) * 0.75)).normalize(), deep = min(1, 0.4 + p.y / size * 0.42) * (inner ? 0.42 : 1), big = inner ? 1.7 : 1, c = tone(tint, deep * (0.75 + r() * 0.6)), young = r() < 0.1 && n.y > 0.2;
    if (low) g.kite({ at: p.addScaledVector(n, -leaf * 0.5), dir: d, len: leaf * 1.9, wide: wide * 2, tint: c, tip: tone(c, 1.2), flex: [0.35, 0.6] });
    else g.leaf({ at: p.addScaledVector(n, inner ? -0.32 * size : -leaf * (0.3 + r() * 0.5)), dir: d, len: leaf * big * (0.75 + r() * 0.5), wide: wide * big, bend: 0.8, veins: 0.4, segs: 3, shape: (t) => t < 0.1 ? 0.14 : t < 0.5 ? 1 : t < 0.9 ? 0.72 : 0, fold: 0.3, tint: young ? [0.2, 0.26, 0.04] : c, tip: tone(young ? [0.24, 0.28, 0.05] : c, 1.2), flex: [0.35, 0.6], kind: VEIN });
  }
  if (bloom) for (let i = 0; i < blooms; i++) {
    const { p, n } = skin(-0.1);
    if (low) for (const s of [new V3(1, 0, 0.2), new V3(0.2, 0, 1)]) g.kite({ at: p.clone().addScaledVector(n, 0.03).addScaledVector(s, -0.055), dir: s.clone().addScaledVector(n, 0.2), side: n.clone().cross(s), len: 0.11, wide: 0.1, bend: 0.2, tint: bloom === "raya" ? [0.6, 0.03, 0.035] : [0.7, 0.1, 0.03], flex: [0.6, 0.6] });
    else flower[bloom](g, p.addScaledVector(n, 0.02), n.clone().add(new V3(0, 0.35, 0)).normalize(), r);
  }
  return g.build(low ? null : () => shrub(seed, { size, leaf, wide, tint, bloom, blooms, count, low: true }));
}

export function emblica(seed, low = false) {
  const g = new Sprout(seed), { r } = g, bark = (t) => blend([0.15, 0.12, 0.085], [0.2, 0.17, 0.12], t), ends = [];
  const top = new V3(0.35, 2.1, 0.1);
  g.tube([new V3(0, -0.3, 0), new V3(-0.1, 0.8, 0.06), top], [0.17, 0.11], low ? 5 : 9, bark, [0, 0.03], low ? 1 : 4);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * 0.4, out = 1.2 + r() * 0.7, from = top.clone().add(new V3(0, -r() * 0.4, 0)), end = from.clone().add(new V3(cos(a) * out, 1.5 + r() * 1.3, sin(a) * out)), mid = from.clone().lerp(end, 0.5).add(new V3(cos(a) * 0.25, -0.1, sin(a) * 0.25));
    g.tube([from, mid, end], [0.07, 0.022], low ? 3 : 6, bark, [0.03, 0.2], low ? 1 : 3);
    ends.push([mid, a], [end, a]);
    for (let k = 0; k < 3; k++) {
      const b = a + (k - 1) * 0.8 + r() * 0.3, p = mid.clone().lerp(end, 0.25 + k * 0.3), e = p.clone().add(new V3(cos(b) * (0.7 + r() * 0.4), 0.25 + r() * 0.5, sin(b) * (0.7 + r() * 0.4)));
      if (!low) g.tube([p, p.clone().lerp(e, 0.5).add(new V3(0, 0.08, 0)), e], [0.022, 0.009], 4, bark, [0.12, 0.3], 1);
      ends.push([e, b], [p.clone().lerp(e, 0.55), b]);
    }
  }
  for (const [p, a] of ends) for (let k = 0; k < (low ? 9 : 34); k++) {
    const b = a + (r() - 0.5) * 5.2, e = (r() - 0.42) * 1.5, d = aim(b, e), at = p.clone().addScaledVector(d, 0.05 + r() * 0.3), light = min(1.25, max(0.5, 0.35 + (at.y - 1.9) * 0.24)) * (0.75 + r() * 0.5), c = tone(r() < 0.07 ? [0.2, 0.2, 0.04] : [0.075, 0.13, 0.026], light);
    g.kite({ at, dir: d, side: new V3(-sin(b), (r() - 0.5) * 0.6, cos(b)), len: (low ? 0.62 : 0.34) * (0.75 + r() * 0.5), wide: low ? 0.24 : 0.092, bend: 0.75, tint: c, tip: tone(c, 1.35), flex: [0.3, 0.65] });
  }
  if (!low) for (let i = 0; i < 46; i++) {
    const [p] = ends[floor(r() * ends.length)], b = r() * 6.3;
    g.ball(p.clone().add(new V3(cos(b) * 0.16, -0.06 - r() * 0.12, sin(b) * 0.16)), 0.02, [0.4, 0.46, 0.13], 0.4, 0.95, 0);
  }
  return g.build(low ? null : () => emblica(seed, true));
}

const BLADES = `
 vec2 tC=uTurfAt.xy; float W=uTurfAt.z, far=uTurfAt.w; vec2 p=mod(aSeed.xy*W-tC+.5*W,W)-.5*W+tC; float tA=aSeed.z*6.2832; mat2 tR=mat2(cos(tA),sin(tA),-sin(tA),cos(tA));
 p+=tR*position.xz; vec2 tU0=(p-uTurfB.xy)*uTurfB.zw+uTurfO; if(textureLod(uTurf,tU0,0.).w>1.12){ p=(floor(p*3.571)+.5)/3.571+tR*position.xz*.16; } vec2 tU=(p-uTurfB.xy)*uTurfB.zw+uTurfO; vec4 tM=textureLod(uTurf,tU,0.); float crop=smoothstep(1.12,1.3,tM.w);
 ${EDGY.replace(/LOD/g, "0.")}
 float dC=distance(p,cameraPosition.xz), tG=smoothstep(.42,.70,tM.z+edge-tM.y*.5)*smoothstep(-.5,-.05,tM.x+edge*.5)*step(0.,tU.x)*step(tU.x,1.)*step(0.,tU.y)*step(tU.y,1.)*(1.-smoothstep(.72,1.,distance(p,tC)/(.5*W)))*mix(1.,smoothstep(4.,7.,dC),far);
 float t=position.y, tall=smoothstep(.56,.82,a.b), hH=mix(tG*mix(.055,.13,aSeed.w)*color.z*(1.+1.5*tall)*(1.+.35*far),(.26+.16*aSeed.w)*(.8+.4*color.z)*(1.+.7*a.g)*step(aSeed.w,mix(.62,.85,far))*step(0.,tU.x)*step(tU.x,1.)*step(0.,tU.y)*step(tU.y,1.)*(1.-smoothstep(.72,1.,distance(p,tC)/(.5*W)))*mix(1.,smoothstep(4.,7.,dC),far),crop); vec2 tD=tR*color.xy, tS=vec2(-tD.y,tD.x);
 float gust=.35+.65*smoothstep(-.4,1.,sin(uTime*.37+dot(p,vec2(.12,.09)))); vec2 wind=vec2(sin(uTime*1.7+dot(p,vec2(.9,.6))),cos(uTime*1.4+dot(p,vec2(.7,1.1)))*.6)*gust*.35;
 vec2 tH=p-uHeroA.xz; float tZ=exp(-dot(tH,tH)*7.)*step(abs(uHeroA.y-tM.x-.4),1.2); wind+=normalize(tH+1e-4)*tZ*1.4; hH*=1.-.45*tZ;
 vec2 o=tD*color.w*t*t*hH*1.1+wind*t*t*hH+tS*uv.x*(mix(.0042,.007,far)+dC*mix(.0008,.0013,far))*(1.-t*t*.85)*step(.02,max(tG,crop));
 transformed=vec3(p.x+o.x,tM.x-.012+t*hH*(1.-.25*dot(wind,wind)),p.y+o.y)-modelMatrix[3].xyz;
 float dry=step(.93,fract(aSeed.w*37.+color.z*11.)); vec3 lo=vec3(.030,.048,.010), hi=mix(mix(vec3(.13,.185,.036),vec3(.25,.27,.065),a.g*.7+b.r*.4),vec3(.145,.245,.030),crop); dry*=1.-crop;
 vColor=vec4(mix(mix(lo,hi,t),vec3(.34,.27,.115)*(.4+.6*t),dry*.8)*(.72+.56*fract(aSeed.z*13.+color.z*7.)),1.);`;
function lawn(map, W, cells, blades, rows, far) {
  const r = rng(41 + cells), p = [], n = [], u = [], c = [], idx = [], seed = new Float32Array(cells * cells * 4), g = new THREE.InstancedBufferGeometry();
  for (let k = 0; k < blades; k++) {
    const a = r() * 6.283, d = sqrt(r()) * W / cells * 0.62, x = cos(a) * d, z = sin(a) * d, q = r() * 6.283, tint = [cos(q), sin(q), 0.6 + r() * 0.8, 0.3 + r() * 0.9], b = p.length / 3;
    for (let i = 0; i <= rows; i++) for (const s of i === rows ? [0] : [-1, 1]) {
      p.push(x, i / rows, z);
      n.push(0, 1, 0);
      u.push(s, FLAT + i / rows);
      c.push(...tint);
      if (i && s <= 0) i === rows ? idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2) : idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2 - 1, b + i * 2 + 1, b + i * 2);
    }
  }
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) seed.set([(i + r()) / cells, (j + r()) / cells, r(), r()], (j * cells + i) * 4);
  for (const [k, a, s] of [["position", p, 3], ["normal", n, 3], ["uv", u, 2], ["color", c, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4));
  g.setIndex(idx);
  g.instanceCount = cells * cells;
  g.boundingSphere = new THREE.Sphere(new V3(map.x0 + map.w / 2, 0, map.z0 + map.h / 2), 1e4);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), at = { value: new THREE.Vector4(0, 0, W, far) };
  m.name = "turf";
  m.defines = { ...m.defines, USE_UV: "" };
  patch(m, "plant", { shade: 0.3, vertPars: "attribute vec4 aSeed; uniform vec4 uTurfAt,uTurfB,uHeroA; uniform vec2 uTurfO; uniform sampler2D uTurf,uNoise; uniform float uTime;", vert: BLADES });
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (s, ren) => {
    f(s, ren);
    Object.assign(s.uniforms, { uVein: { value: 14 }, uTurfAt: at, ...map.uniforms });
  };
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  o.frustumCulled = false;
  return { o, at, W };
}
export const plot = (g, tint, nx, nz, dx = 0, dy = 0, dz = 0) => {
  const P = g.attributes.position, last = P.count - 1, x0 = P.getX(0) + dx, z0 = P.getZ(0) + dz;
  return { x0, z0, w: P.getX(last) + dx - x0, h: P.getZ(last) + dz - z0, nx, nz, at: (i) => [P.getY(i) + dy, tint[i * 3], tint[i * 3 + 1]], where: (i) => [P.getX(i) + dx, P.getZ(i) + dz] };
};
export function turf(map, own, bare = () => false) {
  const d = new Uint16Array(map.nx * map.nz * 4), half = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < map.nx * map.nz; i++) {
    const [y, path, green] = map.at(i);
    d.set([half(y), half(path), half(bare(...map.where(i)) ? 0 : green), half(1)], i * 4);
  }
  const t = new THREE.DataTexture(d, map.nx, map.nz, THREE.RGBAFormat, THREE.HalfFloatType);
  Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  map.uniforms = { uTurf: { value: t }, uTurfB: { value: new THREE.Vector4(map.x0, map.z0, (map.nx - 1) / map.w / map.nx, (map.nz - 1) / map.h / map.nz) }, uTurfO: { value: new THREE.Vector2(0.5 / map.nx, 0.5 / map.nz) } };
  const layers = [lawn(map, 15, 52, 6, 3, 0), lawn(map, 46, 92, 4, 1, 1)], look = new V3();
  for (const l of layers) if (own) l.o.material = own(l.o.material);
  return { meshes: layers.map((l) => l.o), at(cam) {
    cam.getWorldDirection(look);
    const k = Math.hypot(look.x, look.z) || 1, near = cam.position.x > map.x0 - 20 && cam.position.x < map.x0 + map.w + 20 && cam.position.z > map.z0 - 20 && cam.position.z < map.z0 + map.h + 20;
    for (const l of layers) {
      l.o.visible = near;
      l.at.value.x = cam.position.x + look.x / k * l.W * 0.36;
      l.at.value.y = cam.position.z + look.z / k * l.W * 0.36;
    }
  } };
}

export function meadow(n, step, own) {
  const w = n + 1, d = new Uint16Array(w * w * 4), half = THREE.DataUtils.toHalfFloat, t = new THREE.DataTexture(d, w, w, THREE.RGBAFormat, THREE.HalfFloatType), one = half(1);
  Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  const size = n * step, map = { x0: 0, z0: 0, w: size, h: size, uniforms: { uTurf: { value: t }, uTurfB: { value: new THREE.Vector4(0, 0, n / size / w, n / size / w) }, uTurfO: { value: new THREE.Vector2(0.5 / w, 0.5 / w) } } };
  const layers = [lawn(map, 15, 52, 6, 3, 0), lawn(map, 46, 92, 4, 1, 1)], look = new V3();
  for (const l of layers) own(l.o.material), l.o.geometry.boundingSphere.radius = 1e5;
  const grown = (x, z, r) => {
    const { x: a, y: b } = map.uniforms.uTurfB.value;
    for (let v = -1; v <= 1; v += 0.2) for (let u = -1; u <= 1; u += 0.2) {
      const i = Math.round((x + u * r - a) / step), j = Math.round((z + v * r - b) / step);
      if (i >= 0 && j >= 0 && i < w && j < w && d[(j * w + i) * 4 + 2]) return true;
    }
    return false;
  };
  return { meshes: layers.map((l) => l.o), lay(ring, bare) {
    const { m, h, c, x, z } = ring;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const k = (j + 1) * m + i + 1, q = (j * w + i) * 4, wet = c[k * 3 + 2];
      d[q] = half(h[k]);
      d[q + 1] = half(c[k * 3]);
      d[q + 2] = bare(x - size / 2 + i * step, z - size / 2 + j * step) ? 0 : half(wet > 0.1 ? 0 : c[k * 3 + 1]);
      d[q + 3] = wet > 0.1 ? half(1 + wet) : one;
    }
    t.needsUpdate = true;
    map.uniforms.uTurfB.value.x = x - size / 2;
    map.uniforms.uTurfB.value.y = z - size / 2;
  }, at(cam, on) {
    cam.getWorldDirection(look);
    const k = Math.hypot(look.x, look.z) || 1;
    for (const l of layers) {
      const x = l.at.value.x = cam.position.x + look.x / k * l.W * 0.36, z = l.at.value.y = cam.position.z + look.z / k * l.W * 0.36;
      l.o.visible = on && grown(x, z, l.W / 2);
    }
  } };
}
