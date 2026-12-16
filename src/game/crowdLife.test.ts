import { describe, expect, it } from "vitest";
import { CROWD, PORTERS, behindView, crowdWant, isPorter, marketShare, spawnWeight, toSegment } from "./crowdLife";
import { Crowd, FOLK, seeded } from "./folk";
import { road, type Road } from "./roads";
import { PASAR } from "./pasar";

/** a town of streets every 30 m, 360 m square round the origin */
function grid(): Road[] {
  const out: Road[] = [];
  for (let k = -180; k <= 180; k += 30) {
    out.push(road([{ x: -180, z: k }, { x: 180, z: k }]));
    out.push(road([{ x: k, z: -180 }, { x: k, z: 180 }]));
  }
  return out;
}

/** the mean number within `r` of the player over a minute of walking, after the crowd has settled */
function nearCount(shape: Parameters<Crowd["tune"]>[0] | null, want: number, r: number): number {
  const c = new Crowd(grid(), seeded(11));
  if (shape) c.tune(shape);
  const p = { x: 0, z: 0 };
  const eye = { x: 0, z: -4, fx: 0, fz: 1 };
  let sum = 0;
  let n = 0;
  for (let i = 0; i < 1800; i++) {
    // the player walks slowly up and down the street, turning round now and then
    p.z = Math.sin(i / 300) * 40;
    c.update(0.1, p, want, () => 0, { ...eye, z: p.z - 4 });
    if (i < 600 || i % 10) continue;
    sum += c.live.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < r).length;
    n++;
  }
  return sum / n;
}

describe("crowd by quality tier", () => {
  it("caps each tier and keeps Low lighter than High", () => {
    for (const t of ["low", "high"] as const) {
      expect(crowdWant(t, 0, 1, 99)).toBeLessThanOrEqual(CROWD[t].cap);
      expect(crowdWant(t, 1, 0, 0)).toBe(CROWD[t].few);
    }
    expect(CROWD.low.cap).toBeLessThan(CROWD.high.cap);
    expect(CROWD.low.radius).toBeLessThan(CROWD.high.radius);
    // Low keeps no more figures than before LIFE-01 (26 in town, 40 in the market)
    expect(crowdWant("low", 0, 0, 0)).toBeLessThanOrEqual(26);
    expect(crowdWant("low", 0, 1, 0)).toBeLessThanOrEqual(40);
  });

  it("thins from town to country, and a village fills it again", () => {
    expect(crowdWant("high", 0, 0, 0)).toBeGreaterThan(crowdWant("high", 0.5, 0, 0));
    expect(crowdWant("high", 1, 0, 8)).toBeGreaterThan(crowdWant("high", 1, 0, 0));
    expect(crowdWant("high", 1, 0, 99)).toBe(CROWD.high.village);
  });

  it("fills the Pasar in the morning, less in the afternoon, and empties it at night", () => {
    expect(marketShare(9 / 24)).toBe(1);
    expect(marketShare(16 / 24)).toBeCloseTo(0.65);
    expect(marketShare(22 / 24)).toBe(0);
    expect(marketShare(3 / 24)).toBe(0);
    expect(crowdWant("low", 0, marketShare(9 / 24), 0)).toBe(CROWD.low.market);
    expect(crowdWant("low", 0, marketShare(16 / 24), 0)).toBeLessThan(CROWD.low.market);
  });

  it("takes near spots more often than far ones, smoothly", () => {
    expect(spawnWeight(10, 40, 90)).toBe(1);
    expect(spawnWeight(65, 40, 90)).toBeCloseTo(2 / 3);
    expect(spawnWeight(90, 40, 90)).toBeCloseTo(1 / 3);
    expect(spawnWeight(60, 40, 90)).toBeGreaterThan(spawnWeight(70, 40, 90));
  });

  it("knows what is behind the camera", () => {
    const eye = { x: 0, z: 0 };
    expect(behindView(0, -30, eye, { x: 0, z: 1 })).toBe(true);
    expect(behindView(0, 30, eye, { x: 0, z: 1 })).toBe(false);
    expect(behindView(30, 1, eye, { x: 0, z: 1 })).toBe(false);
  });

  it("keeps more people near the player than before, with fewer figures on Low (measured)", () => {
    // before: 40 in the Pasar over the old 110 m bubble; after: Low's market count over its own
    const before = { near: nearCount(null, 40, 40) };
    const low = { near: nearCount({ ...CROWD.low, weight: spawnWeight }, CROWD.low.market, 40) };
    const high = { near: nearCount({ ...CROWD.high, weight: spawnWeight }, CROWD.high.market, 40) };
    expect(CROWD.low.market).toBeLessThan(40);
    expect(low.near).toBeGreaterThan(before.near * 1.4);
    expect(high.near).toBeGreaterThan(before.near * 1.4);
  });

  it("never sets anyone down nearer than `behind`, and nearer than spawnMin only out of sight", () => {
    const c = new Crowd(grid(), seeded(3));
    c.tune({ ...CROWD.low, weight: spawnWeight });
    const p = { x: 0, z: 0 };
    const eye = { x: 0, z: -4, fx: 0, fz: 1 };
    c.update(0.1, p, 10, () => 0, eye);
    const first = new Set(c.live);
    // move far, so everyone is replaced
    const far = { x: 0, z: 150 };
    for (let i = 0; i < 3; i++) c.update(0.1, far, 10, () => 0, { ...eye, z: far.z - 4 });
    for (const q of c.live) {
      if (first.has(q)) continue;
      const d = Math.hypot(q.x - far.x, q.z - far.z);
      expect(d).toBeGreaterThanOrEqual(CROWD.low.behind - 0.5);
      if (d < CROWD.low.spawnMin - 0.5) expect(behindView(q.x, q.z, { x: far.x, z: far.z - 4 }, { x: 0, z: 1 })).toBe(true);
    }
  });
});

describe("porters", () => {
  it("carry between the harbour and the Pasar, and only there", () => {
    const mid = { x: (PORTERS.harbour.x + PASAR.x) / 2, z: (PORTERS.harbour.z + PASAR.z) / 2 };
    expect(toSegment(mid.x, mid.z, PORTERS.harbour, PASAR)).toBeCloseTo(0);
    expect(isPorter(mid.x, mid.z, PASAR, 0.1)).toBe(true);
    expect(isPorter(mid.x, mid.z, PASAR, 0.9)).toBe(false);
    expect(isPorter(mid.x + 500, mid.z, PASAR, 0.1)).toBe(false);
  });

  it("walk a little slower, are men, and do not stop to talk", () => {
    const rs = [road([{ x: 0, z: 0 }, { x: 400, z: 0 }])];
    const c = new Crowd(rs, seeded(4));
    c.tune({ radius: FOLK.radius, spawnMin: FOLK.spawnMin, behind: FOLK.spawnMin, porter: () => true });
    c.update(0.1, { x: 200, z: 0 }, 12, () => 0);
    expect(c.live.length).toBe(12);
    for (const q of c.live) {
      expect(q.kandar).toBe(true);
      expect(q.kind).toBe("man");
      expect(q.speed).toBeLessThanOrEqual(1.0);
    }
    for (let i = 0; i < 600; i++) c.update(0.1, { x: 200, z: 0 }, 12, () => 0);
    expect(c.talking.length).toBe(0);
  });
});
