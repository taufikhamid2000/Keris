import { describe, expect, it } from "vitest";
import { HOMES, HOUSES, LAMP, Homes, atHome, dayPart, household, isBarred, lampGlow, lampHour, lampLighting, roomAt, toHouse, toWorld, wayOut, type HouseAt } from "./homes";

const NOON = 0.5;
const NIGHT = 0.05;
const DUSK = 0.8;

/** the first spot (searching a line) whose house of this kind has a family of at least n, or is empty (n = 0) */
function house(asset: string, n: number, yaw = 0.7): HouseAt {
  for (let k = 0; k < 2000; k++) {
    const h: HouseAt = { i: k, asset, x: 100 + k * 13.7, y: 5, z: -40 + k * 3.1, yaw };
    const m = household(h);
    if (n === 0 ? m === 0 : m >= n) return h;
  }
  throw new Error("none");
}

describe("frames", () => {
  it("game and house frames round-trip", () => {
    const h = house("rumah_bujang", 1, 2.1);
    const w = toWorld(h, 1.3, -0.8, 1.6);
    const b = toHouse(h, w.x, w.z);
    expect(b.bx).toBeCloseTo(1.3);
    expect(b.by).toBeCloseTo(-0.8);
    expect(w.y).toBeCloseTo(6.6);
  });
  it("knows when the player is in the room (on its floor, not under it)", () => {
    const h = house("rumah_bujang", 1);
    const w = toWorld(h, 0, 0, 1.6);
    expect(roomAt(h, w.x, w.y, w.z)).toBe(0);
    expect(roomAt(h, w.x, h.y, w.z)).toBe(-1); // under the stilts
    const out = toWorld(h, 0, -5, 0);
    expect(roomAt(h, out.x, out.y, out.z)).toBe(-1);
  });
});

describe("households", () => {
  it("a share of houses are empty, the rest hold 1..max", () => {
    let empty = 0;
    for (let k = 0; k < 400; k++) {
      const n = household({ i: k, asset: "rumah_serambi", x: k * 9.3, y: 0, z: k * -4.1, yaw: 0 });
      if (n === 0) empty++;
      else expect(n).toBeLessThanOrEqual(HOUSES.rumah_serambi.max);
    }
    expect(empty / 400).toBeGreaterThan(0.15);
    expect(empty / 400).toBeLessThan(0.35);
  });
  it("everyone is home at night and dusk, some are out by day", () => {
    const h = house("rumah_serambi", 3);
    expect(atHome(h, "night")).toBe(household(h));
    expect(atHome(h, "evening")).toBe(household(h));
    expect(atHome(h, "day")).toBeLessThanOrEqual(household(h));
  });
  it("day parts", () => {
    expect(dayPart(NOON)).toBe("day");
    expect(dayPart(DUSK)).toBe("evening");
    expect(dayPart(NIGHT)).toBe("night");
  });
  it("barred only at night, only with someone home, never once forced", () => {
    const full = house("rumah_bujang", 1);
    const empty = house("rumah_bujang", 0);
    expect(isBarred(full, "night", false)).toBe(true);
    expect(isBarred(full, "day", false)).toBe(false);
    expect(isBarred(empty, "night", false)).toBe(false);
    expect(isBarred(full, "night", true)).toBe(false);
  });
});

describe("Homes", () => {
  const far = { x: 1e4, y: 0, z: 1e4 };
  it("a day door swings open for someone walking up and its collider goes", () => {
    const h = house("rumah_bujang", 1);
    const m = new Homes();
    m.setHouses([h]);
    const d = m.doors[0];
    m.update(0.1, NOON, far, false, []);
    expect(d.boxes[0].maxY).toBeGreaterThan(h.y);
    for (let k = 0; k < 10; k++) m.update(0.1, NOON, { x: d.mid.x, y: h.y + 1.6, z: d.mid.z }, false, []);
    expect(d.angle).toBeCloseTo(HOMES.wide);
    expect(d.boxes[0].maxY).toBeLessThan(-1000);
  });
  it("a barred door stays shut; forced, it opens for good", () => {
    const h = house("rumah_bujang", 1);
    const m = new Homes();
    m.setHouses([h]);
    const d = m.doors[0];
    const at = { x: d.mid.x, y: h.y + 1.6, z: d.mid.z };
    for (let k = 0; k < 10; k++) m.update(0.1, NIGHT, at, false, []);
    expect(d.angle).toBe(0);
    expect(m.barredNear(at)).toBe(d);
    m.force(d, () => 0.99);
    for (let k = 0; k < 10; k++) m.update(0.1, NIGHT, far, false, []);
    expect(d.angle).toBeCloseTo(HOMES.wide);
    expect(m.barredNear(at)).toBeNull();
  });
  it("a barred door is unbarred for one of the house coming home from the masjid, and barred again behind them", () => {
    const h = house("rumah_bujang", 1);
    const m = new Homes();
    m.setHouses([h]);
    const d = m.doors[0];
    const w = wayOut(HOUSES.rumah_bujang)!;
    const sill = toWorld(h, w[1][0], w[1][1], w[1][2]!);
    const inside = toWorld(h, w[0][0], w[0][1], w[0][2]!);
    for (let k = 0; k < 10; k++) m.update(0.1, NIGHT, far, false, [], [sill]);
    expect(d.barred).toBe(false);
    expect(d.angle).toBeCloseTo(HOMES.wide);
    // in (far enough that the door swings to behind them), and it is barred again
    expect(Math.hypot(inside.x - d.mid.x, inside.z - d.mid.z)).toBeGreaterThan(HOMES.open);
    for (let k = 0; k < 10; k++) m.update(0.1, NIGHT, far, false, [], [inside]);
    expect(d.barred).toBe(true);
    expect(d.angle).toBe(0);
    // not for a stranger at the door, nor for one of them down on the ground below it
    for (let k = 0; k < 10; k++) m.update(0.1, NIGHT, far, false, [{ x: sill.x, z: sill.z }], [{ ...sill, y: sill.y - 2 }]);
    expect(d.barred).toBe(true);
    expect(d.angle).toBe(0);
  });
  it("crouching past sleepers is quiet; standing up in their room makes them cry out", () => {
    const h = house("rumah_bujang", 1);
    const m = new Homes();
    m.setHouses([h]);
    const inside = toWorld(h, 0, 0, 1.6);
    expect(m.update(0.1, NIGHT, inside, true, []).shout).toBeNull();
    expect(m.update(0.1, NIGHT, inside, false, []).shout).not.toBeNull();
    expect(m.shouted(h.i)).toBe(true);
  });
  it("a sleeper woken by the forced door cries out even at a crouch", () => {
    const h = house("rumah_bujang", 1);
    const m = new Homes();
    m.setHouses([h]);
    m.force(m.doors[0], () => 0);
    const inside = toWorld(h, 0, 0, 1.6);
    expect(m.update(0.1, NIGHT, inside, true, []).shout).not.toBeNull();
  });
  it("an empty house is free to walk into and sleep in", () => {
    const h = house("teratak", 0);
    const m = new Homes();
    m.setHouses([h]);
    const inside = toWorld(h, 0, 0, 0.8);
    expect(m.update(0.1, NIGHT, inside, false, []).shout).toBeNull();
    expect(m.people.every((q) => !q)).toBe(true);
  });
  it("sleepers lie in the room at night, sit indoors at dusk", () => {
    const h = house("rumah_nelayan", 2);
    const m = new Homes();
    m.setHouses([h]);
    m.update(0.1, NIGHT, far, false, []);
    const night = m.people.filter((q) => q);
    expect(night.length).toBe(household(h));
    expect(night.every((q) => q!.lie && roomAt(h, q!.x, q!.y, q!.z) === 0)).toBe(true);
    m.update(0.1, DUSK, far, false, []);
    expect(m.people.filter((q) => q).every((q) => q!.pose === "bersila" && !q!.lie)).toBe(true);
  });
  it("the serambi house has its kitchen door too", () => {
    const m = new Homes();
    m.setHouses([house("rumah_serambi", 1)]);
    expect(m.doors.length).toBe(2);
  });
});

describe('shops', () => {
  it('shutters are down by day and walking in is no crime', () => {
    const h = house('kedai_kecil', 1);
    const m = new Homes();
    m.setHouses([h]);
    const front = m.doors.find((d) => d.door.shutters)!;
    for (let k = 0; k < 10; k++) m.update(0.1, NOON, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(front.barred).toBe(false);
    expect(front.angle).toBeCloseTo(HOMES.wide);
    const inside = toWorld(h, 0, 0, 0.82);
    expect(m.update(0.1, NOON, inside, false, []).shout).toBeNull();
  });
  it('from dusk the shutters are up and barred, even in an empty shop', () => {
    const h = house('kedai_cina', 0);
    const m = new Homes();
    m.setHouses([h]);
    const front = m.doors.find((d) => d.door.shutters)!;
    const back = m.doors.find((d) => !d.door.shutters)!;
    for (let k = 0; k < 10; k++) m.update(0.1, DUSK, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(front.barred).toBe(true);
    expect(front.angle).toBe(0);
    expect(front.boxes.length).toBeGreaterThanOrEqual(20);
    m.update(0.1, NIGHT, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(back.barred).toBe(false); // nobody home to bar the back
  });
  it('the shop family sleeps behind the shutters and cries out at an intruder', () => {
    const h = house('kedai_deret', 1);
    const m = new Homes();
    m.setHouses([h]);
    expect(m.doors.length).toBe(5);
    const inside = toWorld(h, 0, 0, 0.92);
    expect(m.update(0.1, NIGHT, inside, false, []).shout).not.toBeNull();
  });
  it('a stall has its trader by day and no one at night', () => {
    const h = house('gerai', 1);
    const m = new Homes();
    m.setHouses([h]);
    m.update(0.1, NOON, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.people.filter((q) => q).length).toBe(household(h));
    m.update(0.1, NIGHT, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.people.every((q) => !q)).toBe(true);
    expect(m.doors.length).toBe(0);
  });
});

describe("rumah ulama", () => {
  const h: HouseAt = { i: 1, asset: "rumah_ulama", x: 50, y: 2, z: 60, yaw: 1.2 };
  it("always home: four of them, teaching in the balai by day, asleep in the rumah ibu by night", () => {
    expect(household(h)).toBe(4);
    expect(atHome(h, "day")).toBe(4);
    const m = new Homes();
    m.setHouses([h]);
    m.update(0.1, NOON, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.people.filter((q) => q).length).toBe(4);
    m.update(0.1, NIGHT, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.people.filter((q) => q).every((q) => q!.lie && roomAt(h, q!.x, q!.y, q!.z) === 0)).toBe(true);
  });
  it("the balai is open to walk into; the rumah ibu is barred at night", () => {
    const m = new Homes();
    m.setHouses([h]);
    const balai = toWorld(h, 10, -0.5, 1.0);
    expect(m.update(0.1, NOON, balai, false, []).shout).toBeNull();
    m.update(0.1, NIGHT, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.doors[0].barred).toBe(true);
  });
});

describe("lamps", () => {
  const at = { x: 120.4, z: -35.2 };

  it("each household lights at its own hour of the evening, and no house is lit by day", () => {
    const hours = Array.from({ length: 40 }, (_, k) => lampHour(100 + k * 9.1, 20 - k * 4.3));
    expect(Math.min(...hours)).toBeGreaterThanOrEqual(LAMP.from);
    expect(Math.max(...hours)).toBeLessThan(LAMP.from + LAMP.span);
    expect(new Set(hours.map((h) => h.toFixed(3))).size).toBeGreaterThan(30);
    expect(lampGlow(NOON, at.x, at.z)).toBe(0);
  });

  it("is lit from its hour until it is put out before dawn", () => {
    const on = lampHour(at.x, at.z);
    expect(lampGlow(on - 0.001, at.x, at.z)).toBe(0);
    expect(lampGlow(on + LAMP.soft * 1.01, at.x, at.z)).toBe(1);
    expect(lampGlow(0.1, at.x, at.z)).toBe(1);
    expect(lampGlow(0.3, at.x, at.z)).toBe(0);
  });

  it("a person is at the lamp just before it is lit and not after", () => {
    const on = lampHour(at.x, at.z);
    expect(lampLighting(on - LAMP.lead / 2, at.x, at.z)).toBe(true);
    expect(lampLighting(on - LAMP.lead * 2, at.x, at.z)).toBe(false);
    expect(lampLighting(on + 0.0001, at.x, at.z)).toBe(false);
  });

  it("the eldest of a household lights its lamp in the evening, in the evening part of the day", () => {
    const h = house("rumah_serambi", 1);
    const m = new Homes();
    m.setHouses([h]);
    const on = lampHour(h.x, h.z);
    expect(dayPart(on - LAMP.lead / 2)).toBe("evening");
    m.update(0.1, on - LAMP.lead / 2, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.people.filter(Boolean).some((q) => q!.pose === "light")).toBe(true);
    m.update(0.1, on + 0.002, { x: 1e4, y: 0, z: 1e4 }, false, []);
    expect(m.people.filter(Boolean).some((q) => q!.pose === "light")).toBe(false);
  });
});

describe("the way out of a house", () => {
  it("goes from inside the front door down its stair to the ground before it", () => {
    for (const [name, k] of Object.entries(HOUSES)) {
      const w = wayOut(k);
      if (k.stall) {
        expect(w).toBeNull();
        continue;
      }
      expect(w, name).not.toBeNull();
      const first = w![0];
      const last = w![w!.length - 1];
      // starts inside a room, on its floor, beyond where the door swings open (so it swings to behind whoever goes in)
      const h: HouseAt = { i: 0, asset: name, x: 0, y: 0, z: 0, yaw: 0 };
      const p = toWorld(h, first[0], first[1], first[2]!);
      expect(roomAt(h, p.x, p.y, p.z), name).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(first[0] - w![1][0], first[1] - w![1][1]), name).toBeGreaterThan(HOMES.open);
      // ends on the ground, outside every room
      expect(last[2]).toBeNull();
      const q = toWorld(h, last[0], last[1], 0);
      expect(roomAt(h, q.x, 0.8, q.z), name).toBe(-1);
      // and never climbs on the way out
      for (let i = 1; i < w!.length; i++) if (w![i][2] !== null) expect(w![i][2]!, name).toBeLessThanOrEqual(w![i - 1][2]! + 1e-9);
    }
  });
});
