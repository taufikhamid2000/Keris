import { describe, expect, it } from "vitest";
import { buildNav, PathAgent } from "./nav";

describe("the open map's walking grid", () => {
  const bounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };
  // a wall from x = -10 to 10 at z = 0, and a slab 3 m up (a roof) that would be its own layer
  const wall = { minX: -10, maxX: 10, minY: 0, maxY: 3, minZ: -0.5, maxZ: 0.5 };
  const roof = { minX: 12, maxX: 18, minY: 2.8, maxY: 3, minZ: -3, maxZ: 3 };

  it("keeps the ground only, and goes round a wall", () => {
    const n = buildNav([wall, roof], { ...bounds, groundOnly: true });
    expect(n.layers).toBe(1);
    expect(n.allLinks.length).toBe(0);
    const p = n.findPath({ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: 5 })!;
    expect(p.found).toBe(true);
    expect(Math.max(...p.points.map((q) => Math.abs(q.x)))).toBeGreaterThan(10);
    expect(buildNav([wall, roof], bounds).layers).toBeGreaterThan(1);
  });

  it("treats wetAt as water", () => {
    const n = buildNav([], { ...bounds, groundOnly: true, wetAt: (x) => Math.abs(x) < 3 });
    expect(n.walkableAt(0, 0, 0)).toBe(false);
    expect(n.walkableAt(0, 6, 0)).toBe(true);
    expect(n.findPath({ x: -8, y: 0, z: 0 }, { x: 8, y: 0, z: 0 })?.found).toBe(false);
  });

  it("lets an agent move to a new grid", () => {
    const a = new PathAgent(buildNav([], { ...bounds, groundOnly: true }));
    a.update({ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 5 }, 0.1);
    expect(a.path).not.toBeNull();
    a.setNav(buildNav([], { minX: 0, maxX: 40, minZ: 0, maxZ: 40, groundOnly: true }));
    expect(a.path).toBeNull();
  });

  it("makes a floor out of half-metre cells, with climbs up to it", () => {
    // a 6 x 6 m verandah floor 1.5 m up, built from 0.5 m cells, the way the open map's colliders come
    const cells = [];
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) cells.push({ minX: i * 0.5, maxX: i * 0.5 + 0.5, minZ: j * 0.5, maxZ: j * 0.5 + 0.5, minY: 1.3, maxY: 1.5 });
    expect(buildNav(cells, bounds).layers).toBe(1); // too small for the district maps' rule
    const n = buildNav(cells, { ...bounds, minTop: 0.3 });
    expect(n.heights).toEqual([0, 1.5]);
    expect(n.allLinks.length).toBeGreaterThan(0);
    const p = n.findPath({ x: -5, y: 0, z: 3 }, { x: 3, y: 1.5, z: 3 })!;
    expect(p.found).toBe(true);
    expect(p.points.some((q) => q.via)).toBe(true);
  });

  it("keeps only the biggest surfaces", () => {
    const slab = (x: number, y: number, s: number) => ({ minX: x, maxX: x + s, minZ: 0, maxZ: s, minY: y - 0.2, maxY: y });
    const n = buildNav([slab(-18, 1, 8), slab(-8, 2, 3), slab(0, 3, 6)], { ...bounds, minTop: 0.3, maxLayers: 2 });
    expect(n.heights).toEqual([0, 1, 3]);
  });
});
