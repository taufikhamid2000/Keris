import { describe, expect, it } from "vitest";
import { levelGround, type Grid } from "./pads";

const n = 41;
const step = 7.8125;
const half = ((n - 1) * step) / 2;
/** ground rising 1 m in 10 toward +x */
const slope = (): Grid => ({ H: Float32Array.from({ length: n * n }, (_, i) => (half - (i % n) * step) / 10), W: new Float32Array(n * n).fill(-9999), n, step, half });
const at = (g: Grid, x: number, z: number) => {
  const c = (half - x) / step;
  const r = (half - z) / step;
  const i = Math.floor(r) * n + Math.floor(c);
  const u = c % 1;
  const v = r % 1;
  return (g.H[i] * (1 - u) + g.H[i + 1] * u) * (1 - v) + (g.H[i + n] * (1 - u) + g.H[i + n + 1] * u) * v;
};

describe("the ground under buildings", () => {
  it("is dead level under all of the mosque, and untouched far off", () => {
    const g = slope();
    levelGround(g, [{ asset: "masjid", x: 0, y: 0, z: 0.5, yaw_deg: 68 }], -9000);
    const a = (68 * Math.PI) / 180;
    for (let bx = -21; bx <= 21; bx += 3)
      for (let by = -25; by <= 17; by += 3) expect(at(g, -(bx * Math.cos(a) - by * Math.sin(a)), bx * Math.sin(a) + by * Math.cos(a))).toBeCloseTo(0.5, 4);
    expect(at(g, 100, 100)).toBeCloseTo(10, 4);
  });
  it("is drawn to a house's base, but never far, and never under water", () => {
    const g = slope();
    levelGround(g, [{ asset: "rumah_bujang", x: -40, y: 0, z: 4.5, yaw_deg: 0 }], -9000);
    expect(Math.abs(at(g, 40, 0) - 4.5)).toBeLessThan(0.45);
    const far = slope();
    levelGround(far, [{ asset: "rumah_bujang", x: -40, y: 0, z: 40, yaw_deg: 0 }], -9000);
    expect(at(far, 40, 0)).toBeLessThan(4 + 1.6);
    const wet = slope();
    wet.W.fill(0);
    levelGround(wet, [{ asset: "masjid", x: 0, y: 0, z: 9, yaw_deg: 0 }], -9000);
    expect(wet.H).toEqual(slope().H);
  });
  it("is drawn level under a godown's length, so neither end hangs or is buried", () => {
    for (const asset of ["gudang_kayu", "gudang_batu"]) {
      const g = slope();
      levelGround(g, [{ asset, x: -40, y: 0, z: 4, yaw_deg: 0 }], -9000);
      // on the bare slope its ends stood 0.6-0.7 m off its base
      for (const [x, z] of [[34, 0], [46, 0], [40, -5], [40, 3.5]]) expect(Math.abs(at(g, x, z) - 4)).toBeLessThan(0.15);
    }
  });
});
