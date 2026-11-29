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
});
