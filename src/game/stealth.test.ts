import { describe, expect, it, vi } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { stealth } from "./engine/stealth";
import type { Box } from "./logic";

const wall = { minX: -0.4, maxX: 0.4, minY: 0, maxY: 2.5, minZ: 0.6, maxZ: 0.8 };
const body = (x: number, z: number) => ({ x, y: 0, z, dead: true, carried: false });

function setup(boxes: Box[], ...guards: ReturnType<typeof body>[]): Game {
  return Object.assign(Object.create(stealth), {
    p: { x: 0, y: 0, z: 0 },
    guards,
    solid: new BoxIndex(boxes),
    carrying: null,
    feel: { kick: () => {} },
    toast: () => {},
  });
}

describe("picking up bodies", () => {
  it("offers no pickup through a wall and leaves the body where it is", () => {
    const blocked = body(0, 1.2);
    const game = setup([wall], blocked);
    expect(game.nearestBody()).toBeNull();
    game.tryCarry();
    expect(game.carrying).toBeNull();
    expect(blocked.carried).toBe(false);
  });

  it("picks the nearest reachable body even when one behind a wall is closer", () => {
    const blocked = body(0, 1.2);
    const reachable = body(1.5, 0);
    const game = setup([wall], blocked, reachable);
    game.tryCarry();
    expect(game.carrying).toBe(reachable);
    expect(reachable.carried).toBe(true);
    expect(blocked.carried).toBe(false);
  });

  it("still allows pickup across a low step", () => {
    const nearby = body(0, 1.2);
    const game = setup([{ ...wall, maxY: 0.25 }], nearby);
    expect(game.nearestBody()).toBe(nearby);
  });
});

describe("putting a body down", () => {
  /** the player at the origin, facing +z, with a body on the shoulder */
  const laden = (boxes: Box[], over: object = {}) => {
    const b = { ...body(0, 0), carried: true };
    const game: Game = Object.assign(setup(boxes, b), { p: { x: 0, y: 0, z: 0, yaw: 0 }, carrying: b, climb: null, leap: null, roll: null, mounted: false, level: { hides: [] }, chron: { add: vi.fn() }, wet: () => false, ...over });
    return { game, b };
  };

  it("lays it ahead on open ground", () => {
    const { game, b } = laden([]);
    game.tryCarry();
    expect(game.carrying).toBeNull();
    expect(b).toMatchObject({ x: 0, y: 0, z: 0.6, carried: false });
  });

  it("never puts it through a wall or into a crate, so it can be picked up again", () => {
    for (const maxY of [2.5, 0.8]) {
      const { game, b } = laden([{ minX: -2, maxX: 2, minY: 0, maxY, minZ: 0.45, maxZ: 0.53 }]);
      game.tryCarry();
      expect(b).toMatchObject({ x: 0, z: 0, carried: false });
      expect(game.nearestBody()).toBe(b);
    }
  });

  it("lays it on what is there: a step up, or the ground below a ledge, not in the air", () => {
    const step = laden([{ minX: -2, maxX: 2, minY: 0, maxY: 0.3, minZ: 0.3, maxZ: 3 }]);
    step.game.tryCarry();
    expect(step.b).toMatchObject({ z: 0.6, y: 0.3 });
    const roof = [{ minX: -3, maxX: 3, minY: 2.7, maxY: 3, minZ: -4, maxZ: 0.3 }];
    const ledge = laden(roof, { p: { x: 0, y: 3, z: 0, yaw: 0 } });
    ledge.game.tryCarry();
    expect(ledge.b).toMatchObject({ z: 0.6, y: 0 });
    // let go in a fall
    const fall = laden([], { p: { x: 0, y: 2, z: 0, yaw: 0 } });
    fall.game.tryCarry();
    expect(fall.b.y).toBe(0);
  });

  it("keeps it out of the water, at the player's feet", () => {
    const { game, b } = laden([], { wet: (_x: number, z: number) => z > 0.3 });
    game.tryCarry();
    expect(b).toMatchObject({ x: 0, z: 0 });
  });

  it("still hides it in cover straight ahead", () => {
    const { game, b } = laden([], { level: { hides: [{ x: 0, z: 1.2, r: 0.8 }] } });
    game.tryCarry();
    expect(b.z).toBeCloseTo(0.6);
    expect(game.chron.add).toHaveBeenCalledWith({ k: "hideBody" });
  });
});

describe("bodies and a dodge roll", () => {
  it("waits for the roll to end before picking one up", () => {
    const near = body(0, 1);
    const game: Game = Object.assign(setup([], near), { roll: { t: 0.1, dx: 0, dz: 1 } });
    game.tryCarry();
    expect(game.carrying).toBeNull();
    expect(near.carried).toBe(false);
    game.roll = null;
    game.tryCarry();
    expect(game.carrying).toBe(near);
  });
});

describe("takedowns during a dodge roll", () => {
  it.each([
    { kind: "ground", height: 0, air: false },
    { kind: "air", height: 3, air: true },
  ])("waits until the roll ends before allowing a $kind takedown", ({ height, air }) => {
    const guard = { x: 0, y: 0, z: 1.2, yaw: 0, brain: { state: "patrol" }, dead: false, stun: 0, stagger: 0 };
    const kill = vi.fn();
    const game: Game = Object.assign(setup([]), {
      p: { x: 0, y: height, z: 0, grounded: true, vy: 0 },
      guards: [guard],
      roll: { t: 0.1, dx: 0, dz: 1 },
      leap: null,
      mods: { airDrop: 7 },
      nearCharm: () => false,
      nearLoot: () => false,
      inSanctuary: () => false,
      killGuard: kill,
    });

    expect(game.takedownTarget()).toEqual({ guard: null, near: false, air: false });
    game.tryTakedown();
    expect(kill).not.toHaveBeenCalled();
    expect(game.leap).toBeNull();

    game.roll = null;
    expect(game.takedownTarget()).toMatchObject({ guard, air });
    game.tryTakedown();
    if (air) expect(game.leap?.guard).toBe(guard);
    else expect(kill).toHaveBeenCalledWith(guard, "silent");
  });
});
