import * as THREE from "three";
import { rng } from "./noise.js";
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const mat4 = (p, ry = 0, s = 1, rx = 0, rz = 0) => new M4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
const COL = { circles: [], boxes: [] };
class GB {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  add(geo, m, { tris, tint = [1, 1, 1] } = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, T = tris || geo.index.array, flip = m.determinant() < 0, nm = new THREE.Matrix3().getNormalMatrix(m), map = new Map(), v = new V3();
    const out = new Array(T.length);
    for (let k = 0; k < T.length; k++) {
      const s = T[k];
      let d = map.get(s);
      if (d === void 0) {
        d = this.p.length / 3;
        map.set(s, d);
        v.fromBufferAttribute(P, s).applyMatrix4(m);
        this.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, s).applyMatrix3(nm).normalize();
        this.n.push(v.x, v.y, v.z);
        this.u.push(U.getX(s), U.getY(s));
        this.c.push(tint[0], tint[1], tint[2]);
      }
      out[k] = d;
    }
    for (let k = 0; k < out.length; k += 3) flip ? this.i.push(out[k], out[k + 2], out[k + 1]) : this.i.push(out[k], out[k + 1], out[k + 2]);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}
function islands(geo) {
  const P = geo.attributes.position, I = geo.index.array, n = P.count, par = new Int32Array(n);
  for (let i = 0; i < n; i++) par[i] = i;
  const f = (x) => {
    while (par[x] !== x) {
      par[x] = par[par[x]];
      x = par[x];
    }
    return x;
  }, key = new Map();
  for (let i = 0; i < n; i++) {
    const k = Math.round(P.getX(i) * 5e3) + "_" + Math.round(P.getY(i) * 5e3) + "_" + Math.round(P.getZ(i) * 5e3);
    if (key.has(k)) par[f(i)] = f(key.get(k));
    else key.set(k, i);
  }
  for (let i = 0; i < I.length; i += 3) {
    par[f(I[i])] = f(I[i + 1]);
    par[f(I[i + 1])] = f(I[i + 2]);
  }
  const m = new Map();
  for (let i = 0; i < I.length; i++) {
    const r = f(I[i]);
    let b = m.get(r);
    if (!b) {
      b = { tris: [], min: new V3(1e9, 1e9, 1e9), max: new V3(-1e9, -1e9, -1e9) };
      m.set(r, b);
    }
    b.tris.push(I[i]);
    const v = new V3().fromBufferAttribute(P, I[i]);
    b.min.min(v);
    b.max.max(v);
  }
  return [...m.values()].map((b) => ({ ...b, size: b.max.clone().sub(b.min), mid: b.max.clone().add(b.min).multiplyScalar(0.5) }));
}
function flatten(root) {
  root.updateMatrixWorld(true);
  const by = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!by.has(o.material)) by.set(o.material, new GB());
    by.get(o.material).add(o.geometry, o.matrixWorld);
  });
  return [...by].map(([mat, gb]) => ({ mat, geo: gb.build() }));
}
class Pier {
  constructor(root) {
    this.sec = {};
    root.traverse((o) => {
      if (!o.isMesh) return;
      const key = (o.parent.name.startsWith("modular_wooden_pier_") ? o.parent.name : o.name).replace("modular_wooden_pier_", "").replace(/_\d$/, (s) => s);
      const isPole = o.material.name.endsWith("poles");
      if (isPole) this.poleMat = o.material;
      else this.plankMat = o.material;
      (this.sec[key] ??= {})[isPole ? "pole" : "plank"] = { geo: o.geometry, isl: islands(o.geometry) };
    });
    const poles = this.sec.poles.pole, s5 = this.sec.section_05.pole, s1 = this.sec.section_01.pole;
    this.stock = {};
    const reg = (name, src, isl, axis) => {
      this.stock[name] = { geo: src.geo, tris: isl.tris, isl, axis };
    };
    poles.isl.sort((a, b) => a.mid.z - b.mid.z || a.mid.x - b.mid.x).forEach((b, i) => reg("p" + i, poles, b, "y"));
    s5.isl.filter((b) => b.size.y > 5).forEach((b, i) => reg("tall" + i, s5, b, "y"));
    reg("beam", s5, s5.isl.find((b) => b.size.x > 2.5), "x");
    s1.isl.filter((b) => b.size.z > 3).forEach((b, i) => reg("sq" + i, s1, b, "z"));
    this.planks = this.sec.planks.plank;
  }
  pole(gb, name, a, b, r = 1, tint, roll = 0) {
    const s = this.stock[name], A = new V3(...a), B = new V3(...b), D = B.clone().sub(A), L = D.length();
    D.normalize();
    if (Math.abs(D.y) > 0.8) {
      const z = s.isl.size, w = s.axis === "y" ? (z.x + z.z) / 4 : s.axis === "x" ? (z.y + z.z) / 4 : (z.x + z.y) / 4;
      COL.circles.push({ x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, r: w * r, y0: Math.min(A.y, B.y), y1: Math.max(A.y, B.y) });
    }
    const X = new V3(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0).applyAxisAngle(D, roll).cross(D).normalize(), Z = X.clone().cross(D).normalize();
    const toY = s.axis === "y" ? new M4() : s.axis === "x" ? new M4().makeRotationZ(Math.PI / 2) : new M4().makeRotationX(-Math.PI / 2);
    const len = s.isl.size[s.axis];
    const basis = new M4().makeBasis(X.multiplyScalar(r), D.clone().multiplyScalar(L / len), Z.multiplyScalar(r));
    basis.setPosition(A.add(B).multiplyScalar(0.5));
    gb.add(s.geo, basis.multiply(toY).multiply(new M4().makeTranslation(-s.isl.mid.x, -s.isl.mid.y, -s.isl.mid.z)), { tris: s.tris, tint });
  }
  plank(gb, i, m, tint) {
    const b = this.planks.isl[i % this.planks.isl.length];
    gb.add(this.planks.geo, m.clone().multiply(new M4().makeTranslation(-b.mid.x, -b.max.y, -b.mid.z)), { tris: b.tris, tint });
  }
  section(gbP, gbT, gbW, name, z, { x = 0, y = 0, rot = 0, flip = false, seed = 1, loose = 1, posts = true, skip = [] } = {}) {
    const s = this.sec["section_0" + name], r = rng(seed * 97 + 13), M = new M4().makeTranslation(x, y - 2.645, z - (rot ? name === "1" ? 0.315 : 0.605 : 0)).multiply(new M4().makeRotationY(rot)).multiply(new M4().makeScale(flip ? -1 : 1, 1, 1)).multiply(new M4().makeTranslation(-0.98, 0, -1.4475));
    let k = 0;
    for (const b of s.plank.isl) {
      const deck = b.size.x > 1.8 && b.size.y < 0.2 && b.max.y > 2.55;
      if (!deck) {
        if (posts || b.max.y > 2.1) gbT.add(s.plank.geo, M, { tris: b.tris, tint: [0.7, 0.68, 0.66] });
        continue;
      }
      if (skip.includes(k++)) continue;
      const g = 0.62 + r() * 0.55, w = (r() - 0.5) * 0.12, T = new M4().makeTranslation(b.mid.x + (r() - 0.5) * 0.07 * loose, b.mid.y + (r() - 0.62) * 0.026 * loose, b.mid.z), Q = new M4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.085 * loose, (r() - 0.5) * 0.022 * loose, (r() - 0.5) * 0.016 * loose));
      gbP.add(s.plank.geo, M.clone().multiply(T).multiply(Q).multiply(new M4().makeTranslation(-b.mid.x, -b.mid.y, -b.mid.z)), { tris: b.tris, tint: [g + w, g, g - w] });
    }
    for (const b of s.pole.isl) {
      const post = b.size.y > 1.5;
      if (post && !posts) continue;
      if (post && b.min.z > 2.5) continue;
      if (post) {
        const c = b.mid.clone().applyMatrix4(M);
        COL.circles.push({ x: c.x, z: c.z, r: (b.size.x + b.size.z) / 4, y0: b.min.y + y - 2.645, y1: b.max.y + y - 2.645 });
      }
      gbW.add(s.pole.geo, M, { tris: b.tris, tint: [0.9, 0.88, 0.86] });
    }
  }
}
function rope(gb, pts, r = 0.018, tint = [1, 1, 1], closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => p.isVector3 ? p : new V3(...p)), closed), L = c.getLength(), g = new THREE.TubeGeometry(c, Math.max(6, Math.round(L / Math.max(0.03, r * 2.2, L / pts.length * 0.5))), r, 7, closed), U = g.attributes.uv, k = 1 / (27 * 6.283 * r);
  for (let i = 0; i < U.count; i++) U.setXY(i, 0.9605 + U.getY(i) * 0.034, U.getX(i) * L * k);
  gb.add(g, new M4(), { tint });
}
const sag = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n;
  return new V3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t);
});
const wrap = (c, r, turns, pitch, seed = 1) => {
  const q = rng(seed), n = Math.round(turns * 14);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = i / 14 * 6.283, w = r * (1 + (q() - 0.5) * 0.05);
    return new V3(c[0] + Math.cos(a) * w, c[1] + i / 14 * pitch + (q() - 0.5) * pitch * 0.25, c[2] + Math.sin(a) * w);
  });
};
function coil(gb, c, R, layers, r, seed, tint) {
  const q = rng(seed), P = [];
  for (let l = 0; l < layers; l++) {
    const turns = 4 - Math.floor(l / 2), n = turns * 18;
    for (let i = 0; i < n; i++) {
      const t = i / n, a = (l % 2 ? 1 - t : t) * turns * 6.283, rad = R - (l % 2 ? 1 - t : t) * turns * r * 2.15 - l % 3 * r * 0.6 + (q() - 0.5) * r * 0.9;
      P.push(new V3(c[0] + Math.cos(a) * rad, c[1] + r * (1 + l * 1.62) + (q() - 0.5) * r * 0.35, c[2] + Math.sin(a) * rad * 0.95));
    }
  }
  const e = P[0];
  P.unshift(new V3(e.x + 0.22, c[1] + r, e.z + 0.16), new V3(e.x + 0.1, c[1] + r, e.z + 0.04));
  rope(gb, P, r, tint);
}
function blade(gb, p, d, s, n, len, w, bend, tint, u0, v0, segs = 3, twist = 0) {
  const b = gb.p.length / 3, dl = len / segs, D = d.clone(), N = n.clone(), Sd = s.clone(), Q = new V3();
  let x = p.x, y = p.y, z = p.z;
  for (let k = 0; k <= segs; k++) {
    const t = k / segs, hw = w * 0.5 * (t < 0.15 ? 0.65 + t * 2.3 : t < 0.62 ? 1 : 1 - (t - 0.62) / 0.38 * 0.9), a = twist * t, c = Math.cos(a), e = Math.sin(a);
    N.copy(n).addScaledVector(D, -n.dot(D)).normalize();
    Q.copy(Sd).multiplyScalar(c).addScaledVector(N, e);
    const M = N.clone().multiplyScalar(c).addScaledVector(Sd, -e);
    for (let j = -1; j <= 1; j++) {
      const cr = j ? 0 : w * 0.25;
      gb.p.push(x + Q.x * hw * j + M.x * cr, y + Q.y * hw * j + M.y * cr, z + Q.z * hw * j + M.z * cr);
      gb.n.push(M.x + Q.x * j * 0.6, M.y + Q.y * j * 0.6, M.z + Q.z * j * 0.6);
      gb.u.push(u0 + j * w * 0.55, v0 - t * len * 0.6);
      const sh = 0.62 + 0.45 * t;
      gb.c.push(tint[0] * sh, tint[1] * sh, tint[2] * sh);
    }
    D.y -= bend / segs * (0.4 + t * 1.2);
    D.normalize();
    x += D.x * dl;
    y += D.y * dl;
    z += D.z * dl;
    if (k < segs) {
      const o = b + k * 3;
      gb.i.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5);
    }
  }
}
function litter(gb, n, area, y, seed) {
  const r = rng(seed), S = new V3();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = new V3(Math.cos(a), 0.02, Math.sin(a));
    S.set(-d.z, (r() - 0.5) * 0.3, d.x).normalize();
    const [x, z] = area(r);
    const g = 0.5 + r() * 0.9;
    blade(gb, new V3(x, y + 0.012 + r() * 8e-3, z), d, S, new V3(0, 1, 0), 0.04 + r() * r() * 0.2, r() < 0.7 ? 4e-3 + r() * 6e-3 : 0.014 + r() * 0.022, 0.05, [g * 1.25, g * 1.05, g * 0.75], r(), r(), 2, (r() - 0.5) * 0.6);
  }
}
function thatch(gb, gbBase, pier, gbPole, o) {
  const r = rng(o.seed), q = o.lod || 1, dx = o.eave[0] - o.ridge[0], dy = o.eave[1] - o.ridge[1], L = Math.hypot(dx, dy), d = new V3(dx / L, dy / L, 0), n = dx > 0 ? new V3(-d.y, d.x, 0) : new V3(d.y, -d.x, 0), at = (s, z, h = 0) => new V3(o.ridge[0] + d.x * s + n.x * h, o.ridge[1] + d.y * s + n.y * h, z), S = new V3(0, 0, 1), W = o.z1 - o.z0;
  const tone = () => {
    const k = r(), g = k < 0.13 ? 1.25 + r() * 0.7 : k > 0.72 ? 0.28 + r() * 0.25 : 0.5 + r() * 0.5, w = r();
    return [g * (1.1 + w * 0.14), g * (0.98 + w * 0.03), g * (0.8 - w * 0.12)];
  }, wide = (f) => r() < f ? 5e-3 + r() * 0.01 : 0.02 + r() * 0.03;
  const put = (s, z, h, len, w, bend, yaw, pitch, segs) => {
    const D = d.clone().addScaledVector(S, yaw).addScaledVector(n, pitch).normalize(), Sd = S.clone().addScaledVector(d, -yaw).addScaledVector(n, (r() - 0.5) * 1.1);
    Sd.addScaledVector(D, -Sd.dot(D)).normalize();
    const Nn = Sd.clone().cross(D).normalize();
    if (Nn.dot(n) < 0) Nn.negate();
    blade(gb, at(s, z, h), D, Sd, Nn, len, w, bend, tone(), r(), r(), segs, (r() - 0.5) * 2.2);
  };
  for (let s = 0.1; s < L - 0.15; s += 0.2) {
    const N = Math.round(W * 26 * q);
    for (let i = 0; i < N; i++) put(s + (r() - 0.5) * 0.08, o.z0 + r() * W, 0.015 + r() * 0.05, 0.42 + r() * 0.36, 0.034 + r() * 0.034, 0.05 + r() * 0.25, (r() - 0.5) * 0.42, 0.02 + r() * 0.07, 2);
  }
  for (let s = 0.05; s < L - 0.1; s += 0.2) for (let i = 0; i < W * 28 * q; i++) put(s + (r() - 0.5) * 0.06, o.z0 + r() * W, -0.012 - r() * 0.02, 0.24 + r() * 0.16, 0.03 + r() * 0.034, r() < 0.14 ? 0.8 + r() * 1.6 : 0.04, (r() - 0.5) * 0.3, -0.01 - r() * 0.04, 2);
  for (let i = 0; i < W * 210 * q; i++) {
    const u = r();
    put(L - 0.34 + r() * 0.34, o.z0 + r() * W, -0.03 + r() * 0.08, 0.16 + u * u * 0.34 + r() * 0.08, wide(0.45), 0.7 + r() * 2.4, (r() - 0.5) * 0.75, -0.1 + r() * 0.22, 4);
  }
  for (const zz of [o.z0, o.z1]) for (let i = 0; i < L * 90 * q; i++) {
    const s = r() * L, e = zz === o.z0 ? -1 : 1, D = d.clone().multiplyScalar(0.5 + r() * 0.5).addScaledVector(S, e * (0.2 + r() * 0.6)).normalize(), Sd = S.clone().addScaledVector(n, (r() - 0.5) * 1.2);
    Sd.addScaledVector(D, -Sd.dot(D)).normalize();
    blade(gb, at(s, zz - e * r() * 0.14, (r() - 0.5) * 0.07), D, Sd, Sd.clone().cross(D).normalize(), 0.12 + r() * 0.26, wide(0.4), 0.6 + r() * 1.8, tone(), r(), r(), 3, (r() - 0.5) * 2);
  }
  const pg = new THREE.PlaneGeometry(1, 1, 6, 10), P = pg.attributes.position, U = pg.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i) + 0.5, b = P.getY(i) + 0.5, v = at(b * (L - 0.06), o.z0 + a * W, 0.012 * Math.sin(i * 2.1));
    P.setXYZ(i, v.x, v.y, v.z);
    U.setXY(i, a * W * 0.5, -b * L * 0.5);
  }
  pg.computeVertexNormals();
  gbBase.add(pg, new M4(), { tint: [0.6, 0.54, 0.45] });
  for (let z = o.z0 + 0.18; z < o.z1; z += 0.78) {
    const a = at(-0.1, z, -0.115), b = at(L - 0.05, z + (r() - 0.5) * 0.06, -0.115);
    pier.pole(gbPole, "p" + Math.floor(r() * 3), a.toArray(), b.toArray(), 0.36 + r() * 0.06, [0.85, 0.78, 0.68], r() * 6);
  }
  for (let s = 0.2; s < L; s += 0.27) {
    const a = at(s, o.z0 - 0.05, -0.062), b = at(s + (r() - 0.5) * 0.04, o.z1 + 0.05, -0.062);
    pier.pole(gbPole, "p" + Math.floor(r() * 3), a.toArray(), b.toArray(), 0.13, [1, 0.9, 0.75], r() * 6);
  }
}
const SACKS = [[3, 0.46, 0.72, 0.034], [8, 0.5, 0.68, 0.036]];
function sack(seed, w, h, fill, settled) {
  const r = rng(seed), n = 17, m = 25, id = [new Int32Array(n * m), new Int32Array(n * m)], X = [], uv = [];
  let c = 0;
  for (let s = 0; s < 2; s++) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const edge = i === 0 || j === 0 || i === n - 1 || j === m - 1;
    if (s && edge) {
      id[1][j * n + i] = id[0][j * n + i];
      continue;
    }
    id[s][j * n + i] = c++;
    X.push((i / (n - 1) - 0.5) * w, 0.12 + (s ? -0.01 : 0.01) + (r() - 0.5) * 6e-3, (j / (m - 1) - 0.5) * h);
    uv.push(i / (n - 1) * w * 2.2, j / (m - 1) * h * 2.2);
  }
  const O = X.slice(), T = [], K = [];
  const A = (a, b, k = 1) => {
    K.push(a, b, Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 2] - X[b * 3 + 2]), k);
  };
  for (let s = 0; s < 2; s++) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = id[s][j * n + i];
    if (i < n - 1) A(a, id[s][j * n + i + 1]);
    if (j < m - 1) A(a, id[s][(j + 1) * n + i]);
    if (i < n - 1 && j < m - 1) {
      const b = id[s][j * n + i + 1], d = id[s][(j + 1) * n + i], e = id[s][(j + 1) * n + i + 1];
      A(a, e, 0.4);
      A(b, d, 0.4);
      s ? T.push(a, b, d, b, e, d) : T.push(a, d, b, b, d, e);
    }
    if (i < n - 2) A(a, id[s][j * n + i + 2], 0.12);
    if (j < m - 2) A(a, id[s][(j + 2) * n + i], 0.12);
  }
  const F = new Float32Array(c * 3);
  for (let it = 0; it < 260 && !settled; it++) {
    F.fill(0);
    let vol = 0;
    for (let k = 0; k < T.length; k += 3) {
      const a = T[k] * 3, b = T[k + 1] * 3, d = T[k + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[d] - X[a], vy = X[d + 1] - X[a + 1], vz = X[d + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      vol += (X[a] * nx + X[a + 1] * ny + X[a + 2] * nz) / 6;
      for (const q of [a, b, d]) {
        F[q] += nx;
        F[q + 1] += ny;
        F[q + 2] += nz;
      }
    }
    const pr = Math.max(0, Math.min(1.5, (fill - vol) / fill)) * 2.6;
    for (let i = 0; i < c * 3; i += 3) for (let k = 0; k < 3; k++) {
      const x = X[i + k], v = (x - O[i + k]) * 0.93;
      O[i + k] = x;
      X[i + k] = x + v + F[i + k] * pr - (k === 1 ? 42e-5 : 0);
    }
    for (let z = 0; z < 7; z++) {
      for (let k = 0; k < K.length; k += 4) {
        const a = K[k] * 3, b = K[k + 1] * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, e = (l - K[k + 2]) / l * 0.5 * (l > K[k + 2] ? K[k + 3] : K[k + 3] * 0.25);
        X[a] += dx * e;
        X[a + 1] += dy * e;
        X[a + 2] += dz * e;
        X[b] -= dx * e;
        X[b + 1] -= dy * e;
        X[b + 2] -= dz * e;
      }
      for (let i = 1; i < c * 3; i += 3) if (X[i] < 0) {
        X[i] = 0;
        X[i - 1] = O[i - 1] + (X[i - 1] - O[i - 1]) * 0.4;
        X[i + 1] = O[i + 1] + (X[i + 1] - O[i + 1]) * 0.4;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(settled ?? X, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(T);
  g.computeVertexNormals();
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(c * 3).fill(1), 3));
  return g;
}
function palm(gb, gbPole, base, top, seed, size = 1) {
  const r = rng(seed), B = new V3(...base), T = new V3(...top), mid = B.clone().lerp(T, 0.55);
  mid.x += (B.x - T.x) * 0.22;
  const c = new THREE.CatmullRomCurve3([B, mid, T]), stem = c.getSpacedPoints(6), g = new THREE.TubeGeometry(c, 26, 0.13 * size, 8), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const t = U.getX(i), q = c.getPointAt(t), k = (1.35 - 0.5 * t) * (1 + 0.06 * Math.sin(t * 150));
    P.setXYZ(i, q.x + (P.getX(i) - q.x) * k, q.y + (P.getY(i) - q.y) * k, q.z + (P.getZ(i) - q.z) * k);
    U.setXY(i, 0.862 + U.getY(i) * 0.1, 0.2 + t * 0.75);
  }
  g.computeVertexNormals();
  gbPole.add(g, new M4(), { tint: [0.8, 0.78, 0.74] });
  if (!gb) return stem;
  const up = new V3(0, 1, 0), n = 19;
  for (let i = 0; i < n; i++) {
    const age = i / (n - 1), a = i * 2.399 + r() * 0.3, e = 1.25 - age * 1.75 + (r() - 0.5) * 0.2, len = (2.7 + r() * 0.8) * size * (age < 0.15 ? 0.7 : 1), D = new V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), p = T.clone(), S = 30, pts = [];
    const dry = age > 0.88;
    for (let k = 0; k <= S; k++) {
      const t = k / S;
      pts.push(p.clone());
      const side = D.clone().cross(up).normalize(), nn = side.clone().cross(D).normalize();
      if (k > 2) for (const s of [-1, 1]) {
        const L = size * (0.22 + 0.72 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86))) * (0.85 + r() * 0.3), d = D.clone().multiplyScalar(0.62 + t * 0.5).addScaledVector(side, s).addScaledVector(nn, 0.12 - age * 0.3 + (r() - 0.5) * 0.16).normalize(), sd = D.clone().addScaledVector(d, -D.dot(d)).normalize(), gg = (0.7 + r() * 0.6) * (dry ? 0.9 : 1), tn = dry ? [gg * 1.3, gg, gg * 0.6] : [gg * 0.72, gg * 0.98, gg * 0.42];
        for (let q = 0; q < 2; q++) blade(gb, p.clone().addScaledVector(D, q * len / S * 0.5), d, sd, sd.clone().cross(d).normalize(), L, 0.036 * size, 0.7 + r() * 0.9, tn, r(), r(), 3, (r() - 0.5) * 0.8);
      }
      p.addScaledVector(D, len / S);
      D.y -= (0.03 + t * 0.055) * (1 + age * 0.5);
      D.normalize();
    }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.02 * size, 4), tu = tg.attributes.uv;
    for (let k = 0; k < tu.count; k++) tu.setXY(k, tu.getY(k) * 0.05, tu.getX(k));
    gb.add(tg, new M4(), { tint: [0.8, 0.85, 0.5] });
  }
  return stem;
}
export {
  COL,
  GB,
  Pier,
  SACKS,
  blade,
  coil,
  flatten,
  islands,
  litter,
  mat4,
  palm,
  rope,
  sack,
  sag,
  thatch,
  wrap
};
