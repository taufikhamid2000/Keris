import { describe, expect, it } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { climbing } from "./engine/climbing";
import { loop } from "./engine/loop";
import { newStamina } from "./stamina";
import { ROLL, SWIM } from "./engine/shared";
import { water } from "./engine/water";
import type { Box } from "./logic";

const box = (minX: number, maxX: number, minZ: number, maxZ: number, minY: number, maxY: number): Box => ({ minX, maxX, minZ, maxZ, minY, maxY });
/** a pier's side 1.5 m up, one stride out from the water's edge at z = 0 */
const PIER = box(-3, 3, 0.9, 5, -4, 1.5);

/**
 * The player at (0, z) facing and walking +z with the keys held, on ground that gives way to water past z = `shore`. The
 * frame, the climbing and the swimming are the engine's own; everything else a frame does is left out.
 */
function play(over: { z?: number; shore?: number; solid?: Box[]; keys?: string[]; roll?: object | null } = {}) {
  const solid = over.solid ?? [PIER];
  const shore = over.shore ?? 0;
  const keys = new Set(over.keys ?? ["KeyW", "Space"]);
  const own: Record<string | symbol, unknown> = {
    ...climbing,
    swimMove: water.swimMove,
    enterWater: water.enterWater,
    intoWater: (_x: number, z: number) => z > shore,
    tideWet: (_x: number, z: number) => z > shore,
    inSea: () => false,
    waterY: () => 0,
    mudGround: (_x: number, z: number, g: number) => (z > shore ? Math.min(g, -4) : g),
    swimReach: SWIM.climbRise,
    level: { colliders: solid, hides: [], bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, exit: { x: 99, z: 99 } },
    solid: new BoxIndex(solid),
    def: { id: "test" },
    run: { time: 0 },
    mods: { breath: 1, noise: 1 },
    keys,
    touchMove: { x: 0, y: 0 },
    padMove: { x: 0, y: 0 },
    camYaw: 0,
    p: { x: 0, y: 0, z: over.z ?? -0.02, yaw: 0, vy: 0, grounded: true, moving: false, running: false }, tenaga: newStamina(),
    horses: [],
    pantun: { choosing: null, update() {} },
    ghaib: { step: () => ({ open: false, say: "" }), speedMul: () => 1 },
    chron: { tick() {} },
    dalang: { tick() {} },
    feel: { kick() {} },
    cb: { onHud() {} },
    guards: [],
    roll: over.roll ?? null,
    rollCd: 0,
    hp: 3,
    phase: "playing",
  };
  for (const k of ["chat", "world", "boat", "horse", "swim", "kuncian", "leap", "climb", "carrying", "swing", "charge", "gest", "gateNow", "pendingTravel", "rest", "mounted", "crouched", "eagle", "detected", "objective"]) own[k] = null;
  for (const k of ["toastT", "knifeCd", "hudTimer", "gateCd", "gateFade", "gateDwell"]) own[k] = 0;
  // whatever else the frame calls does nothing
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => undefined) }) as unknown as Game;
  return { g, keys, frame: (dt = 1 / 60) => loop.update.call(g, dt) };
}

describe("Jump held on the way into the water", () => {
  it("starts the swim and no climb in the same frame", () => {
    const { g, frame } = play();
    frame();
    expect(g.swim).not.toBeNull();
    expect(g.climb).toBeNull();
  });

  it("starts none as the swim goes on either, until it is pressed", () => {
    const { g, frame } = play();
    for (let i = 0; i < 30; i++) frame();
    expect(g.swim).not.toBeNull();
    expect(g.climb).toBeNull();
    g.tryJumpOrClimb();
    expect(g.climb?.to.y).toBe(1.5);
    expect(g.swim).toBeNull();
  });

  it("still climbs a wall on land while held, and not while it is not", () => {
    const held = play({ shore: 50 });
    held.frame();
    expect(held.g.climb?.to.y).toBe(1.5);
    const loose = play({ shore: 50, keys: ["KeyW"] });
    loose.frame();
    expect(loose.g.climb).toBeNull();
  });

  it("waits for a roll to end: on land it then climbs, over water it then swims", () => {
    for (const [shore, swims] of [[50, false], [-5, true]] as const) {
      const { g, frame } = play({ shore, z: -0.3, roll: { t: ROLL.dur - 0.05, dx: 0, dz: 0 } });
      frame();
      expect([g.climb, g.swim]).toEqual([null, null]);
      for (let i = 0; i < 4 && g.roll; i++) frame();
      expect(g.roll).toBeNull();
      expect(!!g.swim).toBe(swims);
      expect(!!g.climb).toBe(!swims);
    }
  });
});
