import { describe, expect, it } from "vitest";
import { Crowd, isWoman, seeded, type Person } from "./folk";
import { JEMAAH, Jemaah, type PrayerNow, type Town } from "./jemaah";
import { HALLS, PRAYER, prayerPose, type PrayerId } from "./prayer";
import { HOUSES as KINDS, toWorld, wayOut, type HouseAt } from "./homes";
import { nearestOnRoads, road } from "./roads";
import { DAY } from "./daycycle";
import type { Box, Vec2 } from "./logic";

// a masjid at the middle (its door and steps to the south, game -z), four kampung houses round it, a surau further off
// to the east, and a road along z = -40 south of them all
const MASJID: HouseAt = { i: 1, asset: "masjid", x: 0, y: 0, z: 0, yaw: 0 };
const SURAU: HouseAt = { i: 2, asset: "surau_kecil", x: 70, y: 0, z: -20, yaw: 0 };
const HOUSES: HouseAt[] = [
  { i: 10, asset: "rumah_bujang", x: 25, y: 0, z: -25, yaw: 0 },
  { i: 11, asset: "rumah_bujang", x: -25, y: 0, z: -25, yaw: 0 },
  { i: 12, asset: "rumah_serambi", x: 30, y: 0, z: 15, yaw: 0 },
  { i: 13, asset: "rumah_bujang", x: -30, y: 0, z: 15, yaw: 0 },
];
const box = (x0: number, z0: number, x1: number, z1: number, h: number): Box => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, minY: -1, maxY: h });
// the masjid on its plinth (Blender x ±11, y -17.1..11.5 is game x ∓11, z -17.1..11.5), each house a block
const SOLID: Box[] = [box(-11, -17.1, 11, 11.5, 1.1), box(67, -23, 73, -17, 1.3), ...HOUSES.map((h) => box(h.x - 3, h.z - 2.3, h.x + 3, h.z + 2.3, 3))];
const town = (halls = [MASJID, SURAU]): Town => ({
  halls: (x, z, r) => halls.filter((h) => Math.hypot(h.x - x, h.z - z) < r).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)),
  houses: (x, z, r) => HOUSES.filter((h) => Math.hypot(h.x - x, h.z - z) < r),
  *solid(x, z, r, out) {
    for (const b of SOLID) {
      if (b.maxX > x - r && b.minX < x + r && b.maxZ > z - r && b.minZ < z + r) out.push(b);
      yield;
    }
  },
  ground: () => 0,
  dry: () => true,
  ready: true,
});
const ROAD = road([
  { x: -90, z: -40 },
  { x: 90, z: -40 },
]);
const now = (id: PrayerId, t: number, key = `1:${id}`): PrayerNow | null =>
  t < (PRAYER.gather + PRAYER.last) * DAY.length ? { key, id, t, gather: PRAYER.gather * DAY.length, last: PRAYER.last * DAY.length } : null;

/** the crowd and the jemaah run together, as the engine runs them, from `from` to `to` seconds after the azan */
function run(c: Crowd, j: Jemaah, p: Vec2, id: PrayerId, from: number, to: number, look?: (t: number) => void) {
  for (let t = from; t < to; t += 0.1) {
    c.update(0.1, p, 16, () => 0);
    j.step(0.1, p, now(id, t));
    look?.(t);
  }
}

/**
 * Everyone in the crowd, step by step: nobody jumps from one place to another, and whoever goes from it goes in at a
 * house's door or out of the player's sight (well off), never in front of them.
 */
function watcher(c: Crowd, p: Vec2) {
  const doors = HOUSES.map((h) => {
    const d = wayOut(KINDS[h.asset])![1];
    return toWorld(h, d[0], d[1], 0);
  });
  const last = new Map<Person, Vec2>();
  let jumps = 0;
  let vanished = 0;
  let appeared = 0;
  let first = true;
  return {
    look() {
      const now = new Set(c.people.filter((q): q is Person => !!q));
      if (!first)
        for (const q of now)
          if (!last.has(q) && !doors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 0.3) && Math.hypot(q.x - p.x, q.z - p.z) < 29) appeared++;
      first = false;
      for (const [q, was] of last)
        if (!now.has(q)) {
          last.delete(q);
          const atDoor = doors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 0.3);
          if (!atDoor && Math.hypot(q.x - p.x, q.z - p.z) < 29) vanished++;
        } else if (Math.hypot(q.x - was.x, q.z - was.z) > 0.5) jumps++;
      for (const q of now) last.set(q, { x: q.x, z: q.z });
    },
    get jumps() {
      return jumps;
    },
    get vanished() {
      return vanished;
    },
    get appeared() {
      return appeared;
    },
  };
}
const sitting = (j: Jemaah) => j.members.filter((m) => m.state === "sit");
const inHall = (q: Person, h = MASJID) => {
  const hall = HALLS[h.asset];
  // within the walls (the hall's frame: Blender x, y)
  const bx = h.x - q.x;
  const by = q.z - h.z;
  return Math.abs(bx) < hall.w / 2 + 0.3 && Math.abs(by) < hall.d / 2 + 0.3 && Math.abs(q.y - (h.y + hall.floor)) < 0.05;
};

describe("the jemaah", () => {
  const p = { x: 0, z: -45 };

  it("walk to the masjid at the azan, sit in the rows till the iqamah, pray together, and go home or back to the road", () => {
    const c = new Crowd([ROAD], seeded(1));
    const j = new Jemaah(c, town([MASJID]), seeded(2));
    c.update(0.1, p, 16, () => 0);
    const w = watcher(c, p);
    w.look();
    const street = c.live.slice();
    const men = street.filter((q) => !isWoman(c.people.indexOf(q)));
    // just after the azan: the imam, and a few in already
    run(c, j, p, "zohor", 0, 1.5, () => w.look());
    const quota = Math.round(HALLS.masjid.max * 0.4);
    expect(sitting(j).length).toBeGreaterThanOrEqual(2);
    expect(sitting(j).length).toBeLessThan(quota / 2);
    const imam = j.members.find((m) => m.imam)!;
    expect(imam.state).toBe("sit");
    expect(imam.q.ulama).toBe(true);
    for (const m of sitting(j)) expect(inHall(m.q)).toBe(true);
    // men off the street set out; no woman does
    const going = street.filter((q) => q.busy);
    expect(going.length).toBeGreaterThan(0);
    for (const q of going) expect(men).toContain(q);
    // more come out of the houses round, at their doors, and nobody walks through a house or up the plinth's side
    const doors = HOUSES.map((h) => {
      const d = wayOut(KINDS[h.asset])![1];
      return toWorld(h, d[0], d[1], 0);
    });
    let outOfDoors = 0;
    const seen = new Set<Person>();
    run(c, j, p, "zohor", 1.5, PRAYER.gather * DAY.length + 8, () => {
      w.look();
      for (const m of j.members) {
        if (!seen.has(m.q)) {
          seen.add(m.q);
          if (doors.some((d) => Math.hypot(d.x - m.q.x, d.z - m.q.z) < 0.2)) outOfDoors++;
        }
        if (m.state !== "come" && m.state !== "go") continue;
        if (Math.abs(m.q.y) > 0.05) continue; // on steps or a floor: the scripted way in
        for (const b of SOLID) expect(m.q.x > b.minX + 0.05 && m.q.x < b.maxX - 0.05 && m.q.z > b.minZ + 0.05 && m.q.z < b.maxZ - 0.05).toBe(false);
      }
    });
    expect(outOfDoors).toBeGreaterThan(2);
    // most are in by the iqamah and a little after (the masjid is big: some are still on the way to their places, and
    // a few come late and join in), each in a place of their own, all praying the same posture
    const s = sitting(j);
    const indoors = j.members.filter((m) => m.state === "sit" || (m.q.y > 1 && m.q.z > -9)).length;
    expect(indoors).toBeGreaterThan(quota * 0.6);
    expect(s.length).toBeGreaterThan(quota * 0.3);
    expect(new Set(s.map((m) => `${m.q.x.toFixed(2)},${m.q.z.toFixed(2)}`)).size).toBe(s.length);
    const t = PRAYER.gather * DAY.length + 8;
    for (const m of s.filter((o) => o.state === "sit")) {
      expect(inHall(m.q)).toBe(true);
      expect(m.q.pose).toBe(prayerPose(t - PRAYER.gather * DAY.length, m.imam));
    }
    // everyone in their place by the middle of the prayer
    run(c, j, p, "zohor", t, (PRAYER.gather + PRAYER.last * 0.6) * DAY.length, () => w.look());
    expect(sitting(j).length).toBeGreaterThan(quota * 0.9);
    // to the end of the prayer, then a minute and a half after
    run(c, j, p, "zohor", (PRAYER.gather + PRAYER.last * 0.6) * DAY.length, (PRAYER.gather + PRAYER.last) * DAY.length, () => w.look());
    run(c, j, p, "zohor", (PRAYER.gather + PRAYER.last) * DAY.length, (PRAYER.gather + PRAYER.last) * DAY.length + 90, () => w.look());
    // nobody popped from one place to another, nor in or out of the street, in front of the player
    expect(w.jumps).toBe(0);
    expect(w.vanished).toBe(0);
    expect(w.appeared).toBe(0);
    // all gone: the passers-by back on the road, the rest home through their doors or on along the road
    expect(j.members.length).toBe(0);
    expect(c.live.filter((q) => q.busy)).toHaveLength(0);
    // and whoever was let onto the road walks on (one come out of a house had no pace of their own)
    for (const q of c.live) expect(q.speed).toBeGreaterThan(0);
    for (const q of going) if (c.live.includes(q)) expect(nearestOnRoads([ROAD], q.x, q.z)!.d).toBeLessThan(2.5);
  });

  it("files out the door one at a time, after a while for the doa, the imam last", () => {
    const c = new Crowd([ROAD], seeded(5));
    const j = new Jemaah(c, town([MASJID]), seeded(6));
    // the player comes by during the prayer: the masjid is full already
    run(c, j, p, "asar", PRAYER.gather * DAY.length + 5, (PRAYER.gather + PRAYER.last) * DAY.length);
    const n = sitting(j).length;
    expect(n).toBe(Math.round(HALLS.masjid.max * 0.4));
    const left: number[] = [];
    let imamAt = 0;
    const end = (PRAYER.gather + PRAYER.last) * DAY.length;
    let close = 0;
    run(c, j, p, "asar", end, end + 60, (t) => {
      const goers = j.members.filter((m) => m.state === "go");
      left.push(n - sitting(j).length);
      if (!imamAt && !j.members.some((m) => m.imam && m.state === "sit")) imamAt = t - end;
      // nobody on the steps or in the doorway with another just at their back going the same way
      const door = goers.filter((m) => m.q.y > 0.05 && Math.abs(m.q.x) < 3 && m.q.z < -8.5);
      for (const a of door) for (const b of door) if (a !== b && Math.hypot(a.q.x - b.q.x, a.q.z - b.q.z) < JEMAAH.gap * 0.6) close++;
    });
    // some at once, some after the doa: not all in the first seconds
    expect(left[20]).toBeGreaterThan(0);
    expect(left[20]).toBeLessThan(n);
    expect(imamAt).toBeGreaterThan(12);
    expect(close).toBe(0);
  });

  it("fills only the masjid for the Jumaat, the men coming from further", () => {
    const c = new Crowd([ROAD], seeded(7));
    const j = new Jemaah(c, town(), seeded(8));
    run(c, j, p, "jumaat", 0, 3);
    expect(j.open).toBe(1);
    expect(j.members.every((m) => Math.hypot(m.q.x - SURAU.x, m.q.z - SURAU.z) > 6 || m.state === "come")).toBe(true);
    // and the surau for the others
    const d = new Crowd([ROAD], seeded(9));
    const k = new Jemaah(d, town(), seeded(10));
    run(d, k, p, "asar", 0, 3);
    expect(k.open).toBe(2);
  });

  it("turns back on the way when the time is gone (a rest), and anyone inside sits and then goes", () => {
    const c = new Crowd([ROAD], seeded(17));
    const j = new Jemaah(c, town([MASJID]), seeded(18));
    // on till someone is inside on the way to their place, with others still on the way there
    let t = 0;
    for (; t < PRAYER.gather * DAY.length && !j.members.some((m) => m.state === "come" && m.place >= 0); t += 0.1) {
      c.update(0.1, p, 16, () => 0);
      j.step(0.1, p, now("zohor", t));
    }
    const coming = j.members.filter((m) => m.state === "come");
    const placed = coming.filter((m) => m.place >= 0);
    expect(placed.length).toBeGreaterThan(0);
    expect(coming.length).toBeGreaterThan(placed.length);
    // the time is skipped past the prayer: nobody jumps from where they are, nor is gone from inside the hall
    const last = new Map(j.members.map((m) => [m.q, { x: m.q.x, z: m.q.z }]));
    const gone = new Set<Person>();
    for (t = 0; t < 120; t += 0.1) {
      c.update(0.1, p, 16, () => 0);
      j.step(0.1, p, null);
      for (const [q, was] of last) {
        if (c.people.includes(q)) {
          expect(Math.hypot(q.x - was.x, q.z - was.z)).toBeLessThan(0.5);
          last.set(q, { x: q.x, z: q.z });
        } else if (!gone.has(q)) {
          gone.add(q);
          expect(inHall(q)).toBe(false);
        }
      }
    }
    expect(j.members.length).toBe(0);
    expect(c.people.filter((q) => q?.busy)).toHaveLength(0);
  });

  it("stays on between Maghrib and Isyak", () => {
    const c = new Crowd([ROAD], seeded(11));
    const j = new Jemaah(c, town([MASJID]), seeded(12));
    const end = (PRAYER.gather + PRAYER.last) * DAY.length;
    run(c, j, p, "maghrib", PRAYER.gather * DAY.length + 2, end);
    const before = sitting(j).length;
    // Isyak's azan as Maghrib's time ends
    for (let t = 0; t < 4; t += 0.1) {
      c.update(0.1, p, 16, () => 0);
      j.step(0.1, p, now("isyak", t, "1:isyak"));
    }
    expect(sitting(j).length).toBeGreaterThan(before * 0.5);
    expect(j.members.find((m) => m.imam)?.state).toBe("sit");
  });

  it("takes fright: in the street they run, in the hall they crouch where they are", () => {
    const c = new Crowd([ROAD], seeded(13));
    const j = new Jemaah(c, town([MASJID]), seeded(14));
    run(c, j, p, "zohor", 0, 20);
    const inside = sitting(j).map((m) => m.q);
    const out = j.members.filter((m) => m.state === "come" && Math.abs(m.q.y) < 0.01).map((m) => m.q);
    expect(inside.length).toBeGreaterThan(0);
    expect(out.length).toBeGreaterThan(0);
    c.scare({ x: 0, z: 0 }, 200);
    run(c, j, p, "zohor", 20, 21);
    for (const q of inside) {
      expect(q.cower).toBe(true);
      expect(q.busy).toBe(true);
      expect(inHall(q)).toBe(true);
    }
    for (const q of out) expect(q.busy).toBe(false);
  });

  it("is not one to talk to while sitting or praying, and lets go of everyone far off", () => {
    const c = new Crowd([ROAD], seeded(15));
    const j = new Jemaah(c, town([MASJID]), seeded(16));
    run(c, j, p, "zohor", 0, 3);
    const m = sitting(j)[0];
    expect(Jemaah.still(m.q)).toBe(true);
    const walker = j.members.find((o) => o.state === "come");
    if (walker) expect(Jemaah.still(walker.q)).toBe(false);
    // the player rides off a long way
    const far = { x: 0, z: -400 };
    for (let t = 3; t < 6; t += 0.1) {
      c.update(0.1, far, 16, () => 0);
      j.step(0.1, far, now("zohor", t));
    }
    expect(j.members.length).toBe(0);
    expect(c.people.filter((q) => q?.busy)).toHaveLength(0);
  });
});
