import { describe, expect, it } from "vitest";
import { FootPaths, PATHS } from "./footpaths";
import { seeded } from "./folk";
import type { Box, Vec2 } from "./logic";

const flat = { ground: () => 0, dry: () => true };
const wall = (x0: number, z0: number, x1: number, z1: number, h = 1.5): Box => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, minY: -1, maxY: h });
/** a walled yard 20 m square round (0, 0), with a gate 4 m wide in its south side (z = -10) */
const yard = (gate = true): Box[] => [
  wall(-10, 9.75, 10, 10.25),
  wall(-10.25, -10, -9.75, 10),
  wall(9.75, -10, 10.25, 10),
  ...(gate ? [wall(-10, -10.25, -2, -9.75), wall(2, -10.25, 10, -9.75)] : [wall(-10, -10.25, 10, -9.75)]),
];
const inside = (p: Vec2, b: Box) => p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ;
const len = (w: Vec2[]) => w.reduce((s, v, i) => (i ? s + Math.hypot(v.x - w[i - 1].x, v.z - w[i - 1].z) : 0), 0);
/** every 5 cm along the way, nothing solid underfoot */
function clearOf(w: Vec2[], boxes: Box[]) {
  for (let i = 1; i < w.length; i++) {
    const n = Math.ceil(Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z) / 0.05);
    for (let k = 0; k <= n; k++) {
      const p = { x: w[i - 1].x + ((w[i].x - w[i - 1].x) * k) / n, z: w[i - 1].z + ((w[i].z - w[i - 1].z) * k) / n };
      for (const b of boxes) expect(inside(p, b)).toBe(false);
    }
  }
}

describe("the ways on foot to a spot", () => {
  it("come in through a yard's gate, round its wall, and never through it", () => {
    const boxes = yard();
    const f = new FootPaths(boxes, { x: 0, z: 5 }, flat, 30);
    // from north of the yard: round a corner and in at the south gate
    const w = f.wayFrom(0, 20)!;
    expect(w).not.toBeNull();
    expect(w[0]).toEqual({ x: 0, z: 20 });
    expect(w[w.length - 1]).toEqual({ x: 0, z: 5 });
    clearOf(w, boxes);
    expect(Math.min(...w.map((p) => p.z))).toBeLessThan(-10);
    // pulled taut: a few corners, and the far told is the way's length
    expect(w.length).toBeLessThan(10);
    expect(f.far(0, 20)).toBeGreaterThan(50);
    expect(Math.abs(f.far(0, 20) - len(w))).toBeLessThan(len(w) * 0.12);
    // straight in from the gate
    expect(f.wayFrom(0, -15)!.length).toBe(2);
    // and the way out is the way in turned round
    expect(f.wayTo(0, 20)).toEqual([...w].reverse());
  });

  it("keeps off the walls", () => {
    const boxes = yard();
    const f = new FootPaths(boxes, { x: 0, z: 5 }, flat, 30);
    for (const w of [f.wayFrom(25, 25)!, f.wayFrom(-25, -3)!, f.wayFrom(-8, 8)!])
      for (const p of w.slice(1, -1)) for (const b of boxes) expect(Math.max(b.minX - p.x, p.x - b.maxX, b.minZ - p.z, p.z - b.maxZ)).toBeGreaterThan(PATHS.cell * 0.99);
  });

  it("finds no way into a yard with no gate, nor across water or up a cliff", () => {
    const shut = new FootPaths(yard(false), { x: 0, z: 5 }, flat, 30);
    expect(shut.wayFrom(0, 20)).toBeNull();
    expect(shut.far(0, -20)).toBe(Infinity);
    expect(shut.wayFrom(3, 3)).not.toBeNull();
    // a river 6 m wide along z = 0
    const river = new FootPaths([], { x: 0, z: 10 }, { ground: () => 0, dry: (_x, z) => Math.abs(z) > 3 }, 30);
    expect(river.far(0, -10)).toBe(Infinity);
    expect(river.far(5, 15)).toBeLessThan(10);
    // a 3 m step in the ground
    const cliff = new FootPaths([], { x: 0, z: 10 }, { ground: (_x, z) => (z < 0 ? 0 : 3), dry: () => true }, 30);
    expect(cliff.far(0, -10)).toBe(Infinity);
    // a gentle slope is walked
    const hill = new FootPaths([], { x: 0, z: 10 }, { ground: (_x, z) => z * 0.3, dry: () => true }, 30);
    expect(hill.far(0, -10)).toBeLessThan(25);
  });

  it("goes under a high floor on stilts, round a low one", () => {
    // a floor 2.6 m up over (−4..4, −4..4) on four posts, and another only 1.2 m up beside it
    const posts = [-4, 4].flatMap((x) => [-4, 4].map((z) => wall(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 2.6)));
    const high = { minX: -4, maxX: 4, minZ: -4, maxZ: 4, minY: 2.4, maxY: 2.6 };
    const low = { minX: 6, maxX: 14, minZ: -4, maxZ: 4, minY: 1.0, maxY: 1.2 };
    const f = new FootPaths([...posts, high, low], { x: 0, z: 10 }, flat, 30);
    expect(f.far(0, -10)).toBeLessThan(21); // straight under the high one
    const w = f.wayFrom(10, -10)!;
    clearOf(w, [low]);
  });

  it("lays the same a slice at a time, and tells what is in sight", () => {
    const boxes = yard();
    const all = new FootPaths(boxes, { x: 0, z: 5 }, flat, 30);
    const sliced = new FootPaths(boxes, { x: 0, z: 5 }, flat, 30, true);
    expect(sliced.done).toBe(false);
    let slices = 0;
    while (!sliced.more(0)) slices++;
    expect(slices).toBeGreaterThan(5);
    expect(sliced.reached).toBe(all.reached);
    expect(sliced.wayFrom(0, 20)).toEqual(all.wayFrom(0, 20));
    // through the gate, not through the wall; a post does not hide anyone
    expect(all.seen({ x: 0, z: -25 }, { x: 0, z: 5 })).toBe(true);
    expect(all.seen({ x: 0, z: 25 }, { x: 0, z: 5 })).toBe(false);
    const post = new FootPaths([wall(-0.15, -0.15, 0.15, 0.15, 2)], { x: 0, z: 5 }, flat, 30);
    expect(post.seen({ x: 0, z: -10 }, { x: 0, z: 10 })).toBe(true);
  });

  it("gives spots at the distances asked, and the ways' spot even when it is hard by a step", () => {
    const f = new FootPaths(yard(), { x: 0, z: 5 }, flat, 30);
    const r = seeded(3);
    for (let i = 0; i < 20; i++) {
      const s = f.spot(10, 20, r, (x) => x > 0)!;
      expect(s.x).toBeGreaterThan(0);
      expect(f.far(s.x, s.z)).toBeGreaterThan(9);
      expect(f.far(s.x, s.z)).toBeLessThan(21);
    }
    // a step 0.6 m high right behind the spot
    const step = { minX: -2.5, maxX: 2.5, minZ: 5.3, maxZ: 6, minY: -1, maxY: 0.6 };
    const g = new FootPaths([step], { x: 0, z: 4.9 }, flat, 30);
    expect(g.far(0, -10)).toBeLessThan(16);
    expect(g.reached).toBeGreaterThan(1000);
  });
});
