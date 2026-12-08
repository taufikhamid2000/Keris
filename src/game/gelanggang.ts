// Gelanggang: the silat practice by the balairung (prayer.ts SILAT), walked to and from. A little before it the guru
// and six pesilat make their way there: men walking the lanes round leave them and come over, and any still wanting
// come into sight from behind something, never out of thin air in front of the player. Each pair sets to once both
// are in their places, facing across, with the guru at their head calling the moves. At its end (the afternoon's ends
// at the Maghrib azan) the pairs salam each other and all walk back to the lanes and on about their business, the guru
// last. A fright near scatters them. They are the crowd's people while here (busy, as the jemaah are: jemaah.ts),
// drawn by its figures, so nobody changes clothes, appears or vanishes on the way. Pure (no three.js).
import type { Box, Vec2 } from "./logic";
import type { Anim } from "./models";
import { FootPaths, PATHS } from "./footpaths";
import { SILAT, silatPose } from "./prayer";
import { FOLK, isWoman, type Crowd, type Person } from "./folk";
import type { Town } from "./jemaah";

export const GELANGGANG = {
  /** walking pace (brisk: the practice will not wait) */
  pace: [1.25, 1.55] as const,
  /** a man on the lanes no further than this on foot may leave them for the practice */
  call: 45,
  /** places still wanting this many seconds after the call are filled from round about, this far off on foot, `few` a look */
  wait: 3,
  from: [12, 40] as const,
  few: 2,
  /** no one new comes into sight nearer the player than `shy`; where nowhere near is out of their sight, no nearer than
   * the crowd sets its own newcomers down (FOLK.spawnMin) */
  shy: 30,
  /** at the end: the salam, then each sets off within `leave` seconds of it, the guru after them */
  salam: 1.8,
  leave: 5,
  /** seconds the guru gestures as he calls a move */
  gesture: 2.4,
  /** further than this from the gelanggang the player has left them, and they are let go */
  far: SILAT.see + 15,
  /** milliseconds a frame spent laying the ways round */
  budget: 2,
};

/** the practice: its pesilat on their way to it (soon), at it (on), or neither */
export type SilatPhase = "soon" | "on" | null;

/** the gelanggang: its middle, and the way the pairs face from the guru's place at their head (he faces back down them) */
export interface Ring {
  x: number;
  z: number;
  yaw: number;
}

type RoadAt = { road: number; s: number; side: number };

interface Pesilat {
  q: Person;
  /** 0 the guru, then the pairs two by two (1 and 2 the first pair, at the middle) */
  role: number;
  state: "come" | "stand" | "go";
  path: Vec2[];
  /** the point of the path walked to next */
  k: number;
  pace: number;
  /** the lane they left to come, to go back to */
  from: RoadAt | null;
  /** at the end of the way out: the lane to walk on along (null: out of sight, and gone) */
  to: RoadAt | null;
  /** the clock's second to set off (Infinity: not yet) */
  leave: number;
}

function turnToward(a: number, b: number, rate: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + Math.max(-rate, Math.min(rate, d));
}

export class Gelanggang {
  readonly crew: Pesilat[] = [];
  /** the ways on foot round the gelanggang, laid once (a slice a frame) when the player first comes near */
  private paths: FootPaths | null = null;
  private laying: { boxes: Box[]; gather: Iterator<unknown> | null; paths: FootPaths | null } | null = null;
  private time = 0;
  /** seconds of moves since the pairs set to */
  private beat = 0;
  /** a practice is about to begin or going on */
  private practice = false;
  /** the places were filled (called for, or found filled) while the player was by */
  private filled = false;
  /** called for: men come as they can, until every place is filled */
  private coming = false;
  private calledAt = 0;
  private lookT = 0;
  /** the practice is over (or spoilt by a fright): they are going */
  private over = false;
  private endedAt = -Infinity;
  /** the guru gestures, calling a move, till then */
  private says = 0;

  constructor(
    private crowd: Crowd,
    private town: Town,
    readonly ring: Ring,
    private rand: () => number = Math.random,
  ) {}

  /** where each stands and faces: the guru three metres before the middle, each pair across from each other down it */
  place(role: number): { x: number; z: number; yaw: number } {
    const { x, z, yaw } = this.ring;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    if (role === 0) return { x: x + fx * 3, z: z + fz * 3, yaw: yaw + Math.PI };
    const i = (role - 1) >> 1;
    const sd = (role - 1) % 2 ? 1 : -1;
    const cx = x - fx * i * SILAT.gap;
    const cz = z - fz * i * SILAT.gap;
    const px = cx + fz * sd * (SILAT.apart / 2);
    const pz = cz - fx * sd * (SILAT.apart / 2);
    return { x: px, z: pz, yaw: Math.atan2(cx - px, cz - pz) };
  }

  /** a pair at it now */
  get sparring(): boolean {
    return this.pairsAt().size > 0;
  }

  /** the guru in his place before a pair at it: the one to call the moves */
  get guru(): Person | null {
    const m = this.crew.find((o) => o.role === 0 && o.state === "stand");
    return m && this.sparring ? m.q : null;
  }

  /** the guru calls a move: he gestures as he says it */
  call() {
    this.says = this.time + GELANGGANG.gesture;
  }

  /** Once a frame. p: the player; phase: the practice's (prayer.ts silatSoon, silatOn); talking: whoever the player speaks to. */
  step(dt: number, p: Vec2, phase: SilatPhase, talking: Person | null = null) {
    this.time += dt;
    const d = Math.hypot(p.x - this.ring.x, p.z - this.ring.z);
    if (!this.paths) this.lay(d);
    if (phase && !this.practice) {
      this.practice = true;
      this.over = false;
      this.filled = false;
      this.beat = 0;
    } else if (!phase && this.practice) {
      this.practice = false;
      if (!this.over) this.end(p);
    }
    // the player has gone off: whoever is here is let go, too far off to be seen
    if (d > GELANGGANG.far) {
      for (const m of this.crew) this.crowd.drop(m.q);
      this.crew.length = 0;
      this.filled = false;
      this.coming = false;
      return;
    }
    if (this.practice && !this.over && this.paths) {
      if (!this.filled) {
        this.filled = true;
        // come upon a practice going on: they are in their places; one about to begin: they are called
        if (phase === "on") this.placeAll();
        else {
          this.coming = true;
          this.calledAt = this.time;
          this.lookT = 0;
        }
      }
      this.lookT -= dt;
      if (this.coming && this.lookT <= 0) {
        this.lookT = 1;
        this.recruit(p, talking);
      }
    }
    this.move(dt, p);
  }

  // ---------------------------------------------------------------- who comes

  /** the places nobody has or is on their way to, the guru's first, then the pairs from the middle down */
  private wanting(): number[] {
    const held = new Set(this.crew.filter((m) => m.state !== "go").map((m) => m.role));
    const out: number[] = [];
    for (let r = 0; r <= SILAT.pairs * 2; r++) if (!held.has(r)) out.push(r);
    return out;
  }

  /** men off the lanes near (the nearest first); after a while, any still wanting from out of the player's sight */
  private recruit(p: Vec2, talking: Person | null) {
    const paths = this.paths!;
    const want = this.wanting();
    if (!want.length) return;
    const men: { q: Person; far: number }[] = [];
    this.crowd.people.forEach((q, i) => {
      if (!q || q.busy || q === talking || q.fear > 0 || q.cower || q.with || isWoman(i) || q.ulama || q.penghulu || q.asset) return;
      const far = paths.far(q.x, q.z);
      if (far <= GELANGGANG.call) men.push({ q, far });
    });
    men.sort((a, b) => a.far - b.far);
    for (const { q } of men) {
      if (!want.length) return;
      const way = this.wayIn(q.x, q.z, want[0]);
      if (!way) continue;
      q.busy = true;
      q.pose = undefined;
      q.idle = 0;
      this.crew.push({ q, role: want.shift()!, state: "come", path: way, k: 1, pace: this.pace(), from: { road: q.road, s: q.s, side: q.side }, to: null, leave: Infinity });
    }
    if (this.time - this.calledAt < GELANGGANG.wait) return;
    // a few a look from round about: somewhere the player cannot see (further off if need be), and not near them; or,
    // with nowhere out of their sight, as far off as the crowd's own newcomers
    const away = (x: number, z: number) => Math.hypot(x - p.x, z - p.z);
    const hidden = (x: number, z: number) => away(x, z) > GELANGGANG.shy && !paths.seen(p, { x, z });
    const [lo, hi] = GELANGGANG.from;
    for (let n = 0; n < GELANGGANG.few && want.length; n++) {
      const s = paths.spot(lo, hi, this.rand, hidden) ?? paths.spot(hi, PATHS.half - 2, this.rand, hidden) ?? paths.spot(lo, PATHS.half - 2, this.rand, (x, z) => away(x, z) > FOLK.spawnMin);
      const way = s && this.wayIn(s.x, s.z, want[0]);
      if (!s || !way) return;
      const q: Person = { road: 0, s: 0, dir: 1, side: 0, speed: 0, x: s.x, y: this.town.ground(s.x, s.z), z: s.z, yaw: Math.atan2(way[1].x - s.x, way[1].z - s.z), idle: 0, fear: 0, from: null, cower: false, pace: 0, busy: true };
      this.crowd.adopt(q, (i) => !isWoman(i));
      this.crew.push({ q, role: want.shift()!, state: "come", path: way, k: 1, pace: this.pace(), from: null, to: null, leave: Infinity });
    }
  }

  /** come upon the practice going on: everyone in their place */
  private placeAll() {
    for (const role of this.wanting()) {
      const at = this.place(role);
      const q: Person = { road: 0, s: 0, dir: 1, side: 0, speed: 0, x: at.x, y: this.town.ground(at.x, at.z), z: at.z, yaw: at.yaw, idle: 0, fear: 0, from: null, cower: false, pace: 0, busy: true, pose: "idle" };
      this.crowd.adopt(q, (i) => !isWoman(i));
      this.crew.push({ q, role, state: "stand", path: [], k: 0, pace: this.pace(), from: null, to: null, leave: Infinity });
    }
  }

  /** the way from (x, z) to a place: to the middle, the last leg straight to the place where it can be walked */
  private wayIn(x: number, z: number, role: number): Vec2[] | null {
    const paths = this.paths!;
    const w = paths.wayFrom(x, z);
    if (!w) return null;
    const at = this.place(role);
    const to = { x: at.x, z: at.z };
    if (w.length >= 2 && paths.clearLine(w[w.length - 2], to)) w[w.length - 1] = to;
    else w.push(to);
    return w.length >= 2 ? w : null;
  }

  private pace() {
    return GELANGGANG.pace[0] + this.rand() * (GELANGGANG.pace[1] - GELANGGANG.pace[0]);
  }

  // ---------------------------------------------------------------- the end of it

  /** over: the pairs salam each other and go in their own time, the guru after them; those on their way turn back */
  private end(p: Vec2) {
    this.over = true;
    this.coming = false;
    this.endedAt = this.time;
    for (const m of this.crew) {
      if (m.state === "stand") m.leave = this.time + GELANGGANG.salam + (m.role === 0 ? GELANGGANG.leave + this.rand() * 2 : this.rand() * GELANGGANG.leave);
      else if (m.state === "come") this.turnBack(m, p);
    }
  }

  /** a fright near: those it reached run like anyone, the rest go at once */
  private scatter(p: Vec2) {
    if (!this.over) this.end(p);
    this.endedAt = -Infinity; // no salam
    for (const m of [...this.crew]) {
      if (m.q.fear > 0) {
        this.crew.splice(this.crew.indexOf(m), 1);
        this.crowd.release(m.q);
      } else if (m.state === "stand") m.leave = Math.min(m.leave, this.time + this.rand() * 1.5);
    }
  }

  /** back the way they came: to the lane they left, or out of sight where they came from */
  private turnBack(m: Pesilat, p: Vec2) {
    const q = m.q;
    if (!m.from) {
      this.setOff(m, p);
      return;
    }
    m.path = [{ x: q.x, z: q.z }, ...m.path.slice(0, m.k).reverse()];
    m.k = 1;
    m.state = "go";
    m.to = m.from;
  }

  /** from their place to a lane round (the one they left, if they can), or off out of the player's sight */
  private setOff(m: Pesilat, p: Vec2) {
    const paths = this.paths;
    const q = m.q;
    m.state = "go";
    m.k = 1;
    q.pose = undefined;
    const here = { x: q.x, z: q.z };
    // the ways out start at the middle: from where they stand straight to the first leg they can walk to
    const from = (w: Vec2[]): Vec2[] => (w.length >= 2 && paths!.clearLine(here, w[1]) ? [here, ...w.slice(1)] : [here, ...w]);
    if (!paths) {
      m.path = [here];
      m.to = null;
      return;
    }
    if (m.from) {
      const a = this.crowd.spotOn(m.from.road, m.from.s, m.from.side);
      const w = paths.wayTo(a.x, a.z);
      if (w) {
        m.path = from(w);
        m.to = m.from;
        return;
      }
    }
    const lanes = this.crowd.pointsNear(this.ring.x, this.ring.z, PATHS.half - 4).filter((r) => Math.hypot(r.x - this.ring.x, r.z - this.ring.z) > 10);
    for (let t = 0; t < 8 && lanes.length; t++) {
      const r = lanes[Math.floor(this.rand() * lanes.length)];
      const w = paths.wayTo(r.x, r.z);
      if (w) {
        m.path = from(w);
        m.to = { road: r.road, s: r.s, side: 0 };
        return;
      }
    }
    const s = paths.spot(GELANGGANG.from[0], PATHS.half - 4, this.rand, (x, z) => Math.hypot(x - p.x, z - p.z) > GELANGGANG.shy && !paths.seen(p, { x, z })) ?? paths.spot(10, PATHS.half, this.rand);
    const w = s && paths.wayTo(s.x, s.z);
    m.path = w ? from(w) : [here];
    m.to = null;
  }

  // ---------------------------------------------------------------- moving them

  /** the pairs both in their places, at it (none once it is over) */
  private pairsAt(): Set<number> {
    const out = new Set<number>();
    if (this.over) return out;
    const at = new Set(this.crew.filter((m) => m.state === "stand").map((m) => m.role));
    for (let i = 0; i < SILAT.pairs; i++) if (at.has(1 + 2 * i) && at.has(2 + 2 * i)) out.add(i);
    return out;
  }

  private move(dt: number, p: Vec2) {
    if (this.crew.some((m) => m.q.fear > 0)) this.scatter(p);
    const pairs = this.pairsAt();
    if (pairs.size) this.beat += dt;
    for (let i = this.crew.length - 1; i >= 0; i--) {
      const m = this.crew[i];
      const q = m.q;
      if (m.state === "stand") {
        q.pace = 0;
        q.yaw = turnToward(q.yaw, this.place(m.role).yaw, 3 * dt);
        q.pose = this.stance(m, pairs);
        if (this.time >= m.leave) this.setOff(m, p);
        continue;
      }
      // spoken to on the way: they stop and listen
      if (q.idle > 0) {
        q.idle -= dt;
        q.pace = 0;
        continue;
      }
      if (!this.walk(m, dt)) continue;
      if (m.state === "come") {
        m.state = "stand";
        q.pose = "idle";
        if (this.over) m.leave = this.time + this.rand() * 2;
        continue;
      }
      this.crew.splice(i, 1);
      if (m.to) this.crowd.release(q, m.to);
      else this.crowd.drop(q);
    }
  }

  /** what one in their place does: the salam at the end; the guru stands or calls; a pair at it, the moves in turn */
  private stance(m: Pesilat, pairs: Set<number>): Anim {
    if (this.over) return this.time - this.endedAt < GELANGGANG.salam ? "salam" : "idle";
    if (m.role === 0) return this.time < this.says ? "explain" : "idle";
    const pair = (m.role - 1) >> 1;
    if (!pairs.has(pair)) return "idle";
    const [a, b] = silatPose(Math.floor(this.beat / SILAT.beat), pair);
    return (m.role - 1) % 2 ? b : a;
  }

  /** along the path for dt at their pace, on the ground; true at its end */
  private walk(m: Pesilat, dt: number): boolean {
    const q = m.q;
    const x0 = q.x;
    const z0 = q.z;
    let time = dt;
    while (time > 0 && m.k < m.path.length) {
      const b = m.path[m.k];
      const dx = b.x - q.x;
      const dz = b.z - q.z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-4) q.yaw = turnToward(q.yaw, Math.atan2(dx, dz), 6 * dt);
      if (d <= m.pace * time) {
        q.x = b.x;
        q.z = b.z;
        time -= d / m.pace;
        m.k++;
      } else {
        q.x += (dx / d) * m.pace * time;
        q.z += (dz / d) * m.pace * time;
        time = 0;
      }
    }
    q.y = this.town.ground(q.x, q.z);
    q.pace = Math.hypot(q.x - x0, q.z - z0);
    return m.k >= m.path.length;
  }

  // ---------------------------------------------------------------- the ways round

  /** lay the ways round once everything is in and the player is coming near, a slice a frame */
  private lay(d: number) {
    if (!this.town.ready || d > GELANGGANG.far + 40) return;
    const r = this.ring;
    if (!this.laying) {
      const boxes: Box[] = [];
      this.laying = { boxes, gather: this.town.solid(r.x, r.z, PATHS.half + 1, boxes), paths: null };
    }
    const job = this.laying;
    const until = performance.now() + GELANGGANG.budget;
    while (job.gather) {
      if (job.gather.next().done) job.gather = null;
      else if (performance.now() >= until) return;
    }
    job.paths ??= new FootPaths(job.boxes, { x: r.x, z: r.z }, this.town, PATHS.half, true);
    if (!job.paths.more(until)) return;
    this.paths = job.paths;
    this.laying = null;
  }
}
