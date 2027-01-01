const { abs, sign } = Math, R = 0.3, GAP = 0.2;
export const ROOMS = { study: [-2.4, -2.2, 2.4, 2.2], living: [-2.4, 2.26, 2.4, 6.86], kitchen: [2.46, -0.9, 5.66, 3.5], bedroom: [2.46, 3.56, 5.66, 6.86], porch: [-1.2, 6.92, 2.9, 9.3] };
export const YARD = [-6, 0, 10, 17], SHELL = [-2.5, -2.3, 5.76, 6.95], STEPS = [-0.25, 9.3, 1.65, 10.9], LOW = -1.2;
export const DOORS = { study: [0.95, 2.2, 1.8, 2.26], kitchen: [2.4, 2.45, 2.46, 3.35], bedroom: [2.4, 4.3, 2.46, 5.15], front: [0.15, 6.86, 1.25, 6.92], steps: STEPS };
export const SOLID = {
  desk: [-0.65, -1.88, 0.65, -1.36],
  cabinet: [1.83, -0.8, 2.4, 0.2],
  chair: [-1.3, -1.32, -0.86, -0.92],
  settee: [-2.4, 3.55, -1.6, 5.45],
  coffee: [-1.15, 3.95, -0.6, 5.05],
  glass: [1.98, 3.45, 2.4, 4.2],
  radio: [1.9, 5.75, 2.4, 6.45],
  counter: [2.46, -0.9, 4.9, -0.3],
  fridge: [4.95, -0.9, 5.66, -0.2],
  table: [4.15, 1.25, 5.15, 2.15],
  chairA: [4.4, 0.8, 4.9, 1.25],
  chairB: [4.4, 2.15, 4.9, 2.62],
  bed: [3.6, 5.4, 5.66, 6.86],
  bedside: [5.16, 4.88, 5.66, 5.34],
  wardrobe: [4.2, 3.56, 5.4, 4.1],
  rail: [2.46, 5.6, 2.86, 6.6],
  seat: [-1, 7.15, -0.45, 7.7],
  pots: [2.3, 7, 2.9, 7.5],
  jar: [2.15, 10.55, 2.75, 11.15],
  bike: [4.2, 7.7, 4.95, 9.6],
  shedA: [2.56, 11.91, 2.64, 11.99],
  shedB: [6.56, 11.91, 6.64, 11.99],
  shedC: [2.56, 13.56, 2.64, 13.64],
  shedD: [6.56, 13.56, 6.64, 13.64],
  mango: [-3.5, 12.7, -3.1, 13.1],
  bench: [-4.6, 13.5, -2.6, 14.3],
  clump: [8.6, 1.6, 9.6, 2.6]
};
const LEAF = { study: [[0.78, 2.2, 1, 3.05]], front: [[0, 6.28, 0.17, 6.86], [1.23, 6.28, 1.4, 6.86]] };
export const LANE = {
  open: false,
  way: false,
  ground: [[0.05, 16.5, 1.45, 17.6], [-41.6, 17.3, 45.6, 22.1], [28, 22, 38.4, 25.2], [-33.8, 22, -32.2, 22.4], [28, 12.8, 38, 17.4], [-38.4, 2, -21.6, 17.4]],
  stools: [[30, 22.6], [30.9, 22.2], [35.4, 22.3], [36.1, 22.9]],
  solid: [[30.7, 22.35, 35.3, 24.9], [28.3, 4.9, 37.7, 14], [4.3, 17.6, 4.5, 17.8], [-14.1, 17.6, -13.9, 17.8], [21.9, 17.6, 22.1, 17.8], [-35.1, 17.6, -34.9, 17.8], [37.9, 17.6, 38.1, 17.8], [-36.35, 8.95, -23.65, 9.05], [-38.8, 15.8, -38.4, 16.2], [-5.1, 20.8, -3.9, 22.2], [27.9, 13.2, 28.3, 13.6], [37.7, 13.4, 38.1, 13.8], [7, 21.1, 8.2, 22.4], [-16.6, 20.4, -15, 22.2], [17.9, 20.8, 19.3, 22.4], [42.8, 21.2, 44, 22.5], [28.1, 15.4, 28.5, 15.8]],
  high: [[27, 25.3, 39, 27], [28.3, 4.9, 37.7, 12.1], [-39.4, 23.4, -26.6, 32], [20, 0, 30, 7.2], [-46, 1, -38.4, 11]]
};
export const laned = (x, z) => LANE.open && !inside(x, z, YARD, -0.2) && (z > 16.9 || x < YARD[0] - 0.1 || x > YARD[2] + 0.1) && z > -1;
const lane = (x, z) => LANE.open && LANE.ground.some((s, i) => (i || LANE.way) && inside(x, z, s, 0)) && !LANE.solid.some((s) => inside(x, z, s, 0.24)) && !LANE.stools.some(([u, v]) => Math.hypot(u - x, v - z) < 0.42);
const inside = (x, z, [a, b, c, d], grow) => x > a - grow && x < c + grow && z > b - grow && z < d + grow;
export const roomAt = (x, z) => z > 6.89 || x > 5.69 || x < -2.43 ? inside(x, z, ROOMS.porch, 0.01) ? "porch" : "yard" : z > 2.23 || x > 2.43 ? x < 2.43 ? "living" : z < 3.53 ? "kitchen" : "bedroom" : "study";
export const outside = (room) => room === "porch" || room === "yard";
export const level = (x, z) => roomAt(x, z) !== "yard" ? 0 : x > STEPS[0] && x < STEPS[2] && z < STEPS[3] && z > STEPS[1] ? LOW * (z - STEPS[1]) / (STEPS[3] - STEPS[1]) : LOW;
const yard = (x, z) => inside(x, z, YARD, -R) && ![SHELL, ROOMS.porch, STEPS].some((s) => inside(x, z, s, R));
const free = (x, z, open) => {
  let ok = yard(x, z) || lane(x, z) || Object.values(ROOMS).some((r) => inside(x, z, r, -R));
  for (const [k, [a, b, c, d]] of Object.entries(DOORS)) {
    if (ok || open[k] === false) continue;
    ok = c - a > d - b ? inside(x, z, [a + GAP, b - R - 0.02, c - GAP, d + R + 0.02], 0) : inside(x, z, [a - R - 0.02, b + GAP, c + R + 0.02, d - GAP], 0);
  }
  return ok && !Object.values(SOLID).some((s) => inside(x, z, s, 0.27)) && !Object.keys(LEAF).some((k) => open[k] && LEAF[k].some((s) => inside(x, z, s, 0.14)));
};
export function walk(x, z, dx, dz, study, front = false) {
  const open = { study, front };
  if (free(x + dx, z + dz, open) || !free(x, z, open)) return [x + dx, z + dz];
  const flat = abs(dx) > abs(dz);
  for (const [k, [a, b, c, d]] of Object.entries(DOORS)) {
    const side = c - a < d - b;
    if (side !== flat || open[k] === false) continue;
    const off = side ? (b + d) / 2 - z : (a + c) / 2 - x, on = side ? (a + c) / 2 - x : (b + d) / 2 - z, push = sign(off) * Math.min(abs(off), abs(side ? dx : dz) * 0.8);
    if (abs(off) > 0.62 || abs(on) > 0.5 || on * (side ? dx : dz) <= 0) continue;
    const to = side ? [x, z + push] : [x + push, z];
    if (free(...to, open)) return to;
  }
  if (free(x + dx, z, open)) return [x + dx, z];
  if (free(x, z + dz, open)) return [x, z + dz];
  return [x, z];
}

const DEEP = new Set(["cabinet", "fridge", "wardrobe", "glass", "counter"]);
export function airy(x, y, z, study, front) {
  if (y < level(x, z) + 0.25) return false;
  const room = roomAt(x, z), open = { study, front };
  for (const [k, [a, b, c, d]] of Object.entries(DOORS)) if (k !== "steps" && open[k] !== false && y < 1.95 && (c - a > d - b ? inside(x, z, [a + 0.1, b - 0.2, c - 0.1, d + 0.2], 0) : inside(x, z, [a - 0.2, b + 0.1, c + 0.2, d - 0.1], 0))) return true;
  if (laned(x, z)) return !LANE.high.some((s) => inside(x, z, s, 0.2)) && !(y < 1.7 && LANE.solid.some((s) => s[2] - s[0] > 1 && inside(x, z, s, 0.1))) && inside(x, z, [-41.5, -2, 45.5, 25.6], 0);
  if (outside(room)) return !inside(x, z, SHELL, 0.16) && inside(x, z, [YARD[0], -9, YARD[2], YARD[3] + 1.5], 0) && (room === "yard" || y < 2.25);
  return y < 2.4 && inside(x, z, ROOMS[room], -0.13) && !Object.entries(SOLID).some(([k, s]) => y < (DEEP.has(k) ? 1.95 : 0.9) && inside(x, z, s, 0.08));
}
