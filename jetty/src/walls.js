import * as THREE from "three";
import { box, face, strip } from "./istana.js";
import { BACK, BAY, BEAMS, CZ, END, FL, FRONT, HALF, HATCH, LOFT, MID, SILL, TOP, WALL } from "./floorplan.js";
import { CREAM, ONE } from "./furniture.js";
import { GB } from "./kit.js";
import { mix } from "./sums.js";
const { min, max, abs, sin, hypot, atan2, round, PI } = Math;

export function partitions(f) {
  const { POST, DARK, CARVE, wallBox, kits, tone, frieze } = f;
  const W = kits.walls;
  const DIM = [0.7, 0.55, 0.4], partition = (cross, at, a, b, door) => {
    const put = (gb, u, y, o, w, h, d, tint) => cross ? box(gb, at + o, FL + y, u, d, h, w, tint) : box(gb, u, FL + y, at + o, w, h, d, tint);
    const boards = (u0, u1, y0, y1) => {
      const n = max(1, round((u1 - u0) / 0.5)), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) put(W.wood, u0 + w * (i + 0.5), (y0 + y1) / 2, (i % 2) * 0.012, w, y1 - y0, 0.09, tone());
      put(W.wood, (u0 + u1) / 2, (y0 + y1) / 2, 0, u1 - u0, y1 - y0, 0.05, DARK);
    }, vine = (u0, u1, y0, y1, o = 0.075, c = CARVE) => {
      for (const s of [-o, o]) cross ? frieze(W, at + s, u0, at + s, u1, y0, y1, c) : frieze(W, u0, at + s, u1, at + s, y0, y1, c);
    }, solid = (u0, u1, y0, y1) => cross ? wallBox(at, u0, at, u1, 0.24, FL + y0, FL + y1) : wallBox(u0, at, u1, at, 0.24, FL + y0, FL + y1);
    const run = (u0, u1) => {
      boards(u0, u1, 0, 3);
      vine(u0 + 0.12, u1 - 0.12, 0.2, 1);
      if (u1 - u0 > 1.5) vine((u0 + u1) / 2 - 0.7, (u0 + u1) / 2 + 0.7, 1.35, 2.75, 0.075, DIM);
      solid(u0, u1, -0.4, 6.4);
    }, half = 1.05;
    if (door === undefined) run(a, b);
    else {
      run(a, door - half);
      run(door + half, b);
      solid(door - half, door + half, 3, 6.4);
      for (const s of [-1, 1]) {
        put(W.wood, door + s * (half + 0.02), 1.5, 0, 0.2, 3, 0.3, POST);
        put(W.gold, door + s * (half + 0.02), 0.06, 0, 0.24, 0.12, 0.34, ONE);
        put(W.gold, door + s * (half + 0.02), 2.9, 0, 0.24, 0.08, 0.34, ONE);
        const arch = [[0, 3], [0, 2.35], [0.12, 2.5], [0.16, 2.72], [0.42, 2.8], [0.6, 2.95], [half, 3]].map(([u, y]) => {
          const v = door + s * (half - u);
          return cross ? [at, FL + y, v] : [v, FL + y, at];
        });
        face(W.carve, arch, [[0, 1], [0, 0.2], [0.1, 0.35], [0.15, 0.6], [0.4, 0.7], [0.6, 0.9], [1, 1]], CARVE);
      }
      put(W.wood, door, 3.02, 0, half * 2 + 0.5, 0.16, 0.34, POST);
    }
    boards(a, b, 3, 6.62);
    vine(a, b, 3.12, 3.95, 0.09);
    for (const y of [1.15, 4.02, 5.8]) if (y > 3 || door === undefined) put(W.wood, (a + b) / 2, y, 0, b - a, 0.12, 0.2, POST);
    else for (const [u0, u1] of [[a, door - half], [door + half, b]]) put(W.wood, (u0 + u1) / 2, y, 0, u1 - u0, 0.12, 0.2, POST);
  };
  for (const s of [-1, 1]) {
    partition(true, s * END, BACK, -8.8);
    partition(true, s * END, -8.8, MID, -5.8);
    partition(true, s * END, MID, 4.4, 0.8);
    partition(true, s * END, 4.4, FRONT);
    for (let i = 0; i < 4; i++) partition(false, MID, s > 0 ? END + i * BAY : -HALF + i * BAY, s > 0 ? END + (i + 1) * BAY : -HALF + (i + 1) * BAY);
  }
  partition(true, WALL, BACK, -8.8);
  partition(true, WALL, -8.8, MID, -5.8);
  partition(true, WALL, MID, 4.4, 0.8);
  partition(true, WALL, 4.4, FRONT);
}

export function gables(f) {
  const { POST, roofed, wallBox, kits, wood } = f;
  const W = kits.walls;
  const gate = [1, 2.2, LOFT + 1.9], roofline = (x) => (z0, z1, lo) => strip(W.wood, max(1, round((z1 - z0) / 1.1)), (t) => [x, mix(z0, z1, t)], () => FL + lo, (a, b) => max(FL + lo, roofed(a, b)), [0.55, 0.42, 0.33], 1.6, FL + lo);
  roofline(END)(BACK, FRONT, 6.6);
  roofline(-END)(BACK, gate[0], 6.6);
  roofline(-END)(gate[1], FRONT, 6.6);
  roofline(-END)(gate[0], gate[1], gate[2]);
  for (const z of gate.slice(0, 2)) wood(W, -END, LOFT + 0.95, z, 0.24, 2, 0.16, POST);
  wood(W, -END, gate[2], 1.6, 0.26, 0.16, 1.5, POST);
  const up = (x0, z0, x1, z1, y0 = LOFT - 0.5) => wallBox(x0, z0, x1, z1, 0.24, FL + y0, FL + 8.6);
  up(END, -SILL, END, SILL);
  up(-END, -SILL, -END, gate[0]);
  up(-END, gate[1], -END, SILL);
  up(-HALF, -SILL, -HALF, SILL);
  for (const s of [-1, 1]) up(-HALF, s * SILL, -END, s * SILL);
}

export function ceiling(f) {
  const { M, DARK, HW, plank, roofed, one, kits, Z, wood } = f;
  const under = new GB();
  for (const [x0, x1, z0, z1] of [[-HALF, HATCH.x - 0.7, BACK, FRONT], [HATCH.x - 0.7, HATCH.x + 0.7, BACK, HATCH.z0], [HATCH.x - 0.7, HATCH.x + 0.7, HATCH.z1, FRONT], [HATCH.x + 0.7, -END, BACK, FRONT], [END, HALF, BACK, FRONT]]) {
    plank(under, x0, x1, z0, z1, FL + 6.58, 0.5);
    if (x0 < 0) plank(kits.loft.wood, x0, x1, max(z0, -SILL), min(z1, SILL), FL + LOFT, 0.5);
  }
  one(Z.walls.at, under, M.hall);
  const { x: HX, z0: HZ0, z1: HZ1 } = HATCH;
  for (const s of [-1, 1]) {
    wood(kits.nobat, HX + s * 0.72, 6.74, (HZ0 + HZ1) / 2, 0.1, 0.34, HZ1 - HZ0, DARK);
    wood(kits.nobat, HX, 6.74, s > 0 ? HZ1 + 0.02 : HZ0 - 0.02, 1.5, 0.34, 0.1, DARK);
    strip(kits.loft.wood, 12, (t) => [mix(-HALF, -END, t), s * SILL], () => FL + LOFT, roofed, [0.5, 0.39, 0.3], 1.6);
  }
  strip(kits.loft.wood, 12, (t) => [-HALF + 0.1, mix(-SILL, SILL, t)], () => FL + LOFT, roofed, [0.5, 0.39, 0.3], 1.6);

  BEAMS.forEach(([x0, x1, z0, z1]) => wood(kits.walls, (x0 + x1) / 2, LOFT - 0.17 - (x1 - x0 < 1 ? 0.012 : 0), (z0 + z1) / 2, x1 - x0, 0.34, z1 - z0, HW));
}

export function lofts(pad, lift) {
  const { x: HX, z0: HZ0, z1: HZ1 } = HATCH;
  const loft = (x0, x1, z0, z1) => pad(x0, x1, z0, z1, LOFT + FL, lift);
  loft(-HALF, HX - 0.7, -SILL, SILL);
  loft(HX + 0.7, -END, -SILL, SILL);
  loft(HX - 0.7, HX + 0.7, -SILL, HZ0);
  loft(HX - 0.7, HX + 0.7, HZ1, SILL);
  for (const b of BEAMS) loft(...b);
}

export function shutters(f) {
  const { RED, kits, r, tone, wood, gilt, lying } = f;
  const W = kits.walls;
  const shut = (cx, cz, cross, k) => {
    const y = 2.1, w = cross ? 2.75 : 2.62;
    if (k) {
      for (let i = 0; i < 6; i++) wood(W, cross ? cx : cx + (i - 2.5) * w / 6, y, cross ? cz + (i - 2.5) * w / 6 : cz, cross ? 0.06 : w / 6 - 0.01, 2.1, cross ? w / 6 - 0.01 : 0.06, tone(0.5, 0.75));
      for (const h of [1.45, 2.75]) gilt(W, cx, h, cz, cross ? 0.09 : w, 0.07, cross ? w : 0.09, [0.4, 0.42, 0.8]);
      return;
    }
    for (let i = 0; i < 26; i++) box(W.cloth, cx, FL + 1.08 + i * 0.08, cz, cross ? 0.02 : w, 0.07, cross ? w : 0.02, (i % 6 ? CREAM : RED).map((c) => c * (0.6 + r() * 0.35)));
    lying(W.cloth, cx, 3.2, cz, [[0, -w / 2], [0.07, -w / 2], [0.07, w / 2], [0, w / 2]], CREAM, cross ? { rz: 0, rx: PI / 2 } : {});
  };
  for (const i of [5, 6, 7, 8]) shut(i * BAY, FRONT - 0.19, false, 0);
  for (const i of [2, 3, 4]) shut(HALF - 0.19, BACK + (FRONT - BACK) * (i + 0.5) / 5, true, 0);
  for (const i of [7, 8]) shut(i * BAY, BACK + 0.19, false, 1);
  for (const i of [0, 1]) shut(HALF - 0.19, BACK + (FRONT - BACK) * (i + 0.5) / 5, true, 1);
}

export function stairs(f) {
  const { M, POST, DARK, planks, pad, wallBox, one, Z, tone, wood, frieze } = f;
  const o = { wood: new GB(), carve: new GB() }, x = -24, w = 1.15, z0 = BACK - 1.4, z1 = -18, n = 18, rise = FL;
  planks(o.wood, -25.35, x - w, FL, FL + 5.3);
  planks(o.wood, x + w, -21.45, FL, FL + 5.3);
  planks(o.wood, x - w, x + w, FL + 2.7, FL + 5.3);
  const shift = o.wood.p;
  for (let i = 2; i < shift.length; i += 3) shift[i] += BACK;
  for (const s of [-1, 1]) wood(o, x + s * w, 1.35, BACK, 0.2, 2.7, 0.34, POST);
  wood(o, x, 2.72, BACK, w * 2 + 0.5, 0.2, 0.36, POST);
  for (const s of [-1, 1]) frieze(o, x - 1.1, BACK + s * 0.09, x + 1.1, BACK + s * 0.09, 3.2, 4.5);
  wood(o, x, -0.09, BACK - 0.7, 3, 0.18, 1.5, DARK);
  for (let i = 0; i < n; i++) wood(o, x, -(i + 1) * rise / n + 0.04, z0 + (i + 0.5) * (z1 - z0) / n, 2.5, 0.08, 0.32, tone(0.7, 1));
  const run = z0 - z1, l = hypot(run, rise), a = -atan2(rise, run);
  for (const s of [-1, 1]) {
    const u = x + s * 1.32;
    wood(o, u, -rise / 2 - 0.12, (z0 + z1) / 2, 0.16, 0.4, l, DARK, 0, a);
    wood(o, u, -rise / 2 + 0.92, (z0 + z1) / 2, 0.1, 0.09, l, POST, 0, a);
    for (const [z, y] of [[BACK - 0.35, 0], [z0, 0], [(z0 + z1) / 2, -rise / 2], [z1 + 0.05, -rise]]) wood(o, u, y + 0.35, z, 0.13, 1.35, 0.13, POST);
    wood(o, u, 0.95, BACK - 0.75, 0.1, 0.09, 1.4, POST);
    for (const z of [BACK - 0.7, z0]) wood(o, u, -1.7, z, 0.18, 3.6, 0.18, POST);
    wallBox(u, BACK, u, z0, 0.14, -1, FL + 1);
    for (let k = 0; k < 6; k++) wallBox(u, mix(z0, z1, k / 6), u, mix(z0, z1, (k + 1) / 6), 0.14, -1, FL * (1 - (k + 0.5) / 6) + 1);
  }
  pad(x - 1.4, x + 1.4, z0, BACK + 0.1, FL);
  pad(x - 1.4, x + 1.4, z1, z0, FL, (_, z) => TOP + FL * (1 - (z0 - z + CZ) / run));
  one(Z.walls.at, o.wood, M.wood);
  one(Z.walls.at, o.carve, M.carve);
}

export function curtain(f) {
  const { M, YEL, RED, one, Z } = f;
  return [-1, 1].map((s) => {
    const o = { cloth: new GB() }, g = new THREE.Group(), n = 14;
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, at = (t, y) => [0.055 * sin(t * 42), y, -s * t];
      face(o.cloth, [at(p, 0.02), at(q, 0.02), at(q, 2.95), at(p, 2.95)], [[0, 0], [1, 0], [1, 2], [0, 2]], YEL.map((c) => c * (0.7 + 0.35 * abs(sin(i * 1.7)))));
      face(o.cloth, [at(p, 0.1), at(q, 0.1), at(q, 0.32), at(p, 0.32)].map(([a, b, c]) => [a - 0.012, b, c]), Array(4).fill([0, 0]), RED);
    }
    f.see.push(one(g, o.cloth, M.cloth));
    g.position.set(END - 0.14, FL, 0.8 + s * 1.05);
    Z.walls.at.add(g);
    return g;
  });
}
