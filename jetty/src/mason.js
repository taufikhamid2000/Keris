import * as THREE from "three";
import { GB } from "./kit.js";
import { rng } from "./noise.js";
import { ground as shore } from "./land.js";
import { box, face, lathe, strip } from "./istana.js";
import { mix, ss } from "./sums.js";
const { min, max, abs, sin, cos, hypot, atan2, PI } = Math, V3 = THREE.Vector3;
const CX = -51, CZ = -47, LV = 0.72, F = 0.9, H = 7.2, WALL = 4.1, SX = 8.5, BACK = -8.5, FRONT = 11.9, RUN = 1.5, STEP = 1.75, YARD = 13.5, GATE = 18, END = -14.2;
const TX = 10.4, TZ = 13.4, TH = 2.1, TI = 0.95, TOP = 9.2, LOOK = 3;
const N = -H - 1.75, BX = -6.05, BZ = 9.9, KX = -10.6;

const out = (x, z) => [CX + z, CZ - x], into = (x, z) => [CZ - z, x - CX];
const TIERS = [[8.9, 4.1, 3.5, 3.4, 15], [5.6, 2.3, 6.9, 3.35, 10], [3.3, 0.04, 10.15, 4.7, 11]].map(([a, b, y, h, n]) => ({ a, b, y: F + y, h, n }));
const rise = (T, r) => {
  const t = (T.a - r) / (T.a - T.b);
  return T.y + T.h * max(0, t) ** 1.12;
};
const lift = (u, t) => 0.42 * abs(u) ** 7 * (1 - t) ** 2;
const terrain = (x, z) => {
  const [a, b] = into(x, z), k = 1 - ss(0, 2.6, hypot(max(0, abs(a) - YARD), max(0, b - GATE, END - b)));
  return mix(shore(x, z) + 0.03, LV + 0.025 * sin(a * 0.9) * sin(b * 0.7), k);
};
const SPOKE = [[-1, 1], [1, 1], [1, -1], [-1, -1]], MID = (TH + TI) / 2;
const level = (x, z) => {
  if (abs(x) <= SX && z >= BACK && z <= FRONT) return F;
  if (abs(x) <= STEP && z > FRONT && z < FRONT + RUN) return F * (1 - (z - FRONT) / RUN);
  return terrain(...out(x, z)) - LV;
};
const DARK = [0.5, 0.4, 0.33], POST = [0.66, 0.5, 0.4], CARVE = [1, 0.86, 0.66], HW = [0.72, 0.52, 0.38], ONE = [1, 1, 1];
const spin = (k, x, z, cx = 0, cz = 0) => [[cx + x, cz + z], [cx + z, cz - x], [cx - x, cz - z], [cx - z, cz + x]][k];
const lean = (x, z) => F + mix(3.42, 2.1, (z - 7.9) / 4.8);

export { BACK, BX, BZ, CARVE, CX, CZ, DARK, END, F, FRONT, GATE, H, HW, into, KX, lean, level, LOOK, LV, MID, N, ONE, out, POST, rise, RUN, spin, SPOKE, STEP, SX, terrain, TH, TI, TIERS, TOP, TX, TZ, WALL, YARD };

const WHITE = new THREE.Color(1, 1, 1);
export const many = (to, gb, mat, list = [new THREE.Matrix4()]) => {
  const o = new THREE.InstancedMesh(gb.isBufferGeometry ? gb : gb.build(), mat, list.length);
  list.forEach((e, i) => {
    o.setMatrixAt(i, e.m ?? e);
    o.setColorAt(i, e.c ?? WHITE);
  });
  o.computeBoundingSphere();
  to.add(o);
  return o;
};
export function mason(world) {
  const r = rng(1488), tone = (a, b, c = [1, 0.86, 0.72]) => {
    const g = a + r() * (b - a);
    return c.map((k) => k * g);
  };
  const A = { roof: new GB(), wood: new GB(), carve: new GB(), gold: new GB(), stone: new GB(), water: new GB() }, C = { hall: new GB(), hallCarve: new GB(), gold: new GB(), cloth: new GB(), under: new GB() };
  const beam = (gb, a, b, w, h, tint) => {
    const p = new V3(...a), d = new V3(...b).sub(p), l = d.length(), g = new THREE.BoxGeometry(w, h, l), U = g.attributes.uv, N = g.attributes.normal;
    for (let i = 0; i < U.count; i++) abs(N.getX(i)) > 0.5 ? U.setXY(i, U.getY(i) * h / 1.5, U.getX(i) * l / 1.5) : U.setXY(i, U.getX(i) * w / 1.5, U.getY(i) * l / 1.5);
    const m = new THREE.Matrix4().lookAt(d, new V3(), new V3(0, 1, 0));
    gb.add(g, m.setPosition(p.addScaledVector(d, 0.5)), { tint });
  };
  const wallBox = (x0, z0, x1, z1, thick, y0, y1) => {
    const [ax, az] = out(x0, z0), [bx, bz] = out(x1, z1);
    world.boxes.push({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: hypot(bx - ax, bz - az) / 2, hz: thick / 2, a: atan2(az - bz, bx - ax), y0: LV + y0, y1: LV + y1 });
  };
  const post = (x, z, a, y0, y1) => {
    const [wx, wz] = out(x, z);
    world.circles.push({ x: wx, z: wz, r: a, y0: LV + y0, y1: LV + y1 });
  };
  const pad = (x0, x1, z0, z1, y, h) => world.floors.push({ x0: CX + z0, x1: CX + z1, z0: CZ - x1, z1: CZ - x0, y: LV + y, ...h && { at: (x, z) => LV + h(...into(x, z)) } });

  const courses = (gb, P, n, nu, lip = 0.1, flip = 1) => {
    for (let c = 0; c < n; c++) {
      const t0 = max(0, c / n - 0.014), t1 = (c + 1) / n, at = gb.p.length / 3, g = 0.62 + 0.38 * r();
      for (let k = 0; k <= nu; k++) {
        const u = k / nu * 2 - 1, p = P(u, t0), q = P(u, t1), side = new V3(...P(u + 0.01, t0)).sub(new V3(...p)), up = new V3(...q).sub(new V3(...p)), l = up.length(), N = side.cross(up).normalize().multiplyScalar(flip), f = g * (0.85 + 0.3 * r()), w = hypot(p[0] - P(0, t0)[0], p[2] - P(0, t0)[2]) * (u < 0 ? -1 : 1) * 0.36;
        for (const [v, y] of [[p, lip - 0.15], [p, lip], [q, 0]]) {
          gb.p.push(v[0], v[1] + (flip > 0 ? y : -0.03), v[2]);
          gb.n.push(N.x, N.y, N.z);
          gb.u.push(w, (v === q ? t1 : t0) * n * l * 0.36);
          gb.c.push(f, f * 0.93, f * 0.86);
        }
        if (!k) continue;
        for (const e of [at + k * 3, at + k * 3 + 1]) flip > 0 ? gb.i.push(e - 3, e, e + 1, e - 3, e + 1, e - 2) : gb.i.push(e - 3, e + 1, e, e - 3, e - 2, e + 1);
      }
    }
  };
  const cover = (x0, x1, z0, z1, h, closed) => world.roofs.push({ x0: CX + z0, x1: CX + z1, z0: CZ - x1, z1: CZ - x0, h: (x, z) => LV + h(...into(x, z)) + 0.06, closed });
  const hip = (T, { cx = 0, cz = 0, k = 1, trim = 0.34, nu = 20, inside = false, closed = true } = {}) => {
    cover(cx - T.a, cx + T.a, cz - T.a, cz + T.a, (x, z) => {
      const p = abs(x - cx), q = abs(z - cz), e = max(p, q);
      return e > T.a + 1e-6 || e < T.b - 0.3 ? -Infinity : rise(T, e) + lift(e ? min(p, q) / e : 0, min(1, (T.a - e) / (T.a - T.b))) * k;
    }, closed);
    const P = (s) => (u, t) => {
      const e = mix(T.a, T.b, t), [x, z] = spin(s, u * e, e, cx, cz);
      return [x, rise(T, e) + lift(u, t) * k, z];
    };
    for (let s = 0; s < 4; s++) {
      const f = P(s);
      courses(A.roof, f, T.n, nu);
      if (inside) courses(C.under, f, 1, 6, 0, -1);
      const a = Array.from({ length: 7 }, (_, i) => f(1, i / 6));
      for (let i = 1; i < 7; i++) beam(A.wood, [a[i - 1][0], a[i - 1][1] + 0.1, a[i - 1][2]], [a[i][0], a[i][1] + 0.1, a[i][2]], 0.2 * k, 0.16 * k, [0.42, 0.34, 0.29]);
      const c = f(1, 0), dx = Math.sign(c[0] - cx), dz = Math.sign(c[2] - cz);
      let last = [c[0], c[1] + 0.06, c[2]];
      for (const [o, y] of [[0.22, 0.12], [0.4, 0.34], [0.46, 0.62], [0.36, 0.84], [0.22, 0.86]]) {
        const p = [c[0] + dx * o * k * 0.8, c[1] + y * k, c[2] + dz * o * k * 0.8];
        beam(A.carve, last, p, 0.13 * k, 0.15 * k, CARVE);
        last = p;
      }
      strip(A.carve, 14, (t) => {
        const p = f(t * 2 - 1, 0);
        return [p[0], p[2]];
      }, (x, z) => T.y + 0.06 + 0.42 * k * (min(abs(x - cx), abs(z - cz)) / T.a) ** 7 - trim, (x, z) => T.y + 0.1 + 0.42 * k * (min(abs(x - cx), abs(z - cz)) / T.a) ** 7, [1.4, 1.12, 0.76], trim * 2.1, T.y - trim);
    }
  };
  const crown = (x, y, z, k) => {
    lathe(A.stone, x, y, z, k, [[0, 0], [0.42, 0], [0.5, 0.1], [0.34, 0.22], [0.3, 0.3], [0.46, 0.46], [0.5, 0.62], [0.36, 0.8], [0.18, 0.92], [0.24, 1.02], [0.2, 1.14], [0.07, 1.4], [0.03, 1.9], [0, 1.95]], [0.46, 0.2, 0.12], 16);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, c = cos(a), s = sin(a), e = 0.16, p = (d, h, w) => [x + k * (c * d - s * w), y + k * h, z + k * (s * d + c * w)];
      face(A.carve, [p(0.36, 0.2, -e), p(0.36, 0.2, e), p(0.62, 0.52, e * 0.9), p(0.78, 0.86, 0), p(0.62, 0.52, -e * 0.9)], [[0.3, 0.1], [0.7, 0.1], [0.75, 0.5], [0.5, 0.95], [0.25, 0.5]], [1.7, 1.25, 0.8]);
    }
  };
  const slab = (x0, x1, z0, z1, y0, y1, w = 0.62) => {
    const rows = max(1, Math.round((y1 - y0) / 0.24)), h = (y1 - y0) / rows, run = (ax, az, bx, bz) => {
      const l = hypot(bx - ax, bz - az), n = max(1, Math.round(l / w));
      for (let j = 0; j < rows; j++) for (let i = 0; i < n + j % 2; i++) {
        const a = max(0, (i - j % 2 * 0.5) / n), b = min(1, (i + 1 - j % 2 * 0.5) / n), m = (a + b) / 2, d = 0.3 + r() * 0.02;
        box(A.stone, mix(ax, bx, m), y0 + (j + 0.5) * h, mix(az, bz, m), abs(bx - ax) > 0.01 ? l * (b - a) - 0.02 : d, h - 0.02, abs(bz - az) > 0.01 ? l * (b - a) - 0.02 : d, tone(0.2, 0.42, [1, 0.56, 0.36]));
      }
    };
    run(x0, z1 - 0.15, x1, z1 - 0.15);
    if (z1 - z0 < 0.6) return;
    run(x0, z0 + 0.15, x1, z0 + 0.15);
    run(x0 + 0.15, z0, x0 + 0.15, z1);
    run(x1 - 0.15, z0, x1 - 0.15, z1);
  };
  const floorOf = (x0, x1, z0, z1, y, w, gb) => {
    const n = Math.round((x1 - x0) / w), q = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + q * i + 0.012, b = x0 + q * (i + 1) - 0.012, k = r(), v = r();
      face(gb, [[a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]], [[k, v], [k + 0.24, v], [k + 0.24, v + (z1 - z0) / 1.6], [k, v + (z1 - z0) / 1.6]], tone(0.66, 1.02, [1, 0.8, 0.62]));
    }
  };
  const cloth = (x, y, z, w, d, tint, ry = 0) => box(C.cloth, x, y, z, w, 0.024, d, tint, ry);
  return { world, r, tone, A, C, beam, wallBox, post, pad, courses, cover, hip, crown, slab, floorOf, cloth };
}
