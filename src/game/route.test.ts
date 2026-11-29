import { describe, expect, it } from "vitest";
import { RouteGrid, ROUTE } from "./route";
import { road } from "./roads";

const len = (pts: { x: number; z: number }[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
// a small 800 m world (half = 400) so the tests run quickly
const H = 400;

describe("routes to the marker", () => {
  it("plans across the whole 8 km map in reasonable time", () => {
    const g = new RouteGrid({ passable: (x, z) => Math.hypot(x - 300, z) > 400 }, []);
    const t = performance.now();
    const r = g.plan({ x: -3000, z: -2000 }, { x: 3000, z: 2500 });
    const ms = performance.now() - t;
    expect(r).not.toBeNull();
    expect(ms).toBeLessThan(1500);
  });

  it("goes straight across open ground", () => {
    const g = new RouteGrid({ passable: () => true }, [], ROUTE.cell, H);
    const r = g.plan({ x: -200, z: 0 }, { x: 200, z: 0 })!;
    expect(r[0]).toEqual({ x: -200, z: 0 });
    expect(r[r.length - 1]).toEqual({ x: 200, z: 0 });
    expect(len(r)).toBeLessThan(420);
  });

  it("goes round a river to its bridge", () => {
    // a river along x = 0 from z = -400 to 400, crossable only on a bridge at z = 200
    const passable = (x: number, z: number) => Math.abs(x) > 12 || Math.abs(z - 200) < 6;
    const g = new RouteGrid({ passable }, [], ROUTE.cell, H);
    const r = g.plan({ x: -100, z: 0 }, { x: 100, z: 0 })!;
    expect(r[r.length - 1]).toEqual({ x: 100, z: 0 });
    for (let i = 1; i < r.length; i++) {
      // every leg that crosses the river does it on the bridge
      if (Math.sign(r[i].x) !== Math.sign(r[i - 1].x)) expect(Math.abs((r[i].z + r[i - 1].z) / 2 - 200)).toBeLessThan(10);
    }
  });

  it("keeps to a road when it is not much longer", () => {
    // a road that bends up through z = 120 between the two ends
    const rd = road([
      { x: -200, z: 0 },
      { x: 0, z: 120 },
      { x: 200, z: 0 },
    ]);
    const g = new RouteGrid({ passable: () => true }, [rd], ROUTE.cell, H);
    const r = g.plan({ x: -200, z: 0 }, { x: 200, z: 0 })!;
    expect(Math.max(...r.map((p) => p.z))).toBeGreaterThan(100);
  });

  it("gets as close as it can to a marker it cannot reach", () => {
    const passable = (x: number) => x < 50;
    const g = new RouteGrid({ passable }, [], ROUTE.cell, H);
    const r = g.plan({ x: -100, z: 0 }, { x: 150, z: 0 });
    // the marker is 100 m into blocked ground: further than snapping reaches, so no route
    expect(r).toBeNull();
    const near = g.plan({ x: -100, z: 0 }, { x: 60, z: 0 })!;
    expect(near[near.length - 1].x).toBeLessThan(50);
    expect(near[near.length - 1].x).toBeGreaterThan(40);
  });
});
