import * as THREE from "three";
import { BUD, box, face } from "./istana.js";
import { BACK, END, FL, FRONT, HALF, HATCH, LOFT, MID, SILL, WALL } from "./floorplan.js";
import { BRONZE, CREAM, CUP, INDIGO, ONE, PLATE, SILVER, TEAK, URN } from "./furniture.js";
import { mat4 } from "./kit.js";
import { mix } from "./sums.js";
const { abs, sin, cos, hypot, atan2, sign, floor, PI } = Math;

export function meet(f) {
  const { POST, YEL, RED, pad, kits, quad, sheet, wood, turned, lying, block, cushion, hang, table, dais, spear, keris, store, chest } = f;
  const o = kits.meet, x = -30.7, z = 0.8;
  dais(o, x, z, 3, 3.4, 0.34);
  pad(x - 1.5, x + 1.5, z - 1.7, z + 1.7, FL + 0.17);
  block(x, z, 3, 3.4, 0.34);
  sheet(o, x, 0.352, z, 2.6, 3, "mat");
  sheet(o, x - 0.1, 0.36, z, 1.5, 1.9, "indigo", PI / 2);
  cushion(o, x - 0.2, 0.47, z, 0.95, 0.22, 1, INDIGO);
  cushion(o, x - 0.75, 0.75, z, 0.28, 0.6, 1.2, RED);
  for (const s of [-1, 1]) cushion(o, x - 0.1, 0.55, z + s * 0.85, 0.8, 0.3, 0.3, RED);
  turned(o.gold, x + 0.75, 0.35, z - 1.1, 0.9, URN);
  turned(o.gold, x + 0.85, 0.35, z + 1.1, 0.85, PLATE);
  quad(o, [[-32.95, FL + 0.9, 3], [-32.95, FL + 0.9, -1.4], [-32.95, FL + 4.2, -1.4], [-32.95, FL + 4.2, 3]], "indigo");
  wood(o, -32.93, 4.25, z, 0.09, 0.1, 4.8, POST);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) spear(o, -32.75, z + s * (2.75 + i * 0.28), 3 - i * 0.12);
  for (const s of [-1, 1]) block(-32.75, z + s * 3, 0.3, 0.9, 3);
  for (const [cx, w, k] of [[-25.4, 6.6, "mat"], [-20.6, 2.6, "mat"]]) sheet(o, cx, 0.012, z, w, 5.4, k);
  sheet(o, -25.1, 0.022, z, 5.6, 2, "red");
  table(o, -25.1, z, 3.4, 1.7, 0.34);
  sheet(o, -25.1, 0.348, z, 1.62, 3.1, "chart", -PI / 2);
  for (const [a, b] of [[-1.5, -0.7], [1.5, 0.7]]) turned(o.gold, -25.1 + a, 0.35, z + b, 0.6, CUP);
  sheet(o, -24, 0.36, z + 0.45, 0.5, 0.3, "sheet", 0.4);
  turned(o.gold, -26.35, 0.345, z + 0.5, 0.34, [[0, 0], [0.2, 0.02], [0.22, 0.25], [0.1, 0.35], [0.03, 0.42], [0, 0.5]]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const cx = -27.7 + i * 1.3;
    cushion(o, cx, 0.12, z + s * 1.75, 0.66, 0.22, 0.62, i % 2 ? INDIGO : RED);
    if (i % 2) turned(o.gold, cx + 0.62, 0.02, z + s * 2.2, 0.42, URN);
  }
  for (const [cx, y] of [[-19.5, 1.95], [-23.4, 1.95], [-27.3, 1.95]]) {
    wood(o, cx, y, MID + 0.2, 1.5, 0.95, 0.06, [0.6, 0.36, 0.24]);
    for (let i = 0; i < 3; i++) keris(o, cx - 0.1 + (i % 2) * 0.15, y + 0.28 - i * 0.28, MID + 0.26, false);
  }
  chest("meet", -21.6, MID + 0.55, 1.15);
  chest("meet", -25.4, MID + 0.55, 1.15);
  for (let i = 0; i < 3; i++) lying(o.cloth, -21.9 + i * 0.28, 0.82, MID + 0.55, [[0, -0.3], [0.05, -0.3], [0.05, 0.3], [0, 0.3]], i % 2 ? YEL : CREAM, { rz: 0, rx: PI / 2 });
  store("vase", "vase", -18.3, 7.8, 2.6);
  store("vase", "vase", -32.4, 7.8, 2.6);
  store("jar", "jar", -29.4, MID + 0.5, 2.2);
  hang(o, [-HALF + 0.3, FRONT - 0.35], [-END - 0.3, FRONT - 0.35], 5, 1.1, 0.7, INDIGO, 30);
}

export function nobat(f) {
  const { POST, DARK, YEL, RED, pad, post, kits, quad, sheet, wood, gilt, turned, lying, block, cushion, hang, frieze, table, store, chest } = f;
  const { x: HX, z0: HZ0 } = HATCH;
  const o = kits.nobat, x = -27.6, z = -6;
  wood(o, x, 0.08, z, 3.6, 0.16, 5, TEAK);
  frieze(o, x + 1.81, z - 2.5, x + 1.81, z + 2.5, 0, 0.16, [1.6, 1.15, 0.6]);
  gilt(o, x + 1.8, 0.165, z, 0.05, 0.03, 5);
  pad(x - 1.8, x + 1.8, z - 2.5, z + 2.5, FL + 0.16);
  sheet(o, x + 0.15, 0.172, z, 4.7, 3.1, "yellow", PI / 2);
  for (const [dz, k] of [[-1.35, 1.25], [0, 1.6]]) {
    const cz = z + dz, cx = x + 0.55;
    turned(o.cloth, cx, 0.16, cz, k, [[0.44, 0], [0.4, 0.1], [0.3, 0.17]], YEL, 18);
    turned(o.gold, cx, 0.16 + 0.05 * k, cz, k, [[0.06, 0], [0.2, 0.06], [0.33, 0.22], [0.36, 0.42], [0.375, 0.42], [0.375, 0.46]], [0.4, 0.42, 0.8], 20);
    turned(o.cloth, cx, 0.16 + 0.5 * k, cz, k, [[0.37, 0], [0.36, 0.02], [0, 0.022]], CREAM, 20);
    for (let i = 0; i < 16; i++) {
      const a = i * PI / 8;
      box(o.cloth, cx + cos(a) * 0.375 * k, FL + 0.16 + 0.36 * k, cz + sin(a) * 0.375 * k, 0.015, 0.26 * k, 0.02, RED, -a);
    }
    post(cx, cz, 0.38 * k, FL, FL + 0.16 + 0.5 * k);
    for (const s of [-1, 1]) lying(o.wood, cx + 0.05, 0.19 + 0.53 * k, cz + s * 0.07, [[0, -0.2], [0.012, -0.2], [0.012, 0.2], [0, 0.2]], [1.2, 0.85, 0.5], { ry: s * 0.25, segs: 6 });
  }
  const DRUM = [[0, -0.36], [0.16, -0.36], [0.17, -0.34], [0.2, -0.12], [0.2, 0.1], [0.15, 0.34], [0.14, 0.36], [0, 0.36]];
  for (const [dx, dz, y] of [[0.75, 1.25, 0.42], [-0.7, 1.9, 0.4]]) {
    lying(o.wood, x + dx, y, z + dz, DRUM.slice(1, -1), [0.85, 0.42, 0.25], { rx: 0, rz: PI / 2, ry: PI / 2 });
    for (const s of [-1, 1]) {
      lying(o.cloth, x + dx, y, z + dz + s * 0.362, [[0, 0], [0.15, 0]], CREAM, { rz: 0, rx: PI / 2 });
      lying(o.gold, x + dx, y, z + dz + s * 0.33, [[0.172, -0.02], [0.172, 0.02]], ONE, { rz: 0, rx: PI / 2 });
      wood(o, x + dx, 0.24, z + dz + s * 0.2, 0.36, 0.16, 0.06, DARK);
    }
    post(x + dx, z + dz, 0.3, FL, FL + 0.6);
  }
  const gx = x - 1.35, gz = z - 0.75;
  for (const s of [-1, 1]) {
    wood(o, gx, 1.25, gz + s * 1.05, 0.14, 2.2, 0.14, POST);
    wood(o, gx, 0.22, gz + s * 1.05, 0.6, 0.12, 0.2, POST);
    turned(o.gold, gx, 2.45, gz + s * 1.05, 0.4, BUD, ONE, 8);
  }
  wood(o, gx, 2.38, gz, 0.16, 0.16, 2.5, POST);
  frieze(o, gx + 0.09, gz - 1, gx + 0.09, gz + 1, 2.42, 2.95, [1.6, 1.15, 0.6]);
  lying(o.gold, gx, 1.32, gz, [[0.56, 0.16], [0.62, 0], [0.6, -0.03], [0.26, -0.05], [0.2, -0.06], [0.14, -0.13], [0, -0.15]], [0.5, 0.48, 0.7], { segs: 32 });
  for (const s of [-1, 1]) box(o.cloth, gx, FL + 2.1, gz + s * 0.26, 0.02, 0.55, 0.02, RED);
  block(gx, gz, 0.4, 2.3, 2.4);
  table(o, x + 1.25, z - 2.05, 0.6, 0.8, 0.5);
  cushion(o, x + 1.25, 0.55, z - 2.05, 0.5, 0.1, 0.74, YEL);
  lying(o.gold, x + 1.12, 0.63, z - 2.05, [[0.012, -0.38], [0.014, 0.2], [0.03, 0.32], [0.09, 0.4]], SILVER, { rz: 0, rx: PI / 2 });
  lying(o.wood, x + 1.38, 0.63, z - 2, [[0.012, -0.24], [0.02, 0.12], [0.055, 0.22]], [0.7, 0.4, 0.24], { rz: 0, rx: PI / 2 });
  wood(o, x - 1.35, 1.1, z + 1.35, 0.045, 1.8, 0.045, [1, 0.6, 0.2]);
  turned(o.cloth, x - 1.35, 0.3, z + 1.35, 1, [[0.035, 0], [0.04, 1.6], [0.03, 1.62]], YEL, 8);
  turned(o.gold, x - 1.35, 1.95, z + 1.35, 0.35, BUD, ONE, 8);
  hang(o, [-HALF + 4, MID - 0.16], [-19, MID - 0.16], 3.9, 1.5, 0.9, YEL, 34);
  for (const [cx, k] of [[-20.6, "red"], [-29.7, "tekat"]]) quad(o, [[cx + 0.8, FL + 0.9, MID - 0.13], [cx - 0.8, FL + 0.9, MID - 0.13], [cx - 0.8, FL + 3, MID - 0.13], [cx + 0.8, FL + 3, MID - 0.13]], k);
  const SX = -29.85;
  for (let i = 0; i < 3; i++) {
    const cz = -3.45 - i * 0.95;
    wood(o, SX, 1.2, cz, 0.07, 2.3, 0.92, [0.62, 0.42, 0.3]);
    for (const s of [-1, 1]) frieze(o, SX + s * 0.045, cz - 0.38, SX + s * 0.045, cz + 0.38, 0.4, 2.1);
    wood(o, SX, 1.25, cz + 0.47, 0.12, 2.5, 0.08, POST);
  }
  block(SX, -4.4, 0.2, 2.9, 2.4);
  const slope = (y) => HZ0 + 0.85 + 0.8 * y / (LOFT + 0.9);
  for (const s of [-1, 1]) wood(o, HX + s * 0.32, (LOFT + 0.9) / 2, slope((LOFT + 0.9) / 2), 0.09, hypot(LOFT + 0.9, 0.8), 0.09, [0.9, 0.65, 0.45], 0, atan2(0.8, LOFT + 0.9));
  for (let y = 0.35; y < LOFT + 0.7; y += 0.32) wood(o, HX, y, slope(y), 0.66, 0.05, 0.06, [1, 0.74, 0.52]);
  chest("nobat", -19.2, BACK + 0.6, 1.2);
  chest("nobat", -20.7, BACK + 0.55, 1);
  lying(o.wood, -20.7, 0.82, BACK + 0.5, DRUM.slice(1, -1), [0.6, 0.32, 0.2]);
  chest("nobat", -31.9, BACK + 0.6, 1.2);
  store("jar", "jar", -18.2, -3.4, 2.4);
  store("jar", "jar", -29.9, BACK + 0.5, 2.2);
  store("basket", "basket", -26.5, BACK + 0.6, 1.1);
  const lone = (cx, cz, k) => {
    turned(o.gold, cx, 0.02, cz, k, [[0.1, 0], [0.33, 0.22], [0.36, 0.42], [0.375, 0.46]], BRONZE, 16);
    turned(o.cloth, cx, 0.48 * k, cz, k, [[0.37, 0], [0, 0.02]], CREAM, 16);
    post(cx, cz, 0.38 * k, FL - 0.1, FL + 0.5 * k);
  };
  lone(-18.4, -8.1, 1.1);
  lone(-18.4, -9.1, 0.85);
}

export function books(f) {
  const { POST, DARK, YEL, RED, post, kits, r, quad, sheet, wrap, wood, turned, lying, block, cushion, hang, frieze, table, dais, store, chest, cell } = f;
  const o = kits.books, shelves = (x0, x1, z, f) => {
    const w = x1 - x0, x = (x0 + x1) / 2;
    for (const y of [0.12, 0.72, 1.32, 1.92, 2.52]) wood(o, x, y, z, w, 0.06, 0.5, TEAK);
    for (const u of [x0, x, x1]) wood(o, u, 1.3, z, 0.08, 2.6, 0.54, POST);
    wood(o, x, 1.3, z - f * 0.25, w, 2.6, 0.03, DARK);
    frieze(o, x0, z + f * 0.27, x1, z + f * 0.27, 2.55, 3, [1.5, 1.1, 0.6]);
    for (let k = 0; k < 4; k++) for (let u = x0 + 0.3; u < x1 - 0.2; u += 0.42) {
      if (abs(u - x) < 0.2 || r() < 0.12) continue;
      let y = 0.15 + k * 0.6;
      const n = 1 + floor(r() * 4);
      for (let i = 0; i < n; i++) {
        const h = 0.06 + r() * 0.06, c = r();
        if (c < 0.3) box(o.cloth, u, FL + y + h / 2, z + f * 0.02, 0.3, h, 0.38, [YEL, RED, INDIGO, CREAM][floor(r() * 4)], (r() - 0.5) * 0.2);
        else {
          wrap(o, u, y + h / 2, z + f * 0.02, 0.29, h, 0.38, "cover", (r() - 0.5) * 0.2, [0.7 + r() * 0.8, 0.8 + r() * 0.4, 0.9]);
          box(o.cloth, u, FL + y + h / 2, z + f * 0.04, 0.27, h * 0.7, 0.37, CREAM);
        }
        y += h + 0.004;
      }
    }
    block(x, z, w + 0.1, 0.56, 3);
  };
  shelves(17.95, 21.2, MID - 0.36, -1);
  shelves(21.7, 24.95, MID - 0.36, -1);
  sheet(o, 21.4, 0.012, -7.6, 6.4, 6.6, "mat", 0);
  sheet(o, 21.45, 0.022, -5.8, 1.7, 7.4, "red", PI / 2);
  const stand = (x, z, ry, y = 0) => {
    const c = cos(ry), s = sin(ry);
    for (const e of [-1, 1]) {
      box(o.wood, x + c * e * 0.13, FL + y + 0.2, z - s * e * 0.13, 0.5, 0.035, 0.5, [0.95, 0.6, 0.4], ry, 0, e * 0.85);
      quad(o, [[e > 0 ? 0 : -0.31, 0.25], [e > 0 ? 0.31 : 0, 0.25], [e > 0 ? 0.31 : 0, -0.25], [e > 0 ? 0 : -0.31, -0.25]].map(([a, b]) => [x + c * a + s * b, FL + y + 0.3 + abs(a) * 0.42, z - s * a + c * b]), "sheet");
    }
  };
  table(o, 20.35, -9.25, 1.5, 0.62, 0.36);
  sheet(o, 20.3, 0.37, -9.25, 0.72, 0.5, "pages", PI);
  sheet(o, 20.9, 0.37, -9.2, 0.3, 0.4, "sheet", 1.8);
  for (const [x, k] of [[19.75, 0.4], [19.9, 0.3]]) turned(o.gold, x, 0.36, -9.1, k, CUP);
  for (let i = 0; i < 3; i++) lying(o.wood, 19.8, 0.4, -9.3 + i * 0.04, [[0.004, -0.12], [0.007, 0.12]], [1.4, 1.1, 0.7], { ry: i * 0.3, segs: 5 });
  const px = 23.6, pz = -9.6;
  dais(o, px, pz, 1.7, 1.4, 0.3);
  block(px, pz, 1.7, 1.4, 0.3);
  cushion(o, px, 0.36, pz, 1.3, 0.14, 1, YEL);
  for (const e of [-1, 1]) wood(o, px + e * 0.2, 0.68, pz, 0.62, 0.04, 0.8, [0.95, 0.6, 0.4], 0, 0, e * 0.55);
  for (const e of [-1, 1]) {
    const [x0, x1] = e > 0 ? [0, 1] : [-1, 0], tilt = (a) => FL + 0.8 + abs(a) * 0.26;
    face(o.art, [[x0, 0.4], [x1, 0.4], [x1, -0.4], [x0, -0.4]].map(([a, b]) => [px + a * 0.52, tilt(a), pz + b]), [[x0 / 2 + 0.5, 0], [x1 / 2 + 0.5, 0], [x1 / 2 + 0.5, 1], [x0 / 2 + 0.5, 1]].map((v) => cell("pages", ...v)), ONE);
  }
  stand(18.7, -10.4, 1.1);
  post(18.7, -10.4, 0.3, FL - 0.1, FL + 0.5);
  chest("books", 18.2, -8.1, 0.95, PI / 2);
  for (let i = 0; i < 4; i++) wrap(o, 18.2, 0.68 + i * 0.09, -8.1, 0.3, 0.08, 0.4, "cover", i * 0.5);
  chest("books", 24.75, -11.4, 0.9, 0);
  store("basket", "basket", 22.2, -11.4, 1);
  for (let i = 0; i < 6; i++) lying(o.cloth, 22.2 + cos(i) * 0.1, 0.35, -11.4 + sin(i) * 0.1, [[0, -0.32], [0.03, -0.32], [0.03, 0.32], [0, 0.32]], i % 2 ? CREAM : [0.5, 0.38, 0.2], { rz: 0.2 * cos(i), rx: 0.2 * sin(i), segs: 7 });
  for (let i = 0; i < 3; i++) cushion(o, 19.6 + i * 1.5, 0.12, -7.6 + (i % 2) * 0.1, 0.62, 0.2, 0.6, [RED, INDIGO, YEL][i]);
  hang(o, [END + 0.3, BACK + 0.35], [WALL - 0.3, BACK + 0.35], 5, 1, 0.6, [0.12, 0.25, 0.14], 22);
}

export function gold(f) {
  const { POST, HW, YEL, RED, post, kits, r, quad, sheet, wood, gilt, turned, lying, block, cushion, dais, spear, keris, store, chest, mapped } = f;
  const o = kits.gold, x = 32, z = -5.8;
  sheet(o, 28.6, 0.012, z, 1.8, 5.6, "red", PI / 2);
  dais(o, x, z, 1.8, 3.4, 0.5);
  block(x, z, 1.8, 3.4, 0.5);
  dais(o, x + 0.35, z, 1.1, 2.6, 0.8);
  quad(o, [[32.88, FL + 0.8, z + 1.7], [32.88, FL + 0.8, z - 1.7], [32.88, FL + 3.9, z - 1.7], [32.88, FL + 3.9, z + 1.7]], "yellow");
  for (const s of [-1, 1]) {
    const cz = z + s * 2.1;
    box(o.gold, 32.4, FL + 1.7, cz, 0.05, 3.4, 0.05, ONE);
    for (const [y, a] of [[3.1, 0.85], [3.5, 0.6], [3.85, 0.36]]) {
      o.cloth.add(new THREE.ConeGeometry(a, 0.38, 14, 1, true), mat4([32.4, FL + y, cz]), { tint: YEL });
      o.cloth.add(new THREE.CylinderGeometry(a, a * 1.02, 0.14, 14, 1, true), mat4([32.4, FL + y - 0.25, cz]), { tint: RED });
    }
    turned(o.gold, 32.4, 4, cz, 0.4, BUD, ONE, 8);
    post(32.4, cz, 0.1, FL, FL + 3);
  }
  cushion(o, x + 0.35, 0.9, z, 0.7, 0.2, 1.1, YEL);
  for (const s of [-1, 1]) wood(o, x + 0.35, 1.1, z + s * 0.3, 0.12, 0.3, 0.05, [0.6, 0.3, 0.2]);
  lying(o.gold, x + 0.35, 1.28, z, [[0.012, -0.62], [0.03, -0.6], [0.03, 0.34], [0.07, 0.36], [0.07, 0.4], [0.022, 0.42], [0.022, 0.6], [0.05, 0.64], [0, 0.7]], ONE, { rz: 0, rx: PI / 2, segs: 8 });
  keris(o, x + 0.1, 1.06, z, true);
  turned(o.gold, x + 0.2, 0.8, z - 0.95, 1.05, [[0, 0], [0.22, 0], [0.24, 0.05], [0.16, 0.1], [0.3, 0.22], [0.31, 0.36], [0.26, 0.38], [0, 0.32]], ONE, 8);
  for (let i = 0; i < 4; i++) turned(o.gold, x + 0.2 + cos(i * PI / 2 + 0.8) * 0.15, 1.16, z - 0.95 + sin(i * PI / 2 + 0.8) * 0.15, 0.45, [[0.13, 0], [0.13, 0.2], [0.06, 0.3], [0, 0.36]], ONE, 8);
  turned(o.gold, x + 0.2, 0.8, z + 0.95, 0.85, URN, ONE, 18);
  turned(o.gold, x - 0.5, 0.5, z + 1.2, 1, [[0, 0], [0.16, 0], [0.08, 0.1], [0.1, 0.2], [0.2, 0.32], [0.26, 0.34], [0.12, 0.28], [0, 0.2]], ONE, 16);
  turned(o.gold, x - 0.5, 0.5, z - 1.2, 0.95, PLATE, ONE, 18);
  turned(o.cloth, x - 0.5, 0.7, z - 1.2, 1, [[0.2, 0], [0.14, 0.06], [0, 0.08]], RED, 12);
  turned(o.gold, x - 0.5, 0.77, z - 1.2, 0.5, [[0, 0], [0.12, 0], [0.12, 0.08], [0.04, 0.12], [0.05, 0.22], [0, 0.26]], SILVER, 12);

  const cx = 28.4, cz = -10.95;
  wood(o, cx, 0.28, cz, 1.7, 0.56, 0.9, [0.9, 0.5, 0.34]);
  wood(o, cx, 0.86, cz - 0.52, 1.7, 0.75, 0.08, [0.9, 0.5, 0.34], 0, -0.28);
  for (const u of [-0.82, -0.3, 0.3, 0.82]) {
    gilt(o, cx + u, 0.28, cz, 0.06, 0.58, 0.93);
    gilt(o, cx + u, 0.86, cz - 0.52, 0.06, 0.77, 0.1, ONE, 0, -0.28);
  }
  block(cx, cz, 1.7, 1, 0.7);
  const heap = new THREE.SphereGeometry(1, 26, 10, 0, 2 * PI, 0, PI / 2), P = heap.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * (0.85 + 0.3 * r()));
  heap.computeVertexNormals();
  o.gold.add(heap, mat4([cx, FL + 0.5, cz], 0, [0.8, 0.3, 0.42]), { tint: ONE });
  const coin = (px, py, pz, a = 0, b = 0) => o.gold.add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 9), mat4([px, FL + py, pz], 0, 1, a, b), { tint: [1, 0.9 + r() * 0.4, 0.9] });
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.3, d = r() ** 0.5;
    coin(cx + cos(a) * d * 0.76, 0.52 + 0.3 * (1 - d * d) ** 0.5, cz + sin(a) * d * 0.38, r() - 0.5, r() - 0.5);
  }
  for (let i = 0; i < 45; i++) coin(cx + (r() - 0.5) * 2, 0.006, cz + 0.55 + r() ** 2 * 0.9);
  const TAMP = [[0, 0], [0.13, 0], [0.09, 0.09], [0, 0.09]];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++) for (let j = 0; j < 4 - k; j++) turned(o.gold, 26.1 + (i + k / 2) * 0.24, k * 0.092, -11.5 + (j + k / 2) * 0.24, 1, TAMP, [0.4, 0.8, 6], 4);
  block(26.45, -11.15, 0.95, 0.95, 0.4);
  for (const [px, pz, k, ry, y] of [[30.6, -11.35, 1.15, 0, 0], [32.1, -11.35, 1.15, 0, 0], [31.3, -11.35, 1, 0.1, 0.76], [32.4, -9.9, 1.1, -PI / 2, 0], [26.7, -3.3, 1.15, PI, 0], [28.1, -3.3, 1.15, PI, 0], [27.4, -3.3, 1, PI + 0.08, 0.76]]) chest("gold", px, pz, k, ry, y);
  const rack = 30.7, rz = -3.2;
  for (const s of [-1, 1]) wood(o, rack + s * 0.95, 1, rz, 0.08, 2, 0.4, POST);
  for (let k = 0; k < 5; k++) {
    wood(o, rack, 0.25 + k * 0.42, rz, 1.9, 0.04, 0.4, TEAK);
    for (let i = 0; i < 3; i++) o.art.add(mapped(new THREE.CylinderGeometry(0.075, 0.075, 1.6, 10, 1), ["red", "indigo", "green", "yellow"][(k * 3 + i * 2 + (k > 2)) % 4]), mat4([rack, FL + 0.35 + k * 0.42 + (i === 1 ? 0.03 : 0), rz + (i - 1) * 0.13], 0, 1, 0, PI / 2), { tint: ONE });
  }
  block(rack, rz, 2, 0.45, 2.1);
  for (const [px, k] of [[26.7, "tekat"], [28.1, "green"], [30.7, "red"]]) quad(o, [[px + 0.55, FL + (px > 30 ? 2.5 : 1.6), MID - 0.13], [px - 0.55, FL + (px > 30 ? 2.5 : 1.6), MID - 0.13], [px - 0.55, FL + 3.9, MID - 0.13], [px + 0.55, FL + 3.9, MID - 0.13]], k);
  for (let i = 0; i < 6; i++) spear(o, 25.75, -11.2 + 1.2 + i * 0.22, 2.9 - (i % 2) * 0.12);
  wood(o, 25.72, 1.2, -9.45, 0.12, 0.1, 1.5, HW);
  block(25.75, -9.45, 0.3, 1.5, 3);
  for (const [px, pz, k] of [[32.6, -8.7, 2.6], [32.6, -3.4, 2.7], [29.4, -11.5, 2.3]]) store("vase", "vase", px, pz, k);
}

export function sit(f) {
  const { POST, YEL, RED, post, kits, quad, sheet, wrap, wood, turned, block, cushion, hang, table, dais, store, chest } = f;
  const o = kits.sit, x = 21.45, z = 5.9;
  sheet(o, x, 0.012, 2.9, 7.2, 10.6, "mat");
  sheet(o, x, 0.022, 0.8, 1.8, 7, "yellow", PI / 2);
  dais(o, x, 6.6, 4.6, 2.6, 0.3);
  block(x, 6.6, 4.6, 2.6, 0.3);
  sheet(o, x, 0.315, 6.6, 4.2, 2.3, "red");
  cushion(o, x, 0.42, 6.9, 1.1, 0.2, 0.95, YEL);
  cushion(o, x, 0.72, 7.5, 1.3, 0.6, 0.3, YEL);
  for (const s of [-1, 1]) {
    cushion(o, x + s * 0.85, 0.5, 6.9, 0.32, 0.32, 1, RED);
    turned(o.gold, x + s * 1.8, 0.3, 7.4, 1, URN, ONE, 18);
  }
  turned(o.gold, x + 1.4, 0.3, 6.2, 0.9, PLATE);
  turned(o.gold, x - 1.4, 0.3, 6.2, 0.9, CUP);
  table(o, 23.6, 3.1, 0.92, 0.92, 0.38);
  sheet(o, 23.6, 0.39, 3.1, 0.76, 0.76, "chess");
  const PAWN = [[0.028, 0], [0.028, 0.012], [0.014, 0.025], [0.012, 0.05], [0.02, 0.065], [0, 0.085]], KING = [[0.034, 0], [0.034, 0.015], [0.016, 0.035], [0.016, 0.09], [0.03, 0.11], [0.012, 0.13], [0, 0.15]], sq = 0.76 * 29 / 256;
  for (const [a, b, big, side] of [[0, 0, 1, 0], [2, 0, 1, 0], [4, 0, 1, 0], [7, 0, 1, 0], [0, 1, 0, 0], [1, 1, 0, 0], [3, 3, 0, 0], [5, 1, 0, 0], [6, 2, 0, 0], [5, 2, 1, 0], [1, 7, 1, 1], [3, 7, 1, 1], [6, 7, 1, 1], [0, 6, 0, 1], [2, 5, 0, 1], [4, 4, 0, 1], [5, 6, 0, 1], [7, 6, 0, 1], [2, 4, 1, 1]]) turned(o.wood, 23.6 + (a - 3.5) * sq, 0.392, 3.1 + (b - 3.5) * sq, 1, big ? KING : PAWN, side ? [2, 1.5, 0.95] : [0.32, 0.13, 0.08], 8);
  for (const s of [-1, 1]) cushion(o, 23.6, 0.12, 3.1 + s * 0.95, 0.66, 0.2, 0.62, s > 0 ? YEL : RED);
  const bx = 19, bz = 3.6;
  wood(o, bx, 1.25, bz, 0.07, 2.5, 0.07, POST);
  wood(o, bx, 0.05, bz, 0.7, 0.1, 0.7, POST);
  wood(o, bx + 0.3, 2.45, bz, 0.7, 0.06, 0.06, POST);
  for (let i = 0; i < 14; i++) {
    const a = i * PI / 7;
    box(o.wood, bx + 0.6 + cos(a) * 0.2, FL + 1.9, bz + sin(a) * 0.2, 0.012, 0.46, 0.012, [1.4, 1, 0.6]);
  }
  turned(o.wood, bx + 0.6, 1.62, bz, 1, [[0, 0], [0.22, 0], [0.22, 0.05], [0, 0.05]], [1.2, 0.8, 0.5]);
  turned(o.wood, bx + 0.6, 2.1, bz, 1, [[0.22, 0], [0.2, 0.08], [0.1, 0.2], [0, 0.26]], [1.2, 0.8, 0.5]);
  cushion(o, bx + 0.6, 1.84, bz, 0.08, 0.09, 0.15, [0.4, 0.34, 0.26]);
  post(bx, bz, 0.12, FL - 0.1, FL + 2.5);
  chest("sit", 19.4, MID + 0.5, 1.2);
  for (let i = 0; i < 3; i++) wrap(o, 19.4, 0.82 + i * 0.09, MID + 0.5, 0.75, 0.085, 0.42, ["green", "red", "indigo"][i]);
  store("vase", "vase", 24.7, MID + 0.6, 2.6);
  store("vase", "vase", 18.2, 7.9, 2.4);
  for (const [cx, k] of [[23.2, "tekat"], [21.3, "tekat"]]) quad(o, [[cx - 0.7, FL + 1, MID + 0.13], [cx + 0.7, FL + 1, MID + 0.13], [cx + 0.7, FL + 3.05, MID + 0.13], [cx - 0.7, FL + 3.05, MID + 0.13]], k);
  hang(o, [END + 0.3, FRONT - 0.4], [WALL - 0.3, FRONT - 0.4], 5.1, 1.5, 0.95, YEL, 26);
}

export function bed(f) {
  const { POST, YEL, RED, post, kits, quad, sheet, wrap, wood, turned, block, cushion, hang, table, dais, keris, store, chest } = f;
  const o = kits.bed, x = 31, z = 0.8;
  sheet(o, 29.2, 0.012, 2.9, 7.2, 10.8, "mat");
  sheet(o, 27.4, 0.022, z, 1.8, 3.6, "red", PI / 2);
  dais(o, x, z, 3.7, 4.2, 0.24);
  dais(o, x + 0.2, z, 3, 3.4, 0.5);
  block(x, z, 3.7, 4.2, 0.24);
  block(x + 0.2, z, 3, 3.4, 0.62);
  [[2.8, 3.1, RED], [2.6, 2.9, YEL], [2.4, 2.7, RED]].forEach(([w, d, c], i) => cushion(o, x + 0.2, 0.57 + i * 0.13, z, w, 0.18, d, c));
  sheet(o, x - 0.1, 0.945, z, 2.2, 1.6, "yellow", PI / 2);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) cushion(o, x + 1.15, 1.05 + i * 0.22, z + s * 0.62, 0.5, 0.24, 1.05, i % 2 ? RED : YEL);
  for (const s of [-1, 1]) cushion(o, x + 0.1, 1.04, z + s * 1.15, 1.5, 0.26, 0.28, RED);
  for (const a of [-1.2, 1.6]) for (const s of [-1.6, 1.6]) {
    turned(o.gold, x + a, 0.5, z + s, 1, [[0.09, 0], [0.09, 0.1], [0.045, 0.2], [0.045, 1.2], [0.075, 1.3], [0.04, 1.4], [0.04, 3]], ONE, 8);
    turned(o.gold, x + a, 3.5, z + s, 0.5, BUD, ONE, 8);
    hang(o, [x + a, z + s], [x + a - sign(a) * 0.5, z + s], 3.45, 2.9, 0, YEL, 8);
  }
  for (let i = 0; i < 8; i++) {
    const at = (a, b) => [mix(x - 1.25, x + 1.65, a), FL + 3.45 + 0.55 * sin(a * PI) + 0.06 * sin(b * PI * 4), mix(z - 1.65, z + 1.65, b)];
    for (let k = 0; k < 4; k++) face(o.cloth, [at(i / 8, k / 4 + 0.25), at((i + 1) / 8, k / 4 + 0.25), at((i + 1) / 8, k / 4), at(i / 8, k / 4)], [[0, 0], [1, 0], [1, 1], [0, 1]], YEL);
  }
  hang(o, [x - 1.25, z - 1.65], [x - 1.25, z + 1.65], 3.5, 0.5, 0.2, RED, 20);
  for (const s of [-1, 1]) hang(o, [x - 1.25, z + s * 1.65], [x + 1.65, z + s * 1.65], 3.5, 0.5, 0.2, RED, 16);
  quad(o, [[32.9, FL + 0.9, z + 1.4], [32.9, FL + 0.9, z - 1.4], [32.9, FL + 3.3, z - 1.4], [32.9, FL + 3.3, z + 1.4]], "tekat");
  table(o, 28.4, 6.9, 2, 0.8, 0.5);
  turned(o.gold, 28, 0.5, 6.9, 1.2, [[0, 0], [0.14, 0], [0.12, 0.05], [0.34, 0.2], [0.37, 0.21], [0.3, 0.14], [0, 0.08]], ONE, 20);
  turned(o.gold, 28.8, 0.5, 6.9, 0.8, URN, ONE, 16);
  for (const s of [-1, 1]) wood(o, 32.2, 0.5, 5.6 + s * 0.25, 0.3, 1, 0.05, [0.6, 0.3, 0.2]);
  keris(o, 32.2, 0.98, 5.55, true);
  keris(o, 32.2, 0.72, 5.5, true);
  post(32.2, 5.6, 0.3, FL - 0.1, FL + 1);
  chest("bed", 27.2, MID + 0.55, 1.25);
  chest("bed", 28.8, MID + 0.55, 1.25);
  for (let i = 0; i < 4; i++) wrap(o, 28.8, 0.84 + i * 0.08, MID + 0.55, 0.8, 0.075, 0.44, ["yellow", "red", "green", "indigo"][i]);
  wood(o, 30.7, 1.75, MID + 0.3, 1.8, 0.05, 0.05, POST);
  for (const s of [-1, 1]) wood(o, 30.7 + s * 0.88, 0.88, MID + 0.3, 0.06, 1.76, 0.06, POST);
  for (const [u, k] of [[-0.45, "green"], [0.42, "red"]]) for (const s of [-1, 1]) quad(o, [[30.7 + u - 0.36, FL + 0.6, MID + 0.3 + s * 0.07], [30.7 + u + 0.36, FL + 0.6, MID + 0.3 + s * 0.07], [30.7 + u + 0.36, FL + 1.78, MID + 0.3 + s * 0.03], [30.7 + u - 0.36, FL + 1.78, MID + 0.3 + s * 0.03]], k);
  block(30.7, MID + 0.3, 1.9, 0.25, 1.8);
  store("vase", "vase", 26, 7.8, 2.6);
  store("vase", "vase", 32.5, 7.8, 2.4);
  hang(o, [WALL + 0.3, FRONT - 0.4], [HALF - 0.3, FRONT - 0.4], 5.1, 1.5, 0.95, RED, 26);
  for (const s of [-1, 1]) hang(o, [WALL + 0.14, 0.8 + s * 1.05], [WALL + 0.14, 0.8 + s * 0.62], 2.95, 2.75, 0, RED, 7);
}

export function loft(f) {
  const { HW, YEL, wallBox, kits, jars, sheet, wood, turned, lying, cushion, chest } = f;
  const o = kits.loft, y = LOFT, at = (n, k, x, z, s, ry) => {
    jars.push([n, "loft" + k, mat4([x, FL + y, z], ry ?? x * 2, s)]);
    wallBox(x - 0.28 * s, z, x + 0.28 * s, z, 0.56 * s, FL + y - 0.1, FL + y + 0.55 * s);
  };
  for (const [x, z, s, ry] of [[-19.2, 6.9, 1.1, 0.2], [-20.5, 7.1, 1, 1.3], [-28.6, -6.8, 1.1, 0.5], [-32.2, 6.7, 1.1, 0]]) at("crate", "crate", x, z, s, ry);
  for (const [x, z, s] of [[-21.7, 6.9, 1], [-27.2, -6.9, 1], [-19, -6.8, 1.1]]) at("basket", "basket", x, z, s);
  for (const [x, z, s] of [[-22.8, 7, 2.3], [-23.5, 7.2, 1.9], [-32.3, 5.2, 2.4], [-20.2, -7, 2.4]]) at("jar", "jar", x, z, s * 0.9);
  sheet(o, -25.6, y + 0.012, 4.9, 0.95, 2, "mat", 0.25);
  cushion(o, -25.45, y + 0.09, 5.7, 0.6, 0.16, 0.34, [0.3, 0.2, 0.12]);
  turned(o.gold, -24.6, y, 4.6, 0.7, CUP);
  sheet(o, -24.5, y + 0.012, 5.1, 0.4, 0.3, "sheet", 0.6);
  for (let i = 0; i < 5; i++) lying(o.cloth, -30.5 + i * 0.26, y + 0.12 + (i % 2) * 0.02, 7.1, [[0, -0.9], [0.12, -0.9], [0.12, 0.9], [0, 0.9]], CREAM.map((c) => c * (0.6 + 0.1 * i)));
  wood(o, -22.6, y + 0.9, -7.6, 0.05, 2, 0.05, [0.6, 0.4, 0.3], 0, -0.3);
  for (const [k, a] of [[1.55, 0.6], [1.9, 0.4]]) o.cloth.add(new THREE.ConeGeometry(a, 0.4, 12, 1, true), mat4([-22.6, FL + y + k, -7.6 - (k - 0.9) * 0.3], 0, 1, -0.3), { tint: YEL.map((c) => c * 0.4) });
  chest("loft", -24.2, -7.2, 1.1, 0.1, y, [0.6, 0.38, 0.28]);
  wallBox(-24.8, -7.2, -23.6, -7.2, 0.6, FL + y, FL + y + 0.7);
  for (const x of [-29.25, -25.35, -21.45]) wood(o, x, y + 0.06, 0, 0.2, 0.12, SILL * 2, HW);
}
