import type { Vec2 } from "./logic";

/** After a diagonal move is blocked, keep the larger clear component first.
 * A stationary axis must never count as progress when facing straight into a bank. */
export function slideAlongBank(from: Vec2, to: Vec2, clear: (x: number, z: number) => boolean): Vec2 | null {
  const dx = Math.abs(to.x - from.x);
  const dz = Math.abs(to.z - from.z);
  if (Math.min(dx, dz) < 1e-7) return null;
  if (dx >= dz && clear(to.x, from.z)) return { x: to.x, z: from.z };
  if (clear(from.x, to.z)) return { x: from.x, z: to.z };
  if (dx < dz && clear(to.x, from.z)) return { x: to.x, z: from.z };
  return null;
}
