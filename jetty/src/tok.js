import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DOORS, ROOMS } from "./denah.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
const { sin, cos, abs, PI } = Math, H = 2.72, DARK = [0.27, 0.15, 0.08], TEAK = [0.42, 0.24, 0.12], CREAM = [0.66, 0.6, 0.47];
export const LAMP = { living: [0, 2.2, 4.5], kitchen: [4.06, 2.38, 1.1], bedroom: [5.4, 1.12, 5.11] };

export function buildRooms({ skin, show, item, cube, planks, paint, fade, faces, glass }) {
  const root = new THREE.Group(), f = fade(1931, 0.1), r = rng(118), bins = {};
  const bin = (name, over) => bins[name] = { gb: new GB(), over };
  const cloth = (w, h, draw) => {
    const t = paint(w, h, draw);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const batik = cloth(256, 256, (g, w) => {
    g.fillStyle = "#6d2a1c";
    g.fillRect(0, 0, w, w);
    for (const [x, y] of [[64, 64], [192, 192]]) for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(x, y);
      g.rotate(i * PI / 4);
      g.fillStyle = i % 2 ? "#d9a441" : "#e8d3a0";
      g.beginPath();
      g.ellipse(0, -32, 9, 24, 0, 0, 7);
      g.fill();
      g.restore();
    }
    g.fillStyle = "#c98a35";
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32 + 12, j * 32 + 12, 6, 6);
  });
  const quilt = cloth(256, 256, (g, w) => {
    g.fillStyle = "#2d5a63";
    g.fillRect(0, 0, w, w);
    g.lineWidth = 7;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      g.strokeStyle = (i + j) % 2 ? "#e2d3ad" : "#b8623c";
      g.beginPath();
      g.arc(i * 32 + 16, j * 32 + 32, 14, PI, 0);
      g.stroke();
    }
  });
  const weave = cloth(128, 128, (g, w) => {
    g.fillStyle = "#8b6a3c";
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      g.fillStyle = ["#d8b877", "#c9a35f"][(i + j) % 2];
      (i + j) % 2 ? g.fillRect(i * 16, j * 16 + 2, 16, 12) : g.fillRect(i * 16 + 2, j * 16, 12, 16);
    }
  });
  const tile = cloth(128, 128, (g, w) => {
    g.fillStyle = "#b9b4a4";
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#e9e6da";
    g.fillRect(2, 2, w - 4, w - 4);
  });
  const wood = planks("white_planks_clean");
  bin("wall", planks("distressed_painted_planks"));
  bin("wood", { ...wood, roughness: 0.7 });
  bin("lino", { ...planks("old_linoleum_flooring_01"), roughness: 0.75 });
  bin("plain", { roughness: 0.6 });
  bin("shiny", { roughness: 0.22 });
  bin("metal", { roughness: 0.34, metalness: 0.85 });
  bin("batik", { map: batik, roughness: 0.95 });
  bin("quilt", { map: quilt, roughness: 0.95 });
  bin("weave", { map: weave, roughness: 0.9 });
  bin("leaf", { roughness: 0.6 });
  bin("tile", { map: tile, roughness: 0.3 });
  const box = (b, p, q, tint, k = 1, flip) => cube(bins[b].gb, p, q, k, tint, flip);
  const soft = (b, [a, c, d], [e, h, i], tint, round = 0.05, turn = 0) => {
    const g = new RoundedBoxGeometry(e - a, h - c, i - d, 3, round);
    bins[b].gb.add(g, mat4([(a + e) / 2, (c + h) / 2, (d + i) / 2], turn), { tint, tris: Array.from({ length: g.attributes.position.count }, (_, n) => n) });
  };
  const tube = (b, at, r0, r1, h, tint, { rx = 0, rz = 0, ry = 0, n = 20, shut = true } = {}) => bins[b].gb.add(new THREE.CylinderGeometry(r1, r0, h, n, 1, !shut), mat4(at, ry, 1, rx, rz), { tint });
  const lathe = (b, at, line, tint, n = 28) => bins[b].gb.add(new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), n), mat4(at), { tint });

  const slab = (axis, c0, c1, from, to, holes, tint) => {
    const put = (a, b, y0, y1) => b > a && y1 > y0 && box("wall", axis === "x" ? [a, y0, c0] : [c0, y0, a], axis === "x" ? [b, y1, c1] : [c1, y1, b], tint, 1.5);
    let at = from;
    for (const [a, b, y0, y1] of holes) {
      put(at, a, 0, H);
      put(a, b, 0, y0);
      put(a, b, y1, H);
      at = b;
    }
    put(at, to, 0, H);
  };
  const frame = (axis, c0, c1, [a, b, y0, y1], w = 0.08) => {
    const put = (p, q, u, v) => box("wood", axis === "x" ? [p, u, c0] : [c0, u, p], axis === "x" ? [q, v, c1] : [c1, v, q], CREAM, 1.2);
    put(a - w, a, y0 ? y0 - w : 0, y1 + w);
    put(b, b + w, y0 ? y0 - w : 0, y1 + w);
    put(a, b, y1, y1 + w);
    if (y0) put(a, b, y0 - w, y0);
  };
  const sash = (axis, c, [a, b, y0, y1]) => {
    const put = (p, q, u, v) => box("wood", axis === "x" ? [p, u, c - 0.015] : [c - 0.015, u, p], axis === "x" ? [q, v, c + 0.015] : [c + 0.015, v, q], CREAM, 1.2);
    for (let i = 1; i < 4; i++) put(a + (b - a) * i / 4 - (i === 2 ? 0.025 : 0.01), a + (b - a) * i / 4 + (i === 2 ? 0.025 : 0.01), y0, y1);
    put(a, b, y1 - 0.31, y1 - 0.28);
    for (const { m } of glass) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), m);
      o.position.set(axis === "x" ? (a + b) / 2 : c, (y0 + y1) / 2, axis === "x" ? c : (a + b) / 2);
      o.rotation.y = axis === "x" ? c > 0 ? PI : 0 : c > 0 ? -PI / 2 : PI / 2;
      o.renderOrder = 5;
      root.add(o);
    }
  };
  const drape = (axis, c, [a, b, y0, y1], inward, map, tint, drop = 0.2) => {
    for (const s of [-1, 1]) {
      const w = (b - a) * 0.3, h = y1 - y0 + 0.1 + drop, g = new THREE.PlaneGeometry(w, h, 24, 8), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const u = P.getX(i), v = 0.5 - P.getY(i) / h, on = (a + b) / 2 + s * ((b - a) / 2 + 0.05 - (w / 2 + u * s) * (1 - 0.35 * sin(PI * v))), y = P.getY(i) + y1 + 0.1 - h / 2, off = c + inward * (0.09 + 0.02 * sin(u * 110 + v * 2));
        axis === "x" ? P.setXYZ(i, on, y, off) : P.setXYZ(i, off, y, on);
      }
      g.computeVertexNormals();
      bins[map].gb.add(g, mat4([0, 0, 0]), { tint });
    }
    const rod = [(a + b) / 2, y1 + 0.1, c + inward * 0.09];
    tube("metal", axis === "x" ? rod : [rod[2], rod[1], rod[0]], 0.011, 0.011, b - a + 0.4, [0.5, 0.36, 0.14], axis === "x" ? { rz: PI / 2, n: 8 } : { rx: PI / 2, n: 8 });
  };

  const { living: L, kitchen: K, bedroom: B } = ROOMS, ds = DOORS.study, dk = DOORS.kitchen, db = DOORS.bedroom, T = 0.06, honey = [0.62, 0.45, 0.27], sky = [0.38, 0.54, 0.6], sage = [0.52, 0.55, 0.41];
  const inDoor = [ds[0], ds[2], 0, 2.05], kDoor = [dk[1], dk[3], 0, 2.08], bDoor = [db[1], db[3], 0, 2.05], front = [0.15, 1.25, 0, 2.1], west = [3.75, 5.25, 1, 2.15], south = [-1.9, -0.7, 1, 2.15], north = [3.2, 4.7, 1.12, 2.15], east = [4.3, 5.2, 1, 2.1];
  slab("x", L[1], L[1] + 0.012, L[0], L[2], [inDoor], honey);
  slab("x", L[3], L[3] + T, L[0], L[2], [south, front], honey);
  slab("z", L[0] - T, L[0], L[1], L[3], [west], honey);
  slab("z", L[2], L[2] + T / 2, L[1], L[3], [kDoor, bDoor], honey);
  slab("z", K[0] - T / 2, K[0] + 0.006, K[1], K[3], [kDoor], sky);
  slab("x", K[1] - T, K[1], K[0], K[2], [north], sky);
  slab("z", K[2], K[2] + T, K[1], K[3], [], sky);
  slab("x", K[3], K[3] + T / 2, K[0], K[2], [], sky);
  slab("z", B[0] - T / 2, B[0], B[1], B[3], [bDoor], sage);
  slab("x", B[1] - T / 2, B[1], B[0], B[2], [], sage);
  slab("x", B[3], B[3] + T, B[0], B[2], [], sage);
  slab("z", B[2], B[2] + T, B[1], B[3], [east], sage);
  frame("x", L[1], L[1] + 0.035, inDoor);
  frame("x", L[3] - 0.03, L[3] + T, front);
  frame("z", L[2] - 0.025, K[0] + 0.025, kDoor);
  frame("z", L[2] - 0.025, B[0] + 0.025, bDoor);
  for (const [axis, c, h, a, b] of [["z", L[0], west, L[0] - T, L[0] + 0.04], ["x", L[3], south, L[3] - 0.04, L[3] + T], ["x", K[1], north, K[1] - T, K[1] + 0.04], ["z", B[2], east, B[2] - 0.04, B[2] + T]]) {
    frame(axis, a, b, h);
    sash(axis, c + (c > 0 ? 0.03 : -0.03), h);
  }
  drape("z", L[0], west, 1, "batik", [0.8, 0.72, 0.6]);
  drape("x", L[3], south, -1, "batik", [0.8, 0.72, 0.6]);
  drape("z", B[2], east, -1, "quilt", [0.8, 0.8, 0.75]);
  drape("z", L[2], [kDoor[0], kDoor[1], 0.75, 1.96], -1, "batik", [0.75, 0.8, 0.6], 0);

  for (const [n, q] of [["living", L], ["kitchen", K], ["bedroom", B]]) {
    const [a, b, c, d] = q, z0 = n === "living" ? 2.2 : b;
    box(n === "kitchen" ? "lino" : "wood", [n === "living" ? a : a - T, -0.05, z0], [c, 0, d], n === "kitchen" ? [0.6, 0.62, 0.6] : [0.3, 0.2, 0.11], n === "kitchen" ? 1.7 : 1.1, true);
    box("wood", [a, H, b], [c, H + 0.03, d], [0.52, 0.49, 0.41], 1.6, true);
    for (let z = b + 1.05; z < d - 0.4; z += 1.1) box("wood", [a, H - 0.12, z - 0.05], [c, H, z + 0.05], [0.3, 0.2, 0.13], 0.9, true);
    for (const x of [a, c]) for (const z of [b, d]) box("wood", [x - 0.07, 0, z - 0.07], [x + 0.07, H, z + 0.07], [0.3, 0.2, 0.13], 0.9);
  }
  const skirt = (axis, c, side, from, to, holes) => {
    let at = from;
    for (const [a, b] of [...holes, [to, to]]) {
      for (const [y0, y1, d] of [[0, 0.11, 0.02], [0.9, 0.95, 0.024]]) {
        const p = side > 0 ? c : c - d, q = side > 0 ? c + d : c;
        if (a - 0.08 > at) box("wood", axis === "x" ? [at, y0, p] : [p, y0, at], axis === "x" ? [a - (a === to ? 0 : 0.08), y1, q] : [q, y1, a - (a === to ? 0 : 0.08)], CREAM, 1.2);
      }
      at = b + 0.08;
    }
  };
  skirt("x", L[1] + 0.012, 1, L[0], L[2], [inDoor]);
  skirt("x", L[3], -1, L[0], L[2], [front]);
  skirt("z", L[0], 1, L[1], L[3], []);
  skirt("z", L[2], -1, L[1], L[3], [kDoor, bDoor]);
  skirt("z", B[0], 1, B[1], B[3], [bDoor]);
  skirt("x", B[1], 1, B[0], B[2], []);
  skirt("x", B[3], -1, B[0], B[2], []);
  skirt("z", B[2], -1, B[1], B[3], []);

  root.fronts = [[0.15, 0, 0.547], [1.25, -0.547, 0]].map(([at, x0, x1], i) => {
    const o = new THREE.Group(), was = [bins.wood.gb, bins.metal.gb];
    for (const b of [bins.wood, bins.metal]) b.gb = new GB();
    box("wood", [x0, 0, -0.035], [x1, 2.1, 0.01], TEAK, 1.1);
    for (const [y, h] of [[0.12, 0.7], [0.94, 0.42]]) box("wood", [x0 + 0.08, y, -0.055], [x1 - 0.08, y + h, -0.035], [0.5, 0.29, 0.15], 1.1);
    for (let k = 0; k < 7; k++) box("wood", [x0 + 0.08, 1.47 + k * 0.075, -0.055], [x1 - 0.08, 1.51 + k * 0.075, -0.035], [0.5, 0.29, 0.15], 1.1);
    if (i) tube("metal", [-0.5, 1.02, -0.07], 0.022, 0.022, 0.05, [0.8, 0.6, 0.25], { rx: PI / 2 });
    else box("metal", [0.41, 1.2, -0.075], [0.54, 1.235, -0.055], [0.5, 0.48, 0.44]);
    const made = [bins.wood, bins.metal].map((b) => [b.gb.build(), b.over]);
    [bins.wood.gb, bins.metal.gb] = was;
    made.forEach(([g, over]) => show(g, skin(over, f), f, true, o));
    o.position.set(at, 0, L[3] - 0.005);
    root.add(o);
    return o;
  });
  soft("plain", [0.25, 0, 6.2], [1.15, 0.014, 6.72], [0.16, 0.1, 0.06], 0.006);
  for (const [x, z, a] of [[1.5, 6.62, 0.05], [1.64, 6.6, -0.08]]) {
    soft("plain", [x - 0.05, 0, z - 0.13], [x + 0.05, 0.03, z + 0.13], [0.12, 0.07, 0.04], 0.012, a);
    soft("plain", [x - 0.052, 0.03, z - 0.02], [x + 0.052, 0.062, z + 0.07], [0.2, 0.11, 0.06], 0.014, a);
  }

  for (const z of [3.58, 5.36]) {
    box("wood", [-2.3, 0, z], [-2.24, 0.86, z + 0.06], TEAK);
    box("wood", [-1.68, 0, z], [-1.62, 0.62, z + 0.06], TEAK);
    box("wood", [-2.3, 0.6, z - 0.01], [-1.6, 0.645, z + 0.07], TEAK, 1, true);
  }
  box("wood", [-2.3, 0.27, 3.6], [-1.62, 0.33, 5.4], TEAK);
  box("wood", [-2.31, 0.8, 3.6], [-2.25, 0.87, 5.4], TEAK);
  for (let i = 0; i < 3; i++) {
    soft("batik", [-2.18, 0.33, 3.66 + i * 0.57], [-1.62, 0.47, 4.21 + i * 0.57], [0.85, 0.8, 0.7]);
    soft("batik", [-2.26, 0.44, 3.68 + i * 0.57], [-2.1, 0.88, 4.19 + i * 0.57], [0.85, 0.8, 0.7]);
  }
  box("wood", [-1.15, 0.36, 3.95], [-0.6, 0.4, 5.05], TEAK, 1, false);
  for (const x of [-1.11, -0.69]) for (const z of [3.99, 4.96]) box("wood", [x, 0, z], [x + 0.05, 0.36, z + 0.05], TEAK);
  soft("plain", [-1.08, 0.4, 4.28], [-0.67, 0.404, 4.72], [0.62, 0.56, 0.44], 0.002);
  lathe("shiny", [-0.88, 0.404, 4.42], [[0, 0], [0.05, 0], [0.066, 0.05], [0.055, 0.1], [0.025, 0.115], [0, 0.125]], [0.72, 0.74, 0.7]);
  tube("shiny", [-0.8, 0.465, 4.42], 0.014, 0.008, 0.075, [0.72, 0.74, 0.7], { rz: -0.9, n: 10 });
  for (const z of [4.55, 4.64]) lathe("shiny", [-0.84 - (z - 4.55), 0.404, z], [[0.018, 0], [0.024, 0.004], [0.033, 0.05], [0.03, 0.05], [0.02, 0.008], [0, 0.008]], [0.72, 0.74, 0.7], 18);

  for (const [y0, y1] of [[0, 0.09], [0.5, 0.54], [0.9, 0.93], [1.26, 1.29], [1.66, 1.72]]) box("wood", [2, y0, 3.47], [2.38, y1, 4.18], DARK, 1, true);
  for (const z of [3.47, 4.14]) box("wood", [2, 0, z], [2.38, 1.7, z + 0.04], DARK);
  box("wood", [2.36, 0, 3.47], [2.38, 1.7, 4.18], DARK);
  box("wood", [2, 0.09, 3.51], [2.02, 0.5, 3.815], TEAK);
  box("wood", [2, 0.09, 3.835], [2.02, 0.5, 4.14], TEAK);
  for (const z of [3.78, 3.87]) bins.metal.gb.add(new THREE.SphereGeometry(0.012, 10, 8), mat4([1.99, 0.32, z]), { tint: [0.8, 0.6, 0.25] });
  const plate = (at, s, tint, rz = 0) => tube("shiny", at, s * 0.7, s, 0.018, tint, { rz: PI / 2 + rz, n: 28 });
  for (const [z, c] of [[3.64, [0.2, 0.32, 0.6]], [3.83, [0.75, 0.73, 0.66]], [4.02, [0.2, 0.32, 0.6]]]) {
    plate([2.31, 1.4, z], 0.085, c, 0.18);
    plate([2.298, 1.4, z], 0.05, [0.78, 0.77, 0.7], 0.18);
  }
  for (let i = 0; i < 5; i++) lathe("shiny", [2.17, 0.93, 3.6 + i * 0.115], [[0.02, 0], [0.036, 0.02], [0.04, 0.062], [0.036, 0.062], [0, 0.02]], i % 2 ? [0.75, 0.73, 0.66] : [0.55, 0.16, 0.12], 18);
  lathe("metal", [2.2, 0.54, 3.68], [[0.05, 0], [0.05, 0.02], [0.015, 0.05], [0.015, 0.09], [0.06, 0.15], [0.065, 0.24], [0.055, 0.24], [0, 0.12]], [0.85, 0.62, 0.22]);
  lathe("shiny", [2.2, 0.54, 3.95], [[0, 0], [0.06, 0], [0.085, 0.07], [0.05, 0.16], [0.035, 0.2], [0.05, 0.23], [0.04, 0.23], [0, 0.19]], [0.16, 0.34, 0.3]);

  box("wood", [1.92, 0.6, 5.77], [2.38, 0.64, 6.43], TEAK, 1, true);
  for (const x of [1.95, 2.31]) for (const z of [5.8, 6.35]) box("wood", [x, 0, z], [x + 0.045, 0.6, z + 0.045], TEAK);
  soft("wood", [2.06, 0.64, 5.9], [2.27, 0.89, 6.31], TEAK, 0.03);
  const decal = (w, h, map, at, ry, o = {}, rx = 0) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    const m = show(g, skin({ map, roughness: 0.8, ...o }, f), f, false, root);
    m.position.set(...at);
    m.rotation.set(rx, ry, 0, "YXZ");
    return m;
  };
  decal(0.36, 0.2, paint(360, 200, (g, w, h) => {
    g.fillStyle = "#20170f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#7d6238";
    for (let y = 16; y < h - 60; y += 9) g.fillRect(14, y, 200, 4);
    g.fillStyle = "#f0d9a0";
    g.fillRect(228, 18, 118, 74);
    g.fillStyle = "#4b3420";
    for (let i = 0; i < 12; i++) g.fillRect(236 + i * 9, 34, 2, i % 3 ? 16 : 30);
    g.fillStyle = "#b8321f";
    g.fillRect(287, 24, 3, 60);
    for (const x of [252, 320]) {
      g.fillStyle = "#cdb68a";
      g.beginPath();
      g.arc(x, 142, 23, 0, 7);
      g.fill();
    }
  }), [2.058, 0.765, 6.105], -PI / 2);
  tube("metal", [2.25, 1.05, 5.98], 0.004, 0.003, 0.36, [0.7, 0.7, 0.68], { rx: -0.35, n: 6 });
  decal(2.1, 2.3, paint(512, 560, (g, w, h) => {
    g.fillStyle = "#8a6a3a";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      const k = abs((x + y) % 96 - 48) + abs((x - y + 960) % 96 - 48), edge = x < 40 || y < 40 || x > w - 48 || y > h - 48;
      g.fillStyle = edge ? (x + y) % 32 < 16 ? "#7b2a22" : "#caa465" : k < 28 ? "#7b2a22" : k > 74 ? "#3f5a3a" : ["#caa465", "#d9b97c"][(x + y) / 8 % 2];
      g.fillRect(x, y, 7, 7);
    }
  }), [-0.95, 0.006, 4.5], 0, { roughness: 0.95 }, -PI / 2);
  item("hanging_picture_frame_02", [-0.75, 1.62, 2.275], 0, 0.95, 1931, { only: /_02$/, to: root, f });
  faces.push(decal(0.58, 0.336, null, [-0.75, 1.591, 2.286], 0));
  item("hanging_picture_frame_03", [-1.65, 1.62, 2.275], 0, 1.05, 1931, { only: /_03$/, to: root, f });
  decal(0.264, 0.368, paint(264, 368, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, "#e9c07a");
    s.addColorStop(0.5, "#b9835a");
    s.addColorStop(1, "#33452c");
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3a2418";
    g.fillRect(70, 210, 130, 52);
    g.beginPath();
    g.moveTo(46, 212);
    g.lineTo(96, 150);
    g.lineTo(176, 150);
    g.lineTo(224, 212);
    g.fill();
    for (let x = 76; x < 200; x += 28) g.fillRect(x, 260, 6, 34);
    g.fillStyle = "#e8b765";
    for (const x of [92, 126, 160]) g.fillRect(x, 222, 14, 22);
    g.strokeStyle = "#1f2a1a";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(228, 300);
    g.quadraticCurveTo(236, 180, 222, 96);
    g.stroke();
    g.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.moveTo(222, 96);
      g.quadraticCurveTo(222 + cos(i * 0.8) * 30, 84 + sin(i * 0.8) * 16, 222 + cos(i * 0.8) * 46, 112 + sin(i * 0.8) * 22);
      g.stroke();
    }
  }), [-1.65, 1.617, 2.285], 0);
  const pendant = (at, size, power) => {
    const g = new THREE.SphereGeometry(size, 24, 14);
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    const o = show(g, skin({ color: 0xfff0d8, emissive: new THREE.Color(...power) }, f), f, false, root);
    o.position.set(...at);
  };
  pendant([0, 2.42, 4.5], 0.13, [2.4, 1.75, 1.05]);
  tube("metal", [0, 2.63, 4.5], 0.012, 0.012, 0.2, [0.5, 0.36, 0.14], { n: 8 });
  tube("metal", [0, 2.7, 4.5], 0.07, 0.06, 0.03, [0.5, 0.36, 0.14]);

  box("wood", [2.47, 0.08, -0.88], [4.9, 0.84, -0.36], [0.5, 0.52, 0.46], 1.2);
  box("plain", [2.47, 0, -0.88], [4.9, 0.08, -0.42], [0.1, 0.09, 0.08]);
  box("tile", [2.47, 0.84, -0.9], [4.92, 0.88, -0.32], [0.7, 0.7, 0.66], 0.15);
  box("tile", [2.47, 0.88, -0.9], [4.92, 1.04, -0.885], [0.55, 0.72, 0.74], 0.15);
  for (let i = 0; i < 4; i++) {
    const x = 2.52 + i * 0.6;
    box("wood", [x, 0.14, -0.36], [x + 0.55, 0.78, -0.343], [0.58, 0.6, 0.52], 1.2);
    box("metal", [x + 0.23, 0.7, -0.343], [x + 0.32, 0.715, -0.325], [0.7, 0.7, 0.68]);
  }
  box("metal", [3.62, 0.881, -0.8], [4.24, 0.889, -0.4], [0.66, 0.68, 0.7]);
  box("plain", [3.66, 0.884, -0.76], [4.2, 0.891, -0.44], [0.13, 0.14, 0.15]);
  tube("metal", [3.93, 1.02, -0.83], 0.014, 0.012, 0.28, [0.75, 0.76, 0.78], { n: 10 });
  tube("metal", [3.93, 1.155, -0.75], 0.011, 0.011, 0.17, [0.75, 0.76, 0.78], { rx: PI / 2, n: 10 });
  soft("shiny", [2.62, 0.88, -0.8], [3.32, 0.97, -0.4], [0.05, 0.05, 0.055], 0.015);
  for (const x of [2.8, 3.14]) {
    tube("metal", [x, 0.98, -0.62], 0.075, 0.07, 0.02, [0.25, 0.25, 0.26]);
    tube("shiny", [x, 0.925, -0.396], 0.022, 0.018, 0.03, [0.55, 0.55, 0.55], { rx: PI / 2 });
  }
  lathe("metal", [2.8, 0.99, -0.62], [[0, 0], [0.07, 0.008], [0.13, 0.045], [0.168, 0.095], [0.162, 0.095], [0.12, 0.05], [0, 0.012]], [0.12, 0.12, 0.13]);
  tube("plain", [2.8, 1.09, -0.41], 0.013, 0.016, 0.17, [0.2, 0.11, 0.06], { rx: PI / 2 - 0.15, n: 10 });
  lathe("metal", [3.14, 0.99, -0.62], [[0, 0], [0.09, 0], [0.1, 0.03], [0.09, 0.1], [0.04, 0.135], [0.014, 0.14], [0.014, 0.16], [0, 0.165]], [0.8, 0.8, 0.8]);
  tube("metal", [3.245, 1.07, -0.62], 0.018, 0.01, 0.1, [0.8, 0.8, 0.8], { rz: -0.8, n: 10 });
  bins.plain.gb.add(new THREE.TorusGeometry(0.07, 0.009, 8, 18, PI), mat4([3.14, 1.11, -0.62]), { tint: [0.05, 0.05, 0.05] });
  soft("shiny", [4.5, 0.88, -0.78], [4.8, 1.1, -0.48], [0.78, 0.76, 0.7], 0.06);
  tube("shiny", [4.65, 1.105, -0.63], 0.12, 0.1, 0.03, [0.55, 0.12, 0.1]);
  for (let i = 0; i < 4; i++) plate([4.32 + i * 0.03, 0.985, -0.66], 0.1, i % 2 ? [0.75, 0.75, 0.7] : [0.3, 0.5, 0.45], 0.1);
  soft("shiny", [4.97, 0.03, -0.88], [5.62, 1.62, -0.26], [0.62, 0.68, 0.64], 0.03);
  box("plain", [4.975, 1.13, -0.262], [5.615, 1.14, -0.255], [0.12, 0.13, 0.13]);
  for (const y of [0.86, 1.18]) box("metal", [5.02, y, -0.26], [5.045, y + 0.22, -0.225], [0.75, 0.76, 0.76]);
  for (const [x, y, c] of [[5.3, 1.42, [0.7, 0.12, 0.08]], [5.42, 1.36, [0.85, 0.6, 0.1]], [5.36, 0.98, [0.1, 0.3, 0.6]]]) box("plain", [x, y, -0.262], [x + 0.055, y + 0.045, -0.25], c);
  decal(0.15, 0.2, paint(150, 200, (g) => {
    g.fillStyle = "#f4efdf";
    g.fillRect(0, 0, 150, 200);
    g.strokeStyle = "#35507d";
    g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(16, 34 + i * 22);
      for (let x = 16; x < 80 + r() * 50; x += 6) g.lineTo(x, 34 + i * 22 + (r() - 0.5) * 8);
      g.stroke();
    }
  }), [5.22, 0.98, -0.254], 0);
  for (const y of [1.4, 1.78]) {
    box("wood", [5.42, y, 0.2], [5.66, y + 0.03, 1.4], TEAK, 1, true);
    for (const z of [0.3, 1.26]) box("wood", [5.48, y - 0.12, z], [5.66, y, z + 0.03], TEAK);
  }
  const spice = [[0.5, 0.18, 0.05], [0.62, 0.42, 0.08], [0.28, 0.18, 0.1], [0.65, 0.6, 0.48], [0.2, 0.26, 0.12]];
  for (let i = 0; i < 7; i++) {
    tube("shiny", [5.54, 1.5, 0.3 + i * 0.155], 0.05, 0.05, 0.14, spice[i % 5]);
    tube("plain", [5.54, 1.58, 0.3 + i * 0.155], 0.052, 0.052, 0.025, [0.5, 0.1, 0.08]);
  }
  for (let i = 0; i < 4; i++) lathe("shiny", [5.54, 1.81, 0.36 + i * 0.27], [[0, 0], [0.05, 0], [0.056, 0.11], [0.06, 0.115], [0.05, 0.11], [0, 0.01]], [[0.75, 0.75, 0.7], [0.16, 0.36, 0.55], [0.6, 0.6, 0.3], [0.65, 0.2, 0.14]][i]);
  tube("shiny", [5.4, 0.25, 0.42], 0.16, 0.16, 0.42, [0.62, 0.42, 0.06]);
  tube("shiny", [5.4, 0.5, 0.42], 0.15, 0.06, 0.09, [0.62, 0.42, 0.06]);
  tube("metal", [5.4, 0.59, 0.42], 0.05, 0.05, 0.1, [0.5, 0.5, 0.5]);

  box("plain", [4.15, 0.72, 1.25], [5.15, 0.75, 2.15], [0.66, 0.68, 0.62]);
  box("quilt", [4.13, 0.751, 1.23], [5.17, 0.756, 2.17], [0.85, 0.85, 0.8], 0.5);
  for (const [a, b, c, d] of [[4.13, 1.23, 4.135, 2.17], [5.165, 1.23, 5.17, 2.17], [4.13, 1.23, 5.17, 1.235], [4.13, 2.165, 5.17, 2.17]]) box("quilt", [a, 0.6, b], [c, 0.756, d], [0.85, 0.85, 0.8], 0.5);
  for (const x of [4.2, 5.05]) for (const z of [1.3, 2.05]) box("wood", [x, 0, z], [x + 0.05, 0.72, z + 0.05], TEAK);
  for (const [x, z, turn] of [[4.53, 1.64, 0.5], [4.71, 1.72, -0.4]]) {
    bins.leaf.gb.add(new THREE.ConeGeometry(0.105, 0.1, 4, 1), mat4([x, 0.822, z], turn + PI / 4, [1, 1, 0.78]), { tint: [0.2, 0.36, 0.1] });
    bins.leaf.gb.add(new THREE.TorusGeometry(0.052, 0.004, 5, 16), mat4([x, 0.826, z], 0, [1, 1, 1], PI / 2), { tint: [0.75, 0.16, 0.1] });
  }
  lathe("shiny", [4.62, 0.757, 1.68], [[0, 0.004], [0.14, 0.004], [0.2, 0.02], [0.205, 0.016], [0.14, 0], [0, 0]], [0.78, 0.8, 0.76], 36);
  root.saji = new THREE.Group();
  root.saji.position.set(4.62, 0.757, 1.68);
  {
    const gb = new GB();
    gb.add(new THREE.ConeGeometry(0.27, 0.2, 32, 1, true), mat4([0, 0.1, 0]), { tint: [0.95, 0.42, 0.28] });
    gb.add(new THREE.TorusGeometry(0.268, 0.009, 6, 32), mat4([0, 0.007, 0], 0, 1, PI / 2), { tint: [0.5, 0.12, 0.1] });
    gb.add(new THREE.TorusGeometry(0.022, 0.006, 6, 16), mat4([0, 0.215, 0]), { tint: [0.5, 0.12, 0.1] });
    show(gb.build(), skin(bins.weave.over, f), f, true, root.saji);
  }
  root.add(root.saji);
  root.visit = new THREE.Group();
  root.visit.visible = false;
  root.add(root.visit);
  {
    const old = bins.shiny.gb, rand = rng(442), ink = [0.025, 0.011, 0.004];
    const gb = bins.shiny.gb = new GB();
    for (const [x, z] of [[4.34, 1.43], [4.9, 1.95]]) {
      lathe("shiny", [x, 0.757, z], [[0, 0], [0.09, 0], [0.155, 0.027], [0.155, 0.033], [0.09, 0.008], [0, 0.008]], [0.9, 0.85, 0.72]);
      gb.add(new THREE.TorusGeometry(0.144, 0.003, 5, 32), mat4([x, 0.786, z], 0, 1, PI / 2), { tint: [0.02, 0.16, 0.28] });
    }
    lathe("shiny", [4.62, 0.757, 1.68], [[0, 0], [0.2, 0], [0.214, 0.025], [0.214, 0.18], [0.222, 0.186], [0.222, 0.194], [0.205, 0.194], [0.205, 0.145]], [0.18, 0.34, 0.36]);
    for (const x of [4.37, 4.87]) soft("shiny", [x - 0.045, 0.88, 1.63], [x + 0.045, 0.91, 1.73], ink, 0.012);
    tube("shiny", [4.62, 0.896, 1.68], 0.208, 0.208, 0.025, [0.82, 0.78, 0.65]);
    for (let i = 0; i < 400; i++) {
      const a = rand() * PI * 2, d = Math.sqrt(rand()) * 0.196;
      gb.add(new THREE.SphereGeometry(1, 5, 3), mat4([4.62 + d * Math.cos(a), 0.909 + rand() * 0.006, 1.68 + d * Math.sin(a)], rand() * PI, [0.012, 0.006, 0.005]), { tint: [0.96, 0.91, 0.78] });
    }
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1, x = 1.38 - i * 0.076 + side * 0.1, z = 2.44 + i * 0.466;
      const mud = (u, v, a, b) => gb.add(new THREE.CircleGeometry(1, 12), mat4([x + side * u - v * 0.14, 0.006 + rand() * 0.001, z + v], 0, [a, b, 1], -PI / 2), { tint: ink });
      mud(0, -0.082, 0.036, 0.047);
      mud(0.024, -0.021, 0.017, 0.064);
      mud(0, 0.038, 0.055, 0.047);
      for (let j = 0; j < 5; j++) mud(-0.044 + j * 0.024, 0.11 - j * j * 0.002, 0.016 - j * 0.002, 0.021 - j * 0.003);
      for (let j = 0; j < 30; j++) mud(rand() * 0.19 - 0.095, rand() * 0.32 - 0.16, rand() * 0.006, rand() * 0.011);
    }
    show(gb.build(), skin(bins.shiny.over, f), f, true, root.visit);
    bins.shiny.gb = old;
  }
  item("plastic_thermos", [4.98, 0.757, 1.42], 1.1, 0.86, 1931, { to: root, f });
  lathe("shiny", [4.3, 0.757, 1.95], [[0.028, 0], [0.036, 0.004], [0.04, 0.085], [0.036, 0.085], [0.03, 0.012], [0, 0.012]], [0.5, 0.62, 0.6]);
  item("plastic_monobloc_chair_01", [4.65, 0, 1.02], 0, 0.94, 1931, { to: root, f });
  item("plastic_monobloc_chair_01", [4.65, 0, 2.38], PI, 0.94, 1931, { to: root, f });
  item("mounted_fluorescent_lights", [4.06, H - 0.125, 1.3], 0, [1.35, 1.5, 1.5], 1972, { to: root, f, rx: PI });

  for (const x of [3.62, 5.58]) box("wood", [x, 0, 5.42], [x + 0.06, x > 5 ? 1.05 : 0.55, 6.82], DARK);
  for (const z of [5.42, 6.76]) box("wood", [3.65, 0.24, z], [5.6, 0.36, z + 0.05], DARK);
  soft("plain", [3.69, 0.3, 5.46], [5.57, 0.54, 6.77], [0.68, 0.65, 0.57], 0.06);
  soft("quilt", [3.67, 0.36, 5.43], [4.95, 0.57, 6.8], [0.9, 0.9, 0.85], 0.04);
  for (const z of [5.56, 6.17]) soft("plain", [5.13, 0.52, z], [5.52, 0.67, z + 0.52], [0.72, 0.69, 0.6], 0.07);
  tube("batik", [4.55, 0.66, 6.55], 0.1, 0.1, 0.85, [0.85, 0.8, 0.7], { rz: PI / 2 });
  box("wood", [5.18, 0, 4.9], [5.64, 0.6, 5.32], TEAK, 1);
  box("wood", [5.165, 0.36, 4.94], [5.18, 0.54, 5.28], DARK);
  tube("metal", [5.4, 0.72, 5.11], 0.06, 0.018, 0.24, [0.7, 0.52, 0.22]);
  {
    const g = new THREE.CylinderGeometry(0.08, 0.14, 0.18, 24, 1, true);
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    show(g, skin({ color: 0xe8c690, emissive: new THREE.Color(1.5, 0.85, 0.36) }, f), f, false, root).position.set(5.4, 0.92, 5.11);
  }
  box("wood", [4.22, 0.06, 3.57], [5.38, 1.92, 4.06], DARK, 1);
  box("wood", [4.18, 1.92, 3.57], [5.42, 1.97, 4.1], TEAK, 1, true);
  for (const x of [4.26, 4.81]) {
    box("wood", [x, 0.12, 4.06], [x + 0.53, 1.86, 4.08], TEAK);
    box("wood", [x + 0.07, 0.2, 4.08], [x + 0.46, 0.85, 4.09], [0.5, 0.29, 0.15]);
    box("wood", [x + 0.07, 0.95, 4.08], [x + 0.46, 1.78, 4.09], [0.5, 0.29, 0.15]);
  }
  for (const x of [4.75, 4.85]) bins.metal.gb.add(new THREE.SphereGeometry(0.015, 10, 8), mat4([x, 1, 4.1]), { tint: [0.8, 0.6, 0.25] });
  soft("wood", [4.35, 1.97, 3.62], [4.95, 2.2, 3.98], [0.24, 0.2, 0.16], 0.03);
  for (const z of [5.62, 6.55]) {
    box("wood", [2.64, 0, z], [2.69, 0.98, z + 0.04], TEAK);
    box("wood", [2.5, 0, z], [2.84, 0.04, z + 0.04], TEAK);
  }
  for (const y of [0.55, 0.95]) tube("wood", [2.665, y, 6.1], 0.017, 0.017, 0.95, TEAK, { rx: PI / 2, n: 10 });
  const mat = paint(256, 420, (g, w, h) => {
    g.fillStyle = "#5c1320";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d8b25f";
    g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.lineWidth = 2;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = "#1f4a3a";
    g.beginPath();
    g.moveTo(48, h - 44);
    g.lineTo(48, 170);
    g.quadraticCurveTo(52, 110, w / 2, 60);
    g.quadraticCurveTo(w - 52, 110, w - 48, 170);
    g.lineTo(w - 48, h - 44);
    g.fill();
    g.stroke();
    for (let y = 150; y < h - 60; y += 36) for (let x = 72; x < w - 60; x += 28) {
      g.fillStyle = (x + y) % 3 ? "#d8b25f" : "#a43a34";
      g.fillRect(x, y, 6, 6);
    }
  });
  decal(0.5, 0.62, mat, [2.695, 0.655, 5.95], PI / 2, { roughness: 0.95 });
  decal(0.5, 0.42, mat, [2.635, 0.755, 5.95], -PI / 2, { roughness: 0.95 });
  tube("quilt", [2.665, 0.968, 6.38], 0.032, 0.032, 0.28, [0.7, 0.75, 0.7], { rx: PI / 2 });
  box("quilt", [2.63, 0.5, 6.25], [2.7, 0.97, 6.51], [0.7, 0.75, 0.7], 0.6);
  box("wood", [2.5, 0, 3.48 + 0.12], [2.54, 2.03, 4.24], TEAK, 1.1);
  for (const y of [0.25, 0.85, 1.45]) box("wood", [2.54, y, 3.7], [2.555, y + 0.45, 4.14], [0.5, 0.29, 0.15], 1.1);

  for (const { gb, over } of Object.values(bins)) show(gb.build(), skin(over, f), f, true, root);
  return root;
}
