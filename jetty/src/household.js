import * as THREE from "three";
import { air } from "./hours.js";
import { GB, blade, mat4, rope, sag } from "./kit.js";
import { rng } from "./noise.js";
import { G, patch } from "./shading.js";
import { LAMPS } from "./scene.js";
import { landscape } from "./land.js";
import { box, dot, face, lathe, palmTree, strip } from "./istana.js";
import { hens } from "./hens.js";
import { loadHero } from "./hero.js";
import { devout } from "./devout.js";
import { reacting } from "./poses.js";
import { DAY, FOLK, NODES, SPOTS, route } from "./chores.js";
import { CARRY, WORK, walks } from "./labour.js";
import { sentries } from "./sentry.js";
import { fronds, hoop, wedge } from "./shapes.js";
import { say } from "./words.js";
const { min, max, abs, sin, cos, hypot, atan2, round, PI } = Math, V3 = THREE.Vector3, M4 = THREE.Matrix4, WHITE = new THREE.Color(1, 1, 1);
const TOP = 6.8, YARD = { x0: -53.6, x1: 19, z0: -185, z1: -140 };
const DARK = [0.5, 0.4, 0.33], POST = [0.66, 0.5, 0.4], PLANK = [0.9, 0.72, 0.56], MAT = [0.42, 0.31, 0.15], CLAY = [0.3, 0.17, 0.1], STONE = [0.2, 0.19, 0.17], ONE = [1, 1, 1];
const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}, mix = (a, b, t) => a + (b - a) * t;
const HOMES = {
  kitchen: { x0: -27, x1: -17, z0: -172, z1: -166, f: 0, h: 2.75, rise: 2.5 },
  meals: { x0: -42, x1: -32, z0: -178, z1: -171.5, f: 0.5, h: 2.5, rise: 2.5 },
  women: { x0: -14, x1: -4, z0: -180, z1: -173.5, f: 0.9, h: 2.45, rise: 2.7, door: -9 },
  men: { x0: 5, x1: 14, z0: -178, z1: -171.5, f: 0.9, h: 2.45, rise: 2.6, door: 9.5 },
  store: { x0: -52.2, x1: -47.2, z0: -182, z1: -177.5, f: 0.9, h: 2.1, rise: 2, door: -49.7 },
  loom: { x0: -51, x1: -46, z0: -168, z1: -164, f: 0.16, h: 2.35, rise: 1.7 }
};
const BEDS = [...[-12.9, -11, -7, -5.1].map((x) => [x, -178.5]), ...[6.1, 8, 11, 12.9].map((x) => [x, -176.5])];
const FIRES = [[-24.5, -170.1], [-22, -170.1], [-19.5, -170.1]], TRAYS = [[-39.2, -174.8], [-34.8, -174.8]];

export async function loadHousehold(kit) {
  const { renderer, S, world, folk } = kit, watch = sentries(kit), fog = { value: 0.3 }, r = rng(1488), base = S.kit.mats.thatch;
  const misty = (m, k = fog) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s, o) => {
      f(s, o);
      s.uniforms.uFogK = k;
    };
    return m;
  }, skin = (over, kind = "prop", o = { shade: 1 }) => misty(patch(Object.assign(base.clone(), over), kind, o));
  const own = (m) => {
    const c = m.clone();
    c.onBeforeCompile = m.onBeforeCompile;
    c.customProgramCacheKey = m.customProgramCacheKey;
    return misty(c);
  };
  const white = dot(255, 255, 255), flat = dot(128, 128, 255), solid = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const wood = { map: G.uDetD.value, normalMap: G.uDetN.value }, plain = { map: white, normalMap: flat, roughnessMap: solid, metalnessMap: solid, aoMap: solid };
  const M = {
    roof: skin({ color: new THREE.Color(0.66, 0.54, 0.44), normalScale: new THREE.Vector2(0.6, 0.6) }, "thatch"),
    fringe: own(base),
    wood: skin(wood),
    wall: own(S.kit.mats.wall),
    cloth: skin({ ...plain, normalMap: base.normalMap, roughness: 0.95, side: THREE.DoubleSide }),
    clay: skin({ ...plain, normalMap: base.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.8 }),
    brass: skin({ ...plain, metalness: 0.7, roughness: 0.4 }),
    water: skin({ ...plain, roughness: 0.06, metalness: 0.2 }),
    leaf: skin({ ...plain, roughness: 0.6 }, "leaf"),
    net: skin({ ...plain, roughness: 1, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
    earth: misty(landscape(patch).mat)
  };
  const outer = new THREE.Group(), root = new THREE.Group(), meal = new THREE.Group(), see = [];
  root.position.y = TOP;
  outer.add(root);
  root.add(meal);
  outer.visible = false;
  const many = (to, gb, mat, list = [new M4()]) => {
    const o = new THREE.InstancedMesh(gb.isBufferGeometry ? gb : gb.build(), mat, list.length);
    list.forEach((e, i) => {
      o.setMatrixAt(i, e.m ?? e);
      o.setColorAt(i, e.c ?? WHITE);
    });
    o.computeBoundingSphere();
    to.add(o);
    return o;
  };
  const A = Object.fromEntries(["roof", "fringe", "wood", "wall", "cloth", "clay", "brass", "water"].map((k) => [k, new GB()])), nets = new GB();
  const tone = (c, a = 0.75, b = 1.1) => {
    const k = a + r() * (b - a);
    return c.map((v) => v * k);
  };
  const block = (x0, x1, z0, z1, y0, y1) => world.boxes.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, a: 0, y0: TOP + y0, y1: TOP + y1 });
  const round_ = (x, z, a, y0, y1) => world.circles.push({ x, z, r: a, y0: TOP + y0, y1: TOP + y1 });
  const pad = (x0, x1, z0, z1, y, at) => world.floors.push({ x0, x1, z0, z1, y: TOP + y, ...at && { at: (x, z) => TOP + at(x, z) } });
  const bar = (gb, a, b, w, tint) => {
    const p = new V3(...a), d = new V3(...b).sub(p), l = d.length();
    gb.add(new THREE.CylinderGeometry(w * 0.9, w, l, 7), new M4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), { tint });
  };
  const post = (x, z, y0, y1, w = 0.17) => {
    box(A.wood, x, (y0 + y1) / 2, z, w, y1 - y0, w, tone(POST, 0.85));
    round_(x, z, w * 0.62, y0, y1);
  };

  const slope = (gb, P, n, nu, flip) => {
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
  };
  const roof = ({ x0, x1, z0, z1, f, h, rise }) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = (x1 - x0) / 2 + 0.75, b = (z1 - z0) / 2, over = 0.95, y = f + h, high = y + rise, low = y - over * rise / b * 0.62;
    const at = (x, z) => {
      const u = abs(x - cx) / a, t = max(0, 1 - abs(z - cz) / (b + over));
      return mix(low, high, t ** 1.12) + 0.32 * u ** 2.4 * (0.3 + 0.7 * t);
    };
    world.roofs.push({ x0: cx - a, x1: cx + a, z0: cz - b - over, z1: cz + b + over, h: (x, z) => TOP + at(x, z) + 0.08 });
    for (const x of [x0, x1]) wedge((p, q, lo, hi) => block(x - 0.06, x + 0.06, p, q, lo, hi), z0, z1, y, (z) => at(x, z) - 0.08);
    const P = (s) => (u, t) => [cx + u * a, mix(low, high, t ** 1.12) + 0.32 * abs(u) ** 2.4 * (0.3 + 0.7 * t), cz + s * (b + over) * (1 - t)];
    for (const s of [-1, 1]) {
      const p = P(s);
      slope(A.roof, p, 8, 12, 1);
      slope(A.roof, p, 1, 12, -1);
      for (let i = 0; i < a * 2 * 46; i++) {
        const u = r() * 2 - 1, v = p(u, 0), d = new V3((r() - 0.5) * 0.5, -0.6 - r() * 0.3, s * 0.8).normalize(), g = 0.45 + r() * 0.8;
        blade(A.fringe, new V3(v[0], v[1] + 0.06, v[2] - s * 0.12), d, new V3(1, 0, (r() - 0.5) * 0.6).normalize(), new V3(0, 0.6, s * 0.8), 0.13 + r() * 0.17, 0.012 + r() * 0.02, 0.4 + r(), [g * 1.05, g, g * 0.8], r(), r(), 2, (r() - 0.5) * 1.5);
      }
      for (let i = 0; i <= 8; i++) {
        const e = p(i / 4 - 1, 0.02), k = p(i / 4 - 1, 0.98);
        bar(A.wood, [e[0], e[1] - 0.12, e[2]], [k[0], k[1] - 0.12, k[2]], 0.045, tone(DARK));
      }
      for (const e of [-1, 1]) {
        const m = p(e, 0), n = p(e, 1), dy = (n[1] - m[1]) * 0.09;
        for (let i = 0; i < 6; i++) {
          const q = p(e, i / 6), w = i < 5 ? p(e, (i + 1) / 6) : [n[0], n[1] + dy * 1.6, n[2] - s * 0.42];
          const l = hypot(w[1] - q[1], w[2] - q[2]);
          box(A.wood, q[0] + e * 0.05, (q[1] + w[1]) / 2 + 0.03, (q[2] + w[2]) / 2, 0.06, 0.2, l + 0.06, DARK, 0, s * atan2(w[1] - q[1], hypot(w[2] - q[2])));
        }
      }
    }
    const ridge = Array.from({ length: 9 }, (_, i) => P(1)(i / 4 - 1, 1));
    ridge.slice(1).forEach((q, i) => bar(A.wood, [ridge[i][0], ridge[i][1] + 0.04, cz], [q[0], q[1] + 0.04, cz], 0.13, [0.42, 0.34, 0.29]));
    for (const [e, x] of [[-1, x0], [1, x1]]) {
      const lift = P(1)(e * 0.86, 1)[1] - 0.12;
      face(A.wall, [[x, y, z0], [x, y, z1], [x, lift, cz]], [[0, 0], [(z1 - z0) / 1.75, 0], [(z1 - z0) / 3.5, (lift - y) / 1.75]], [0.8, 0.74, 0.66]);
      box(A.wood, x, y, cz, 0.16, 0.16, z1 - z0 + 0.3, POST);
      bar(A.wood, [x, y, cz], [x, lift, cz], 0.06, POST);
    }
    for (const z of [z0, z1]) box(A.wood, cx, y, z, x1 - x0 + 1.1, 0.17, 0.15, POST);
    for (let x = x0 + 2.4; x < x1 - 1; x += 2.6) box(A.wood, x, y, cz, 0.12, 0.14, z1 - z0, DARK);
  };
  const panel = (x0, z0, x1, z1, y0, y1) => strip(A.wall, max(1, round(hypot(x1 - x0, z1 - z0) / 1.2)), (t) => [mix(x0, x1, t), mix(z0, z1, t)], () => y0, () => y1, tone([0.95, 0.88, 0.78], 0.9, 1.05), 1.75);
  const wall = (x0, z0, x1, z1, f, h, holes = []) => {
    const l = hypot(x1 - x0, z1 - z0), at = (d) => [mix(x0, x1, d / l), mix(z0, z1, d / l)], thick = 0.06, along = z0 === z1;
    const hit = (a, b, y0, y1) => {
      const [p, q] = [at(a), at(b)];
      block(min(p[0], q[0]) - (along ? 0 : thick), max(p[0], q[0]) + (along ? 0 : thick), min(p[1], q[1]) - (along ? thick : 0), max(p[1], q[1]) + (along ? thick : 0), y0, y1);
    };
    let from = 0;
    for (const [a, b, lo, hi] of [...holes, [l, l, 0, h]]) {
      if (a > from) panel(...at(from), ...at(a), f, f + h);
      if (a > from) hit(from, a, f - 0.3, f + h);
      from = b;
      if (a === b) continue;
      if (lo) panel(...at(a), ...at(b), f, f + lo);
      hit(a, b, lo ? f - 0.3 : f + hi, f + h);
      panel(...at(a), ...at(b), f + hi, f + h);
      for (const d of [a, b]) {
        const [x, z] = at(d);
        box(A.wood, x, f + (lo + hi) / 2, z, 0.12, hi - lo + 0.1, 0.12, POST);
      }
      for (const y of lo ? [lo, hi] : [hi]) {
        const [x, z] = at((a + b) / 2);
        box(A.wood, x, f + y, z, along ? b - a + 0.2 : 0.14, 0.1, along ? 0.14 : b - a + 0.2, POST);
      }
      if (lo) for (let i = 1; i < 5; i++) {
        const [x, z] = at(mix(a, b, i / 5));
        box(A.wood, x, f + (lo + hi) / 2, z, 0.045, hi - lo, 0.045, POST);
      }
    }
  };
  const deck = ({ x0, x1, z0, z1, f }) => {
    const n = round((x1 - x0) / 0.34), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w + 0.008, b = a + w - 0.016, k = r(), v = r();
      face(A.wood, [[a, f, z1], [b, f, z1], [b, f, z0], [a, f, z0]], [[k, v], [k + 0.22, v], [k + 0.22, v + (z1 - z0) / 1.6], [k, v + (z1 - z0) / 1.6]], tone(PLANK));
    }
    for (const z of [z0, z1]) box(A.wood, (x0 + x1) / 2, f - 0.1, z, x1 - x0 + 0.24, 0.2, 0.14, DARK);
    for (const x of [x0, x1]) box(A.wood, x, f - 0.1, (z0 + z1) / 2, 0.14, 0.2, z1 - z0, DARK);
    pad(x0 - 0.05, x1 + 0.05, z0 - 0.05, z1 + 0.05, f);
    if (f > 0.2) block(x0, x1, z0, z1, -0.6, f - 0.02);
  };
  const steps = (x, z, f, w) => {
    const run = f * 1.45 + 0.25, n = round(f / 0.17), ramp = (q) => f * min(1, max(0, 1 - (q - z - 0.25) / (run - 0.25)));
    pad(x - w / 2, x + w / 2, z - 0.06, z + run, f, (_, q) => ramp(q));
    for (let i = 0; i < n; i++) {
      const q = z + run * (i + 0.5) / n, y = ramp(q), top = ramp(q + run / n / 2 + 0.24) - 0.03;
      box(A.wood, x, y, q, w, 0.07, run / n + 0.05, tone(PLANK));
      if (top > 0.12) block(x - w / 2, x + w / 2, q - run / n / 2, q + run / n / 2, -0.6, top);
    }
    for (const s of [-1, 1]) bar(A.wood, [x + s * w / 2, f - 0.06, z], [x + s * w / 2, -0.08, z + run], 0.07, DARK);
  };
  const mat = (x, y, z, w, d, tint = MAT, ry = 0) => {
    box(A.cloth, x, y + 0.012, z, w, 0.016, d, tint, ry);
    box(A.cloth, x, y + 0.018, z, w * 0.86, 0.016, d * 0.88, tint.map((c, i) => c * [1.25, 1.2, 1.1][i]), ry);
  };
  const rail = (x0, z0, x1, z1, f) => {
    const l = hypot(x1 - x0, z1 - z0), n = round(l / 0.3), along = z0 === z1;
    box(A.wood, (x0 + x1) / 2, f + 0.62, (z0 + z1) / 2, along ? l : 0.1, 0.07, along ? 0.1 : l, POST);
    for (let i = 0; i <= n; i++) box(A.wood, mix(x0, x1, i / n), f + 0.32, mix(z0, z1, i / n), 0.04, 0.6, 0.04, DARK);
    block(min(x0, x1) - 0.07, max(x0, x1) + 0.07, min(z0, z1) - 0.07, max(z0, z1) + 0.07, f, f + 0.66);
  };

  for (const [k, H] of Object.entries(HOMES)) {
    const { x0, x1, z0, z1, f, h, door } = H, nx = k === "loom" || k === "store" ? 1 : 3;
    roof(H);
    if (f) deck(H);
    for (let i = 0; i <= nx; i++) for (const z of [z0, z1]) post(mix(x0, x1, i / nx), z, -0.4, f + h);
    for (const x of [x0, x1]) if (z1 - z0 > 4.6) post(x, (z0 + z1) / 2, -0.4, f + h);
    if (door === undefined) continue;
    const w = x1 - x0, d = z1 - z0, m = door - x0, small = k === "store";
    wall(x0, z1, x1, z1, f, h, small ? [[m - 0.7, m + 0.7, 0, 1.95]] : [[1.1, 2.5, 0.8, 1.75], [m - 0.75, m + 0.75, 0, 2], [w - 2.5, w - 1.1, 0.8, 1.75]]);
    wall(x0, z0, x1, z0, f, h, small ? [] : [[w / 2 - 0.7, w / 2 + 0.7, 0.8, 1.75]]);
    for (const x of [x0, x1]) wall(x, z0, x, z1, f, h, small ? [] : [[d / 2 - 0.7, d / 2 + 0.7, 0.8, 1.75]]);
    steps(door, z1 + 0.06, f, 1.5);
  }
  {
    const { x0, x1, z0, z1, h } = HOMES.kitchen;
    wall(x0, z0, x1, z0, 0, h, [[1.2, 3, 1.3, 2.1], [4.1, 5.9, 1.3, 2.1], [7, 8.8, 1.3, 2.1]]);
    wall(x1, z0, x1, z1 - 1.6, 0, h, [[1.4, 2.8, 1.1, 2]]);
    post(x1, z1 - 1.6, -0.4, h);
    post(x0, z0 + 2.2, -0.4, 1.3);
    panel(x0, z0, x0, z0 + 2.2, 0, 1.2);
    block(x0 - 0.06, x0 + 0.06, z0, z0 + 2.2, -0.2, 1.2);
    box(A.wood, x0, 1.22, z0 + 1.1, 0.12, 0.09, 2.3, POST);
    box(A.clay, -22, 0.07, -170.15, 7, 0.16, 1.15, [0.2, 0.14, 0.1]);
    block(-25.5, -18.5, -170.73, -169.57, -0.3, 0.6);
    for (const [x, z] of FIRES) {
      for (let i = 0; i < 3; i++) A.clay.add(new THREE.IcosahedronGeometry(0.14, 1), mat4([x + cos(i * 2.1 + 0.5) * 0.24, 0.24, z + sin(i * 2.1 + 0.5) * 0.24], i, [1, 1.1, 0.9]), { tint: STONE, tris: Array.from({ length: 240 }, (_, k) => k) });
      for (let i = 0; i < 5; i++) bar(A.wood, [x + cos(i * 1.3) * 0.62, 0.2, z + abs(sin(i * 1.3)) * 0.5], [x + cos(i * 1.3) * 0.08, 0.22, z], 0.035, [0.3, 0.2, 0.15]);
      lathe(A.clay, x, 0.36, z, 1, [[0, 0], [0.18, 0.02], [0.3, 0.14], [0.31, 0.24], [0.22, 0.33], [0.26, 0.38], [0.23, 0.38], [0.19, 0.33]], [0.09, 0.07, 0.06], 16);
      A.clay.add(new THREE.CircleGeometry(0.21, 14), mat4([x, 0.68, z], 0, 1, -PI / 2), { tint: x < -23 ? [0.8, 0.76, 0.66] : [0.4, 0.22, 0.05] });
    }
    for (const y of [0.75, 1.25]) box(A.wood, x1 - 0.32, y, -169.4, 0.46, 0.05, 2.6, PLANK);
    for (const z of [-170.6, -168.2]) box(A.wood, x1 - 0.32, 0.65, z, 0.4, 1.3, 0.06, POST);
    block(x1 - 0.56, x1 - 0.08, -170.75, -168.1, 0, 1.3);
    bar(A.wood, [x0 + 0.6, 2.1, -171.7], [x1 - 0.6, 2.1, -171.7], 0.035, POST);
    for (let i = 0; i < 11; i++) {
      const x = -26 + i * 0.8;
      if (i % 3 === 0) A.cloth.add(new THREE.SphereGeometry(0.1, 8, 6), mat4([x, 1.82, -171.65], 0, [0.7, 1.7, 0.5]), { tint: [0.5, 0.3, 0.16] });
      else bar(A.wood, [x, 2.1, -171.65], [x, 1.75, -171.65], 0.012, POST), lathe(A.brass, x, 1.6, -171.62, 0.9, [[0, 0], [0.1, 0.02], [0.14, 0.12], [0.12, 0.16]], [0.8, 0.45, 0.14], 10);
    }
    mat(-19.3, 0, -167.4, 1.8, 1.3);
    box(A.wood, -19.3, 0.09, -167.75, 0.6, 0.08, 0.34, PLANK);
    for (let i = 0; i < 6; i++) A.cloth.add(new THREE.SphereGeometry(0.05, 7, 5), mat4([-19.5 + i * 0.08, 0.16, -167.75 + (i % 2) * 0.1]), { tint: [[0.12, 0.24, 0.05], [0.5, 0.3, 0.08], [0.3, 0.06, 0.12]][i % 3] });
  }
  {
    const H = HOMES.meals, { x0, x1, z0, z1, f } = H;
    rail(x0, z0, x1, z0, f);
    rail(x0, z0, x0, z1, f);
    rail(x1, z0, x1, z1, f);
    rail(x0, z1, -38.7, z1, f);
    rail(-35.3, z1, x1, z1, f);
    steps(-37, z1 + 0.06, f, 3);
    const T = { brass: new GB(), cloth: new GB() };
    for (const [x, z] of TRAYS) {
      mat(x, f, z, 2.7, 2.6);
      lathe(T.brass, x, f + 0.02, z, 1, [[0, 0.05], [0.4, 0.05], [0.46, 0.09], [0.45, 0.1], [0.38, 0.06]], [0.85, 0.5, 0.16], 22);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257, px = x + cos(a) * 0.25, pz = z + sin(a) * 0.25;
        lathe(T.brass, px, f + 0.07, pz, 1, [[0, 0], [0.05, 0], [0.1, 0.06], [0.095, 0.06], [0.05, 0.02]], [0.7, 0.42, 0.15], 10);
        T.cloth.add(new THREE.SphereGeometry(0.08, 9, 5), mat4([px, f + 0.11, pz], 0, [1, 0.35, 1]), { tint: [[0.42, 0.2, 0.05], [0.14, 0.25, 0.06], [0.5, 0.32, 0.14]][i % 3] });
      }
      T.cloth.add(new THREE.SphereGeometry(0.15, 12, 7), mat4([x, f + 0.09, z], 0, [1, 0.7, 1]), { tint: [0.85, 0.82, 0.74] });
    }
    for (const [k, gb] of Object.entries(T)) many(meal, gb, M[k]);
    lathe(A.brass, -37, f, -177.2, 1.1, [[0, 0], [0.12, 0], [0.08, 0.05], [0.2, 0.18], [0.16, 0.32], [0.07, 0.4], [0.1, 0.46]], [0.8, 0.46, 0.15], 14);
  }
  BEDS.forEach(([x, z], i) => {
    const f = 0.9, tint = [[0.5, 0.1, 0.07], [0.1, 0.16, 0.3], [0.45, 0.28, 0.06], [0.12, 0.24, 0.14]][i % 4], w = 0.62, l = 1.08, top = f + 1.6;
    mat(x, f, z, 1.1, 2.05);
    A.cloth.add(new THREE.CapsuleGeometry(0.09, 0.36, 4, 10), mat4([x, f + 0.09, z - 0.76], 0, 1, 0, PI / 2), { tint });
    if (i % 2) box(A.cloth, x + 0.1, f + 0.07, z + 0.72, 0.5, 0.09, 0.36, tint.map((c) => c * 1.3));
    const ring = Array.from({ length: 49 }, (_, k) => {
      const t = k / 12, s = Math.floor(t) % 4, u = t % 1 * 2 - 1, wave = 0.009 * sin(k * 2.3);
      return [[-w + 0 * u, l * u], [w * u, l], [w, -l * u], [-w * u, -l]][s].map((v, j) => v + (j === s % 2 ? wave : 0));
    });
    for (let k = 0; k < 48; k++) {
      const [a, b] = ring[k], [c, d] = ring[k + 1];
      if (k >= 18 && k < 22) continue;
      face(nets, [[x + a, f + 0.03, z + b], [x + c, f + 0.03, z + d], [x + c * 0.94, top, z + d * 0.94], [x + a * 0.94, top, z + b * 0.94]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.72, 0.7, 0.62]);
    }
    face(nets, [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * w * 0.94, top, z + b * l * 0.94]), [[0, 0], [1, 0], [1, 1], [0, 1]], [0.6, 0.58, 0.5]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) bar(A.wood, [x + a * w * 0.94, top, z + b * l * 0.94], [x + a * w, f + 2.5, z + b * l], 0.006, [0.6, 0.5, 0.4]);
  });
  for (const [x, z, w] of [[-12.2, -174.9, 2.4], [-5.8, -174.9, 2.4], [6.8, -172.9, 2.2], [12.3, -172.9, 2.2]]) mat(x, 0.9, z, w, 1.5);
  for (const [x, z] of [[-13.5, -176.4], [-4.5, -176.4], [13.5, -174.4]]) {
    box(A.wood, x, 1.12, z, 0.5, 0.42, 0.8, tone([0.8, 0.5, 0.34]));
    block(x - 0.25, x + 0.25, z - 0.4, z + 0.4, 0.8, 1.34);
  }

  const cx = -12, cz = -164;
  for (let k = 0; k < 4; k++) for (let i = 0; i < 13; i++) {
    const a = (i + k % 2 / 2) / 13 * 2 * PI;
    box(A.clay, cx + cos(a) * 0.82, 0.06 + k * 0.17, cz + sin(a) * 0.82, 0.24, 0.16, 0.37, tone(STONE, 0.7, 1.4), -a);
  }
  A.water.add(new THREE.CircleGeometry(0.75, 20), mat4([cx, 0.2, cz], 0, 1, -PI / 2), { tint: [0.02, 0.035, 0.035] });
  hoop((o) => world.boxes.push({ ...o, y0: TOP - 0.3, y1: TOP + 0.65 }), cx, cz, 0.96, 0.26);
  for (const s of [-1, 1]) bar(A.wood, [cx + s * 1.12, -0.3, cz], [cx + s * 0.95, 2.2, cz], 0.07, POST), round_(cx + s * 1.1, cz, 0.09, -0.3, 2.2);
  bar(A.wood, [cx - 1.15, 2.12, cz], [cx + 1.15, 2.12, cz], 0.06, POST);
  box(A.clay, -10.3, 0.07, -164.2, 1, 0.2, 1, [0.17, 0.165, 0.15], 0.1);
  for (let i = 0; i < 24; i++) box(A.clay, cx + cos(i * 2.4) * (1.2 + i * 0.045), 0.015, cz + sin(i * 2.4) * (1.2 + i * 0.045), 0.42 + r() * 0.3, 0.05, 0.4 + r() * 0.25, tone(STONE, 0.6, 1.1), r() * 3);
  for (const x of [-9.7, -4.2]) bar(A.wood, [x, -0.3, -160.3], [x, 2, -160.3], 0.06, POST), round_(x, -160.3, 0.08, -0.3, 2);
  rope(A.fringe, sag([-9.7, 1.95, -160.3], [-4.2, 1.95, -160.3], 0.16, 20), 0.012);
  for (const [x, w, h, tint] of [[-8.7, 1, 1.1, [0.45, 0.07, 0.05]], [-7.3, 1.1, 1.3, [0.5, 0.42, 0.28]], [-6.05, 0.9, 1, [0.06, 0.12, 0.26]], [-5, 0.7, 1.2, [0.42, 0.25, 0.04]]]) {
    const g = new THREE.PlaneGeometry(w, h, 22, 6), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), v = 0.5 - P.getY(i) / h, t = (x + px + 9.7) / 5.5;
      P.setXYZ(i, x + px, 1.95 - 0.64 * t * (1 - t) - v * h, -160.3 + v * (0.05 * sin(px * 17 + x) + 0.03 * sin(px * 7)));
    }
    g.computeVertexNormals();
    A.cloth.add(g, new M4(), { tint });
  }

  {
    const f = 0.16, X = -49.5, z = -166;
    mat(-47.9, f, z, 3, 1.7);
    mat(-47.6, f, -164.75, 1.7, 1);
    for (const s of [-1, 1]) bar(A.wood, [X, f - 0.2, z + s * 0.62], [X, f + 0.8, z + s * 0.62], 0.05, POST), round_(X, z + s * 0.62, 0.07, 0, 1);
    bar(A.wood, [X, f + 0.62, z - 0.8], [X, f + 0.62, z + 0.8], 0.045, [0.9, 0.6, 0.4]);
    const y = (x) => mix(f + 0.62, f + 0.3, (x - X) / 1.6), stripe = [[0.5, 0.05, 0.04], [0.62, 0.38, 0.06], [0.4, 0.03, 0.04], [0.06, 0.08, 0.2]];
    for (let i = 0; i < 34; i++) {
      const q = z - 0.42 + i * 0.0255, c = stripe[i % 9 === 4 ? 1 : i % 9 === 0 ? 3 : i % 2 * 2];
      face(A.cloth, [[X, y(X), q], [X, y(X), q + 0.018], [X + 1.02, y(X + 1.02), q + 0.018], [X + 1.02, y(X + 1.02), q]], Array(4).fill([0, 0]), c);
    }
    for (let i = 0; i < 12; i++) face(A.cloth, [[X + 1.02 + i * 0.045, y(X + 1.02 + i * 0.045), z - 0.42], [X + 1.02 + i * 0.045, y(X + 1.02 + i * 0.045), z + 0.45], [X + 1.065 + i * 0.045, y(X + 1.065 + i * 0.045), z + 0.45], [X + 1.065 + i * 0.045, y(X + 1.065 + i * 0.045), z - 0.42]], Array(4).fill([0, 0]), stripe[i % 4 === 1 ? 1 : 0]);
    for (const [d, w] of [[0.35, 0.025], [0.62, 0.018], [0.8, 0.03], [1, 0.02], [1.56, 0.035]]) bar(A.wood, [X + d, y(X + d) + 0.02, z - 0.6], [X + d, y(X + d) + 0.02, z + 0.6], w, [0.95, 0.65, 0.4]);
    block(X - 0.1, X + 1.45, z - 0.55, z + 0.55, 0, f + 0.6);
    for (let i = 0; i < 6; i++) A.cloth.add(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 9), mat4([-47 + i % 3 * 0.13, f + 0.06, -165.1 + (i > 2) * 0.2], i, 1, PI / 2), { tint: stripe[i % 4] });
    for (let i = 0; i < 3; i++) {
      bar(A.wood, [-50.7, f + 1.5, -167.4 + i * 1.3], [-50.7, f + 1.5, -166.4 + i * 1.3], 0.025, POST);
      box(A.cloth, -50.7, f + 1.15, -166.9 + i * 1.3, 0.05, 0.7, 0.8, stripe[i]);
    }
  }

  {
    const f = 0.9;
    for (const [x, z, k] of [[-51.3, -181, 1], [-48.2, -181, 1.05], [-51.3, -179.2, 0.85]]) {
      lathe(A.wall, x, f, z, k, [[0.72, 0], [0.74, 0.5], [0.73, 1.2], [0.68, 1.2], [0.66, 0.9]], [0.75, 0.62, 0.46], 18);
      A.cloth.add(new THREE.ConeGeometry(0.66 * k, 0.3, 16), mat4([x, f + 1.1 * k, z]), { tint: [0.6, 0.42, 0.14] });
      for (const y of [0.3, 0.85]) A.wood.add(new THREE.CylinderGeometry(0.755 * k, 0.755 * k, 0.05, 18, 1, true), mat4([x, f + y * k, z]), { tint: DARK });
      round_(x, z, 0.76 * k, f - 0.1, f + 1.25);
    }
  }
  const logs = [], stack = (x, z, n, high) => {
    for (let k = 0; k < high; k++) for (let i = 0; i < n - k % 2; i++) logs.push({ m: mat4([x, 0.07 + k * 0.125, z + (i + k % 2 / 2) * 0.145], 0, [1, 0.8 + r() * 0.3, 1], 0, PI / 2 + (r() - 0.5) * 0.03), c: new THREE.Color().setScalar(0.7 + r() * 0.5) });
    block(x - 0.42, x + 0.42, z - 0.08, z + n * 0.145, -0.2, high * 0.125);
  };
  stack(-27.7, -171.7, 14, 9);
  stack(4.6, -164.6, 12, 6);
  for (let i = 0; i < 9; i++) logs.push({ m: mat4([1.4 + r() * 1.8, 0.07, -163.6 + r() * 1.2], r() * 6, 0.8, 0, PI / 2), c: WHITE });
  const log = new GB();
  log.add(new THREE.CylinderGeometry(0.07, 0.065, 0.8, 7), new M4(), { tint: [0.6, 0.45, 0.34] });
  A.wood.add(new THREE.CylinderGeometry(0.27, 0.3, 0.42, 12), mat4([1.8, 0.2, -162.1]), { tint: [0.62, 0.48, 0.36] });
  round_(1.8, -162.1, 0.29, -0.2, 0.42);
  lathe(A.wood, -15.6, 0, -168.4, 1, [[0.24, 0], [0.25, 0.08], [0.16, 0.2], [0.17, 0.28], [0.27, 0.5], [0.27, 0.6], [0.2, 0.6], [0.13, 0.42], [0, 0.4]], [0.6, 0.42, 0.3], 14);
  round_(-15.6, -168.4, 0.27, -0.2, 0.6);
  box(A.wood, -1, 0.4, -164.7, 2.5, 0.07, 1.6, PLANK);
  mat(-1, 0.435, -164.7, 2.3, 1.4);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(A.wood, -1 + a * 1.1, 0.18, -164.7 + b * 0.68, 0.12, 0.42, 0.12, POST);
  block(-2.25, 0.25, -165.5, -163.9, -0.2, 0.44);

  const stakes = [], fence = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = round(l / 0.4);
    for (let i = 0; i <= n; i++) stakes.push({ m: mat4([mix(x0, x1, i / n), -0.3, mix(z0, z1, i / n)], r() * 6, [1, 0.88 + r() * 0.12, 1], (r() - 0.5) * 0.05, (r() - 0.5) * 0.05), c: new THREE.Color().setScalar(0.6 + r() * 0.45) });
    for (const y of [0.9, 2]) box(A.wood, (x0 + x1) / 2, y, (z0 + z1) / 2, abs(x1 - x0) + 0.1, 0.12, abs(z1 - z0) + 0.1, DARK);
    block(min(x0, x1) - 0.15, max(x0, x1) + 0.15, min(z0, z1) - 0.15, max(z0, z1) + 0.15, -1, 2.6);
  };
  fence(YARD.x0, YARD.z1, YARD.x0, YARD.z0);
  fence(YARD.x0, YARD.z0, YARD.x1, YARD.z0);
  fence(YARD.x1, YARD.z0, YARD.x1, -154);
  const stake = new GB();
  stake.add(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 6, 1, true), mat4([0, 1.35, 0]), { tint: [0.75, 0.62, 0.5] });
  stake.add(new THREE.ConeGeometry(0.11, 0.35, 6, 1, true), mat4([0, 2.87, 0]), { tint: [0.95, 0.8, 0.62] });

  const goods = { jar: [], pot: [], basket: [], sack0: [], sack1: [], bucket: [] }, SIZE = { jar: [0.12, 0.31], basket: [0.13, 0.2], bucket: [0.17, 0.36], sack0: [0.3, 0.25], sack1: [0.3, 0.25] };
  const put = (k, x, z, s = 1, y = 0, c = 1) => {
    goods[k].push({ m: mat4([x, y, z], x * 7 + z, s), c: new THREE.Color().setScalar(c) });
    if (y < 1 && SIZE[k]) round_(x, z, SIZE[k][0] * s, y - 0.1, y + SIZE[k][1] * s);
  };
  for (const a of [["jar", -26.3, -167.3, 2.6], ["jar", -26.2, -168.3, 2.2], ["jar", -26.4, -169.1, 1.8], ["basket", -17.8, -167, 2], ["jar", -17.35, -170, 0.9, 0.78], ["pot", -17.35, -169.4, 1, 0.78], ["jar", -17.35, -168.8, 0.8, 0.78], ["pot", -17.35, -170.2, 0.9, 1.28], ["jar", -17.35, -169.2, 0.9, 1.28], ["basket", -17.35, -168.6, 1, 1.28], ["bucket", -13.4, -163, 1], ["bucket", -13.2, -165.2, 1], ["basket", -9.5, -162.9, 2.1], ["sack0", -48, -179.6, 1.1, 0.9], ["sack1", -48.1, -179.2, 1.1, 1.08], ["sack1", -51.6, -178.2, 1.1, 0.9], ["jar", -48.9, -181.5, 2, 0.9], ["basket", -47.8, -178.3, 1.8, 0.9], ["jar", -7.4, -172.9, 2.4], ["jar", 11.2, -170.9, 2.4], ["bucket", 11.8, -170.5, 1], ["jar", -41.3, -177.4, 1.9, 0.5], ["jar", -32.7, -177.4, 1.9, 0.5], ["basket", -50.4, -164.6, 1.8, 0.16], ["basket", 0.4, -162.4, 2.2], ["pot", -1.6, -165.1, 0.9, 0.45]]) put(...a);
  for (const [k, list] of Object.entries(goods)) {
    const { geo, mat: m } = S.kit.goods[k][0];
    see.push(many(root, geo, misty(patch(Object.assign(m.clone(), k === "jar" ? { color: new THREE.Color(...CLAY).multiplyScalar(1.4), roughness: 0.6 } : {}), "prop", { shade: 1 })), list));
  }

  const palms = Array.from({ length: 22 }, (_, i) => ({ m: mat4([i < 15 ? -53 + i * 5 + r() * 2 : 20.5 + r() * 1.5, -0.2, i < 15 ? -186.2 - r() * 1.2 : -184 + (i - 15) * 4.2], r() * 6.3, 0.75 + r() * 0.5, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12), c: new THREE.Color().setScalar(0.7 + r() * 0.5) }));
  palms.push(...[[-29.5, -181], [16.5, -164], [0.8, -178.5], [-44.6, -181.5]].map(([x, z]) => ({ m: mat4([x, -0.2, z], r() * 6.3, 0.95 + r() * 0.2), c: WHITE })));
  for (const p of palms) fronds(world, p.m, root.position);
  const fern = S.kit.goods.ferna[0], ferns = Array.from({ length: 80 }, (_, i) => {
    const side = i % 5;
    return mat4(side < 3 ? [mix(-53, 18.5, r()), 0, -184.6 + r() * 0.8] : side === 3 ? [-53.2 + r() * 0.5, 0, mix(-184, -141, r())] : [18.6 - r() * 0.7, 0, mix(-184, -156, r())], r() * 6, 1.2 + r() * 1.4);
  });
  see.push(many(root, palmTree(r), M.leaf, palms), many(root, fern.geo, misty(patch(fern.mat.clone(), "leaf", { shade: 1 })), ferns));

  {
    const gb = new GB(), nx = 74, nz = 47, g = new THREE.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position, U = g.attributes.uv, K = [];
    const ways = Object.entries(NODES).flatMap(([a, n]) => n.to.map((b) => [n.at, NODES[b].at]));
    ways.push([[-49, -138], NODES.west.at], [[-34.6, -160], NODES.meals.at]);
    for (let i = 0; i < P.count; i++) {
      const x = mix(YARD.x0, YARD.x1, P.getX(i) + 0.5), z = mix(YARD.z0, -138, 0.5 - P.getY(i));
      P.setXYZ(i, x, rise(x, z), z);
      U.setXY(i, x * 0.4, z * 0.4);
      const d = min(...ways.map(([[a, b], [c, e]]) => {
        const u = c - a, v = e - b, t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
        return hypot(x - a - u * t, z - b - v * t);
      })), h = min(...Object.values(HOMES).map((o) => hypot(max(0, o.x0 - x, x - o.x1), max(0, o.z0 - z, z - o.z1))));
      const trod = max(1 - ss(1.1, 3.6, d), 1 - ss(0.4, 2.4, h)), k = 0.75 + r() * 0.35;
      K.push(min(1, trod * k), mix(0.7, 0.06, trod), 0);
    }
    g.computeVertexNormals();
    gb.add(g, new M4());
    const seen = new Map();
    g.index.array.forEach((s) => seen.has(s) || seen.set(s, seen.size));
    for (const [s, d] of seen) for (let k = 0; k < 3; k++) gb.c[d * 3 + k] = K[s * 3 + k];
    many(root, gb, M.earth);
  }
  function rise(x, z) {
    return 0.05 * sin((x + 10.6) * 0.7) * sin((z + 142) * 0.6) + 0.025;
  }
  pad(YARD.x0, YARD.x1, YARD.z0, -138, 1, rise);

  const lamps = [[-23.2, 2.1, -168, 1.3, 1.5, 26, 2.75], [-37, 2.35, -174.4, 1.5, 1.6, 32, 3], [-9, 2.75, -176.6, 1.3, 1.3, 26, 3.3], [9.5, 2.75, -174.6, 1.3, 1.3, 26, 3.3], [-49.7, 2.4, -179.6, 1.1, 1.2, 16, 3], [-47, 1.95, -165.9, 1.3, 1.5, 22, 2.45], [-7.6, 2.3, -173, 1.2, 1.3, 18, 2.75], [10.9, 2.3, -171, 1.2, 1.3, 18, 2.75]];
  for (const [x, z, s] of [[-14.4, -162.4, 1], [-43.6, -170.6, -1], [-28.4, -162.6, 1], [-51.4, -156, 1], [5.9, -166.6, -1], [-51.4, -146, 1]]) {
    post(x, z, -0.5, 2.6, 0.14);
    box(A.wood, x + s * 0.24, 2.5, z, 0.7, 0.09, 0.09, POST);
    lamps.push([x + s * 0.48, 1.95, z, 1.3, 1.5, 20, 2.5]);
  }
  const frame = new GB(), iron = [0.3, 0.22, 0.17];
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(frame, a * 0.085, 0.14, b * 0.085, 0.02, 0.28, 0.02, iron);
  for (const [y, w, h] of [[-0.005, 0.23, 0.035], [0.285, 0.23, 0.03], [0.33, 0.15, 0.07]]) box(frame, 0, y, 0, w, h, w, iron);
  for (const [x, y, z, k, , , top] of lamps) box(A.wood, x, (y + 0.36 * k + top) / 2, z, 0.022, max(0.02, top - y - 0.36 * k), 0.022, DARK);
  const hung = lamps.map(([x, y, z, k]) => mat4([x, y, z], r() * 3, k)), glass = S.kit.lamp.find((o) => /glass/.test(o.mat.name));
  see.push(many(root, frame, M.wood, hung), many(root, glass.geo, glass.mat, hung));
  const lights = lamps.map(([x, y, z, k, glow, power]) => ({ p: new V3(x, TOP + y + 0.15 * k, z), glow, full: power }));
  for (const [x, z] of FIRES) lights.push({ p: new V3(x, TOP + 0.6, z + 0.55), glow: 0.8, full: 7 });
  LAMPS.push(...lights);

  many(root, stake, M.wood, stakes);
  many(root, log, M.wood, logs);
  for (const [k, gb] of Object.entries(A)) if (gb.i.length) many(root, gb, M[k]);
  see.push(many(root, nets, M.net));

  const flame = new GB();
  for (let i = 0; i < 7; i++) flame.add(new THREE.ConeGeometry(0.06, 0.26 + i % 3 * 0.07, 5, 4), mat4([cos(i * 2.4) * 0.1 * (i ? 1 : 0), 0.1, sin(i * 2.4) * 0.1 * (i ? 1 : 0)], i, 1, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4));
  const fg = flame.build();
  for (let i = 0; i < fg.attributes.color.count; i++) {
    const h = min(1, max(0, fg.attributes.position.getY(i) / 0.3));
    fg.attributes.color.setXYZ(i, 5 - h * 3.4, 2.4 - h * 2.1, 0.5 - h * 0.48);
  }
  const flames = FIRES.map(([x, z]) => {
    const o = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
    o.position.set(x, 0.18, z);
    root.add(o);
    see.push(o);
    return o;
  });
  const disc = new THREE.CircleGeometry(0.5, 16);
  disc.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: disc.attributes.position.count }, (_, i) => [1, 1, 1, i ? 0 : 1]).flat(), 4));
  const PUFFS = 13, smoke = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.18, 0.19), transparent: true, opacity: 0.32, depthWrite: false, vertexColors: true, fog: false }), PUFFS * 4);
  smoke.frustumCulled = false;
  root.add(smoke);
  see.push(smoke);
  const flock = hens([[-2, -167.5], [-4.5, -165.5], [0.5, -169.5], [-29.5, -176], [15, -168]], M.fringe, (x, z) => TOP + rise(x, z));
  for (const o of flock.meshes) outer.add(o);

  const tools = {
    tray: () => {
      const g = new GB();
      lathe(g, 0, 0, 0, 1, [[0, 0], [0.28, 0], [0.32, 0.04], [0.31, 0.05], [0.27, 0.015]], [0.8, 0.46, 0.15], 18);
      for (let i = 0; i < 4; i++) lathe(g, cos(i * 1.57) * 0.15, 0.015, sin(i * 1.57) * 0.15, 1, [[0, 0], [0.04, 0], [0.085, 0.06], [0.075, 0.055], [0, 0.04]], [0.75, 0.6, 0.4], 9);
      return [g, M.brass];
    },
    basket: () => [S.kit.goods.basket[0].geo, S.kit.goods.basket[0].mat, 1.5],
    pails: () => {
      const g = new GB();
      bar(g, [0, 0, -0.85], [0, 0, 0.85], 0.022, [0.95, 0.7, 0.42]);
      for (const s of [-1, 1]) {
        for (const a of [-1, 1]) bar(g, [0, 0, s * 0.8], [a * 0.12, -0.62, s * 0.8], 0.006, [0.5, 0.4, 0.3]);
        lathe(g, 0, -0.9, s * 0.8, 1, [[0, 0], [0.11, 0], [0.145, 0.28], [0.13, 0.28], [0.12, 0.22], [0, 0.22]], [0.6, 0.42, 0.28], 12);
      }
      return [g, M.wood];
    },
    wood: () => {
      const g = new GB();
      for (let i = 0; i < 9; i++) bar(g, [i % 3 * 0.075 - 0.075, Math.floor(i / 3) * 0.07, -0.45 + r() * 0.08], [i % 3 * 0.075 - 0.075, Math.floor(i / 3) * 0.07, 0.42 + r() * 0.08], 0.036, tone([0.6, 0.45, 0.34]));
      return [g, M.wood];
    },
    broom: () => {
      const g = new GB();
      bar(g, [0, 0.1, -0.05], [0, -0.42, 0.22], 0.018, [1.2, 0.9, 0.6]);
      for (let i = 0; i < 24; i++) bar(g, [0, -0.38, 0.2], [cos(i * 2.4) * (0.03 + i * 0.004), -0.76, 0.42 + sin(i * 2.4) * (0.02 + i * 0.003)], 0.004, [1.3, 1, 0.6]);
      return [g, M.wood];
    },
    pestle: () => {
      const g = new GB();
      bar(g, [0, -0.62, 0], [0, 0.5, 0], 0.032, [0.85, 0.6, 0.4]);
      return [g, M.wood];
    },
    ladle: () => {
      const g = new GB();
      bar(g, [0, 0.06, -0.06], [0, -0.17, 0.46], 0.012, [1, 0.75, 0.5]);
      g.add(new THREE.SphereGeometry(0.05, 8, 6), mat4([0, -0.18, 0.47], 0, [1, 0.5, 1]), { tint: [0.6, 0.42, 0.28] });
      return [g, M.wood];
    },
    axe: () => {
      const g = new GB();
      bar(g, [0, 0, -0.12], [0, 0, 0.5], 0.018, [1, 0.72, 0.46]);
      box(g, 0, -0.06, 0.48, 0.03, 0.2, 0.09, [0.35, 0.36, 0.36]);
      return [g, M.wood];
    },
    knife: () => {
      const g = new GB();
      bar(g, [0, 0, -0.03], [0, 0, 0.09], 0.013, [0.6, 0.4, 0.25]);
      box(g, 0, -0.01, 0.18, 0.006, 0.045, 0.2, [0.5, 0.52, 0.52]);
      return [g, M.wood];
    },
    pail: () => {
      const g = new GB();
      bar(g, [0, 0, 0], [0, 1.2, 0], 0.008, [0.6, 0.5, 0.35]);
      lathe(g, 0, -0.28, 0, 1, [[0, 0], [0.1, 0], [0.13, 0.26], [0.12, 0.26], [0, 0.2]], [0.6, 0.42, 0.28], 10);
      return [g, M.wood];
    },
    linen: () => {
      const g = new GB();
      for (let i = 0; i < 5; i++) g.add(new THREE.SphereGeometry(0.1, 9, 6), mat4([(i - 2) * 0.09, 0, (i % 2) * 0.05], i, [1.1, 0.4, 0.9]), { tint: [0.45, 0.08, 0.05].map((c) => c * (0.8 + i % 3 * 0.2)) });
      return [g, M.cloth];
    },
    bowl: () => {
      const g = new GB();
      lathe(g, 0, 0, 0, 1, [[0, 0], [0.05, 0], [0.11, 0.08], [0.1, 0.08], [0, 0.05]], [0.7, 0.5, 0.3], 11);
      return [g, M.wood];
    }
  };

  const faces = new Map();
  const people = await Promise.all(FOLK.map(async (o, i) => {
    const m = await loadHero(renderer, { dir: `people/${o.who}/`, ...o.woman ? { skin: "people/skin_f", bumps: 0.25 } : {} });
    if (!faces.has(o.who)) faces.set(o.who, m);
    else m.meshes.forEach((mesh, k) => mesh.geometry = faces.get(o.who).meshes[k].geometry);
    m.mats.skin.color.multiply(new THREE.Color(...o.tone));
    m.mats.cloth.color.setRGB(...o.cloth);
    for (const q of Object.values(m.mats)) misty(q);
    for (const q of m.meshes) q.castShadow = false;
    const set = devout(m.group, m.bone), spot = SPOTS[o.day[0][1]], real = reacting(m.group, m.bone), [x, z] = spot.at;
    const circle = { x, z, r: 0.26, y0: TOP, y1: TOP + 1.6, person: true };
    world.circles.push(circle);
    const him = { o, m, i, set, lane: (i % 3 - 1) * 0.36, clock: i * 1.7, act: o.day[0][2], carry: null, spot, path: null, s: 0, wait: 0, gait: 0, pace: 0, turn: spot.face, tools: {}, listed: false };
    const p = him.p = { ...folk.list[0], who: "household", crew: false, x, z, y: TOP + (spot.y ?? 0), a: spot.face, circle, home: { x, z }, away: new V3(0, 0, 1), flinch: 0, dodge: 0, point: 0, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, sore: 0, look: 0, dy: 0, dp: 0, n: i, tall: 1.5, name: say(o.name), body: { reset() {}, pose: (q) => him.pace < 0.05 && WORK[him.act].up && real.pose(q) } };
    Object.defineProperty(p, "step", { get: () => null, set() {} });
    Object.defineProperty(p, "lines", { get: () => (him.path ? o.lines.walk : o.lines[him.act] ?? o.lines.walk).map(say) });
    p.m = { ...m, move: (_, dt) => pose(him, dt) };
    for (const [, , act, carry] of o.day) for (const k of [WORK[act].tool, carry]) if (k && !him.tools[k]) {
      const [g, mt, size = 1] = tools[k](), t = many(m.group, g, mt);
      t.scale.setScalar(size);
      t.frustumCulled = false;
      t.visible = false;
      him.tools[k] = t;
    }
    outer.add(m.group);
    see.push(...m.see);
    return him;
  }));
  await watch.ready;
  const hand = new V3(), other = new V3();
  const pose = (h, dt) => {
    const { group, bone } = h.m, k = bone.pelvis.position.y;
    h.clock += dt;
    h.turn += atan2(sin(h.p.a - h.turn), cos(h.p.a - h.turn)) * min(1, dt * 6);
    group.position.set(h.p.x, h.p.y, h.p.z);
    group.rotation.y = h.turn;
    const w = WORK[h.act], tool = h.path ? h.carry : w.tool;
    if (h.path) h.set(walks(h.pace > 0.05 ? h.gait : PI / 2, h.pace > 0.05, h.carry), dt || 1, dt ? 13 : 99);
    else h.set(w.pose(h.clock, h.o.woman || h.o.folds), dt || 1, dt ? h.settle > 0 ? 4.5 : w.rate ?? 12 : 99);
    h.settle = max(0, h.settle - dt);
    for (const [n, t] of Object.entries(h.tools)) t.visible = n === tool;
    const t = h.tools[tool];
    if (!t) return;
    group.worldToLocal(bone.hand_r.getWorldPosition(hand));
    group.worldToLocal(bone.hand_l.getWorldPosition(other));
    const c = CARRY[tool];
    if (c.over) t.position.set(-0.17, bone.neck_01.getWorldPosition(other).y - group.position.y + c.over, 0);
    else if (c.both) t.position.lerpVectors(hand, other, 0.5).add(c.both);
    else t.position.copy(c.left ? other : hand).add(c.at);
    t.rotation.set(c.tilt ? c.tilt(h.clock) : 0, 0, 0);
  };

  S.hideInDeck.push(root, ...people.flatMap((h) => h.m.meshes), ...flock.meshes);
  S.hideInWater.push(root, ...people.flatMap((h) => h.m.meshes), ...flock.meshes);
  let day = 0, tick = 0;
  const plan = (h) => {
    let n = h.o.day.length - 1;
    while (n > 0 && h.o.day[n][0] > day) n--;
    return h.o.day[n][0] > day ? h.o.day.at(-1) : h.o.day[n];
  };
  const live = (h, hero, dt) => {
    const { p } = h, [, to, act, carry] = plan(h), spot = SPOTS[to];
    h.pace = 0;
    if (h.spot !== spot && !h.path) {
      const pts = route(h.spot, spot, h.lane, [p.x, p.z]), far = [0];
      for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      Object.assign(h, { spot, path: pts, far, s: 0, carry: carry ?? null, next: act, high: h.spotY });
    }
    if (h.act !== act && h.spot === spot && !h.path) Object.assign(h, { act, settle: 1.2 });
    if (h.path) {
      const { path, far } = h, end = far.at(-1), d = hypot(hero.x - p.x, hero.z - p.z), ahead = abs(hero.feet - p.y) < 1 && d < 0.8 && sin(p.a) * (hero.x - p.x) + cos(p.a) * (hero.z - p.z) > 0;
      h.wait = ahead ? h.wait + dt : max(0, h.wait - dt * 0.4);
      if (!ahead || h.wait > 2.5) {
        const go = min(end - h.s, (h.carry === "pails" ? 1.15 : 1.35) * dt);
        h.s += go;
        h.pace = go / max(dt, 1e-4);
        h.gait += go * 2 * PI / 1.12;
      }
      let i = 1;
      while (i < far.length - 1 && h.s > far[i]) i++;
      const [a, b] = path[i - 1], [c, e] = path[i], k = (h.s - far[i - 1]) / (far[i] - far[i - 1] || 1);
      p.x = mix(a, c, k);
      p.z = mix(b, e, k);
      if (far[i] > far[i - 1]) p.a = atan2(c - a, e - b);
      const ground = hero.floor(p.x, p.z, max(TOP + 0.05, p.y) + 0.12), left = end - h.s, y = Number.isFinite(ground) ? ground : p.y;
      if (h.high && h.s < 0.8) p.y = mix(TOP + h.high, TOP + 0.03, ss(0.2, 0.8, h.s));
      else if (h.spot.y && left < 0.8) p.y = mix(TOP + 0.03, TOP + h.spot.y, ss(0.8, 0.2, left));
      else p.y += (y - p.y) * min(1, dt * 14);
      if (h.s >= end - 1e-4) Object.assign(h, { path: null, act: h.next, settle: 1.2, spotY: h.spot.y, carry: null }), p.a = h.spot.face;
    }
    const w = WORK[h.act], low = !h.path && !w.up, r0 = low ? 0.36 : 0.26, d = hypot(hero.x - p.x, hero.z - p.z);
    const open = d > r0 + 0.22 || abs(hero.feet - p.y) > 1.7;
    if (h.pace > 0 && h.wait > 2.5) h.solid = false;
    else if (open) h.solid = true;
    Object.assign(p.circle, { x: p.x, z: p.z, r: r0, y0: h.solid === false ? 999 : p.y, y1: h.solid === false ? 999 : p.y + (low ? 0.95 : 1.6) });
    p.home.x = p.x;
    p.home.z = p.z;
    const talks = d < 11 && (h.path || h.act !== "sleep");
    if (talks === h.listed) return;
    h.listed = talks;
    if (talks) folk.list.push(p);
    else folk.list.splice(folk.list.indexOf(p), 1);
  };
  for (const h of people) h.settle = 0, h.spotY = h.spot.y;

  const eye = new V3(), face4 = new M4();
  let dim = 0, first = true;
  const within = (hero) => ["women", "men", "store"].some((k) => {
    const o = HOMES[k];
    return hero.x > o.x0 && hero.x < o.x1 && hero.z > o.z0 && hero.z < o.z1 && hero.feet > TOP + 0.5;
  });
  return {
    groups: [outer, ...watch.groups],
    see: [...see, ...watch.see],
    household: people,
    clock: () => day,
    place(t) {
      day = t;
      for (const h of people) {
        const [, to, act] = plan(h), spot = SPOTS[to];
        Object.assign(h, { spot, act, path: null, carry: null, settle: 0, spotY: spot.y, turn: spot.face });
        Object.assign(h.p, { x: spot.at[0], z: spot.at[1], y: TOP + (spot.y ?? (/^[wm]\d|store/.test(to) ? 0.9 : /^t\d/.test(to) ? 0.5 : /loom|thread/.test(to) ? 0.16 : 0.02)), a: spot.face });
        pose(h, 0);
      }
    },
    update(hero, cam, dt) {
      watch.update(hero, cam, dt);
      const near = hero.z < -132 || hero.z < -120 && hero.feet > TOP + 6;
      outer.visible = near;
      if (first) for (const h of people) {
        const y = hero.floor(h.p.x, h.p.z, TOP + 1);
        h.p.y = h.spot.y ? TOP + h.spot.y : Number.isFinite(y) ? y : TOP;
        pose(h, 0);
      }
      first = false;
      if (!near) {
        for (const h of people) if (h.listed) h.listed = false, folk.list.splice(folk.list.indexOf(h.p), 1);
        return;
      }
      day = (day + dt) % DAY;
      meal.visible = day > 78 && day < 180;
      for (const h of people) live(h, hero, dt);
      const tan = Math.tan(cam.fov * PI / 360) * cam.aspect;
      for (const h of people) if (!h.listed) {
        eye.set(h.p.x, h.p.y + 0.7, h.p.z).applyMatrix4(cam.matrixWorldInverse);
        h.m.group.visible = eye.z < 1 && eye.z > -36 * air.reach && abs(eye.x) < -eye.z * tan + 1.5;
        if (h.m.group.visible) pose(h, dt);
      }
      if (hero.z < -150 || hero.x < -45) flock.step(hero, dt);
      tick += dt;
      flames.forEach((f, i) => {
        const t = tick + i * 3.7;
        f.scale.set(1 + 0.12 * sin(t * 11), 1 + 0.22 * sin(t * 13.7) * sin(t * 5.1), 1 + 0.12 * cos(t * 9));
        f.rotation.y = sin(t * 2.3) * 0.5;
      });
      for (let i = 0; i < PUFFS * 4; i++) {
        const src = i % 4, t = (tick / 7.5 + Math.floor(i / 4) / PUFFS + src * 0.29) % 1, out = src === 3, [x, z] = out ? [-22, -169] : FIRES[src], y = out ? 5.2 + t * 6 : 0.9 + t * 1.9, drift = out ? t * 2.6 : t * 0.4, k = (out ? 0.7 + t * 2.4 : 0.35 + t * 0.9) * min(1, t * 8) * min(1, (1 - t) * 4);
        eye.set(x + drift + 0.2 * sin(i * 2.1 + t * 5), y, z + 0.15 * cos(i * 1.7 + t * 4));
        smoke.setMatrixAt(i, face4.compose(eye, cam.quaternion, new V3(k, k, k)));
      }
      smoke.instanceMatrix.needsUpdate = true;
      if (hero.z < -138 && (hero.z < -153.5 || hero.x < -44)) {
        const held = LAMPS.filter((l) => l.light && !lights.includes(l));
        for (const l of [...held, ...lights]) l.near = hypot(l.p.x - hero.x, l.p.z - hero.z);
        held.sort((a, b) => b.near - a.near);
        const mine = [...lights].sort((a, b) => a.near - b.near);
        held.forEach((l, i) => {
          const m = mine[i], gap = l.near - m.near, edge = mine[held.length].near - m.near;
          if (gap <= 0) return;
          l.light.position.copy(m.p);
          l.power = m.full * min(1, gap / 2.5, edge / 2.5);
        });
      }
      dim += (+within(hero) - dim) * min(1, dt * 2.5);
      S.sun.intensity *= 1 - 0.75 * dim;
      S.scene.environmentIntensity *= 1 - 0.5 * dim;
    }
  };
}
