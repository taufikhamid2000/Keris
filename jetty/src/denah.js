const { abs, sign } = Math, R = 0.3, GAP = 0.2;
export const ROOMS = { study: [-2.4, -2.2, 2.4, 2.2], living: [-2.4, 2.26, 2.4, 6.86], kitchen: [2.46, -0.9, 5.66, 3.5], bedroom: [2.46, 3.56, 5.66, 6.86] };
export const DOORS = { study: [0.95, 2.2, 1.8, 2.26], kitchen: [2.4, 2.45, 2.46, 3.35], bedroom: [2.4, 4.3, 2.46, 5.15] };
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
  rail: [2.46, 5.6, 2.86, 6.6]
};
const LEAF = [0.78, 2.2, 1, 3.05];
const inside = (x, z, [a, b, c, d], grow) => x > a - grow && x < c + grow && z > b - grow && z < d + grow;
export const roomAt = (x, z) => z > 2.23 || x > 2.43 ? x < 2.43 ? "living" : z < 3.53 ? "kitchen" : "bedroom" : "study";
const free = (x, z, open) => {
  let ok = Object.values(ROOMS).some((r) => inside(x, z, r, -R));
  for (const [k, [a, b, c, d]] of Object.entries(DOORS)) {
    if (ok || k === "study" && !open) continue;
    ok = c - a > d - b ? inside(x, z, [a + GAP, b - R - 0.02, c - GAP, d + R + 0.02], 0) : inside(x, z, [a - R - 0.02, b + GAP, c + R + 0.02, d - GAP], 0);
  }
  return ok && !Object.values(SOLID).some((s) => inside(x, z, s, 0.27)) && !(open && inside(x, z, LEAF, 0.14));
};
export function walk(x, z, dx, dz, open) {
  if (free(x + dx, z + dz, open) || !free(x, z, open)) return [x + dx, z + dz];
  const flat = abs(dx) > abs(dz);
  for (const [k, [a, b, c, d]] of Object.entries(DOORS)) {
    const side = c - a < d - b;
    if (side !== flat || k === "study" && !open) continue;
    const off = side ? (b + d) / 2 - z : (a + c) / 2 - x, on = side ? (a + c) / 2 - x : (b + d) / 2 - z, push = sign(off) * Math.min(abs(off), abs(side ? dx : dz) * 0.8);
    if (abs(off) > 0.62 || abs(on) > 0.5 || on * (side ? dx : dz) <= 0) continue;
    const to = side ? [x, z + push] : [x + push, z];
    if (free(...to, open)) return to;
  }
  if (free(x + dx, z, open)) return [x + dx, z];
  if (free(x, z + dz, open)) return [x, z + dz];
  return [x, z];
}
