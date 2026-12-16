import { describe, expect, it } from "vitest";
import { PASAR_LIFE, PasarLifeView, layStalls } from "./pasarLife";
import { seeded } from "./folk";
import { kandarGeometry } from "./kandar";

const mid = { x: 0, z: 0 };
/** a road along z = 0 (kept 3 m clear) and a house at (30, 30) */
const ground = {
  free: (x: number, z: number, r: number) => Math.abs(z) > r + 3 && Math.hypot(x - 30, z - 30) > r + 6,
  ground: () => 1,
};

describe("the Pasar's street life", () => {
  it("lays out each tier's count, off the walks and out of the houses, apart from one another", () => {
    for (const t of ["low", "high"] as const) {
      const spots = layStalls(mid, PASAR_LIFE[t], ground, seeded(5));
      for (const k of ["tikar", "payung", "dapur"] as const) expect(spots.filter((s) => s.kind === k).length).toBe(PASAR_LIFE[t][k]);
      for (const s of spots) {
        const d = Math.hypot(s.x - mid.x, s.z - mid.z);
        expect(d).toBeGreaterThanOrEqual(PASAR_LIFE.inner - 0.01);
        expect(d).toBeLessThanOrEqual(PASAR_LIFE.outer + 0.01);
        expect(ground.free(s.x, s.z, PASAR_LIFE.room[s.kind])).toBe(true);
        for (const o of spots) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThanOrEqual(PASAR_LIFE.room[s.kind] + PASAR_LIFE.room[o.kind] - 0.01);
      }
    }
  });

  it("is the same every visit", () => {
    expect(layStalls(mid, PASAR_LIFE.high, ground, seeded(9))).toEqual(layStalls(mid, PASAR_LIFE.high, ground, seeded(9)));
  });

  it("keeps off sloping ground", () => {
    const steep = { free: () => true, ground: (x: number) => x * 2 };
    expect(layStalls(mid, PASAR_LIFE.low, steep, seeded(1))).toEqual([]);
  });

  it("draws in three calls, and puts the goods and smoke away after market hours", () => {
    const spots = layStalls(mid, PASAR_LIFE.high, ground, seeded(5));
    const v = new PasarLifeView(spots, () => 1, seeded(5));
    expect(v.root.children.length).toBe(3);
    v.update(10, 1, true);
    expect(v.root.children.every((c) => c.visible)).toBe(true);
    v.update(10, 0, true);
    expect(v.root.children.filter((c) => c.visible).length).toBe(1);
    v.update(10, 1, false);
    expect(v.root.visible).toBe(false);
    v.dispose();
  });

  it("the porters' pole is one geometry with its colours", () => {
    const g = kandarGeometry(1);
    expect(g.attributes.color.count).toBe(g.attributes.position.count);
    g.computeBoundingBox();
    // the baskets hang below the shoulder, the pole runs front to back
    expect(g.boundingBox!.min.y).toBeLessThan(-0.5);
    expect(g.boundingBox!.max.z - g.boundingBox!.min.z).toBeGreaterThan(1.5);
  });
});
