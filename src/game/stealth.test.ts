import { describe, expect, it } from "vitest";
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
