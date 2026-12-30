import * as THREE from "three";
import { rope, sag, wrap } from "./kit.js";
import { hullOf } from "./hull.js";
const { min, max, abs, sin, cos, sign, hypot, atan2, floor, PI } = Math, V3 = THREE.Vector3;
const LONG = 17.2 * 1.45, TURN = atan2(-0.8285, -0.56), C = cos(TURN), S0 = sin(TURN), OX = 3.7 + 0.56 * LONG, OZ = -18.4 - 0.8285 * LONG, MID = 0.13;
export const out = (u, v, y = 0) => [OX + u * C + v * S0, y, OZ - u * S0 + v * C];
export const into = (x, z) => [(x - OX) * C - (z - OZ) * S0, (x - OX) * S0 + (z - OZ) * C];
const read = (t, u) => {
  let i = 1;
  while (i < t.length - 1 && u > t[i][0]) i++;
  const [a, b] = [t[i - 1], t[i]], k = min(1, max(0, (u - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * k;
};
const DECKS = [
  { from: 0.4, to: 9.78, bow: 0.004, y: [[0.4, 2.58], [1, 2.54], [3, 2.51], [6, 2.54], [8, 2.62], [9, 2.67], [9.8, 2.8]], half: [[0.4, 3.95], [2, 4.05], [5, 4.07], [8, 3.98], [9.8, 3.9]] },
  { from: 9.95, to: 14.75, bow: 0.012, y: [[10, 4.62], [11, 4.62], [12, 4.76], [13, 4.91], [14, 5.1], [14.8, 5.25]], half: [[10, 3.45], [11, 3.38], [12, 3.25], [13, 3.15], [15, 2.95]] },
  { from: -7.45, to: -0.5, bow: 0.013, y: [[-7.4, 5.12], [-7, 5.1], [-5, 4.99], [-3, 4.9], [-1.5, 4.86], [-1, 5.04], [-0.5, 5.04]], half: [[-7.4, 2.72], [-7, 2.78], [-5, 3.1], [-3, 3.33], [-1, 3.5], [-0.5, 3.55]] },
  { from: -12.9, to: -7.6, bow: 0.01, y: [[-13, 7.82], [-12, 7.57], [-11, 7.31], [-10, 7.12], [-9, 6.95], [-8.6, 6.94], [-8, 6.98], [-7.6, 7]], half: [[-13, 1.7], [-12, 1.83], [-11, 2], [-10, 2.15], [-9, 2.33], [-7.6, 2.6]] },
  { from: -18.35, to: -13.05, bow: 0.12, y: [[-18.35, 11.3], [-18, 11.21], [-17, 10.92], [-16, 10.62], [-15, 10.46], [-14, 10.33], [-13.05, 10.27]], half: [[-18.35, 0.86], [-17, 1.02], [-16, 1.17], [-15, 1.31], [-14, 1.47], [-13.05, 1.6]] },
  { from: 15.25, to: 22.4, bow: 0, y: [[15.25, 3.7], [17, 3.72], [18, 3.82], [19, 4.02], [20, 4.3], [21, 4.65], [22, 5.07], [22.4, 5.22]], half: [[15.25, 3], [17, 2.6], [18, 2.3], [19, 1.97], [20, 1.6], [21, 1.19], [22.4, 0.7]] }
];
const RIG = 0.23, POLES = [
  [[-1.09, 4, 0.34], [-1.33, 11, 0.32], [-1.6, 17, 0.27], [-1.72, 22.6, 0.24]], [[-1.2, 21, 0.18], [-1.36, 27, 0.18], [-1.62, 35, 0.15]],
  [[14.08, 4, 0.3], [14.05, 18, 0.25]], [[14.65, 17, 0.17], [14.56, 30.2, 0.14]], [[-12, 6, 0.24], [-12.2, 11, 0.2], [-12.65, 17, 0.19], [-13.1, 25.8, 0.17]]
];
const NETS = [
  [[3.5, -5.9, -2.35, 4.65], [4, -5.8, -2.35, 4.5], [5, -5.65, -2.32, 4.12], [6, -5.45, -2.3, 3.77], [7, -5.17, -2.19, 3.28], [9, -4.72, -2.03, 2.62], [11, -4.32, -1.92, 2.22], [13, -3.9, -1.8, 1.98], [15, -3.44, -1.69, 1.75], [17, -2.9, -1.65, 1.62], [19.85, -2.3, -1.4, 1.5]],
  [[21, -2.2, -1.25, 1.55], [22.6, -2.19, -1.26, 1.46], [26, -2.16, -1.35, 1.09], [30, -2.08, -1.44, 0.66], [33.9, -2, -1.46, 0.3]],
  [[3.4, 11.5, 13.95, 4.6], [5, 11.58, 13.8, 4.08], [6, 11.7, 13.65, 3.85], [7, 11.8, 13.75, 3.3], [9, 12.1, 13.93, 2.42], [11, 12.5, 14.2, 1.88], [13, 12.9, 14.38, 1.52], [15.3, 13.3, 14.5, 1.2]],
  [[16.2, 13.8, 14.55, 1.2], [17.8, 13.82, 14.56, 1.12], [22, 14.01, 14.61, 0.79], [28.9, 14.3, 14.72, 0.33]],
  [[7, -13.13, -11.5, 2.6], [9, -12.65, -11.26, 2.25], [11, -12.57, -11.46, 1.92], [17, -12.97, -12.05, 1.4], [24.3, -13.45, -12.7, 0.8]]
];
const YARDS = [[-2.66, -5.93, 0.73, 6.19, 17.42], [-2.67, -4.19, -0.2, 4.63, 31.83], [13.39, -5.19, 16.37, 5.43, 12.42], [13.75, -4.45, 16.19, 4.33, 26.6]];
const SPRIT = [[17.4, 4.25], [29.2, 10.35]];
const TOP = 3.56, LANDING = 1.9, STAGE = -0.95;
const FOOT = into(1.8, -21.4), REST = [14.9, 6.1], HEAD = [7.4, 5.7];
const PLANKS = [[[...FOOT, 0], [15.5, 5.93, LANDING]], [[14.3, 6.08, LANDING], [8.15, 5.75, TOP]]];
const PADS = [[14.2, 15.6, 5.45, 6.75, LANDING], [6.75, 8.2, 4.15, 6.4, TOP], [6.7, 8.1, 6.6, 7.6, STAGE]];
const WIDE = 0.52, STEPS = [6.85, 7.95, 3.15, 4.15];
export const height = (u, v) => {
  for (const [a, b, c, d, y] of PADS) if (u >= a && u <= b && v >= c && v <= d) return y;
  const [a, b, c, d] = STEPS;
  if (u >= a && u <= b && v >= c && v < d) return 2.6 + (TOP - 2.6) * (v - c) / (d - c);
  const w = v - MID;
  for (const k of DECKS) if (u >= k.from && u <= k.to) {
    if (abs(w) <= read(k.half, u) + 0.05) return read(k.y, u) - k.bow * w * w;
    break;
  }
  for (const [p, q] of PLANKS) {
    const du = q[0] - p[0], dv = q[1] - p[1], l = hypot(du, dv), t = ((u - p[0]) * du + (v - p[1]) * dv) / l;
    if (t >= 0 && t <= l && abs((u - p[0]) * dv - (v - p[1]) * du) / l <= WIDE) return p[2] + (q[2] - p[2]) * t / l;
  }
  const [[u0, y0], [u1, y1]] = SPRIT;
  if (u > u0 && u < u1 && abs(w) < 0.3) return y0 + (y1 - y0) * (u - u0) / (u1 - u0);
  return -Infinity;
};
const row = (t, y) => {
  let i = 1;
  while (i < t.length - 1 && y > t[i][0]) i++;
  const [a, b] = [t[i - 1], t[i]], k = min(1, max(0, (y - a[0]) / (b[0] - a[0])));
  return a.map((n, j) => n + (b[j] - n) * k);
};
const deck = (u) => {
  const d = DECKS.find((k) => u >= k.from && u <= k.to);
  return d ? read(d.y, u) : u > -0.6 && u < 0.5 ? 2.5 : u > 9.7 && u < 10 ? 2.7 : 99;
};
const half = (u) => {
  const d = DECKS.find((k) => u >= k.from && u <= k.to);
  return d ? read(d.half, u) + (d === DECKS[0] ? 0.15 : 0.04) : 0;
};
const WAYS = [
  { ladder: true, face: [1, 0], at: [[9.2, -1.3], [9.35, -1.3, 3.1], [9.62, -1.3, 4.3], [9.9, -1.3, 4.64], [10.55, -1.3]] },
  { ladder: true, face: [-1, 0], at: [[-6.85, 0.13], [-7.05, 0.13, 5.6], [-7.3, 0.13, 6.7], [-7.6, 0.13, 7.02], [-8.2, 0.13]] },
  { ladder: true, face: [0, -1], at: [[7.4, 6.92], [7.4, 6.78, -0.5], [7.4, 6.72, 3.2], [7.4, 6.55, 3.58], [7.4, 5.95]] },
  { face: [-1, 0], at: [[0.65, -2.8], [0.4, -2.8, 2.6], [-0.42, -2.8, 4.9], [-0.95, -2.8]] },
  { face: [-1, 0], at: [[0.65, 3.02], [0.4, 3.02, 2.6], [-0.42, 3.02, 4.9], [-0.95, 3.02]] }
].map(({ ladder, face: [a, b], at }) => {
  const pts = at.map(([u, v, y]) => new V3(...out(u, v, y ?? height(u, v)))), ends = [0];
  for (let i = 1; i < pts.length; i++) ends.push(ends[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { ladder, pts, ends, long: ends.at(-1), fx: a * C + b * S0, fz: b * C - a * S0 };
});
const GRIP = [[-1, 1], [0.02, 0.64], [0.32, 0.5], [0.75, 0.34], [1.25, 0.16], [1.8, 0]], RUNG = 0.6;
function climb(hero, way, up) {
  const pos = new V3(), off = new V3(), edge = new V3(), { pts, ends, long, fx, fz } = way;
  const along = (t) => {
    let i = 1;
    while (i < pts.length - 1 && t > ends[i]) i++;
    return pos.lerpVectors(pts[i - 1], pts[i], (t - ends[i - 1]) / (ends[i] - ends[i - 1]));
  };
  let t = up ? 0 : long;
  off.set(hero.x, hero.feet, hero.z).sub(along(t));
  return {
    name: "ship",
    steady: way.ladder,
    step(p, input, dt) {
      const go = input.dx * fx + input.dz * fz, pace = hypot(input.dx, input.dz);
      const d = pace && abs(go) > pace * 0.3 ? sign(go) * (way.ladder ? min(pace, 1.5 * dt) : pace) : 0;
      t = min(long, max(0, t + d));
      off.multiplyScalar(max(0, 1 - dt * 7));
      const face = way.ladder ? 1 : sign(d);
      if (face) p.heading = atan2(fx * face, fz * face);
      along(t).add(off);
      p.x = pos.x;
      p.z = pos.z;
      p.feet = pos.y;
      if (d && (t === 0 || t === long)) {
        const end = along(t);
        p.x = end.x;
        p.z = end.z;
        p.feet = p.floor(end.x, end.z, end.y + 0.1);
        p.mode = null;
      }
      return abs(d);
    },
    pose(p, dt) {
      if (!way.ladder) return p.hero.move(p.speed, dt);
      const low = pts[0].y, high = pts.at(-1).y, last = ends.at(-2);
      const rung = min(high, low + floor((p.feet - low) / RUNG) * RUNG + 1.8), end = t > last ? (t - last) / (long - last) : 0;
      edge.set(p.x + fx * 0.3, rung, p.z + fz * 0.3);
      p.hero.act("pull", max(read(GRIP, rung - p.feet), 0.64 + 0.36 * end - (end ? 0 : 1)), edge);
    }
  };
}
export function gangway(pier, trim, poles, ropes) {
  const at = (...a) => new V3(...out(...a)), post = (name, u, v, y0, y1, r = 1) => pier.pole(poles, name, out(u, v, y0), out(u, v, y1), r, [0.8, 0.75, 0.7], u * 3);
  const boards = (a, b, wide, seed) => {
    const run = b.clone().sub(a), l = run.length(), n = Math.round(l / 0.23);
    const z = run.normalize(), x = new V3(z.z, 0, -z.x).normalize(), y = z.clone().cross(x);
    for (let i = 0; i < n; i++) {
      const k = i * 5 + seed, size = pier.planks.isl[k % pier.planks.isl.length].size, g = 0.72 + 0.3 * abs(sin(k * 2.7));
      const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().addScaledVector(z, (i + 0.5) * l / n));
      pier.plank(trim, k, m.scale(new V3((wide + 0.06 * sin(k)) / size.x, 0.8, l / n * 0.95 / size.z)), [g, g * 0.93, g * 0.82]);
    }
    for (const s of [-1, 1]) pier.pole(poles, "sq1", a.clone().addScaledVector(x, s * wide * 0.36).addScaledVector(y, -0.13).toArray(), b.clone().addScaledVector(x, s * wide * 0.36).addScaledVector(y, -0.13).toArray(), 0.8);
  };
  PLANKS.forEach(([p, q], i) => {
    const a = at(...p), b = at(...q), side = new V3(b.z - a.z, 0, a.x - b.x).normalize(), n = i ? 3 : 5;
    boards(a, b, WIDE * 2, i * 11 + 2);
    for (const s of [-1, 1]) {
      const tops = Array.from({ length: n + 1 }, (_, k) => {
        const f = a.clone().lerp(b, 0.05 + 0.9 * k / n).addScaledVector(side, s * (WIDE + 0.05)), h = f.clone().setY(f.y + 0.88);
        pier.pole(poles, "p0", f.setY(f.y - 0.2).toArray(), h.toArray(), 0.36, [0.75, 0.7, 0.62], k);
        rope(ropes, wrap([h.x, h.y - 0.1, h.z], 0.045, 3, 0.03, k + i), 0.013);
        return h.setY(h.y - 0.06).toArray();
      });
      for (let k = 0; k < n; k++) rope(ropes, sag(tops[k], tops[k + 1], 0.1), 0.017, [0.95, 0.9, 0.8]);
    }
  });
  PADS.forEach(([a, b, c, d, y], i) => boards(at(a, (c + d) / 2, y), at(b, (c + d) / 2, y), d - c, i * 7 + 1));
  for (const u of [14.3, 15.5]) for (const v of [5.5, 6.7]) post("p1", u, v, -2.7, LANDING - 0.05 + (u > 15 && v > 6 ? 2.2 : 0), 1);
  for (const u of [6.85, 8.1]) post("p2", u, 6.5, -2.7, TOP + (u < 7 ? 0.9 : -0.05), 0.95);
  for (const u of [6.75, 8.05]) post("p1", u, 7.55, -2.7, STAGE + 0.4, 0.8);
  for (const u of [7.08, 7.72]) pier.pole(poles, "p0", out(u, 6.5, STAGE - 0.3), out(u, 6.47, TOP + 0.05), 0.5, [0.8, 0.72, 0.6], u);
  for (let y = STAGE + 0.3; y < TOP; y += 0.3) pier.pole(poles, "p0", out(7.02, 6.52, y), out(7.78, 6.52, y), 0.34, [0.95, 0.86, 0.7], y);
  const [a, b, c, d] = STEPS;
  for (let i = 0; i < 4; i++) {
    const v = c + (i + 0.5) * (d - c) / 4, y = 2.6 + (TOP - 2.6) * (i + 0.6) / 4;
    for (const s of [-0.065, 0.065]) {
      const size = pier.planks.isl[i].size;
      pier.plank(trim, i, new THREE.Matrix4().makeRotationY(TURN).setPosition(at((a + b) / 2, v + s, y)).scale(new V3((b - a) / size.x, 1, 0.13 / size.z)), [0.95, 0.85, 0.7]);
    }
  }
  for (const u of [a + 0.06, b - 0.06]) pier.pole(poles, "sq1", out(u, c - 0.05, 2.5), out(u, d, TOP - 0.15), 0.9);
  boards(new V3(1.76, 0.01, -20.45), new V3(1.76, 0.01, -21.7), 1.3, 5);
  for (const [z, y] of [[-20.52, 2.3], [-21.62, 0.35]]) pier.pole(poles, "p1", [2.42, -2.7, z], [2.42, y, z], 0.85, [0.8, 0.75, 0.7]);
  return [[out(15.5, 6.7), out(15.25, 6.45), LANDING + 2.05], [[2.42, 0, -20.52], [2.16, 0, -20.7], 2.2]].map(([[x, , z], [a, , b], y]) => {
    rope(ropes, wrap([x, y - 0.05, z], 0.1, 4, 0.03, 2), 0.014);
    rope(ropes, [[x, y + 0.03, z], [a, y - 0.04, b], [a, y - 0.12, b]], 0.01);
    return [a, y - 0.1, b];
  });
}
export async function loadShip({ S, world }) {
  const wall = (u0, v0, u1, v1, thick, y0, y1) => {
    const du = u1 - u0, dv = v1 - v0, [x, , z] = out((u0 + u1) / 2, (v0 + v1) / 2);
    world.boxes.push({ x, z, hx: hypot(du, dv) / 2, hz: thick / 2, a: TURN + atan2(-dv, du), y0, y1 });
  };
  const block = (u0, u1, v0, v1, y0, y1) => wall(u0, (v0 + v1) / 2, u1, (v0 + v1) / 2, v1 - v0, y0, y1);
  const ring = (u0, u1, v0, v1, y0, y1) => {
    for (const v of [v0, v1]) wall(u0, v, u1, v, 0.12, y0, y1);
    for (const u of [u0, u1]) wall(u, v0, u, v1, 0.12, y0, y1);
  };
  const round = (u, v, r, y0, y1) => {
    const [x, , z] = out(u, v);
    world.circles.push({ x, z, r, y0, y1 });
  };
  const box = new THREE.Box3();
  for (const u of [-19, 30]) for (const v of [-6, 8]) box.expandByPoint(new V3(...out(u, v)));
  world.floors.push({ x0: 1.1, x1: 2.41, z0: -21.7, z1: -20.45, y: 0 }, { x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z, y: 7.82, deck: true, at: (x, z) => height(...into(x, z)) });
  world.hull = hullOf(S.scene, { into, axis: [C, S0, -S0, C], mid: MID, deck, half, gate: (u, v) => u > 6.7 && u < 8.1 && v > 0 ? 3.3 : 99 });
  block(9.95, 15.2, -3.1, 3.35, 2, 4.4);
  block(9.95, 10.4, -3.1, 3.35, 2, 4.62 - 0.12);
  block(-7.5, -0.5, -2.6, 2.86, 2, 4.6);
  block(-13, -7.6, -1.6, 1.86, 4.5, 6.85);
  wall(-13.05, -1.9, -13.05, 2.1, 0.2, 7, 10);
  wall(14.95, -3, 14.95, 3.3, 0.2, 4.5, 6.2);
  for (const [a, b] of [[-3.4, -2], [-0.92, 1.3], [2.4, 3.6]]) wall(10.2, a, 10.2, b, 0.2, 4.4, 5.67);
  for (const [a, b] of [[-3.6, -3.42], [-2.15, 2.4], [3.62, 3.8]]) wall(-0.6, a, -0.6, b, 0.2, 4.5, 5.78);
  for (const [a, b] of [[-2.6, -0.55], [0.82, 2.85]]) wall(-7.75, a, -7.75, b, 0.25, 6.5, 7.83);
  ring(1.3, 5.6, -1.6, 1.95, 2.3, 2.77);
  ring(5.6, 9.8, -0.55, 1, 2.3, 3.65);
  ring(6.78, 8.02, 6.2, 7.52, -5, STAGE - 0.05);
  ring(-9.5, -8.95, -0.3, 0.55, 6.5, 8.15);
  round(-1.07, MID, 0.45, 4, 6.1);
  for (const pole of POLES) for (let y = pole[0][1]; y < pole.at(-1)[1]; y += 1.2) {
    const [, u, rad] = row(pole.map(([u, y, rad]) => [y, u, rad]), y + 0.6);
    round(u, MID + 0.03, rad, y, min(y + 1.2, pole.at(-1)[1]));
  }
  world.nets = NETS.flatMap((net) => [-1, 1].map((s) => {
    const lean = (y) => {
      const [, u0, u1, v] = row(net, y), [x, , z] = out((u0 + u1) / 2, RIG + s * v);
      return { x, z, hx: (u1 - u0) / 2, hz: 0.03, a: TURN };
    };
    return { ...lean((net[0][0] + net.at(-1)[0]) / 2), y0: net[0][0], y1: net.at(-1)[0], lean };
  }));
  for (const [u, v, rad, y] of [[-1.55, 0.18, 1.5, 20.28], [14.28, 0.17, 1.35, 15.72]]) {
    round(u, v, rad, y - 0.4, y);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6, w = (rad + 0.1) * 0.27, p = u + cos(a) * (rad + 0.08), q = v + sin(a) * (rad + 0.08);
      wall(p + sin(a) * w, q - cos(a) * w, p - sin(a) * w, q + cos(a) * w, 0.1, y - 0.1, y + 0.72);
    }
  }
  block(-2.25, -1, -1, 1.35, 34, 34.25);
  block(13.95, 15.2, -1, 1.35, 29, 29.22);
  block(-13.7, -12.4, -0.95, 1.4, 24.35, 24.6);
  for (const [a, b, c, d, y] of YARDS) wall(a, b, c, d, 0.38, y - 0.36, y);
  round(-4.4, MID, 0.9, 4, 6.05);
  return {
    enter(hero, input) {
      const pace = hypot(input.dx, input.dz);
      if (!pace) return null;
      for (const way of WAYS) for (const up of [true, false]) {
        const e = way.pts.at(up ? 0 : -1), k = up ? 1 : -1, fx = way.fx * k, fz = way.fz * k;
        const x = hero.x - e.x, z = hero.z - e.z, ahead = x * fx + z * fz;
        if (abs(hero.feet - e.y) < 0.35 && ahead > -0.12 && ahead < 0.6 && abs(x * fz - z * fx) < 0.48 && (input.dx * fx + input.dz * fz) / pace > 0.6) return climb(hero, way, up);
      }
      return null;
    }
  };
}
