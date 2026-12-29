import * as THREE from "three";
import { box, lathe } from "./istana.js";
import { GB, coil, mat4, rope, sag } from "./kit.js";
import { height, HILL } from "./map.js";
import { rng } from "./noise.js";
import { shapes } from "./goods.js";
const { cos, hypot, PI, sin } = Math, V3 = THREE.Vector3, POST = [0.62, 0.48, 0.38];
export const LESUNG = [[-128.91, -285.79], [-130.2, -285]], WELL = { x: 372, z: -492 }, CAMP = { x: -61.6, z: -896.2 }, RACKS = [[326.5, -37.5, 0.1], [333.4, -34.6, -0.15], [352, -36.2, 0.2], [418, -37, 0.1], [446, -40, -0.1]];

export function places({ add, stand, M, cooler }) {
  const r = rng(2026), bar = (gb, a, b, w, tint) => {
    const p = new V3(...a), d = new V3(...b).sub(p), l = d.length();
    gb.add(new THREE.CylinderGeometry(w * 0.9, w, l, 7), new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), { tint });
  };
  {
    const { x, z } = WELL, y = height(x, z, true), stone = new GB(), wood = new GB(), line = new GB(), N = 14;
    for (let c = 0; c < 4; c++) for (let i = 0; i < N; i++) {
      const a = (i + (c % 2) * 0.5) / N * 2 * PI, g = 0.7 + r() * 0.5;
      box(stone, x + sin(a) * 0.92, y - 0.1 + c * 0.225, z + cos(a) * 0.92, 0.4, 0.2, 0.26 + r() * 0.03, [0.62 * g, 0.4 * g, 0.3 * g], a);
    }
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.3, d = 1.3 + r() * 1.1, g = 0.5 + r() * 0.4;
      box(stone, x + sin(a) * d, y - 0.03, z + cos(a) * d, 0.42, 0.09, 0.36, [0.6 * g, 0.5 * g, 0.42 * g], r() * 6);
    }
    lathe(stone, x, y + 0.32, z, 1, [[0.82, 0], [0, 0.002]], [0.012, 0.016, 0.018], 20);
    for (const s of [-1, 1]) box(wood, x + s * 1.18, y + 1.15, z, 0.16, 2.6, 0.16, POST), add("circles", { x: x + s * 1.18, z, r: 0.1, y0: y - 0.5, y1: y + 2.4 });
    box(wood, x, y + 2.36, z, 2.7, 0.16, 0.16, POST);
    bar(wood, [x - 1.1, y + 1.72, z], [x + 1.1, y + 1.72, z], 0.07, POST);
    for (const s of [-1, 1]) box(wood, x, y + 2.62, z + s * 0.52, 3.1, 0.05, 1.22, [0.55, 0.42, 0.33], 0, s * 0.5);
    rope(line, [[x + 0.1, y + 1.66, z + 0.05], [x + 0.1, y + 0.95, z + 0.05]], 0.012, [0.9, 0.82, 0.66]);
    coil(line, [x + 0.45, y + 1.72, z], 0.1, 2, 0.013, 4);
    lathe(wood, x + 0.1, y + 0.72, z + 0.05, 1, [[0, 0], [0.12, 0], [0.155, 0.26], [0.14, 0.26], [0, 0.05]], [0.7, 0.5, 0.34], 12);
    box(wood, x - 2.5, y + 0.4, z + 0.8, 0.42, 0.08, 1.9, [0.85, 0.68, 0.52], 0.4);
    for (const s of [-1, 1]) box(wood, x - 2.5 + s * 0.3, y + 0.17, z + 0.8 + s * 0.72, 0.36, 0.4, 0.14, POST, 0.4);
    add("boxes", { x: x - 2.5, z: z + 0.8, hx: 0.22, hz: 0.95, a: 0.4, y0: y - 0.2, y1: y + 0.44 });
    add("circles", { x, z, r: 0.98, y0: y - 0.5, y1: y + 0.72 });
    stand(stone, M.wood), stand(wood, M.wood), stand(line, M.rope);
    cooler.push([x, z, 0.78]);
  }
  {
    const { x, z } = CAMP, y = (a, b) => height(a, b, true), wood = new GB(), bark = [0.42, 0.33, 0.25], cut = [1.1, 0.82, 0.52];
    const log = (ax, az, l, w, yaw, up = 0) => {
      const h = y(ax, az) + w + up, u = [sin(yaw) * l / 2, cos(yaw) * l / 2];
      bar(wood, [ax - u[0], h, az - u[1]], [ax + u[0], h, az + u[1]], w, bark);
      for (const s of [-1, 1]) wood.add(new THREE.CircleGeometry(w * 0.93, 12), mat4([ax + s * u[0], h, az + s * u[1]], yaw + (s < 0 ? PI : 0)), { tint: cut });
    };
    for (let i = 0; i < 9; i++) log(-70.6 + (i % 4 - 1.5) * 0.62 + (i > 3 ? i > 6 ? 0.6 : 0.3 : 0), -905, 4.2, 0.3, 0.04, i > 3 ? i > 6 ? 1.02 : 0.51 : 0);
    add("boxes", { x: -70.6, z: -905, hx: 1.4, hz: 2.1, a: 0, y0: y(-70.6, -905) - 0.3, y1: y(-70.6, -905) + 1.1 });
    for (const [a, b] of [[x, z], [x + 1.9, z - 1.5]]) {
      const h = y(a, b);
      bar(wood, [a, h - 0.2, b], [a, h + 0.42, b], 0.3, bark);
      wood.add(new THREE.CircleGeometry(0.29, 14), mat4([a, h + 0.422, b], 0, 1, -PI / 2), { tint: cut });
      add("circles", { x: a, z: b, r: 0.31, y0: h - 0.3, y1: h + 0.42 });
    }
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.3, d = 0.5 + r() * 1.6, px = x + 0.8 + cos(a) * d, pz = z - 0.7 + sin(a) * d;
      box(wood, px, y(px, pz) + 0.05, pz, 0.09, 0.07, 0.34 + r() * 0.14, r() < 0.5 ? cut : bark, r() * 6);
    }
    for (let i = 0; i < 40; i++) bar(wood, [-54.6 + (i % 8) * 0.13, y(-54.6, -897) + 0.07 + Math.floor(i / 8) * 0.12, -897.4], [-54.6 + (i % 8) * 0.13, y(-54.6, -897) + 0.07 + Math.floor(i / 8) * 0.12, -896.9 + 0.1 * r()], 0.06, i % 3 ? bark : cut);
    stand(wood, M.wood);
  }
  {
    const wood = new GB(), rice = new GB(), brown = [0.82, 0.62, 0.44];
    for (const [x, z] of LESUNG) {
      const y = height(x, z, true);
      lathe(wood, x, y - 0.02, z, 1, [[0, 0], [0.21, 0], [0.19, 0.08], [0.13, 0.2], [0.19, 0.36], [0.215, 0.46], [0.165, 0.46], [0.1, 0.3], [0, 0.27]], brown, 16);
      lathe(rice, x, y + 0.31, z, 1, [[0.118, 0], [0.05, 0.03], [0, 0.034]], [0.86, 0.8, 0.62], 12);
      add("circles", { x, z, r: 0.2, y0: y - 0.2, y1: y + 0.46 });
    }
    const X = -257.1, Z = -17.9, a = 0.37, at = (u, v, h) => [X + u * cos(a) + v * sin(a), height(X, Z, true) + h, Z - u * sin(a) + v * cos(a)];
    bar(wood, at(0, -2.5, 0.42), at(0, 2.5, 0.42), 0.09, brown);
    for (const e of [-1, 1]) bar(wood, at(0, e * 2.5, 0.42), at(0, e * 3.05, 1.12), 0.08, brown), bar(wood, at(-0.6, e * 1.6, 0.22), at(0.6, e * 1.6, 0.22), 0.13, POST);
    for (let i = 0; i < 9; i++) {
      const v = -2.1 + i * 0.525, w = 0.72 * Math.sqrt(1 - (v / 2.9) ** 2), P = (t) => at(sin(t) * w, v, 0.46 + 0.62 * (1 - cos(t)) * (1.05 - 0.1 * cos(v)));
      for (let k = -3; k < 3; k++) bar(wood, P(k * 0.46), P((k + 1) * 0.46), 0.032, [1.05, 0.82, 0.56]);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const P = (q) => {
        const v = -2.4 + q * 0.8, w = 0.72 * Math.sqrt(1 - (v / 2.9) ** 2);
        return at(s * w * 0.62, v, 0.46 + 0.62 * (1 - cos(0.67)));
      };
      bar(wood, P(k), P(k + 1), 0.05, [1.1, 0.85, 0.58]);
    }
    for (let i = 0; i < 7; i++) box(wood, ...at(1.9 + (i % 4) * 0.27, 0.4 + (i > 3 ? 0.1 : 0), 0.06 + (i > 3 ? 0.07 : 0)), 0.24, 0.05, 3.4, [1, 0.8, 0.56], a + 0.03 * (i % 3));
    add("boxes", { x: X, z: Z, hx: 0.62, hz: 2.8, a, y0: height(X, Z, true) - 0.3, y1: height(X, Z, true) + 1.05 });
    stand(wood, M.wood), stand(rice, M.cloth);
  }
  {
    const wood = new GB(), fish = new GB(), line = new GB(), shape = shapes();
    for (const [x, z, a] of RACKS) {
      const P = (u, v, h) => {
        const px = x + u * cos(a) + v * sin(a), pz = z - u * sin(a) + v * cos(a);
        return [px, height(x, z, true) + h, pz];
      };
      for (const u of [-2, 0, 2]) for (const v of [-0.55, 0.55]) bar(wood, P(u, v, -0.4), P(u, v, 1.16), 0.045, POST);
      for (const v of [-0.55, 0.55]) bar(wood, P(-2.2, v, 1.12), P(2.2, v, 1.12), 0.035, POST);
      for (let i = 0; i < 22; i++) bar(wood, P(-2.05 + i * 0.195, -0.66, 1.17), P(-2.05 + i * 0.195, 0.66, 1.17), 0.013, [0.95, 0.8, 0.58]);
      for (let i = 0; i < 40; i++) fish.add(shape.fish, mat4(P(-1.95 + (i % 10) * 0.43 + (r() - 0.5) * 0.08, -0.45 + Math.floor(i / 10) * 0.3, 1.185), a + (r() - 0.5) * 0.6, 0.9 + r() * 0.3), { tint: [0.6, 0.5, 0.36].map((c) => c * (0.7 + r() * 0.5)) });
      add("boxes", { x, z, hx: 2.2, hz: 0.68, a, y0: height(x, z, true) - 0.3, y1: height(x, z, true) + 1.22 });
    }
    for (const [x, z] of [[343.6, -35], [398, -36], [462, -44]]) {
      const y = height(x, z, true), A = [x - 2.6, y + 1.75, z], B = [x + 2.6, y + 1.7, z + 0.4];
      for (const p of [A, B]) bar(wood, [p[0], y - 0.5, p[2]], [p[0], y + 1.9, p[2]], 0.055, POST), add("circles", { x: p[0], z: p[2], r: 0.07, y0: y - 0.5, y1: y + 1.9 });
      const net = (u, v) => [A[0] + (B[0] - A[0]) * u, A[1] - 0.28 * sin(u * PI) - v * 1.25, A[2] + (B[2] - A[2]) * u + 0.09 * sin(u * 11 + v * 4)];
      for (let i = 0; i <= 26; i++) rope(line, Array.from({ length: 5 }, (_, k) => net(i / 26, k / 4)), 0.0075, [1.1, 1.05, 0.95]);
      for (let i = 0; i <= 7; i++) rope(line, Array.from({ length: 13 }, (_, k) => net(k / 12, i / 7)), i ? 0.0075 : 0.016, [1.1, 1.05, 0.95]);
    }
    stand(wood, M.wood), stand(fish, M.cloth), stand(line, M.rope);
  }
  {
    const wood = new GB(), cloth = new GB(), line = new GB(), dolls = [[8, -548], [62, -618], [118, -588], [206, -560], [250, -640]];
    for (const [x, z] of dolls) {
      const y = height(x, z, true), a = r() * 6.3;
      bar(wood, [x, y - 0.4, z], [x, y + 1.75, z], 0.035, POST);
      bar(wood, [x - cos(a) * 0.75, y + 1.35, z + sin(a) * 0.75], [x + cos(a) * 0.75, y + 1.35, z - sin(a) * 0.75], 0.028, POST);
      const g = new THREE.CylinderGeometry(0.2, 0.34, 0.75, 9, 1, true);
      cloth.add(g, mat4([x, y + 1.05, z], a), { tint: [0.42, 0.14, 0.09] });
      for (const s of [-1, 1]) cloth.add(new THREE.CylinderGeometry(0.075, 0.1, 0.5, 7, 1, true), mat4([x + s * cos(a) * 0.45, y + 1.33, z - s * sin(a) * 0.45], a, 1, 0, PI / 2 - s * 0.1), { tint: [0.42, 0.14, 0.09] });
      cloth.add(new THREE.SphereGeometry(0.15, 10, 8), mat4([x, y + 1.7, z]), { tint: [0.62, 0.5, 0.3] });
      cloth.add(new THREE.ConeGeometry(0.36, 0.2, 14, 1, true), mat4([x, y + 1.86, z]), { tint: [0.72, 0.6, 0.36] });
      add("circles", { x, z, r: 0.1, y0: y - 0.4, y1: y + 1.8 });
    }
    for (const [i, [x, z]] of dolls.slice(1).entries()) {
      const [a, b] = dolls[i];
      if (hypot(x - a, z - b) > 95) continue;
      rope(line, sag([a, height(a, b, true) + 1.6, b], [x, height(x, z, true) + 1.6, z], 1.1, 26), 0.007, [0.9, 0.85, 0.7]);
    }
    stand(wood, M.wood), stand(cloth, M.cloth), stand(line, M.rope);
  }
  {
    const wood = new GB(), { x, z } = HILL, y = height(x, z, true);
    for (const [u, v, a] of [[-3.4, 2.2, 0.5], [2.4, 4.4, -0.35]]) {
      const h = height(x + u, z + v, true);
      box(wood, x + u, h + 0.42, z + v, 1.9, 0.09, 0.42, [0.85, 0.68, 0.52], a);
      for (const s of [-1, 1]) box(wood, x + u + s * 0.7 * cos(a), h + 0.17, z + v - s * 0.7 * sin(a), 0.14, 0.42, 0.36, POST, a);
      add("boxes", { x: x + u, z: z + v, hx: 0.95, hz: 0.22, a, y0: h - 0.2, y1: h + 0.46 });
    }
    bar(wood, [x + 6, y - 0.6, z - 2], [x + 6.1, y + 5.4, z - 2], 0.075, POST);
    add("circles", { x: x + 6, z: z - 2, r: 0.09, y0: y - 0.6, y1: y + 5 });
    const flag = new GB(), g = new THREE.PlaneGeometry(1.7, 0.7, 12, 3), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.12 * sin(P.getX(i) * 4.2 + 1) * (P.getX(i) + 0.85) * 0.6);
    g.computeVertexNormals();
    flag.add(g, mat4([x + 6.95, y + 4.9, z - 2]), { tint: [0.62, 0.05, 0.04] });
    stand(wood, M.wood), stand(flag, M.cloth);
  }

}
