import { describe, expect, it } from "vitest";
import { BoxIndex } from "./boxIndex";
import { CROUCH_H, PLAYER_R, floorUnder, pushOut } from "./body";
import { climbing } from "./engine/climbing";
import { SWIM } from "./engine/shared";
import { newStamina } from "./stamina";
import type { Game } from "./engine";
import type { Box } from "./logic";

const box = (minX: number, maxX: number, minZ: number, maxZ: number, minY: number, maxY: number): Box => ({ minX, maxX, minZ, maxZ, minY, maxY });

/** the ledge found by a player at the origin (or `at`), facing +z unless turned */
const find = (boxes: Box[], at: { x?: number; y?: number; z?: number; yaw?: number } = {}, rise = 3.7) => {
  const g = { climb: null, p: { x: 0, y: 0, z: 0, yaw: 0, ...at }, solid: new BoxIndex(boxes) };
  return climbing.findClimb.call(Object.assign(Object.create(climbing), g) as Game, rise);
};

/** where they land, the body must fit as it is and have the ledge underfoot */
const settles = (t: { x: number; y: number; z: number }, boxes: Box[]) => {
  const q = { x: t.x, z: t.z };
  pushOut(q, PLAYER_R, boxes, t.y, CROUCH_H);
  expect(Math.hypot(q.x - t.x, q.z - t.z)).toBeLessThan(0.01);
  expect(floorUnder(t.x, t.z, t.y, boxes, 0)).toBeCloseTo(t.y, 5);
};

describe("climbing onto a ledge", () => {
  it("lands a wide ledge where it always has", () => {
    const t = find([box(-3, 3, 0.5, 4, 0, 1.5)])!;
    expect(t.x).toBeCloseTo(0);
    expect(t.y).toBe(1.5);
    expect(t.z).toBeCloseTo(PLAYER_R + 0.95);
  });

  it("lands on a narrow top, not beside it, from every side", () => {
    for (const w of [0.08, 0.3, 0.5, 0.8])
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.6]) {
        const c = { x: Math.sin(yaw) * 0.9, z: Math.cos(yaw) * 0.9 };
        const wall = [box(c.x - w / 2, c.x + w / 2, c.z - w / 2, c.z + w / 2, 0, 1.2)];
        const t = find(wall, { yaw });
        expect(t, `${w} at ${yaw}`).not.toBeNull();
        expect(t!.x).toBeCloseTo(c.x);
        expect(t!.z).toBeCloseTo(c.z);
        settles(t!, wall);
      }
  });

  it("does not land where something overhead leaves no room to crouch", () => {
    const crate = box(-2, 2, 0.5, 3, 0, 1.2);
    expect(find([crate, box(-2, 2, 0.5, 3, 2.0, 5)])).toBeNull();
    // room to crouch is room enough
    expect(find([crate, box(-2, 2, 0.5, 3, 2.3, 5)])?.y).toBe(1.2);
  });

  it("passes over a blocked sill for the clear top above it", () => {
    const boxes = [box(-2, 2, 0.7, 1.1, 0, 1.0), box(-2, 2, 0.7, 1.1, 1.7, 2.6)];
    const t = find(boxes)!;
    expect(t.y).toBe(2.6);
    settles(t, boxes);
  });

  it("keeps clear of a wall at the back of a shallow ledge", () => {
    const boxes = [box(-2, 2, 0.5, 1.1, 0, 1.0), box(-2, 2, 1.1, 1.3, 0, 6)];
    const t = find(boxes)!;
    expect(t.y).toBe(1.0);
    settles(t, boxes);
  });

  it("does not pass through a wall to the ledge behind it", () => {
    expect(find([box(-3, 3, 0.45, 0.55, 0, 6), box(-3, 3, 0.6, 3, 0, 1.2)])).toBeNull();
  });

  it("does not rise through the floor overhead onto the next board of it", () => {
    const floor = [-1, 0, 1, 2].map((i) => box(-2, 2, i * 0.5, i * 0.5 + 0.5, 1.5, 1.8));
    expect(find(floor)).toBeNull();
  });

  it("still vaults out from under the edge of a roof", () => {
    expect(find([box(-2, 2, 0.5, 3, 0, 0.9), box(-2, 2, -3, 0.2, 1.75, 4)])?.y).toBe(0.9);
  });

  it("still climbs out of the water onto a jetty", () => {
    const jetty = [box(-2, 2, 0.5, 4, -4, 0.6)];
    const t = find(jetty, { y: -1 }, SWIM.climbRise)!;
    expect(t.y).toBe(0.6);
    settles(t, jetty);
  });

  it("finds the ledge's edge for the hands, short of the landing", () => {
    const g = Object.assign(Object.create(climbing), { tenaga: newStamina(), climb: null, p: { x: 0, y: 0, z: 0, yaw: 0, vy: 0 }, solid: new BoxIndex([box(-3, 3, 0.6, 4, 0, 1.5)]) }) as Game;
    expect(climbing.tryClimb.call(g)).toBe(true);
    expect(g.climb!.lip).toBeCloseTo(0.6);
    expect(g.climb!.to.z).toBeCloseTo(PLAYER_R + 0.95);
    expect(g.climb!.dur).toBeCloseTo(0.35 + 1.5 * 0.13);
  });
});

describe("Space during a roll", () => {
  const wall = box(-3, 3, 0.6, 4, 0, 1.5);
  const player = (boxes: Box[], over: object = {}) =>
    Object.assign(Object.create(climbing), { tenaga: newStamina(), climb: null, leap: null, swim: null, mounted: false, roll: { t: 0.2, dx: 0, dz: 1 }, p: { x: 0, y: 0, z: 0, yaw: 0, vy: 0, grounded: true }, solid: new BoxIndex(boxes), ...over }) as Game;

  it("pressed, starts neither a climb nor a jump", () => {
    for (const boxes of [[wall], []]) {
      const g = player(boxes);
      climbing.tryJumpOrClimb.call(g);
      expect(g.climb).toBeNull();
      expect(g.p.vy).toBe(0);
      expect(g.p.grounded).toBe(true);
      expect(g.roll).not.toBeNull();
    }
  });

  it("held, waits for the roll to end and then climbs", () => {
    const g = player([wall]);
    // what loop.ts asks each frame it is held
    expect(climbing.tryClimb.call(g)).toBe(false);
    expect(g.climb).toBeNull();
    g.roll = null;
    expect(climbing.tryClimb.call(g)).toBe(true);
    expect(g.climb).not.toBeNull();
  });

  it("jumps, climbs and catches a ledge from the air as before once it is over", () => {
    const jump = player([], { roll: null });
    climbing.tryJumpOrClimb.call(jump);
    expect(jump.p.vy).toBe(7.2);
    expect(jump.p.grounded).toBe(false);
    const up = player([wall], { roll: null });
    climbing.tryJumpOrClimb.call(up);
    expect(up.climb?.to.y).toBe(1.5);
    const air = player([wall], { roll: null, p: { x: 0, y: 0.5, z: 0, yaw: 0, vy: -3, grounded: false } });
    climbing.tryJumpOrClimb.call(air);
    expect(air.climb?.to.y).toBe(1.5);
  });

  it("still climbs out of the water", () => {
    const g = player([box(-2, 2, 0.5, 4, -4, 0.6)], { roll: null, swim: { under: false, breath: 8, gasp: 0 }, mounted: true, swimReach: SWIM.climbRise, p: { x: 0, y: -1, z: 0, yaw: 0, vy: 0, grounded: true } });
    climbing.tryJumpOrClimb.call(g);
    expect(g.climb?.to.y).toBe(0.6);
    expect(g.swim).toBeNull();
  });
});
