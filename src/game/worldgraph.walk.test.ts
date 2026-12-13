import { describe, expect, it } from "vitest";
import { gateColliders } from "./gate-test-fixtures";
import { blocksFootprint } from "./level";
import { EXITS } from "./worldgraph";

const all = Object.entries(EXITS).flatMap(([from, list]) => list.map((e) => [from, e] as const));

describe("real gates are walkable", () => {
  for (const [from, e] of all) {
    it(`${e.id}: footprint is clear in ${from}`, () => {
      expect(gateColliders(from).filter((b) => blocksFootprint(b, e.at))).toEqual([]);
    });
    it(`${e.id}: arrival point is clear in ${e.to}`, () => {
      const spot = { x: e.arrive.x, z: e.arrive.z, w: 1, d: 1 };
      expect(gateColliders(e.to).filter((b) => blocksFootprint(b, spot))).toEqual([]);
    });
  }
});
