import { describe, expect, it } from "vitest";
import { Boatmen, BOATMEN } from "./boatmen";
import { seeded } from "./folk";

/** a straight river: open water for |z| < 12, banks beyond, running east-west for 600 m, with a jetty across at x = 250 */
const river = (x: number, z: number) => Math.abs(z) < 12 && Math.abs(x) < 300;
const bank = (x: number, z: number, yaw: number) => [-2, 0, 2].every((t) => river(x + Math.sin(yaw) * t, z + Math.cos(yaw) * t));

describe("Boatmen", () => {
  it("keeps the wanted number on the water round the player, and never sets one on land", () => {
    const b = new Boatmen(bank, seeded(5));
    for (let i = 0; i < 40; i++) b.update(0.5, { x: 0, z: 0 }, 3, [{ x: 0, z: 0 }]);
    expect(b.list.length).toBe(3);
    for (const m of b.list) expect(river(m.x, m.z)).toBe(true);
  });

  it("stays on the water for minutes of paddling (feels for the banks and turns)", () => {
    const b = new Boatmen(bank, seeded(9));
    for (let i = 0; i < 1500; i++) {
      b.update(0.2, { x: 0, z: 0 }, 4, [{ x: 0, z: 0 }]);
      for (const m of b.list) expect(river(m.x, m.z)).toBe(true);
    }
    // they do move
    expect(b.list.some((m) => m.speed > 0.3)).toBe(true);
  });

  it("is taken off once far from the player", () => {
    const b = new Boatmen(bank, seeded(3));
    for (let i = 0; i < 20; i++) b.update(0.5, { x: 0, z: 0 }, 2, []);
    expect(b.list.length).toBe(2);
    b.update(0.5, { x: 5000, z: 5000 }, 0, []);
    expect(b.list.length).toBe(0);
  });

  it("stops short of a sampan in its lane", () => {
    const b = new Boatmen(bank, seeded(1));
    b.list.push({ id: 99, kind: "nelayan", hold: 0, x: 0, z: 0, yaw: Math.PI / 2, pace: 2, speed: 2, goal: { x: 100, z: 0 }, clock: 30, stuck: 0 });
    const block = { x: 6, z: 0 };
    for (let i = 0; i < 60; i++) b.update(0.1, { x: 0, z: 30 }, 1, [block]);
    const m = b.list.find((o) => o.id === 99)!;
    expect(m.x).toBeLessThan(block.x - BOATMEN.stop + 0.6);
    expect(m.speed).toBeLessThan(0.3);
  });

  it("lies still while the player talks to him", () => {
    const b = new Boatmen(bank, seeded(2));
    b.list.push({ id: 7, kind: "tambang", hold: 0, x: 0, z: 0, yaw: Math.PI / 2, pace: 2, speed: 2, goal: { x: 100, z: 0 }, clock: 30, stuck: 0 });
    for (let i = 0; i < 20; i++) {
      b.list[0].hold = 1.5;
      b.update(0.1, { x: 0, z: 30 }, 1, []);
    }
    expect(b.list[0].speed).toBe(0);
    expect(b.list[0].x).toBeLessThan(5);
  });

  it("makes all three kinds, in a mix", () => {
    const b = new Boatmen(bank, seeded(11));
    const kinds = new Set<string>();
    for (let i = 0; i < 400; i++) {
      b.update(0.5, { x: 0, z: 0 }, 4, []);
      for (const m of b.list) kinds.add(m.kind);
      // push them out of range now and then so new ones are set down
      if (i % 20 === 0) b.list = [];
    }
    expect([...kinds].sort()).toEqual(["nelayan", "saudagar", "tambang"]);
  });
});
