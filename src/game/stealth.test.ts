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
