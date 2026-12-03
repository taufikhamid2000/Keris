import { describe, expect, it } from "vitest";
import { horseLife, type Habit, type HorseCare } from "./horseLife";

/** a repeatable stream of numbers */
const stream = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function run(life: ReturnType<typeof horseLife>, seconds: number, moving = false, gallop = 0, care: HorseCare = {}, each?: () => void) {
  for (let i = 0; i < seconds * 20; i++) {
    life.step(0.05, moving, gallop, care);
    each?.();
  }
}

describe("a horse left to itself", () => {
  it("gets round to every habit, and to flicking its ears", () => {
    const life = horseLife(stream(7));
    const seen = new Set<Habit>();
    let ears = 0;
    // disturbed now and then so it doesn't lie the whole time away
    for (let i = 0; i < 40; i++)
      run(life, 20, false, 0, {}, () => {
        if (life.mood.habit) seen.add(life.mood.habit);
        ears = Math.max(ears, life.mood.earL, life.mood.earR);
      });
    expect([...seen].sort()).toEqual(["graze", "paw", "rest", "shake", "swish"]);
    expect(ears).toBeGreaterThan(0.8);
  });

  it("lies down at night, forehand first, and gets up when someone comes", () => {
    const life = horseLife(stream(3));
    let hindFirst = false;
    run(life, 50, false, 0, { night: true }, () => (hindFirst ||= life.mood.downH > life.mood.downF + 0.01));
    expect(hindFirst).toBe(false);
    expect(life.mood.downF).toBe(1);
    expect(life.mood.downH).toBe(1);
    run(life, 3, false, 0, { night: true, disturbed: true });
    expect(life.mood.downF).toBe(0);
    expect(life.mood.downH).toBe(0);
  });

  it("never lies, grazes or paws with someone in the saddle", () => {
    const life = horseLife(stream(11));
    let bad = 0;
    run(life, 300, false, 0, { ridden: true, night: true }, () => (bad = Math.max(bad, life.mood.downF, life.mood.graze, life.mood.paw)));
    expect(bad).toBe(0);
  });

  it("blows after a long gallop, once it stops, and gets its breath back", () => {
    const life = horseLife(stream(5));
    run(life, 12, true, 1, { ridden: true });
    expect(life.mood.tired).toBe(0);
    run(life, 2, false, 0, { ridden: true });
    expect(life.mood.tired).toBeGreaterThan(0.9);
    run(life, 20, false, 0, { ridden: true });
    expect(life.mood.tired).toBe(0);
  });

  it("shrugs off a short canter", () => {
    const life = horseLife(stream(5));
    run(life, 2, true, 1, { ridden: true });
    run(life, 2, false, 0, { ridden: true });
    expect(life.mood.tired).toBe(0);
  });
});
