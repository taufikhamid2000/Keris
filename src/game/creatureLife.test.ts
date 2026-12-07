import { describe, expect, it } from "vitest";
import { KINDS } from "./fauna";
import type { Kind } from "./fauna";
import { PLANS, habit, poseOf, type Act } from "./creatureLife";

const KIND_LIST = Object.keys(KINDS) as Kind[];
const ACTS: Act[] = ["stand", "graze", "walk", "run", "charge"];

describe("what animals do with themselves", () => {
  it("every kind has a plan", () => {
    for (const k of KIND_LIST) expect(PLANS[k]).toBeDefined();
  });

  it("is the same pose at the same time, and keeps every part within reach", () => {
    for (const k of KIND_LIST)
      for (const act of ACTS)
        for (let t = 0; t < 120; t += 0.37) {
          const a = poseOf(k, act, t, 5, t);
          expect(poseOf(k, act, t, 5, t)).toEqual(a);
          expect(Math.abs(a.tail[0])).toBeLessThan(1.2);
          expect(Math.abs(a.look)).toBeLessThan(1.5);
          expect(a.earL).toBeGreaterThanOrEqual(0);
          expect(a.earL).toBeLessThanOrEqual(1);
          expect(a.breath).toBeGreaterThan(0.9);
          expect(a.breath).toBeLessThan(1.1);
        }
  });

  it("a habit comes in, holds and goes out, only in the acts it belongs to", () => {
    const h = { period: 4, chance: 1, last: 1, acts: ["stand"] as Act[] };
    let live = 0;
    for (let t = 0; t < 40; t += 0.05) {
      const v = habit(h, "stand", t, 3);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      if (v > 0) live++;
      expect(habit(h, "run", t, 3)).toBe(0);
    }
    // one second in four, give or take the edges
    expect(live * 0.05).toBeGreaterThan(8);
    expect(live * 0.05).toBeLessThan(12);
  });

  it("no two animals swish together", () => {
    let apart = 0;
    for (let t = 0; t < 60; t += 0.2) if (Math.abs(poseOf("kerbau", "stand", t, 1).tail[0] - poseOf("kerbau", "stand", t, 2).tail[0]) > 0.05) apart++;
    expect(apart).toBeGreaterThan(40);
  });

  it("a monkey scratches with a hind leg and a hen with her foot, and some animals do not", () => {
    const scratching = (k: Kind) => {
      for (let t = 0; t < 200; t += 0.1) {
        const p = poseOf(k, "stand", t, 4);
        if (p.leg >= 0 && p.lift > 0.05) return p.leg;
      }
      return -1;
    };
    expect(scratching("kera")).toBe(3);
    expect(scratching("ayam")).toBe(1);
    expect(scratching("gajah")).toBe(-1);
  });

  it("a hen bobs her head as she walks and an elephant does not", () => {
    const range = (k: Kind) => {
      let hi = 0;
      for (let s = 0; s < 6; s += 0.1) hi = Math.max(hi, Math.abs(poseOf(k, "walk", 0, 1, s).bob));
      return hi;
    };
    expect(range("ayam")).toBeGreaterThan(0.02);
    expect(range("gajah")).toBe(0);
  });
});
