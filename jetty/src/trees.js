import * as THREE from "three";
import { aim, blend, coconut, mix, Sprout, tone } from "./plants.js";
const V3 = THREE.Vector3, { sin, cos, min, max, floor, asin } = Math, UP = new V3(0, 1, 0);

function crown(g, lumps, n, { len, wide, tint, young = 0.08, flex = [0.3, 0.6] }) {
  const { r } = g, lo = min(...lumps.map((l) => l.c.y - l.k * l.y)), hi = max(...lumps.map((l) => l.c.y + l.k * l.y)), area = lumps.map((l) => l.k ** 2), sum = area.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    let q = r() * sum, k = 0;
    while (k < lumps.length - 1 && q > area[k]) q -= area[k++];
    const l = lumps[k], a = r() * 6.283, u = aim(a, asin(mix(-0.62, 1, r()))), p = u.clone().multiply(new V3(l.k, l.k * l.y, l.k)).add(l.c);
    if (lumps.some((o) => o !== l && ((p.x - o.c.x) / o.k) ** 2 + ((p.y - o.c.y) / (o.k * o.y)) ** 2 + ((p.z - o.c.z) / o.k) ** 2 < 0.7)) continue;
    const t = r() * 6.283, d = u.clone().multiplyScalar(0.55).add(new V3(cos(t), -0.15 + r() * 0.5, sin(t))).normalize(), light = mix(0.42, 1.12, min(1, max(0, (p.y - lo) / (hi - lo)))) * (0.72 + r() * 0.56), c = tone(r() < young ? blend(tint, [0.17, 0.17, 0.035], 0.7) : tint, light);
    g.kite({ at: p.addScaledVector(u, -len * (0.25 + r() * 0.5)), dir: d, len: len * (0.75 + r() * 0.5), wide: wide * (0.8 + r() * 0.4), bend: 0.7, tint: c, tip: tone(c, 1.28), flex, puff: u });
  }
}
function timber({ seed, low, tall, rad, lumps, leaves, len, wide, tint, bark, butt = 0, vines = 0, wood = 7 }, again) {
  const g = new Sprout(seed), { r } = g, top = new V3((r() - 0.5) * tall * 0.05, tall, (r() - 0.5) * tall * 0.05), k = low ? 0.4 : 1;
  const blobs = lumps.map(([d, y, s, flat = 0.72], i) => {
    const a = i * 2.4 + r() * 0.7;
    return { c: new V3(top.x + cos(a) * d, y, top.z + sin(a) * d), k: s * (0.88 + r() * 0.24), y: flat };
  });
  g.tube([new V3(0, -0.5, 0), new V3(top.x * 0.3, tall * 0.4, top.z * 0.2), top], (t) => rad * (1.12 - 0.5 * t) * (1 + (butt ? 0.5 : 0.35) * max(0, 0.08 - t) / 0.08), low ? 5 : wood + 3, (t) => tone(bark, 0.75 + 0.4 * r()), [0, 0.03], low ? 1 : 5);
  for (let i = 0; i < butt; i++) {
    const a = i / butt * 6.283 + r() * 0.5, o = new V3(cos(a), 0, sin(a)), s = new V3(-sin(a), 0, cos(a)), out = rad * (2.6 + r() * 1.4), up = rad * (4.5 + r() * 3);
    for (const e of [-1, 1]) {
      const n = s.clone().multiplyScalar(e), w = rad * 0.11, q = [o.clone().multiplyScalar(rad * 0.6).setY(up), o.clone().multiplyScalar(out).setY(-0.35), o.clone().multiplyScalar(rad * 0.5).setY(-0.35), o.clone().multiplyScalar(rad * 1.35).setY(up * 0.36)].map((p, j) => g.dot(p.addScaledVector(n, w * (j === 1 ? 0.5 : 1)), n, 0, 30, tone(bark, 0.7 + 0.25 * r()), 0));
      e > 0 ? g.i.push(q[0], q[2], q[3], q[3], q[2], q[1]) : g.i.push(q[0], q[3], q[2], q[3], q[1], q[2]);
    }
  }
  for (const b of blobs) {
    const from = top.clone().multiplyScalar(0.62 + r() * 0.24).setY(max(tall * 0.45, b.c.y - b.k * 1.5 - r() * tall * 0.05)), m = from.clone().lerp(b.c, 0.5).add(new V3(0, -b.k * 0.14, 0));
    g.tube([from, m, b.c], [rad * 0.42, rad * 0.12], low ? 3 : 6, tone(bark, 0.85), [0.02, 0.25], low ? 1 : 3);
  }
  if (!low) for (let i = 0; i < vines; i++) {
    const b = blobs[floor(r() * blobs.length)], a = r() * 6.3, p = b.c.clone().add(new V3(cos(a) * b.k * 0.75, -b.k * 0.3, sin(a) * b.k * 0.75)), h = p.y * (0.45 + r() * 0.5);
    g.tube([p, p.clone().add(new V3(0.12, -h * 0.5, 0.1)), p.clone().add(new V3(r() * 0.4 - 0.2, -h, r() * 0.4 - 0.2))], [0.02, 0.013], 4, [0.09, 0.08, 0.04], [0.25, 0.6], 4);
  }
  const grow = low ? 1.55 : 1;
  crown(g, blobs, floor(leaves * k), { len: len * grow, wide: wide * grow, tint });
  return g.build(low ? null : again);
}

export function nyiur(seed, tall, lean, low = false) {
  const a = seed * 1.7, top = new V3(cos(a) * lean, tall, sin(a) * lean), line = [new V3(0, -0.5, 0), new V3(top.x * 0.1, tall * 0.33, top.z * 0.1), new V3(top.x * 0.45, tall * 0.7, top.z * 0.45), top], g = coconut(top, seed, 1.12, low, line);
  g.userData.line = line;
  return g;
}
export function nipah(seed, low = false) {
  const g = new Sprout(seed), { r } = g, n = low ? 7 : 11;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.4, len = 3.6 + r() * 2, D = aim(a, 1.28 - i / n * 0.62), P = new V3(cos(a) * 0.22, -0.4, sin(a) * 0.22), S = low ? 8 : 18, pts = [];
    for (let k = 0; k <= S; k++) {
      const t = k / S, side = D.clone().cross(UP).normalize(), up = side.clone().cross(D).normalize();
      if (k % (low ? 4 : 3) === 0 || k === S) pts.push(P.clone());
      if (t > 0.2) for (const s of [-1, 1]) {
        const out = D.clone().multiplyScalar(0.75).addScaledVector(side, s).addScaledVector(up, 0.35).normalize(), c = tone([0.062, 0.115, 0.022], 0.7 + r() * 0.6);
        g.kite({ at: P, dir: out, side: D.clone().multiplyScalar(s), len: (0.95 - 0.5 * t) * (0.85 + r() * 0.3), wide: low ? 0.3 : 0.13, bend: 0.5, tint: c, tip: tone(c, 1.35), flex: [0.2 + t * 0.4, 0.35 + t * 0.5] });
      }
      P.addScaledVector(D, len / S);
      D.y -= 0.05 * 18 / S * (0.4 + t);
      D.normalize();
    }
    g.tube(pts, (t) => 0.05 * (1 - t * 0.85), 3, [0.16, 0.17, 0.06], [0.05, 0.8], 1);
  }
  return g.build(low ? null : () => nipah(seed, true));
}
export function buluh(seed, low = false) {
  const g = new Sprout(seed), { r } = g, n = low ? 9 : 17;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), d = 0.15 + r() * 0.75, h = 6.2 + r() * 3.4, out = 0.9 + r() * 2.2, o = new V3(cos(a), 0, sin(a)), pts = [0, 0.4, 0.72, 0.92, 1].map((t) => o.clone().multiplyScalar(d + out * t ** 2.6).setY(t < 1 ? h * t - 0.3 * (t === 0) : h * 0.985)), curve = new THREE.CatmullRomCurve3(pts);
    g.tube(pts, (t) => 0.045 * (1 - t * 0.75), low ? 3 : 5, (t) => tone([0.16, 0.2, 0.055], 0.8 + 0.35 * +(sin(t * 60) > 0.86)), [0, 0.55], low ? 1 : 5);
    for (let k = 0; k < (low ? 15 : 44); k++) {
      const t = 0.32 + 0.68 * r(), p = curve.getPointAt(t), b = r() * 6.3, c = tone([0.095, 0.155, 0.03], 0.65 + r() * 0.7), sz = low ? 2.1 : 1;
      p.add(new V3(cos(b) * 0.4 * r(), r() * 0.3 - 0.15, sin(b) * 0.4 * r()));
      g.kite({ at: p, dir: aim(b, -0.25 - r() * 0.5), len: (0.42 + r() * 0.3) * sz ** 0.8, wide: 0.075 * sz ** 1.4, bend: 0.7, tint: c, tip: tone(c, 1.3), flex: [0.4, 0.8], puff: aim(b, 0.6) });
    }
  }
  return g.build(low ? null : () => buluh(seed, true));
}
export function rimba(seed, low = false) {
  const h = 10.5 + (seed % 3) * 1.6;
  return timber({ seed, low, tall: h, rad: 0.3, lumps: [[0, h + 1.9, 2.9], [2.1, h + 0.4, 2.5], [2.5, h - 0.3, 2.2], [2.2, h + 0.9, 2.3], [2.7, h - 1.3, 1.9], [2.4, h - 2.2, 1.7]], leaves: 1700, len: 0.95, wide: 0.42, tint: seed % 2 ? [0.052, 0.098, 0.018] : [0.062, 0.105, 0.028], bark: [0.135, 0.115, 0.085], vines: 5 }, () => rimba(seed, true));
}
export function tualang(seed, low = false) {
  const h = 21 + (seed % 2) * 3;
  return timber({ seed, low, tall: h, rad: 0.62, lumps: [[0, h + 2.8, 4.1, 0.55], [3.8, h + 1.4, 3.5, 0.55], [4.3, h + 0.5, 3.3, 0.55], [3.9, h + 1.8, 3.2, 0.55], [4.6, h - 0.8, 2.8, 0.55]], leaves: 2000, len: 1.35, wide: 0.58, tint: [0.055, 0.1, 0.024], bark: [0.2, 0.185, 0.16], butt: 6, vines: 4, wood: 9 }, () => tualang(seed, true));
}
export function dusun(seed, low = false) {
  const h = 2.6 + (seed % 3) * 0.3;
  return timber({ seed, low, tall: h, rad: 0.2, lumps: [[0, h + 2.3, 1.9, 0.85], [1.4, h + 1.2, 1.7, 0.85], [1.6, h + 0.9, 1.6, 0.85], [1.4, h + 1.5, 1.6, 0.85], [1.6, h + 0.5, 1.4, 0.8]], leaves: 1700, len: 0.52, wide: 0.2, tint: [[0.042, 0.092, 0.017], [0.06, 0.11, 0.02], [0.05, 0.088, 0.024]][seed % 3], bark: [0.15, 0.12, 0.085] }, () => dusun(seed, true));
}
