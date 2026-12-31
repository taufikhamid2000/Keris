import * as THREE from "three";
import { air } from "./hours.js";
import { soil } from "./land.js";
import { BED, beyond, cover, EAST, height, MAP, mapped, mix, murk, noise, outside, RIVER, ss, WATER } from "./map.js";
import { meadow } from "./plants.js";
import { patch } from "./shading.js";
import { sea as ocean } from "./sea.js";
import { lightFar, REACH, solids } from "./stage.js";
const { abs, floor, hypot, max, min, round, sqrt } = Math;
const NEAR = { n: 160, s: 1, snap: 8, move: 18 }, MID = { n: 152, s: 4, snap: 32, move: 48 }, LAST = 1104, OUT = 9;
const DAY = { day: 3400, sunset: 3400, morning: 900 };

function quarters(g, mat) {
  const all = new THREE.Group();
  all.userData.parts = [0, 1, 2, 3].map(() => {
    const q = new THREE.BufferGeometry();
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    q.setIndex(g.index);
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    const o = new THREE.Mesh(q, mat);
    o.receiveShadow = true;
    all.add(o);
    return q;
  });
  all.geometry = g;
  return all;
}
function share(o, n, cell, tall) {
  const I = o.geometry.index, h = n >> 1;
  let t = 0;
  o.userData.parts.forEach((q, k) => {
    const from = t, i0 = k & 1 ? h : 0, j0 = k & 2 ? h : 0, i1 = k & 1 ? n : h, j1 = k & 2 ? n : h, box = new THREE.Box3();
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const c = cell(i, j, box);
      if (c) for (const v of c) I.array[t++] = v;
    }
    q.setDrawRange(from, t - from);
    box.getBoundingSphere(q.boundingSphere);
    q.boundingSphere.radius = box.isEmpty() ? 0 : q.boundingSphere.radius + tall;
    o.children[k].visible = t > from;
  });
  I.needsUpdate = true;
}

class Ring {
  constructor({ n, s, snap, move }, mat, fine) {
    Object.assign(this, { n, s, snap, move, fine, m: n + 3, x: 0, z: 0, ready: false, job: null, rect: null });
    const v = (n + 1) ** 2, g = new THREE.BufferGeometry();
    this.h = new Float32Array(this.m ** 2);
    this.c = new Float32Array(this.m ** 2 * 3);
    this.w = new Float32Array(this.m ** 2);
    for (const k of ["position", "normal", "color"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(n * n * 6), 1).setUsage(THREE.DynamicDrawUsage));
    this.o = quarters(g, mat);
  }
  want(x, z) {
    const { snap, move, job } = this, a = job ?? this;
    if ((this.ready || job) && max(abs(x - a.x), abs(z - a.z)) < move) return;
    const to = { x: round(x / snap) * snap, z: round(z / snap) * snap, j: 0, h: new Float32Array(this.m ** 2), c: new Float32Array(this.m ** 2 * 3), w: new Float32Array(this.m ** 2) };
    if (!job || max(abs(x - job.x), abs(z - job.z)) > move * 2.2) this.job = to;
  }
  work(until) {
    const { m, s, n, job, fine } = this;
    if (!job) return false;
    const dx = (job.x - this.x) / s, dz = (job.z - this.z) / s, x0 = job.x - n * s / 2 - s, z0 = job.z - n * s / 2 - s;
    while (job.j < m) {
      const j = job.j++, z = z0 + j * s, J = j + dz;
      for (let i = 0; i < m; i++) {
        const k = j * m + i, I = i + dx;
        if (this.ready && I >= 0 && I < m && J >= 0 && J < m) {
          const q = J * m + I;
          job.h[k] = this.h[q];
          job.w[k] = this.w[q];
          for (let e = 0; e < 3; e++) job.c[k * 3 + e] = this.c[q * 3 + e];
          continue;
        }
        const x = x0 + i * s, y = job.h[k] = height(x, z, fine);
        if (y < WATER + 0.4) job.w[k] = murk(x, z);
        if (y < WATER - 0.6) continue;
        const [path, wet, wood] = cover(x, z);
        job.c.set([path, max(0.2, (0.86 + 0.16 * noise(x * 0.05, z * 0.05)) * (1 - path * 0.78) * (1 - wood * 0.36)), wet > 0 ? wet : 0.1 * wood], k * 3);
      }
      if (performance.now() > until) return false;
    }
    Object.assign(this, { x: job.x, z: job.z, h: job.h, c: job.c, w: job.w, job: null, ready: true });
    this.rect = [job.x - n * s / 2, job.x + n * s / 2, job.z - n * s / 2, job.z + n * s / 2];
    return true;
  }
  at(x, z) {
    const { m, s, n, h } = this, u = (x - this.x) / s + n / 2 + 1, v = (z - this.z) / s + n / 2 + 1, i = min(m - 2, max(0, floor(u))), j = min(m - 2, max(0, floor(v))), a = u - i, b = v - j, k = j * m + i;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + m] - h[k]) * b : h[k + m + 1] + (h[k + m] - h[k + m + 1]) * (1 - a) + (h[k + 1] - h[k + m + 1]) * (1 - b);
  }
  chart(to, i) {
    const { n, s, m, h, w } = this;
    to.chart(i, n + 1, this.x - n * s / 2, this.z - n * s / 2, s, (k, j) => h[(j + 1) * m + k + 1], (k, j) => w[(j + 1) * m + k + 1]);
  }
  covers(x, z) {
    const r = this.rect;
    return !!r && x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3];
  }
  shape(outer) {
    const { m, n, s, h, c, o } = this, P = o.geometry.attributes.position, N = o.geometry.attributes.normal, C = o.geometry.attributes.color, x0 = this.x - n * s / 2, z0 = this.z - n * s / 2;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const k = (j + 1) * m + i + 1, q = (j * (n + 1) + i) * 3, x = x0 + i * s, z = z0 + j * s, edge = outer && (!i || !j || i === n || j === n), a = (h[k - 1] - h[k + 1]) / (2 * s), b = (h[k - m] - h[k + m]) / (2 * s), l = 1 / sqrt(a * a + b * b + 1);
      P.array[q] = x;
      P.array[q + 1] = (edge ? outer.at(x, z) : h[k]) - 0.07 * (beyond(x, z) < 1);
      P.array[q + 2] = z;
      N.array[q] = a * l;
      N.array[q + 1] = l;
      N.array[q + 2] = b * l;
      for (let e = 0; e < 3; e++) C.array[q + e] = c[k * 3 + e];
    }
    P.needsUpdate = N.needsUpdate = C.needsUpdate = true;
  }
  cut(hole, home) {
    const { m, n, s, h, o } = this, x0 = this.x - n * s / 2, z0 = this.z - n * s / 2, w = n + 1, keep = s * 1.45, v = new THREE.Vector3();
    share(o, n, (i, j, box) => {
      const x = x0 + (i + 0.5) * s, z = z0 + (j + 0.5) * s, k = (j + 1) * m + i + 1;
      if (hole && x > hole[0] && x < hole[1] && z > hole[2] && z < hole[3]) return null;
      if (max(h[k], h[k + 1], h[k + m], h[k + m + 1]) < BED + 0.3) return null;
      if (home && beyond(x, z) < -keep) return null;
      const a = j * w + i, b = a + w;
      box.expandByPoint(v.set(x, h[k], z));
      return [a, b, a + 1, a + 1, b, b + 1];
    }, s * 2);
  }
}

function far(mat) {
  const s = 16, half = LAST / s, axis = [];
  let step = s, e = LAST;
  for (let i = -half; i <= half; i++) axis.push(i * s);
  for (let i = 0; i < OUT; i++) {
    step *= 1.55;
    e += step;
    axis.push(e);
    axis.unshift(-e);
  }
  const w = axis.length, X = axis, Z = axis.map((v) => v - 416), g = new THREE.BufferGeometry(), v = w * w, P = new Float32Array(v * 3), C = new Float32Array(v * 3), N = new Float32Array(v * 3), H = new Float32Array(v);
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array((w - 1) ** 2 * 6), 1).setUsage(THREE.DynamicDrawUsage));
  const o = quarters(g, mat);
  let j = 0;
  const line = (a, x) => {
    let i = 0;
    while (i < w - 2 && a[i + 1] < x) i++;
    return i;
  };
  return { o, ready: false, work(until) {
    while (j < w) {
      const z = Z[j];
      for (let i = 0; i < w; i++) {
        const x = X[i], k = j * w + i, off = max(0, abs(x) - LAST, MAP.z0 - 24 - z), y = height(x, z, false);
        H[k] = off > 0 ? y + min(1, off / 900) * 190 * ss(MAP.z1 - 700, MAP.z1 - 1700, z) * (0.6 + 0.4 * noise(x * 0.0016, z * 0.0016)) : y;
        P.set([x, H[k], z], k * 3);
        if (y < WATER - 1) continue;
        const [path, wet, wood] = off > 0 ? [0, 0, 1] : cover(x, z);
        C.set([path * 0.6, 0.9 + 0.12 * noise(x * 0.05, z * 0.05), wet > 0 ? wet : 0.1 * wood], k * 3);
      }
      j++;
      if (performance.now() > until) return false;
    }
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, l = k - (i > 0), r = k + (i < w - 1), u = k - w * (j > 0), d = k + w * (j < w - 1), a = (H[l] - H[r]) / (P[r * 3] - P[l * 3]), b = (H[u] - H[d]) / (P[d * 3 + 2] - P[u * 3 + 2]), q = 1 / sqrt(a * a + b * b + 1);
      N.set([a * q, q, b * q], k * 3);
    }
    this.ready = true;
    return true;
  }, at(x, z) {
    const i = line(X, x), j = line(Z, z), a = (x - X[i]) / (X[i + 1] - X[i]), b = (z - Z[j]) / (Z[j + 1] - Z[j]), k = j * w + i;
    return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + w] - H[k]) * b : H[k + w + 1] + (H[k + w] - H[k + w + 1]) * (1 - a) + (H[k + 1] - H[k + w + 1]) * (1 - b);
  }, chart(to) {
    to.chart(2, half * 2 + 1, -LAST, -LAST - 416, s, (k, j) => H[(j + OUT) * w + k + OUT], (k, j) => murk(k * s - LAST, j * s - LAST - 416));
  }, cut(hole, home) {
    const v = new THREE.Vector3();
    share(o, w - 1, (i, j, box) => {
      const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2, k = j * w + i;
      if (hole && x > hole[0] && x < hole[1] && z > hole[2] && z < hole[3]) return null;
      if (max(H[k], H[k + 1], H[k + w], H[k + w + 1]) < BED + 0.3) return null;
      if (home && beyond(x, z) < -23) return null;
      box.expandByPoint(v.set(X[i], H[k], Z[j])).expandByPoint(v.set(X[i + 1], H[k + w + 1], Z[j + 1]));
      return [k, k + w, k + 1, k + 1, k + w, k + w + 1];
    }, 20);
  } };
}

function stream(mat) {
  const p = [], c = [], n = [], idx = [], N = RIVER.n - 1, W = 6;
  for (let i = 0; i <= N; i++) {
    const [x, z, a] = RIVER.spot(i), w = RIVER.p[i * 3 + 2] + 5, sx = Math.cos(a), sz = -Math.sin(a), sea = ss(-70, 46, z);
    for (let k = 0; k <= W; k++) {
      const u = k / W * 2 - 1;
      p.push(x + sx * u * w, WATER + 0.02, z + sz * u * w);
      n.push(0, 1, 0);
      c.push(max(sea, ss(-34, -8, z) * ss(0.45, 1, abs(u))), 0, 0);
      if (i && k) {
        const o = i * (W + 1) + k;
        idx.push(o - W - 2, o - 1, o - W - 1, o - W - 1, o - 1, o);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a] of [["position", p], ["normal", n], ["color", c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  g.setIndex(idx);
  const o = new THREE.Mesh(g, mat);
  o.receiveShadow = true;
  return o;
}

export async function loadCountry({ S, world }) {
  const haze = { value: 1 }, own = (m) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      f(s, r);
      s.uniforms.uFogK = haze;
    };
    return m;
  };
  const earth = own(soil(patch)), group = new THREE.Group(), near = new Ring(NEAR, earth, true), mid = new Ring(MID, earth, false), last = far(earth), grass = meadow(NEAR.n, NEAR.s, own);
  const river = stream(own(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.01, 0.017, 0.019), roughness: 0.2, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 }), "river", { mirror: S.waterMirror, shade: 0.5 })));
  group.add(near.o, mid.o, last.o, river, ...grass.meshes);
  group.visible = false;
  group.userData.own = true;
  const floor = { x0: MAP.x0, x1: EAST.x, z0: MAP.z0, z1: MAP.z1, y: 1, country: true, at: (x, z) => {
    if (beyond(x, z) < -0.5 || !mapped(x, z)) return -Infinity;
    const y = near.covers(x, z) ? near.at(x, z) : height(x, z, true);
    return y < BED + 0.25 ? -Infinity : y;
  } };
  world.floors.push(floor);
  world.away = 0;
  const dress = (m) => {
    const c = m.clone();
    c.onBeforeCompile = m.onBeforeCompile;
    c.customProgramCacheKey = m.customProgramCacheKey;
    c.defines = { ...m.defines };
    return own(c);
  };
  const solid = solids(world);
  S.land = { haze, own, dress, solid, shown: () => group.visible };
  const sea = ocean(S, river);
  S.hideInDeck.push(group);
  S.hideInWater.push(river, ...grass.meshes);
  S.fogs ??= [];
  let home = true, charted = false, moved = { near: false, mid: false };
  const bare = (x, z) => beyond(x, z) < 0.6;
  const settle = () => {
    const a = near.rect, b = mid.rect, inside = !!a && !!b && a[0] >= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] <= b[3];
    near.o.visible = inside;
    if (inside && moved.near) near.shape(mid), near.cut(null, true), grass.lay(near, bare), near.chart(sea, 0);
    if (b && moved.mid) mid.shape(last), mid.chart(sea, 1);
    if (b) mid.cut(inside ? a : null, true);
    if (b && moved.mid || moved.home) last.cut(b, home);
    if (!charted) charted = true, last.chart(sea);
    moved = { near: moved.near && !inside, mid: false };
  };
  const build = (x, z, ms) => {
    const until = performance.now() + ms;
    if (!last.ready && !last.work(until)) return false;
    let done = false;
    if (!near.job || !mid.ready) {
      mid.want(x, z);
      if (mid.work(until)) done = moved.mid = true;
      if (mid.job && (!mid.ready || performance.now() > until)) return done;
    }
    near.want(x, z);
    if (near.work(until)) done = moved.near = true;
    return done;
  };
  return {
    groups: [group],
    see: [sea.o, ...last.o.children, ...mid.o.children, river, ...grass.meshes],
    country: { group, near, mid, last, river, floor, haze, own, fill(x, z) {
      while (!near.ready || near.job || mid.job || hypot(x - near.x, z - near.z) > 40) if (build(x, z, 50)) settle();
    } },
    update(hero, cam, dt) {
      const p = cam.position, out = outside(hero.x, hero.z), far = DAY[air.name] ?? (out > 0 ? 420 : 220), on = air.clear > 0 || p.x < -46 || p.x > 34 || p.z < -146;
      world.away = ss(0, 34, out);
      const done = build(p.x, p.z, near.ready && hypot(p.x - near.x, p.z - near.z) > NEAR.n * 0.32 ? 14 : 3), wasHome = home;
      home = beyond(p.x, p.z) < 330;
      if (home !== wasHome) moved.home = true;
      if (done || moved.home) settle();
      group.visible = on && near.ready && mid.ready;
      if (cam.far !== far) {
        cam.far = far;
        cam.updateProjectionMatrix();
      }
      const wide = air.clear > 0 || out > 0 && (p.z < -20 || abs(p.x) > 60);
      sea.step(p, wide && group.visible, out);
      const k = min(1, max(0, (-1 - p.z) / 11));
      haze.value = air.clear ? 1 : mix(1 + 6 * (1 - k) ** 2, 0.4, world.away);
      if (!air.clear && world.away > 0) for (const f of S.fogs) f.value = mix(f.value, 0.4, world.away);
      grass.at(cam, group.visible);
      solid.update(hero);
      lightFar();
      REACH.value = air.clear ? 5000 : air.name === "morning" ? 700 : 170;
      const dome = S.noPre[0];
      if (world.away > 0 || air.clear) dome.position.set(p.x, 0, p.z);
    }
  };
}
