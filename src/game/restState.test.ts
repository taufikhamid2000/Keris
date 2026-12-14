import { describe, expect, it } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { sky } from "./engine/sky";
import type { Box } from "./logic";

const ROOF: Box = { minX: -4, maxX: 4, minZ: -4, maxZ: 4, minY: 3, maxY: 3.3 };
const ROLL = { t: 0.2, dx: 0, dz: 1 };

/** the player on their feet on the open map, with nothing to stop them resting but what is given */
const player = (over: object = {}, solid: Box[] = []) => {
  const toasts: string[] = [];
  const g = Object.assign(Object.create(sky), {
    world: {},
    p: { x: 0, y: 0, z: 0, grounded: true, moving: false },
    swim: null,
    boat: null,
    horse: null,
    climb: null,
    leap: null,
    roll: null,
    carrying: null,
    guards: [],
    rest: null,
    lowCeiling: false,
    crouchToggle: true,
    solid: new BoxIndex(solid),
    toast: (m: string) => toasts.push(m),
    ...over,
  }) as Game;
  return { g, toasts };
};
const guard = (x: number, state = "patrol", dead = false) => ({ x, z: 0, dead, brain: { state } });

describe("sitting down to rest", () => {
  it("does not start in a roll, in the open or under a roof, but does once it is over", () => {
    for (const [solid, sleep] of [[[], false], [[ROOF], true]] as const) {
      const { g, toasts } = player({ roll: ROLL }, [...solid]);
      expect(g.restBar()).toBe("busy");
      g.tryRest();
      expect(g.rest).toBeNull();
      expect(toasts).toEqual([]);
      expect(g.roll).toBe(ROLL);
      expect(g.crouchToggle).toBe(true);
      g.roll = null;
      expect(g.restBar()).toBeNull();
      g.tryRest();
      expect(g.rest).toMatchObject({ sleep, t: 0, slept: false });
      expect(toasts).toHaveLength(1);
      expect(toasts[0]).toContain(sleep ? "play.toast.sleep" : "play.toast.rest");
    }
  });

  it("is refused near a guard, and says so, but not in a roll", () => {
    const near = player({ guards: [guard(5)] });
    expect(near.g.restBar()).toBe("unsafe");
    near.g.tryRest();
    expect(near.g.rest).toBeNull();
    expect(near.toasts[0]).toContain("play.toast.restUnsafe");
    const rolling = player({ guards: [guard(5)], roll: ROLL });
    rolling.g.tryRest();
    expect(rolling.g.rest).toBeNull();
    expect(rolling.toasts).toEqual([]);
    expect(player({ guards: [guard(5, "patrol", true)] }).g.restBar()).toBeNull();
  });

  it("is still barred by everything else that keeps the player busy", () => {
    for (const busy of ["swim", "boat", "horse", "climb", "leap", "carrying"]) expect(player({ [busy]: {} }).g.restBar(), busy).toBe("busy");
    expect(player({ world: null }).g.restBar()).toBe("busy");
    expect(player({ p: { x: 0, y: 1, z: 0, grounded: false } }).g.restBar()).toBe("busy");
  });

  it("ends when asked again, but a sleep runs its course", () => {
    const sat = player();
    sat.g.tryRest();
    sat.g.tryRest();
    expect(sat.g.rest).toBeNull();
    const slept = player({}, [ROOF]);
    slept.g.tryRest();
    slept.g.tryRest();
    expect(slept.g.rest?.sleep).toBe(true);
  });
});
