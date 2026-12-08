import { describe, expect, it } from "vitest";
import { DAY } from "./daycycle";
import { HALLS, HALL_DOORS, PRAYERS, PRAYER, PRAYED, isFriday, prayerAt, prayerPose, rows, share, silatOn, silatPose } from "./prayer";

describe("the prayers", () => {
  it("come at their hours, the Friday midday one the Jumaat", () => {
    expect(prayerAt(0.4, false)).toBeNull();
    expect(prayerAt(0.546, false)?.id).toBe("zohor");
    expect(prayerAt(0.546, true)?.id).toBe("jumaat");
    expect(prayerAt(0.801, true)?.id).toBe("maghrib");
    for (const p of PRAYERS) {
      // from the azan, through the gathering and the prayer
      expect(prayerAt(p.f + 0.001, false)?.since).toBeCloseTo(0.001);
      expect(prayerAt(p.f + PRAYER.gather + PRAYER.last - 0.001, false)?.id).toBe(p.id);
      expect(prayerAt(p.f + PRAYER.gather + PRAYER.last + 0.001, false)?.id ?? null).not.toBe(p.id);
    }
    // one prayer's time is over before the next azan
    for (let i = 1; i < PRAYERS.length; i++) expect(PRAYERS[i - 1].f + PRAYER.gather + PRAYER.last).toBeLessThanOrEqual(PRAYERS[i].f + 1e-9);
    expect(isFriday(1)).toBe(true);
    expect(isFriday(8)).toBe(true);
    expect(isFriday(2)).toBe(false);
  });

  it("the Jumaat fills the masjid and empties the surau", () => {
    expect(share("masjid", "jumaat")).toBe(1);
    expect(share("surau_kecil", "jumaat")).toBe(0);
    expect(share("surau_kecil", "maghrib")).toBeGreaterThan(share("masjid", "subuh"));
  });

  it("stands the imam before the mihrab and the rest in rows behind, inside the hall", () => {
    const r = rows("masjid", 60);
    expect(r).toHaveLength(60);
    expect(r[0].imam).toBe(true);
    expect(r.filter((q) => q.imam)).toHaveLength(1);
    const h = HALLS.masjid;
    for (const q of r) {
      expect(Math.abs(q.bx)).toBeLessThan(h.w / 2);
      expect(Math.abs(q.by)).toBeLessThan(h.d / 2);
      if (!q.imam) expect(q.by).toBeLessThan(r[0].by);
    }
    // no two in the same place
    expect(new Set(r.map((q) => `${q.bx},${q.by}`)).size).toBe(r.length);
    // a small surau holds no more than it can
    expect(rows("surau_kecil", 50).length).toBeLessThan(50);
  });

  it("are gone into by each hall's door, from the ground up its steps to its floor", () => {
    for (const [asset, door] of Object.entries(HALL_DOORS)) {
      const h = HALLS[asset];
      expect(h).toBeDefined();
      // just inside, on the floor, and out on the ground before the steps, outside the hall
      expect(door[0][2]).toBeCloseTo(h.floor, 1);
      expect(door[door.length - 1][2]).toBeNull();
      expect(Math.abs(door[0][1])).toBeLessThan(h.d / 2);
      expect(door[door.length - 1][1]).toBeLessThan(-h.d / 2 - 1);
      // always going out, and never up on the way out
      for (let i = 1; i < door.length; i++) {
        expect(door[i][1]).toBeLessThan(door[i - 1][1]);
        if (door[i][2] !== null) expect(door[i][2]!).toBeLessThanOrEqual(door[i - 1][2]! + 1e-9);
      }
    }
  });

  it("go through each rakaat together, the imam a beat ahead, and sit after the second", () => {
    const seen: string[] = [];
    for (let t = 0; t < 41; t += 0.1) if (seen[seen.length - 1] !== prayerPose(t, false)) seen.push(prayerPose(t, false));
    const rakaat = ["qiyam", "rukuk", "idle", "sujud", "tahiyat", "sujud"];
    expect(seen).toEqual([...rakaat, ...rakaat, "tahiyat"]);
    expect(prayerPose(5.5, false)).toBe("qiyam");
    expect(prayerPose(5.5, true)).toBe("rukuk");
    // the prayer's time holds the two rakaat and the sitting
    expect(PRAYED).toBeLessThanOrEqual(PRAYER.last * DAY.length);
  });
});

describe("silat", () => {
  it("is practised mornings and after Asar, the pairs attacking and answering in turn", () => {
    expect(silatOn(0.32)).toBe(true);
    expect(silatOn(0.5)).toBe(false);
    const seen = new Set<string>();
    for (let b = 0; b < 24; b++) seen.add(silatPose(b, 0).join("/"));
    expect(seen.has("tumbuk/tangkis")).toBe(true);
    expect(seen.has("tangkis/tumbuk")).toBe(true);
    expect(seen.has("kena/kunci")).toBe(true);
    expect(seen.has("kunci/kena")).toBe(true);
  });
});
