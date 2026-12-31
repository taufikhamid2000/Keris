import * as THREE from "three";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { patch } from "./shading.js";
import { bole, coconut, plot, turf } from "./plants.js";
import { inland, trail } from "./land.js";
import { road } from "./map.js";
import { box, face, lathe, strip } from "./istana.js";
import { CARVE, DARK, END, FRONT, GATE, into, KX, level, LOOK, LV, many, MID, ONE, out, POST, spin, SPOKE, SX, terrain, TH, TI, TOP, TX, TZ, YARD } from "./mason.js";
import { fronds, hoop } from "./shapes.js";
import { mix, ss } from "./sums.js";
const { min, max, abs, sin, cos, hypot } = Math, V3 = THREE.Vector3;

export function pool(b) {
  const { A, beam, courses, cover, post, slab, wallBox } = b;
  slab(KX - 1.5, KX + 1.5, 4.9, 9.3, -0.2, 0.52);
  for (const s of [-1, 1]) {
    box(A.stone, KX + s * 1.34, 0.55, 7.1, 0.4, 0.08, 4.5, [0.46, 0.4, 0.34]);
    box(A.stone, KX, 0.55, 7.1 + s * 2.05, 3.08, 0.08, 0.4, [0.46, 0.4, 0.34]);
  }
  box(A.water, KX, 0.42, 7.1, 2.5, 0.02, 4, ONE);
  for (const s of [-1, 1]) {
    wallBox(KX + s * 1.34, 4.85, KX + s * 1.34, 9.35, 0.4, -1, 0.59);
    wallBox(KX - 1.54, 7.1 + s * 2.05, KX + 1.54, 7.1 + s * 2.05, 0.4, -1, 0.59);
  }
  cover(KX - 2.35, KX + 2.35, 4.1, 10.1, (x) => 3.15 - abs(x - KX) * 0.468);
  const dippers = [];
  for (const z of [5.4, 6.5, 7.6, 8.7]) {
    slab(KX + 1.75, KX + 2.4, z - 0.28, z + 0.28, -0.2, 0.1, 0.4);
    box(A.stone, KX + 2.07, 0.07, z, 0.7, 0.08, 0.62, [0.4, 0.34, 0.29]);
    if (z !== 6.5) dippers.push([KX + 1.32, 0.6, z + 0.35]);
  }
  for (const [x, y, z] of dippers) {
    lathe(A.wood, x, y, z, 1, [[0, 0.005], [0.06, 0.01], [0.09, 0.05], [0.085, 0.09], [0.075, 0.09], [0.05, 0.03], [0, 0.02]], [0.6, 0.42, 0.28], 12);
    beam(A.wood, [x + 0.07, y + 0.07, z], [x + 0.38, y + 0.13, z + 0.06], 0.022, 0.022, [1, 0.75, 0.5]);
  }
  for (const z of [4.7, 9.5]) for (const s of [-1, 1]) {
    box(A.wood, KX + s * 1.62, 1.1, z, 0.13, 2.5, 0.13, POST);
    post(KX + s * 1.62, z, 0.09, -0.5, 2.3);
  }
  for (const s of [-1, 1]) {
    courses(A.roof, (u, t) => [KX + s * mix(2.35, 0, t), mix(2.05, 3.15, t), 7.1 + s * -u * 3], 6, 8, 0.045);
    beam(A.wood, [KX + s * 1.62, 2.34, 4.3], [KX + s * 1.62, 2.34, 9.9], 0.12, 0.14, POST);
    strip(A.wood, 1, (t) => [KX + mix(-1.7, 1.7, t), 7.1 + s * 2.6], () => 2.34, (x) => 3.1 - abs(x - KX) * 0.47, POST);
  }
  beam(A.wood, [KX, 3.22, 4.05], [KX, 3.22, 10.15], 0.18, 0.12, [0.42, 0.34, 0.29]);
}

export function well(b) {
  const { A, beam, post, world } = b;
  lathe(A.stone, KX, 0, 1.6, 1, [[0.95, -0.2], [0.95, 0.72], [0.98, 0.76], [0.98, 0.84], [0.72, 0.84], [0.72, 0.2]], [0.4, 0.25, 0.17], 20);
  A.water.add(new THREE.CylinderGeometry(0.72, 0.72, 0.02, 20), mat4([KX, 0.4, 1.6]));
  const [x, z] = out(KX, 1.6);
  hoop((o) => world.boxes.push({ ...o, y0: LV - 1, y1: LV + 0.84 }), x, z, 0.98, 0.26);
  for (const s of [-1, 1]) {
    box(A.wood, KX + s * 1.05, 1, 1.6, 0.12, 2.4, 0.12, POST);
    post(KX + s * 1.05, 1.6, 0.07, -0.2, 2.2);
  }
  beam(A.wood, [KX - 1.2, 2.2, 1.6], [KX + 1.2, 2.2, 1.6], 0.11, 0.11, POST);
  beam(A.wood, [KX, 2.2, 1.6], [KX, 1.2, 1.6], 0.025, 0.025, [0.8, 0.62, 0.42]);
  lathe(A.wood, KX, 0.92, 1.6, 1, [[0, 0], [0.13, 0], [0.16, 0.28], [0.14, 0.28], [0.11, 0.05], [0, 0.05]], [0.85, 0.6, 0.42], 12);
}

export function fence(b) {
  const { A, beam, crown, hip, r, slab, tone, wallBox } = b;
  const fenceTop = 1.02;
  const wall = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.7), dx = abs(x1 - x0) > 0.1;
    for (let j = 0; j < 4; j++) for (let i = 0; i < n + j % 2; i++) {
      const a = max(0, (i - j % 2 * 0.5) / n), b = min(1, (i + 1 - j % 2 * 0.5) / n), m = (a + b) / 2, w = l * (b - a) - 0.025, d = 0.4 + r() * 0.03;
      box(A.stone, mix(x0, x1, m), -0.12 + j * 0.27, mix(z0, z1, m), dx ? w : d, 0.25, dx ? d : w, tone(0.18, 0.4, [1, 0.58, 0.38]));
    }
    box(A.stone, (x0 + x1) / 2, fenceTop - 0.03, (z0 + z1) / 2, dx ? l + 0.5 : 0.52, 0.1, dx ? 0.52 : l + 0.5, [0.34, 0.27, 0.21]);
    wallBox(x0, z0, x1, z1, 0.5, -2, fenceTop + 0.02);
  };
  for (const s of [-1, 1]) {
    wall(s * 1.7, GATE, s * YARD, GATE);
    wall(s * YARD, END, s * YARD, GATE);
    slab(s * 1.7 - 0.36, s * 1.7 + 0.36, GATE - 0.36, GATE + 0.36, -0.2, 2, 0.36);
    box(A.stone, s * 1.7, 1, GATE, 0.6, 2.05, 0.6, [0.32, 0.2, 0.14]);
    wallBox(s * 1.34, GATE, s * 2.06, GATE, 0.72, -1, 2.05);
  }
  wall(-YARD, END, YARD, END);
  beam(A.wood, [-2.2, 2.12, GATE], [2.2, 2.12, GATE], 0.5, 0.2, DARK);
  strip(A.carve, 4, (t) => [mix(-1.35, 1.35, t), GATE + 0.02], () => 1.72, () => 2.04, CARVE, 0.66, 1.72);
  hip({ a: 2.15, b: 1.05, y: 2.2, h: 0.75, n: 4 }, { cz: GATE, k: 0.5, trim: 0.2, nu: 8, closed: false });
  hip({ a: 1.35, b: 0.04, y: 3.1, h: 1.35, n: 5 }, { cz: GATE, k: 0.45, trim: 0.18, nu: 6, closed: false });
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(A.wood, s * 0.95, 2.95, GATE + t * 0.95, 0.12, 0.7, 0.12, POST);
  crown(0, 4.4, GATE, 0.42);
}

export function menara(b) {
  const { A, beam, crown, floorOf, hip, pad, post, slab, tone, wallBox } = b;
  const UP = TOP / 8, corner = (i) => SPOKE[i % 4];
  const T = A.wood, W2 = TH - TI;
  for (const [sx, sz] of SPOKE) {
    beam(T, [TX + sx * (TH + 0.16), -0.4, TZ + sz * (TH + 0.16)], [TX + sx * (TH - 0.05), TOP + 2.35, TZ + sz * (TH - 0.05)], 0.24, 0.24, POST);
    post(TX + sx * (TH + 0.1), TZ + sz * (TH + 0.1), 0.16, -1, TOP + 3);
    box(T, TX + sx * (TI - 0.08), TOP / 2 - 0.25, TZ + sz * (TI - 0.08), 0.15, TOP + 0.3, 0.15, POST);
    slab(TX + sx * 2.26 - 0.32, TX + sx * 2.26 + 0.32, TZ + sz * 2.26 - 0.32, TZ + sz * 2.26 + 0.32, -0.3, 0.2, 0.32);
  }
  for (let i = 0; i < 8; i++) {
    const y0 = UP * i, y1 = y0 + UP, [ax, az] = corner(i), [bx, bz] = corner(i + 1), dx = (bx - ax) / 2, dz = (bz - az) / 2, nx = -dz * -1, nz = dx * -1;
    const ox = (ax + bx) / 2, oz = (az + bz) / 2, mx = TX + ox * MID, mz = TZ + oz * MID;
    const P = (t, side, y) => [mx + dx * t * TI + ox * side, y, mz + dz * t * TI + oz * side];
    if (i) {
      box(T, TX + ax * MID, y0 - 0.05, TZ + az * MID, W2 + 0.04, 0.1, W2 + 0.04, tone(0.7, 0.9, [1, 0.8, 0.62]));
      pad(TX + min(ax * TI, ax * TH), TX + max(ax * TI, ax * TH), TZ + min(az * TI, az * TH), TZ + max(az * TI, az * TH), y0);
    }
    const x = [mx - abs(dx) * TI - abs(ox) * W2 / 2, mx + abs(dx) * TI + abs(ox) * W2 / 2], z = [mz - abs(dz) * TI - abs(oz) * W2 / 2, mz + abs(dz) * TI + abs(oz) * W2 / 2];
    pad(...x, ...z, y1, (px, pz) => y0 + UP * min(1, max(0, ((px - mx) * dx + (pz - mz) * dz) / TI / 2 + 0.5)));
    for (let k = 0; k < 7; k++) {
      const t = (k + 0.5) / 7, p = P(t * 2 - 1, 0, 0), y = y0 + UP * (k + 1) / 7 - 0.02;
      box(T, p[0], y - 0.03, p[2], dx ? 0.3 : W2, 0.055, dx ? W2 : 0.3, tone(0.75, 1.05, [1, 0.82, 0.64]));
    }
    for (const s of [-1, 1]) {
      beam(T, P(-1, s * (W2 / 2 - 0.02), y0 - 0.12), P(1, s * (W2 / 2 - 0.02), y1 - 0.12), 0.08, 0.24, DARK);
      beam(T, P(-1, s * (W2 / 2 - 0.02), y0 + 0.92), P(1, s * (W2 / 2 - 0.02), y1 + 0.92), 0.08, 0.08, POST);
      beam(T, P(-1, s * (W2 / 2 - 0.02), y0 + 0.5), P(1, s * (W2 / 2 - 0.02), y1 + 0.5), 0.05, 0.06, POST);
      for (let k = 0; k < 4; k++) {
        const a = P(k / 2 - 1, s * W2 / 2, 0), b = P(k / 2 - 0.5, s * W2 / 2, 0);
        wallBox(a[0], a[2], b[0], b[2], 0.08, s > 0 && i < 4 ? -1 : y0 + UP * k / 4 - 0.3, y0 + UP * (k + 1) / 4 + 0.9);
      }
    }
    for (const [ex, ez] of [[ax, 0], [0, az]]) {
      const a = [TX + ax * TH, TZ + az * TH], b = ex ? [TX + ax * TH, TZ + az * TI] : [TX + ax * TI, TZ + az * TH];
      if (!i && ex) continue;
      for (const h of [0.5, 0.92]) beam(T, [a[0], y0 + h, a[1]], [b[0], y0 + h, b[1]], 0.07, 0.07, POST);
      wallBox(a[0], a[1], b[0], b[1], 0.08, i < 4 ? -1 : y0 - 0.3, y0 + 1);
    }
  }
  for (let j = 0; j < 4; j++) for (let s = 0; s < 4; s++) {
    const y = 0.2 + j * 2.25, a = spin(s, -TH - 0.06, TH + 0.06, TX, TZ), b = spin(s, TH + 0.06, TH + 0.06, TX, TZ);
    beam(T, [a[0], y + 2.2, a[1]], [b[0], y + 2.2, b[1]], 0.14, 0.18, DARK);
    if (j || s !== 3) beam(T, [a[0], y, a[1]], [b[0], y + 2.1, b[1]], 0.06, 0.08, POST);
  }
  const plate = [[-LOOK, LOOK, -LOOK, -TH], [-LOOK, -TH, -TH, LOOK], [-TH, LOOK, TH, LOOK], [TH, LOOK, -TH, TH], [-TI, 0.6, -TI, TH], [0.6, TH, -TH, TH], [-TH, -TI, TI, TH]];
  for (const [x0, x1, z0, z1] of plate) {
    floorOf(TX + x0, TX + x1, TZ + z0, TZ + z1, TOP, 0.24, T);
    box(T, TX + (x0 + x1) / 2, TOP - 0.09, TZ + (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, DARK);
    pad(TX + x0, TX + x1, TZ + z0, TZ + z1, TOP);
  }
  const rail = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.26);
    for (const h of [0.95, 0.14]) beam(T, [TX + x0, TOP + h, TZ + z0], [TX + x1, TOP + h, TZ + z1], 0.09, 0.08, POST);
    for (let i = 0; i <= n; i++) box(T, TX + mix(x0, x1, i / n), TOP + 0.54, TZ + mix(z0, z1, i / n), 0.05, 0.8, 0.05, [0.85, 0.66, 0.5]);
    wallBox(TX + x0, TZ + z0, TX + x1, TZ + z1, 0.1, TOP - 0.2, TOP + 1);
  };
  const E = LOOK - 0.08;
  rail(-E, -E, E, -E);
  rail(E, -E, E, E);
  rail(E, E, -E, E);
  rail(-E, E, -E, -E);
  rail(-TH, -TH, -TH, TI);
  rail(-TI, -TI, -TI, TI);
  rail(-TI, -TI, 0.6, -TI);
  rail(0.6, -TI, 0.6, -TH);
  rail(0.6, -TH, -TH, -TH);
  for (const [sx, sz] of SPOKE) beam(T, [TX + sx * TH, TOP - 1.1, TZ + sz * TH], [TX + sx * (LOOK - 0.1), TOP - 0.15, TZ + sz * (LOOK - 0.1)], 0.13, 0.15, POST);
  for (let s = 0; s < 4; s++) {
    const a = spin(s, -TH - 0.3, TH, TX, TZ), b = spin(s, TH + 0.3, TH, TX, TZ);
    beam(T, [a[0], TOP + 2.35, a[1]], [b[0], TOP + 2.35, b[1]], 0.18, 0.2, DARK);
  }
  hip({ a: 3.3, b: 1.3, y: TOP + 2.05, h: 1.6, n: 7 }, { cx: TX, cz: TZ, k: 0.7, trim: 0.28, nu: 12 });
  hip({ a: 1.75, b: 0.04, y: TOP + 3.75, h: 2.3, n: 7 }, { cx: TX, cz: TZ, k: 0.6, trim: 0.24, nu: 8 });
  for (let s = 0; s < 4; s++) strip(A.carve, 2, (t) => spin(s, mix(-1.35, 1.35, t), 1.35, TX, TZ), () => TOP + 3.45, () => TOP + 4.2, CARVE, 0.75, TOP + 3.45);
  crown(TX, TOP + 5.95, TZ, 0.6);
}

export function trees(b) {
  const { M, body, post, see } = b;
  const kembang = new GB(), petals = new GB();
  const tree = (x, z, k, seed) => {
    const q = rng(seed), y = level(x, z);
    const grow = (p, d, l, w, n) => {
      const e = p.clone().addScaledVector(d, l);
      const limb = new THREE.CylinderGeometry(w * 0.4, w * 0.56, l * 1.04, 8, 1);
      kembang.add(limb, new THREE.Matrix4().compose(p.clone().lerp(e, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d), new V3(1, 1, 1)), { tint: [0.5, 0.45, 0.4] });
      if (n) for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + q() * 1.4;
        grow(e, new V3(cos(a) * 0.75, 0.6 + q() * 0.3, sin(a) * 0.75).normalize(), l * (0.6 + q() * 0.25), w * 0.68, n - 1);
      } else {
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4, u = 0.25 + q() * 0.55, dir = new V3(cos(a) * cos(u), sin(u), sin(a) * cos(u)), side = new V3(-sin(a), 0, cos(a)).multiplyScalar(0.075), tip = e.clone().addScaledVector(dir, 0.42), mid = e.clone().addScaledVector(dir, 0.24), g = 0.8 + q() * 0.5;
          face(petals, [e.toArray(), mid.clone().add(side).toArray(), tip.toArray(), mid.sub(side).toArray()], Array(4).fill([0, 0]), [0.05 * g, 0.1 * g, 0.035 * g]);
        }
        for (let i = 0; i < 5; i++) {
          const c = e.clone().add(new V3((q() - 0.5) * 0.3, 0.16 + q() * 0.1, (q() - 0.5) * 0.3));
          for (let j = 0; j < 5; j++) {
            const a = j * 1.257, t = (s, l) => [c.x + cos(a + s) * l, c.y + 0.02, c.z + sin(a + s) * l];
            face(petals, [c.toArray(), t(0.5, 0.05), t(0, 0.085), t(-0.5, 0.05)], Array(4).fill([0, 0]), [0.95, 0.86, 0.6]);
          }
        }
      }
    };
    grow(new V3(x, y - 0.2, z), new V3(0.08, 1, 0.05).normalize(), 1.5 * k, 0.22 * k, 3);
    post(x + 0.05, z, 0.16 * k, y - 0.5, y + 1.8 * k);
    for (let i = 0; i < 40; i++) {
      const a = q() * 6.3, d = q() * 2.6, px = x + cos(a) * d, pz = z + sin(a) * d;
      if (abs(px) < SX + 0.2 && pz < FRONT + 0.2) continue;
      for (let j = 0; j < 5; j++) {
        const b = j * 1.257 + a, t = (s, l) => [px + cos(b + s) * l, level(px, pz) + 0.03, pz + sin(b + s) * l];
        face(petals, [[px, level(px, pz) + 0.02, pz], t(0.5, 0.045), t(0, 0.075), t(-0.5, 0.045)], Array(4).fill([0, 0]), [0.8, 0.72, 0.5]);
      }
    }
  };
  tree(-6.6, 15.9, 1.15, 3);
  tree(11.2, 5.5, 1.3, 8);
  tree(-11, -7, 1.25, 12);
  many(body, kembang, M.wood);
  see.push(many(body, petals, M.leaf));
}

export function lawn({ M, land, r, see, world }, misty) {
  const gb = new GB(), X0 = -86, X1 = -29.4, Z0 = -61.4, Z1 = -14, nx = 84, nz = 70, g = new THREE.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position, U = g.attributes.uv, K = [];
  for (let i = 0; i < P.count; i++) {
    const x = mix(X0, X1, P.getX(i) + 0.5), z = mix(Z1, Z0, P.getY(i) + 0.5), [a, b] = into(x, z);
    P.setXYZ(i, x, terrain(x, z), z);
    U.setXY(i, x * 0.4, z * 0.4);
    const yard = (1 - ss(YARD - 1.6, YARD - 0.2, abs(a))) * ss(END, END + 1.4, b) * (1 - ss(GATE - 1, GATE, b)), way = max(1 - ss(0.6, 1.8, trail(x, z)), 1 - ss(-0.3, 1.2, road(x, z))), lead = b > 12 && b < 19 ? 1 - ss(1.4, 2.6, abs(a)) : 0, k = 0.7 + r() * 0.45, trod = max(way, lead, yard * 0.62);
    K.push(min(1, trod * k), mix(0.7, 0.3, min(1, trod * 1.1)), 0);
  }
  const grass = turf(plot(g, K, nx + 1, nz + 1), misty, (x, z) => {
    const [a, b] = into(x, z);
    return abs(a) < YARD + 0.4 && b > END - 0.4 && b < GATE + 0.4;
  });
  for (const o of grass.meshes) {
    land.add(o);
    see.push(o);
  }
  g.computeVertexNormals();
  gb.add(g, new THREE.Matrix4());
  const seen = new Map();
  g.index.array.forEach((s) => seen.has(s) || seen.set(s, seen.size));
  for (const [s, d] of seen) for (let k = 0; k < 3; k++) gb.c[d * 3 + k] = K[s * 3 + k];
  many(land, gb, M.earth);
  world.floors.push({ x0: -85.9, x1: -29.4, z0: -61.4, z1: -14.1, y: LV + 0.4, at: (x, z) => inland(x, z) < -9.4 ? -Infinity : terrain(x, z) });
  (world.sanctuary ??= []).push({ x0: -66.4, x1: -31.5, z0: -61.2, z1: -32.5 });
  return grass;
}

export function planting({ M, body, land, post, r, see, world }, goods, misty) {
  const palms = [], ferns = [], spot = (x, z, s = 0) => [x, terrain(x, z) - s, z];
  for (let i = 0; i < 44; i++) {
    const west = i < 30, x = west ? -68 - r() * 17 : -66 + r() * 34, z = west ? -60 + r() * 33 : -31.9 + r() * 1.8;
    palms.push({ m: mat4(spot(x, z, 0.2), r() * 6.3, 0.75 + r() * 0.6, (r() - 0.5) * 0.16, (r() - 0.5) * 0.16), c: new THREE.Color().setScalar(0.7 + r() * 0.5) });
    fronds(world, palms.at(-1).m, land.position);
  }
  many(land, bole(), M.plant, palms);
  see.push(many(land, coconut(new V3(0.9, 9, 0), 22, 1.12, true), M.plant, palms));
  for (let i = 0; i < 90; i++) {
    const k = i % 3, [x, z] = k === 0 ? out(12.9 - r() * 0.5, END + 0.6 + r() * 22) : k === 1 ? out(-YARD - 0.7 - r() * 1.6, END + r() * 32) : out(-12.8 + r() * 25, END + 0.6 + r() * 0.6);
    ferns.push(mat4(spot(x, z, 0.05), r() * 6.3, 1 + r() * 1.3));
  }
  const fern = goods.ferna[0];
  see.push(many(land, fern.geo, fern.mat, ferns));
  const jars = [];
  for (const [x, z, k] of [[KX + 1.9, 4.2, 2.3], [KX + 2.3, 3.6, 1.8], [KX - 0.3, 3.4, 2.1], [6.3, 10.6, 2.1], [-2.6, 14.2, 1.6]]) {
    const y = level(x, z);
    jars.push(mat4([x, y, z], x, k));
    post(x, z, 0.12 * k, y - 0.1, y + 0.31 * k);
  }
  const jar = goods.jar[0];
  see.push(many(body, jar.geo, misty(patch(Object.assign(jar.mat.clone(), { color: new THREE.Color(0.42, 0.26, 0.16) }), "prop", { shade: 1 })), jars));
}
