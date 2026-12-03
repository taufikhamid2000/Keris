// The weights for a district map's flat floor (the maps without terrain): beaten earth with grass coming through,
// sand along the shore, mud on the river banks, and the jungle floor, trails and clearings the level lays out.
// ground.ts draws it like the open map's, so their borders come out ragged and blended.
import { patch } from "./cover";
import { unpackSplat, type Splat } from "./ground";
import { LAYERS, type Layer } from "./groundPaint";
import type { LevelDef } from "./levels";

/** metres across the weight map, centred on the world's origin: wide enough for every district floor */
export const FLOOR_SPAN = 640;
const N = 641;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function floorSplat(def: LevelDef): Splat {
  const w = LAYERS.map(() => new Float32Array(N * N));
  const step = FLOOR_SPAN / (N - 1);
  const half = FLOOR_SPAN / 2;
  const L = (l: Layer) => LAYERS.indexOf(l);
  /** lay `layer` over whatever is there, as strongly as `cover(x, z)` says, within the box */
  const lay = (x0: number, x1: number, z0: number, z1: number, layer: Layer, cover: (x: number, z: number) => number) => {
    const to = L(layer);
    for (let j = Math.max(0, Math.floor((half - z1) / step)); j <= Math.min(N - 1, Math.ceil((half - z0) / step)); j++)
      for (let i = Math.max(0, Math.floor((half - x1) / step)); i <= Math.min(N - 1, Math.ceil((half - x0) / step)); i++) {
        const a = cover(half - i * step, half - j * step);
        if (a <= 0) continue;
        const k = j * N + i;
        for (let l = 0; l < LAYERS.length; l++) w[l][k] *= 1 - a;
        w[to][k] += a;
      }
  };
  const rect = (x: number, z: number, wide: number, deep: number, layer: Layer, edge: number) =>
    lay(x - wide / 2 - edge, x + wide / 2 + edge, z - deep / 2 - edge, z + deep / 2 + edge, layer, (px, pz) => smooth(edge, -edge, Math.max(Math.abs(px - x) - wide / 2, Math.abs(pz - z) - deep / 2)));

  w[L("town")].fill(1);
  // nothing green underground
  if (!def.gloom) lay(-half, half, -half, half, "grass", (x, z) => smooth(0.55, 0.74, patch(x, z, 15, 3) * 0.72 + patch(x, z, 4.5, 7) * 0.28));
  rect(0, def.shoreZ + 2, FLOOR_SPAN, 7, "sand", 3);
  rect(0, def.shoreZ, FLOOR_SPAN, 1.6, "mud", 1);
  for (const r of def.water) rect(r.x, r.z, r.w, r.d + 2.4, "mud", 1.2);
  // a level that gives its own floor colour is bare stone
  for (const r of def.forestFloor ?? []) rect(r.x, r.z, r.w, r.d, def.floorColor === undefined ? "jungle" : "rock", 2.5);
  for (const c of def.clearings ?? []) lay(c.x - c.r - 2, c.x + c.r + 2, c.z - c.r - 2, c.z + c.r + 2, "town", (x, z) => smooth(1.6, -1.2, Math.hypot(x - c.x, z - c.z) - c.r));
  for (const t of def.trails ?? [])
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1];
      const b = t[i];
      const ex = b.x - a.x;
      const ez = b.z - a.z;
      const len = ex * ex + ez * ez || 1;
      lay(Math.min(a.x, b.x) - 3, Math.max(a.x, b.x) + 3, Math.min(a.z, b.z) - 3, Math.max(a.z, b.z) + 3, "path", (x, z) => {
        const k = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / len));
        return smooth(2.1, 0.8, Math.hypot(x - a.x - ex * k, z - a.z - ez * k));
      });
    }

  // through the same packing as the map's weight file: grass is what the other seven leave
  const rgb = new Uint8Array(N * N * 3 * 4);
  const blocks: Layer[][] = [["sand", "mud", "jungle"], ["path", "padi", "rock"], ["town"]];
  blocks.forEach((names, b) =>
    names.forEach((name, c) => {
      const from = w[L(name)];
      for (let i = 0; i < N * N; i++) rgb[(b * N * N + i) * 4 + c] = Math.floor(from[i] * 255);
    }),
  );
  return unpackSplat(rgb, N);
}
