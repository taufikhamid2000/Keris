// Orang kampung: townsfolk walking the open map's roads (roads.ts) round the player.
//
// Only a bubble of people is ever simulated: up to `want` of them within RADIUS metres of the player, each walking
// a road at an easy pace and stopping now and then to stand and talk. Whoever drifts out of the bubble is set down
// again on a road out of the player's way (SPAWN_MIN metres or more). People who see a killing or a fight run from it
// (scare) and then crouch where they stopped; the engine has the guards near them hear the scream. At the prayer hours
// some go off to the masjid or the surau and others join them from the houses round (jemaah.ts): the crowd keeps
// their places while they are `busy` and takes them back after.
import { listenPose } from "./talkCam";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Vec2 } from "./logic";
import { type Dress, dressCourtier, dressDayang, dressFor, dressGujarati, dressHeadman, dressHulubalang, dressMerchant, dressPermaisuri, dressSmith, dressSultan, dressUlama, dressed, isCast } from "./cloth";
import { Rig, type Anim, type RigTemplate } from "./models";
import { WorkProps } from "./workProps";
import { along, road, type Road } from "./roads";
import { PORTERS, behindView } from "./crowdLife";
import { Kandars } from "./kandar";

export const FOLK = {
  /** people are kept within this many metres of the player */
  radius: 110,
  /** and set down at least this far from them (the first fill: NEAR_MIN) */
  spawnMin: 55,
  nearMin: 12,
  walk: [0.9, 1.35] as const,
  flee: 3.8,
  /** seconds a scared person runs before crouching */
  fear: 6,
  /** how far either side of the road's centre people walk */
  side: 2.0,
  /** two walkers who pass this close may stop to talk (chance), for talk seconds (and talk+talkRand), then not again for again s */
  meet: 2.2,
  chance: 0.55,
  talk: 9,
  talkRand: 12,
  again: 45,
};

/** the lanes between the houses: straight walks checked clear of everything solid, a few to each cell of the town */
export const LANE = { cell: 160, tries: 40, keep: 10, step: 2, min: 20, max: 70, clearance: 0.8, climb: 0.5 };

export interface LaneWorld {
  clear(x: number, z: number, r: number): boolean;
  dry(x: number, z: number): boolean;
  ground(x: number, z: number): number;
}

/**
 * Lanes in the LANE.cell square at (cx, cz) (cell numbers): straight walks from random spots in random directions,
 * cut short at the first step that is not clear, not dry or too steep (LANE.climb metres a step), kept if LANE.min
 * metres or longer.
 */
export function lanesIn(cx: number, cz: number, w: LaneWorld, rand: () => number): Road[] {
  const out: Road[] = [];
  const C = LANE.cell;
  for (let t = 0; t < LANE.tries && out.length < LANE.keep; t++) {
    const x0 = (cx + rand()) * C;
    const z0 = (cz + rand()) * C;
    const a = rand() * Math.PI * 2;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const len = LANE.min + rand() * (LANE.max - LANE.min);
    const pts: Vec2[] = [];
    let h = w.ground(x0, z0);
    for (let s = 0; s <= len; s += LANE.step) {
      const x = x0 + dx * s;
      const z = z0 + dz * s;
      const g = w.ground(x, z);
      if (Math.abs(g - h) > LANE.climb || !w.dry(x, z) || !w.clear(x, z, LANE.clearance)) break;
      h = g;
      pts.push({ x, z });
    }
    if ((pts.length - 1) * LANE.step >= LANE.min) out.push({ ...road(pts), side: LANE.clearance / 2 });
  }
  return out;
}

export interface Person {
  road: number;
  s: number;
  dir: 1 | -1;
  side: number;
  speed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** seconds left standing still */
  idle: number;
  /** seconds left running from `from`; then `cower` for good */
  fear: number;
  from: Vec2 | null;
  cower: boolean;
  /** metres moved last step / dt */
  pace: number;
  /** people at home (homes.ts): the clip they hold, and lying down asleep */
  pose?: Anim;
  lie?: boolean;
  /** people at home: the house they belong to (its placement index) and what kind of house it is */
  house?: number;
  asset?: string;
  /** the religious teacher: at his balai (homes.ts) or leading a prayer (the engine) */
  ulama?: boolean;
  /** an orang besar, at home in his verandah house (homes.ts) */
  penghulu?: boolean;
  /** stopped to talk with this one (both point at each other), and seconds before stopping to talk again */
  with?: Person | null;
  chatCd?: number;
  /** the one of a pair speaking now (the engine sets it as the overheard lines go) */
  speaking?: boolean;
  /** seconds left of returning a greeting (the engine sets it when spoken to) */
  greet?: number;
  /** the player is talking to them: seconds left of what they are saying (0: listening), and which line it is */
  saying?: number;
  sayN?: number;
  /** away at prayer (jemaah.ts walks them there and home again): the crowd neither walks them nor lets them go */
  busy?: boolean;
  /** the figure worn, where it is not the slot's own (the Istana's people, court.ts) */
  kind?: Kind;
  /** their figure's scale, where it is not a grown person's (a child, street.ts) */
  size?: number;
  /** a porter, carrying two loads on a shoulder pole (crowdLife.ts): he does not stop to talk */
  kandar?: boolean;
}

/** how the bubble is kept (crowdLife.ts sets it by quality tier): its radius, and how near newcomers may come */
export interface CrowdShape {
  radius: number;
  spawnMin: number;
  /** newcomers out of the camera's sight may come this near */
  behind: number;
  /** a newcomer set down here is a porter (r: 0..1) */
  porter?: (x: number, z: number, r: number) => boolean;
  /** the chance a spot d metres off is taken (1: every spot) */
  weight?: (d: number, inner: number, radius: number) => number;
}

/** the camera: where it is and the way it looks */
export interface CrowdEye {
  x: number;
  z: number;
  fx: number;
  fz: number;
}

/** A small seeded random source (mulberry32), so tests are repeatable. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Crowd {
  /** one slot per figure: a slot keeps its figure while its person is replaced, so no one changes clothes in view */
  people: (Person | null)[] = [];
  /** road points within the bubble: [road, s, x, z] per point, refreshed as the player moves */
  private near: number[] = [];
  private nearAt: Vec2 | null = null;
  /** the count asked for at the last update */
  private want = 0;
  /** the bubble (FOLK's until the engine tunes it) and the camera at the last update */
  private shape: CrowdShape = { radius: FOLK.radius, spawnMin: FOLK.spawnMin, behind: FOLK.spawnMin };
  private eye: CrowdEye | null = null;

  constructor(
    private roads: Road[],
    private rand: () => number = Math.random,
    private step = 4,
  ) {}

  /** Keep the bubble this size from now on (the quality tier's, crowdLife.ts). */
  tune(shape: CrowdShape) {
    if (shape.radius !== this.shape.radius) this.nearAt = null;
    this.shape = shape;
  }

  /** the bubble's radius now */
  get radius(): number {
    return this.shape.radius;
  }

  /**
   * Advance everyone by dt; keep `want` people in the bubble round `p`. `ground` gives the height to stand them on.
   * `eye`, the camera, lets newcomers come nearer where it does not look.
   */
  update(dt: number, p: Vec2, want: number, ground: (x: number, z: number) => number, eye?: CrowdEye) {
    this.eye = eye ?? null;
    this.refreshNear(p);
    this.want = want;
    const R = this.shape.radius;
    // whoever left the bubble is replaced in the same slot, out of the player's way
    while (this.people.length < want) this.people.push(null);
    const first = this.people.every((q) => !q);
    for (let i = 0; i < this.people.length; i++) {
      const q = this.people[i];
      if (q?.busy) continue; // at prayer or at silat: theirs to move and to let go (jemaah.ts, gelanggang.ts)
      // over the count: they go as they walk off past the bubble's edge, not in front of the player
      if (i >= want) {
        if (q && Math.hypot(q.x - p.x, q.z - p.z) > R) this.people[i] = null;
      } else if (!q || Math.hypot(q.x - p.x, q.z - p.z) > R + 20) this.people[i] = this.spawn(p, first ? FOLK.nearMin : this.shape.spawnMin);
    }
    for (const q of this.people) {
      if (!q || q.busy) continue;
      this.walk(q, dt, p);
      q.y = ground(q.x, q.z);
    }
    this.meetings(dt);
  }

  /**
   * Take in someone come from elsewhere (out of a house, to go to prayer): into a free slot `ok` takes, past the count
   * where one is free, so the street keeps its own. Returns the slot.
   */
  adopt(q: Person, ok: (slot: number) => boolean = () => true): number {
    let i = this.people.findIndex((o, k) => !o && k >= this.want && ok(k));
    if (i < 0) i = this.people.findIndex((o, k) => !o && ok(k));
    if (i < 0) {
      i = this.people.length;
      while (!ok(i)) this.people[i++] = null;
    }
    this.people[i] = q;
    return i;
  }

  /**
   * Back from prayer or practice to the road: on road `road` at s, `side` metres off its middle, going the way they
   * face, at a walk of their own (one who came out of a house had none).
   */
  release(q: Person, at?: { road: number; s: number; side: number }) {
    q.busy = false;
    q.pose = undefined;
    if (!q.speed) q.speed = FOLK.walk[0] + this.rand() * (FOLK.walk[1] - FOLK.walk[0]);
    const r = at && this.roads[at.road];
    if (!at || !r) return;
    q.road = at.road;
    q.s = Math.max(0, Math.min(r.length, at.s));
    q.side = at.side;
    q.idle = 0;
    const a = along(r, q.s);
    q.dir = Math.sin(q.yaw) * a.dx + Math.cos(q.yaw) * a.dz >= 0 ? 1 : -1;
    this.place(q);
  }

  /** Gone indoors (or too far to follow): the slot is free. */
  drop(q: Person) {
    const i = this.people.indexOf(q);
    if (i >= 0) this.people[i] = null;
  }

  /** a road by its place in the list */
  roadAt(i: number): Road {
    return this.roads[i];
  }

  /** where one stands on road `road` at s, `side` metres off its middle */
  spotOn(road: number, s: number, side: number): Vec2 {
    const a = along(this.roads[road], s);
    return { x: a.x + a.dz * side, z: a.z - a.dx * side };
  }

  /** places on the roads within r of (x, z), every few metres along them */
  pointsNear(x: number, z: number, r: number): { road: number; s: number; x: number; z: number }[] {
    const out: { road: number; s: number; x: number; z: number }[] = [];
    this.roads.forEach((rd, ri) => {
      for (let s = 0; s <= rd.length; s += this.step) {
        const a = along(rd, s);
        if (Math.hypot(a.x - x, a.z - z) < r) out.push({ road: ri, s, x: a.x, z: a.z });
      }
    });
    return out;
  }

  /** Two walkers who pass close may stop and talk a while, face to face; a fright or a lost partner ends it. */
  private meetings(dt: number) {
    const live = this.live;
    const here = new Set(live);
    for (const q of live) {
      q.chatCd = Math.max(0, (q.chatCd ?? 0) - dt);
      if (q.with && (q.busy || !here.has(q.with) || q.with.with !== q || q.fear > 0 || q.with.fear > 0 || q.cower)) this.part(q);
    }
    const free = (q: Person) => !q.busy && !q.kandar && !q.with && q.fear <= 0 && !q.cower && q.idle <= 0 && (q.chatCd ?? 0) <= 0;
    for (let i = 0; i < live.length; i++) {
      const a = live[i];
      if (!free(a)) continue;
      for (let j = i + 1; j < live.length; j++) {
        const b = live[j];
        if (!free(b) || Math.hypot(a.x - b.x, a.z - b.z) > FOLK.meet) continue;
        if (this.rand() >= FOLK.chance) {
          // not this time: no asking again straight away
          a.chatCd = b.chatCd = 6;
          break;
        }
        const t = FOLK.talk + this.rand() * FOLK.talkRand;
        a.with = b;
        b.with = a;
        a.idle = b.idle = t;
        a.yaw = Math.atan2(b.x - a.x, b.z - a.z);
        b.yaw = Math.atan2(a.x - b.x, a.z - b.z);
        break;
      }
    }
  }

  /** a talk ends: both go on their way */
  private part(q: Person) {
    const o = q.with;
    q.with = null;
    q.speaking = false;
    q.chatCd = FOLK.again;
    if (q.fear <= 0) q.idle = Math.min(q.idle, 0.5);
    if (o && o.with === q) this.part(o);
  }

  /** the pairs talking now */
  get talking(): [Person, Person][] {
    const out: [Person, Person][] = [];
    for (const q of this.live) if (q.with && q.with.with === q && this.people.indexOf(q) < this.people.indexOf(q.with)) out.push([q, q.with]);
    return out;
  }

  /** more walks (the lanes of a newly reached part of town) */
  addRoads(rs: Road[]) {
    if (!rs.length) return;
    this.roads.push(...rs);
    this.nearAt = null;
  }

  /** the people in the bubble now */
  get live(): Person[] {
    return this.people.filter((q): q is Person => !!q);
  }

  /** People within r of `at` run from it. Returns those who saw it (and were not already running). */
  scare(at: Vec2, r: number): Person[] {
    const out: Person[] = [];
    for (const q of this.live) {
      if (q.fear > 0 || Math.hypot(q.x - at.x, q.z - at.z) > r) continue;
      q.fear = FOLK.fear * (0.8 + this.rand() * 0.5);
      q.from = { x: at.x, z: at.z };
      q.cower = false;
      out.push(q);
    }
    return out;
  }

  private refreshNear(p: Vec2) {
    if (this.nearAt && Math.hypot(p.x - this.nearAt.x, p.z - this.nearAt.z) < 10) return;
    this.nearAt = { x: p.x, z: p.z };
    const R2 = this.shape.radius * this.shape.radius;
    const out: number[] = [];
    this.roads.forEach((r, ri) => {
      for (let s = 0; s <= r.length; s += this.step) {
        const a = along(r, s);
        const dx = a.x - p.x;
        const dz = a.z - p.z;
        if (dx * dx + dz * dz < R2) out.push(ri, s, a.x, a.z);
      }
    });
    this.near = out;
  }

  private spawn(p: Vec2, min: number): Person | null {
    const n = this.near.length / 4;
    if (!n) return null;
    const { radius, behind, porter, weight } = this.shape;
    const eye = this.eye;
    for (let tries = 0; tries < 16; tries++) {
      const i = Math.floor(this.rand() * n) * 4;
      const x = this.near[i + 2];
      const z = this.near[i + 3];
      const d = Math.hypot(x - p.x, z - p.z);
      // nearer than `min` only behind the camera, and never nearer than `behind`
      if (d < min && !(eye && min > behind && d >= behind && unseen(x, z, eye))) continue;
      if (weight && this.rand() > weight(d, min, radius)) continue;
      const carries = !!porter?.(x, z, this.rand());
      const [lo, hi] = carries ? PORTERS.walk : FOLK.walk;
      const q: Person = {
        road: this.near[i],
        s: this.near[i + 1],
        dir: this.rand() < 0.5 ? 1 : -1,
        side: (this.rand() * 2 - 1) * (this.roads[this.near[i]].side ?? FOLK.side),
        speed: lo + this.rand() * (hi - lo),
        x,
        y: 0,
        z,
        yaw: 0,
        idle: this.rand() < 0.25 ? 2 + this.rand() * 8 : 0,
        fear: 0,
        from: null,
        cower: false,
        pace: 0,
      };
      // (a porter is a man: the kandar was men's work)
      if (carries) {
        q.kandar = true;
        q.kind = "man";
      }
      this.place(q);
      return q;
    }
    return null;
  }

  /** Stand q on its road at s, `side` metres off the centre, facing the way it walks. */
  private place(q: Person) {
    const a = along(this.roads[q.road], q.s);
    const ox = q.x;
    const oz = q.z;
    // the road's left-hand normal (dz, -dx) carries the side offset
    q.x = a.x + a.dz * q.side;
    q.z = a.z - a.dx * q.side;
    if (q.idle <= 0) q.yaw = Math.atan2(a.dx * q.dir, a.dz * q.dir);
    q.pace = Math.hypot(q.x - ox, q.z - oz);
  }

  private walk(q: Person, dt: number, p: Vec2) {
    if (q.fear > 0) {
      q.fear -= dt;
      const f = q.from!;
      let dx = q.x - f.x;
      let dz = q.z - f.z;
      const d = Math.hypot(dx, dz) || 1;
      dx /= d;
      dz /= d;
      q.x += dx * FOLK.flee * dt;
      q.z += dz * FOLK.flee * dt;
      q.yaw = Math.atan2(dx, dz);
      q.pace = FOLK.flee * dt;
      if (q.fear <= 0) {
        q.cower = true;
        q.yaw = Math.atan2(-dx, -dz); // turns to look back at what they ran from
      }
      return;
    }
    if (q.cower) {
      q.pace = 0;
      return;
    }
    // stepping round the player: slide toward the far side of the road
    const pd = Math.hypot(q.x - p.x, q.z - p.z);
    if (pd < 1.4) {
      const r = this.roads[q.road];
      const a = along(r, q.s);
      const sideOfPlayer = (p.x - a.x) * a.dz - (p.z - a.z) * a.dx;
      const room = (r.side ?? FOLK.side) + (r.side === undefined ? 1 : 0.4);
      q.side = Math.max(-room, Math.min(room, q.side - Math.sign(sideOfPlayer || 1) * dt * 1.5));
    }
    if (q.idle > 0) {
      q.idle -= dt;
      q.pace = 0;
      if (q.with) {
        // face the one they talk with; a glance at a stranger who comes very close
        const at = pd < 1.8 ? p : q.with;
        q.yaw = turnToward(q.yaw, Math.atan2(at.x - q.x, at.z - q.z), 3 * dt);
        if (q.idle <= 0) this.part(q);
      } else if (pd < 6) q.yaw = turnToward(q.yaw, Math.atan2(p.x - q.x, p.z - q.z), 2 * dt); // they watch you pass
      return;
    }
    const r = this.roads[q.road];
    q.s += q.dir * q.speed * dt;
    if (q.s <= 0 || q.s >= r.length) {
      q.s = Math.max(0, Math.min(r.length, q.s));
      q.dir = q.dir === 1 ? -1 : 1;
      q.idle = 1 + this.rand() * 3;
    } else if (this.rand() < dt * 0.025) q.idle = 3 + this.rand() * 8;
    this.place(q);
    q.pace = q.speed * dt;
  }
}

/** a spot well outside the camera's view (crowdLife.ts) */
function unseen(x: number, z: number, eye: CrowdEye): boolean {
  return behindView(x, z, eye, { x: eye.fx, z: eye.fz });
}

function turnToward(a: number, b: number, rate: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + Math.max(-rate, Math.min(rate, d));
}

// ---------------------------------------------------------------- the figures

/** muted multipliers for the shared character's texture (skin and cloth together), and the kain worn over it */
const TINTS = [0xe6d6bc, 0xc9cfe0, 0xd8c0b0, 0xc8d4b4, 0xeae4dc, 0xd4b89c];
const KAIN = [0x2d3f7a, 0x7a2a2a, 0x3f5a32, 0x8a6a2a, 0x5a2d5a, 0x6a4a32, 0x2a5a5a, 0xa04a2a];

interface Figure {
  group: THREE.Group;
  rig: Rig | null;
  kind: Kind;
  /** a porter's pole and loads, once this slot has carried one */
  kandar?: THREE.Mesh;
}

/** the clothes of each kind but the townsfolk's own (dressFor) */
const DRESS: Partial<Record<Kind, (i: number) => Dress>> = {
  cina: dressMerchant,
  gujerat: dressGujarati,
  ulama: dressUlama,
  penghulu: dressHeadman,
  sultan: dressSultan,
  permaisuri: dressPermaisuri,
  dayang: dressDayang,
  hulubalang: dressHulubalang,
  courtier: dressCourtier,
  pandai: dressSmith,
};

/** the figures there are models for (pandai: the smith, bare to the waist at his forge) */
type Base = "man" | "woman" | "cina" | "gujerat" | "ulama" | "penghulu" | "pandai";
/** who a figure is: one of the models, or one of them dressed for the Istana (court.ts) */
export type Kind = Base | "sultan" | "permaisuri" | "dayang" | "hulubalang" | "courtier";

/** the figures a crowd has besides the townsman, as their models load */
export type Others = Partial<Record<Exclude<Base, "man">, RigTemplate | null>>;
const OTHERS: readonly Exclude<Base, "man">[] = ["woman", "cina", "gujerat", "ulama", "penghulu", "pandai"];

/** the model each kind wears: the Sultan an orang besar's, the court's ladies a townswoman's, its men a townsman's */
const BASE: Record<Kind, Base> = { man: "man", woman: "woman", cina: "cina", gujerat: "gujerat", ulama: "ulama", penghulu: "penghulu", pandai: "pandai", sultan: "penghulu", permaisuri: "woman", dayang: "woman", hulubalang: "man", courtier: "man" };

/** who stands in, while a kind's own model is not in, when it must be a man all the same (the smith and his helper) */
const STAND_IN: Partial<Record<Kind, Kind>> = { pandai: "man" };

/** whose shops and stalls are whose */
export const KEEPERS: Record<string, "cina" | "gujerat"> = { kedai_cina: "cina", kedai_deret: "gujerat", gerai_rempah: "gujerat" };

/** which figures of a crowd are women: two in five */
export const isWoman = (i: number) => i % 5 === 1 || i % 5 === 3;

/**
 * who a slot's person is: one given their own (the Istana's, once the model it wears is in); the ulama himself; the
 * headman himself; a merchant's shop has his people; else a townsman or townswoman
 */
export function kindOf(i: number, asset: string | undefined, has: Others, ulama?: boolean, penghulu?: boolean, kind?: Kind): Kind {
  if (kind && (BASE[kind] === "man" || has[BASE[kind] as Exclude<Base, "man">])) return kind;
  if (kind && STAND_IN[kind]) return STAND_IN[kind];
  if (ulama && has.ulama) return "ulama";
  if (penghulu && has.penghulu) return "penghulu";
  const keeper = asset ? KEEPERS[asset] : undefined;
  if (keeper && has[keeper]) return keeper;
  return has.woman && isWoman(i) ? "woman" : "man";
}

const PRAYING: ReadonlySet<Anim | null> = new Set<Anim>(["qiyam", "rukuk", "sujud", "tahiyat"]);

/** how long one has the word, and one gesture with it, between two who have stopped to talk (seconds) */
export const TALK = { turn: 3.4 };

/**
 * What one of a talking pair does t seconds on: the one speaking gestures, now one way and now the other, and the one
 * listening stands. Whoever the player is overhearing speaks (Person.speaking); otherwise they take turns.
 */
export function talkPose(q: Person, t: number): Anim {
  const o = q.with;
  if (!o) return "idle";
  const first = q.x < o.x || (q.x === o.x && q.z < o.z);
  const turn = Math.floor(t / TALK.turn);
  const mine = q.speaking || o.speaking ? !!q.speaking : (turn % 2 === 0) === first;
  if (!mine) return "idle";
  return (Math.floor(turn / 2) + (first ? 0 : 1)) % 2 ? "wonder" : "explain";
}

/** The meshes for a crowd: one figure per person slot, the shared model when it has loaded, else a plain one. */
export class CrowdView {
  readonly root = new THREE.Group();
  private figs: Figure[] = [];
  private mats = new Map<number, THREE.Material>();
  private tick = 0;
  /** the pestle, broom and cloth of those at their work */
  private props = new WorkProps(this.root);
  /** the porters' shoulder poles */
  private kandars = new Kandars();
  /** seconds this crowd has been drawn, for the turns of talk */
  private t = 0;
  private shown: readonly (Person | null)[] = [];

  constructor(
    private template: RigTemplate | null,
    /** a different set of clothes (the people at home are not the people on the road) */
    private salt = 0,
    /** the townswoman (some of the crowd, isWoman) and the merchants (their shops, kindOf), where given */
    private others: Others = {},
  ) {
    this.root.name = "folk";
  }

  /** The model arrived after the crowd was built: rebuild the figures with it. */
  setTemplate(t: RigTemplate | null, others: Others = this.others) {
    const same = OTHERS.every((k) => (others[k] ?? null) === (this.others[k] ?? null));
    if (t === this.template && same) return;
    this.template = t;
    this.others = others;
    for (const f of this.figs) {
      f.rig?.dispose();
      this.root.remove(f.group);
      this.props.drop(f);
    }
    this.figs = [];
  }

  /** where the head of one of them is now, if they are of this crowd and their figure has one */
  head(q: Person, out: THREE.Vector3): boolean {
    const i = this.shown.indexOf(q);
    const bone = this.figs[i]?.rig?.object.getObjectByName("Head");
    if (!bone) return false;
    bone.getWorldPosition(out);
    return true;
  }

  /** `still`: the world is held (the player is talking to someone), so no one walks on the spot */
  sync(people: (Person | null)[], dt: number, eye: Vec2, still = false) {
    this.shown = people;
    while (this.figs.length < people.length) this.figs.push(this.make(this.figs.length + this.salt, this.kind(this.figs.length, people[this.figs.length])));
    this.tick++;
    this.t += dt;
    this.figs.forEach((_, i) => {
      const q = people[i];
      let f = this.figs[i];
      f.group.visible = !!q;
      if (!q) {
        this.props.drop(f);
        return;
      }
      // the slot has passed to someone of another kind: another figure
      const kind = this.kind(i, q);
      if (kind !== f.kind) {
        f.rig?.dispose();
        f.group.removeFromParent();
        this.props.drop(f);
        f = this.figs[i] = this.make(i + this.salt, kind);
      }
      f.group.position.set(q.x, q.y, q.z);
      if (q.size) f.group.scale.setScalar(q.size);
      // a porter's pole on his shoulder (put down while he runs or cowers; not drawn far off, where it is a speck)
      const pole = !!q.kandar && q.fear <= 0 && !q.cower && Math.abs(q.x - eye.x) + Math.abs(q.z - eye.z) < 90;
      if (pole && !f.kandar) f.group.add((f.kandar = this.kandars.make(i)));
      if (f.kandar) {
        f.kandar.visible = pole;
        if (pole) Kandars.pose(f.kandar, this.t + i, dt > 0 && !still && q.pace > 0 ? 1 : 0);
      }
      const talks = q.speaking || (!q.greet && (q.saying ?? 0) > 0);
      f.group.rotation.set(q.lie ? -Math.PI / 2 : 0, q.yaw + (talks ? Math.sin(this.tick * 0.09 + i) * 0.12 : 0), talks ? Math.sin(this.tick * 0.13 + i) * 0.03 : 0);
      if (!f.rig) return;
      const v = dt > 0 && !still ? q.pace / dt : 0;
      if (q.greet) q.greet = Math.max(0, q.greet - dt);
      else if (q.saying) q.saying = Math.max(0, q.saying - dt);
      const greeting = q.greet && !q.lie && !q.cower && q.fear <= 0 && v < 0.2;
      const a: Anim = greeting ? "salam" : q.saying !== undefined && !q.lie ? listenPose(q.pose, q.saying, q.sayN ?? 0) : q.pose ?? (q.cower ? "crouchIdle" : v > 2.5 ? "run" : v > 0.2 ? "walk" : q.with && q.fear <= 0 ? talkPose(q, this.t) : "idle");
      // from one posture of prayer to the next takes its time
      f.rig.play(a, PRAYING.has(a) || PRAYING.has(f.rig.playing) ? 0.8 : 0.25);
      // the near ones every frame, the rest every third (with three frames' time)
      const near = Math.hypot(q.x - eye.x, q.z - eye.z) < 45;
      if (near || (this.tick + i) % 3 === 0) f.rig.update(near ? dt : dt * 3);
      // at work: the tool in the hands (only for those near enough to see it, and put by while they greet someone)
      this.props.update(f, f.group, f.rig, a === q.pose ? q.pose : undefined, near);
    });
  }

  private mat(color: number): THREE.Material {
    let m = this.mats.get(color);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true });
      this.mats.set(color, m);
    }
    return m;
  }

  private kind(i: number, q: Person | null | undefined): Kind {
    return kindOf(i + this.salt, q?.asset, this.others, q?.ulama, q?.penghulu, q?.kind);
  }

  private make(i: number, kind: Kind): Figure {
    const g = new THREE.Group();
    g.rotation.order = "YXZ"; // turned, then laid down on its back (a sleeper)
    const k = (i * 7 + 3) % KAIN.length;
    let rig: Rig | null = null;
    const base = BASE[kind];
    const t = base === "man" ? this.template : (this.others[base] ?? null);
    // our own cast figure already wears a samping, and is dressed in other colours; the base body gets a kain
    let cast = false;
    t?.object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) cast ||= isCast(m);
    });
    if (!cast) {
      const kain = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.7, 8, 1, true), this.mat(KAIN[k]));
      kain.position.y = 0.55;
      kain.castShadow = true;
      g.add(kain);
    }
    if (t) {
      rig = new Rig(t, cloneSkinned);
      const tint = new THREE.Color(TINTS[i % TINTS.length]);
      const dress = DRESS[kind]?.(i) ?? dressFor(i);
      rig.object.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const tintOne = (m: THREE.Material) => {
          if (/eye/i.test(m.name)) return m;
          if (isCast(m)) return dressed(m, dress);
          const c = m.clone() as THREE.MeshStandardMaterial;
          c.color?.multiply(tint);
          return c;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(tintOne) : tintOne(mesh.material);
      });
      g.add(rig.object);
      rig.play("idle", 0);
    } else {
      const baju = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.65, 8), this.mat(TINTS[i % TINTS.length]));
      baju.position.y = 1.2;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), this.mat(0xc89a72));
      head.position.y = 1.66;
      baju.castShadow = head.castShadow = true;
      g.add(baju, head);
    }
    g.scale.setScalar(0.9 + ((i * 37) % 10) / 100);
    this.root.add(g);
    return { group: g, rig, kind };
  }

  dispose() {
    for (const f of this.figs) f.rig?.dispose();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh) m.geometry.dispose();
    });
    for (const m of this.mats.values()) m.dispose();
    this.kandars.dispose();
    this.root.removeFromParent();
  }
}
