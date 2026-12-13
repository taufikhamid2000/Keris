import { describe, expect, it } from "vitest";
import { buildGateLevel, gateColliders } from "./gate-test-fixtures";
import { blocksFootprint, disposeLevel, gateParts, gateStyle } from "./level";
import { EXITS, type ExitDef } from "./worldgraph";

const gate = (id: string, to: string, at: ExitDef["at"]): ExitDef => ({ id, at, to, arrive: { x: 0, z: 0, rotY: 0 }, label: "Pintu" });

describe("gate markers", () => {
  it("leaves body height free over the footprint (only a high lintel crosses it)", () => {
    const e = gate("g", "kampung", { x: 10, z: -4, w: 4, d: 2 });
    for (const p of gateParts(e)) {
      if (p.shape !== "box" || p.sy < 0.2) continue;
      const over = Math.abs(p.x - 10) < 2 + p.sx / 2 - 0.01 && Math.abs(p.z + 4) < 1 + p.sz / 2 - 0.01;
      const inside = Math.abs(p.x - 10) < 2 - p.sx / 2 + 0.01 && Math.abs(p.z + 4) < 1 - p.sz / 2 + 0.01;
      if (inside && over) expect(p.y - p.sy / 2).toBeGreaterThan(2.2);
    }
  });
  it("styles by destination", () => {
    expect(gateStyle("gualanun")).toBe("gua");
    expect(gateStyle("kota")).toBe("kota");
    expect(gateStyle("jungle")).toBe("pintu");
  });
  it("adds meshes but no colliders over the footprint", ({ onTestFinished }) => {
    const at = { x: 0, z: -12, w: 3, d: 2 };
    const original = EXITS.harbour;
    onTestFinished(() => { EXITS.harbour = original; });
    EXITS.harbour = [];
    const before = buildGateLevel("harbour");
    onTestFinished(() => disposeLevel(before));
    EXITS.harbour = [gate("h-test", "kampung", at)];
    const after = buildGateLevel("harbour");
    onTestFinished(() => disposeLevel(after));
    expect(after.colliders.length).toBe(before.colliders.length);
    expect(after.colliders.some((b) => blocksFootprint(b, at))).toBe(false);
    let n = 0;
    after.root.traverse(() => n++);
    let m = 0;
    before.root.traverse(() => m++);
    expect(n).toBeGreaterThan(m);
  });
});

// the places where the world-graph gates will stand must be walkable ground in every map
const SPOTS: [string, string, ExitDef["at"]][] = [
  ["masjid", "alley gate by the start", { x: -31.5, z: 29.8, w: 2.4, d: 3.6 }],
  ["gualanun", "glade mouth, south end of the cleft", { x: 66.25, z: 4, w: 6, d: 2.2 }],
  ["penjara", "yard corner by the start", { x: -103.4, z: -17.5, w: 3.4, d: 1.8 }],
  ["penjara", "drain landing over the river", { x: -81.25, z: 30.9, w: 2.5, d: 1.5 }],
  ["kota", "beach below the sea wall", { x: 0, z: 301.6, w: 7, d: 2.4 }],
  ["kota", "sally port in the west wall", { x: -29.5, z: 320, w: 3, d: 2 }],
];
describe("gate spots are walkable", () => {
  for (const [id, name, at] of SPOTS)
    it(`${id}: ${name}`, () => {
      expect(gateColliders(id).filter((b) => blocksFootprint(b, at))).toEqual([]);
    });
});
