import { describe, expect, it } from "vitest";
import { RIDERS, Riders } from "./riders";
import { road } from "./roads";
import { seeded } from "./folk";

const long = () => road([{ x: 0, z: 0 }, { x: 0, z: 400 }]);

describe("riders", () => {
  it("are set down on the road out of the way, and kept to the count", () => {
    const rd = new Riders([long()], seeded(4));
    for (let i = 0; i < 10; i++) rd.update(0.1, { x: 0, z: 200 }, 2, []);
    expect(rd.list.length).toBe(2);
    for (const r of rd.list) expect(Math.abs(r.x)).toBeLessThan(RIDERS.side + 0.01);
    rd.update(0.1, { x: 0, z: 200 }, 0, []);
    expect(rd.list.length).toBe(0);
  });

  it("keeps a faster rider behind the one ahead and brakes for a sudden obstruction", () => {
    const rd = new Riders([long()], seeded(9));
    const p = { x: 0, z: 200 };
    const rider = { id: 1, road: 0, s: 180, x: RIDERS.side, z: 180, yaw: 0, dir: 1 as const, pace: 5, speed: 5, look: 0 };
    const lead = { ...rider, id: 2, s: 186, z: 186, speed: 2, pace: 2 };
    rd.list = [rider, lead];
    for (let i = 0; i < 100; i++) {
      rd.update(0.1, p, 2, []);
      expect(lead.s - rider.s).toBeGreaterThan(2);
    }
    const stop = lead.s;
    rd.update(0.1, p, 2, [{ x: lead.x, z: lead.z + 1 }]);
    expect(lead.s).toBe(stop);
  });

  it("stop for someone standing in the road ahead, and ride on when they step off", () => {
    const rd = new Riders([long()], seeded(9));
    rd.update(0.1, { x: 0, z: 300 }, 1, []);
    const r = rd.list[0];
    expect(r).toBeTruthy();
    const ahead = { x: r.x, z: r.z + r.dir * 6 };
    for (let i = 0; i < 60; i++) rd.update(0.1, { x: 0, z: 300 }, 1, [ahead]);
    expect(r.speed).toBeLessThan(0.5);
    const gap = Math.abs(ahead.z - r.z);
    expect(gap).toBeGreaterThan(2);
    for (let i = 0; i < 40; i++) rd.update(0.1, { x: 0, z: 300 }, 1, [{ x: 30, z: 0 }]);
    expect(r.speed).toBeGreaterThan(2);
  });
});
