import { describe, expect, it } from "vitest";
import { loadView, sameLoad, type LoadCounts } from "./loadProgress";

const start: LoadCounts = { files: [0, 5], ground: false, near: [0, 0], assets: [0, 0], people: [0, 11], failed: false };

describe("map loading progress", () => {
  it("starts at nothing, not playable", () => {
    expect(loadView(start)).toMatchObject({ stage: "ground", ready: 0, all: 0, playable: false, done: false });
  });

  it("goes through its stages and lets the player walk before the far places are in", () => {
    const files: LoadCounts = { ...start, files: [5, 5] };
    expect(loadView(files).stage).toBe("shape");
    const ground: LoadCounts = { ...files, ground: true, near: [3, 20], assets: [3, 90] };
    expect(loadView(ground).stage).toBe("town");
    const town: LoadCounts = { ...ground, near: [20, 20], assets: [21, 90] };
    expect(loadView(town)).toMatchObject({ stage: "people", playable: false });
    const walk: LoadCounts = { ...town, people: [11, 11] };
    expect(loadView(walk)).toMatchObject({ stage: "far", ready: 100, playable: true, done: false });
    expect(loadView(walk).all).toBeLessThan(100);
    expect(loadView({ ...walk, assets: [90, 90] })).toMatchObject({ stage: "done", all: 100, done: true });
  });

  it("only moves forward", () => {
    let last = 0;
    for (let i = 0; i <= 20; i++) {
      const v = loadView({ files: [5, 5], ground: true, near: [i, 20], assets: [i, 90], people: [0, 11], failed: false });
      expect(v.ready).toBeGreaterThanOrEqual(last);
      last = v.ready;
    }
  });

  it("tells when nothing on screen would change", () => {
    expect(sameLoad(loadView(start), loadView(start))).toBe(true);
    expect(sameLoad(loadView(start), loadView({ ...start, files: [1, 5] }))).toBe(false);
    expect(sameLoad(null, loadView(start))).toBe(false);
  });
});
