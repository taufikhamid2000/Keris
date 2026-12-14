import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Splat } from "./ground";
import { levelGround } from "./pads";
import { paintRoadLinks } from "./roadSurface";
import { MAP_ROADS, ROAD_LINKS, nearestOnRoads, roadLinks, roads } from "./roads";
import { World } from "./world";

const modelData = ["terrain_h.f32", "terrain_w.f32", "placements.json"].map((name) => `public/models/world/${name}`);

describe("the Melaka road links", () => {
  it("shares the new links with Peta and connects them to the main tracks", () => {
    const main = roads(() => true);
    const links = roadLinks(() => true);
    expect(links).toHaveLength(ROAD_LINKS.length);
    expect(MAP_ROADS.slice(main.length)).toEqual(ROAD_LINKS);
    expect(links.some((link) => link.length < 40)).toBe(true);
    for (const [first] of ROAD_LINKS) expect(nearestOnRoads(main, first.x, first.z)?.d).toBeLessThan(0.1);
    const pasarJunction = ROAD_LINKS[3].at(-1)!;
    expect(nearestOnRoads(main, pasarJunction.x, pasarJunction.z)?.d).toBeLessThan(0.1);
  });

  it("paints the centre and shoulder without changing nearby water or compounding at joints", () => {
    const n = 41;
    const splat: Splat = { n, a: new Uint8Array(n * n * 4), b: new Uint8Array(n * n * 4) };
    for (let i = 0; i < splat.a.length; i += 4) splat.a[i + 2] = 255;
    const at = (x: number, z: number) => ((20 - z) * n + 20 - x) * 4;
    const link = [{ x: 6, z: 11 }, { x: 6, z: 4 }, { x: 6, z: -10 }];
    paintRoadLinks(splat, 40, (_x, z) => z > 0, [link, link]);
    expect(splat.b[at(6, 4)]).toBe(255);
    expect(splat.a[at(6, 4) + 2]).toBe(0);
    expect(splat.b[at(12, 4)]).toBeGreaterThan(0);
    expect(splat.b[at(12, 4)]).toBeLessThan(200);
    expect(splat.a[at(12, 4) + 2] + splat.b[at(12, 4)]).toBe(255);
    expect(splat.b[at(6, -4)]).toBe(0);
    expect(splat.b[at(-6, 4)]).toBe(0);
  });

  it.skipIf(!modelData.every(existsSync))("stays on dry ground through every junction on the shipped terrain", () => {
    const heights = (file: string) => {
      const b = readFileSync(file);
      return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    };
    const H = heights(modelData[0]);
    const W = heights(modelData[1]);
    levelGround({ H, W, n: 1025, step: 8000 / 1024, half: 4000 }, JSON.parse(readFileSync(modelData[2], "utf8")), -9000);
    const world = new World("");
    Object.assign(world, { H, W });
    try {
      const paths = roadLinks((x, z) => world.waterLevel(x, z) === null);
      expect(paths).toHaveLength(ROAD_LINKS.length);
      for (const path of paths) {
        expect(path.wet).toEqual([false, false]);
        for (let i = 1; i < path.pts.length; i++) {
          const a = path.pts[i - 1];
          const b = path.pts[i];
          const h = Math.abs(world.ground(a.x, a.z) - world.ground(b.x, b.z));
          expect(h, `Road slope near ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`).toBeLessThan(Math.max(0.5, (path.at[i] - path.at[i - 1]) * 0.32));
        }
      }
    } finally {
      world.dispose();
    }
  });
});
