import { describe, expect, it } from "vitest";
import { STOPS, STOP_KNOWN, TRAVEL, cleanStops, fare, hoursFor, reached } from "./travel";
import { defaultSave, sanitize } from "./save";

describe("travel", () => {
  it("has the land's named places and the Istana, each once", () => {
    const ids = STOPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("market");
    expect(ids).toContain("istana");
    expect(ids).not.toContain("strait_of_melaka");
  });

  it("charges by the distance, at least the least fare, and takes hours", () => {
    expect(fare({ x: 0, z: 0 }, { x: 10, z: 0 })).toBe(TRAVEL.min);
    expect(fare({ x: 0, z: 0 }, { x: 3000, z: 0 })).toBe(9);
    expect(hoursFor({ x: 0, z: 0 }, { x: 5760, z: 0 })).toBeCloseTo(1, 5);
  });

  it("a stop is known once the player has been near it", () => {
    const s = STOPS[0];
    expect(reached({ x: s.at.x + STOP_KNOWN - 5, z: s.at.z }, [])).toContain(s.id);
    expect(reached({ x: s.at.x + STOP_KNOWN + 5, z: s.at.z }, [])).not.toContain(s.id);
    expect(reached(s.at, [s.id])).not.toContain(s.id);
  });

  it("the save keeps real stops only", () => {
    expect(cleanStops(["market", "bogus", "market", 4])).toEqual(["market"]);
    expect(sanitize({ ...defaultSave(), stops: ["istana", "x"] }).stops).toEqual(["istana"]);
  });
});
