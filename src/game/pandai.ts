// Pandai besi: the smiths' forges of the open map (scripts/blender/pandai.py), one at the edge of the Pasar facing
// into it, one in the royal town on the road north of the Istana, one in Upeh across the river. Like the Pasar's
// stalls they are placed here rather than in placements.json: laid out once from the terrain (clear, dry, level ground
// off the roads, out of every house's and tree's way, the front toward the road or the market), so they are the same
// every visit. The smith keeps a shop like any other (homes.ts, trade.ts), and also forges the blades you carry
// (forge.ts). The pause map marks them.
import type { WorldPlacement } from "./world";

/** [Blender x, Blender y, height, yaw in degrees]: the front (-Y in its frame) turned by yaw toward the road or the market */
const SPOTS: [number, number, number, number][] = [
  [114.0, 374.7, 8.46, 148.3], // the Pasar's edge
  [380.0, -79.4, 5.3, -77.4], // the royal town
  [-351.0, 593.7, 6.28, -9.4], // Upeh, across the river
];

export function pandaiPlacements(): WorldPlacement[] {
  return SPOTS.map(([x, y, z, yaw_deg]) => ({ asset: "pandai_besi", x, y, z, yaw_deg }));
}

/** where they stand, in game coordinates (x = -Blender x, z = Blender y), for the map */
export const FORGES: readonly { x: number; z: number }[] = SPOTS.map(([x, y]) => ({ x: -x, z: y }));
