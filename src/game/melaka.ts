// Jelajah Melaka: the 8 x 8 km open map of Melaka in 1511 (world.ts streams the Blender terrain and assets).
// Free roam, reached with ?level=melaka and kept off the mission list: one errand to give the walk a goal (the Perigi
// Raja below Bukit Cina, and back to the masjid). Townsfolk walk the roads (folk.ts) and Portuguese patrols keep them
// (melakaGuards below, laid out once the terrain is in, since they need to know where the water is).
//
// Positions are game metres: x = -Blender X, z = Blender Y (see world.ts). The start is an open spot 33 m south of
// the masjid; the well's position is in place_map.py.
import type { GuardDef, LevelDef } from "./levels";
import type { Vec2 } from "./logic";
import { along, planToGame, type Road } from "./roads";
import { mt } from "./strings/missions";

const START = { x: -132, z: 60 };
/** beside the Perigi Raja (Blender 2033, 533, ground 21.7), not inside its wall */
export const WELL = { x: -2028, y: 21.65, z: 533 };

export const MELAKA: LevelDef = {
  id: "melaka",
  name: mt("melaka", "name"),
  missionId: "melaka-jelajah",
  seed: 1511,
  world: "melaka",
  // nothing of the district maps' kit: no flat shore, palisade or jetty (the open map has its own)
  shoreZ: -1e6,
  houses: [],
  finials: [],
  steps: [],
  towers: [],
  palisade: { minX: 1, maxX: 0, minZ: 1, maxZ: 0 },
  jetty: { x: 0, z: -1e5, w: 0.1, d: 0.1 },
  water: [],
  decks: [],
  boats: [],
  stalls: [],
  wells: [],
  cannons: [],
  hay: [],
  bushes: [],
  palms: [],
  prahus: [],
  ships: [],
  lamps: [],
  guards: [],
  // free roam: the Perigi Raja errand was a placeholder; jobs will come from the people of the town
  objective: { kind: "free" },
  start: START,
  exit: START,
  bounds: { minX: -3990, maxX: 3990, minZ: -3990, maxZ: 3990, jettyZ: -1e9, jettyHalf: 0 },
  story: mt("melaka", "story"),
  checkpointLabel: mt("melaka", "checkpoint"),
  win: { title: mt("melaka", "winTitle"), body: mt("melaka", "winBody") },
  text: {
    objective: mt("melaka", "objective"),
    escape: mt("melaka", "escape"),
    targetDown: mt("melaka", "targetDown"),
    take: mt("melaka", "take"),
  },
};

/** the town bridge over the Sungai Melaka: where place_map.py stood jambatan_1511 (Blender 62.63, 524.74) */
export const BRIDGE = { x: -62.6, z: 524.7 };

/**
 * Where a bridge meets dry ground on either bank: of 16 ways across from `at`, the one that reaches dry ground soonest
 * on both sides (the river runs the other way), and a point `back` metres up each bank. Null if no way is dry within
 * `reach`.
 */
export function bridgeHeads(at: Vec2, dry: (x: number, z: number) => boolean, back = 5, reach = 120): [Vec2, Vec2] | null {
  const out = (dx: number, dz: number) => {
    for (let d = 1; d < reach; d++) if (dry(at.x + dx * d, at.z + dz * d)) return d;
    return Infinity;
  };
  let best: { a: number; dx: number; dz: number; da: number; db: number } | null = null;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 8;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const da = out(dx, dz);
    const db = out(-dx, -dz);
    if (Math.max(da, db) < Infinity && (!best || Math.max(da, db) < Math.max(best.da, best.db))) best = { a, dx, dz, da, db };
  }
  if (!best) return null;
  const { dx, dz, da, db } = best;
  return [
    { x: at.x + dx * (da + back), z: at.z + dz * (da + back) },
    { x: at.x - dx * (db + back), z: at.z - dz * (db + back) },
  ];
}

/** the town's middle, between the masjid and the Istana: patrols keep within PATROL.town metres of it */
const TOWN = planToGame(640, 610);

export const PATROL = {
  /** no one patrols this close to the start */
  safe: 150,
  town: 2600,
  /** a pair walks a beat this long, then turns back; one beat every `every` metres of road */
  beat: 180,
  every: 480,
};

/**
 * The open map's guards: pairs walking beats along the roads in town, one on each river bank where a road stops at
 * the water (the bridge and the fords), and two at the Perigi Raja. `dry` drops any post that would stand in water.
 */
export function melakaGuards(rs: Road[], dry: (x: number, z: number) => boolean): GuardDef[] {
  const out: GuardDef[] = [];
  const ok = (p: Vec2) =>
    Math.hypot(p.x - START.x, p.z - START.z) > PATROL.safe && Math.hypot(p.x - TOWN.x, p.z - TOWN.z) < PATROL.town && dry(p.x, p.z);
  for (const r of rs) {
    for (let s0 = 80; s0 + PATROL.beat < r.length - 20; s0 += PATROL.every) {
      if (!ok(along(r, s0 + PATROL.beat / 2))) continue;
      for (const side of [-0.8, 0.8]) {
        const fw: Vec2[] = [];
        for (let s = s0; s <= s0 + PATROL.beat; s += 30) {
          const a = along(r, s);
          fw.push({ x: a.x + a.dz * side, z: a.z - a.dx * side });
        }
        out.push({ waypoints: [...fw, ...fw.slice(1, -1).reverse()] });
      }
    }
    r.wet.forEach((wet, end) => {
      if (!wet || r.length < 30) return;
      const a = along(r, end ? r.length - 6 : 6);
      const b = along(r, end ? r.length - 12 : 12);
      if (ok(a)) out.push({ waypoints: [{ x: a.x, z: a.z }, { x: b.x, z: b.z }] });
    });
  }
  // two at each end of the town bridge, standing either side of the way on
  const heads = bridgeHeads(BRIDGE, dry);
  if (heads)
    for (const h of heads) {
      const dx = h.x - BRIDGE.x;
      const dz = h.z - BRIDGE.z;
      const d = Math.hypot(dx, dz) || 1;
      for (const side of [-2, 2]) {
        const p = { x: h.x + (dz / d) * side, z: h.z - (dx / d) * side };
        if (ok(p)) out.push({ waypoints: [p, { x: p.x + (dx / d) * 3, z: p.z + (dz / d) * 3 }] });
      }
    }
  for (const [x0, z0, x1, z1] of [
    [WELL.x + 12, WELL.z - 7, WELL.x + 12, WELL.z + 7],
    [WELL.x - 14, WELL.z + 7, WELL.x - 14, WELL.z - 7],
  ]) {
    if (ok({ x: x0, z: z0 }) && dry(x1, z1)) out.push({ waypoints: [{ x: x0, z: z0 }, { x: x1, z: z1 }] });
  }
  return out;
}

/**
 * Names over the pause map (plan units, as terrain.py's plan): the big ones while the map is zoomed out, the small
 * ones once it is zoomed in. [Malay, English].
 */
export const REGIONS: { name: [string, string]; u: number; v: number; big?: boolean; water?: boolean }[] = [
  { name: ["Selat Melaka", "Strait of Melaka"], u: 250, v: 860, big: true, water: true },
  { name: ["Kota Melaka", "Kota Melaka"], u: 640, v: 610, big: true },
  { name: ["Gunung Ledang", "Gunung Ledang"], u: 1085, v: 115, big: true },
  { name: ["Hutan Belantara", "The Deep Jungle"], u: 430, v: 70, big: true },
  { name: ["Kampung Upeh", "Kampung Upeh"], u: 548, v: 488 },
  { name: ["Bukit Melaka", "Bukit Melaka"], u: 672, v: 676 },
  { name: ["Bukit Cina", "Bukit Cina"], u: 912, v: 540 },
  { name: ["Sungai Melaka", "Sungai Melaka"], u: 700, v: 452, water: true },
  { name: ["Pulau Upeh", "Pulau Upeh"], u: 300, v: 664, water: true },
  { name: ["Paya Bakau", "The Mangroves"], u: 515, v: 582 },
  { name: ["Sawah", "Rice Fields"], u: 860, v: 405 },
  { name: ["Kampung Hulu", "Kampung Hulu"], u: 790, v: 590 },
  { name: ["Pasar", "Market"], u: 625, v: 531 },
];
