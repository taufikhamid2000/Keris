// Orang istana: the Sultan's court in the balairung and the household of the inner house behind it (scripts/blender/
// balairung.py and istana.py), on the open map.
//
// From morning till the evening the Sultan sits in state on his throne, his dayang either side of him on the dais, the
// Bendahara and a minister on the step before it, the chiefs on their raised platforms along the walls and courtiers
// on the floor by the carpet, all facing in. Hulubalang stand inside the hall's door and at the head of the grand
// stair, day and night; others sit off duty in their hall in the left wing, beyond which two scribes write. Behind, in
// the inner house, the consort sits with her ladies, one weaving, and the cook pounds rice in the kitchen. By night the
// hall is empty but for its guard: the Sultan and the consort sleep in their beds, two dayang on the mats of the
// central room and two hulubalang on theirs.
//
// The household changes over only out of the player's sight: never while they are up in the Istana, so nobody
// vanishes from a room they are in or looking into. Far from it there is no one, and coming back the court is found as
// the hour has it.
import type { Anim } from "./models";
import type { Kind, Person } from "./folk";
import { facing, toHouse, toWorld, type HouseAt } from "./homes";

/** where the Istana stands on the open map (it is looked for near here), and its asset */
export const ISTANA = { x: -406.7, z: -366.7, asset: "istana" };

export const COURT = {
  /** the court sits from this day fraction to this (about seven in the morning till Maghrib) */
  day: [0.29, 0.79] as const,
  /** within this of the Istana its people are there (and drawn) */
  near: 110,
};

/** the Istana's floors (its Blender frame, from balairung.py and istana.py) */
const F = 2.4;
const F2 = 6.0;
const ANJUNG = 2.0;

export type CourtSet = "day" | "night";

/** a place in the Istana's Blender frame (x, y, height), what is done there, the way faced (a Blender direction) */
interface Seat {
  bx: number;
  by: number;
  z: number;
  pose: Anim | "lie";
  fx: number;
  fy: number;
  /** the figure worn */
  kind: Kind;
  /** by day, by night, or always there */
  when: CourtSet | "both";
  /** kept on Low quality (phones); the rest are left out there */
  core?: boolean;
  /** what they are, for the tests */
  who: string;
}

const seat = (who: string, kind: Kind, when: Seat["when"], bx: number, by: number, z: number, pose: Seat["pose"], fx: number, fy: number, core = false): Seat => ({ who, kind, when, bx, by, z, pose, fx, fy, core });

export const SEATS: readonly Seat[] = [
  // the balairung by day: the Sultan cross-legged on the throne's cushion, facing down the hall
  seat("sultan", "sultan", "day", 0, 4.15, F + 1.595, "bersila", 0, -1, true),
  seat("dayang", "dayang", "day", -2.0, 3.55, F + 0.9, "bersila", 0, -1),
  seat("dayang", "dayang", "day", 2.0, 3.55, F + 0.9, "bersila", 0, -1),
  // the Bendahara and a minister on the step either side of the dais stair
  seat("chief", "penghulu", "day", -2.0, 2.3, F + 0.4, "bersila", 0, -1, true),
  seat("chief", "penghulu", "day", 2.0, 2.3, F + 0.4, "bersila", 0, -1, true),
  // the chiefs on their platforms against their bolsters, facing the aisle
  seat("chief", "penghulu", "day", -7.0, 2.0, F + 0.32, "bersila", 1, 0, true),
  seat("chief", "penghulu", "day", 7.0, 2.0, F + 0.32, "bersila", -1, 0, true),
  seat("chief", "penghulu", "day", -7.0, -2.2, F + 0.32, "bersila", 1, 0),
  seat("chief", "penghulu", "day", 7.0, -2.2, F + 0.32, "bersila", -1, 0),
  // courtiers on the floor either side of the carpet, facing the throne
  seat("courtier", "courtier", "day", -1.7, -1.4, F, "bersila", 0, 1, true),
  seat("courtier", "courtier", "day", 1.7, -1.4, F, "bersila", 0, 1, true),
  seat("courtier", "courtier", "day", -1.7, -3.2, F, "bersila", 0, 1),
  seat("courtier", "courtier", "day", 1.7, -3.2, F, "bersila", 0, 1),
  // the hulubalang: inside the hall's door facing across it, and at the head of the grand stair facing out
  seat("hulubalang", "hulubalang", "both", -1.55, -6.3, F, "idle", 1, 0, true),
  seat("hulubalang", "hulubalang", "both", 1.55, -6.3, F, "idle", -1, 0, true),
  seat("hulubalang", "hulubalang", "both", -1.9, -15.3, ANJUNG, "idle", 0, -1, true),
  seat("hulubalang", "hulubalang", "both", 1.9, -15.3, ANJUNG, "idle", 0, -1, true),
  // the inner house by day: the consort behind the low table in the central room, her ladies, the cook in the kitchen
  seat("permaisuri", "permaisuri", "day", 0, 25.5, F + 0.06, "bersila", 0, -1, true),
  seat("dayang", "dayang", "day", -1.9, 25.9, F + 0.03, "weave", 1, 0),
  seat("dayang", "dayang", "day", 1.9, 23.0, F + 0.03, "bersila", -1, 0, true),
  seat("cook", "woman", "day", 19.4, 27.6, F, "pound", 0, 1),
  // in the wings: two hulubalang off duty on their mats in their hall, and two scribes at their desks
  seat("warrior", "hulubalang", "day", -18.25, 5.3, F + 0.02, "bersila", 0, -1),
  seat("warrior", "hulubalang", "day", -16.9, -5.3, F + 0.02, "bersila", 0, 1),
  seat("scribe", "courtier", "day", -24.2, -4.35, F + 0.08, "bersila", 0, 1),
  seat("scribe", "courtier", "day", -24.2, 4.35, F + 0.08, "bersila", 0, -1),
  // by night: the Sultan in his bed in the chamber upstairs, the consort in hers, two dayang on the central room's mats
  // (a sleeper lies with the head the way they do not face, on the pillows)
  seat("sultan", "sultan", "night", -1.0, 27.45, F2 + 0.86, "lie", 0, -1, true),
  seat("permaisuri", "permaisuri", "night", -6.0, 26.2, F + 0.56, "lie", 0, -1, true),
  seat("dayang", "dayang", "night", -1.9, 21.6, F + 0.03, "lie", 0, -1, true),
  seat("dayang", "dayang", "night", 1.9, 21.6, F + 0.03, "lie", 0, -1),
  seat("warrior", "hulubalang", "night", -19.6, 4.85, F + 0.02, "lie", 0, -1),
  seat("warrior", "hulubalang", "night", -16.9, -4.85, F + 0.02, "lie", 0, 1),
];

/** the set of the hour */
export const courtSet = (f: number): CourtSet => (f >= COURT.day[0] && f < COURT.day[1] ? "day" : "night");

/** the player up in the Istana (its floors, the anjung or the upper stair), where they might see a room */
export function inIstana(h: HouseAt, p: { x: number; y: number; z: number }): boolean {
  const { bx, by } = toHouse(h, p.x, p.z);
  return Math.abs(bx) < 29 && by > -21 && by < 35 && p.y > h.y + 0.4;
}

export class Court {
  /** one slot per seat, day and night together, so each keeps its figure */
  readonly people: (Person | null)[] = SEATS.map(() => null);
  /** the set placed, or null when no one is (far away) */
  set: CourtSet | null = null;

  /** few: Low quality, the core of the court only */
  constructor(private few = false) {}

  /** The Istana (null: not on this map, or not in yet), the day's fraction and the player. */
  update(h: HouseAt | null, f: number, p: { x: number; y: number; z: number }): void {
    if (!h || Math.hypot(p.x - h.x, p.z - h.z) > COURT.near) {
      if (this.set) this.people.fill(null);
      this.set = null;
      return;
    }
    const want = courtSet(f);
    if (want === this.set) return;
    // the household changes over only where the player cannot see it
    if (this.set && inIstana(h, p)) return;
    this.place(h, want);
  }

  private place(h: HouseAt, set: CourtSet) {
    SEATS.forEach((s, i) => {
      if ((s.when !== set && s.when !== "both") || (this.few && !s.core)) this.people[i] = null;
      // those there either way stay as they are
      else if (!(this.people[i] && s.when === "both")) this.people[i] = person(h, s);
    });
    this.set = set;
  }
}

function person(h: HouseAt, s: Seat): Person {
  const at = toWorld(h, s.bx, s.by, s.z);
  const lie = s.pose === "lie";
  return {
    road: -1,
    s: 0,
    dir: 1,
    side: 0,
    speed: 0,
    x: at.x,
    y: at.y + (lie ? 0.12 : 0),
    z: at.z,
    yaw: facing(h, s.fx, s.fy),
    idle: 0,
    fear: 0,
    from: null,
    pace: 0,
    cower: false,
    pose: s.pose === "lie" ? "idle" : s.pose,
    lie,
    kind: s.kind,
  };
}
