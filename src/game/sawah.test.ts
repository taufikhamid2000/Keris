import { describe, expect, it } from "vitest";
import { SAWAH, Sawah, atWork, fieldSpots, sawahWork } from "./sawah";
import { seeded } from "./folk";

/** rice to the east of x = 0, dry ground to the west */
const fields = { padi: (x: number) => (x > 0 ? 1 : 0), ground: () => 2 };
const NOON = 0.5;

describe("the rice fields", () => {
  it("plant in the wet season and harvest in the dry, as the fishing seasons go", () => {
    expect(sawahWork(0)).toBe("tuai");
    expect(sawahWork(1.5)).toBe("tanam");
  });

  it("are worked by day only", () => {
    expect(atWork(NOON)).toBe(true);
    expect(atWork(0.1)).toBe(false);
    expect(atWork(0.95)).toBe(false);
  });

  it("have their spots on the padi, the same every time", () => {
    const a = fieldSpots(fields, { x: 0, z: 0 }, 60);
    const b = fieldSpots(fields, { x: 0, z: 0 }, 60);
    expect(a.length).toBeGreaterThan(4);
    expect(a).toEqual(b);
    for (const s of a) expect(s.x).toBeGreaterThan(0);
  });

  it("puts the tier's count to work by day, bent to it, out of reach of the player", () => {
    const s = new Sawah(fields, seeded(1));
    const p = { x: 0, z: 0 };
    s.update(0.1, p, NOON, 0, SAWAH.count.low);
    expect(s.live.length).toBe(SAWAH.count.low);
    for (const q of s.live) {
      expect(fields.padi(q.x)).toBe(1);
      expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThanOrEqual(SAWAH.near);
      expect(q.pose).toBe("rukuk");
      expect(q.y).toBe(2);
    }
  });

  it("straighten up now and then and move along the row, staying in the field", () => {
    const s = new Sawah(fields, seeded(2));
    const p = { x: 0, z: 0 };
    s.update(0.1, p, NOON, 1, 6);
    const start = s.live.map((q) => ({ x: q.x, z: q.z }));
    const poses = new Set<string>();
    for (let i = 0; i < 600; i++) {
      s.update(0.1, p, NOON, 1, 6);
      for (const q of s.live) poses.add(q.pose ?? "");
    }
    expect(poses.has("idle")).toBe(true);
    expect(poses.has("rukuk")).toBe(true);
    expect(s.live.some((q, i) => Math.hypot(q.x - start[i].x, q.z - start[i].z) > 0.4)).toBe(true);
    for (const q of s.live) expect(fields.padi(q.x)).toBe(1);
  });

  it("go home after hours once out of sight, and are never set down in view near the player", () => {
    const s = new Sawah(fields, seeded(3));
    const p = { x: 0, z: 0 };
    s.update(0.1, p, NOON, 0, 6, () => false);
    for (const q of s.live) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThanOrEqual(SAWAH.hide);
    const n = s.live.length;
    s.update(0.1, p, 0.9, 0, 6, () => false);
    expect(s.live.length).toBe(n);
    s.update(0.1, p, 0.9, 0, 6, () => true);
    expect(s.live.length).toBe(0);
  });
});
