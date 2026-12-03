import { describe, expect, it } from "vitest";
import { layCell, type CoverSource } from "./cover";
import { unpackSplat, weightsAt } from "./ground";
import { floorSplat, FLOOR_SPAN } from "./groundFloor";
import { LAYERS, paintLayer, type Layer } from "./groundPaint";
import { LEVELS } from "./levels";

const only = (l: Layer) => (_x: number, _z: number, out: number[]) => {
  LAYERS.forEach((n, i) => (out[i] = n === l ? 1 : 0));
  return out;
};
const source = (l: Layer, more: Partial<CoverSource> = {}): CoverSource => ({ version: 0, weights: only(l), height: () => 2, wet: () => false, blocked: () => [], ...more });

describe("the painted surfaces", () => {
  it("paint the same every time, with upward normals and a colour of their own", () => {
    const a = paintLayer("grass", 64);
    expect(paintLayer("grass", 64).colour).toEqual(a.colour);
    for (let i = 2; i < a.normal.length; i += 4) expect(a.normal[i]).toBeGreaterThan(128);
    expect(a.mean[1]).toBeGreaterThan(a.mean[0]); // green over red
    const path = paintLayer("path", 64).mean;
    expect(path[0]).toBeGreaterThan(path[1]); // laterite is red
  });
});

describe("the ground's weights", () => {
  it("leaves to grass what the file's seven weights do not take", () => {
    const rgba = new Uint8Array(2 * 2 * 3 * 4);
    rgba[0] = 255; // first pixel all sand
    const s = unpackSplat(rgba, 2);
    const w = weightsAt(s, 0, 0, []);
    expect(w[LAYERS.indexOf("sand")]).toBe(1);
    expect(w[LAYERS.indexOf("grass")]).toBe(0);
    expect(weightsAt(s, 1, 1, [])[LAYERS.indexOf("grass")]).toBeCloseTo(1, 4);
  });

  it("lays a district's trails and jungle floor where the level has them", () => {
    const def = LEVELS.find((l) => l.id === "jungle")!;
    const s = floorSplat(def);
    const at = (x: number, z: number) => weightsAt(s, (FLOOR_SPAN / 2 - x) / FLOOR_SPAN, (FLOOR_SPAN / 2 - z) / FLOOR_SPAN, []);
    const t = def.trails![0];
    const mid = at((t[0].x + t[1].x) / 2, (t[0].z + t[1].z) / 2);
    expect(mid[LAYERS.indexOf("path")]).toBeGreaterThan(0.8);
  });
});

describe("what grows on it", () => {
  const cell = (s: CoverSource) => layCell(s, 3, -2, 0.5, 1);

  it("is the same every time and stays in its cell", () => {
    const a = cell(source("grass"));
    expect(a.length).toBeGreaterThan(80);
    expect(cell(source("grass"))).toEqual(a);
    for (const it of a) {
      expect(it.x).toBeGreaterThanOrEqual(24);
      expect(it.x).toBeLessThan(32);
      expect(it.z).toBeGreaterThanOrEqual(-16);
      expect(it.z).toBeLessThan(-8);
    }
  });

  it("goes by the ground: rice in the padi, no grass on the path to speak of", () => {
    expect(cell(source("padi")).every((i) => i.kind === "padi")).toBe(true);
    expect(cell(source("path")).filter((i) => i.kind === "tuft").length).toBeLessThan(10);
  });

  it("keeps out of water and off what is built on", () => {
    expect(cell(source("grass", { wet: () => true }))).toHaveLength(0);
    const half = cell(source("grass", { blocked: () => [(x) => x < 28] }));
    expect(half.length).toBeGreaterThan(0);
    expect(half.every((i) => i.x >= 28)).toBe(true);
  });
});
