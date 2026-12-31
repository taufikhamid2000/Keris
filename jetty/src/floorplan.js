import * as THREE from "three";
import { mix } from "./sums.js";
const { min, max, abs, cos, hypot, atan2, tan, PI } = Math, V3 = THREE.Vector3;
const CX = -10.6, CZ = -142, TOP = 6.8, FL = 3.06, BAY = 3.9, HALF = BAY * 8.5, FRONT = 8.6, BACK = -12;
const LOFT = 6.9, END = 17.55, MID = -2.8, WALL = 25.35, HATCH = { x: -31.4, z0: -5.8, z1: -3.95 }, SILL = 8.1;
const BEAMS = [[-END - 0.4, END - 0.1, 1.3, 1.9], [-END + 0.1, END - 0.1, -6.1, -5.5], [-12, -11.4, -5.5, 1.3], [-0.3, 0.3, -5.5, 1.3], [11.4, 12, -5.5, 1.3]];
const ROOMS = { hall: [-END, END, BACK, FRONT], meet: [-HALF, -END, MID, FRONT], nobat: [-HALF, -END, BACK, MID], books: [END, WALL, BACK, MID], gold: [WALL, HALF, BACK, MID], sit: [END, WALL, MID, FRONT], bed: [WALL, HALF, MID, FRONT] };
const VIEWS = [
  ["hall", "meet", -END, -0.3, -END, 1.9], ["hall", "nobat", -END, -6.9, -END, -4.7], ["hall", "books", END, -6.9, END, -4.7], ["hall", "sit", END, -0.3, END, 1.9],
  ["books", "gold", WALL, -6.9, WALL, -4.7], ["sit", "bed", WALL, -0.3, WALL, 1.9], ["hall", "loft", -END, 0.5, -END, 2.7],
  ["hall", "out", -17.2, FRONT, 17.2, FRONT], ["hall", "out", -END, BACK, END, BACK], ["meet", "out", -HALF, FRONT, -END, FRONT], ["meet", "out", -HALF, MID, -HALF, FRONT],
  ["nobat", "out", -HALF, BACK, -END, BACK], ["nobat", "out", -HALF, BACK, -HALF, MID], ["books", "out", END, BACK, WALL, BACK]
];

const ahead = new V3();
const seen = (cam, open) => {
  const x = cam.position.x - CX, z = cam.position.z - CZ, y = cam.position.y - TOP - FL, found = new Set();
  const here = y > LOFT - 0.2 && x < -END && x > -HALF && abs(z) < 9 ? "loft" : Object.keys(ROOMS).find((n) => x >= ROOMS[n][0] && x <= ROOMS[n][1] && z >= ROOMS[n][2] && z <= ROOMS[n][3]) ?? "out";
  cam.getWorldDirection(ahead);
  const flat = hypot(ahead.x, ahead.z) || 1e-3, fx = ahead.x / flat, fz = ahead.z / flat, hv = cam.fov * PI / 360, wide = tan(hv) * cam.aspect * cos(hv) / max(0.03, cos(min(1.55, atan2(abs(ahead.y), flat) + hv))) * 1.06;
  const look = (cell, lo, hi, from) => {
    found.add(cell);
    if (cell === "out" && from) return;
    for (const v of VIEWS) {
      if (v === from || v[0] !== cell && v[1] !== cell) continue;
      const to = v[0] === cell ? v[1] : v[0];
      if (to === "sit" && cell === "hall" || to === "hall" && cell === "sit") if (open < 0.02) continue;
      let [, , ax, az, bx, bz] = v;
      const flatX = ax === bx;
      if (cell === "out" && (flatX ? x > ax : az > 0 ? z < az : z > az)) continue;
      if (flatX) az -= 0.15, bz += 0.15;
      else ax -= 0.15, bx += 0.15;
      const near = hypot(max(ax - x, 0, x - bx), max(az - z, 0, z - bz)) < 0.7;
      let p = [(ax - x) * -fz + (az - z) * fx, (ax - x) * fx + (az - z) * fz], q = [(bx - x) * -fz + (bz - z) * fx, (bx - x) * fx + (bz - z) * fz], a = lo, b = hi;
      if (!near) {
        if (p[1] < 0.05 && q[1] < 0.05) continue;
        if (p[1] < 0.05) p = [mix(p[0], q[0], (0.05 - p[1]) / (q[1] - p[1])), 0.05];
        if (q[1] < 0.05) q = [mix(q[0], p[0], (0.05 - q[1]) / (p[1] - q[1])), 0.05];
        const s = p[0] / p[1], t = q[0] / q[1];
        a = max(lo, min(s, t));
        b = min(hi, max(s, t));
        if (a >= b) continue;
      }
      look(to, a, b, v);
    }
  };
  look(here, -wide, wide, null);
  if (here === "loft") found.add("nobat");
  if (here === "nobat") found.add("loft");
  return found;
};
const place = (h) => ({ x: h.x - CX, z: h.z - CZ, y: h.feet - TOP - FL }), into = (n, p, m = 0.15) => p.y > -0.3 && p.y < 4.5 && p.x > ROOMS[n][0] + m && p.x < ROOMS[n][1] - m && p.z > ROOMS[n][2] + m && p.z < ROOMS[n][3] - m;

export { BACK, BAY, BEAMS, CX, CZ, END, FL, FRONT, HALF, HATCH, into, LOFT, MID, place, ROOMS, seen, SILL, TOP, WALL };
