import { expect, it } from "vitest";
import { drawDistance } from "./drawRange";

it("keeps distance zero inside the tile and excludes the far boundary", () => {
  expect(drawDistance(3, 4, 7, 20)).toBe(0);
  expect(drawDistance(3, 4, 2, 3)).toBe(Infinity);
  expect(drawDistance(0, 0, 5, 0)).toBe(Infinity);
});

it("matches the original draw distances across terrain and prop ranges", () => {
  for (const radius of [250 / Math.SQRT2, 640 / Math.SQRT2]) {
    for (const limit of [60, 160, 520, 900, 3000, Infinity]) {
      for (let x = -4000; x <= 4000; x += 97) {
        const z = 0.37 * x;
        const d = Math.max(0, Math.hypot(x, z) - radius);
        const actual = drawDistance(x, z, radius, limit);
        if (d < limit) expect(actual).toBeCloseTo(d, 9);
        else expect(actual).toBe(Infinity);
      }
    }
  }
});
