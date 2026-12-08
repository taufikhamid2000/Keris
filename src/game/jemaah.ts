// Ke surau: the folk at the prayer hours (prayer.ts). At the azan the men out on the streets round a masjid or a surau
// leave what they are doing and walk there, more come out of the houses round, and a few are in already with the
// imam. Each goes up the steps and in at the door, takes the next place in the rows (the front row first, from the
// middle out) and sits until the iqamah; then all stand and pray together, latecomers joining as they arrive. After
// the salam they sit a while for the doa, then get up in ones and twos and go out the way they came: passers-by back
// to the road they left, the rest home to their own doors (in at the door, and gone) or off along the road on their
// business. Between Maghrib and Isyak most stay on. A doorway or a stair is taken one at a time.
//
// They are the crowd's people (folk.ts), drawn by its figures, so no one changes clothes on the way: `busy` while they
// are here. The ways round each hall are laid once, from what stands there (footpaths.ts). Pure (no three.js).
import type { Box, Vec2 } from "./logic";
import type { Anim } from "./models";
import { FootPaths, PATHS } from "./footpaths";
import { HALLS, HALL_DOORS, PRAYED, PRAYER, prayerPose, rows, share, type PrayerId } from "./prayer";
import { HOUSES, toHouse, toWorld, wayOut, type HouseAt } from "./homes";
import { isWoman, type Crowd, type Person } from "./folk";

export const JEMAAH = {
  /** of the men on the streets near a hall, the share who go, by prayer */
  go: { subuh: 0.35, zohor: 0.45, asar: 0.45, maghrib: 0.6, isyak: 0.5, jumaat: 0.9 } as Record<PrayerId, number>,
  /** walking pace on the ground (a little brisk: the iqamah will not wait), on steps, and indoors */
  pace: [1.3, 1.6] as const,
  steps: 1.05,
  inside: 1.35,
  /** in already at the azan beside the imam, as a share of those who will come (more if the player comes later) */
  early: 0.15,
  /** with the player this near the door at the azan, only the imam and the bilal are in already */
  watched: 22,
  /** the most who come out of any one house to one prayer */
  perHouse: 3,
  /** everyone sets out in time to be there for at least this share of the prayer */
  late: 0.5,
  /** after the salam: most get up within `rise` seconds, some sit on for the doa up to `stay`; the imam last */
  rise: 9,
  stay: 24,
  /** share of those who sat on who go home (the rest go on along the road) */
  home: 0.6,
  /** seconds inside their own door before they are gone (it has swung to behind them by then) */
  indoors: 0.9,
  /** between Maghrib and Isyak, the share who stay in the hall */
  between: 0.7,
  /** a doorway or a stair is taken one at a time, this far apart */
  gap: 0.75,
  /** further than this from the player and they are let go */
  far: 190,
  /** the fewest halls' ways kept laid */
  kept: 6,
  /** milliseconds a frame spent laying the ways round a hall ahead of the azan */
  budget: 2,
  /** someone new comes out of a house, or into sight from round a corner, no nearer the player than this if they can help it */
  shy: 30,
};

/** where the folk live and walk: what the open map answers */
export interface Town {
  /** the placed halls (masjid and surau) within r of (x, z), nearest first */
  halls(x: number, z: number, r: number): HouseAt[];
  /** the placed houses and shops within r */
  houses(x: number, z: number, r: number): HouseAt[];
  /** what stands solid within r, put in out a little at a time (stepped through: the ways are laid over a few frames) */
  solid(x: number, z: number, r: number, out: Box[]): Iterator<unknown>;
  ground(x: number, z: number): number;
  dry(x: number, z: number): boolean;
  /** everything is in: the ways are laid only then, so none runs through a house still loading */
  readonly ready: boolean;
}

/** the prayer on now: its key (the day and the prayer), which it is, seconds since its azan, and the seconds of gathering and of prayer */
export interface PrayerNow {
  key: string;
  id: PrayerId;
  t: number;
  gather: number;
  last: number;
}

/** a point to walk to, and the height stood at there (null: the ground under it); narrow: the hall's steps and doorway, taken one at a time */
export interface Pt {
  x: number;
  z: number;
  y: number | null;
  narrow?: boolean;
}

/** a placed building's point (Blender frame) in game coordinates */
const at = (h: HouseAt, bx: number, by: number, bz: number | null, narrow = false): Pt => {
  const w = toWorld(h, bx, by, bz ?? 0);
  return { x: w.x, z: w.z, y: bz === null ? null : w.y, narrow };
};
const onGround = (w: Vec2[]): Pt[] => w.map((v) => ({ x: v.x, z: v.z, y: null }));
/** p is in house h, or under it (over any of its rooms, a little either side) */
const within = (h: HouseAt, p: Vec2) => {
  const { bx, by } = toHouse(h, p.x, p.z);
  return HOUSES[h.asset].rooms.some(([x0, x1, y0, y1]) => bx > x0 - 0.5 && bx < x1 + 0.5 && by > y0 - 0.5 && by < y1 + 0.5);
};
const length = (w: readonly { x: number; z: number }[]) => w.reduce((s, v, i) => (i ? s + Math.hypot(v.x - w[i - 1].x, v.z - w[i - 1].z) : 0), 0);

function turnToward(a: number, b: number, rate: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + Math.max(-rate, Math.min(rate, d));
}

/** a house the folk come out of and go home to: its way out (from the doorway to the ground before it), how far that is on foot from the hall */
interface Home {
  h: HouseAt;
  way: Pt[];
  far: number;
  /** how many have come out of it to this prayer */
  out: number;
}

/** a place in the rows: where, and the way to it from just inside the door (up the middle, along behind the row) */
interface Place {
  x: number;
  y: number;
  z: number;
  to: Pt[];
}

/** what is laid for a hall once: the ways round it, its door, its places, and the houses round it */
interface Ways {
  at: HouseAt;
  paths: FootPaths;
  /** from just inside the door out to the ground before the steps (the ways' spot) */
  door: Pt[];
  /** metres from the ground before the steps to a place in the middle of the rows */
  inLen: number;
  qibla: number;
  places: Place[];
  homes: Home[];
  used: number;
}

/** the ways round a hall being laid, a slice a frame: what stands there gathered first, then the grid */
interface Laying {
  at: HouseAt;
  door: Pt[];
  boxes: Box[];
  gather: Iterator<unknown> | null;
  paths: FootPaths | null;
}

interface Hall {
  ways: Ways;
  /** who has each place (Ways.places); the first is the imam's */
  taken: (Member | null)[];
  /** the prayer it is filled for */
  session: string;
  quota: number;
  /** places on the roads round, with a way to them */
  roads: { road: number; s: number; x: number; z: number }[];
  /** those still to come: when (seconds after the azan), and the house they come out of (none: from out of sight round about) */
  due: { t: number; home: Home | null }[];
  planned: boolean;
}

interface Member {
  /** in the order they came: of two side by side at a doorway, the first goes first */
  id: number;
  q: Person;
  hall: Hall;
  /** their place in the rows (Hall.taken), -1 while they have none */
  place: number;
  imam: boolean;
  /** a passer-by's place on the road they left */
  road: { road: number; s: number; side: number } | null;
  /** the house they came out of, or will go home to */
  home: Home | null;
  state: "come" | "sit" | "go" | "cower";
  path: Pt[];
  /** the point of the path walked to next */
  k: number;
  /** their pace on the ground */
  pace: number;
  /** on the way out: a doorway is kept in turn only among those going the same way */
  out: boolean;
  /** at the end of the path: find a place, sit in it, step back onto the road, go in at their door, or be gone (out of sight) */
  then: "place" | "sit" | "road" | "home" | "drop";
  /** for "road": where */
  to: { road: number; s: number; side: number } | null;
  /** the clock's second to get up and go (Infinity: not yet) */
  leave: number;
  /** in at their door: the clock's second they are gone, the door swung to behind them */
  gone: number;
}

export class Jemaah {
  readonly members: Member[] = [];
  private halls = new Map<number, Hall>();
  private ways = new Map<number, Ways>();
  private session = "";
  private now: PrayerNow | null = null;
  private decided = new WeakSet<Person>();
  private time = 0;
  private ids = 0;
  private hallT = 0;
  private layT = 0;
  /** the ways being laid round a hall, a slice a frame */
  private laying: Laying | null = null;

  constructor(
    private crowd: Crowd,
    private town: Town,
    private rand: () => number = Math.random,
  ) {}

  /** sitting or at prayer in a hall: not one to stop and talk to */
  static still(q: Person): boolean {
    return !!q.busy && !!q.pose;
  }

  /** the halls being filled for the prayer on now */
  get open(): number {
    let n = 0;
    for (const h of this.halls.values()) if (h.session && h.session === this.session) n++;
    return n;
  }

  /**
   * Once a frame. p: the player; now: the prayer whose time it is, or null; own: the player's house (nobody comes out
   * of it); talking: whoever the player is speaking to (they finish the talk first).
   */
  step(dt: number, p: Vec2, now: PrayerNow | null, own = -1, talking: Person | null = null) {
    this.time += dt;
    // the ways round the halls near are laid ahead of the azan, one at a time, a slice a frame
    this.layT -= dt;
    if (this.layT <= 0 && !this.laying) {
      this.layT = 1.5;
      this.layNear(p);
    }
    if (this.laying) this.layOn(this.laying, performance.now() + JEMAAH.budget);
    if (!now || now.key !== this.session) this.end();
    this.now = now;
    if (now) {
      if (now.key !== this.session) {
        this.session = now.key;
        this.decided = new WeakSet();
        this.hallT = 0;
      }
      this.hallT -= dt;
      if (this.hallT <= 0) {
        this.hallT = 1;
        this.pick(p, now);
        this.decide(now, talking);
        for (const h of this.halls.values()) if (h.session === now.key && !h.planned) this.plan(h, now, p, own);
      }
      for (const h of this.halls.values()) this.comeOut(h, now, p);
    }
    this.move(dt, p, own);
    for (const [i, h] of this.halls) if ((!now || h.session !== now.key) && !this.members.some((m) => m.hall === h)) this.halls.delete(i);
  }

  // ---------------------------------------------------------------- the halls

  /** the nearest halls the player is near, filled for this prayer; a hall left behind is emptied */
  private pick(p: Vec2, now: PrayerNow) {
    const all = this.town.halls(p.x, p.z, PRAYER.keep).filter((h) => h.asset in HALL_DOORS && share(h.asset, now.id) > 0);
    const want: HouseAt[] = [];
    for (const h of all) if (want.length < PRAYER.halls && this.halls.get(h.i)?.session === now.key) want.push(h);
    for (const h of all) if (want.length < PRAYER.halls && !want.includes(h) && Math.hypot(h.x - p.x, h.z - p.z) < PRAYER.near) want.push(h);
    for (const [i, h] of this.halls) if (h.session === now.key && !want.some((o) => o.i === i)) this.forget(h);
    let total = 0;
    for (const h of this.halls.values()) if (h.session === now.key) total += h.quota;
    for (const a of want) {
      let h = this.halls.get(a.i);
      if (h?.session === now.key) continue;
      const ways = this.lay(a);
      if (!ways) continue;
      if (!h) {
        h = { ways, taken: ways.places.map(() => null), session: "", quota: 0, roads: [], due: [], planned: false };
        this.halls.set(a.i, h);
      }
      this.fill(h, now, p, PRAYER.most - total);
      total += h.quota;
    }
  }

  /** a hall is filled for this prayer: the imam and the few in already, or everyone if the prayer has begun */
  private fill(h: Hall, now: PrayerNow, p: Vec2, room: number) {
    const a = h.ways.at;
    h.session = now.key;
    h.planned = false;
    h.due = [];
    h.quota = Math.max(0, Math.min(room, h.ways.places.length, Math.round(HALLS[a.asset].max * share(a.asset, now.id))));
    const spot = h.ways.paths.at;
    h.roads = this.crowd.pointsNear(spot.x, spot.z, PATHS.half - 4).filter((r) => h.ways.paths.far(r.x, r.z) < Infinity);
    // those still sitting from the prayer before (after Maghrib, for Isyak): most stay on, the imam always
    for (const m of this.members) if (m.hall === h && m.state === "sit" && m.leave < Infinity && (m.imam || this.rand() < JEMAAH.between)) m.leave = Infinity;
    const door = h.ways.door[1];
    const early =
      now.t >= now.gather ? h.quota : Math.hypot(p.x - door.x, p.z - door.z) < JEMAAH.watched ? 2 : 1 + Math.round(h.quota * (JEMAAH.early + (0.65 - JEMAAH.early) * (now.t / now.gather)));
    if (h.quota > 0 && !h.taken[0]) this.seat(h);
    let there = this.members.filter((m) => m.hall === h && m.state === "sit" && m.leave === Infinity).length;
    for (; there < Math.min(early, h.quota); there++) if (!this.seat(h)) break;
  }

  /** someone already in the hall, sitting in the next place */
  private seat(h: Hall): Member | null {
    const imam = !h.taken[0];
    const k = this.freePlace(h, imam);
    if (k < 0) return null;
    const pl = h.ways.places[k];
    const m = this.adopt(pl.x, pl.y, pl.z, h.ways.qibla, h, imam);
    m.state = "sit";
    m.place = k;
    h.taken[k] = m;
    m.home = this.someHome(h, -1);
    m.q.pose = this.sitting(m);
    return m;
  }

  /** the next place free in the rows (the imam's is the first) */
  private freePlace(h: Hall, imam: boolean): number {
    if (imam) return h.taken[0] ? -1 : 0;
    for (let k = 1; k < h.taken.length; k++) if (!h.taken[k]) return k;
    return -1;
  }

  /** places not yet taken or promised */
  private room(h: Hall): number {
    let n = 0;
    for (const m of this.members) if (m.hall === h && (m.state === "come" || m.state === "cower" || (m.state === "sit" && m.leave === Infinity))) n++;
    return h.ways.places.length - n;
  }

  /** a hall left behind: whoever is in it or on the way to it goes too */
  private forget(h: Hall) {
    for (const m of [...this.members]) if (m.hall === h) this.remove(m, true);
    h.session = "";
    h.due = [];
  }

  /** start laying the ways round the nearest hall that has none yet */
  private layNear(p: Vec2) {
    if (!this.town.ready) return;
    for (const a of this.town.halls(p.x, p.z, PRAYER.near))
      if (a.asset in HALL_DOORS && !this.ways.has(a.i)) {
        this.laying = this.startLaying(a);
        return;
      }
  }

  private startLaying(a: HouseAt): Laying {
    const pts = HALL_DOORS[a.asset].map(([bx, by, bz]) => at(a, bx, by, bz, true));
    const spot = pts[pts.length - 1];
    const boxes: Box[] = [];
    return { at: a, door: pts, boxes, gather: this.town.solid(spot.x, spot.z, PATHS.half + 1, boxes), paths: null };
  }

  /** go on laying until the clock reads `until` (Infinity: to the end); the ways once laid */
  private layOn(job: Laying, until: number): Ways | null {
    const late = () => until !== Infinity && performance.now() >= until;
    while (job.gather) {
      if (job.gather.next().done) job.gather = null;
      else if (late()) return null;
    }
    const spot = job.door[job.door.length - 1];
    job.paths ??= new FootPaths(job.boxes, spot, this.town, PATHS.half, true);
    if (until === Infinity) job.paths.finish();
    else if (!job.paths.more(until)) return null;
    if (this.laying === job) this.laying = null;
    return this.keep(job.at, job.door, job.paths);
  }

  /** the ways round a hall, its door and places and the houses round it: laid once (now, if need be), kept for the nearest few */
  private lay(a: HouseAt): Ways | null {
    const got = this.ways.get(a.i);
    if (got) {
      got.used = this.time;
      return got;
    }
    if (!HALL_DOORS[a.asset] || !HALLS[a.asset] || !this.town.ready) return null;
    return this.layOn(this.laying?.at.i === a.i ? this.laying : this.startLaying(a), Infinity);
  }

  private keep(a: HouseAt, pts: Pt[], paths: FootPaths): Ways {
    const door = HALL_DOORS[a.asset];
    const hall = HALLS[a.asset];
    const spot = pts[pts.length - 1];
    const o = toWorld(a, 0, 0, 0);
    const f = toWorld(a, 0, 1, 0);
    const inside = door[0];
    const places = rows(a.asset, 999).map((r): Place => {
      const back = Math.max(inside[1], r.by - 0.6);
      const p = at(a, r.bx, r.by, hall.floor);
      return { x: p.x, y: p.y!, z: p.z, to: [at(a, inside[0], back, hall.floor), at(a, r.bx, back, hall.floor), p] };
    });
    const homes: Home[] = [];
    for (const h of this.town.houses(spot.x, spot.z, PATHS.half - 4)) {
      const k = HOUSES[h.asset];
      const w = k && wayOut(k);
      if (!w) continue;
      // (from inside: the door swings open for them, unbarred at night by the household, homes.ts)
      const way = w.map(([bx, by, bz]) => at(h, bx, by, bz));
      const out = way[way.length - 1];
      const far = paths.far(out.x, out.z);
      if (far < Infinity) homes.push({ h, way, far, out: 0 });
    }
    const mid = places[Math.min(places.length - 1, Math.round(hall.max * 0.3))];
    const ways: Ways = { at: a, paths, door: pts, inLen: length(pts) + (mid ? length(mid.to) : 0), qibla: Math.atan2(f.x - o.x, f.z - o.z), places, homes, used: this.time };
    this.ways.set(a.i, ways);
    if (this.ways.size > JEMAAH.kept) {
      let old: number | null = null;
      for (const [i, w] of this.ways) if (!this.halls.has(i) && (old === null || w.used < this.ways.get(old)!.used)) old = i;
      if (old !== null) this.ways.delete(old);
    }
    return ways;
  }

  // ---------------------------------------------------------------- who goes

  /** each man on the street decides once a prayer: does he go, and to which hall (the nearest on foot with room) */
  private decide(now: PrayerNow, talking: Person | null) {
    const by = now.gather + now.last * JEMAAH.late;
    if (now.t > by) return;
    const open = [...this.halls.values()].filter((h) => h.session === now.key && h.quota > 0);
    if (!open.length) return;
    this.crowd.people.forEach((q, i) => {
      if (!q || q.busy || q === talking || q.fear > 0 || q.cower || isWoman(i) || this.decided.has(q)) return;
      this.decided.add(q);
      if (this.rand() >= JEMAAH.go[now.id]) return;
      let best: Hall | null = null;
      let bf = Infinity;
      for (const h of open) {
        const f = this.room(h) > 1 ? h.ways.paths.far(q.x, q.z) : Infinity;
        if (f < bf) {
          bf = f;
          best = h;
        }
      }
      const pace = this.pace();
      if (!best || now.t + 2 + bf / pace + best.ways.inLen / JEMAAH.inside > by) return;
      const way = best.ways.paths.wayFrom(q.x, q.z);
      if (!way) return;
      q.busy = true;
      q.pose = undefined;
      q.idle = this.rand() * 2; // a moment to finish what they were about
      this.members.push({
        id: this.ids++,
        q,
        hall: best,
        place: -1,
        imam: false,
        road: { road: q.road, s: q.s, side: q.side },
        home: null,
        state: "come",
        path: [...onGround(way), ...best.ways.door.slice().reverse()],
        k: 1,
        pace,
        out: false,
        then: "place",
        to: null,
        leave: Infinity,
        gone: Infinity,
      });
    });
  }

  /** the rest come out of the houses round (those out of the player's sight first), early ones first */
  private plan(h: Hall, now: PrayerNow, p: Vec2, own: number) {
    h.planned = true;
    if (now.t >= now.gather) return; // the prayer has begun: whoever is there is there
    let n = h.quota - this.members.filter((m) => m.hall === h && (m.state === "come" || (m.state === "sit" && m.leave === Infinity))).length;
    const homes = h.ways.homes.filter((o) => o.h.i !== own);
    for (const o of homes) o.out = 0;
    for (let i = homes.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [homes[i], homes[j]] = [homes[j], homes[i]];
    }
    const seen = (o: Home) => Math.hypot(o.h.x - p.x, o.h.z - p.z) < 40;
    homes.sort((a, b) => Number(seen(a)) - Number(seen(b)));
    const t0 = now.t + 0.5;
    const t1 = Math.max(t0 + 2, now.gather * 0.5);
    const by = now.gather + now.last * JEMAAH.late;
    const inside = h.ways.inLen / JEMAAH.inside;
    const pace = (JEMAAH.pace[0] + JEMAAH.pace[1]) / 2;
    for (; n > 0; n--) {
      const t = t0 + (t1 - t0) * this.rand() ** 2;
      const home = homes.find((o) => o.out < JEMAAH.perHouse && t + (length(o.way) + o.far) / pace + inside <= by);
      if (home) {
        home.out++;
        h.due.push({ t, home });
        continue;
      }
      // the rest from round about, a fair way off (where is picked as they come, out of the player's sight)
      if (t + 35 / pace + inside <= by) h.due.push({ t, home: null });
    }
  }

  /** where someone not from a house round comes into sight from: out of the player's sight if anywhere is, and not near them */
  private hiding(paths: FootPaths, p: Vec2, lo: number, hi: number): Vec2 | null {
    const away = (x: number, z: number) => Math.hypot(x - p.x, z - p.z) > JEMAAH.shy;
    return (
      paths.spot(lo, hi, this.rand, (x, z) => away(x, z) && !paths.seen(p, { x, z })) ??
      paths.spot(lo, hi, this.rand, (x, z) => Math.hypot(x - p.x, z - p.z) > 50) ??
      paths.spot(lo, hi, this.rand, away)
    );
  }

  /** those due out of the houses come out now */
  private comeOut(h: Hall, now: PrayerNow, p: Vec2) {
    if (h.session !== now.key || !h.due.length) return;
    for (let i = h.due.length - 1; i >= 0; i--) {
      const d = h.due[i];
      if (d.t > now.t) continue;
      h.due.splice(i, 1);
      if (this.room(h) <= 1) continue;
      let path: Pt[];
      if (d.home) {
        // not out of a door the player is standing at, nor out of a house they are in
        if (Math.hypot(d.home.way[1].x - p.x, d.home.way[1].z - p.z) < 4 || within(d.home.h, p)) continue;
        const out = d.home.way[d.home.way.length - 1];
        const way = h.ways.paths.wayFrom(out.x, out.z);
        if (!way) continue;
        path = [...d.home.way, ...onGround(way.slice(1)), ...h.ways.door.slice().reverse()];
      } else {
        const s = this.hiding(h.ways.paths, p, 20, PATHS.half - 6);
        const way = s && h.ways.paths.wayFrom(s.x, s.z);
        if (!way) continue;
        path = [...onGround(way), ...h.ways.door.slice().reverse()];
      }
      const s = path[0];
      const n = path[1];
      const m = this.adopt(s.x, s.y ?? this.town.ground(s.x, s.z), s.z, Math.atan2(n.x - s.x, n.z - s.z), h, false);
      m.home = d.home;
      m.path = path;
      m.k = 1;
    }
  }

  /** someone new (out of a house, or in the hall already) taken into the crowd in a man's place */
  private adopt(x: number, y: number, z: number, yaw: number, h: Hall, imam: boolean): Member {
    const q: Person = { road: 0, s: 0, dir: 1, side: 0, speed: 0, x, y, z, yaw, idle: 0, fear: 0, from: null, cower: false, pace: 0, busy: true };
    // the imam is the ulama
    if (imam) q.ulama = true;
    this.crowd.adopt(q, (i) => !isWoman(i));
    const m: Member = { id: this.ids++, q, hall: h, place: -1, imam, road: null, home: null, state: "come", path: [], k: 0, pace: this.pace(), out: false, then: "place", to: null, leave: Infinity, gone: Infinity };
    this.members.push(m);
    return m;
  }

  private pace() {
    return JEMAAH.pace[0] + this.rand() * (JEMAAH.pace[1] - JEMAAH.pace[0]);
  }

  /** a house round the hall to go home to (not the player's) */
  private someHome(h: Hall, own: number): Home | null {
    const homes = h.ways.homes.filter((o) => o.h.i !== own);
    return homes.length ? homes[Math.floor(this.rand() * homes.length)] : null;
  }

  // ---------------------------------------------------------------- the end of it

  /**
   * The salam: those sitting get up in their own time (the imam last); those inside on the way to their place sit
   * down and soon go too; those still on their way turn back.
   */
  private end() {
    if (!this.session) return;
    this.session = "";
    for (const m of this.members) {
      if (m.state === "sit") m.leave = this.time + (m.imam ? 14 + this.rand() * 10 : this.rand() < 0.7 ? 1 + this.rand() * (JEMAAH.rise - 1) : JEMAAH.rise + this.rand() * (JEMAAH.stay - JEMAAH.rise));
      else if (m.state === "come" && m.place >= 0) m.leave = this.time + 1 + this.rand() * 4;
      else if (m.state === "come") this.turnBack(m);
    }
    for (const h of this.halls.values()) h.due = [];
  }

  /** back the way they came: to the road they left, or in at their own door */
  private turnBack(m: Member) {
    const q = m.q;
    m.path = [{ x: q.x, z: q.z, y: this.grounded(m) ? null : q.y }, ...m.path.slice(0, m.k).reverse()];
    m.k = 1;
    m.state = "go";
    m.out = true;
    // (one come out of a house goes back in at its door; one come from round about, back out of sight)
    m.then = m.road ? "road" : m.home ? "home" : "drop";
    m.to = m.road;
  }

  /** up from their place and out of the door, then on wherever they are going */
  private getUp(m: Member, p: Vec2, own: number) {
    const h = m.hall;
    const q = m.q;
    const out: Pt[] = [{ x: q.x, z: q.z, y: q.y }];
    if (m.state === "sit" && m.place >= 0) out.push(...h.ways.places[m.place].to.slice(0, -1).reverse());
    if (m.place >= 0 && h.taken[m.place] === m) h.taken[m.place] = null;
    m.place = -1;
    out.push(...h.ways.door);
    const go = this.whither(m, p, own);
    out.push(...go.path.slice(1));
    m.path = out;
    m.k = 1;
    m.state = "go";
    m.out = true;
    m.then = go.then;
    m.to = go.to;
    q.pose = undefined;
  }

  /** where they go from the foot of the hall's steps: the way there, from the steps on */
  private whither(m: Member, p: Vec2, own: number): { path: Pt[]; then: "road" | "home" | "drop"; to: { road: number; s: number; side: number } | null } {
    const h = m.hall;
    const paths = h.ways.paths;
    // a passer-by: back to the road they left
    if (m.road) {
      const a = this.crowd.spotOn(m.road.road, m.road.s, m.road.side);
      const w = paths.wayTo(a.x, a.z);
      if (w) return { path: onGround(w), then: "road", to: m.road };
    }
    // home, mostly, to their own house or one of those round
    if (this.rand() < JEMAAH.home) {
      const home = m.home && m.home.h.i !== own ? m.home : this.someHome(h, own);
      const out = home?.way[home.way.length - 1];
      const w = out && paths.wayTo(out.x, out.z);
      if (home && w) {
        m.home = home;
        return { path: [...onGround(w), ...home.way.slice(0, -1).reverse()], then: "home", to: null };
      }
    }
    // or on along a road round, on their business
    for (let t = 0; t < 8 && h.roads.length; t++) {
      const r = h.roads[Math.floor(this.rand() * h.roads.length)];
      if (Math.hypot(r.x - paths.at.x, r.z - paths.at.z) < 8) continue;
      const w = paths.wayTo(r.x, r.z);
      if (w) return { path: onGround(w), then: "road", to: { road: r.road, s: r.s, side: 0 } };
    }
    // nowhere else: off out of the player's sight
    const s = this.hiding(paths, p, 25, PATHS.half - 4) ?? paths.spot(10, PATHS.half, this.rand);
    const w = s && paths.wayTo(s.x, s.z);
    return { path: w ? onGround(w) : [], then: "drop", to: null };
  }

  /** out of the jemaah: gone from the crowd too (drop), or left to it */
  private remove(m: Member, drop: boolean) {
    const i = this.members.indexOf(m);
    if (i >= 0) this.members.splice(i, 1);
    if (m.place >= 0 && m.hall.taken[m.place] === m) m.hall.taken[m.place] = null;
    m.place = -1;
    if (drop) this.crowd.drop(m.q);
  }

  // ---------------------------------------------------------------- moving them

  /** what one sitting in the rows does: waits for the iqamah, prays with the imam, sits on for the doa */
  private sitting(m: Member): Anim {
    const now = this.now;
    if (!now || m.hall.session !== now.key || now.t < now.gather) return "bersila";
    const c = now.t - now.gather;
    return c < PRAYED ? prayerPose(c, m.imam) : "tahiyat";
  }

  /** out on the ground (not up on steps or a floor) */
  private grounded(m: Member): boolean {
    return m.state !== "sit" && Math.abs(m.q.y - this.town.ground(m.q.x, m.q.z)) < 0.15;
  }

  private move(dt: number, p: Vec2, own: number) {
    for (let i = this.members.length - 1; i >= 0; i--) {
      const m = this.members[i];
      if (!m) continue;
      const q = m.q;
      if (Math.hypot(q.x - p.x, q.z - p.z) > JEMAAH.far) {
        this.remove(m, true);
        continue;
      }
      // a fright: in the street they run like anyone; indoors or on the steps they crouch where they are
      if (q.fear > 0 && m.state !== "cower") {
        if (this.grounded(m)) {
          this.remove(m, false);
          this.crowd.release(q);
          continue;
        }
        q.fear = 0;
        q.from = null;
        q.cower = true;
        q.pose = undefined;
        m.state = "cower";
      }
      if (m.state === "cower") {
        q.pace = 0;
        continue;
      }
      if (m.state === "sit") {
        q.pace = 0;
        q.pose = this.sitting(m);
        q.yaw = turnToward(q.yaw, m.hall.ways.qibla, 2 * dt);
        if (this.time >= m.leave) this.getUp(m, p, own);
        continue;
      }
      // spoken to on the way: they stop and listen
      if (q.idle > 0) {
        q.idle -= dt;
        q.pace = 0;
        continue;
      }
      if (this.held(m)) {
        q.pace = 0;
        continue;
      }
      if (this.walk(m, dt)) this.arrive(m, p, own);
    }
  }

  /**
   * On the hall's steps or through its doorway, waiting for whoever is just ahead going the same way. Ahead is by how
   * far each still has to go to the end of that stretch (and between two the same, who came first), one order for
   * all, so the one in front is never kept waiting and the line always moves.
   */
  private held(m: Member): boolean {
    const b = m.path[m.k];
    if (!b?.narrow) return false;
    const mine = this.toGo(m);
    for (const o of this.members) {
      if (o === m || o.hall !== m.hall || o.out !== m.out || (o.state !== "come" && o.state !== "go")) continue;
      if (Math.hypot(o.q.x - m.q.x, o.q.z - m.q.z) >= JEMAAH.gap || Math.abs(o.q.y - m.q.y) > 1.2) continue;
      const theirs = this.toGo(o);
      if (theirs < mine || (theirs === mine && o.id < m.id)) return true;
    }
    return false;
  }

  /** metres still to walk to the end of the steps and doorway on their way (-1: past them, or none on it) */
  private toGo(m: Member): number {
    const path = m.path;
    let end = -1;
    for (let i = path.length - 1; i >= m.k; i--)
      if (path[i].narrow) {
        end = i;
        break;
      }
    if (end < 0) return -1;
    let s = Math.hypot(path[m.k].x - m.q.x, path[m.k].z - m.q.z);
    for (let i = m.k; i < end; i++) s += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
    return s;
  }

  /** along the path for dt: brisk on the ground, slower on steps and indoors; true at its end */
  private walk(m: Member, dt: number): boolean {
    const q = m.q;
    const path = m.path;
    const x0 = q.x;
    const z0 = q.z;
    let time = dt;
    while (time > 0 && m.k < path.length) {
      const a = path[m.k - 1] ?? path[m.k];
      const b = path[m.k];
      // the ground at their own pace; a floor indoors; steps (or onto them) slower
      const v = a.y === null && b.y === null ? m.pace : a.y !== null && b.y !== null && Math.abs(b.y - a.y) < 0.3 ? JEMAAH.inside : JEMAAH.steps;
      const dx = b.x - q.x;
      const dz = b.z - q.z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-4) q.yaw = turnToward(q.yaw, Math.atan2(dx, dz), 6 * dt);
      if (d <= v * time) {
        q.x = b.x;
        q.z = b.z;
        time -= d / v;
        m.k++;
      } else {
        q.x += (dx / d) * v * time;
        q.z += (dz / d) * v * time;
        time = 0;
      }
    }
    // the height: the ground's, or along the steps and floors between the points that give one
    const a = path[Math.max(0, m.k - 1)];
    const b = path[Math.min(path.length - 1, m.k)];
    if (!a || !b || (a.y === null && b.y === null)) q.y = this.town.ground(q.x, q.z);
    else {
      const ab = Math.hypot(b.x - a.x, b.z - a.z);
      const t = ab > 1e-4 ? Math.min(1, Math.max(0, 1 - Math.hypot(b.x - q.x, b.z - q.z) / ab)) : 1;
      const ya = a.y ?? this.town.ground(a.x, a.z);
      const yb = b.y ?? this.town.ground(b.x, b.z);
      q.y = ya + (yb - ya) * t;
    }
    q.pace = Math.hypot(q.x - x0, q.z - z0);
    return m.k >= path.length;
  }

  /** at the end of the path: a place in the rows, the place itself, the road, or their door */
  private arrive(m: Member, p: Vec2, own: number) {
    const q = m.q;
    const h = m.hall;
    if (m.then === "place") {
      const now = this.now;
      const k = this.freePlace(h, m.imam);
      // no room, or the prayer is over: back out
      if (k < 0 || !now || h.session !== now.key) {
        this.getUp(m, p, own);
        return;
      }
      h.taken[k] = m;
      m.place = k;
      m.path = [{ x: q.x, z: q.z, y: q.y }, ...h.ways.places[k].to];
      m.k = 1;
      m.then = "sit";
      return;
    }
    if (m.then === "sit") {
      m.state = "sit";
      q.pose = this.sitting(m);
      return;
    }
    if (m.then === "road" && m.to) {
      this.remove(m, false);
      this.crowd.release(q, m.to);
      return;
    }
    // in at their door: a moment inside while it swings to behind them, then gone
    if (m.then === "home") {
      if (m.gone === Infinity) m.gone = this.time + JEMAAH.indoors;
      if (this.time < m.gone) {
        q.pace = 0;
        return;
      }
    }
    // (or out of sight)
    this.remove(m, true);
  }
}
