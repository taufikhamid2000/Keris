import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { BoxIndex } from "./boxIndex";
import { gateColliders } from "./gate-test-fixtures";
import { LEVELS } from "./levels";
import type { Game } from "./engine";
import { climbing } from "./engine/climbing";
import { combat } from "./engine/combat";
import { horses } from "./engine/horses";
import { loop } from "./engine/loop";
import { GAJAH_RIDE, HORSE, type Horse } from "./engine/shared";
import { detectionRate, noiseRadius } from "./logic";
import { BLOWN_CLIMB, COST, TENAGA, newStamina, spend, stepStamina } from "./stamina";

const DT = 1 / 60;

describe("stamina", () => {
  const K = TENAGA.kaki;
  const run = (s = newStamina()) => {
    const step = (secs: number, held: boolean, going = held) => {
      let on = false;
      for (let t = 0; t < secs - 1e-9; t += DT) on = stepStamina(s, K, held, going, DT);
      return on;
    };
    const twice = () => {
      step(0.1, true);
      step(0.1, false);
      return step(DT, true);
    };
    return { s, step, twice };
  };

  it("a held button only runs, and costs nothing; pressed twice and held, it sprints", () => {
    const { s, step, twice } = run();
    expect(step(20, true)).toBe(false);
    expect(s.left).toBe(1);
    step(1, false);
    expect(step(1, true)).toBe(false);
    step(1, false);
    expect(twice()).toBe(true);
    expect(step(1, true)).toBe(true);
    expect(step(DT, false)).toBe(false);
  });

  it("a thumb trembling at the stick's edge does not sprint", () => {
    const { step } = run();
    step(0.5, true);
    step(DT, false);
    expect(step(0.5, true)).toBe(false);
  });

  /** held, let go for this many frames, and held again, at this many frames a second: does it sprint */
  const tap = (fps: number, released: number) => {
    const s = newStamina();
    for (let i = 0; i < fps; i++) stepStamina(s, K, true, true, 1 / fps);
    for (let i = 0; i < released; i++) stepStamina(s, K, false, false, 1 / fps);
    return stepStamina(s, K, true, true, 1 / fps);
  };

  it("a double tap counts on a slow phone, where letting go is seen for one frame only", () => {
    expect(tap(20, 1)).toBe(true);
    expect(tap(20, 4)).toBe(true);
  });

  it("the same time let go asks for the same thing at any frame rate", () => {
    for (const fps of [20, 30, 60, 120]) {
      expect(tap(fps, fps * 0.1), `${fps} fps, 0.1 s`).toBe(true);
      expect(tap(fps, fps * 0.3), `${fps} fps, 0.3 s`).toBe(true);
      expect(tap(fps, fps * 0.4), `${fps} fps, 0.4 s`).toBe(false);
    }
    // too short to be meant
    expect([tap(30, 1), tap(60, 1), tap(60, 2), tap(120, 4)]).toEqual([false, false, false, false]);
  });

  it("lasts its time, then he is blown until some is back, and must ask again", () => {
    const { s, step, twice } = run();
    twice();
    expect(step(K.last - 0.1, true)).toBe(true);
    expect(step(0.2, true)).toBe(false);
    expect(s.blown).toBe(true);
    step(0.2, false);
    expect(twice()).toBe(false);
    step(K.wait + K.rest * K.again, false);
    expect(s.blown).toBe(false);
    expect(twice()).toBe(true);
  });

  it("comes back sooner at rest than at a run", () => {
    const [a, b] = [run({ ...newStamina(), left: 0.2 }), run({ ...newStamina(), left: 0.2 })];
    a.step(2, false);
    b.step(2, true);
    expect(a.s.left).toBeGreaterThan(b.s.left);
    expect(b.s.left).toBeGreaterThan(0.2);
  });

  it("is louder and plainer to see than a run", () => {
    const r = { crouched: false, running: true };
    expect(noiseRadius({ ...r, sprinting: true }, true)).toBeGreaterThan(noiseRadius(r, true));
    expect(detectionRate(6, 16, { ...r, sprinting: true })).toBeGreaterThan(detectionRate(6, 16, r));
  });
});

/** the player on open ground heading +z, the frame the engine's own; everything else a frame does is left out */
function open(over: object = {}) {
  const keys = new Set<string>(["KeyW"]);
  const own: Record<string | symbol, unknown> = {
    ride: horses.ride,
    applyBounds: () => undefined,
    mudGround: (_x: number, _z: number, g: number) => g,
    level: { colliders: [], hides: [], exit: { x: 999, z: 999 }, bounds: { minX: -999, maxX: 999, minZ: -999, maxZ: 999, jettyZ: -999, jettyHalf: 5 } },
    solid: new BoxIndex([]),
    def: { id: "test" },
    run: { time: 0 },
    mods: { noise: 1 },
    keys,
    touchMove: { x: 0, y: 0, run: false },
    padMove: { x: 0, y: 0, run: false },
    camYaw: 0,
    p: { x: 0, y: 0, z: 0, yaw: 0, vy: 0, grounded: true, moving: false, running: false },
    tenaga: newStamina(),
    horses: [],
    pantun: { choosing: null, update() {} },
    ghaib: { step: () => ({ open: false, say: "" }), speedMul: () => 1 },
    chron: { tick() {} },
    dalang: { tick() {} },
    feel: { kick() {} },
    cb: { onHud() {} },
    guards: [],
    hp: 3,
    phase: "playing",
  };
  for (const k of ["chat", "world", "boat", "horse", "swim", "kuncian", "leap", "climb", "roll", "carrying", "swing", "charge", "gest", "gateNow", "pendingTravel", "rest", "mounted", "crouched", "eagle", "detected", "objective", "autoRide", "mudUnderfoot"]) own[k] = null;
  for (const k of ["toastT", "knifeCd", "hudTimer", "gateCd", "gateFade", "gateDwell", "rollCd"]) own[k] = 0;
  Object.assign(own, over);
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => undefined) }) as unknown as Game;
  /** metres a second over this long */
  const pace = (secs: number) => {
    const z = g.p.z;
    const n = Math.round(secs / DT);
    for (let i = 0; i < n; i++) loop.update.call(g, DT);
    return (g.p.z - z) / (n * DT);
  };
  const twice = () => {
    for (const on of [true, false, true]) {
      if (on) keys.add("ShiftLeft");
      else keys.delete("ShiftLeft");
      pace(0.1);
    }
  };
  return { g, keys, pace, twice };
}

describe("a sprint jump with climb held", () => {
  function jump(id: string, x: number, y: number, z: number, yaw: number) {
    const def = LEVELS.find(l => l.id === id)!;
    const { g, keys, twice, pace } = open({ ...climbing, intoWater: () => false });
    twice();
    expect(g.tenaga.sprint).toBe(true);
    g.def = def;
    g.level.bounds = { ...def.bounds, decks: [], water: [] };
    Object.assign(g, { solid: new BoxIndex(gateColliders(id)), camYaw: yaw });
    Object.assign(g.p, { x, y, z, yaw });
    keys.add("Space");
    g.tryJumpOrClimb();
    expect(g.p.vy).toBeGreaterThan(0);
    pace(1.5);
    return g.p;
  }

  it("cannot get over the prison wall between the two doors from the yard", () => {
    const p = jump("penjara", -90, 0, -12, 0);
    expect(p.z).toBeLessThan(-8.5);
    expect(p.y).toBe(0);
  });

  it("cannot get onto the cave rim from the western hut roof", () => {
    const p = jump("gualanun", 65, 3.2, 90, -Math.PI / 2);
    expect(p.x).toBeGreaterThan(60);
    expect(p.y).toBe(0);
  });
});

describe("four speeds on foot", () => {
  it("crouch, walk, run and sprint, each faster, and back to a run when it is spent", () => {
    const { g, keys, pace, twice } = open();
    (g as unknown as { crouched: boolean }).crouched = true;
    const crouch = pace(1);
    (g as unknown as { crouched: boolean }).crouched = false;
    const walk = pace(1);
    keys.add("ShiftLeft");
    const run = pace(1);
    keys.delete("ShiftLeft");
    pace(1);
    twice();
    const sprint = pace(1);
    expect([crouch, walk, run, sprint].map((v) => +v.toFixed(1))).toEqual([1.7, 3.4, 6.2, TENAGA.kaki.speed]);
    pace(TENAGA.kaki.last);
    expect(pace(0.5)).toBeCloseTo(run);
  });

  it("the touch or controller stick sprints too, pulled back and pushed out again", () => {
    const { g, keys, pace } = open();
    keys.clear();
    for (const run of [true, false, true]) {
      g.padMove = { x: 0, y: 1, run };
      pace(0.1);
    }
    expect(pace(0.5)).toBeCloseTo(TENAGA.kaki.speed);
  });

  it("does not sprint with a body on the shoulder", () => {
    const { g, pace, twice } = open({ carrying: {} });
    twice();
    expect(pace(0.5)).toBeCloseTo(2.2);
    expect(g.tenaga.left).toBe(1);
  });
});

describe("a mount's stamina", () => {
  const mount = (kind: "kuda" | "gajah"): Horse => ({ group: new THREE.Group(), x: 0, y: 0, z: 0, yaw: 0, speed: 0, home: { x: 0, z: 0, yaw: 0 }, rig: null, kind, spec: kind === "gajah" ? GAJAH_RIDE : HORSE });

  it("the horse sprints on its own, not the rider's, and gets it back when left", () => {
    const h = mount("kuda");
    const { g, pace, twice } = open({ horse: h, horses: [h] });
    twice();
    pace(2);
    expect(h.speed).toBeCloseTo(TENAGA.kuda.speed);
    expect(g.tenaga.left).toBe(1);
    pace(TENAGA.kuda.last);
    expect(h.speed).toBeCloseTo(HORSE.gallop);
    expect(h.tenaga!.blown).toBe(true);
    g.horse = null;
    pace(TENAGA.kuda.wait + TENAGA.kuda.rest);
    expect(h.tenaga!.left).toBe(1);
  });

  it("an elephant only hurries", () => {
    const h = mount("gajah");
    const { pace, twice } = open({ horse: h, horses: [h], trample: () => undefined });
    twice();
    pace(5);
    expect(h.speed).toBeCloseTo(GAJAH_RIDE.gallop);
    expect(h.tenaga).toBeUndefined();
  });
});

describe("rolls, heavy strikes and climbs", () => {
  const spent = () => ({ ...newStamina(), left: 0, blown: true });

  it("the last of it does for a whole one, and then nothing until some is back", () => {
    const s = { ...newStamina(), left: 0.1 };
    expect(spend(s, COST.roll)).toBe(true);
    expect(s).toMatchObject({ left: 0, blown: true });
    expect(spend(s, COST.roll)).toBe(false);
    for (let t = 0; t < TENAGA.kaki.wait + TENAGA.kaki.rest * TENAGA.kaki.again + 0.1; t += DT) stepStamina(s, TENAGA.kaki, false, false, DT);
    expect(spend(s, COST.roll)).toBe(true);
  });

  it("a roll takes some, is refused when blown, and takes nothing when there is no roll", () => {
    const toasts: string[] = [];
    const { g } = open({ tryRoll: combat.tryRoll, toast: (m: string) => toasts.push(m) });
    g.tryRoll();
    expect(g.roll).not.toBeNull();
    g.tryRoll();
    expect(g.tenaga.left).toBeCloseTo(1 - COST.roll);
    expect(toasts).toEqual([]);
    const b = open({ tryRoll: combat.tryRoll, tenaga: spent(), toast: (m: string) => toasts.push(m) }).g;
    b.tryRoll();
    expect(b.roll).toBeNull();
    expect(toasts).toHaveLength(1);
  });

  it("a heavy strike takes some, and comes out light when blown; a light one is free", () => {
    const strike = (held: boolean, tenaga = newStamina()) => {
      const { g } = open({ trySwing: combat.trySwing, tenaga, inSanctuary: () => false, hostileNear: () => ({ x: 0, z: 1 }), wpn: { reach: 2, dur: 0.4, heavyDur: 0.6 } });
      g.trySwing(held);
      return { heavy: g.swing!.heavy, left: g.tenaga.left };
    };
    expect(strike(true)).toEqual({ heavy: true, left: 1 - COST.heavy });
    expect(strike(false)).toEqual({ heavy: false, left: 1 });
    expect(strike(true, spent())).toEqual({ heavy: false, left: 0 });
    // nobody to strike: nothing spent
    const { g } = open({ trySwing: combat.trySwing, inSanctuary: () => false, hostileNear: () => null, wpn: { reach: 2 } });
    g.trySwing(true);
    expect(g.tenaga.left).toBe(1);
  });

  it("a climb takes more the higher it is, and is slow but never refused when blown", () => {
    const climb = (h: number, tenaga = newStamina()) => {
      const { g } = open({ tryClimb: climbing.tryClimb, tenaga, findClimb: () => ({ x: 0, y: h, z: 1 }) });
      expect(g.tryClimb()).toBe(true);
      return { dur: g.climb!.dur, left: g.tenaga.left };
    };
    expect(climb(3).left).toBeCloseTo(1 - 3 * COST.climb);
    expect(climb(1).left).toBeGreaterThan(climb(3).left);
    expect(climb(2, spent()).dur).toBeCloseTo(climb(2).dur * BLOWN_CLIMB);
  });
});
