import { GB, mat4, rope, sag, wrap as coil } from "./kit.js";
import { chance, height, ss } from "./map.js";
import { rng } from "./noise.js";
import { mix } from "./sums.js";
const { min, PI, round } = Math;
export const WIDE = 1.05, GAP = 0.55, BEAM = 2.2;
export const PORTS = [
  { id: "upeh", name: "Upeh", x: -290, z0: -20.5, z1: 15, side: 1, z: 4 },
  { id: "hilir", name: "Hilir", x: 410, z0: -38, z1: -7, side: 1, z: -16.5 },
  { id: "muar", name: "Muar", x: 1290, z0: -160, z1: -122, side: 1, z: -133 }
].map((p) => ({ ...p, berth: { x: p.x + p.side * (WIDE + GAP + BEAM), z: p.z } }));

export const FLEET = [[-330, 175, 0.5, "java"], [-210, 262, 2.2, "cambay"], [40, 330, 1.1, "china"], [330, 240, 2.8, "cambay"], [470, 330, 0.2, "china"], [-470, 330, 1.7, "china"], [190, 420, 0.8, "java"]].map(([x, z, a, kind], i) => ({ i, x, z, a, kind, s: 0.9 + 0.3 * chance(i, 2) }));
for (const [port, z, kind, out] of [[PORTS[0], 12, "cambay", { x: -242, z: 128, hd: 0.75, back: 3.9 }], [PORTS[1], -8, "java", { x: 356, z: 118, hd: -0.75, back: 2.4 }]]) FLEET.push({ i: FLEET.length, x: port.x - port.side * (WIDE + GAP + 3.75), z, a: PI, kind, s: 0.9, docked: port.id, out });

export function jetties({ pier, M, add, stand, lamp, keep }) {
  const r = rng(77), poles = new GB(), trim = new GB(), ropes = new GB();
  for (const { x, z0, z1, side } of PORTS) {
    const L = z1 - z0, h0 = height(x, z0) + 0.04, deck = (z) => mix(h0, 0, ss(z0, z0 + 6, z)), n = round(L / 0.226), from = keep();
    for (let i = 0; i <= L / 3.4; i++) for (const s of [-1, 1]) {
      const z = min(z1 - 0.25, z0 + 1 + i * 3.4), tall = i > 2 && (i % 2 === 0 || s !== side);
      pier.pole(poles, "p" + (i + s + 3) % 3, [x + s * (WIDE - 0.1), -5.4, z], [x + s * (WIDE - 0.08), deck(z) + (tall ? 0.95 : -0.06), z], 1.05, [0.76, 0.69, 0.61], i + s);
      if (s > 0) pier.pole(poles, "beam", [x - WIDE - 0.2, deck(z) - 0.22, z], [x + WIDE + 0.2, deck(z) - 0.22, z], 0.78, [0.7, 0.62, 0.54]);
      if (s !== side && z + 3.4 < z1 && i > 2) rope(ropes, sag([x + s * (WIDE - 0.08), 0.82, z], [x + s * (WIDE - 0.08), 0.82, z + 3.4], 0.14), 0.018, [0.92, 0.86, 0.74]);
      if (tall && s === side) rope(ropes, coil([x + s * (WIDE - 0.08), 0.42, z], 0.13, 4, 0.034, i), 0.017, [1, 0.9, 0.72]);
    }
    for (let i = 0; i < n; i++) {
      const z = z0 + (i + 0.5) * L / n, { size } = pier.planks.isl[i % pier.planks.isl.length], g = 0.74 + r() * 0.44;
      pier.plank(trim, i, mat4([x + (r() - 0.5) * 0.06, deck(z) + (r() - 0.6) * 0.014, z], (r() - 0.5) * 0.02, [(WIDE * 2 + 0.06) / size.x, 1, (L / n - 0.006) / size.z]), [g * 1.05, g * 0.97, g * 0.88]);
    }
    add("floors", { x0: x - WIDE, x1: x + WIDE, z0, z1, y: 0, at: (_, z) => deck(z) });
    for (const z of [z0 + 9, z1 - 0.6]) lamp([x - side * (WIDE - 0.08), 1.95, z]), pier.pole(poles, "p2", [x - side * (WIDE - 0.08), 0.4, z], [x - side * (WIDE - 0.08), 2.2, z], 0.5, [0.7, 0.62, 0.54], z);
    const guest = FLEET.find((o) => o.docked && Math.abs(o.x - x) < 9);
    const lines = new GB();
    if (guest) for (const [a, b] of [[z1 - 0.4, 9.5], [z1 - 7.2, -7.5]]) rope(lines, sag([x - side * WIDE, 0.55, a], [guest.x + side * 2.6, 1.35, guest.z + b], 0.35), 0.026, [0.92, 0.86, 0.74]);
    if (guest) guest.lines = stand(lines.build(), M.rope);
    for (const c of from()) add("circles", c);
  }
  for (const [gb, m] of [[poles, M.pole], [trim, M.trim], [ropes, M.rope]]) stand(gb.build(), m);
}
export const close = (b, reach = 30) => PORTS.find((p) => Math.hypot(b.x - p.berth.x, b.z - p.berth.z) < reach) ?? null;
export const fair = (b, p) => (b.x - p.x) * p.side > 2.2;
export const calmest = (hd) => Math.cos(hd) >= 0 ? 0 : PI;
