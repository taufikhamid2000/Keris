import { describe, expect, it } from "vitest";
import { spawn } from "./engine/spawn";
import type { Game } from "./engine";
import { MANTLE, landingDrop, mantlePose, newLanding, stepLanding, type LandingStep } from "./mantle";

/** the pose at k as the engine climbs: up in the first 1 / 1.6 of it */
const at = (k: number, rise: number) => mantlePose(k, k * (0.35 + rise * 0.13), rise, rise * (1 - Math.min(1, k * 1.6)));

describe("over a ledge", () => {
  it("starts from the clip, with the hands on the edge and the feet hanging", () => {
    for (const rise of [0.7, 1.2, 2.4, 3.7]) {
      expect(at(0, rise).w).toBe(0);
      const m = at(0.15, rise);
      expect(m.lead.ahead).toBeLessThan(0.1);
      expect(m.trail.up).toBeLessThan(0.1);
      if (rise > 2) expect(at(0.36, rise).hands).toBeGreaterThan(0.95);
    }
  });

  it("lets go and has both feet down by the end, the knees bent as the landing takes them on", () => {
    for (const rise of [0.7, 1.2, 2.4, 3.7]) {
      const m = at(1, rise);
      expect(m.hands).toBe(0);
      expect(m.lead).toEqual({ up: 1, ahead: 1 });
      expect(m.trail).toEqual({ up: 1, ahead: 1 });
      expect(m.drop).toBeCloseTo(MANTLE.sink);
      expect(m.lean).toBeCloseTo(MANTLE.sink * MANTLE.fold);
    }
  });

  it("keeps the hips outside a high wall until they are over it", () => {
    expect(at(0.4, 3.7).over).toBe(0);
    expect(at(0.55, 3.7).over).toBeGreaterThan(0);
    expect(at(1, 3.7).over).toBe(1);
  });
});

describe("the knees on landing", () => {
  const down: LandingStep = { at: { x: 0, y: 0, z: 0 }, climb: null, grounded: true, vy: 0, free: true };
  const air = (vy: number): LandingStep => ({ ...down, grounded: false, vy });
  const up = (climb: number): LandingStep => ({ ...down, climb });

  it("carry on from the end of a climb and straighten", () => {
    const l = newLanding();
    stepLanding(l, up(0.98), 0.016);
    expect(landingDrop(l)).toBe(0);
    stepLanding(l, down, 0.016);
    expect(landingDrop(l)).toBeCloseTo(MANTLE.sink);
    for (let i = 0; i < 30; i++) stepLanding(l, down, 0.016);
    expect(landingDrop(l)).toBeCloseTo(0);
  });

  it("give more for a longer fall, hardly for a hop, and not at all for a step down or a climb cut short", () => {
    const deepest = (vy: number) => {
      const l = newLanding();
      stepLanding(l, air(vy), 0.016);
      let d = 0;
      for (let i = 0; i < 30; i++) {
        stepLanding(l, down, 0.016);
        d = Math.max(d, landingDrop(l));
      }
      return d;
    };
    expect(deepest(-2)).toBe(0);
    expect(deepest(-7.2)).toBeLessThan(0.15);
    expect(deepest(-12)).toBeGreaterThan(0.25);
    const l = newLanding();
    stepLanding(l, up(0.2), 0.016);
    stepLanding(l, down, 0.016);
    expect(landingDrop(l)).toBe(0);
  });

  it("are over in under four tenths of a second, easing all the way", () => {
    for (const before of [up(0.98), air(-12)]) {
      const l = newLanding();
      stepLanding(l, before, 1 / 60);
      stepLanding(l, down, 1 / 60);
      let was = landingDrop(l);
      for (let i = 0; i < 24; i++) {
        stepLanding(l, down, 1 / 60);
        expect(Math.abs(landingDrop(l) - was)).toBeLessThan(0.12);
        was = landingDrop(l);
      }
      expect(was).toBeCloseTo(0);
    }
  });

  it("do not give after a restart, a gate or map travel", () => {
    const there = { ...down, at: { x: 40, y: 2, z: -9 } };
    for (const before of [up(0.9), air(-12)]) {
      const l = newLanding();
      stepLanding(l, before, 0.016);
      stepLanding(l, there, 0.016);
      expect(landingDrop(l)).toBe(0);
      // nor while already giving
      stepLanding(l, { ...air(-12), at: there.at }, 0.016);
      stepLanding(l, there, 0.016);
      stepLanding(l, there, 0.05);
      expect(landingDrop(l)).toBeGreaterThan(0.1);
      stepLanding(l, down, 0.016);
      expect(landingDrop(l)).toBe(0);
    }
  });

  it("start afresh in resetWorld, even a step from where the player was", () => {
    const none = { reset() {}, clear() {} };
    const g = {
      landing: newLanding(),
      level: { start: { x: 0, z: 0 }, exitBeam: { material: {} } },
      ghaib: none,
      feel: none,
      pantun: none,
      burning: [],
      carcasses: [],
      boats: [],
      horses: [],
      guards: [],
      clearFlights() {},
      stopFishing() {},
      fillDarts() {},
      syncMeshes() {},
    } as unknown as Game;
    stepLanding(g.landing, up(0.9), 0.016);
    spawn.resetWorld.call(g);
    stepLanding(g.landing, down, 0.016);
    expect(landingDrop(g.landing)).toBe(0);
    // and while the knees are giving
    stepLanding(g.landing, air(-12), 0.016);
    stepLanding(g.landing, down, 0.016);
    stepLanding(g.landing, down, 0.05);
    expect(landingDrop(g.landing)).toBeGreaterThan(0.1);
    spawn.resetWorld.call(g);
    stepLanding(g.landing, down, 0.016);
    expect(landingDrop(g.landing)).toBe(0);
  });

  it("do not give on wading ashore, after a leap at a guard, or off a horse", () => {
    const l = newLanding();
    // falling, then in the water (or in the leap) a while, then on foot
    stepLanding(l, air(-12), 0.016);
    stepLanding(l, { ...down, free: false }, 0.016);
    stepLanding(l, down, 0.016);
    expect(landingDrop(l)).toBe(0);
  });

  it("give after climbing out of the water, as off any ledge", () => {
    const l = newLanding();
    stepLanding(l, { ...down, free: false }, 0.016);
    stepLanding(l, up(0.97), 0.016);
    stepLanding(l, down, 0.016);
    expect(landingDrop(l)).toBeCloseTo(MANTLE.sink);
  });
});
