// Tukang sampan: fishermen and ferrymen paddling on the open map's rivers and shore. A bubble like the riders': at most
// BOATMEN.max of them round the player, set down on open water out of the way and taken off again once far. Each
// paddles toward a spot on the water a way off, feels ahead for the banks and jetties and turns away from them, and
// gives way (slows, stops short) behind anyone on the water ahead, the player's sampan included.
// Pure movement here (`fits` says where a sampan can float); engine/boats.ts draws them.
import type { Vec2 } from "./logic";

export const BOATMEN = {
  /** boatmen kept round the player by day, and by night */
  max: 4,
  night: 1,
  /** set down between near and far metres away, taken off past drop */
  near: 45,
  far: 150,
  drop: 200,
  /** paddling pace (m/s), the range one keeps, and how fast the sampan turns (rad/s) */
  slow: 1.2,
  fast: 2.4,
  turn: 0.9,
  accel: 1.2,
  /** how far ahead a boatman feels for the bank (m), and the headings he tries, as offsets from where he wants to go */
  feel: 8,
  tries: [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.4, -2.4] as const,
  /** the spot he paddles for is this far away (m) and is picked again after this many seconds, or on arriving or being held up */
  goal: [40, 120] as const,
  retarget: 45,
  /** stopping short of someone on the water this far ahead (m), and the width of the lane they keep clear */
  look: 10,
  stop: 4,
  wide: 2,
};

/** a fisherman's small sampan, a ferry with a passenger, a merchant's prahu */
export type BoatmanKind = "nelayan" | "tambang" | "saudagar";

export interface Boatman {
  id: number;
  kind: BoatmanKind;
  x: number;
  z: number;
  yaw: number;
  /** the pace this one keeps, and the speed now */
  pace: number;
  speed: number;
  goal: Vec2 | null;
  /** seconds to the next new goal, and seconds held up */
  clock: number;
  stuck: number;
  /** seconds left lying still to talk (the player is speaking to him) */
  hold: number;
}

/** where a sampan can float: bow, middle and stern on open water, clear of banks and jetties */
export type Fits = (x: number, z: number, yaw: number) => boolean;

let nextId = 1;

export class Boatmen {
  list: Boatman[] = [];

  constructor(
    private fits: Fits,
    private rand: () => number = Math.random,
  ) {}

  /** Move them on; keep `want` round p; `blockers` are the sampans and swimmers on the water (the player first). */
  update(dt: number, p: Vec2, want: number, blockers: Vec2[]) {
    this.list = this.list.filter((b) => Math.hypot(b.x - p.x, b.z - p.z) < BOATMEN.drop);
    while (this.list.length > want) this.list.pop();
    if (this.list.length < want) {
      const b = this.spawn(p, blockers);
      if (b) this.list.push(b);
    }
    for (const b of this.list) this.step(b, dt, [...blockers, ...this.list.filter((o) => o !== b)]);
  }

  /** a spot of open water between near and far metres from p, clear of the others */
  private spawn(p: Vec2, blockers: Vec2[]): Boatman | null {
    for (let tries = 0; tries < 24; tries++) {
      const a = this.rand() * Math.PI * 2;
      const d = BOATMEN.near + this.rand() * (BOATMEN.far - BOATMEN.near);
      const x = p.x + Math.sin(a) * d;
      const z = p.z + Math.cos(a) * d;
      const yaw = this.rand() * Math.PI * 2 - Math.PI;
      if (!this.fits(x, z, yaw)) continue;
      if (blockers.some((q) => Math.hypot(q.x - x, q.z - z) < 12)) continue;
      const pace = BOATMEN.slow + this.rand() * (BOATMEN.fast - BOATMEN.slow);
      const k = this.rand();
      const kind: BoatmanKind = k < 0.5 ? "nelayan" : k < 0.8 ? "tambang" : "saudagar";
      return { id: nextId++, kind, x, z, yaw, pace: kind === "saudagar" ? Math.min(pace, 1.8) : pace, speed: pace * 0.5, goal: null, clock: 0, stuck: 0, hold: 0 };
    }
    return null;
  }

  /** a new spot to paddle for: a way off, in the heading he faces give or take */
  private aim(b: Boatman) {
    const [lo, hi] = BOATMEN.goal;
    const a = b.yaw + (this.rand() - 0.5) * 2.2;
    const d = lo + this.rand() * (hi - lo);
    b.goal = { x: b.x + Math.sin(a) * d, z: b.z + Math.cos(a) * d };
    b.clock = BOATMEN.retarget;
    b.stuck = 0;
  }

  private step(b: Boatman, dt: number, blockers: Vec2[]) {
    if (b.hold > 0) {
      // lying still to talk: drifts to a stop
      b.hold -= dt;
      b.speed = Math.max(0, b.speed - BOATMEN.accel * 2 * dt);
      const sx = b.x + Math.sin(b.yaw) * b.speed * dt;
      const sz = b.z + Math.cos(b.yaw) * b.speed * dt;
      if (this.fits(sx, sz, b.yaw)) {
        b.x = sx;
        b.z = sz;
      }
      return;
    }
    b.clock -= dt;
    if (!b.goal || b.clock <= 0 || Math.hypot(b.goal.x - b.x, b.goal.z - b.z) < 8 || b.stuck > 3) this.aim(b);
    const goal = b.goal!;
    const want = Math.atan2(goal.x - b.x, goal.z - b.z);
    // feel ahead along the way to the goal, then to each side, and take the first open heading
    let pick: number | null = null;
    for (const off of BOATMEN.tries) {
      const h = want + off;
      if (this.fits(b.x + Math.sin(h) * BOATMEN.feel, b.z + Math.cos(h) * BOATMEN.feel, h)) {
        pick = h;
        break;
      }
    }
    let turn = 0;
    if (pick !== null) turn = wrap(pick - b.yaw);
    else b.stuck += dt;
    b.yaw = wrap(b.yaw + Math.max(-BOATMEN.turn * dt, Math.min(BOATMEN.turn * dt, turn)));
    // someone on the water ahead: slow behind them, stop short of them
    const fx = Math.sin(b.yaw);
    const fz = Math.cos(b.yaw);
    let ahead = Infinity;
    for (const q of blockers) {
      const dx = q.x - b.x;
      const dz = q.z - b.z;
      const along = dx * fx + dz * fz;
      if (along > 0 && Math.abs(dx * fz - dz * fx) < BOATMEN.wide) ahead = Math.min(ahead, along);
    }
    const slowFor = ahead < BOATMEN.stop ? 0 : ahead < BOATMEN.look ? b.pace * ((ahead - BOATMEN.stop) / (BOATMEN.look - BOATMEN.stop)) : b.pace;
    // a sharp turn pivots rather than sweeps
    const goSpeed = pick === null ? 0 : slowFor * Math.max(0.2, Math.cos(Math.min(Math.abs(turn), 1.5)));
    b.speed += Math.max(-BOATMEN.accel * 2 * dt, Math.min(BOATMEN.accel * dt, goSpeed - b.speed));
    const nx = b.x + fx * b.speed * dt;
    const nz = b.z + fz * b.speed * dt;
    if (this.fits(nx, nz, b.yaw)) {
      b.x = nx;
      b.z = nz;
    } else {
      b.speed *= 0.3;
      b.stuck += dt;
    }
  }
}

const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
