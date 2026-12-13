import type { Vec2 } from "./logic";

const directions = Array.from({ length: 12 }, (_, i) => ({
  x: Math.sin(i * Math.PI / 6),
  z: Math.cos(i * Math.PI / 6),
}));

/** Average the nearest ring of water so an open shore sounds broad and a pond sounds local. */
export function waterSound(p: Vec2, yaw: number, wet: (x: number, z: number) => boolean) {
  if (wet(p.x, p.z)) return { volume: 1, pan: 0 };
  const rightX = -Math.cos(yaw);
  const rightZ = Math.sin(yaw);
  for (const radius of [3, 7, 13, 21, 32]) {
    let sum = 0;
    let count = 0;
    for (const d of directions) {
      if (!wet(p.x + d.x * radius, p.z + d.z * radius)) continue;
      sum += d.x * rightX + d.z * rightZ;
      count++;
    }
    if (count) return { volume: (1 - radius / 40) ** 2, pan: 0.8 * sum / count };
  }
  return { volume: 0, pan: 0 };
}
