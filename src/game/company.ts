// The named people of the town (kenalan.ts) in their places round the player: each where the hour has them, coming and
// going only out of the player's sight. No three.js of its own; engine/kenalan.ts draws them.
import type { Person } from "./folk";
import { facing, toWorld, type DayPart, type HouseAt } from "./homes";
import { KENALAN, SITES, seatOf, type Done, type Kenalan, type KenalanId, type Seat, type Site } from "./kenalan";
import type { Vec2 } from "./logic";

export const NEAR = {
  /** their places within this of the player are peopled */
  live: 75,
  /** nobody comes or goes at a place within this of them */
  seen: 40,
  /** spoken to, they turn to the player; back to what they were at once the player is this far off */
  turn: 5,
};

export class Company {
  /** one slot each, so each keeps their figure */
  readonly people: (Person | null)[] = KENALAN.map(() => null);
  private seats: (Seat | null)[] = KENALAN.map(() => null);
  private yaws: number[] = KENALAN.map(() => 0);
  /** the day spots they have, by house: "<placement index>:<spot>" (homes.ts leaves them free) */
  readonly taken = new Set<string>();

  /** `find` gives a site's house once it is in (null: not yet). */
  update(find: (s: Site) => HouseAt | null, part: DayPart, done: Done, p: Vec2): void {
    KENALAN.forEach((k, i) => {
      const want = seatOf(k.id, part, done);
      const was = this.seats[i];
      const off = (s: Seat) => Math.hypot(SITES[s.site].x - p.x, SITES[s.site].z - p.z);
      if (was) {
        if (was === want || same(was, want)) {
          const q = this.people[i]!;
          if (Math.hypot(q.x - p.x, q.z - p.z) > NEAR.turn) q.yaw = this.yaws[i];
          if (off(was) <= NEAR.live) return;
        } else if (off(was) < NEAR.seen || off(want) < NEAR.seen) return;
      }
      const h = off(want) <= NEAR.live ? find(SITES[want.site]) : null;
      this.seats[i] = h ? want : null;
      const q = (this.people[i] = h ? person(h, want, k) : null);
      if (q) this.yaws[i] = q.yaw;
    });
    this.taken.clear();
    this.seats.forEach((s, i) => {
      if (s?.spot !== undefined) this.taken.add(`${this.people[i]!.house}:${s.spot}`);
    });
  }

  idOf(q: Person): KenalanId | null {
    const i = this.people.indexOf(q);
    return i < 0 ? null : KENALAN[i].id;
  }
}

const same = (a: Seat, b: Seat) => a.site === b.site && a.bx === b.bx && a.by === b.by && a.pose === b.pose;

function person(h: HouseAt, s: Seat, k: Kenalan): Person {
  const q = toWorld(h, s.bx, s.by, s.z);
  const lie = s.pose === "lie";
  return {
    road: -1,
    s: 0,
    dir: 1,
    side: 0,
    speed: 0,
    x: q.x,
    y: q.y + (lie ? 0.12 : 0),
    z: q.z,
    yaw: facing(h, s.fx ?? 0, s.fy ?? -1),
    idle: 0,
    fear: 0,
    from: null,
    pace: 0,
    cower: false,
    pose: s.pose === "lie" ? "idle" : s.pose,
    lie,
    house: h.i,
    asset: h.asset,
    kind: k.kind,
    size: k.size,
  };
}
