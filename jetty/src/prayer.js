import * as THREE from "three";
import { GB, mat4 } from "./kit.js";
import { BUD, box, face, lathe, strip } from "./istana.js";
import { BACK, BX, BZ, CARVE, DARK, F, FRONT, H, HW, lean, LV, many, N, ONE, out, POST, rise, RUN, spin, STEP, SX, TIERS, WALL } from "./mason.js";
import { PEOPLE } from "./jemaah.js";
import { mix } from "./sums.js";
const { max, abs, sin, cos, hypot, PI } = Math, V3 = THREE.Vector3;

export function roof(b) {
  const { A, C, beam, courses, cover, crown, hip } = b;
  TIERS.forEach((T, i) => {
    hip(T, { k: 1 - i * 0.12, inside: true, nu: 26 - i * 6 });
    if (i) {
      const U = TIERS[i - 1], e = U.b + 0.16, lo = rise(U, e) - 0.15, hi = rise(T, e) - 0.05, n = 5 - i;
      for (let s = 0; s < 4; s++) {
        const at = (t) => spin(s, mix(-e, e, t), e);
        strip(C.hallCarve, n * 2, at, () => lo + 0.25, () => hi - 0.16, CARVE, hi - lo - 0.4, lo + 0.25);
        for (const y of [lo + 0.15, hi - 0.1]) beam(C.hall, [at(0)[0], y, at(0)[1]], [at(1)[0], y, at(1)[1]], 0.2, 0.22, HW);
        for (let k = 0; k <= n; k++) {
          const [x, z] = at(k / n);
          box(C.hall, x, (lo + hi) / 2, z, 0.16, hi - lo, 0.16, HW);
        }
      }
    }
    for (let s = 0; s < 4; s++) for (let x = -Math.floor(T.a / 1.05) * 1.05 + 0.525; x < T.a - 0.3; x += 1.05) {
      const a = T.a - 0.12, b = max(T.b, abs(x) + 0.1);
      if (a - b < 0.4) continue;
      const m = (a + b) / 2, P = (e) => {
        const [px, pz] = spin(s, x, e);
        return [px, rise(T, e) - 0.14, pz];
      };
      beam(C.hall, P(a), P(m), 0.1, 0.15, HW);
      beam(C.hall, P(m), P(b), 0.1, 0.15, HW);
    }
  });
  const peak = TIERS[2].y + TIERS[2].h;
  crown(0, peak - 0.22, 0, 1.15);
  cover(-8.3, 8.3, 7.9, 12.7, lean, true);
  courses(A.roof, (u, t) => [u * 8.3, mix(lean(0, 12.7), lean(0, 7.9), t), mix(12.7, 7.9, t)], 9, 22);
  strip(A.carve, 20, (t) => [mix(-8.3, 8.3, t), 12.72], () => lean(0, 12.7) - 0.26, () => lean(0, 12.7) + 0.1, [1.4, 1.12, 0.76], 0.72, lean(0, 12.7) - 0.26);
  for (const s of [-1, 1]) face(A.wood, [[s * 8.2, F + 2.02, 12.66], [s * 8.2, F + 3.4, 7.9], [s * 8.2, F + 3.2, 7.9], [s * 8.2, F + 1.84, 12.66]], [[0, 0], [0, 3], [0.15, 3], [0.15, 0]], DARK);
  for (let x = -7.8; x < 8; x += 1.04) beam(C.hall, [x, lean(x, 12.5) - 0.1, 12.5], [x, lean(x, 8) - 0.1, 8], 0.09, 0.13, HW);
}

export function walls(b) {
  const { A, M, beam, body, tone, wallBox } = b;
  const bay = H * 2 / 5, W = { wood: new GB(), carve: new GB() }, D = { wood: new GB(), carve: new GB() }, e = bay / 2;
  const planks = (gb, x0, x1, y0, y1) => {
    const n = max(1, Math.round((x1 - x0) / 0.36)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) box(gb, x0 + w * (i + 0.5), (y0 + y1) / 2, i % 2 * 0.02, w, y1 - y0, 0.08, tone(0.7, 1.05, [1, 0.78, 0.6]));
  };
  const panel = (gb, y, w, h, s, z = 0.07) => {
    for (const k of [-1, 1]) face(gb, [[-w / 2, y - h / 2, k * z], [w / 2, y - h / 2, k * z], [w / 2, y + h / 2, k * z], [-w / 2, y + h / 2, k * z]], [[0.5 - w / s / 2, 0], [0.5 + w / s / 2, 0], [0.5 + w / s / 2, h / s], [0.5 - w / s / 2, h / s]], CARVE);
  };
  planks(W.wood, -e, e, 0, 0.72);
  planks(W.wood, -e, -0.95, 0.72, 2.5);
  planks(W.wood, 0.95, e, 0.72, 2.5);
  planks(W.wood, -e, e, 2.5, WALL);
  for (const y of [0.72, 2.5]) box(W.wood, 0, y, 0, 2.16, 0.12, 0.24, POST);
  for (const x of [-0.98, 0.98]) box(W.wood, x, 1.6, 0, 0.12, 1.8, 0.2, POST);
  for (let i = 0; i < 7; i++) lathe(W.wood, -0.75 + i * 0.25, 0.78, 0, 1, [[0.035, 0], [0.035, 0.4], [0.055, 0.5], [0.03, 0.6], [0.05, 0.84], [0.03, 1.08], [0.055, 1.18], [0.035, 1.28], [0.035, 1.68]], [0.9, 0.7, 0.52], 6);
  panel(W.carve, 3.02, 2.3, 0.72, 0.72);
  panel(W.carve, 0.38, 2.3, 0.46, 0.92);
  planks(D.wood, -e, -0.95, 0, 2.7);
  planks(D.wood, 0.95, e, 0, 2.7);
  planks(D.wood, -e, e, 2.7, WALL);
  for (const x of [-0.95, 0.95]) box(D.wood, x, 1.35, 0, 0.18, 2.7, 0.32, POST);
  box(D.wood, 0, 2.7, 0, 2.3, 0.2, 0.34, POST);
  panel(D.carve, 3.2, 2.3, 0.72, 0.72, 0.09);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(D.wood, s * (1.02 + i * 0.005), 1.3, 0.24 + i * 0.21, 0.05, 2.5, 0.2, tone(0.8, 1.05, [1, 0.76, 0.56]));
    for (const y of [0.4, 2.1]) box(D.wood, s * 1.07, y, 0.55, 0.05, 0.1, 0.84, POST);
  }
  const windows = [], doors = [];
  for (let i = -2; i <= 2; i++) {
    (abs(i) < 2 ? doors : windows).push(mat4([i * bay, F, H]));
    if (i) windows.push(mat4([i * bay, F, -H], PI));
    for (const s of [-1, 1]) (i ? windows : doors).push(mat4([s * H, F, i * bay], s * PI / 2));
  }
  for (const [g, list] of [[W, windows], [D, doors]]) {
    many(body, g.wood, M.hall, list);
    many(body, g.carve, M.hallCarve, list);
  }
  for (let s = 0; s < 4; s++) {
    const a = spin(s, -H - 0.2, H), b = spin(s, H + 0.2, H);
    beam(A.wood, [a[0], F + WALL + 0.08, a[1]], [b[0], F + WALL + 0.08, b[1]], 0.26, 0.24, DARK);
    strip(A.wood, 6, (t) => spin(s, mix(-H, H, t), H), () => F + WALL, () => rise(TIERS[0], H) - 0.05, POST);
    for (let i = 0; i < 6; i++) {
      const [x, z] = spin(s, (i - 2.5) * bay, H);
      if (i < 5) box(A.wood, x, F + WALL / 2, z, 0.26, WALL, 0.26, POST);
    }
    const o = s % 2 ? -1 : 1, [px, pz] = spin(s, 0, H);
    if (s === 2) {
      for (const k of [-1, 1]) wallBox(k * 0.85, -H, k * H, -H, 0.24, F - 0.4, F + 4.4);
      continue;
    }
    let from = -H;
    for (const c of [...s ? [0] : [-bay, 0, bay], null]) {
      const to = c === null ? H : c - 0.98;
      s ? wallBox(px, from, px, to, 0.24, F - 0.4, F + 4.4) : wallBox(from, H, to, H, 0.24, F - 0.4, F + 4.4);
      from = to + 1.96;
      if (c === null) continue;
      s ? wallBox(px, to, px, from, 0.24, F + 2.6, F + 4.4) : wallBox(to, H, from, H, 0.24, F + 2.6, F + 4.4);
      for (const k of [-1, 1]) s ? wallBox(px, k * 1.05, px + Math.sign(px), k * 1.05, 0.1, F, F + 2.6) : wallBox(c + k * 1.05, H, c + k * 1.05, H + 1, 0.1, F, F + 2.6);
    }
  }
}

export function plinth(b) {
  const { A, M, body, floorOf, pad, slab, wallBox } = b;
  slab(-SX, SX, BACK, FRONT, -0.25, F - 0.1);
  box(A.stone, 0, F - 0.06, (BACK + FRONT) / 2, SX * 2 + 0.14, 0.1, FRONT - BACK + 0.14, [0.4, 0.33, 0.27]);
  for (let i = 0; i < 5; i++) {
    const y = F - i * 0.18, z = FRONT + 0.05 + (i + 0.5) * RUN / 5;
    slab(-STEP, STEP, z - 0.17, z + 0.17, -0.2, y - 0.06);
    box(A.stone, 0, y - 0.03, z, STEP * 2 + 0.08, 0.07, 0.38, [0.42, 0.35, 0.29]);
  }
  for (const s of [-1, 1]) {
    slab(s * (STEP + 0.2) - 0.18, s * (STEP + 0.2) + 0.18, FRONT, FRONT + 1.5, -0.25, F + 0.16, 0.5);
    box(A.stone, s * (STEP + 0.2), F + 0.2, FRONT + 0.74, 0.44, 0.08, 1.6, [0.4, 0.33, 0.27]);
    lathe(A.stone, s * (STEP + 0.2), F + 0.7 - F / 2, FRONT + 1.2, 0.5, [[0, 0], [0.26, 0], [0.3, 0.12], [0.16, 0.3], [0.24, 0.46], [0.12, 0.66], [0, 0.8]], [0.42, 0.34, 0.28], 12);
    wallBox(s * (STEP + 0.2), FRONT - 0.05, s * (STEP + 0.2), FRONT + RUN, 0.36, -1, F + 0.25);
  }
  wallBox(-SX, (BACK + FRONT) / 2 - 0.13, SX, (BACK + FRONT) / 2 - 0.13, FRONT - BACK - 0.26, -1, F);
  pad(-SX, SX, BACK, FRONT, F);
  pad(-STEP, STEP, FRONT, FRONT + RUN, F, (x, z) => F * (1 - (z - FRONT) / RUN));
  const boards = new GB();
  floorOf(-H, H, -H, H, F + 0.005, 0.36, boards);
  floorOf(-H - 0.1, H + 0.1, H, 11.6, F + 0.005, 0.36, boards);
  many(body, boards, M.boards);
}

export function posts(b) {
  const { A, C, M, beam, body, inner, post, r, wallBox } = b;
  const column = (seg, prof, ring) => {
    const gb = new GB(), g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), seg), U = g.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 1.2, g.attributes.position.getY(i) * ring);
    gb.add(g, new THREE.Matrix4());
    return gb;
  };
  const stand = (x, z, y0, y1, a, c = [0.78, 0.54, 0.4]) => ({ m: mat4([x, y0, z], r() * 6, [a, y1 - y0, a]), c: new THREE.Color(...c) });
  const PROF = [[1.5, 0], [1.5, 0.014], [1.16, 0.03], [1, 0.05], [1, 0.4], [0.92, 1]], great = [], ring = [], rows = [];
  for (const x of [-2.5, 2.5]) for (const z of [-2.5, 2.5]) {
    great.push(stand(x, z, F, rise(TIERS[1], 2.5) + 0.7, 0.32));
    post(x, z, 0.34, F - 0.1, F + 5);
  }
  for (const [x, z] of [[4.3, 4.3], [4.3, 2.5], [2.5, 4.3]]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    ring.push(stand(a * x, b * z, F, rise(TIERS[0], 4.3) - 0.1, 0.2));
    post(a * x, b * z, 0.22, F - 0.1, F + 5);
  }
  many(inner, column(14, PROF, 6), M.hall, great);
  many(inner, column(10, PROF, 4), M.hall, ring);
  const sleeve = new GB();
  sleeve.add(new THREE.CylinderGeometry(0.335, 0.335, 0.6, 14, 1, true), mat4([0, 2.75, 0]), { tint: CARVE });
  const bands = new GB();
  for (const y of [0.52, 2.4, 3.1]) bands.add(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14, 1, true), mat4([0, y, 0]));
  const feet = great.map(({ m }) => mat4([m.elements[12], F, m.elements[14]]));
  many(inner, sleeve, M.hallCarve, feet);
  many(inner, bands, M.gold, feet);
  for (const [q, y, w] of [[4.3, rise(TIERS[0], 4.3) - 0.2, 0.26], [2.5, F + 5.4, 0.24], [2.5, F + 9.1, 0.26]]) for (let s = 0; s < 4; s++) {
    const a = spin(s, -q - 0.4, q), b = spin(s, q + 0.4, q);
    beam(C.hall, [a[0], y, a[1]], [b[0], y, b[1]], w, w + 0.06, HW);
    if (q > 4) strip(C.hallCarve, 8, (t) => spin(s, mix(-q, q, t), q), () => y - 0.62, () => y - 0.14, CARVE, 1, y - 0.62);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    beam(C.hall, [s * 2.5, F + 5.4, t * 2.5], [s * 4.4, F + 5.4, t * 2.5], 0.2, 0.24, HW);
    beam(C.hall, [s * 2.5, F + 5.4, t * 2.5], [s * 2.5, F + 5.4, t * 4.4], 0.2, 0.24, HW);
    beam(C.hall, [s * 4.3, F + 3.9, t * 4.3], [s * 7.1, F + 3.9, t * 4.3], 0.18, 0.22, HW);
    beam(C.hall, [s * 4.3, F + 3.9, t * 4.3], [s * 4.3, F + 3.9, t * 7.1], 0.18, 0.22, HW);
  }

  const outside = [];
  for (const x of [1.9, 4.5, 7.05]) for (const s of [-1, 1]) {
    outside.push(stand(s * x, 11.4, F, lean(0, 11.4) - 0.1, 0.14));
    post(s * x, 11.4, 0.16, F - 0.1, F + 2.4);
  }
  many(body, column(10, PROF, 3), M.wood, outside);
  beam(A.wood, [-7.5, lean(0, 11.4) - 0.16, 11.4], [7.5, lean(0, 11.4) - 0.16, 11.4], 0.2, 0.22, DARK);
  strip(A.carve, 14, (t) => [mix(-7.05, 7.05, t), 11.4], () => lean(0, 11.4) - 0.62, () => lean(0, 11.4) - 0.26, CARVE, 0.75, lean(0, 11.4) - 0.62);
  const railing = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.2);
    for (const [y, h] of [[0.74, 0.09], [0.12, 0.07]]) beam(A.wood, [x0, F + y, z0], [x1, F + y, z1], 0.1, h, POST);
    for (let i = 1; i < n; i++) box(A.wood, mix(x0, x1, i / n), F + 0.43, mix(z0, z1, i / n), 0.045, 0.58, 0.045, [0.85, 0.66, 0.5]);
    wallBox(x0, z0, x1, z1, 0.12, F - 0.3, F + 0.8);
  };
  for (const s of [-1, 1]) {
    railing(s * 1.9, 11.4, s * 7.05, 11.4);
    railing(s * 7.05, 11.4, s * 7.05, 8.4);
  }
}

export function mihrab(b) {
  const { C, beam, floorOf, hip, pad, slab, tone, wallBox } = b;
  slab(-1.15, 1.15, N - 0.1, -SX + 0.4, -0.25, F - 0.1);
  floorOf(-0.95, 0.95, N, -H, F + 0.005, 0.32, C.hall);
  pad(-0.9, 0.9, N, BACK + 0.05, F);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) box(C.hall, s * 0.97, F + 1.65, -H - 0.18 - i * 0.35, 0.08, 3.3, 0.345, tone(0.75, 1, [1, 0.76, 0.58]));
    wallBox(s * 0.97, -H, s * 0.97, N, 0.12, F - 1, F + 3.3);
    lathe(C.gold, s * 1.02, F, -H + 0.24, 1, [[0, 0], [0.13, 0], [0.13, 0.08], [0.07, 0.16], [0.06, 1], [0.09, 1.08], [0.06, 1.16], [0.06, 2.1], [0.12, 2.24], [0, 2.26]], ONE, 12);
    strip(C.hallCarve, 1, (t) => [s * mix(1.16, 1.5, t), -H + 0.13], () => F + 0.1, () => F + 3.2, CARVE, 1.1, F);
    box(C.gold, s * 1.53, F + 1.65, -H + 0.13, 0.04, 3.2, 0.05, ONE);
  }
  wallBox(-0.97, N, 0.97, N, 0.12, F - 1, F + 3.3);
  for (let i = 0; i < 6; i++) box(C.hall, -0.81 + i * 0.324, F + 1.65, N, 0.32, 3.3, 0.08, tone(0.75, 1, [1, 0.76, 0.58]));
  strip(C.hallCarve, 1, (t) => [mix(-0.74, 0.74, t), N + 0.06], () => F + 0.5, () => F + 2.6, [1.2, 0.95, 0.66], 1.48, F + 0.5);
  const arch = (x) => 2.5 - 0.62 * (1 - Math.sqrt(max(0, 1 - (x / 0.93) ** 2)));
  for (let i = 0; i < 16; i++) {
    const a = mix(-0.93, 0.93, i / 16), b = mix(-0.93, 0.93, (i + 1) / 16), z = -H + 0.15;
    face(C.hallCarve, [[a, F + arch(a), z], [b, F + arch(b), z], [b, F + 3.3, z], [a, F + 3.3, z]], [[a / 1.4 + 0.5, 0.3 + arch(a) / 3], [b / 1.4 + 0.5, 0.3 + arch(b) / 3], [b / 1.4 + 0.5, 1.5], [a / 1.4 + 0.5, 1.5]], [1.25, 1, 0.7]);
    beam(C.gold, [a, F + arch(a), z + 0.02], [b, F + arch(b), z + 0.02], 0.06, 0.05, ONE);
  }
  for (const s of [-1, 1]) for (const x of [1.05, 1.28]) box(C.hall, s * (x + 0.05), F + WALL / 2, -H, 0.23, WALL, 0.08, tone(0.8, 1, [1, 0.78, 0.6]));
  for (let i = 0; i < 6; i++) box(C.hall, -0.81 + i * 0.324, F + 3.7, -H, 0.32, 0.84, 0.08, tone(0.8, 1, [1, 0.78, 0.6]));
  box(C.hall, 0, F - 0.004, 2.1, H * 2, 0.01, H * 2 + 4.6, [0.16, 0.12, 0.1]);
  box(C.gold, 0, F + 3.32, -H + 0.16, 3.1, 0.07, 0.08, ONE);
  strip(C.hallCarve, 3, (t) => [mix(-1.5, 1.5, t), -H + 0.15], () => F + 3.36, () => F + 3.95, CARVE, 0.6, F + 3.36);
  box(C.hall, 0, F + 3.34, -H - 0.88, 2, 0.08, 1.8, HW);
  hip({ a: 1.32, b: 0.05, y: F + 2.95, h: 1.5, n: 6 }, { cz: -H - 1.5, k: 0.4, trim: 0.2, nu: 6 });
}

export function mimbar(b) {
  const { C, beam, cloth, post, tone, wallBox } = b;
  const MX = 3.35;
  for (let i = 0; i < 4; i++) box(C.hall, MX, F + 0.13 * (i + 1), -5.05 - i * 0.3, 0.86, 0.26 * (i + 1), 0.3, tone(0.8, 1, [1, 0.74, 0.54]));
  box(C.hall, MX, F + 0.65, -6.62, 0.98, 1.3, 0.96, HW);
  for (const s of [-1, 1]) {
    const x = MX + s * 0.47;
    face(C.hallCarve, [[x, F + 0.02, -4.95], [x, F + 0.02, -6.15], [x, F + 1.85, -6.15], [x, F + 0.72, -4.95]], [[0, 0], [1, 0], [1, 1.5], [0, 0.6]], CARVE);
    face(C.hallCarve, [[x + s * 0.03, F + 0.05, -6.15], [x + s * 0.03, F + 0.05, -7.08], [x + s * 0.03, F + 1.28, -7.08], [x + s * 0.03, F + 1.28, -6.15]], [[0, 0], [0.75, 0], [0.75, 1], [0, 1]], [1.2, 1, 0.75]);
    beam(C.gold, [x, F + 0.76, -4.92], [x, F + 1.9, -6.15], 0.07, 0.06, ONE);
    for (const z of [-6.17, -7.05]) {
      box(C.hall, x, F + 2, z, 0.08, 1.5, 0.08, HW);
      lathe(C.gold, x, F + 2.98, z, 0.24, BUD, ONE, 8);
    }
    lathe(C.gold, x, F + 0.7, -4.95, 0.3, BUD, ONE, 8);
  }
  for (let s = 0; s < 4; s++) {
    const a = spin(s, -0.62, 0.62, MX, -6.61), b = spin(s, 0.62, 0.62, MX, -6.61), c = [MX, F + 3.75, -6.61];
    face(C.hallCarve, [[a[0], F + 2.75, a[1]], [b[0], F + 2.75, b[1]], c], [[0, 0], [1, 0], [0.5, 1]], CARVE);
    face(C.hallCarve, [[a[0], F + 2.6, a[1]], [b[0], F + 2.6, b[1]], [b[0], F + 2.77, b[1]], [a[0], F + 2.77, a[1]]], [[0, 0.66], [1.5, 0.66], [1.5, 0.98], [0, 0.98]], [1.5, 1.2, 0.8]);
  }
  lathe(C.gold, MX, F + 3.68, -6.61, 0.42, BUD, ONE, 8);
  cloth(MX, F + 1.32, -6.6, 0.8, 0.7, [0.1, 0.2, 0.12]);
  for (let i = 0; i < 4; i++) wallBox(MX - 0.43, -5.05 - i * 0.3, MX + 0.43, -5.05 - i * 0.3, 0.3, F - 0.1, F + 0.26 * (i + 1));
  wallBox(MX - 0.49, -6.62, MX + 0.49, -6.62, 0.96, F - 0.1, F + 1.3);
  for (const s of [-1, 1]) for (const [a, b, y] of [[-4.95, -5.55, 1.2], [-5.55, -6.15, 1.8], [-6.15, -7.08, 1.3]]) wallBox(MX + s * 0.47, a, MX + s * 0.47, b, 0.08, F - 0.1, F + y);
  for (const s of [-1, 1]) for (const z of [-6.17, -7.05]) post(MX + s * 0.47, z, 0.05, F + 1.2, F + 2.75);
  wallBox(MX - 0.6, -6.61, MX + 0.6, -6.61, 1.2, F + 2.6, F + 3.2);
}

export function mats({ cloth }) {
  const TINTS = [[0.4, 0.29, 0.14], [0.34, 0.25, 0.13]];
  for (const [k, z] of [-4.75, -2.95, -1.15, 0.65, 2.45].entries()) for (const [x, w] of k === 0 ? [[-0.85, 6.2]] : [[0, 9.6]]) {
    cloth(x, F + 0.02, z, w, 1.62, TINTS[k % 2]);
    for (const s of [-1, 1]) cloth(x, F + 0.026, z + s * 0.68, w - 0.1, 0.09, [0.3, 0.07, 0.04]);
    for (let i = 0; i < Math.round(w / 1.05); i++) cloth(x - w / 2 + 0.55 + i * (w - 1.1) / (Math.round(w / 1.05) - 1), F + 0.027, z, 0.05, 1.1, [0.22, 0.17, 0.09]);
  }
  cloth(0, F + 0.03, -7.5, 1.1, 1.9, [0.1, 0.17, 0.11]);
  cloth(0, F + 0.036, -7.5, 0.86, 1.6, [0.3, 0.08, 0.045]);
  cloth(4.1, F + 0.02, 9.8, 2.8, 1.7, TINTS[0]);
  for (const s of [-1, 1]) cloth(4.1, F + 0.026, 9.8 + s * 0.72, 2.7, 0.08, [0.09, 0.14, 0.2]);
}

export function books(b) {
  const { C, beam, wallBox, world } = b;
  const rehal = (x, z, a, open = true) => {
    const m = mat4([x, F + 0.03, z], a), at = (p) => new V3(...p).applyMatrix4(m).toArray();
    for (const s of [-1, 1]) {
      beam(C.hall, at([s * -0.1, 0.02, 0]), at([s * 0.17, 0.3, 0]), 0.26, 0.025, [1.1, 0.78, 0.5]);
      if (!open) continue;
      const g = new THREE.BoxGeometry(0.2, 0.022, 0.27);
      C.cloth.add(g, m.clone().multiply(mat4([s * 0.095, 0.29, 0], 0, 1, 0, s * 0.62)), { tint: [0.95, 0.86, 0.66] });
      C.cloth.add(new THREE.BoxGeometry(0.215, 0.012, 0.29), m.clone().multiply(mat4([s * 0.103, 0.272, 0], 0, 1, 0, s * 0.62)), { tint: [0.2, 0.05, 0.03] });
    }
    const [wx, wz] = out(x, z);
    world.circles.push({ x: wx, z: wz, r: 0.18, y0: LV + F - 0.1, y1: LV + F + 0.35 });
  };
  for (const { at: [x, z], face: a, pose } of PEOPLE) if (pose === "read") rehal(x + sin(a) * 0.62, z + cos(a) * 0.62, a);
  for (const [x, z, a] of [[-5.6, 1.2, 0.4], [5.7, 3.4, -0.3]]) rehal(x, z, a);
  for (const x of [-1, 1]) box(C.hall, -5.4 + x * 0.75, F + 0.5, -6.75, 0.06, 1, 0.5, HW);
  for (const y of [0.3, 0.98]) box(C.hall, -5.4, F + y, -6.75, 1.56, 0.05, 0.52, HW);
  for (let i = 0; i < 9; i++) box(C.cloth, -6 + i * 0.15, F + 1.04 + i % 3 * 0.02, -6.75, 0.13, 0.08 + i % 3 * 0.04, 0.3, [[0.24, 0.06, 0.04], [0.08, 0.13, 0.09], [0.2, 0.13, 0.06]][i % 3]);
  wallBox(-6.2, -6.8, -4.6, -6.8, 0.56, F - 0.1, F + 1.1);
}

export function beduk(b) {
  const { A, beam, wallBox } = b;
  const BY = F + 1.22;
  const hull = new THREE.LatheGeometry([[0.4, -0.72], [0.47, -0.4], [0.5, 0], [0.47, 0.4], [0.4, 0.72]].map((p) => new THREE.Vector2(...p)), 20), m = mat4([BX, BY, BZ], 0, 1, 0, PI / 2);
  const U = hull.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 2, U.getY(i));
  A.wood.add(hull, m, { tint: [0.95, 0.6, 0.4] });
  for (const s of [-1, 1]) {
    A.stone.add(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 20), mat4([BX + s * 0.73, BY, BZ], 0, 1, 0, PI / 2), { tint: [1.1, 0.86, 0.58] });
    A.stone.add(new THREE.TorusGeometry(0.41, 0.03, 6, 20), mat4([BX + s * 0.7, BY, BZ], PI / 2), { tint: [0.5, 0.36, 0.22] });
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      lathe(A.wood, BX + s * 0.6, BY + sin(a) * 0.44 - 0.03, BZ + cos(a) * 0.44, 0.045, [[0, 0], [1, 0.4], [0, 1.4]], [1.2, 0.9, 0.6], 5);
    }
    beam(A.wood, [BX + s * 0.42, BY + 0.42, BZ], [BX + s * 0.42, F + 2.3, BZ], 0.045, 0.045, [0.7, 0.55, 0.36]);
    for (const z of [-0.62, 0.62]) box(A.wood, BX + s * 0.55, F + 1.15, BZ + z, 0.12, 2.3, 0.12, POST);
    beam(A.wood, [BX + s * 0.55, F + 2.28, BZ - 0.75], [BX + s * 0.55, F + 2.28, BZ + 0.75], 0.13, 0.14, POST);
  }
  beam(A.wood, [BX - 0.75, F + 2.36, BZ], [BX + 0.75, F + 2.36, BZ], 0.12, 0.14, POST);
  wallBox(BX - 0.78, BZ, BX + 0.78, BZ, 1.36, F - 0.1, F + 2.6);
}
