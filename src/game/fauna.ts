// Haiwan: the open map's animals, kept in a bubble round the player like the townsfolk (folk.ts).
//
// Herds are tied to what stands on the map: chickens and goats to the kampung houses, water buffalo to the field
// huts (dangau), macaques to the jungle trees. Whether a given house or tree has a herd is fixed by its position (a
// hash), so the same yard always has its hens. Each animal wanders about its herd's home, stopping to graze or peck,
// and runs from the player when they come too close (closer when walking slowly, further when running); a scattered
// flock of hens squawks, which the engine lets nearby guards hear. Buffalo only turn to look.
//
// Kancil (mouse-deer) dart off at the jungle edge. Wild elephants (gajah) roam the deep jungle round the great
// tualang trees and charge a player who comes too close; the Sultan's two war elephants stand by the Istana, tame.
// Crocodiles (buaya) lurk in the rivers and mangroves with their eyes at the surface, and go for a swimmer, or for
// someone standing right at the water's edge.
//
// Overhead, flocks of birds wheel by day and bats flit at dusk; at night fireflies blink over the mangroves and
// nipah. The models are a few merged low-poly shapes each, with legs, heads and wings swung in code.
import * as THREE from "three";
import { poseOf } from "./creatureLife";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vec2 } from "./logic";
import type { HorseRig } from "./horse";

export type Kind = "ayam" | "kambing" | "kerbau" | "kera" | "kancil" | "gajah" | "gajah_raja";

interface KindDef {
  /** the placed assets a herd lives by */
  near: ReadonlySet<string>;
  /** share of those that have one */
  chance: number;
  herd: [number, number];
  /** how far from home an animal wanders, and how far out from the asset's origin home is */
  roam: number;
  out: [number, number];
  walk: number;
  run: number;
  /** runs when the player is this close (walking / running); 0: never runs */
  shy: [number, number];
  /** at most this many herds round the player */
  max: number;
  /** charges a player who comes this close (wild elephants) */
  charge?: number;
  /** the player cannot walk through it: its radius */
  solid?: number;
}

const HOUSES = new Set(["rumah_bujang", "rumah_serambi", "teratak", "rumah_nelayan", "rumah_ulama"]);
export const KINDS: Record<Kind, KindDef> = {
  ayam: { near: HOUSES, chance: 0.35, herd: [3, 6], roam: 6, out: [2, 7], walk: 0.5, run: 3.2, shy: [2.5, 7], max: 7 },
  kambing: { near: HOUSES, chance: 0.12, herd: [1, 3], roam: 8, out: [6, 11], walk: 0.6, run: 2.6, shy: [2, 5], max: 3 },
  kerbau: { near: new Set(["dangau"]), chance: 0.6, herd: [1, 2], roam: 14, out: [6, 14], walk: 0.5, run: 0, shy: [0, 0], max: 3 },
  kera: { near: new Set(["pokok_hutan", "pokok_bukit", "pokok_tualang"]), chance: 0.04, herd: [2, 5], roam: 9, out: [3, 8], walk: 0.9, run: 4.5, shy: [9, 14], max: 2 },
  kancil: { near: new Set(["pokok_hutan", "pokok_bukit", "buluh"]), chance: 0.03, herd: [1, 2], roam: 8, out: [2, 6], walk: 0.6, run: 6.5, shy: [6, 12], max: 3 },
  gajah: { near: new Set(["pokok_tualang"]), chance: 0.18, herd: [3, 5], roam: 26, out: [10, 22], walk: 0.8, run: 0, shy: [0, 0], max: 1, charge: 14, solid: 1.7 },
  gajah_raja: { near: new Set(["istana"]), chance: 1, herd: [2, 2], roam: 5, out: [34, 48], walk: 0.4, run: 0, shy: [0, 0], max: 1, solid: 1.7 },
};
/** kerbau are solid too */
KINDS.kerbau.solid = 0.9;

export const BUAYA = { max: 3, radius: 80, sense: 15, swim: 2.9, lunge: 1.7, bank: 3, cooldown: 2.5, depth: 0.22 };
export const GAJAH = { speed: 5.2, time: 4, hit: 2.6, rest: 8 };

export const FAUNA = { radius: 90, refresh: 15, squawkRange: 14 };

export interface FaunaWorld {
  places(x: number, z: number, r: number, names: ReadonlySet<string>): { x: number; z: number }[];
  clear(x: number, z: number, r: number): boolean;
  dry(x: number, z: number): boolean;
  ground(x: number, z: number): number;
  /** deep enough to swim, and the water's surface there (the crocodiles) */
  swim?(x: number, z: number): boolean;
  water?(x: number, z: number): number;
}

/** A crocodile: lying low by its home, after a swimmer, or backing off after a bite. */
export interface Buaya {
  x: number;
  y: number;
  z: number;
  yaw: number;
  home: Vec2;
  act: "lurk" | "stalk" | "back";
  t: number;
  step: number;
}

/** what the animals did to the player this frame */
export interface FaunaEvents {
  /** hens scattered squawking here */
  squawks: Vec2[];
  /** bitten or trampled, by what and from where */
  hits: { by: "buaya" | "gajah"; x: number; z: number }[];
}

export interface Animal {
  kind: Kind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** what it is doing and for how long more */
  act: "stand" | "graze" | "walk" | "run" | "charge";
  t: number;
  to: Vec2 | null;
  speed: number;
  /** gait phase, for the legs */
  step: number;
}

interface Herd {
  key: number;
  kind: Kind;
  home: Vec2;
  animals: Animal[];
  squawked: number;
}

/** 0..1 from a position, the same every time */
const hash = (x: number, z: number, k: number) => {
  const h = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return h - Math.floor(h);
};

/** what can be hunted, and what it gives (trade.ts items) */
export const PREY: Partial<Record<Kind, "kancil" | "ayam">> = { kancil: "kancil", ayam: "ayam" };

export class Fauna {
  herds: Herd[] = [];
  crocs: Buaya[] = [];
  /** animals killed, by herd: a herd laid out again is that many fewer */
  private taken = new Map<number, number>();
  private at: Vec2 | null = null;
  /** seconds before a wild elephant charges again, and before a crocodile can bite again */
  private calm = 0;

  constructor(
    private w: FaunaWorld,
    private rand: () => number = Math.random,
  ) {}

  get animals(): Animal[] {
    return this.herds.flatMap((h) => h.animals);
  }

  /** A hunted animal falls: it is gone from its herd, and stays gone. */
  kill(a: Animal): boolean {
    for (const h of this.herds) {
      const i = h.animals.indexOf(a);
      if (i < 0) continue;
      h.animals.splice(i, 1);
      this.taken.set(h.key, (this.taken.get(h.key) ?? 0) + 1);
      return true;
    }
    return false;
  }

  /**
   * Advance by dt. `p` is the player, `running` whether they run, `swimming` whether they are in the water.
   * Returns where hens scattered with a squawk (for the guards to hear) and any bite or trampling.
   */
  update(dt: number, p: Vec2, running: boolean, swimming = false): FaunaEvents {
    if (!this.at || Math.hypot(p.x - this.at.x, p.z - this.at.z) > FAUNA.refresh) this.refresh(p);
    const ev: FaunaEvents = { squawks: [], hits: [] };
    const out = ev.squawks;
    this.calm = Math.max(0, this.calm - dt);
    this.stepCrocs(dt, p, swimming, ev);
    for (const h of this.herds) {
      const d = KINDS[h.kind];
      h.squawked = Math.max(0, h.squawked - dt);
      let fled = false;
      for (const a of h.animals) {
        const pd = Math.hypot(a.x - p.x, a.z - p.z);
        // a wild elephant that has the player too close comes at them
        if (d.charge && pd < d.charge && a.act !== "charge" && this.calm <= 0) {
          a.act = "charge";
          a.t = GAJAH.time;
          a.speed = GAJAH.speed;
        }
        if (a.act === "charge") {
          a.to = { x: p.x, z: p.z };
          if (pd < GAJAH.hit && this.calm <= 0) {
            ev.hits.push({ by: "gajah", x: a.x, z: a.z });
            this.calm = GAJAH.rest;
            a.t = 0;
          }
        }
        const shy = running ? d.shy[1] : d.shy[0];
        if (d.run > 0 && pd < shy && a.act !== "run") {
          // away from the player, a little to one side, to somewhere it can stand
          const ang = Math.atan2(a.x - p.x, a.z - p.z) + (this.rand() - 0.5) * 1.2;
          const r = shy + 3 + this.rand() * 4;
          a.to = { x: p.x + Math.sin(ang) * r, z: p.z + Math.cos(ang) * r };
          a.act = "run";
          a.t = 2.5;
          a.speed = d.run * (0.85 + this.rand() * 0.3);
          fled = true;
        }
        this.move(a, h, dt, p, pd);
        a.y = this.w.ground(a.x, a.z);
      }
      if (fled && h.kind === "ayam" && running && h.squawked <= 0) {
        h.squawked = 6;
        out.push({ x: h.home.x, z: h.home.z });
      }
    }
    return ev;
  }

  /** The crocodiles: kept up to BUAYA.max round the player, each by a stretch of deep water near a bank. */
  private stepCrocs(dt: number, p: Vec2, swimming: boolean, ev: FaunaEvents) {
    const { swim, water } = this.w;
    if (!swim || !water) return;
    this.crocs = this.crocs.filter((c) => Math.hypot(c.home.x - p.x, c.home.z - p.z) < BUAYA.radius + 30);
    for (let tries = 0; this.crocs.length < BUAYA.max && tries < 6; tries++) {
      const a = this.rand() * Math.PI * 2;
      const r = 25 + this.rand() * (BUAYA.radius - 25);
      const x = p.x + Math.sin(a) * r;
      const z = p.z + Math.cos(a) * r;
      if (!swim(x, z)) continue;
      // a bank within 10 m: they keep to the edges of the river, not the middle of the strait
      let bank = false;
      for (let k = 0; k < 8 && !bank; k++) bank = this.w.dry(x + Math.sin(k * 0.785) * 10, z + Math.cos(k * 0.785) * 10);
      if (!bank) continue;
      this.crocs.push({ x, y: water(x, z) - BUAYA.depth, z, yaw: this.rand() * 6.28, home: { x, z }, act: "lurk", t: 0, step: 0 });
    }
    for (const c of this.crocs) {
      const pd = Math.hypot(c.x - p.x, c.z - p.z);
      // a swimmer near, or someone right at the edge of the water by it
      const prey = (swimming && pd < BUAYA.sense) || pd < BUAYA.bank;
      c.t = Math.max(0, c.t - dt);
      if (c.act === "back" && c.t <= 0) c.act = "lurk";
      if (c.act !== "back") c.act = prey ? "stalk" : "lurk";
      let to: Vec2;
      let sp: number;
      if (c.act === "stalk") {
        to = p;
        sp = BUAYA.swim;
        if (pd < BUAYA.lunge && this.calm <= 0) {
          ev.hits.push({ by: "buaya", x: c.x, z: c.z });
          this.calm = BUAYA.cooldown;
          c.act = "back";
          c.t = BUAYA.cooldown;
        }
      } else if (c.act === "back") {
        to = { x: c.x + (c.x - p.x), z: c.z + (c.z - p.z) };
        sp = 1.5;
      } else {
        // drifting about home, slowly
        to = { x: c.home.x + Math.sin(c.step * 0.05) * 4, z: c.home.z + Math.cos(c.step * 0.04) * 4 };
        sp = 0.3;
      }
      const dx = to.x - c.x;
      const dz = to.z - c.z;
      const d = Math.hypot(dx, dz);
      c.yaw = turn(c.yaw, Math.atan2(dx, dz), dt * (c.act === "stalk" ? 3 : 0.8));
      const st = Math.min(d, sp * dt);
      const nx = c.x + Math.sin(c.yaw) * st;
      const nz = c.z + Math.cos(c.yaw) * st;
      // in the water only (it may lunge a body length onto the bank at the end of a stalk)
      if (swim(nx, nz) || (c.act === "stalk" && pd < BUAYA.bank)) {
        c.x = nx;
        c.z = nz;
      }
      c.step += Math.max(st, dt);
      c.y = (swim(c.x, c.z) ? water(c.x, c.z) : this.w.ground(c.x, c.z)) - (c.act === "stalk" ? BUAYA.depth * 0.5 : BUAYA.depth);
    }
  }

  private move(a: Animal, h: Herd, dt: number, p: Vec2, pd: number) {
    const d = KINDS[a.kind];
    a.t -= dt;
    if (a.act === "walk" || a.act === "run" || a.act === "charge") {
      const to = a.to!;
      const dx = to.x - a.x;
      const dz = to.z - a.z;
      const dist = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz);
      a.yaw = turn(a.yaw, want, dt * (a.act === "run" ? 9 : a.act === "charge" ? 2 : 3));
      const stepLen = Math.min(dist, a.speed * dt);
      const nx = a.x + Math.sin(a.yaw) * stepLen;
      const nz = a.z + Math.cos(a.yaw) * stepLen;
      if (this.w.dry(nx, nz) && (a.kind === "ayam" || a.act === "charge" || this.w.clear(nx, nz, 0.3))) {
        a.x = nx;
        a.z = nz;
        a.step += stepLen;
      } else a.t = 0;
      if ((dist < 0.3 && a.act !== "charge") || a.t <= 0) this.idle(a);
      return;
    }
    // a buffalo turns its head to watch you pass
    if (a.kind === "kerbau" && pd < 8) a.yaw = turn(a.yaw, Math.atan2(p.x - a.x, p.z - a.z), dt * 0.8);
    if (a.t > 0) return;
    if (this.rand() < 0.55) {
      // off somewhere about home, if the way is clear
      const ang = this.rand() * Math.PI * 2;
      const r = Math.sqrt(this.rand()) * d.roam;
      const to = { x: h.home.x + Math.sin(ang) * r, z: h.home.z + Math.cos(ang) * r };
      if (this.w.dry(to.x, to.z) && this.w.clear(to.x, to.z, 0.4)) {
        a.to = to;
        a.act = "walk";
        a.speed = d.walk * (0.8 + this.rand() * 0.4);
        a.t = Math.hypot(to.x - a.x, to.z - a.z) / a.speed + 2;
        return;
      }
    }
    this.idle(a);
  }

  private idle(a: Animal) {
    a.act = this.rand() < 0.6 ? "graze" : "stand";
    a.t = 2 + this.rand() * 6;
    a.to = null;
  }

  private refresh(p: Vec2) {
    this.at = { x: p.x, z: p.z };
    const R = FAUNA.radius;
    this.herds = this.herds.filter((h) => Math.hypot(h.home.x - p.x, h.home.z - p.z) < R + 30);
    (Object.keys(KINDS) as Kind[]).forEach((kind, ki) => {
      const d = KINDS[kind];
      let n = this.herds.filter((h) => h.kind === kind).length;
      if (n >= d.max) return;
      for (const s of this.w.places(p.x, p.z, R, d.near)) {
        if (n >= d.max) break;
        if (hash(s.x, s.z, ki) > d.chance) continue;
        const key = Math.round(s.x * 10) * 100003 + Math.round(s.z * 10) + ki;
        if (this.herds.some((h) => h.key === key)) continue;
        // home: a clear, dry spot a few metres out from the house or tree
        const r0 = d.out[0] + hash(s.z, s.x, ki) * (d.out[1] - d.out[0]);
        let home: Vec2 | null = null;
        for (let k = 0; k < 8 && !home; k++) {
          const a0 = (hash(s.x, s.z, ki + 7) + k / 8) * Math.PI * 2;
          const h0 = { x: s.x + Math.sin(a0) * r0, z: s.z + Math.cos(a0) * r0 };
          if (this.w.dry(h0.x, h0.z) && (!d.solid || this.w.clear(h0.x, h0.z, d.solid + 1))) home = h0;
        }
        if (!home) continue;
        const count = d.herd[0] + Math.floor(hash(s.x + 1, s.z, ki) * (d.herd[1] - d.herd[0] + 1)) - (this.taken.get(key) ?? 0);
        if (count <= 0) continue;
        const animals: Animal[] = [];
        for (let i = 0; i < count; i++) {
          const ang = this.rand() * Math.PI * 2;
          const r = this.rand() * Math.min(3, d.roam);
          const ok = this.w.dry(home.x + Math.sin(ang) * r, home.z + Math.cos(ang) * r);
          const x = ok ? home.x + Math.sin(ang) * r : home.x;
          const z = ok ? home.z + Math.cos(ang) * r : home.z;
          animals.push({ kind, x, y: this.w.ground(x, z), z, yaw: this.rand() * Math.PI * 2, act: "graze", t: this.rand() * 4, to: null, speed: 0, step: this.rand() * 10 });
        }
        this.herds.push({ key, kind, home, animals, squawked: 0 });
        n++;
      }
    });
  }
}

function turn(a: number, b: number, rate: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + Math.max(-rate, Math.min(rate, d));
}

// ---------------------------------------------------------------- models

const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 });

function part(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute("uv");
  const n = out.getAttribute("position").count;
  const c = new Float32Array(n * 3);
  const col = new THREE.Color(color);
  for (let i = 0; i < n; i++) col.toArray(c, i * 3);
  out.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return out;
}
const blob = (sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, rx = 0) => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  g.scale(sx, sy, sz);
  g.rotateX(rx);
  g.translate(x, y, z);
  return part(g, color);
};
const legGeo = (r: number, len: number, color: number) => part(new THREE.CylinderGeometry(r, r * 0.8, len, 5, 1).translate(0, -len / 2, 0), color);
const cone = (r: number, h: number, x: number, y: number, z: number, color: number, rx = 0, rz = 0) =>
  part(new THREE.ConeGeometry(r, h, 5).rotateX(rx).rotateZ(rz).translate(x, y, z), color);

interface Model {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  /** where the head hangs from (it dips to graze) */
  neck: THREE.Vector3;
  leg: THREE.BufferGeometry;
  legs: [number, number, number][];
  /** how far a grazing head dips (radians) */
  dip: number;
  /** a tail that swishes, from its root, and the left ear (the right is its mirror) from its root on the head */
  tail?: { geo: THREE.BufferGeometry; at: [number, number, number] };
  ear?: { geo: THREE.BufferGeometry; at: [number, number, number] };
}

/** faces +z, feet on y = 0 */
function models(): Record<Kind, Model> {
  return {
    ayam: {
      body: blob(0.11, 0.11, 0.15, 0, 0.2, 0, 0x8a4a22),
      tail: { geo: cone(0.07, 0.16, 0, 0.04, -0.01, 0x2a3a2a, -0.9), at: [0, 0.26, -0.12] },
      head: mergeGeometries([blob(0.055, 0.06, 0.06, 0, 0.05, 0.02, 0x9a5a2a), cone(0.025, 0.05, 0, 0.11, 0.02, 0xc0281c), cone(0.015, 0.05, 0, 0.04, 0.08, 0xd8a838, Math.PI / 2)]),
      neck: new THREE.Vector3(0, 0.27, 0.12),
      leg: legGeo(0.012, 0.11, 0xc8a040),
      legs: [
        [-0.04, 0.11, 0],
        [0.04, 0.11, 0],
      ],
      dip: 1.2,
    },
    kambing: {
      body: blob(0.17, 0.2, 0.38, 0, 0.6, 0, 0xe4dccc),
      tail: { geo: blob(0.05, 0.05, 0.1, 0, 0.02, -0.04, 0xe4dccc, 0.6), at: [0, 0.64, -0.36] },
      ear: { geo: blob(0.08, 0.02, 0.04, -0.07, 0, 0, 0xcfc6b4), at: [-0.07, 0.08, 0.05] },
      head: mergeGeometries([
        blob(0.08, 0.09, 0.15, 0, 0.02, 0.1, 0x8a6a4a),
        cone(0.025, 0.16, -0.05, 0.12, 0.02, 0x3a3028, -0.6),
        cone(0.025, 0.16, 0.05, 0.12, 0.02, 0x3a3028, -0.6),
        blob(0.025, 0.06, 0.02, 0, -0.08, 0.17, 0xd8d0c0),
      ]),
      neck: new THREE.Vector3(0, 0.75, 0.32),
      leg: legGeo(0.035, 0.45, 0x8a7a6a),
      legs: [
        [-0.1, 0.45, 0.25],
        [0.1, 0.45, 0.25],
        [-0.1, 0.45, -0.25],
        [0.1, 0.45, -0.25],
      ],
      dip: 0.9,
    },
    kerbau: {
      body: mergeGeometries([blob(0.5, 0.5, 0.95, 0, 1.0, 0, 0x3a3634), blob(0.45, 0.42, 0.4, 0, 1.05, 0.6, 0x3a3634)]),
      tail: { geo: blob(0.04, 0.3, 0.04, 0, -0.3, 0, 0x2a2624), at: [0, 1.15, -0.98] },
      ear: { geo: blob(0.16, 0.03, 0.07, -0.14, 0, 0, 0x2e2a28), at: [-0.2, 0.02, 0.12] },
      head: mergeGeometries([
        blob(0.2, 0.22, 0.34, 0, -0.05, 0.25, 0x3e3a38),
        blob(0.15, 0.12, 0.12, 0, -0.14, 0.52, 0x5a5250),
        // the sweep of the horns, back and out
        part(new THREE.TorusGeometry(0.42, 0.045, 5, 10, Math.PI * 0.9).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 0.14, 0.12), 0x8a8070),
      ]),
      neck: new THREE.Vector3(0, 1.2, 0.95),
      leg: legGeo(0.09, 0.78, 0x2e2a28),
      legs: [
        [-0.3, 0.78, 0.6],
        [0.3, 0.78, 0.6],
        [-0.3, 0.78, -0.62],
        [0.3, 0.78, -0.62],
      ],
      dip: 0.75,
    },
    kera: {
      body: blob(0.13, 0.17, 0.2, 0, 0.36, 0, 0x7a6a58),
      tail: { geo: part(new THREE.CylinderGeometry(0.02, 0.012, 0.6, 4).rotateX(-1.1).translate(0, 0.05, -0.18), 0x6a5a48), at: [0, 0.4, -0.2] },
      ear: { geo: blob(0.03, 0.04, 0.015, -0.03, 0, 0, 0xc89a88), at: [-0.08, 0.06, 0.03] },
      head: mergeGeometries([blob(0.09, 0.09, 0.09, 0, 0.04, 0.04, 0x7a6a58), blob(0.06, 0.05, 0.04, 0, 0.02, 0.11, 0xc89a88)]),
      neck: new THREE.Vector3(0, 0.48, 0.16),
      leg: legGeo(0.03, 0.26, 0x6a5a48),
      legs: [
        [-0.08, 0.26, 0.12],
        [0.08, 0.26, 0.12],
        [-0.08, 0.26, -0.12],
        [0.08, 0.26, -0.12],
      ],
      dip: 0.6,
    },
    kancil: {
      body: mergeGeometries([blob(0.1, 0.11, 0.2, 0, 0.3, 0, 0x8a5a32), blob(0.06, 0.05, 0.1, 0, 0.26, 0.1, 0xe8dcc8)]),
      head: blob(0.05, 0.05, 0.08, 0, 0.02, 0.06, 0x7a4a2a),
      tail: { geo: blob(0.03, 0.04, 0.03, 0, 0.02, -0.02, 0xf0e8d8), at: [0, 0.34, -0.2] },
      ear: { geo: cone(0.02, 0.06, 0, 0.03, 0, 0x5a3a22), at: [-0.03, 0.06, 0.02] },
      neck: new THREE.Vector3(0, 0.38, 0.16),
      leg: legGeo(0.012, 0.22, 0x5a3a22),
      legs: [
        [-0.05, 0.22, 0.12],
        [0.05, 0.22, 0.12],
        [-0.05, 0.22, -0.12],
        [0.05, 0.22, -0.12],
      ],
      dip: 0.8,
    },
    gajah: elephant(false),
    gajah_raja: elephant(true),
  };
}

/** a ~2.8 m elephant; the Sultan's wear a red and gold cloth and a howdah */
function elephant(royal: boolean): Model {
  const GREY = 0x6e6866;
  const parts = [blob(0.95, 1.0, 1.45, 0, 1.95, 0, GREY)];
  if (royal)
    parts.push(
      part(new THREE.BoxGeometry(1.9, 0.08, 1.7).translate(0, 2.92, 0.05), 0x9a1c18),
      part(new THREE.BoxGeometry(2.0, 0.5, 0.05).translate(0, 2.65, 0.9), 0xd8a838),
      part(new THREE.BoxGeometry(1.2, 0.55, 1.1).translate(0, 3.25, 0), 0x6a3a1c),
      part(new THREE.ConeGeometry(0.85, 0.6, 4).rotateY(Math.PI / 4).translate(0, 3.85, 0), 0xc89a3a),
    );
  return {
    body: mergeGeometries(parts),
    head: mergeGeometries([
      blob(0.6, 0.65, 0.55, 0, 0.1, 0.25, GREY),
      // the trunk, hanging in three tapering pieces
      part(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 6).translate(0, -0.35, 0.72), GREY),
      part(new THREE.CylinderGeometry(0.11, 0.16, 0.7, 6).rotateX(0.25).translate(0, -1.05, 0.8), GREY),
      part(new THREE.CylinderGeometry(0.07, 0.11, 0.5, 6).rotateX(0.5).translate(0, -1.55, 0.95), GREY),
      // ears and tusks
      cone(0.06, 0.7, -0.25, -0.45, 0.85, 0xeee6d4, 1.9),
      cone(0.06, 0.7, 0.25, -0.45, 0.85, 0xeee6d4, 1.9),
    ]),
    tail: { geo: blob(0.08, 0.5, 0.08, 0, -0.5, 0, 0x5e5856), at: [0, 2.1, -1.45] },
    // an ear is a broad disc hung from the head, its edge nearest the head the root
    ear: { geo: part(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 8).rotateZ(Math.PI / 2).rotateY(0.35).translate(-0.12, 0, 0), 0x7a7270), at: [-0.5, 0.05, 0.05] },
    neck: new THREE.Vector3(0, 2.25, 1.35),
    leg: legGeo(0.28, 1.35, 0x625c5a),
    legs: [
      [-0.55, 1.35, 0.85],
      [0.55, 1.35, 0.85],
      [-0.55, 1.35, -0.85],
      [0.55, 1.35, -0.85],
    ],
    dip: 0.35,
  };
}

/** a crocodile, flat to the water: about 4 m nose to tail */
function buayaModel(): THREE.BufferGeometry {
  const O = 0x3e4a2e;
  return mergeGeometries([
    blob(0.42, 0.2, 1.1, 0, 0.12, 0, O),
    part(new THREE.ConeGeometry(0.3, 1.9, 6).rotateX(-Math.PI / 2).translate(0, 0.08, -1.95), O),
    blob(0.24, 0.13, 0.62, 0, 0.12, 1.4, 0x4a5636),
    blob(0.06, 0.05, 0.06, -0.12, 0.26, 1.15, 0xc8b040),
    blob(0.06, 0.05, 0.06, 0.12, 0.26, 1.15, 0xc8b040),
    ...[
      [-0.45, 0.6],
      [0.45, 0.6],
      [-0.45, -0.55],
      [0.45, -0.55],
    ].map(([x, z]) => blob(0.12, 0.06, 0.2, x, 0.02, z, O)),
  ]);
}

interface Figure {
  group: THREE.Group;
  body: THREE.Mesh;
  head: THREE.Mesh;
  legs: THREE.Mesh[];
  tail: THREE.Mesh | null;
  ears: THREE.Mesh[];
  neck: THREE.Vector3;
  /** a seed of its own, so no two animals swish together */
  seed: number;
}

/** The animals' meshes: one figure per animal, kept by the animal object it draws. */
export class FaunaView {
  readonly root = new THREE.Group();
  private mat = mat();
  private m = models();
  private figs = new Map<Animal, Figure>();
  private birds: Birds;
  private flies: Fireflies;
  private crocGeo = buayaModel();
  private crocs = new Map<Buaya, THREE.Mesh>();

  constructor() {
    this.root.name = "fauna";
    this.birds = new Birds(this.root);
    this.flies = new Fireflies(this.root);
  }

  private make(a: Animal): Figure {
    const m = this.m[a.kind];
    const group = new THREE.Group();
    const body = new THREE.Mesh(m.body, this.mat);
    const head = new THREE.Mesh(m.head, this.mat);
    head.position.copy(m.neck);
    // a tail hung from its root, and ears from theirs (the left one drawn, the right mirrored): they move on their own
    let tail: THREE.Mesh | null = null;
    if (m.tail) {
      tail = new THREE.Mesh(m.tail.geo, this.mat);
      tail.position.set(...m.tail.at);
    }
    const ears: THREE.Mesh[] = [];
    if (m.ear)
      for (const side of [-1, 1]) {
        const e = new THREE.Mesh(m.ear.geo, this.mat);
        e.position.set(m.ear.at[0] * -side, m.ear.at[1], m.ear.at[2]);
        e.scale.x = -side;
        head.add(e);
        ears.push(e);
      }
    const solid = a.kind === "kerbau" || a.kind === "kambing" || a.kind === "gajah" || a.kind === "gajah_raja";
    const legs = m.legs.map(([x, y, z]) => {
      const l = new THREE.Mesh(m.leg, this.mat);
      l.position.set(x, y, z);
      return l;
    });
    for (const o of [body, head, ...legs, ...(tail ? [tail] : [])]) o.castShadow = solid;
    group.add(body, head, ...legs);
    if (tail) group.add(tail);
    this.root.add(group);
    return { group, body, head, legs, tail, ears, neck: m.neck, seed: (a.x * 7.13 + a.z * 3.71) % 97 };
  }

  /**
   * Draw the animals; `time` drives the birds and fireflies, `dark` (0..1) brings out the bats and fireflies,
   * `places` finds the mangroves for the fireflies.
   */
  sync(animals: Animal[], time: number, eye: THREE.Vector3, dark: number, ground: (x: number, z: number) => number, fliesAt: () => Vec2[], crocs: Buaya[] = []) {
    const liveC = new Set(crocs);
    for (const [c, m] of this.crocs)
      if (!liveC.has(c)) {
        this.root.remove(m);
        this.crocs.delete(c);
      }
    for (const c of crocs) {
      let m = this.crocs.get(c);
      if (!m) {
        m = new THREE.Mesh(this.crocGeo, this.mat);
        this.root.add(m);
        this.crocs.set(c, m);
      }
      m.position.set(c.x, c.y, c.z);
      // the tail sweeps as it swims
      m.rotation.set(0, c.yaw + Math.sin(c.step * (c.act === "stalk" ? 3 : 0.8)) * 0.08, 0);
    }
    const live = new Set(animals);
    for (const [a, f] of this.figs)
      if (!live.has(a)) {
        this.root.remove(f.group);
        this.figs.delete(a);
      }
    for (const a of animals) {
      let f = this.figs.get(a);
      if (!f) {
        f = this.make(a);
        this.figs.set(a, f);
      }
      const m = this.m[a.kind];
      f.group.position.set(a.x, a.y, a.z);
      f.group.rotation.y = a.yaw;
      const moving = a.act === "walk" || a.act === "run" || a.act === "charge";
      const stride = a.kind === "ayam" ? 9 : a.kind === "kerbau" ? 2.2 : 4;
      const fast = a.act === "run" || a.act === "charge";
      const swing = moving ? Math.sin(a.step * (a.kind.startsWith("gajah") ? 1.6 : stride)) * (fast ? 0.7 : 0.45) : 0;
      f.legs.forEach((l, i) => (l.rotation.x = (i % 2 === (i >> 1) % 2 ? 1 : -1) * swing));
      // grazing: the head goes down and comes up now and then; a hen pecks quickly
      const graze = a.act === "graze" ? (a.kind === "ayam" ? Math.max(0, Math.sin(time * 7 + a.step)) : 0.6 + 0.4 * Math.sin(time * 0.7 + a.step)) : 0;
      // the habits (creatureLife.ts): tail, ears, glances, breathing, a scratch
      const pose = poseOf(a.kind, a.act, time, f.seed, a.step);
      // a charging elephant throws its head up
      f.head.rotation.set(a.act === "charge" ? -0.35 : graze * m.dip + pose.head, pose.look, 0);
      f.head.position.set(f.neck.x, f.neck.y, f.neck.z + pose.bob);
      f.group.position.y += moving && a.act === "run" ? Math.abs(Math.sin(a.step * stride)) * 0.04 : 0;
      f.body.scale.y = pose.breath;
      f.group.rotation.z = pose.roll;
      if (f.tail) f.tail.rotation.set(pose.tail[1], 0, pose.tail[0]);
      const wide = a.kind.startsWith("gajah");
      f.ears.forEach((e, i) => {
        const flick = i === 0 ? pose.earL : pose.earR;
        const out = i === 0 ? -1 : 1;
        if (wide) e.rotation.y = out * flick * 0.7;
        else e.rotation.z = out * flick * 0.5;
      });
      if (pose.leg >= 0 && f.legs[pose.leg]) f.legs[pose.leg].rotation.x = -pose.lift * 1.4;
    }
    this.birds.update(time, eye, dark, ground);
    this.flies.update(time, eye, dark, fliesAt);
  }

  dispose() {
    for (const m of Object.values(this.m)) for (const g of [m.body, m.head, m.leg, m.tail?.geo, m.ear?.geo]) g?.dispose();
    this.crocGeo.dispose();
    this.mat.dispose();
    this.birds.dispose();
    this.flies.dispose();
    this.root.removeFromParent();
  }
}

// ---------------------------------------------------------------- birds and bats

const FLOCKS = 4;
const PER_FLOCK = 9;

/** Flocks wheeling over the player by day (dark birds), bats at dusk and night: two flapping wings each, instanced. */
class Birds {
  private wingL: THREE.InstancedMesh;
  private wingR: THREE.InstancedMesh;
  private mat = new THREE.MeshBasicMaterial({ color: 0x1e1a18, side: THREE.DoubleSide });
  private o = new THREE.Object3D();

  constructor(root: THREE.Group) {
    const n = FLOCKS * PER_FLOCK;
    const wing = (s: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0.12, 0, 0, -0.1, s * 0.42, 0, -0.06]), 3));
      return g;
    };
    this.wingL = new THREE.InstancedMesh(wing(-1), this.mat, n);
    this.wingR = new THREE.InstancedMesh(wing(1), this.mat, n);
    for (const w of [this.wingL, this.wingR]) {
      w.frustumCulled = false;
      root.add(w);
    }
  }

  update(t: number, eye: THREE.Vector3, dark: number, ground: (x: number, z: number) => number) {
    // birds by day, bats from dusk; none in the dead of night
    const bats = dark > 0.35;
    const show = dark < 0.95;
    this.wingL.visible = this.wingR.visible = show;
    if (!show) return;
    this.mat.color.setHex(bats ? 0x161214 : 0x2a2420);
    let i = 0;
    for (let f = 0; f < FLOCKS; f++) {
      // each flock circles a point that drifts slowly, so it stays near the player but passes over
      const cx = Math.round(eye.x / 120) * 120 + Math.sin(t * 0.013 + f * 2.1) * 80;
      const cz = Math.round(eye.z / 120) * 120 + Math.cos(t * 0.011 + f * 1.7) * 80;
      const R = bats ? 10 + f * 3 : 26 + f * 9;
      const sp = bats ? 0.9 : 0.25 + f * 0.03;
      const h = ground(cx, cz) + (bats ? 9 : 30 + f * 8);
      for (let k = 0; k < PER_FLOCK; k++, i++) {
        const a = t * sp * (f % 2 ? 1 : -1) + k * 0.33 + f;
        const jitter = bats ? Math.sin(t * 3.1 + k * 1.7) * 3 : Math.sin(t * 0.5 + k) * 2;
        const x = cx + Math.sin(a) * (R + jitter) + (k % 3) * 1.5;
        const z = cz + Math.cos(a) * (R + jitter) - (k % 2) * 1.5;
        const y = h + Math.sin(t * 0.7 + k * 0.9) * (bats ? 2 : 1.5);
        const flap = Math.sin(t * (bats ? 22 : 9) + k * 1.3) * (bats ? 0.9 : 0.6);
        this.o.position.set(x, y, z);
        this.o.rotation.set(0, a + (f % 2 ? Math.PI / 2 : -Math.PI / 2), 0);
        this.o.scale.setScalar(bats ? 0.8 : 1.2);
        this.o.rotateZ(flap);
        this.o.updateMatrix();
        this.wingR.setMatrixAt(i, this.o.matrix);
        this.o.rotateZ(-2 * flap);
        this.o.updateMatrix();
        this.wingL.setMatrixAt(i, this.o.matrix);
      }
    }
    this.wingL.instanceMatrix.needsUpdate = this.wingR.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.wingL.geometry.dispose();
    this.wingR.geometry.dispose();
    this.mat.dispose();
  }
}

// ---------------------------------------------------------------- fireflies

const FLIES = 260;

/** Kelip-kelip: points blinking over the mangroves and nipah near the player at night, gathered by tree. */
class Fireflies {
  private pts: THREE.Points;
  private mat: THREE.ShaderMaterial;
  private last: Vec2 | null = null;

  constructor(root: THREE.Group) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FLIES * 3), 3));
    const seed = new Float32Array(FLIES);
    for (let i = 0; i < FLIES; i++) seed[i] = Math.random() * 100;
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
      vertexShader: `
attribute float seed;
uniform float uTime;
varying float vB;
void main() {
  vec3 p = position + vec3(sin(uTime * 0.6 + seed) * 0.4, sin(uTime * 0.9 + seed * 2.0) * 0.3, cos(uTime * 0.5 + seed) * 0.4);
  // trees of them blink together, each a little behind its neighbour
  vB = pow(max(0.0, sin(uTime * 2.6 + seed * 0.15)), 6.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = 70.0 / -mv.z;
  gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: `
uniform float uOn;
varying float vB;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vB * uOn;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.75, 1.0, 0.45, a);
}`,
    });
    this.pts = new THREE.Points(g, this.mat);
    this.pts.frustumCulled = false;
    this.pts.visible = false;
    root.add(this.pts);
  }

  update(t: number, eye: THREE.Vector3, dark: number, at: () => Vec2[]) {
    const on = Math.max(0, (dark - 0.6) / 0.3);
    this.pts.visible = on > 0;
    if (!this.pts.visible) return;
    this.mat.uniforms.uTime.value = t % 1000;
    this.mat.uniforms.uOn.value = Math.min(1, on);
    if (this.last && Math.hypot(eye.x - this.last.x, eye.z - this.last.z) < 20) return;
    this.last = { x: eye.x, z: eye.z };
    const trees = at();
    const pos = this.pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < FLIES; i++) {
      const tr = trees[i % Math.max(1, trees.length)];
      if (!tr) {
        pos.setXYZ(i, 0, -999, 0);
        continue;
      }
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 3;
      pos.setXYZ(i, tr.x + Math.sin(a) * r, (tr as Vec2 & { y?: number }).y ?? 0, tr.z + Math.cos(a) * r);
      pos.setY(i, pos.getY(i) + 0.6 + Math.random() * 2.5);
    }
    pos.needsUpdate = true;
  }

  dispose() {
    this.pts.geometry.dispose();
    this.mat.dispose();
  }
}

/**
 * A tame elephant to ride (the Sultan's, with the cloth and the howdah): the same figure as the fauna's, walking by
 * the rider's speed. Faces +z, feet on y = 0, the howdah's floor about 3 m up.
 */
export function gajahRig(): HorseRig {
  const m = elephant(true);
  const material = mat();
  const object = new THREE.Group();
  const body = new THREE.Mesh(m.body, material);
  const head = new THREE.Mesh(m.head, material);
  head.position.copy(m.neck);
  const legs = m.legs.map(([x, y, z]) => {
    const l = new THREE.Mesh(m.leg, material);
    l.position.set(x, y, z);
    return l;
  });
  for (const o of [body, head, ...legs]) o.castShadow = true;
  object.add(body, head, ...legs);
  let step = 0;
  let t = 0;
  return {
    object,
    update(dt, speed, walk, gallop) {
      t += dt;
      const v = Math.abs(speed);
      step += dt * v * 0.9;
      const k = Math.min(1, v / Math.max(0.1, walk));
      const swing = Math.sin(step * 1.6) * (v > walk + 0.5 ? 0.55 : 0.35) * k;
      legs.forEach((l, i) => (l.rotation.x = (i % 2 === (i >> 1) % 2 ? 1 : -1) * swing));
      // the head sways as it walks and swings slowly standing; a hurry throws it up
      head.rotation.x = v > (walk + gallop) / 2 ? -0.2 : Math.sin(t * 0.6) * 0.06;
      head.rotation.y = Math.sin(step * 0.8) * 0.08 * k;
      body.position.y = Math.abs(Math.sin(step * 1.6)) * 0.05 * k;
    },
  };
}
