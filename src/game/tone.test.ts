import { describe, expect, it } from "vitest";
import { ACES_GLSL, ACES_INVERSE_GLSL, INVERSE_TOP, acesInverse, acesTone } from "./tone";

const srgbToLinear = (x: number) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
const hex = (h: number): [number, number, number] => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map(srgbToLinear) as [number, number, number];

describe("tone map", () => {
  it("matches three's ACES filmic", () => {
    // three's ACES at exposure 1 takes a white of 1.0 to about 0.76 linear (226 of 255 on screen)
    const [r, g, b] = acesTone([1, 1, 1]);
    expect(r).toBeCloseTo(0.763, 2);
    expect(g).toBeCloseTo(r, 3);
    expect(b).toBeCloseTo(r, 2);
    expect(acesTone([0, 0, 0]).every((x) => x >= 0 && x < 0.001)).toBe(true);
    expect(acesTone([100, 100, 100]).every((x) => x > 0.99)).toBe(true);
  });

  it("the inverse gives the sky its own colours back", () => {
    // the open map's sky keys: noon, dusk and night horizons and tops
    for (const h of [0xdbe6ee, 0x9ec4e4, 0x3c78c4, 0xfa8f52, 0x9e5266, 0x1f1f4d, 0x1c2438, 0x050914]) {
      const want = hex(h);
      const back = acesTone(acesInverse(want));
      for (let i = 0; i < 3; i++) expect(back[i]).toBeCloseTo(want[i], 4);
    }
  });

  it("the fog keeps its colour through the High look at any exposure", () => {
    // render.ts hands the fog in as acesInverse(fog) / exposure; the final pass multiplies by the exposure and tones it
    for (const h of [0xc98259, 0x4a5878, 0xb7b9b4, 0x14110e])
      for (const ex of [0.85, 1, 1.2, 1.6]) {
        const want = hex(h);
        const fog = acesInverse(want).map((x) => x / ex);
        const back = acesTone(fog.map((x) => x * ex) as [number, number, number]);
        for (let i = 0; i < 3; i++) expect(back[i]).toBeCloseTo(want[i], 4);
      }
  });

  it("stays finite at the top", () => {
    const top = acesInverse([1, 1, 1]);
    expect(top.every((x) => Number.isFinite(x) && x > 0)).toBe(true);
    expect(acesTone(top)[0]).toBeCloseTo(INVERSE_TOP, 2);
  });

  it("writes both as GLSL", () => {
    expect(ACES_GLSL).toContain("vec3 acesTone(vec3 c)");
    expect(ACES_INVERSE_GLSL).toContain("vec3 acesInverse(vec3 y)");
    // GLSL wants every number with a decimal point
    expect(ACES_GLSL + ACES_INVERSE_GLSL).not.toMatch(/[^\w.]\d+[,)]/);
  });
});
