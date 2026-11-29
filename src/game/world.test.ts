import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { rasterise } from "./world";

/** a box as a triangle soup, the way mergeAsset leaves an asset */
const slab = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();

/** spans as boxes in the asset's frame */
const boxes = (geos: THREE.BufferGeometry[]) => {
  const pos = geos.flatMap((g) => Array.from(g.attributes.position.array as Float32Array));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const c = rasterise(geo);
  const out = [];
  for (let i = 0; i < c.length; i += 6) out.push({ x0: c[i] - c[i + 2], x1: c[i] + c[i + 2], z0: c[i + 1] - c[i + 3], z1: c[i + 1] + c[i + 3], y0: c[i + 4], y1: c[i + 5] });
  return out;
};

describe("rasterise", () => {
  // a kampung house: floor at 1.6, a front wall at z = -2 with a 0.95 m doorway 2 m high, a roof slab at 3.9
  const F = 1.6;
  const house = boxes([
    slab(6, 0.1, 4, 0, F - 0.05, 0),
    slab(2.525, 2.3, 0.07, -1.7375, F + 1.15, -2),
    slab(2.525, 2.3, 0.07, 1.7375, F + 1.15, -2),
    slab(0.95, 0.3, 0.07, 0, F + 2.15, -2),
    slab(6, 0.1, 4, 0, F + 2.35, 0),
  ]);
  const hits = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) =>
    house.filter((b) => b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && b.y1 > y0 && b.y0 < y1);

  it("leaves the doorway open between floor and lintel", () => {
    expect(hits(-0.42, 0.42, -2.2, -1.8, F + 0.6, F + 1.75)).toEqual([]);
  });
  it("keeps the wall either side of it solid", () => {
    expect(hits(-1.5, -1.0, -2.2, -1.8, F + 0.6, F + 1.75).length).toBeGreaterThan(0);
    expect(hits(1.0, 1.5, -2.2, -1.8, F + 0.6, F + 1.75).length).toBeGreaterThan(0);
  });
  it("leaves standing room inside, under the roof", () => {
    expect(hits(-1, 1, -1, 1, F + 0.6, F + 1.75)).toEqual([]);
  });
  it("has a floor to stand on in the doorway", () => {
    expect(hits(-0.2, 0.2, -2.0, -1.9, F - 0.1, F + 0.01).length).toBeGreaterThan(0);
  });
});
