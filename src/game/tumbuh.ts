// Rumah yang bertambah: houses that have grown. A Malay house began as a rumah ibu and grew with the family, a
// rumah dapur behind or beside it under its own lower roof, joined by a covered selang (fact sheet 1.9). Some of the
// map's plain houses are swapped here for one that has grown (scripts/blender/rumah_dapur.py), built round the same
// rumah ibu on the same spot, so their front doors and stairs stay where they were:
//   rumah_bujang  -> rumah_dapur (a kitchen house beside it)
//   rumah_serambi -> rumah_besar (a side serambi, a kitchen house behind and a washing platform)
// A house grows only where its plot has room: the new wings clear of every other building, tree and road, on dry
// ground near the house's own level; a few plants of its own yard where the new wing goes are cleared. Every orang besar's house that has room grows (homes.ts isHeadman), and of the
// rest a share chosen by where each stands, so it is the same town every visit. Done in code, not in placements.json,
// so the town is not re-laid; the placements keep their order, so a house's index (its key for its state) holds.
import { hash01, toWorld, type HouseAt } from "./homes";
import { PADS } from "./pads";
import { MAP_ROADS } from "./roads";
import { SITES } from "./kenalan";
import type { Vec2 } from "./logic";

/** a placement as placements.json has it (Blender metres: z is up) */
interface Placement {
  asset: string;
  x: number;
  y: number;
  z: number;
  yaw_deg: number;
}

/** the plain house and what it grows into */
export const GROWN: Readonly<Record<string, string>> = { rumah_bujang: "rumah_dapur", rumah_serambi: "rumah_besar" };

export const TUMBUH = {
  /** of each plain house with room, this share grows (an orang besar's always does) */
  share: { rumah_bujang: 0.45, rumah_serambi: 0.55 } as Record<string, number>,
  /** the new wings keep this far from any other building's ground (m) */
  clear: 1.2,
  /** and from a road's middle line */
  road: 6,
  /** how far a plant, a rock or a tree stands out from its spot, and anything else with no pad of its own */
  plant: 1.2,
  other: 3.5,
  /** salt for the hash that picks the share */
  salt: 47,
  /** a growing house clears at most this many of its own yard's plants (within `yard` m of it) where the new wing goes */
  fell: 3,
  yard: 11.5,
};

/** what a yard grows (scripts/blender/place_map.py yards()): a family clears its own to build */
const YARD = new Set(["pokok_mempelam", "pokok_rambutan", "pokok_durian", "banana_clump", "banana_single", "palm_tall", "palm_young", "palm_lean", "bush_wide", "bush_small", "bush_flower", "paku_pakis"]);
/** a yard plant cleared for a new wing: kept in the list (its index holds) and never drawn (world.ts SKIP) */
export const FELLED = "ditebang";

/** the named townsfolk's homes stay as kenalan.ts knows them */
const KEEP: Vec2[] = Object.values(SITES).filter((s) => s.asset in GROWN);

const PLANT = /^(pokok_|palm_|banana_|bush_|rock_|buluh|nipah|bakau|paku_pakis)/;
const CELL = 32;

/** a building's ground in game coordinates: its pad's corners, or a circle */
interface Shape {
  /** the placement's index; -1 for the extra placements */
  i: number;
  h: HouseAt;
  pad?: [number, number, number, number];
  r: number;
  /** cleared away for a house's new wing */
  gone?: boolean;
}

const houseAt = (p: Placement, i = 0): HouseAt => ({ i, asset: p.asset, x: -p.x, y: p.z, z: p.y, yaw: (p.yaw_deg * Math.PI) / 180 });

/** the pad's corners in game x, z */
function corners(h: HouseAt, [x0, x1, y0, y1]: [number, number, number, number]): Vec2[] {
  return [toWorld(h, x0, y0, 0), toWorld(h, x1, y0, 0), toWorld(h, x1, y1, 0), toWorld(h, x0, y1, 0)];
}

/** points along a pad's edges and over it, at most `step` metres apart, in game x, z */
function samples(h: HouseAt, [x0, x1, y0, y1]: [number, number, number, number], step = 2): Vec2[] {
  const nx = Math.ceil((x1 - x0) / step);
  const ny = Math.ceil((y1 - y0) / step);
  const out: Vec2[] = [];
  for (let a = 0; a <= nx; a++) for (let b = 0; b <= ny; b++) out.push(toWorld(h, x0 + ((x1 - x0) * a) / nx, y0 + ((y1 - y0) * b) / ny, 0));
  return out;
}

/** do two convex polygons (game x, z), each grown by `gap`, overlap? Separating axes. */
function overlap(a: Vec2[], b: Vec2[], gap: number): boolean {
  for (const poly of [a, b])
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k];
      const q = poly[(k + 1) % poly.length];
      const len = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      const nx = -(q.z - p.z) / len;
      const nz = (q.x - p.x) / len;
      const span = (s: Vec2[]) => {
        let lo = Infinity;
        let hi = -Infinity;
        for (const v of s) {
          const d = v.x * nx + v.z * nz;
          lo = Math.min(lo, d);
          hi = Math.max(hi, d);
        }
        return [lo, hi];
      };
      const [a0, a1] = span(a);
      const [b0, b1] = span(b);
      if (a1 + gap <= b0 || b1 + gap <= a0) return false;
    }
  return true;
}

/** distance from a point to a convex polygon's inside (0 within) */
function distTo(poly: Vec2[], x: number, z: number): number {
  let pos = 0;
  let neg = 0;
  let best = Infinity;
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k];
    const q = poly[(k + 1) % poly.length];
    const ex = q.x - p.x;
    const ez = q.z - p.z;
    if (ex * (z - p.z) - ez * (x - p.x) >= 0) pos++;
    else neg++;
    const t = Math.max(0, Math.min(1, ((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez)));
    best = Math.min(best, Math.hypot(x - p.x - t * ex, z - p.z - t * ez));
  }
  // inside: on the same side of every edge, whichever way round the corners run
  return pos === 0 || neg === 0 ? 0 : best;
}

/** the roads' segments in buckets, for how near a point is to one */
function roadIndex(): (x: number, z: number) => number {
  const b = new Map<string, [Vec2, Vec2][]>();
  for (const line of MAP_ROADS)
    for (let k = 1; k < line.length; k++) {
      const p = line[k - 1];
      const q = line[k];
      const i0 = Math.floor((Math.min(p.x, q.x) - TUMBUH.road) / CELL);
      const i1 = Math.floor((Math.max(p.x, q.x) + TUMBUH.road) / CELL);
      const j0 = Math.floor((Math.min(p.z, q.z) - TUMBUH.road) / CELL);
      const j1 = Math.floor((Math.max(p.z, q.z) + TUMBUH.road) / CELL);
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const key = `${i},${j}`;
          const list = b.get(key);
          if (list) list.push([p, q]);
          else b.set(key, [[p, q]]);
        }
    }
  return (x, z) => {
    let best = Infinity;
    for (const [p, q] of b.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      const ex = q.x - p.x;
      const ez = q.z - p.z;
      const t = Math.max(0, Math.min(1, ((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez || 1)));
      best = Math.min(best, Math.hypot(x - p.x - t * ex, z - p.z - t * ez));
    }
    return best;
  };
}

/** is this plain house one that grows, given room? (an orang besar's house always; the rest by a share) */
export function wantsToGrow(p: Placement): boolean {
  const share = TUMBUH.share[p.asset];
  if (share === undefined) return false;
  const h = houseAt(p);
  if (p.asset === "rumah_serambi" && hash01(h.x, h.z, 23) < 0.125) return true;
  return hash01(h.x, h.z, TUMBUH.salt) < share;
}

/**
 * The placements with the houses that have room grown: the same list, same order, a grown house's asset swapped,
 * and the few plants of its own yard that stood where the new wing is marked FELLED.
 * `extra`: buildings placed in code (they take up ground too). `keep`: spots (game x, z) whose house stays as it is (a
 * named person's home, found by its asset). `ground`: whether a spot (game x, z) is dry and near the height `base`.
 */
export function growHouses(
  placements: Placement[],
  extra: Placement[] = [],
  keep: readonly Vec2[] = KEEP,
  ground: (x: number, z: number, base: number) => boolean = () => true,
): Placement[] {
  const shapes: Shape[] = [];
  const buckets = new Map<string, number[]>();
  const reach = (s: Shape) => (s.pad ? Math.hypot(Math.max(-s.pad[0], s.pad[1]), Math.max(-s.pad[2], s.pad[3])) : s.r);
  const put = (k: number) => {
    const s = shapes[k];
    const r = reach(s);
    for (let i = Math.floor((s.h.x - r) / CELL); i <= Math.floor((s.h.x + r) / CELL); i++)
      for (let j = Math.floor((s.h.z - r) / CELL); j <= Math.floor((s.h.z + r) / CELL); j++) {
        const key = `${i},${j}`;
        const list = buckets.get(key);
        if (list) list.push(k);
        else buckets.set(key, [k]);
      }
  };
  const all = [...placements.map((p, i) => [p, i] as const), ...extra.map((p) => [p, -1] as const)];
  for (const [p, i] of all) {
    const pad = PADS[p.asset];
    shapes.push({ i, h: houseAt(p, i), pad, r: pad ? 0 : PLANT.test(p.asset) ? TUMBUH.plant : TUMBUH.other });
    put(shapes.length - 1);
  }
  const nearRoad = roadIndex();
  const out = placements.slice();
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    const to = GROWN[p.asset];
    if (!to || !wantsToGrow(p)) continue;
    const h = shapes[i].h;
    if (keep.some((k) => Math.hypot(k.x - h.x, k.z - h.z) < 2)) continue;
    const pad = PADS[to];
    const mine = corners(h, pad);
    const r = reach({ ...shapes[i], pad });
    // every building, plant and tree near enough to matter, but its own old pad
    const seen = new Set<number>([i]);
    const fell: number[] = [];
    let clear = true;
    for (let a = Math.floor((h.x - r) / CELL); clear && a <= Math.floor((h.x + r) / CELL); a++)
      for (let b = Math.floor((h.z - r) / CELL); clear && b <= Math.floor((h.z + r) / CELL); b++)
        for (const k of buckets.get(`${a},${b}`) ?? []) {
          if (seen.has(k)) continue;
          seen.add(k);
          const s = shapes[k];
          if (s.gone) continue;
          if (s.pad ? overlap(mine, corners(s.h, s.pad), TUMBUH.clear) : distTo(mine, s.h.x, s.h.z) < s.r + TUMBUH.clear) {
            const own = s.i >= 0 && !s.pad && YARD.has(s.h.asset) && Math.hypot(s.h.x - h.x, s.h.z - h.z) < TUMBUH.yard;
            if (own && fell.length < TUMBUH.fell) {
              fell.push(k);
              continue;
            }
            clear = false;
            break;
          }
        }
    if (!clear) continue;
    if (samples(h, pad).some((q) => nearRoad(q.x, q.z) < TUMBUH.road || !ground(q.x, q.z, h.y))) continue;
    out[i] = { ...p, asset: to };
    for (const k of fell) {
      shapes[k].gone = true;
      out[shapes[k].i] = { ...placements[shapes[k].i], asset: FELLED };
    }
    shapes[i] = { ...shapes[i], pad };
    put(i);
  }
  return out;
}
