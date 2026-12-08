// A body against the boxes of the world: pushed out of what is solid, standing on what is under it, ducking under
// what is low. Pure (no three.js), so the houses can be walked into in a test. The boxes come as a plain list or
// filed by place (boxIndex.ts), and then only those near the body are looked at.
import { clamp } from "./logic";
import { boxesOver, type Boxes } from "./boxIndex";

export const PLAYER_R = 0.4;
/** a rise this small is walked up */
export const STEP_H = 0.6;
/** feet are this broad: a floor's half-metre cells leave cracks between them that must not be fallen through */
const FOOT = 0.12;
export const HEAD_H = 1.75;
/** the head's height at a crouch: low enough for the open space under a stilt house */
export const CROUCH_H = 1.0;
/** standing needs this much headroom; under a stilt house the player is held in a crouch */
export const STAND_H = 2.1;

/** a push moves a body less than this in a pass, so the boxes this far round it are all it can touch */
const REACH = 1.5;

/** Push a body of radius r, feet at feetY and head headH above them, out of the boxes. Stair steps never push. */
export function pushOut(pos: { x: number; z: number }, r: number, boxes: Boxes, feetY: number, headH = HEAD_H) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxesOver(boxes, pos.x - r - REACH, pos.z - r - REACH, pos.x + r + REACH, pos.z + r + REACH)) {
      if (b.ramp || b.maxY <= feetY + STEP_H || b.minY >= feetY + headH) continue;
      const cx = clamp(pos.x, b.minX, b.maxX);
      const cz = clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        pos.x += (dx / d) * (r - d);
        pos.z += (dz / d) * (r - d);
      } else {
        const opts = [
          { d: pos.x - b.minX, ax: -1, az: 0 },
          { d: b.maxX - pos.x, ax: 1, az: 0 },
          { d: pos.z - b.minZ, ax: 0, az: -1 },
          { d: b.maxZ - pos.z, ax: 0, az: 1 },
        ].sort((a, c) => a.d - c.d)[0];
        pos.x += opts.ax * (opts.d + r);
        pos.z += opts.az * (opts.d + r);
      }
    }
  }
}

/** The surface under (x, z) that feet at feetY stand on: the highest box top within a step, or the ground. */
export function floorUnder(x: number, z: number, feetY: number, boxes: Boxes, ground: number) {
  let g = ground;
  for (const b of boxesOver(boxes, x - FOOT, z - FOOT, x + FOOT, z + FOOT)) {
    if (b.maxY <= feetY + STEP_H && b.maxY > g && x >= b.minX - FOOT && x <= b.maxX + FOOT && z >= b.minZ - FOOT && z <= b.maxZ + FOOT) g = b.maxY;
  }
  return g;
}

/** Something overhead too low to stand under, over any part of the body. */
export function lowOverhead(p: { x: number; y: number; z: number }, boxes: Boxes) {
  const m = PLAYER_R - 0.03;
  return boxesOver(boxes, p.x - m, p.z - m, p.x + m, p.z + m).some((b) => !b.ramp && b.minY > p.y + STEP_H && b.minY < p.y + STAND_H && p.x > b.minX - m && p.x < b.maxX + m && p.z > b.minZ - m && p.z < b.maxZ + m);
}
