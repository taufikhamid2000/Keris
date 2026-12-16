// Ramai: how many townsfolk are kept round the player, and how close, on each quality tier.
//
// The open map is 8 km across, so a crowd spread evenly over a wide bubble feels empty however many it has. The
// bubble is kept tight instead (inside the fog on Low), newcomers are set down near its inner edge more often than
// its outer one, and they may come in closer behind the camera, out of sight. Each tier has a hard cap on figures.
// Porters with a shoulder pole (kandar) walk the ground between the harbour and the Pasar. The market is busiest in
// the morning and empties after dark.
import type { Vec2 } from "./logic";

export type Tier = "low" | "high";

export interface CrowdTier {
  /** people are kept within this many metres of the player */
  radius: number;
  /** newcomers are set down at least this far off in front of the camera... */
  spawnMin: number;
  /** ...and at least this far off behind it */
  behind: number;
  /** in town, out in the country, the Pasar by day, a village at most */
  many: number;
  few: number;
  market: number;
  village: number;
  /** never more than this many on the road at once */
  cap: number;
}

/**
 * Before LIFE-01 every tier kept 26 in town, 40 in the Pasar, up to 18 in a village and 6 on a country road, spread
 * over 110 m (set down 55 m off at least). Low now keeps fewer figures over 75 m (inside its 105 m fog), so more are
 * in sight; High keeps more over 95 m.
 */
export const CROWD: Record<Tier, CrowdTier> = {
  low: { radius: 75, spawnMin: 42, behind: 22, many: 24, few: 6, market: 34, village: 16, cap: 34 },
  high: { radius: 95, spawnMin: 50, behind: 26, many: 34, few: 8, market: 52, village: 22, cap: 52 },
};

/** a village adds this many people a house within 120 m */
export const PER_HOUSE = 0.8;

/**
 * How full the Pasar is at a time of day (0..1, `f` the fraction of the day, 0 midnight): full from first light to
 * late morning, thinner through the heat of the afternoon, empty from dusk to dawn.
 */
export function marketShare(f: number): number {
  const h = (((f % 1) + 1) % 1) * 24;
  if (h < 6 || h >= 19) return 0;
  if (h < 7) return h - 6;
  if (h < 11) return 1;
  if (h < 14) return 1 - ((h - 11) / 3) * 0.35;
  if (h < 18) return 0.65;
  return 0.65 * (19 - h);
}

/**
 * How many to keep round the player: `town` 0 in the middle of town to 1 out in the country, `market` how full the
 * Pasar round the player is (0 when not in it), `houses` the houses within 120 m.
 */
export function crowdWant(tier: Tier, town: number, market: number, houses: number): number {
  const c = CROWD[tier];
  const t = Math.min(1, Math.max(0, town));
  const inTown = Math.round(c.many + (c.few - c.many) * t);
  const inMarket = market > 0 ? Math.round(c.many + (c.market - c.many) * Math.min(1, market)) : 0;
  const village = Math.min(c.village, c.few + Math.round(houses * PER_HOUSE));
  return Math.min(c.cap, Math.max(inTown, inMarket, village));
}

/**
 * The chance a road spot `d` metres off is taken for a newcomer: every spot near the inner edge, fewer toward the
 * outer, a third of them at the very edge. So the crowd thins smoothly away from the player.
 */
export function spawnWeight(d: number, inner: number, radius: number): number {
  if (d <= inner) return 1;
  if (d >= radius) return 1 / 3;
  return 1 - ((d - inner) / (radius - inner)) * (2 / 3);
}

/** whether a spot is behind the camera: `eye` the camera, `fwd` the way it looks (need not be of unit length) */
export function behindView(x: number, z: number, eye: Vec2, fwd: Vec2): boolean {
  const dx = x - eye.x;
  const dz = z - eye.z;
  const d = Math.hypot(dx, dz);
  const f = Math.hypot(fwd.x, fwd.z);
  if (d < 1e-6 || f < 1e-6) return false;
  // well outside a wide view: more than 110 degrees off where it looks
  return (dx * fwd.x + dz * fwd.z) / (d * f) < -0.34;
}

/**
 * The porters' ground: the harbour's jetties and godowns to the Pasar. Game metres; `harbour` is the middle of the
 * merchants' jetties and their godowns (placements: jeti_dagang, gudang_sungai, gudang_kayu by the river mouth, over the bridge from the Pasar).
 */
export const PORTERS = { harbour: { x: 60, z: 370 }, reach: 70, share: 0.4, walk: [0.75, 1.0] as const };

/** distance from (x, z) to the segment a..b */
export function toSegment(x: number, z: number, a: Vec2, b: Vec2): number {
  const vx = b.x - a.x;
  const vz = b.z - a.z;
  const l2 = vx * vx + vz * vz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / l2)) : 0;
  return Math.hypot(x - (a.x + vx * t), z - (a.z + vz * t));
}

/** whether a newcomer set down at (x, z) carries a load on a shoulder pole: `pasar` the market's middle, `r` 0..1 */
export function isPorter(x: number, z: number, pasar: Vec2, r: number): boolean {
  return r < PORTERS.share && toSegment(x, z, PORTERS.harbour, pasar) < PORTERS.reach;
}
