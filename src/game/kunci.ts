// Silat in the player's fights: the kuda-kuda stance with a foe near, the tangkis as the parry, and after a parry the
// kuncian: the guard's arm taken and locked before the finishing stroke. The poses are scripts/blender/poses.py;
// engine/stealth.ts runs the fight.
import type { Anim } from "./models";

export const KUNCI = {
  /** seconds the lock is held before he is finished */
  dur: 1.2,
  /** how far apart the two stand in it (the poses are made for this), and the seconds taken to get there */
  apart: 1.3,
  settle: 0.18,
  /** the furthest the guard may be moved to take his place; else the lock is made where they stand */
  pull: 1.0,
  /** a foe this near and the player, standing, drops into the stance */
  stance: 5,
};

/** where the guard stands to be locked: straight out from the player toward him, KUNCI.apart away */
export function lockSpot(p: { x: number; z: number }, g: { x: number; z: number; yaw: number }) {
  const dx = g.x - p.x;
  const dz = g.z - p.z;
  const d = Math.hypot(dx, dz);
  // (on top of one another: out along the way he faces away from)
  const ux = d > 1e-3 ? dx / d : -Math.sin(g.yaw);
  const uz = d > 1e-3 ? dz / d : -Math.cos(g.yaw);
  return { x: p.x + ux * KUNCI.apart, z: p.z + uz * KUNCI.apart };
}

/** the player's pose standing still, or null where it is no matter of silat */
export const stance = (parrying: boolean, moving: boolean, foeNear: boolean): Anim | null => (parrying ? "tangkis" : !moving && foeNear ? "kuda" : null);
