import { bank, beyond, chance, height, plotAt, road, ROADS, shoreline } from "./map.js";
import { HOMES } from "./muar.js";
const { abs, cos, floor, hypot, max, min, PI, sin } = Math;

export const SIZE = {
  kedai: { w: 5.6, d: 6.4, front: 1.1 }, rumah: { w: 7.4, d: 6, front: 2.4 }, kecil: { w: 5.4, d: 4.8, front: 1.8 }, pondok: { w: 3.6, d: 3.4, front: 1.5 },
  gudang: { w: 9.4, d: 7, front: 0.8 }, balai: { w: 11.4, d: 6.2, front: 0.6 }, besar: { w: 11, d: 8.4, front: 2.7 }, dapur: { w: 9, d: 4.8, front: 2.2 }, tinggi: { w: 5.8, d: 5.4, front: 3.3 }, serambi: { w: 8, d: 4.8, front: 1.1 }, nelayan: { w: 5.2, d: 5, front: 2.8 }, lapak: { w: 2.7, d: 2, front: 0.9 }
};
const line = (name, n = 0) => ROADS.filter((r) => r.name === name)[n], cells = new Map(), SIDE = 16;
export const HOUSES = [];

const corners = ({ x, z, yaw, w, d, front }, m = 0) => [[-w / 2 - m, -d / 2 - m], [w / 2 + m, -d / 2 - m], [w / 2 + m, d / 2 + front + m], [-w / 2 - m, d / 2 + front + m]].map(([a, b]) => [x + a * cos(yaw) + b * sin(yaw), z - a * sin(yaw) + b * cos(yaw)]);
const apart = (p, q) => {
  for (const [a, b] of [[p, q], [q, p]]) for (let i = 0; i < 2; i++) {
    const nx = a[i + 1][1] - a[i][1], nz = a[i][0] - a[i + 1][0], on = (c) => c.map(([x, z]) => x * nx + z * nz), u = on(a), v = on(b);
    if (max(...u) <= min(...v) || max(...v) <= min(...u)) return true;
  }
  return false;
};
const near = (x, z, r) => {
  const out = new Set();
  for (let i = floor((x - r) / SIDE); i <= floor((x + r) / SIDE); i++) for (let j = floor((z - r) / SIDE); j <= floor((z + r) / SIDE); j++) for (const h of cells.get(i * 4096 + j) ?? []) out.add(h);
  return out;
};
function put(kind, x, z, yaw, o = {}) {
  const h = { kind, x, z, yaw, ...SIZE[kind], ...o }, box = corners(h, 0.45), r = hypot(h.w, h.d + h.front) / 2 + 2;
  if (!o.sure) {
    if (beyond(x, z) < 9 || plotAt(x, z)) return null;
    for (const [a, b] of [...corners(h, 0), [x, z]]) if (road(a, b, 6) < (o.lax ?? 0.35) || !o.wet && (shoreline(a, b) < 5 || bank(a, b) < 5)) return null;
    for (const q of near(x, z, r + 9)) if (!apart(box, q.box)) return null;
  }
  h.box = box;
  h.y = o.y ?? height(x, z, false);
  h.seed = floor(chance(floor(x * 3), floor(z * 3)) * 1000);
  HOUSES.push(h);
  for (let i = floor((x - r) / SIDE); i <= floor((x + r) / SIDE); i++) for (let j = floor((z - r) / SIDE); j <= floor((z + r) / SIDE); j++) {
    const k = i * 4096 + j;
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(h);
  }
  return h;
}
export function taken(x, z, m = 0) {
  for (const h of cells.get(floor(x / SIDE) * 4096 + floor(z / SIDE)) ?? []) {
    const dx = x - h.x, dz = z - h.z, a = dx * cos(h.yaw) - dz * sin(h.yaw), b = dx * sin(h.yaw) + dz * cos(h.yaw);
    if (abs(a) < h.w / 2 + m && b > -h.d / 2 - m && b < h.d / 2 + h.front + m) return h;
  }
  return null;
}

function street(r, from, to, pick, { gap = 1.3, set = 0.7, sides = [1, -1], keep = 1, loose = 0, at } = {}) {
  const { line: l, wide } = r;
  for (const s of sides) {
    let k = from + (s > 0 ? 0 : 0.35), n = 0;
    while (k < to) {
      const [x, z, a] = l.spot(k), h = chance(floor(x), floor(z) + s * 7), kind = pick(k, s, h, n++), { w, d, front } = SIZE[kind], far = chance(floor(z) + 11, floor(x)), off = wide + set + front + d / 2 + h * 0.6 + far * loose, px = x + cos(a) * off * s, pz = z - sin(a) * off * s;
      const done = h < keep && put(kind, px, pz, a - s * PI / 2 + (h - 0.5) * (0.05 + loose * 0.12), { at });
      k += done ? (w + gap + h * 1.6) / 9 : 0.28;
    }
  }
}
const cut = (r) => r.line.n - 1;
{
  const main = line("upeh"), quay = line("quay"), back = line("back");
  put("balai", -193, -88, PI / 2, { sure: true });
  for (const [n, z, yaw] of [[6, -88.9, PI], [6, -84, 0], [5, -72.5, PI]]) for (let i = 0; i < n; i++) put("lapak", -210.5 - i * 6.1 - (n < 6 ? 2.6 : 0) + chance(i, floor(-z)) * 0.5, z, yaw, { sure: true });
  street(main, 4.6, 42, (k, s, h, n) => h < 0.1 ? "gudang" : h < 0.62 || k < 20 ? "kedai" : h < 0.8 ? "rumah" : h < 0.88 ? "besar" : "kecil");
  street(quay, 7, 40, (k, s, h) => s < 0 ? h < 0.62 ? "gudang" : "kedai" : h < 0.4 ? "gudang" : h < 0.75 ? "kedai" : "kecil", { gap: 1.8 });
  for (const n of [0, 1, 2]) street(line("lane", n), 0.6, cut(line("lane", n)) - 0.4, (k, s, h) => h < 0.55 ? "kecil" : h < 0.8 ? "kedai" : "rumah", { gap: 1.5 });
  street(back, 1, 33, (k, s, h) => h < 0.4 ? "rumah" : h < 0.85 ? "kecil" : "besar", { gap: 2.4 });
  street(main, 42, 62, (k, s, h) => h < 0.6 ? "kecil" : "pondok", { gap: 7, set: 2.5 });
}
street(line("bunga"), 12, 25, (k, s, h) => h < 0.5 ? "rumah" : "kecil", { gap: 4.5, set: 1.6 });
{
  const r = line("shore");
  street(r, 62, 92, (k, s, h) => h < 0.5 ? "nelayan" : "pondok", { gap: 13, set: 3, keep: 0.7 });
}
for (const [x, z, yaw] of [[-36, -566, 1.2], [22, -521, 2.9], [66, -678, 0.4], [96, -522, -2.8], [188, -508, 3], [262, -512, 3.1], [300, -606, -1.4], [214, -748, 0.2], [-8, -716, 1.1], [352, -560, -1.6]]) for (let i = 0; i < 12; i++) if (put("pondok", x + (chance(i, 91) - 0.5) * i * 3, z + (chance(91, i) - 0.5) * i * 3, yaw, { lax: 1.2 })) break;
for (const [kind, x, z, yaw] of [["kecil", -74, -888, 1.5], ["pondok", -50, -914, -1.2], ["pondok", -79, -908, 2], ["balai", -44, -889, -1.57], ["pondok", 392, -484, -2.2], ["kecil", 352, -488, 1.9], ["pondok", -300, -442, 0.1], ["kecil", -470, -350, -2.3], ["kecil", -530, -240, -1.4], ["pondok", 256, -290, -0.7], ["kecil", 330, -396, -0.9]]) put(kind, x, z, yaw, { lax: 0.7 });

for (const [kind, x, z, yaw] of HOMES) put(kind, x, z, yaw, { lax: 0.3 });

{
  const mix = (l) => (k, s, h, n) => l[(n * 3 + floor(h * 4) + (s > 0 ? 1 : 0)) % l.length], by = { at: "hilir", loose: 3.4 };
  for (const [kind, x, z, yaw] of [["balai", 388, -70, 0], ["gudang", 424, -46, PI], ["lapak", 398, -46.5, 0.1], ["lapak", 402.4, -47.4, -0.1], ["lapak", 394, -47.6, 0.2]]) put(kind, x, z, yaw, { lax: 0.1, at: "hilir" });
  street(line("shore"), 23, 56, mix(["nelayan", "dapur", "tinggi", "kecil", "nelayan", "serambi", "pondok"]), { gap: 8, set: 1.5, keep: 0.86, ...by });
  street(line("hilir"), 5, cut(line("hilir")) - 3, mix(["dapur", "kecil", "rumah", "tinggi", "serambi", "kecil", "pondok"]), { gap: 11, set: 1.7, keep: 0.86, ...by });
  for (const n of [0, 1, 2]) street(line("lorong", n), n === 1 ? 4 : 1, cut(line("lorong", n)) - 1, mix(["kecil", "tinggi", "pondok"]), { gap: 9, set: 1.4, keep: 0.9, ...by });
}

export const BRIDGE = { x0: -157.5, x1: -113.5, z: -112, y: 1.75, w: 2.7 };
export const FOOTBRIDGE = (() => {
  const r = line("north").line;
  let a = null, b = null;
  for (let k = 0; k < r.n - 1; k += 0.05) {
    const [x, z] = r.spot(k);
    if (z > -350 || z < -470) continue;
    if (bank(x, z) < 3.4) a ??= [x, z], b = [x, z];
  }
  return { a, b, y: 1.5, w: 1.65 };
})();
