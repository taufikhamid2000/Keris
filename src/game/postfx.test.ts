import { describe, expect, it } from "vitest";
import { FX, bloomSizes, fxOff, msaaSamples } from "./postfx";

describe("the High look", () => {
  it("reads ?fx= to turn touches off", () => {
    expect(fxOff("").size).toBe(0);
    expect(fxOff("?level=melaka").size).toBe(0);
    expect([...fxOff("?fx=off")]).toEqual(["all"]);
    expect([...fxOff("?fx=0")]).toEqual(["all"]);
    expect([...fxOff("?fx=-ao,-ink")]).toEqual(["ao", "ink"]);
    expect([...fxOff("?fx=bloom, -clouds")]).toEqual(["bloom", "clouds"]);
  });

  it("halves the bloom down to a few pixels", () => {
    expect(bloomSizes(1920, 1080)).toEqual([
      [960, 540],
      [480, 270],
      [240, 135],
      [120, 67],
      [60, 33],
      [30, 16],
    ]);
    expect(bloomSizes(1920, 1080).length).toBe(FX.bloom.levels);
    // a tiny canvas keeps only the halvings that still have pixels
    expect(bloomSizes(40, 20)).toEqual([
      [20, 10],
      [10, 5],
    ]);
    expect(bloomSizes(6, 6)).toEqual([]);
  });

  it("draws a big sharp screen with fewer samples", () => {
    expect(msaaSamples(1920, 1080)).toBe(4);
    expect(msaaSamples(2880, 1620)).toBe(2);
  });
});
