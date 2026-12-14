// Kejadian di jalan: things that happen on the streets of the open map near the player, one at a time and well apart.
//  - pencuri: a thief runs off with a trader's goods, past the player; caught, the goods go back to the trader.
//  - peras: a Portuguese patrol leans on a trader for a toll; once anything takes their eyes off him he slips away.
//  - anak: a lost child, who follows the player home to his mother.
// Any of them may be passed by: it ends by itself and costs nothing. The people in them are a small cast of their own,
// neither of the crowd nor of the guards, so nothing the player does can hurt them, and nothing is kept in the save.
// The happenings are invented (rekaan). Rules only (no three.js); engine/street.ts plays them.
import { pushOut } from "./body";
import type { Boxes } from "./boxIndex";
import type { Person } from "./folk";
import type { DayPart } from "./homes";
import type { Vec2, Vec3 } from "./logic";

export type StreetKind = "pencuri" | "peras" | "anak";
export const STREET_KINDS: readonly StreetKind[] = ["pencuri", "peras", "anak"];

export const STREET = {
  /** seconds of quiet walking before the first, then between one and the next, and between looks for a place */
  first: [40, 70] as const,
  every: [150, 270] as const,
  retry: 3,
  /** pitis for each, once */
  pay: { pencuri: 15, peras: 20, anak: 12 } as Record<StreetKind, number>,
  /** an event is let go once the player is this far from it; its people go once this far from them, never in plain view */
  far: 110,
  out: 60,
  /** the thief: his pace (a sprint is 6.2, a walk 3.4), how close catches him, how far ahead loses him, how long he stays cornered */
  thief: { pace: 4.9, reach: 1.5, lost: 70, cornered: 40 },
  /** how long the trader waits for his goods */
  goods: 150,
  /** the patrol: how long they lean on the trader, how far he then runs and at what pace, how long he waits to say thanks */
  toll: { time: 55, run: 30, pace: 4.2, thanks: 120 },
  /** the child: his paces, how far back he gives up and waits, how long with no way on before he calls (s), how near his mother he is home, and how far off home is */
  child: { walk: 1.7, hurry: 3.3, run: 4.4, gap: 35, call: 2, home: 7, from: 60, to: 130, size: 0.66 },
};

/** the streets, as engine/street.ts finds them on the open map */
export interface StreetWorld {
  /** places on the roads and lanes within r of (x, z), every few metres along them */
  near(x: number, z: number, r: number): { road: number; s: number; x: number; z: number }[];
  length(road: number): number;
  /** how far either side of a road's middle is clear */
  side(road: number): number;
  spot(road: number, s: number, side: number): Vec2;
  ground(x: number, z: number): number;
  /** one can lay a hand on the other: no wall between them */
  clear(a: Vec3, b: Vec3): boolean;
  /** room for a child to walk straight from one to the other, near the player */
  walk(a: Vec2, b: Vec2): boolean;
  dry(x: number, z: number): boolean;
  /** houses with a family within r */
  homes(x: number, z: number, r: number): readonly Vec2[];
}

/** a guard near enough to matter; free: walking his beat, nothing on his mind */
export interface StreetGuard {
  id: number;
  x: number;
  z: number;
  free: boolean;
}

export interface StreetCtx {
  p: { x: number; y: number; z: number; moving: boolean };
  /** walking on the ground: not riding, swimming, climbing or carrying anyone */
  onFoot: boolean;
  /** in the air off a jump or a drop, and otherwise on foot */
  hop?: boolean;
  /** nothing else going on: no one hunting the player, who is not at rest or fishing */
  calm: boolean;
  /** a fight close by */
  danger: boolean;
  part: DayPart;
  guards: readonly StreetGuard[];
}

export type StreetPhase = "run" | "goods" | "bully" | "thanks" | "lost" | "walk";
/** what can be answered to one of them */
export type StreetOpt = "goods" | "walk";
/** who each slot is */
export const ROLES = ["thief", "trader", "child", "mother"] as const;
export type StreetRole = (typeof ROLES)[number];
const THIEF = 0;
const TRADER = 1;
const CHILD = 2;
const MOTHER = 3;

/** half a child's width at the least, and how tall he is (m) */
const CHILD_R = 0.15;
const CHILD_H = 1.25;

/**
 * Room for a child straight from one place to another over the ground: nothing on the way he could not step over or go
 * under. Standing up against something already (a post by the road), he may step away from it.
 */
export function clearWay(a: Vec2, b: Vec2, solid: Boxes, ground: (x: number, z: number) => number): boolean {
  const n = Math.max(1, Math.ceil(gap(a, b) / CHILD_R));
  const at = { x: 0, z: 0 };
  let free = false;
  for (let i = 0; i <= n; i++) {
    const x = (at.x = a.x + ((b.x - a.x) * i) / n);
    const z = (at.z = a.z + ((b.z - a.z) * i) / n);
    pushOut(at, CHILD_R, solid, ground(x, z), CHILD_H);
    if (Math.abs(at.x - x) + Math.abs(at.z - z) <= 1e-6) free = true;
    else if (free || i * CHILD_R > 0.5) return false;
  }
  return free;
}

const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);
const face = (q: Person, at: Vec2) => {
  q.yaw = Math.atan2(at.x - q.x, at.z - q.z);
};

export class Street {
  /** one slot per role, so each keeps its figure */
  readonly people: (Person | null)[] = ROLES.map(() => null);
  kind: StreetKind | null = null;
  phase: StreetPhase | null = null;
  /** the guards leaning on the trader, by id (the engine keeps them there) */
  held: number[] = [];
  /** seconds until the next may begin */
  wait: number;
  private t = 0;
  private last: StreetKind | null = null;
  private home: Vec2 | null = null;
  /** where the player has walked since the child (who follows in their steps, so never through a wall) */
  private trail: Vec2[] = [];
  /** the last place of the player's the child could have walked straight to from the end of that: where a corner is turned */
  private turn: Vec2 | null = null;
  /** seconds the child has been left with no way on */
  private stuck = 0;
  private called = false;
  /** metres the trader still runs */
  private runLeft = 0;

  constructor(
    private w: StreetWorld,
    private rand: () => number = Math.random,
  ) {
    this.wait = this.between(STREET.first);
  }

  /** One step. Returns what the player should hear of: "<kind>.<what>" (strings/street.ts). */
  update(dt: number, c: StreetCtx): string[] {
    const news: string[] = [];
    for (const q of this.people) if (q) q.pace = 0;
    if (!this.kind) {
      this.disperse(dt, c.p);
      if (!c.calm || !c.onFoot) return news;
      this.wait -= dt;
      if (this.wait > 0 || this.people.some((q) => q)) return news;
      this.wait = STREET.retry;
      // not the same one twice running
      for (const k of this.shuffled(STREET_KINDS.filter((q) => q !== this.last)))
        if (this.begin(k, c)) {
          news.push(`${k}.start`);
          break;
        }
      return news;
    }
    this.t += dt;
    const near = this.kind === "anak" ? this.people[CHILD] : this.focus();
    if (near && gap(near, c.p) > STREET.far) {
      if (this.phase === "walk") news.push("anak.neighbour");
      this.end();
      return news;
    }
    if (this.kind === "pencuri") this.stepThief(dt, c, news);
    else if (this.kind === "peras") this.stepToll(dt, c, news);
    else this.stepChild(dt, c, news);
    return news;
  }

  /** Begin one of them near the player, if the hour and the place allow it. */
  begin(k: StreetKind, c: StreetCtx): boolean {
    if (this.kind || !c.calm || !c.onFoot || c.part === "night" || this.people.some((q) => q)) return false;
    const ok = k === "pencuri" ? c.part === "day" && this.setThief(c.p) : k === "peras" ? this.setToll(c) : this.setChild(c.p);
    if (!ok) return false;
    this.kind = this.last = k;
    this.phase = k === "pencuri" ? "run" : k === "peras" ? "bully" : "lost";
    this.t = 0;
    this.called = false;
    this.trail = [];
    this.turn = null;
    this.stuck = 0;
    return true;
  }

  /** where the event now leads (the thief, the trader, the child, or his home), or null */
  focus(): Vec2 | null {
    if (this.phase === "run") return this.people[THIEF];
    if (this.phase === "walk") return this.home;
    if (this.phase === "lost") return this.people[CHILD];
    return this.phase ? this.people[TRADER] : null;
  }

  roleOf(q: Person): StreetRole | null {
    const i = this.people.indexOf(q);
    return i < 0 ? null : ROLES[i];
  }

  /** those who can be spoken to (the thief is for catching) */
  talkable(): Person[] {
    return this.people.filter((q, i): q is Person => !!q && i !== THIEF);
  }

  /** What one of them says when spoken to (a key under "street."), what may be answered, and the pitis they give. */
  speak(q: Person): { line: string; opt: StreetOpt | null; pay: number } {
    const role = this.roleOf(q);
    const say = (line: string, opt: StreetOpt | null = null, pay = 0) => ({ line, opt, pay });
    if (role === "trader") {
      if (this.phase === "run") return say("say.chase");
      if (this.phase === "goods") return say("say.goods", "goods");
      if (this.phase === "bully") return say("say.toll");
      if (this.phase === "thanks") {
        this.end();
        return say("say.freed", null, STREET.pay.peras);
      }
      return say("say.bye");
    }
    if (role === "mother") return say(this.phase === "walk" ? "say.waiting" : "say.mother");
    if (this.phase === "lost") return say("say.lost", "walk");
    return say(this.phase === "walk" ? "say.follow" : "say.safe");
  }

  /** The player's answer: the goods handed back, or the child taken along. Null when it is too late for it. */
  answer(o: StreetOpt): { line: string; pay: number } | null {
    if (o === "goods" && this.phase === "goods") {
      this.end();
      return { line: "say.returned", pay: STREET.pay.pencuri };
    }
    if (o === "walk" && this.phase === "lost" && this.home) {
      this.phase = "walk";
      this.called = false;
      const m = (this.people[MOTHER] = person(this.home, "woman"));
      this.stand(m);
      m.pose = "wonder";
      return { line: "say.come", pay: 0 };
    }
    return null;
  }

  /** It is over, one way or another: the guards walk on, its people go their ways, and the next is a while off. */
  end(): void {
    this.kind = this.phase = this.home = null;
    this.held = [];
    this.trail = [];
    this.wait = this.between(STREET.every);
    for (const q of this.people) if (q) q.pose = undefined;
  }

  // ---------------------------------------------------------------- the thief

  private setThief(p: Vec2): boolean {
    if (this.w.homes(p.x, p.z, 45).length < 3) return false; // a street with people living on it
    for (const a of this.shuffled(this.w.near(p.x, p.z, 46).filter((q) => gap(q, p) > 26))) {
      const len = this.w.length(a.road);
      for (const dir of this.shuffled([1, -1] as const)) {
        if ((dir > 0 ? len - a.s : a.s) < 60) continue;
        // the way he takes goes by the player
        let d = Infinity;
        for (let k = 0; k <= 56; k += 4) d = Math.min(d, gap(this.w.spot(a.road, a.s + dir * k, 0), p));
        if (d > 9) continue;
        const thief = (this.people[THIEF] = person(a, "man"));
        Object.assign(thief, { road: a.road, s: a.s, dir });
        this.stand(thief);
        const side = this.w.side(a.road) * 0.8;
        const s = Math.max(0, Math.min(len, a.s - dir * 2.5));
        const trader = (this.people[TRADER] = person(this.w.spot(a.road, s, side), this.rand() < 0.5 ? "man" : "woman"));
        Object.assign(trader, { road: a.road, s, dir, side });
        this.stand(trader);
        trader.pose = "explain";
        face(trader, thief);
        return true;
      }
    }
    return false;
  }

  private stepThief(dt: number, c: StreetCtx, news: string[]) {
    const q = this.people[THIEF];
    const trader = this.people[TRADER];
    if (!trader || !q) return this.end();
    if (this.phase === "goods") {
      this.slink(q, dt, c.p);
      if (gap(trader, c.p) < 8) {
        trader.pose = undefined;
        face(trader, c.p);
      }
      if (this.t > STREET.goods) this.end();
      return;
    }
    const d = gap(q, c.p);
    if (c.onFoot && c.p.moving && d < STREET.thief.reach && Math.abs(q.y - c.p.y) < 1.6 && this.w.clear(c.p, q)) {
      this.phase = "goods";
      this.t = 0;
      q.pose = "crouchIdle";
      q.idle = 5;
      face(q, c.p);
      news.push("pencuri.caught");
      return;
    }
    if (q.pose) {
      // at the end of the road with nowhere to run
      face(q, c.p);
      if (this.t > STREET.thief.cornered) {
        news.push("pencuri.away");
        this.end();
      }
      return;
    }
    if (d < 12) {
      // he keeps to the side of the road the player is not on
      const room = this.w.side(q.road);
      const mid = this.w.spot(q.road, q.s, 0);
      const edge = this.w.spot(q.road, q.s, 1);
      const on = (c.p.x - mid.x) * (edge.x - mid.x) + (c.p.z - mid.z) * (edge.z - mid.z);
      q.side = Math.max(-room, Math.min(room, q.side - Math.sign(on || 1) * 2.5 * dt));
    }
    if (this.go(q, STREET.thief.pace, dt)) {
      q.pose = "crouchIdle";
      this.t = 0;
    } else if (d > STREET.thief.lost) {
      news.push("pencuri.away");
      this.end();
    }
  }

  // ---------------------------------------------------------------- the toll

  private setToll(c: StreetCtx): boolean {
    for (const g of this.shuffled(c.guards.filter((q) => q.free && gap(q, c.p) > 24 && gap(q, c.p) < 70))) {
      const a = this.w.near(g.x, g.z, 6).sort((m, n) => gap(m, g) - gap(n, g))[0];
      if (!a) continue;
      for (const ds of [2.2, -2.2]) {
        const s = a.s + ds;
        if (s < 0 || s > this.w.length(a.road)) continue;
        const at = this.w.spot(a.road, s, 0);
        const d = gap(at, g);
        if (d < 1.4 || d > 4.5 || !this.w.dry(at.x, at.z) || Math.abs(this.w.ground(at.x, at.z) - this.w.ground(g.x, g.z)) > 1) continue;
        // someone by them has his mind on something else already
        if (c.guards.some((o) => !o.free && gap(o, at) < 20)) continue;
        const t = (this.people[TRADER] = person(at, this.rand() < 0.5 ? "man" : "woman"));
        Object.assign(t, { road: a.road, s });
        this.stand(t);
        t.pose = "explain";
        face(t, g);
        // both of a pair stop, when they are together
        this.held = c.guards.filter((o) => gap(o, at) < 6).map((o) => o.id);
        return true;
      }
    }
    return false;
  }

  private stepToll(dt: number, c: StreetCtx, news: string[]) {
    const q = this.people[TRADER];
    if (!q) return this.end();
    if (this.phase === "bully") {
      const by = this.held.map((id) => c.guards.find((g) => g.id === id));
      // gone from his side without being drawn off (the player began again): it is over
      if (!by.length || by.some((g) => !g || (g.free && gap(g, q) > 9))) return this.end();
      const off = by.find((g) => !g!.free);
      if (off) {
        // whatever it was (a stone, a noise, the player stepping in), they have looked away
        this.phase = "thanks";
        this.t = 0;
        this.held = [];
        q.pose = undefined;
        q.dir = this.clearer(q, off);
        this.runLeft = STREET.toll.run;
        news.push("peras.freed");
      } else if (this.t > STREET.toll.time) {
        news.push("peras.paid");
        this.end();
      }
      return;
    }
    if (this.runLeft > 0) {
      this.runLeft -= STREET.toll.pace * dt;
      if (this.go(q, STREET.toll.pace, dt)) this.runLeft = 0;
    } else if (gap(q, c.p) < 10) face(q, c.p);
    if (this.t > STREET.toll.thanks) this.end();
  }

  // ---------------------------------------------------------------- the child

  private setChild(p: Vec2): boolean {
    if (!this.w.homes(p.x, p.z, STREET.child.to).length) return false; // open country: no need to look further
    for (const a of this.shuffled(this.w.near(p.x, p.z, 45).filter((q) => gap(q, p) > 20)).slice(0, 4)) {
      const far = this.w.near(a.x, a.z, STREET.child.to).filter((q) => gap(q, a) > STREET.child.from);
      const home = this.shuffled(far)
        .slice(0, 24)
        .find((q) => this.w.homes(q.x, q.z, 14).length > 0 && this.sameBank(a, q));
      if (!home) continue;
      const side = this.w.side(a.road) * 0.8;
      const q = (this.people[CHILD] = person(this.w.spot(a.road, a.s, side), "man"));
      q.size = STREET.child.size;
      q.pose = "wonder";
      this.stand(q);
      this.home = this.w.spot(home.road, home.s, this.w.side(home.road) * 0.8);
      return true;
    }
    return false;
  }

  private stepChild(dt: number, c: StreetCtx, news: string[]) {
    const q = this.people[CHILD];
    if (!q || !this.home) return this.end();
    const d = gap(q, c.p);
    if (this.phase === "lost") {
      if (d < 10) face(q, c.p);
      if (d < 18 && !this.called) {
        this.called = true;
        news.push("anak.cry");
      }
      return;
    }
    this.tread(q, c);
    q.pose = undefined;
    const mother = this.people[MOTHER];
    if (mother) face(mother, q);
    if (c.danger) {
      q.pose = "crouchIdle"; // keeps down until it is over
      return;
    }
    // (near her with the way open, or at her side: she may stand against something herself)
    const off = mother ? gap(q, mother) : Infinity;
    if (mother && off < STREET.child.home && (this.open(q, mother) || (off < 2 && this.w.clear(q, mother)))) {
      news.push("anak.home");
      this.end();
      return;
    }
    if (d > STREET.child.gap) {
      face(q, c.p);
      q.pose = "wonder";
      if (!this.called) news.push("anak.wait");
      this.called = true;
      return;
    }
    if (d < 1.9) {
      face(q, c.p);
      this.called = false;
      this.stuck = 0;
      return;
    }
    if (!this.trail.length) {
      // the player went where he cannot: he looks after them, and calls if they do not come back
      this.stuck += dt;
      if (this.stuck > STREET.child.call) {
        face(q, c.p);
        q.pose = "wonder";
        if (!this.called) news.push("anak.wait");
        this.called = true;
      }
      return;
    }
    this.stuck = 0;
    if (d < STREET.child.gap / 2) this.called = false;
    let left = (d > 7 ? STREET.child.run : d > 3.5 ? STREET.child.hurry : STREET.child.walk) * dt;
    while (left > 1e-6 && this.trail.length) {
      const k = gap(q, this.trail[0]);
      const go = Math.min(left, k);
      this.toward(q, this.trail[0], go);
      left -= go;
      if (go >= k - 1e-6) this.trail.shift();
    }
  }

  /**
   * The player's own steps, for the child to follow: unbroken, and each with room for him to walk straight to it over the
   * ground (under a jump too, unless it was over something). A climb, a leap, a roof or a swim breaks them, and the
   * player has to come back for him.
   */
  private tread(q: Person, c: StreetCtx) {
    if (!(c.onFoot || c.hop) || Math.abs(c.p.y - this.w.ground(c.p.x, c.p.z)) >= (c.hop ? 2 : 0.9)) {
      this.turn = null;
      return;
    }
    const at = { x: c.p.x, z: c.p.z };
    const end = this.trail[this.trail.length - 1] ?? q;
    const step = gap(end, at);
    if (step < 6 && this.open(end, at)) {
      if (step > 0.7) this.trail.push(at);
      this.turn = step > 0.7 ? null : at;
    } else if (this.turn && gap(this.turn, at) < 1 && this.open(this.turn, at)) {
      // round a corner: by way of where the player stood before it came between
      this.trail.push(this.turn);
      this.turn = at;
    } else this.turn = null;
  }

  /** a child can walk straight there, dry-shod */
  private open(a: Vec2, b: Vec2): boolean {
    return this.sameBank(a, b, 0.5) && this.w.walk(a, b);
  }

  /** nothing but dry ground straight between them: no river to cross with a child */
  private sameBank(a: Vec2, b: Vec2, every = 5): boolean {
    const n = Math.max(1, Math.ceil(gap(a, b) / every));
    for (let i = 0; i <= n; i++) if (!this.w.dry(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
    return true;
  }

  // ---------------------------------------------------------------- moving about

  /** When nothing is on: whoever is left walks off down the road, and is gone once well away; mother and child stay together. */
  private disperse(dt: number, p: Vec2) {
    const mother = this.people[MOTHER];
    this.people.forEach((q, i) => {
      if (!q) return;
      if (gap(q, p) > STREET.out) this.people[i] = null;
      else if (i === CHILD && mother && gap(q, mother) > 1 && gap(q, mother) < STREET.child.home + 1 && this.open(q, mother)) this.toward(q, mother, STREET.child.walk * dt);
      else if (i === CHILD || i === MOTHER) {
        if (gap(q, p) < 8) face(q, p);
      } else this.slink(q, dt, p);
    });
  }

  /** Off down the road at a walk, once he has got his breath back; turning where it ends, and never through the player. */
  private slink(q: Person, dt: number, p: Vec2) {
    q.idle = Math.max(0, q.idle - dt);
    if (q.idle > 0) return;
    q.pose = undefined;
    if (gap(q, p) > 1.2) this.go(q, q.speed, dt, true);
  }

  /** Along their road at `pace`. True at its end (with `back`, they turn round there). */
  private go(q: Person, pace: number, dt: number, back = false): boolean {
    const len = this.w.length(q.road);
    q.s += q.dir * pace * dt;
    const end = q.s <= 0 || q.s >= len;
    q.s = Math.max(0, Math.min(len, q.s));
    if (end && back) q.dir = q.dir === 1 ? -1 : 1;
    const to = this.w.spot(q.road, q.s, q.side);
    this.toward(q, to, gap(q, to));
    return end;
  }

  /** `m` metres straight toward a place */
  private toward(q: Person, to: Vec2, m: number) {
    const k = gap(q, to);
    if (k > 1e-4) {
      face(q, to);
      q.x += ((to.x - q.x) / k) * m;
      q.z += ((to.z - q.z) / k) * m;
      q.pace += m;
    }
    this.stand(q);
  }

  /** which way along the road leads away from `from` (the other, where the road ends too soon) */
  private clearer(q: Person, from: Vec2): 1 | -1 {
    const off = gap(this.w.spot(q.road, q.s + 3, 0), from) > gap(this.w.spot(q.road, q.s - 3, 0), from) ? 1 : -1;
    const room = off > 0 ? this.w.length(q.road) - q.s : q.s;
    return room > 12 ? off : off === 1 ? -1 : 1;
  }

  private stand(q: Person) {
    q.y = this.w.ground(q.x, q.z);
  }

  private between(r: readonly [number, number]) {
    return r[0] + this.rand() * (r[1] - r[0]);
  }

  private shuffled<T>(list: readonly T[]): T[] {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

function person(at: Vec2, kind: "man" | "woman"): Person {
  return { road: 0, s: 0, dir: 1, side: 0, speed: 1.2, x: at.x, y: 0, z: at.z, yaw: 0, idle: 0, fear: 0, from: null, cower: false, pace: 0, kind };
}
