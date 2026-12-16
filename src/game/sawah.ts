// Orang sawah: people at work in the rice fields round the player by day.
//
// In the wet season they plant out the seedlings, bent over and stepping back down the row; in the dry season they
// cut the ripe grain, bent over and stepping forward. Now and then one straightens up a while. The seasons are the
// ones the fishing keeps (food.ts), so the HUD's season and the fields agree. Where each stands is fixed by the
// field (a seeded spot per cell of padi), so the same fields have their people every visit; they are set down out
// of the player's sight, and go when the player is far or it is dark.
import { fishSeason } from "./food";
import type { Person } from "./folk";
import type { Vec2 } from "./logic";

export type SawahWork = "tanam" | "tuai";

/** planting out in the wet season, harvest in the dry */
export const sawahWork = (days: number): SawahWork => (fishSeason(days) === "wet" ? "tanam" : "tuai");

export const SAWAH = {
  /** people in the fields at once, by quality tier */
  count: { low: 4, high: 8 },
  /** a field spot is taken this near and this far from the player; one is set down no nearer than `hide` */
  near: 20,
  far: 70,
  hide: 34,
  /** spots: one a cell this wide, where the padi weight there is at least `padi` */
  cell: 18,
  padi: 0.55,
  /** seconds bent to the work, and standing straight (each plus up to its own again at random) */
  bent: [7, 9] as const,
  stand: [2, 3] as const,
  /** metres moved along the row between bendings */
  step: 0.55,
  /** at work from this hour to that */
  hours: [7, 17.5] as const,
};

export interface SawahWorld {
  /** how much of the ground at (x, z) is rice field, 0..1 */
  padi(x: number, z: number): number;
  ground(x: number, z: number): number;
}

/** 0..1 from a cell, the same every time */
const hash = (i: number, j: number, k: number) => {
  const h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

/** whether people are at work in the fields at `f` (fraction of the day, 0 midnight) */
export function atWork(f: number): boolean {
  const h = (((f % 1) + 1) % 1) * 24;
  return h >= SAWAH.hours[0] && h < SAWAH.hours[1];
}

/** the field spots within r of p: one a cell at most, at a fixed place in it, where the padi is */
export function fieldSpots(w: SawahWorld, p: Vec2, r: number): (Vec2 & { key: number; yaw: number })[] {
  const C = SAWAH.cell;
  const out: (Vec2 & { key: number; yaw: number })[] = [];
  for (let i = Math.floor((p.x - r) / C); i <= Math.floor((p.x + r) / C); i++)
    for (let j = Math.floor((p.z - r) / C); j <= Math.floor((p.z + r) / C); j++) {
      const x = (i + 0.2 + hash(i, j, 1) * 0.6) * C;
      const z = (j + 0.2 + hash(i, j, 2) * 0.6) * C;
      if (Math.hypot(x - p.x, z - p.z) > r || w.padi(x, z) < SAWAH.padi) continue;
      // the rows run one of two ways in a field, the same for every cell of it
      const yaw = (hash(Math.floor(i / 4), Math.floor(j / 4), 3) < 0.5 ? 0 : Math.PI / 2) + (hash(i, j, 4) < 0.5 ? 0 : Math.PI);
      out.push({ x, z, key: (i + 5000) * 20000 + (j + 5000), yaw });
    }
  return out;
}

interface Worker extends Person {
  key: number;
  /** seconds left of what they are doing now */
  t: number;
}

export class Sawah {
  /** one slot per figure, as the crowd keeps them (folk.ts) */
  people: (Worker | null)[] = [];
  private spots: (Vec2 & { key: number; yaw: number })[] = [];
  private spotsAt: Vec2 | null = null;

  constructor(
    private w: SawahWorld,
    private rand: () => number = Math.random,
  ) {}

  /** whoever is at work now */
  get live(): Person[] {
    return this.people.filter((q): q is Worker => !!q);
  }

  /**
   * Advance by dt: `p` the player, `f` the fraction of the day, `days` the days gone (for the season), `count` how
   * many at most (the tier's), `unseen` whether a spot is out of the player's sight.
   */
  update(dt: number, p: Vec2, f: number, days: number, count: number, unseen: (x: number, z: number) => boolean = () => true) {
    const want = atWork(f) ? count : 0;
    const work = sawahWork(days);
    while (this.people.length < count) this.people.push(null);
    if (!this.spotsAt || Math.hypot(p.x - this.spotsAt.x, p.z - this.spotsAt.z) > 8) {
      this.spotsAt = { x: p.x, z: p.z };
      this.spots = fieldSpots(this.w, p, SAWAH.far);
    }
    for (let i = 0; i < this.people.length; i++) {
      const q = this.people[i];
      const d = q ? Math.hypot(q.x - p.x, q.z - p.z) : 0;
      // off home: far behind the player, or (after hours, or past the count) once out of sight
      if (q && (d > SAWAH.far + 20 || (i >= want && unseen(q.x, q.z) && d > SAWAH.hide))) this.people[i] = null;
      if (!this.people[i] && i < want) this.people[i] = this.place(p, work, unseen);
    }
    for (const q of this.people) if (q) this.work(q, dt, work);
  }

  /** set one down at a free field spot out of sight */
  private place(p: Vec2, work: SawahWork, unseen: (x: number, z: number) => boolean): Worker | null {
    const taken = new Set(this.people.map((q) => q?.key));
    const free = this.spots.filter((s) => !taken.has(s.key) && Math.hypot(s.x - p.x, s.z - p.z) >= SAWAH.near && (Math.hypot(s.x - p.x, s.z - p.z) >= SAWAH.hide || unseen(s.x, s.z)));
    if (!free.length) return null;
    const s = free[Math.floor(this.rand() * free.length)];
    return {
      key: s.key,
      t: SAWAH.bent[0] * 0.5 + this.rand() * SAWAH.bent[1],
      road: -1,
      s: 0,
      dir: work === "tanam" ? -1 : 1,
      side: 0,
      speed: 0,
      x: s.x,
      y: this.w.ground(s.x, s.z),
      z: s.z,
      yaw: s.yaw,
      idle: 0,
      fear: 0,
      from: null,
      cower: false,
      pace: 0,
      pose: "rukuk",
    };
  }

  /** bent to the row, then a step along it (back for planting, on for the harvest), then straight a moment */
  private work(q: Worker, dt: number, work: SawahWork) {
    q.t -= dt;
    q.pace = 0;
    if (q.t > 0) return;
    if (q.pose === "rukuk") {
      q.pose = "idle";
      q.t = SAWAH.stand[0] + this.rand() * SAWAH.stand[1];
      return;
    }
    const back = work === "tanam" ? -1 : 1;
    const nx = q.x + Math.sin(q.yaw) * SAWAH.step * back;
    const nz = q.z + Math.cos(q.yaw) * SAWAH.step * back;
    // at the end of the field: turn about and work back the other way
    if (this.w.padi(nx, nz) < SAWAH.padi) q.yaw += Math.PI;
    else {
      q.x = nx;
      q.z = nz;
      q.y = this.w.ground(nx, nz);
    }
    q.pose = "rukuk";
    q.t = SAWAH.bent[0] + this.rand() * SAWAH.bent[1];
  }
}
