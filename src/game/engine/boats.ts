// Boats.
import { PLAYER_R, pushOut } from "../body";
import { clamp, dist2D, wrapAngle } from "../logic";
import { inArea } from "../nav";
import { hudMsg } from "../hudMsg";
import { BOAT, type Boat, groundHeight } from "./shared";
import type { Game } from "./index";

export const boats = {
  // ------------------------------------------------------------------ boats

  /** Take the level's sampans, and work out which decks they cannot pass under. */
  takeBoats(this: Game): void {
    this.boats = this.level.boats.map((b) => ({ ...b, speed: 0, home: { x: b.x, z: b.z, yaw: b.yaw } }));
    this.boat = null;
    for (const b of this.boats) this.dressBoat(b);
    const { water, decks } = this.level.bounds;
    const spans = (d: (typeof decks)[number]) =>
      water.some((w) => (d.minZ <= w.minZ && d.maxZ >= w.maxZ) || (d.minX <= w.minX && d.maxX >= w.maxX));
    this.boatBlockers = decks.filter((d) => !spans(d));
  },

  /** Bow, middle and stern all on open water, clear of the banks, jetties and the map edge. */
  boatFits(this: Game, x: number, z: number, yaw: number): boolean {
    const b = this.level.bounds;
    for (const t of [-2, 0, 2]) {
      const px = x + Math.sin(yaw) * t;
      const pz = z + Math.cos(yaw) * t;
      if (px < b.minX + 0.8 || px > b.maxX - 0.8) return false;
      if (!b.water.some((w) => inArea(w, px, pz, -0.7))) return false;
      if (this.boatBlockers.some((d) => inArea(d, px, pz, 0.8))) return false;
    }
    return true;
  },

  /** The stick or WASD points where to go (camera-relative, like walking); the sampan turns toward it and paddles on. */
  paddle(this: Game, dt: number, fwd: number, str: number, len: number, sprint: boolean): void {
    const b = this.boat!;
    const p = this.p;
    if (len > 0) {
      const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
      const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
      const diff = wrapAngle(Math.atan2(mx, mz) - b.yaw);
      b.yaw += clamp(diff, -BOAT.turn * dt, BOAT.turn * dt);
      // slow while turning hard, so a sharp turn pivots instead of sweeping wide
      const want = (sprint ? BOAT.fast : BOAT.speed) * Math.max(0.15, Math.cos(diff));
      b.speed += clamp(want - b.speed, -BOAT.accel * dt, BOAT.accel * dt);
    } else b.speed += clamp(-b.speed, -BOAT.drag * dt, BOAT.drag * dt);
    const nx = b.x + Math.sin(b.yaw) * b.speed * dt;
    const nz = b.z + Math.cos(b.yaw) * b.speed * dt;
    if (this.boatFits(nx, nz, b.yaw)) {
      b.x = nx;
      b.z = nz;
    } else if (this.boatFits(nx, b.z, b.yaw)) b.x = nx;
    else if (this.boatFits(b.x, nz, b.yaw)) b.z = nz;
    else b.speed *= 0.3;
    Object.assign(p, { x: b.x, y: BOAT.seatY, z: b.z, vy: 0, grounded: true, yaw: b.yaw, moving: Math.abs(b.speed) > 0.3 });
  },

  nearBoat(this: Game): Boat | null {
    const p = this.p;
    if (this.carrying || !p.grounded || p.y > 1.2) return null;
    let best: Boat | null = null;
    for (const b of this.boats) if (dist2D(b, p) < BOAT.board && (!best || dist2D(b, p) < dist2D(best, p))) best = b;
    return best;
  },

  board(this: Game, b: Boat): void {
    this.swim = null;
    this.boat = b;
    b.speed = 0;
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    this.toast(hudMsg("play.toast.sampanIn"));
  },

  /** A dry spot beside the boat to step out onto (bank or deck), or null when the boat is out in the stream. */
  shoreSpot(this: Game): { x: number; y: number; z: number } | null {
    return this.boat ? this.stepOffSpot(this.boat, 0) : null;
  },

  /** A clear dry spot beside something the player sits on (a sampan, a horse), near ground level `groundY`. */
  stepOffSpot(this: Game, b: { x: number; z: number; yaw: number }, groundY: number, wide = 0): { x: number; y: number; z: number } | null {
    const C = this.level.colliders;
    const B = this.level.bounds;
    const fx = Math.sin(b.yaw);
    const fz = Math.cos(b.yaw);
    const cands: [number, number][] = [];
    for (const d of [1.4, 2.0, 2.6]) for (const t of [0, -1, 1]) for (const s of [-1, 1]) cands.push([s * (d + wide), t]);
    for (const t of [3, -3]) cands.push([0, t * (1 + wide)]);
    for (const [side, along] of cands) {
      const x = b.x + fz * side + fx * along;
      const z = b.z - fx * side + fz * along;
      if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ || this.wet(x, z)) continue;
      const y = groundHeight(x, z, groundY + 1.0, C);
      if (y > groundY + 0.45) continue;
      const q = { x, z };
      pushOut(q, PLAYER_R, C, y);
      if (Math.hypot(q.x - x, q.z - z) > 0.01) continue;
      return { x, y, z };
    }
    return null;
  },

  goAshore(this: Game): void {
    const s = this.shoreSpot();
    if (!s) {
      this.toast(hudMsg("play.toast.sampanFar"));
      return;
    }
    const b = this.boat!;
    b.speed = 0;
    this.boat = null;
    Object.assign(this.p, { ...s, vy: 0, grounded: true, moving: false });
  },

  dressBoat(this: Game, b: Boat): void {
    if (!this.boatModel) return;
    b.group.clear();
    const c = this.boatModel.clone();
    c.position.y = BOAT.modelY;
    b.group.add(c);
  },
};

export type BoatsSystem = typeof boats;
