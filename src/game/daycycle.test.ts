import { describe, expect, it } from "vitest";
import { DAY, KEYS, REST, WEATHER, Weather, clock, dayFraction, skyAt, wakeFrom } from "./daycycle";

describe("the day", () => {
  it("starts mid-afternoon and comes round in DAY.length seconds", () => {
    expect(clock(dayFraction(0))).toBe("14:52");
    expect(dayFraction(DAY.length)).toBeCloseTo(dayFraction(0));
    expect(clock(0.5)).toBe("12:00");
  });
  it("is dark at night and light at noon, with the sun up by day only", () => {
    const noon = skyAt(0.5);
    const night = skyAt(0.02);
    expect(noon.dark).toBe(0);
    expect(night.dark).toBe(1);
    expect(noon.sunDir.y).toBeGreaterThan(0.8);
    expect(night.sunDir.y).toBeLessThan(0);
    expect(night.dir.y).toBeGreaterThan(0.1); // the moon lights it
    expect(noon.sunI).toBeGreaterThan(night.sunI * 3);
    expect(night.sight).toBeLessThan(0.7);
    expect(noon.sight).toBe(1);
  });
  it("rises in the east (game -x) and sets in the west", () => {
    expect(skyAt(0.27).sunDir.x).toBeLessThan(-0.5);
    expect(skyAt(0.73).sunDir.x).toBeGreaterThan(0.5);
  });
  it("matches the district maps' dusk at its dusk key", () => {
    const k = KEYS.find((q) => q.f === 0.745)!;
    expect(skyAt(0.745).fog.getHex()).toBe(k.fog);
  });
  it("blends smoothly between the keys", () => {
    for (let f = 0; f < 1; f += 0.01) {
      const a = skyAt(f);
      const b = skyAt(f + 0.005);
      expect(Math.abs(a.sunI - b.sunI)).toBeLessThan(0.3);
      expect(Math.abs(a.dark - b.dark)).toBeLessThan(0.15);
    }
  });
  it("greys the sky, pulls the fog in and hushes footsteps in rain", () => {
    const dry = skyAt(0.5);
    const wet = skyAt(0.5, 1, 1);
    expect(wet.sunI).toBeLessThan(dry.sunI * 0.4);
    expect(wet.fogMul).toBeLessThan(0.5);
    expect(wet.hearing).toBeLessThan(0.6);
    expect(wet.sight).toBeLessThan(dry.sight);
  });
});

describe("the weather", () => {
  it("starts clear, then a shower comes and goes", () => {
    const w = new Weather(3);
    expect(w.rain).toBe(0);
    let rained = false;
    let cleared = false;
    for (let t = 0; t < WEATHER.clear[1] + WEATHER.shower[1] + 300; t += 0.5) {
      w.step(0.5);
      if (w.rain > 0.5) rained = true;
      if (rained && w.rain < 0.05) cleared = true;
    }
    expect(rained).toBe(true);
    expect(cleared).toBe(true);
  });
  it("clouds over before the rain falls", () => {
    const w = new Weather(4);
    while (!w.wet) w.step(1);
    w.step(5);
    expect(w.cloud).toBeGreaterThan(0);
    expect(w.rain).toBe(0);
  });
});

describe("resting", () => {
  it("sleeps a night through to dawn, and a day through to dusk", () => {
    const night = wakeFrom(0.95);
    expect(night.to).toBe(REST.dawn);
    expect(night.seconds).toBeCloseTo((1 - 0.95 + REST.dawn) * DAY.length);
    const day = wakeFrom(0.4);
    expect(day.to).toBe(REST.dusk);
    expect(day.seconds).toBeCloseTo((REST.dusk - 0.4) * DAY.length);
    expect(clock(REST.dawn)).toBe("06:28");
    expect(clock(REST.dusk)).toBe("19:12");
  });
  it("wakes to a lit day, and to the dark", () => {
    expect(skyAt(REST.dawn).dark).toBeLessThan(0.3);
    expect(skyAt(REST.dusk).dark).toBeGreaterThan(0.5);
  });
  it("runs the weather on over a long skip", () => {
    const w = new Weather(5);
    let wet = 0;
    for (let i = 0; i < 20; i++) {
      w.skip(120);
      if (w.rain > 0.3) wet++;
    }
    expect(wet).toBeGreaterThan(0);
  });
});
