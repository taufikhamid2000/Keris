import { describe, expect, it } from "vitest";
import { WATER_DEPTH, waterData } from "./water";

describe("the open map's water data", () => {
  // four grid points: dry land, shallow sea, deep sea, a river 2 m deep with its surface 6 m up
  const H = new Float32Array([3, -1, -40, 4]);
  const W = new Float32Array([-9999, -9999, -9999, 6]);
  const d = waterData(H, W, -9000);
  const depth = (i: number) => (d[i * 4] / 255) * WATER_DEPTH;

  it("measures depth from the sea (0) or the river's own surface", () => {
    expect(depth(0)).toBe(0);
    expect(depth(1)).toBeCloseTo(1, 0);
    expect(depth(2)).toBe(WATER_DEPTH); // clamped
    expect(depth(3)).toBeCloseTo(2, 0);
  });
  it("marks the river apart from the sea", () => {
    expect([0, 1, 2, 3].map((i) => d[i * 4 + 1])).toEqual([0, 0, 0, 255]);
  });
});
