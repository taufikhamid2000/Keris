// Penunggang: riders on the open map's main roads (a merchant, a messenger, a chief's man), trotting from place to
// place. A bubble like the crowd's: at most RIDERS.max of them round the player, set down on a road out of the way
// and taken off again once far. They give way: a rider slows behind anyone on the road ahead and stops for the
// player standing in it. A rider can be pulled down (E), which is a crime: the horse is the player's to take.
// Pure movement here; engine/townsfolk.ts draws them and handles the pulling down.
import type { Vec2 } from "./logic";
import { along, type Road } from "./roads";

export const RIDERS = {
  /** riders kept round the player by day, and by night */
  max: 2,
  night: 1,
  /** set down between near and far metres away, taken off past drop */
  near: 90,
  far: 170,
  drop: 220,
  /** pace (m/s): a walk, a trot */
  walk: 2.8,
  trot: 5.2,
  /** stopping for someone this far ahead on the road (m), and the width of the road they keep clear */
  look: 9,
  wide: 1.6,
  /** how near the player must be to pull a rider down, and how slow the rider must be going */
  reach: 2.6,
  slow: 1.5,
  /** guards this near hear the shout; folk this near run */
  hear: 24,
  scare: 16,
  /** to the side of the road's centre they ride */
  side: 1.2,
  accel: 3,
};

export interface Rider {
  id: number;
  road: number;
  s: number;
  dir: 1 | -1;
  /** the pace this one keeps, and the speed now */
  pace: number;
  speed: number;
  x: number;
  z: number;
  yaw: number;
  /** what they look like (the engine picks the clothes from it) */
  look: number;
}

let nextId = 1;

export class Riders {
  list: Rider[] = [];

  constructor(
    private roads: Road[],
    private rand: () => number = Math.random,
  ) {}

  /** Move them on; keep `want` round p; `blockers` are the people on the road (the player first). */
  update(dt: number, p: Vec2, want: number, blockers: Vec2[]) {
    this.list = this.list.filter((r) => Math.hypot(r.x - p.x, r.z - p.z) < RIDERS.drop);
    while (this.list.length > want) this.list.pop();
    if (this.list.length < want) {
      const r = this.spawn(p);
      if (r) this.list.push(r);
    }
    for (const r of this.list) this.step(r, dt, blockers);
  }

  /** the rider is gone (pulled down) */
  remove(r: Rider) {
    this.list = this.list.filter((o) => o !== r);
  }

  private spawn(p: Vec2): Rider | null {
    const rs = this.roads.filter((r) => r.length > 120);
    if (!rs.length) return null;
    for (let tries = 0; tries < 16; tries++) {
      const ri = this.roads.indexOf(rs[Math.floor(this.rand() * rs.length)]);
      const road = this.roads[ri];
      const s = 10 + this.rand() * (road.length - 20);
      const a = along(road, s);
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d < RIDERS.near || d > RIDERS.far) continue;
      const dir: 1 | -1 = this.rand() < 0.5 ? 1 : -1;
      const pace = this.rand() < 0.6 ? RIDERS.trot : RIDERS.walk;
      const r: Rider = { id: nextId++, road: ri, s, dir, pace, speed: pace, x: a.x, z: a.z, yaw: 0, look: Math.floor(this.rand() * 1000) };
      this.place(r);
      return r;
    }
    return null;
  }

  private place(r: Rider) {
    const a = along(this.roads[r.road], r.s);
    const side = RIDERS.side * r.dir;
    r.x = a.x + a.dz * side;
    r.z = a.z - a.dx * side;
    r.yaw = Math.atan2(a.dx * r.dir, a.dz * r.dir);
  }

  private step(r: Rider, dt: number, blockers: Vec2[]) {
    const fx = Math.sin(r.yaw);
    const fz = Math.cos(r.yaw);
    // someone on the road ahead: slow behind them, stop short of them
    let ahead = Infinity;
    for (const b of blockers) {
      const dx = b.x - r.x;
      const dz = b.z - r.z;
      const along = dx * fx + dz * fz;
      if (along > 0 && Math.abs(dx * fz - dz * fx) < RIDERS.wide) ahead = Math.min(ahead, along);
    }
    // Measure along the bend too. A slower rider may already be out of the forward strip.
    for (const other of this.list) {
      if (other === r || other.road !== r.road || other.dir !== r.dir) continue;
      const gap = (other.s - r.s) * r.dir;
      if (gap > 0) ahead = Math.min(ahead, gap);
    }
    const want = ahead < 3 ? 0 : ahead < RIDERS.look ? Math.min(r.pace, RIDERS.walk * ((ahead - 3) / (RIDERS.look - 3))) : r.pace;
    r.speed += Math.max(-RIDERS.accel * 2 * dt, Math.min(RIDERS.accel * dt, want - r.speed));
    const road = this.roads[r.road];
    // A pedestrian stepping into the lane can leave less than a normal braking distance.
    if (dt > 0) r.speed = Math.min(r.speed, Math.max(0, ahead - 2.2) / dt);
    r.s += r.dir * r.speed * dt;
    if (r.s <= 0 || r.s >= road.length) {
      // the road's end: turn back
      r.s = Math.max(0, Math.min(road.length, r.s));
      r.dir = r.dir === 1 ? -1 : 1;
    }
    this.place(r);
  }
}
