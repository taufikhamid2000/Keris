import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { climbing } from "./engine/climbing";
import { horses } from "./engine/horses";
import { loop } from "./engine/loop";
import { GAJAH_RIDE, HORSE, type Horse } from "./engine/shared";
import { tools, type Flight, type FlightKind } from "./engine/tools";
import { village } from "./engine/village";
import { CUE_RATE } from "./gameplayAudio";
import { MOVE_SECONDS, hoofStep, landVolume, renderMove, thrownVolume, type MoveCue } from "./moveSounds";
import { newStamina } from "./stamina";

const CUES = Object.keys(MOVE_SECONDS) as MoveCue[];
let seed = 7;
const noise = Float32Array.from({ length: 44100 * 3 }, () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 30 - 1);
const render = (cue: MoveCue, from = noise) => {
  const out = new Float32Array(Math.round(MOVE_SECONDS[cue] * CUE_RATE));
  renderMove(cue, out, from);
  return out;
};

describe("the sounds of getting about", () => {
  it("are audible, leave headroom, start and end in silence, and fit in 180 KiB", () => {
    let bytes = 0;
    for (const cue of CUES) {
      const x = render(cue);
      bytes += x.byteLength;
      const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      expect(x.every(Number.isFinite), cue).toBe(true);
      expect(peak, cue).toBeGreaterThan(0.1);
      expect(peak, cue).toBeLessThan(0.7);
      expect(Math.abs(x[0]) + Math.abs(x[x.length - 1]), cue).toBe(0);
    }
    expect(bytes).toBeLessThan(180 * 1024);
  });

  it("only read the noise, and take a short one too", () => {
    const short = noise.slice(0, 1000);
    const before = short.slice();
    for (const cue of CUES) expect(render(cue, short).every(Number.isFinite), cue).toBe(true);
    expect(short).toEqual(before);
  });

  it("hooves fall with the ground covered, at any frame rate: four to a walking stride, three to a gallop", () => {
    for (const hz of [20, 60, 120])
      for (const [speed, gallop, want] of [[4, false, 40], [8, true, 60]] as const) {
        let phase = 0.1;
        let beats = 0;
        for (let i = 0; i < hz * 10; i++) {
          const s = hoofStep(phase, speed / hz, gallop);
          phase = s.phase;
          if (s.beat) beats++;
        }
        expect(Math.abs(beats - want), `${hz} fps, ${speed} m/s`).toBeLessThanOrEqual(1);
      }
    expect(hoofStep(0.1, 0, false).beat).toBe(false);
  });

  it("a longer drop lands louder, and a throw far off is fainter but still heard", () => {
    expect(landVolume(7.2)).toBeLessThan(landVolume(12));
    expect(landVolume(40)).toBe(1);
    expect(thrownVolume(2)).toBe(1);
    expect(thrownVolume(30)).toBeLessThan(thrownVolume(15));
    expect(thrownVolume(200)).toBeGreaterThan(0);
  });
});

/** a frame of the engine's own with what is asked for; everything else it calls does nothing. What it played is in `cues`. */
function game(over: object) {
  const cues: string[] = [];
  const own: Record<string | symbol, unknown> = {
    playCue: (cue: string) => void cues.push(cue),
    level: { colliders: [], hides: [], exit: { x: 999, z: 999 }, bounds: { minX: -999, maxX: 999, minZ: -999, maxZ: 999, jettyZ: -999, jettyHalf: 5 } },
    solid: new BoxIndex([]), def: { id: "test" }, run: { time: 0 }, mods: { noise: 1 }, keys: new Set<string>(),
    touchMove: { x: 0, y: 0, run: false }, padMove: { x: 0, y: 0, run: false }, camYaw: 0,
    p: { x: 0, y: 0, z: 0, yaw: 0, vy: 0, grounded: true, moving: false, running: false },
    tenaga: newStamina(), horses: [], guards: [], burning: [], torchLights: [], hp: 3, phase: "playing", stepPhase: 0.8, hoofPhase: 0, blownHeard: false,
    pantun: { choosing: null, update() {} }, ghaib: { step: () => ({ open: false, say: "" }), speedMul: () => 1 },
    chron: { tick() {} }, dalang: { tick() {} }, feel: { kick() {} }, cb: { onHud() {} },
    applyBounds: () => undefined, mudGround: (_x: number, _z: number, g: number) => g,
  };
  for (const k of ["chat", "world", "boat", "horse", "swim", "kuncian", "leap", "climb", "roll", "carrying", "swing", "charge", "gest", "gateNow", "pendingTravel", "rest", "mounted", "crouched", "eagle", "detected", "objective", "autoRide", "mudUnderfoot"]) own[k] = null;
  for (const k of ["toastT", "knifeCd", "hudTimer", "gateCd", "gateFade", "gateDwell", "rollCd"]) own[k] = 0;
  Object.assign(own, over);
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => undefined) }) as unknown as Game;
  const run = (secs: number) => {
    for (let i = 0; i < Math.round(secs * 60); i++) loop.update.call(g, 1 / 60);
  };
  return { g, cues, run };
}

describe("when they are heard", () => {
  it("a horse's hooves as it goes, not standing, nor an elephant's", () => {
    const mount = (kind: "kuda" | "gajah"): Horse => ({ group: new THREE.Group(), x: 0, y: 0, z: 0, yaw: 0, speed: 0, home: { x: 0, z: 0, yaw: 0 }, rig: null, kind, spec: kind === "gajah" ? GAJAH_RIDE : HORSE });
    const ride = (kind: "kuda" | "gajah", keys: string[]) => {
      const h = mount(kind);
      const { cues, run } = game({ ride: horses.ride, hooves: horses.hooves, horse: h, horses: [h], keys: new Set(keys) });
      run(3);
      return cues.filter((c) => c === "hoof").length;
    };
    expect(ride("kuda", [])).toBe(0);
    expect(ride("gajah", ["KeyW"])).toBe(0);
    expect(ride("kuda", ["KeyW"])).toBeGreaterThan(5);
    expect(ride("kuda", ["KeyW", "ShiftLeft"])).toBeGreaterThan(ride("kuda", ["KeyW"]));
  });

  it("a jump coming down, once, and not a step off a kerb", () => {
    const jump = game({ p: { x: 0, y: 0.01, z: 0, yaw: 0, vy: 7.2, grounded: false, moving: false, running: false } });
    jump.run(1.5);
    expect(jump.cues).toEqual(["land"]);
    const kerb = game({ p: { x: 0, y: 0.3, z: 0, yaw: 0, vy: 0, grounded: true, moving: false, running: false } });
    kerb.run(1);
    expect(kerb.cues).toEqual([]);
  });

  it("running out of stamina, once each time", () => {
    const { g, cues, run } = game({ tenaga: { ...newStamina(), left: 0, blown: true } });
    run(0.5);
    expect(cues).toEqual(["winded"]);
    run(5);
    expect(g.tenaga.blown).toBe(false);
    Object.assign(g.tenaga, { left: 0, blown: true });
    run(0.5);
    expect(cues).toEqual(["winded", "winded"]);
  });

  it("a climb begun, and nothing where there is nothing to climb", () => {
    const { g, cues } = game({ findClimb: () => null });
    climbing.tryClimb.call(g);
    expect(cues).toEqual([]);
    Object.assign(g, { findClimb: () => ({ x: 0, y: 1.5, z: 1 }) });
    climbing.tryClimb.call(g);
    expect(cues).toEqual(["climb"]);
  });

  it("a thrown thing by what it comes down on", () => {
    const land = (kind: FlightKind, struck = false, water = false, y = 0) => {
      const { g, cues } = game({ waterAt: () => water, waterY: () => 0 });
      tools.landSound.call(g, { kind, struck, to: new THREE.Vector3(0, y, 5) } as Flight);
      return cues;
    };
    expect(land("stone")).toEqual(["stone"]);
    expect(land("knife")).toEqual(["knife"]);
    expect(land("knife", true)).toEqual(["lightHit"]);
    expect(land("obor")).toEqual(["flame"]);
    expect(land("dart")).toEqual([]);
    expect(land("stone", false, true)).toEqual(["splash"]);
    // on the bridge over it
    expect(land("stone", false, true, 2)).toEqual(["stone"]);
  });

  it("a knife is heard where it ends, not as it leaves the hand", () => {
    const { g, cues } = game({ flights: [], scene: new THREE.Scene(), landSound: tools.landSound, launchPoint: (_s: unknown, v: THREE.Vector3) => v.set(0, 1, 0), poser: null });
    tools.fly.call(g, "knife", "r", new THREE.Vector3(0, 0, 16));
    tools.stepFlights.call(g, 1 / 60);
    expect(cues).toEqual([]);
    for (let i = 0; i < 60; i++) tools.stepFlights.call(g, 1 / 60);
    expect(cues).toEqual(["knife"]);
  });

  it("the obor as it is lit in the hand, once", () => {
    const { g, cues } = game({ torchNight: true, tool: "obor", torches: 2, heldTorch: Object.assign(new THREE.Group(), { visible: false }), time: 0 });
    for (let i = 0; i < 30; i++) village.stepTorches.call(g, 1 / 60);
    expect(cues).toEqual(["flame"]);
  });
});
