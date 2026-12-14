import { afterEach, describe, expect, it, vi } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { climbing } from "./engine/climbing";
import { combat } from "./engine/combat";
import { input } from "./engine/input";
import { loop } from "./engine/loop";
import { newStamina } from "./stamina";
import { sky } from "./engine/sky";
import { Held } from "./context";

/** every key the game acts on in play, but the four that move */
const ACTIONS = ["KeyT", "KeyZ", "KeyG", "KeyH", "KeyB", "KeyE", "Mouse0", "KeyR", "Mouse2", "KeyX", "KeyQ", "Tab", "Digit1", "Digit2", "ToolPrev", "ToolNext", "KeyF", "KeyV", "KeyC", "Space"];
/** what those keys start, all of it watched here */
const STARTS = ["tryTalk", "fishKey", "callMount", "switchWeapon", "tryTakedown", "tryParry", "useTool", "pickTool", "tryCarry"] as const;

/**
 * The player indoors, facing a low wall within reach. The controls, the frame, the roll, the climb and the rest are the
 * engine's own; everything else a frame does is left out.
 */
function indoors(sleep: boolean | null) {
  const started: string[] = [];
  const solid = [{ minX: -3, maxX: 3, minZ: 0.9, maxZ: 5, minY: 0, maxY: 1.5 }];
  const own: Record<string | symbol, unknown> = {
    ...climbing,
    ...input,
    tryRoll: combat.tryRoll,
    tryRest: sky.tryRest,
    stepRest: sky.stepRest,
    applyBounds: () => undefined,
    mudGround: (_x: number, _z: number, g: number) => g,
    buildHud: () => ({ use: [] }),
    level: { colliders: [], hides: [], exit: { x: 99, z: 99 } },
    solid: new BoxIndex(solid),
    def: { id: "test" },
    run: { time: 0 },
    mods: { noise: 1 },
    keys: new Set<string>(),
    touchMove: { x: 0, y: 0, run: false },
    padMove: { x: 0, y: 0, run: false },
    padPrev: [],
    padHeld: new Held(),
    padBinds: {},
    padTool: null,
    padSens: 1,
    lookSens: 1,
    deadzone: 0.15,
    camYaw: 0,
    camPitch: 0.3,
    p: { x: 0, y: 0, z: 0, yaw: 0, vy: 0, grounded: true, moving: false, running: false }, tenaga: newStamina(),
    horses: [],
    moveDir: { x: 0, z: 1 },
    pantun: { choosing: null, update() {} },
    ghaib: { step: (_dt: number, on: boolean) => ({ open: on, say: "" }), speedMul: () => 1 },
    chron: { tick() {} },
    dalang: { tick() {} },
    feel: { kick() {} },
    weather: { skip() {} },
    cb: { onHud() {} },
    guards: [],
    rest: sleep === null ? null : { sleep, t: 0, slept: false, heal: 0 },
    dayT: 100,
    hurtT: 99,
    hp: 3,
    maxHp: 3,
    phase: "playing",
    eagle: false,
    crouchToggle: false,
    detected: false,
    pause: () => void (own.phase = "paused"),
  };
  for (const k of ["chat", "world", "boat", "horse", "swim", "kuncian", "leap", "climb", "roll", "carrying", "swing", "charge", "gest", "gateNow", "pendingTravel", "mounted", "crouched", "objective", "wheel"]) own[k] = null;
  for (const k of ["toastT", "knifeCd", "hudTimer", "gateCd", "gateFade", "gateDwell", "rollCd", "time"]) own[k] = 0;
  for (const k of STARTS) own[k] = () => void started.push(k);
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => undefined) }) as unknown as Game;
  const frames = (secs: number) => {
    for (let t = 0; t < secs; t += 1 / 60) loop.update.call(g, 1 / 60);
  };
  const still = () => {
    expect([g.p.x, g.p.z, g.p.yaw, g.p.moving, g.p.running]).toEqual([0, 0, 0, false, false]);
    expect([g.climb, g.roll, g.wheel, g.eagle, g.crouchToggle, started]).toEqual([null, null, null, false, false, []]);
  };
  return { g, started, frames, still };
}

/** a controller with these buttons down and its left stick here */
const pad = (down: number[], x = 0, y = 0) => {
  const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), touched: false, value: down.includes(i) ? 1 : 0 }));
  vi.stubGlobal("navigator", { getGamepads: () => [{ connected: true, id: "Xbox", index: 0, mapping: "standard", buttons, axes: [x, y, 0, 0], timestamp: 1 }] });
};
afterEach(() => vi.unstubAllGlobals());

describe("asleep", () => {
  it("no key, or touch button, starts anything", () => {
    for (const code of ACTIONS) {
      const { g, frames, still } = indoors(true);
      g.pressKey(code);
      frames(0.2);
      still();
      expect(g.rest?.sleep, code).toBe(true);
      g.releaseKey(code);
      still();
    }
  });

  it("the player does not stir for the keys, the touch stick or a controller's, with Jump held or not", () => {
    for (const how of ["keys", "touch", "pad"]) {
      const { g, frames, still } = indoors(true);
      g.pressKey("Space");
      g.pressKey("ShiftLeft");
      if (how === "keys") g.pressKey("KeyW");
      if (how === "touch") g.setTouchMove(0.4, 1, true);
      if (how === "pad") g.padMove = { x: 0.4, y: 1, run: true };
      frames(1.5);
      still();
      expect(g.rest?.sleep, how).toBe(true);
    }
  });

  it("no controller button or stick starts anything, but Start still pauses", () => {
    for (let i = 0; i < 17; i++) {
      if (i === 9) continue;
      const { g, frames, still } = indoors(true);
      pad([i], 0, -1);
      g.pollPad(1 / 60);
      frames(0.2);
      still();
      pad([]);
      g.pollPad(1 / 60);
      still();
    }
    const { g } = indoors(true);
    pad([9]);
    g.pollPad(1 / 60);
    expect(g.phase).toBe("paused");
  });

  it("the controls come back on waking, a direction still held with them", () => {
    const { g, frames } = indoors(true);
    g.pressKey("KeyS");
    frames(2.3);
    expect(g.p.z).toBe(0);
    frames(0.5);
    expect(g.rest).toBeNull();
    expect(g.p.z).toBeLessThan(-0.5);
    g.releaseKey("KeyS");
    frames(0.1);
    expect(g.p.moving).toBe(false);
    g.pressKey("KeyX");
    expect(g.roll).not.toBeNull();
  });
});

describe("sitting out, and up and about", () => {
  it("any key or a step still ends a rest, and does what it does", () => {
    const { g } = indoors(false);
    g.pressKey("KeyX");
    expect(g.rest).toBeNull();
    expect(g.roll).not.toBeNull();
    const moved = indoors(false);
    moved.g.setTouchMove(0, -1, false);
    moved.frames(0.1);
    expect(moved.g.rest).toBeNull();
    expect(moved.g.p.z).toBeLessThan(0);
    const again = indoors(false);
    again.g.pressKey("KeyZ");
    expect(again.g.rest).toBeNull();
  });

  it("the same keys do start things when awake", () => {
    const { g, started } = indoors(null);
    for (const code of ["KeyT", "KeyE", "KeyR", "KeyQ", "KeyF", "KeyH", "KeyB", "Digit1"]) g.pressKey(code);
    expect(started).toEqual(["tryTalk", "tryTakedown", "tryParry", "useTool", "tryCarry", "callMount", "switchWeapon", "pickTool"]);
    g.pressKey("Space");
    expect(g.climb).not.toBeNull();
  });
});
