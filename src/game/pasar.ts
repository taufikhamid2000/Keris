// The Pasar: Melaka's market by the river mouth, on the town bank a little below the bridge, where the ships' goods
// came ashore. Laid out once from the terrain (clear, dry, level ground off the roads, out of every house's way) and
// kept here, so it is the same every visit and needs no new model upload: these are placed with the map's own
// placements (World.load), and the shops and stalls fill with keepers like any other (homes.ts, trade.ts).
import type { WorldPlacement } from "./world";
import { planToGame } from "./roads";

/** the square's middle, in the plan (u, v) the map's region names use */
export const PASAR_PLAN = { u: 625, v: 531 };
export const PASAR = planToGame(PASAR_PLAN.u, PASAR_PLAN.v);
/** within this of the middle, by day, the crowd is a market crowd */
export const PASAR_R = 90;

/** [asset, Blender x, Blender y, height]: each turned to face the square's middle. The stalls are of every trade
 * of the 1511 pasar: fruit, dried fish, rice, sirih pinang and spices. */
const SPOTS: [string, number, number, number][] = [
  ["kedai_deret", 171.3, 476, 10.27],
  ["kedai_deret", 173.3, 454, 10.09],
  ["kedai_cina", 153.3, 456, 9.8],
  ["kedai_kecil", 191.3, 502, 10.8],
  ["kedai_kecil", 169.3, 404, 9.54],
  ["kedai_kecil", 155.3, 440, 9.65],
  ["gerai", 187.3, 490, 10.64],
  ["gerai_ikan", 179.3, 488, 10.5],
  ["gerai_rempah", 191.3, 428, 10.15],
  ["gerai_beras", 199.3, 462, 10.59],
  ["gerai_sirih", 187.3, 462, 10.39],
  ["gerai_ikan", 183.3, 432, 10.05],
  ["gerai", 159.3, 468, 10.01],
  ["gerai_rempah", 135.3, 484, 9.91],
  ["gerai_sirih", 133.3, 476, 9.79],
  ["gerai_beras", 127.3, 482, 9.75],
  ["gerai_ikan", 127.3, 470, 9.66],
  ["gerai", 143.3, 442, 9.51],
];

/** The market's placements, fronts (-Y in their own frame) turned toward the middle. */
export function pasarPlacements(): WorldPlacement[] {
  const cX = -PASAR.x;
  const cY = PASAR.z;
  return SPOTS.map(([asset, x, y, z]) => {
    const dX = cX - x;
    const dY = cY - y;
    // a front at -Y turned by yaw faces (sin yaw, -cos yaw)
    return { asset, x, y, z, yaw_deg: (Math.atan2(dX, -dY) * 180) / Math.PI };
  });
}

/** the village stalls' trades: mostly fruit and sirih pinang, then dried fish and rice; spice is a town trade */
const VILLAGE_TRADES = ["gerai", "gerai", "gerai_sirih", "gerai_ikan", "gerai_sirih", "gerai_beras", "gerai", "gerai_ikan"];

/** A fruit stall out of placements.json given its trade, fixed by where it stands (the same every visit). */
export function stallTrade(p: WorldPlacement): WorldPlacement {
  if (p.asset !== "gerai") return p;
  const h = Math.abs(Math.sin(p.x * 12.9898 + p.y * 78.233) * 43758.5453) % 1;
  return { ...p, asset: VILLAGE_TRADES[Math.floor(h * VILLAGE_TRADES.length)] };
}
