import * as THREE from "three";
import { shapes } from "./goods.js";
import { lathe } from "./istana.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
const { cos, floor, PI, sin } = Math;
const SPICE = [[0.62, 0.36, 0.04], [0.42, 0.08, 0.03], [0.05, 0.04, 0.03], [0.34, 0.18, 0.07], [0.55, 0.5, 0.36], [0.2, 0.1, 0.05], [0.7, 0.55, 0.12]];
const DYE = [[0.6, 0.06, 0.04], [0.06, 0.09, 0.32], [0.05, 0.24, 0.2], [0.7, 0.32, 0.05], [0.5, 0.05, 0.22], [0.66, 0.6, 0.5], [0.1, 0.22, 0.42]];

export function wares(M) {
  const fruit = shapes(), make = (f) => {
    const gb = new GB();
    f(gb);
    return gb.build();
  }, heap = (geo, spots) => make((gb) => spots.forEach(([x, y, z, a = 0]) => {
    const from = gb.p.length / 3, C = geo.attributes.color;
    gb.add(geo, mat4([x, y, z], a));
    [...new Set(geo.index.array)].forEach((i, k) => [C.getX(i), C.getY(i), C.getZ(i)].forEach((v, j) => gb.c[(from + k) * 3 + j] = v));
  }));
  const pile = (geo, r, h, n) => heap(geo, Array.from({ length: n }, (_, i) => {
    const k = i < n * 0.6 ? 0 : i < n * 0.9 ? 1 : 2, a = i * 2.4, d = r * (k ? k === 1 ? 0.5 : 0.1 : 0.55 + 0.45 * ((i * 7) % 5) / 5);
    return [cos(a) * d, k * h, sin(a) * d, i * 1.7];
  }));
  return {
    tray: [{ geo: make((gb) => lathe(gb, 0, 0, 0, 1, [[0, 0], [0.19, 0], [0.215, 0.05], [0.2, 0.05], [0.17, 0.02], [0, 0.02]], [0.95, 0.72, 0.42], 14)), mat: M.wood }, { geo: make((gb) => lathe(gb, 0, 0.02, 0, 1, [[0.175, 0], [0.12, 0.055], [0.05, 0.1], [0, 0.112]], [1, 1, 1], 14)), mat: M.cloth, dye: true }],
    cloth: [{ geo: make((gb) => {
      for (const [x, y, k] of [[-0.075, 0.055, 1], [0.045, 0.055, 0.86], [-0.015, 0.15, 1.12]]) gb.add(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 9), mat4([x, y, 0], 0, 1, PI / 2), { tint: [k, k, k] });
    }), mat: M.cloth, dye: true }],
    drape: [{ geo: make((gb) => {
      const g = new THREE.PlaneGeometry(0.62, 0.86, 14, 5), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) P.setZ(i, 0.03 * sin(P.getX(i) * 30) * (0.7 - P.getY(i)));
      g.computeVertexNormals();
      gb.add(g, mat4([0, -0.43, 0]), { tint: [1, 1, 1] });
    }), mat: M.cloth, dye: true }],
    leaves: [{ geo: make((gb) => {
      for (let i = 0; i < 15; i++) gb.add(new THREE.SphereGeometry(0.075, 7, 4), mat4([cos(i * 2.4) * 0.09, 0.012 + floor(i / 5) * 0.02, sin(i * 2.4) * 0.09], i, [1, 0.14, 1.35], 0.1), { tint: i % 3 ? [0.06, 0.15, 0.03] : [0.09, 0.2, 0.04] });
    }), mat: M.cloth }],
    greens: [{ geo: make((gb) => {
      for (let i = 0; i < 7; i++) gb.add(new THREE.ConeGeometry(0.05, 0.36, 6), mat4([(i - 3) * 0.07, 0.05 + (i % 2) * 0.05, (i % 3) * 0.03], 0.2 * i, 1, PI / 2 - 0.1), { tint: i % 2 ? [0.07, 0.17, 0.03] : [0.12, 0.23, 0.05] });
    }), mat: M.cloth }],
    fruit: [{ geo: pile(fruit.mango, 0.17, 0.075, 16), mat: M.cloth }],
    nuts: [{ geo: pile(fruit.coconut, 0.34, 0.17, 13), mat: M.cloth }],
    durians: [{ geo: pile(fruit.durian, 0.3, 0.2, 7), mat: M.cloth }],
    fishes: [{ geo: heap(fruit.kembung, Array.from({ length: 9 }, (_, i) => [(i - 4) * 0.075, 0.004 + (i % 2) * 0.012, (i % 3) * 0.02, 0.1 * sin(i * 3)])), mat: M.cloth }],
    parcels: [{ geo: heap(fruit.nasi, Array.from({ length: 7 }, (_, i) => [(i % 4 - 1.5) * 0.17 + (i > 3 ? 0.08 : 0), i > 3 ? 0.085 : 0, (i % 2) * 0.05, i])), mat: M.cloth }],
    mats: [{ geo: make((gb) => {
      for (const [x, y] of [[-0.08, 0.075], [0.08, 0.075], [0, 0.2]]) gb.add(new THREE.CylinderGeometry(0.075, 0.075, 0.95, 10), mat4([x, y, 0], 0, 1, PI / 2), { tint: [0.6, 0.47, 0.25] });
    }), mat: M.cloth }],
    cooking: [{ geo: make((gb) => {
      for (let i = 0; i < 3; i++) gb.add(new THREE.IcosahedronGeometry(0.12, 1), mat4([cos(i * 2.1) * 0.24, 0.08, sin(i * 2.1) * 0.24]), { tint: [0.1, 0.095, 0.09], tris: Array.from({ length: 240 }, (_, k) => k) });
      lathe(gb, 0, 0.18, 0, 1, [[0, 0], [0.14, 0.01], [0.24, 0.1], [0.25, 0.19], [0.21, 0.25], [0.23, 0.27], [0.19, 0.26], [0, 0.2]], [0.05, 0.04, 0.035], 16);
      lathe(gb, 0, 0.385, 0, 1, [[0.19, 0], [0, 0.012]], [0.42, 0.2, 0.05], 12);
      for (let i = 0; i < 6; i++) gb.add(new THREE.CylinderGeometry(0.02, 0.026, 0.5, 5), mat4([cos(i * 1.05) * 0.2, 0.05, sin(i * 1.05) * 0.2], -i * 1.05, 1, 0, PI / 2 - 0.15), { tint: [0.09, 0.06, 0.04] });
    }), mat: M.cloth }]
  };
}

const T = 0.8;
export function stock(trade, seed) {
  const r = rng(seed + 9), out = [], put = (k, x, y, z, o = {}) => out.push({ k, x, y, z, s: 1, ry: r() * 6, ...o }), any = (l) => l[floor(r() * l.length)];
  ({
    rempah() {
      for (let i = 0; i < 9; i++) put("tray", -1 + (i % 5) * 0.5 + (i > 4 ? 0.25 : 0), T, i > 4 ? 0.08 : 0.55, { dye: SPICE[(i * 3 + seed) % SPICE.length] });
      put("+sack0", -1.5, 0, 0.9);
      put("+jar", 1.2, T, -0.1, { s: 1.2 });
    },
    lada() {
      for (let i = 0; i < 6; i++) put("tray", -0.95 + (i % 3) * 0.9, T, i > 2 ? 0.05 : 0.58, { dye: SPICE[i % 2 ? 2 : 5], s: 1.2 });
      for (const [x, k] of [[-0.7, "+sack0"], [0, "+sack1"], [0.7, "+sack0"]]) put(k, x, 0, 1.25);
    },
    sirih() {
      for (let i = 0; i < 6; i++) put("leaves", -0.95 + (i % 3) * 0.75, T, i > 2 ? 0.05 : 0.55);
      put("tray", 1.05, T, 0.5, { dye: [0.75, 0.73, 0.66] });
      put("tray", 1.05, T, 0.02, { dye: [0.45, 0.2, 0.06] });
    },
    tembikar() {
      for (let i = 0; i < 6; i++) put(any(["+vase", "+vase", "+jar"]), -1 + i * 0.4, T, -0.08, { s: 1 + r() * 0.35 });
      put("+crate", -1.7, 0, 0.5, { s: 1.2 });
      put("+vase", -1.72, 0.42, 0.5, { s: 1.4 });
    },
    anyam() {
      for (let i = 0; i < 6; i++) put("+basket", -0.95 + i * 0.38, T, 0.5 - (i % 2) * 0.4, { s: 1.2 + r() * 0.6 });
      put("mats", -0.6, 0, 1.3, { ry: 1.5 });
      put("mats", 0.7, 0, 1.35, { ry: 1.6 });
    },
    kain() {
      for (let i = 0; i < 7; i++) put("cloth", -1.05 + i * 0.35, T, 0.35 + (i % 2) * 0.12, { ry: 0.05 * (i % 3), dye: DYE[(i + seed) % DYE.length] });
      for (let i = 0; i < 3; i++) put("drape", -0.85 + i * 0.85, 1.92, -0.72, { ry: 0, dye: DYE[(i * 2 + seed + 1) % DYE.length] });
    },
    nasi() {
      put("parcels", 0, T, -0.02, { ry: 0 });
      put("+basket", 1.05, T, -0.05, { s: 1.6 });
      put("leaves", -1.05, T, 0);
    },
    buah() {
      put("fruit", -0.8, T, 0.02);
      put("fruit", 0.1, T, -0.02);
      put("durians", -1.75, 0, 0.7);
      put("greens", 0.9, T, 0, { ry: 0 });
    },
    kelapa() {
      put("nuts", -1.75, 0, 0.6);
      put("nuts", 1.8, 0, 0.5);
    },
    ikan() {
      put("fishes", -0.6, T, 0.02, { ry: 0 });
      put("fishes", 0.55, T, 0, { ry: 0.1 });
      put("+basket", -1.7, 0, 0.6, { s: 2 });
    },
    lauk() {
      put("cooking", 1.75, 0, 0.72, { ry: 0 });
      put("+pot", -0.8, T, 0.2, { s: 1.5 });
      put("+pot", -0.2, T, 0.3, { s: 1.3 });
      put("tray", 0.5, T, 0.3, { dye: [0.7, 0.66, 0.55] });
      put("fishes", -0.4, T, 0.62, { ry: 0 });
    },
    sayur() {
      for (let i = 0; i < 6; i++) put("greens", -0.9 + (i % 3) * 0.75, T, i > 2 ? 0 : 0.5, { ry: 0.1 * i });
      put("+basket", 1.75, 0, 0.6, { s: 2.1 });
    }
  })[trade]?.();
  return out;
}
