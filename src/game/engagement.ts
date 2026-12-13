import type { Boxes } from "./boxIndex";
import { hasLineOfSight, type Vec3 } from "./logic";

// One late press can wait for recovery. Never cut the current animation short.
export function canQueueFollowUp(elapsed: number, duration: number, resolved: boolean): boolean {
  return resolved && elapsed >= duration - 0.14;
}

/** Nearby characters on opposite sides of a wall cannot make contact. */
export function clearContact(a: Vec3, b: Vec3, solid: Boxes): boolean {
  return hasLineOfSight({ x: a.x, y: a.y + 1, z: a.z }, { x: b.x, y: b.y + 1, z: b.z }, solid);
}
