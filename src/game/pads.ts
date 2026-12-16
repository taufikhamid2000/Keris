// The ground levelled under what is built on it. The buildings were set down on Blender's terrain, which is twice as
// fine as the game's (3.9 m against 7.8 m a square), so on the game's ground a long wall hung in the air at one end
// and was buried at the other. Pure: heights in, heights changed.
import { toHouse, type HouseAt } from "./homes";

/** the ground each building covers, in its own frame (bx0, bx1, by0, by1; measured off the models) */
export const PADS: Record<string, [number, number, number, number]> = {
  masjid: [-21.3, 21.3, -25.4, 17.3],
  istana: [-27.5, 27.5, -20, 38],
  rumah_bendahara: [-22.1, 22.1, -24.2, 23.1],
  rumah_ulama: [-11, 17, -9.1, 8.8],
  surau_serambi: [-4, 4, -7.7, 4.6],
  surau_kecil: [-3, 3, -4.1, 3.6],
  kedai_cina: [-3.7, 3.7, -6, 5.7],
  kedai_deret: [-7.6, 7.6, -6.9, 5],
  kedai_kecil: [-2.9, 2.9, -5.5, 4],
  rumah_bujang: [-3.2, 3.8, -4.6, 2.5],
  rumah_serambi: [-4.2, 5, -7.1, 9.7],
  // the houses that have grown (tumbuh.ts): the same rumah ibu, the dapur and its stair, the side serambi
  rumah_dapur: [-3.2, 9.8, -4.6, 3.4],
  rumah_besar: [-6.6, 5.9, -7.1, 11],
  rumah_nelayan: [-5.6, 6.4, -6.2, 2.7],
  teratak: [-2.6, 2, -2.5, 1.7],
  // the river godowns: the timber one's stilts and loading platform, the laterite one's plinth and steps
  gudang_kayu: [-7.2, 7.2, -6.4, 4.2],
  gudang_batu: [-6, 6, -5.2, 4],
  // the smith's open shed: its posts, hearth, bellows and the bench at the front
  pandai_besi: [-3.2, 3.2, -2.4, 2.4],
};
/** the great buildings: their ground is made dead level, whatever the houses round them want */
const GREAT = new Set(["masjid", "istana", "rumah_bendahara", "rumah_ulama"]);
/** a house moves the ground no more than this: one set far off it stands on something else (a bank, a wall) */
const HOUSE_MOST = 1.5;

export interface Grid {
  /** heights, n by n; row 0 at +z, column 0 at +x, as world.ts holds them */
  H: Float32Array;
  /** water levels on the same squares: a wet square's ground is left alone */
  W: Float32Array;
  n: number;
  step: number;
  half: number;
}

/** a placement as placements.json has it (Blender metres: z is up) */
interface Placement {
  asset: string;
  x: number;
  y: number;
  z: number;
  yaw_deg: number;
}

/** Level g.H under the buildings among `placements`. */
export function levelGround(g: Grid, placements: Placement[], dry: number) {
  level(g, placements.filter((p) => PADS[p.asset] && !GREAT.has(p.asset)), dry, 0, g.step * 1.5, HOUSE_MOST);
  // every corner of every square the building touches (a square's diagonal off), then a slope back to the land
  level(g, placements.filter((p) => GREAT.has(p.asset)), dry, g.step * 1.42, g.step * 2.9, Infinity);
}

/** within `full` metres of a footprint the ground is set to the building's base; by `none` metres it is untouched */
function level(g: Grid, list: Placement[], dry: number, full: number, none: number, most: number) {
  const { H, W, n, step, half } = g;
  /** per touched square: the strongest pull, the sum of pulls, and of pulls times heights */
  const pull = new Map<number, [number, number, number]>();
  for (const p of list) {
    const [x0, x1, y0, y1] = PADS[p.asset];
    const h: HouseAt = { i: 0, asset: p.asset, x: -p.x, y: p.z, z: p.y, yaw: (p.yaw_deg * Math.PI) / 180 };
    const reach = Math.hypot(Math.max(-x0, x1), Math.max(-y0, y1)) + none;
    const c0 = Math.max(0, Math.floor((half - h.x - reach) / step));
    const c1 = Math.min(n - 1, Math.ceil((half - h.x + reach) / step));
    const r0 = Math.max(0, Math.floor((half - h.z - reach) / step));
    const r1 = Math.min(n - 1, Math.ceil((half - h.z + reach) / step));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const i = r * n + c;
        if (W[i] > dry) continue;
        const q = toHouse(h, half - c * step, half - r * step);
        const d = Math.hypot(Math.max(x0 - q.bx, 0, q.bx - x1), Math.max(y0 - q.by, 0, q.by - y1));
        const w = d <= full ? 1 : 1 - (d - full) / (none - full);
        if (w <= 0) continue;
        const a = pull.get(i);
        // nearer buildings count for far more where several want the same square
        const share = w ** 4;
        const want = H[i] + Math.max(-most, Math.min(most, p.z - H[i]));
        if (a) {
          a[0] = Math.max(a[0], w);
          a[1] += share;
          a[2] += share * want;
        } else pull.set(i, [w, share, share * want]);
      }
  }
  for (const [i, [w, sum, weighted]] of pull) H[i] += (weighted / sum - H[i]) * w;
}
