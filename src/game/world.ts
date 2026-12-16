// The Melaka 1511 open world: the Blender terrain (scripts/blender/terrain.py) and the assets placed on it
// (scripts/blender/place_map.py), streamed into the game around the player.
//
// Files (public/models/world/, or the models bucket): terrain_h.f32 and terrain_w.f32 (1025 x 1025 little-endian
// float32 heights and river water levels, -9999 = dry; row 0 = north, column 0 = west), terrain_splat.png (what the
// ground is made of: ground.ts draws it, cover.ts grows things on it), terrain_albedo.png (the plain colours),
// placements.json ([{asset, x, y, z, yaw_deg}] in Blender metres) and one <asset>.glb each. `npm run world:data` copies
// them in from build/viewer_data.
//
// Axes. Blender: X east, Y north, Z up. The game keeps the other maps' convention (+z north, and with the camera
// looking north, east is on the right, which is -x), so game (x, y, z) = (-X, Z, Y). Everything visual lives under
// `root`, which is turned half a turn about y so that inside it the glTF frame applies unchanged: local
// (x, y, z) = (X, Z, -Y).
import * as THREE from "three";
import { drawDistance } from "./drawRange";
import { makeWater, waterData, type Water } from "./water";
import { loadSplat, makeGround, weightsAt, type Ground, type Splat } from "./ground";
import { COVER, GroundCover } from "./cover";
import { isPlant, makePlant, plantMaterial, type Plant } from "./plants";
import { motionMaterial, motionOfMesh, ROCKING, rockAt, settingOf, tagMotion } from "./motion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Box } from "./logic";
import { placedBoxes, solidSpans } from "./solid";
import { HOUSES, STAIRS, withStairs } from "./homes";
import { levelGround } from "./pads";
import { FELLED, growHouses } from "./tumbuh";
import { makeSolver } from "./solver";
import { unshuffle } from "./packed";
import { stallTrade } from "./pasar";
import { paintRoadLinks, roadAlbedo } from "./roadSurface";
import { LAYERS } from "./groundPaint";

const SIZE = 8000;
const N = 1025;
const STEP = SIZE / (N - 1);
const HALF = SIZE / 2;
const DRY = -9000;
/** the rice fields' place among the ground's weights */
const PADI = LAYERS.indexOf("padi");
/** terrain chunk: 64 cells (500 m) a side, drawn every 1, 2, 4 or 8 samples by distance */
const CH = 64;
const NCH = (N - 1) / CH;
const LOD = [
  { s: 1, d: 400 },
  { s: 2, d: 900 },
  { s: 4, d: 2000 },
  { s: 8, d: Infinity },
];
const SKIRT = 25;
/** assets are instanced in squares this many metres a side, hidden whole by distance */
const SQUARE = 250;
/** placements are bucketed this finely for the collider lookup */
const BUCKET = 32;
/** water deeper than this is swum, shallower is waded */
export const SWIM_DEPTH = 1.0;

/** never loaded: the rice tiles are thousands of big flat meshes; the yard plants cleared for a new dapur (tumbuh.ts) */
const SKIP = new Set(["sawah", FELLED]);
/**
 * Interiors that share a shell's origin (scripts/blender/balairung.py inside istana.py: the throne hall, its side rooms
 * and the four rooms of the outer wings). Drawn only while the camera
 * is within `near` metres of `room` (in the shell's own frame: |x| < hx, |z| < hz, y0 < y < y1 above its origin), so
 * the hall is already there when you look in through the shell's door. The shell stays drawn: the interior's walls
 * sit a centimetre inside its own and the floors match. The interior's colliders are always on.
 */
const INTERIORS: Record<string, { shell: string; hx: number; hz: number; y0: number; y1: number; near: number }> = {
  balairung: { shell: "istana", hx: 27.4, hz: 7.1, y0: 2.2, y1: 12.5, near: 9 },
};
/** seen from far off */
const LANDMARK = new Set(["istana", "masjid", "rumah_bendahara", "rumah_bendahara_1511", "jambatan", "jambatan_1511", "gua", "jong", "jong_berlabuh", "kapal_gujerat", "kapal_gujerat_berlabuh", "junk", "junk_furled", "junk_small", "pokok_tualang"]);
/** solid only at the trunk (half-width in metres) */
const TRUNK: Record<string, number> = { pokok_mempelam: 0.5, pokok_durian: 0.4, pokok_rambutan: 0.3, pokok_hutan: 0.4, pokok_bukit: 0.35, pokok_tualang: 1.6, palm_tall: 0.25, palm_lean: 0.25, buluh: 0.8 };
/** walked through */
const SOFT = new Set(["paku_pakis", "bush_small", "bush_wide", "bush_flower", "banana_clump", "banana_single", "palm_young", "nipah", "bakau"]);
const SMALL = new Set(["paku_pakis", "bush_small", "bush_wide", "bush_flower", "banana_clump", "banana_single", "palm_young", "nipah", "rock_cluster"]);
const range = (a: string) => (LANDMARK.has(a) ? 3000 : SMALL.has(a) ? 160 : a in TRUNK || a === "bakau" ? 520 : 900);
/** a square of plants farther off than this (metres to its near side) is drawn with the fewer, larger sprigs */
const PLANT_FAR = 55;
/** past this share of its range a square thins out, down to THIN of its instances at the edge (landmarks never) */
const THIN_FROM = 0.35;
const THIN = 0.3;

export interface WorldPlacement {
  asset: string;
  x: number;
  y: number;
  z: number;
  yaw_deg: number;
}

/** Blender X, Y to game x, z */
export const toGame = (X: number, Y: number) => ({ x: -X, z: Y });

interface Asset {
  name: string;
  /** solid spans in the asset's own frame: centre x, z, half-width x, z, bottom and top, 6 numbers each */
  cells: Float32Array | null;
  /** how far its solid parts reach from its origin, any way round (0: walked through) */
  foot: number;
}

interface Placed {
  p: WorldPlacement;
  /** game position of the origin */
  x: number;
  y: number;
  z: number;
  yaw: number;
  boxes: Box[] | null;
}

/** the pause map's picture: pixels a side (terrain painted at MAP_GRID and scaled up), and its colours (sRGB 0..255) */
const MAP_PX = 2048;
const MAP_GRID = 1024;
/** trees are counted on a grid this many squares a side, to darken the thick jungle */
const TREE_GRID = 512;
const isTree = (a: string) => a in TRUNK || a === "bakau" || a === "nipah";
const MAP_COL = {
  deep: [14, 38, 58],
  shallow: [44, 98, 112],
  river: [52, 112, 128],
  sand: [176, 156, 112],
  jungle: [42, 64, 42],
  crown: "rgba(30, 48, 30, .55)",
  building: "#e6d3a3",
  buildingEdge: "#5a4528",
};
/** land colour by height (m): low plain, rising ground, hills, the mountain */
const BANDS: [number, number[]][] = [
  [1.2, [104, 122, 80]],
  [10, [110, 126, 82]],
  [30, [120, 128, 86]],
  [80, [132, 128, 92]],
  [200, [142, 132, 104]],
  [500, [160, 152, 130]],
  [1200, [196, 190, 176]],
];
const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function band(h: number): number[] {
  if (h <= BANDS[0][0]) return BANDS[0][1];
  for (let i = 1; i < BANDS.length; i++)
    if (h < BANDS[i][0]) {
      const [h0, c0] = BANDS[i - 1];
      const [h1, c1] = BANDS[i];
      // stepped like a printed map: hold each band, blend only the last fifth into the next
      const t = (h - h0) / (h1 - h0);
      return mix(c0, c1, Math.max(0, (t - 0.8) / 0.2));
    }
  return BANDS[BANDS.length - 1][1];
}

/** 0..1 from a position, the same every load */
const hash = (x: number, y: number) => {
  const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return h - Math.floor(h);
};

const bilinear = (A: Float32Array, c: number, r: number) => {
  const c0 = Math.max(0, Math.min(N - 2, Math.floor(c)));
  const r0 = Math.max(0, Math.min(N - 2, Math.floor(r)));
  const fc = Math.min(1, Math.max(0, c - c0));
  const fr = Math.min(1, Math.max(0, r - r0));
  const i = r0 * N + c0;
  return (A[i] * (1 - fc) + A[i + 1] * fc) * (1 - fr) + (A[i + N] * (1 - fc) + A[i + N + 1] * fc) * fr;
};

/**
 * One vertex-coloured geometry for a whole GLB (each mesh keeps its material's colour), in the file's own frame.
 * With `moving`, only the parts that move (motion.ts), or with `moving` false, only the rest; left out, all of it.
 */
function mergeAsset(scene: THREE.Object3D, moving?: boolean): THREE.BufferGeometry | null {
  scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  const setting = moving ? settingOf(scene) : null;
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const motion = moving === undefined ? null : motionOfMesh(mesh);
    if (moving !== undefined && !!motion !== moving) return;
    let g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const m = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
    const col = m?.color ?? new THREE.Color(0.6, 0.6, 0.6);
    const n = g.attributes.position.count;
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cols.set([col.r, col.g, col.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    if (motion && setting) tagMotion(g, motion, setting);
    parts.push(g);
  });
  const out = parts.length ? mergeGeometries(parts) : null;
  for (const p of parts) p.dispose();
  return out;
}


/** the solid shape of an asset (solid.ts) */
export const rasterise = (geo: THREE.BufferGeometry) => solidSpans(geo.attributes.position.array as Float32Array);

/** a response's bytes, telling `add` each new share of `size` as it arrives (the shares come to 1) */
async function counted(r: Response, size: number, add: (share: number) => void): Promise<ArrayBuffer> {
  if (!r.body) {
    const all = await r.arrayBuffer();
    add(1);
    return all;
  }
  const reader = r.body.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  let told = 0;
  for (;;) {
    const { done, value } = await reader.read();
    const share = done ? 1 : Math.min(1, (got += value.length) / size);
    add(share - told);
    told = share;
    if (done) break;
    parts.push(value);
  }
  const out = new Uint8Array(got);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out.buffer;
}

/** models with a placement this near the start are waited for before the player walks */
const NEAR = 300;

export class World {
  /** add to the scene (or a level's root); turned half a turn so the glTF frame applies inside */
  readonly root = new THREE.Group();
  /** the terrain is in: ground and water answer from the map */
  ready = false;
  /** goes up by one each time an asset is placed, so the engine knows to gather colliders again */
  version = 0;
  /** every asset has loaded (or failed) */
  loaded = false;
  /** how far it has come, for the loader (loadProgress.ts): terrain files, models near the start, all models */
  readonly counts = { files: [0, 11] as [number, number], near: [0, 0] as [number, number], assets: [0, 0] as [number, number] };
  private H: Float32Array | null = null;
  private W: Float32Array | null = null;
  private chunks: { mesh: THREE.Mesh; x: number; z: number; lod: number }[] = [];
  private lodIndex: THREE.BufferAttribute[] = [];
  private squares: { mesh: THREE.InstancedMesh; x: number; z: number; range: number; small: boolean; n: number; thin: boolean; plant?: Plant; live?: THREE.InstancedMesh; rock?: WorldPlacement[] }[] = [];
  private leafy: THREE.MeshLambertMaterial | null = null;
  private plantGeos: THREE.BufferGeometry[] = [];
  private placed: Placed[] = [];
  private shells = new Map<string, Placed>();
  /** each asset's instanced squares, for the interiors */
  private meshesOf = new Map<string, THREE.InstancedMesh[]>();
  private assets = new Map<string, Asset>();
  private buckets = new Map<number, number[]>();
  private disposed = false;
  private terrainMat: THREE.MeshLambertMaterial | null = null;
  private groundLook: Ground | null = null;
  private splat: Splat | null = null;
  private cover: GroundCover | null = null;
  private assetMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  /** the sea's and the rivers' material (water.ts), once the terrain is in */
  water: Water | null = null;

  constructor(
    private url: string,
    /** placements kept in code rather than in placements.json (the Pasar, pasar.ts; the forges, pandai.ts) */
    private extra: WorldPlacement[] = [],
    private quality: "low" | "high" = "high",
  ) {
    this.root.rotation.y = Math.PI;
    this.root.name = "world";
  }

  // ---------------------------------------------------------------- queries (game coordinates)

  /** Terrain height under game (x, z), 0 until the map has loaded. */
  ground(x: number, z: number): number {
    if (!this.H) return 0;
    return bilinear(this.H, (HALF - x) / STEP, (HALF - z) / STEP);
  }

  /** Height of the water surface at game (x, z): a river, or the sea (0) over ground below sea level; null when dry. */
  waterLevel(x: number, z: number): number | null {
    if (!this.W) return null;
    const c = (HALF - x) / STEP;
    const r = (HALF - z) / STEP;
    const c0 = Math.max(0, Math.min(N - 2, Math.floor(c)));
    const r0 = Math.max(0, Math.min(N - 2, Math.floor(r)));
    const i = r0 * N + c0;
    const W = this.W;
    if (W[i] > DRY && W[i + 1] > DRY && W[i + N] > DRY && W[i + N + 1] > DRY) return Math.max(0, bilinear(W, c, r));
    return this.ground(x, z) < 0 ? 0 : null;
  }

  /** Deep enough to swim. */
  swimmable(x: number, z: number): boolean {
    const w = this.waterLevel(x, z);
    return w !== null && w - this.ground(x, z) > SWIM_DEPTH;
  }

  /**
   * Cells of a `cell`-metre grid over the map (column from game x = -half, row from z = -half) that a building
   * stands on: each placed asset's reach from its origin, trimmed to three quarters (they are not round), and trees
   * thinner than a metre left out. Only as good as what has loaded.
   */
  footprint(cell: number, half = HALF): Uint8Array {
    const n = Math.ceil((2 * half) / cell);
    const out = new Uint8Array(n * n);
    for (const q of this.placed) {
      const foot = this.assets.get(q.p.asset)?.foot ?? 0;
      if (foot < 1) continue;
      const r = foot * 0.75;
      const i0 = Math.max(0, Math.floor((q.x - r + half) / cell));
      const i1 = Math.min(n - 1, Math.floor((q.x + r + half) / cell));
      const j0 = Math.max(0, Math.floor((q.z - r + half) / cell));
      const j1 = Math.min(n - 1, Math.floor((q.z + r + half) / cell));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = -half + (i + 0.5) * cell;
          const z = -half + (j + 0.5) * cell;
          if (Math.hypot(x - q.x, z - q.z) < r + cell * 0.35) out[j * n + i] = 1;
        }
    }
    return out;
  }

  /**
   * The pause map's picture of the whole 8 km (pausemenu MapView lays it from screen -4000 to 4000 both ways, which is
   * game x and z flipped): flat colours like a printed map, not the terrain texture. Null until stepMapArt has
   * finished its first pass (the map then shows the terrain texture).
   */
  mapImage(): string | null {
    return this.art?.url ?? null;
  }

  /**
   * Paint the pause map's picture a few rows a frame (the engine calls this every frame), so pausing never waits on
   * it: one pass as soon as the terrain is in, and one more once every asset has (and again if any come in after).
   * Terrain at the grid's own size, scaled up, then every building, bridge and ship as a block, encoded off the
   * main thread to a blob URL.
   */
  stepMapArt(rows = 24) {
    if (!this.H || !this.W || typeof document === "undefined") return;
    let a = this.art;
    if (!a || (a.row >= MAP_GRID && !a.encoding && a.version !== this.version && (this.loaded || !a.url))) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = MAP_GRID;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      a = this.art = { version: this.version, row: 0, cv, ctx, img: ctx.createImageData(MAP_GRID, MAP_GRID), url: a?.url ?? null, encoding: false };
      this.treeGrid = null;
    }
    if (a.row >= MAP_GRID) return;
    const k = SIZE / MAP_GRID;
    const end = Math.min(MAP_GRID, a.row + rows);
    for (let j = a.row; j < end; j++)
      for (let i = 0; i < MAP_GRID; i++) this.mapColour(-HALF + (i + 0.5) * k, -HALF + (j + 0.5) * k, a.img.data, (j * MAP_GRID + i) * 4);
    a.row = end;
    if (end < MAP_GRID) return;
    a.ctx.putImageData(a.img, 0, 0);
    const out = document.createElement("canvas");
    out.width = out.height = MAP_PX;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(a.cv, 0, 0, MAP_PX, MAP_PX);
    this.paintBuildings(ctx, -HALF, -HALF, MAP_PX / SIZE, false);
    a.encoding = true;
    const art = a;
    out.toBlob(
      (blob) => {
        art.encoding = false;
        if (!blob || this.disposed || this.art !== art) return;
        if (art.url) URL.revokeObjectURL(art.url);
        art.url = URL.createObjectURL(blob);
      },
      "image/webp",
      0.9,
    );
  }
  private art: { version: number; row: number; cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData; url: string | null; encoding: boolean } | null = null;

  /**
   * A close-up of the flat map for the pause map zoomed in: the screen box (sx0, sy0)-(sx1, sy1) in map units (game
   * x and z flipped) at w x h pixels, with each building's own floor plan and each tree's crown. Terrain is painted
   * at a few pixels a grid cell and scaled up, so it is quick; the blob URL comes back by `done` (null on failure).
   */
  mapDetail(sx0: number, sy0: number, sx1: number, sy1: number, w: number, h: number, done: (url: string | null) => void) {
    if (!this.H || !this.W || typeof document === "undefined" || w < 1 || h < 1) return done(null);
    const ppm = w / (sx1 - sx0);
    // the terrain at up to 3 pixels a grid cell
    const tw = Math.max(2, Math.min(w, Math.ceil(((sx1 - sx0) / STEP) * 3)));
    const th = Math.max(2, Math.min(h, Math.ceil(((sy1 - sy0) / STEP) * 3)));
    const tc = document.createElement("canvas");
    tc.width = tw;
    tc.height = th;
    const tctx = tc.getContext("2d");
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const ctx = out.getContext("2d");
    if (!tctx || !ctx) return done(null);
    const img = tctx.createImageData(tw, th);
    for (let j = 0; j < th; j++)
      for (let i = 0; i < tw; i++) this.mapColour(sx0 + ((i + 0.5) / tw) * (sx1 - sx0), sy0 + ((j + 0.5) / th) * (sy1 - sy0), img.data, (j * tw + i) * 4);
    tctx.putImageData(img, 0, 0);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tc, 0, 0, w, h);
    this.paintBuildings(ctx, sx0, sy0, ppm, true, sx1, sy1);
    out.toBlob((blob) => done(blob && !this.disposed ? URL.createObjectURL(blob) : null), "image/webp", 0.92);
  }

  /** the flat map's colour at screen (sx, sy) in map units (game -x, -z), written to out at o as sRGB 0..255 */
  private mapColour(sx: number, sy: number, out: Uint8ClampedArray, o: number) {
    const H = this.H!;
    const W = this.W!;
    const c = (HALF + sx) / STEP;
    const r = (HALF + sy) / STEP;
    const h = bilinear(H, c, r);
    const c0 = Math.max(0, Math.min(N - 2, Math.floor(c)));
    const r0 = Math.max(0, Math.min(N - 2, Math.floor(r)));
    const k = r0 * N + c0;
    const river = W[k] > DRY && W[k + 1] > DRY && W[k + N] > DRY && W[k + N + 1] > DRY;
    let col: number[];
    if (river || h < 0) {
      const depth = (river ? Math.max(0, bilinear(W, c, r)) : 0) - h;
      col = mix(MAP_COL.shallow, MAP_COL.deep, Math.min(1, Math.max(0, depth) / 18));
      if (river) col = mix(col, MAP_COL.river, 0.35);
    } else {
      col = h < 1.2 ? MAP_COL.sand : band(h);
      // the jungle: darker where its trees stand thick
      const tg = this.trees();
      const ti = Math.min(TREE_GRID - 1, Math.max(0, Math.floor(((HALF + sx) / SIZE) * TREE_GRID)));
      const tj = Math.min(TREE_GRID - 1, Math.max(0, Math.floor(((HALF + sy) / SIZE) * TREE_GRID)));
      const n = tg[tj * TREE_GRID + ti];
      if (n > 0 && h >= 1.2) col = mix(col, MAP_COL.jungle, Math.min(0.75, n / 6));
      // hill shade: lit from the north-west (screen up-left)
      const e = 1.2;
      const dx = bilinear(H, c + e, r) - bilinear(H, c - e, r);
      const dz = bilinear(H, c, r + e) - bilinear(H, c, r - e);
      const sh = 1 + Math.max(-0.28, Math.min(0.2, ((-dx - dz) / (2 * e * STEP)) * 0.9));
      col = [col[0] * sh, col[1] * sh, col[2] * sh];
    }
    out[o] = col[0];
    out[o + 1] = col[1];
    out[o + 2] = col[2];
    out[o + 3] = 255;
  }

  /** how many trees stand in each square of a TREE_GRID grid over the map (worked out once a map pass) */
  private trees(): Float32Array {
    if (this.treeGrid) return this.treeGrid;
    const g = new Float32Array(TREE_GRID * TREE_GRID);
    for (const q of this.placed) {
      if (!isTree(q.p.asset)) continue;
      const i = Math.floor(((HALF - q.x) / SIZE) * TREE_GRID);
      const j = Math.floor(((HALF - q.z) / SIZE) * TREE_GRID);
      if (i >= 0 && j >= 0 && i < TREE_GRID && j < TREE_GRID) g[j * TREE_GRID + i]++;
    }
    return (this.treeGrid = g);
  }
  private treeGrid: Float32Array | null = null;

  /**
   * Buildings, bridges and ships onto a map canvas whose top-left is screen (sx0, sy0) at ppm pixels a metre. The
   * whole map draws each as its solid extent; a close-up (`plan`, inside sx1, sy1) draws its own solid cells, a dark
   * edge under a pale fill, and every tree's crown.
   */
  private paintBuildings(ctx: CanvasRenderingContext2D, sx0: number, sy0: number, ppm: number, plan: boolean, sx1 = HALF, sy1 = HALF) {
    const list: Placed[] = [];
    if (plan) {
      // game box from the screen box (both flip), through the buckets, with room for a big building's reach
      const reach = 70;
      for (let bx = Math.floor((-sx1 - reach) / BUCKET); bx <= Math.floor((-sx0 + reach) / BUCKET); bx++)
        for (let bz = Math.floor((-sy1 - reach) / BUCKET); bz <= Math.floor((-sy0 + reach) / BUCKET); bz++) for (const i of this.buckets.get(bx * 100000 + bz) ?? []) list.push(this.placed[i]);
    } else list.push(...this.placed);
    const at = (q: Placed) => {
      const cs = Math.cos(q.yaw);
      const sn = Math.sin(q.yaw);
      // local (x, z) to pixels, as boxesOf turns it into the game frame (the screen is the game flipped)
      ctx.setTransform(cs * ppm, -sn * ppm, sn * ppm, cs * ppm, (-q.x - sx0) * ppm, (-q.z - sy0) * ppm);
    };
    if (plan) {
      ctx.fillStyle = MAP_COL.crown;
      for (const q of list) {
        if (!isTree(q.p.asset)) continue;
        const r = q.p.asset in TRUNK ? 3.2 : 1.8;
        ctx.setTransform(ppm, 0, 0, ppm, (-q.x - sx0) * ppm, (-q.z - sy0) * ppm);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // a dark edge under a pale fill: half a metre round each cell in a close-up, two metres round a block on the whole map
    const pad = plan ? 0.45 : 2;
    for (const pass of [0, 1]) {
      ctx.fillStyle = pass ? MAP_COL.building : MAP_COL.buildingEdge;
      for (const q of list) {
        const a = this.assets.get(q.p.asset);
        if (!a || !a.cells || !a.cells.length || a.name in TRUNK || SOFT.has(a.name) || SMALL.has(a.name)) continue;
        at(q);
        const cl = a.cells;
        if (plan) {
          const p = pass ? 0 : pad;
          for (let i = 0; i < cl.length; i += 6) ctx.fillRect(cl[i] - cl[i + 2] - p, cl[i + 1] - cl[i + 3] - p, 2 * (cl[i + 2] + p), 2 * (cl[i + 3] + p));
        } else {
          let e = this.extents.get(a.name);
          if (!e) {
            e = [Infinity, -Infinity, Infinity, -Infinity];
            for (let i = 0; i < cl.length; i += 6) {
              e[0] = Math.min(e[0], cl[i] - cl[i + 2]);
              e[1] = Math.max(e[1], cl[i] + cl[i + 2]);
              e[2] = Math.min(e[2], cl[i + 1] - cl[i + 3]);
              e[3] = Math.max(e[3], cl[i + 1] + cl[i + 3]);
            }
            this.extents.set(a.name, e);
          }
          const p = pass ? 0 : pad;
          ctx.fillRect(e[0] - p, e[2] - p, e[1] - e[0] + 2 * p, e[3] - e[2] + 2 * p);
        }
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  private extents = new Map<string, number[]>();

  /** Where the placed `names` stand within r metres of game (x, z), nearest first (origins: x, ground y, z). */
  placesNear(x: number, z: number, r: number, names: ReadonlySet<string>): { x: number; y: number; z: number }[] {
    const out: { x: number; y: number; z: number; d: number }[] = [];
    for (let bx = Math.floor((x - r) / BUCKET); bx <= Math.floor((x + r) / BUCKET); bx++)
      for (let bz = Math.floor((z - r) / BUCKET); bz <= Math.floor((z + r) / BUCKET); bz++)
        for (const i of this.buckets.get(bx * 100000 + bz) ?? []) {
          const q = this.placed[i];
          if (!names.has(q.p.asset)) continue;
          const d = Math.hypot(q.x - x, q.z - z);
          if (d < r) out.push({ x: q.x, y: q.y, z: q.z, d });
        }
    return out.sort((a, b) => a.d - b.d);
  }

  /** Placed houses (by asset name) within r of game (x, z), nearest first, with their turn and their index as a key. */
  housesNear(x: number, z: number, r: number, names: ReadonlySet<string>): { i: number; asset: string; x: number; y: number; z: number; yaw: number }[] {
    const out: { i: number; asset: string; x: number; y: number; z: number; yaw: number; d: number }[] = [];
    for (let bx = Math.floor((x - r) / BUCKET); bx <= Math.floor((x + r) / BUCKET); bx++)
      for (let bz = Math.floor((z - r) / BUCKET); bz <= Math.floor((z + r) / BUCKET); bz++)
        for (const i of this.buckets.get(bx * 100000 + bz) ?? []) {
          const q = this.placed[i];
          if (!names.has(q.p.asset) || !this.assets.has(q.p.asset)) continue;
          const d = Math.hypot(q.x - x, q.z - z);
          if (d < r) out.push({ i, asset: q.p.asset, x: q.x, y: q.y, z: q.z, yaw: q.yaw, d });
        }
    return out.sort((a, b) => a.d - b.d);
  }

  /**
   * Nothing solid within r metres of game (x, z), going by each placed asset's reach from its origin (a circle round
   * the whole thing, so it errs on the clear side). Only as good as what has loaded.
   */
  clear(x: number, z: number, r: number): boolean {
    const reach = r + 70;
    const b0x = Math.floor((x - reach) / BUCKET);
    const b1x = Math.floor((x + reach) / BUCKET);
    const b0z = Math.floor((z - reach) / BUCKET);
    const b1z = Math.floor((z + reach) / BUCKET);
    for (let bx = b0x; bx <= b1x; bx++)
      for (let bz = b0z; bz <= b1z; bz++) {
        const list = this.buckets.get(bx * 100000 + bz);
        if (!list) continue;
        for (const i of list) {
          const q = this.placed[i];
          const foot = this.assets.get(q.p.asset)?.foot ?? 0;
          if (foot > 0 && Math.hypot(q.x - x, q.z - z) < foot + r) return false;
        }
      }
    return true;
  }

  /** How much of the ground at game (x, z) is rice field (the splat's padi), 0..1; 0 before the ground is in. */
  padiAt(x: number, z: number): number {
    const s = this.splat;
    if (!s) return 0;
    return weightsAt(s, (HALF - x) / SIZE, (HALF - z) / SIZE, this.padiScratch)[PADI];
  }
  private padiScratch: number[] = [];

  /** Solid columns of every placed asset within r metres of game (x, z), appended to out. */
  collidersNear(x: number, z: number, r: number, out: Box[]) {
    const reach = r + 70;
    const touched = new Set<number>();
    const b0x = Math.floor((x - reach) / BUCKET);
    const b1x = Math.floor((x + reach) / BUCKET);
    const b0z = Math.floor((z - reach) / BUCKET);
    const b1z = Math.floor((z + reach) / BUCKET);
    for (let bx = b0x; bx <= b1x; bx++)
      for (let bz = b0z; bz <= b1z; bz++) {
        const list = this.buckets.get(bx * 100000 + bz);
        if (!list) continue;
        for (const i of list) {
          const q = this.placed[i];
          touched.add(i);
          const boxes = this.boxesOf(q);
          for (const b of boxes) if (b.maxX > x - r && b.minX < x + r && b.maxZ > z - r && b.minZ < z + r) out.push(b);
        }
      }
    // a house is hundreds of boxes: keep them only for what is near, so walking the town does not fill memory
    for (const i of this.cached) if (!touched.has(i)) this.placed[i].boxes = null;
    this.cached = touched;
  }
  private cached = new Set<number>();

  /**
   * Solid columns of every placed asset within r metres of game (x, z), appended to out a placed asset at a time (the
   * caller can stop between them and go on next frame), for a look round somewhere other than where the player is (the
   * ways to a hall, jemaah.ts): what the player's gathering keeps is used and left kept, and nothing else is kept.
   */
  *solidSteps(x: number, z: number, r: number, out: Box[]): Generator<void, void> {
    const reach = r + 70;
    for (let bx = Math.floor((x - reach) / BUCKET); bx <= Math.floor((x + reach) / BUCKET); bx++)
      for (let bz = Math.floor((z - reach) / BUCKET); bz <= Math.floor((z + reach) / BUCKET); bz++)
        for (const i of this.buckets.get(bx * 100000 + bz) ?? []) {
          const q = this.placed[i];
          // nothing of it can reach the square (its corners are r√2 off)
          if (Math.hypot(q.x - x, q.z - z) > r * 1.415 + (this.assets.get(q.p.asset)?.foot ?? 0)) continue;
          const boxes = this.boxesOf(q, false);
          for (const b of boxes) if (b.maxX > x - r && b.minX < x + r && b.maxZ > z - r && b.minZ < z + r) out.push(b);
          yield;
        }
  }

  private boxesOf(q: Placed, keep = true): Box[] {
    if (q.boxes) return q.boxes;
    const a = this.assets.get(q.p.asset);
    if (!a) return []; // not loaded yet: try again next time
    const boxes: Box[] = [];
    if (SOFT.has(a.name)) {
      // nothing solid
    } else if (a.name in TRUNK) {
      const h = TRUNK[a.name];
      boxes.push({ minX: q.x - h, maxX: q.x + h, minZ: q.z - h, maxZ: q.z + h, minY: q.y - 3, maxY: q.y + 4.5 });
    } else if (a.cells) {
      const stairs = HOUSES[a.name]?.stairs ?? STAIRS[a.name];
      const solid = placedBoxes(a.cells, q);
      for (const b of stairs ? withStairs(solid, q, stairs) : solid) boxes.push(b);
    }
    if (keep) q.boxes = boxes;
    return boxes;
  }

  // ---------------------------------------------------------------- per frame

  private lastShadow = { x: 1e9, z: 1e9 };

  /** Terrain detail and asset squares by distance from the camera (game coordinates); nothing past `far` is drawn. */
  /** Once a frame: `sky` is the scene's fog colour, which the water mirrors. */
  update(cam: THREE.Vector3, far: number, sky?: THREE.Color, env?: { wet: number; walker: { x: number; y: number; z: number } | null }) {
    const now = performance.now() / 1000;
    if (sky) this.water?.update(now, sky);
    const look = this.groundLook?.uniforms;
    if (look) {
      look.uTime.value = now % 3600;
      look.uWet.value = env?.wet ?? 0;
      if (sky) look.uSky.value.copy(sky);
    }
    this.cover?.update(now, cam, env?.walker ?? null);
    const diag = (CH * STEP) / Math.SQRT2;
    for (const ch of this.chunks) {
      const d = drawDistance(ch.x - cam.x, ch.z - cam.z, diag, far + 50);
      ch.mesh.visible = d !== Infinity;
      if (!ch.mesh.visible) continue;
      let l = 0;
      while (d > LOD[l].d) l++;
      if (l !== ch.lod) {
        ch.lod = l;
        ch.mesh.geometry.setIndex(this.lodIndex[l]);
      }
    }
    const sq = SQUARE / Math.SQRT2;
    const shadows = Math.hypot(cam.x - this.lastShadow.x, cam.z - this.lastShadow.z) > 20;
    if (shadows) this.lastShadow = { x: cam.x, z: cam.z };
    for (const s of this.squares) {
      const range = Math.min(s.range, far);
      const d = drawDistance(s.x - cam.x, s.z - cam.z, sq, shadows ? Math.max(60, range) : range);
      s.mesh.visible = d < range;
      if (s.live) s.live.visible = s.mesh.visible;
      if (s.thin && s.mesh.visible) {
        const f = Math.min(1, Math.max(0, (d / s.range - THIN_FROM) / (1 - THIN_FROM)));
        s.mesh.count = Math.max(1, Math.round(s.n * (1 - (1 - THIN) * f)));
        if (s.live) s.live.count = s.mesh.count;
      }
      if (s.plant && s.mesh.visible) {
        const g = d > PLANT_FAR ? s.plant.far : s.plant.near;
        if (s.mesh.geometry !== g) s.mesh.geometry = g;
      }
      if (shadows) s.mesh.castShadow = !s.small && d < 60;
      if (s.rock && s.mesh.visible) this.rock(s.mesh, s.rock, now);
    }
    for (const [inner, room] of Object.entries(INTERIORS)) {
      const meshes = this.meshesOf.get(inner);
      if (!meshes) continue;
      const shell = this.shells.get(room.shell);
      let near = false;
      if (shell) {
        // the camera in the shell's own frame (the inverse of boxesOf's turn)
        const dx = shell.x - cam.x;
        const dz = shell.z - cam.z;
        const c = Math.cos(shell.yaw);
        const s = Math.sin(shell.yaw);
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;
        const ly = cam.y - shell.y;
        const n = room.near;
        near = Math.abs(lx) < room.hx + n && Math.abs(lz) < room.hz + n && ly > room.y0 - n && ly < room.y1 + n;
      }
      for (const m of meshes) m.visible = near;
    }
  }

  // ---------------------------------------------------------------- loading

  /** Terrain first (ready), then the assets nearest `near` (game x, z) first. */
  async load(near: { x: number; z: number }) {
    const get = (f: string) =>
      fetch(`${this.url}/${f}`).then((r) => {
        if (!r.ok) throw new Error(`${f}: ${r.status}`);
        return r;
      });
    // the loader's count of the terrain: each file weighs about its size, and the two big ones count as they come in
    const got = <T,>(p: Promise<T>, weight: number) =>
      p.then((v) => {
        this.counts.files[0] += weight;
        return v;
      });
    const add = (share: number) => (this.counts.files[0] += share * 4);
    // packed first (packed.ts), the plain file where there is no packed copy or the browser cannot open it
    const big = async (f: string) => {
      if (typeof DecompressionStream !== "undefined")
        try {
          const r = await get(f + ".sgz");
          const raw = await counted(new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))), N * N * 4, add);
          if (raw.byteLength === N * N * 4) return unshuffle(raw);
        } catch {
          // fall through to the plain file
        }
      return counted(await get(f), N * N * 4, add);
    };
    const [h, w, tex, laid, splat] = await Promise.all([
      big("terrain_h.f32"),
      big("terrain_w.f32"),
      got(new THREE.TextureLoader().loadAsync(`${this.url}/terrain_albedo.png`), 1),
      got(get("placements.json").then((r) => r.json() as Promise<WorldPlacement[]>), 1.5),
      // without it the ground is only its plain colours
      got(
        loadSplat(`${this.url}/terrain_splat.png`).catch((e) => {
          console.warn("[world] no ground weights", e);
          return null;
        }),
        0.5,
      ),
    ]);
    this.counts.files[0] = this.counts.files[1];
    // painting the ground holds the page for a moment: let the loader say so first
    await new Promise((r) => setTimeout(r, 40));
    if (this.disposed) return;
    this.H = new Float32Array(h);
    this.W = new Float32Array(w);
    // some plain houses have grown a dapur where their plot has room (tumbuh.ts): dry ground near their own level
    const placements = growHouses(laid, this.extra, undefined, (x, z, base) => this.waterLevel(x, z) === null && Math.abs(this.ground(x, z) - base) < 1);
    levelGround({ H: this.H, W: this.W, n: N, step: STEP, half: HALF }, [...placements, ...this.extra], DRY);
    this.water = makeWater(waterData(this.H!, this.W, DRY), N, HALF, this.quality);
    let terrainTexture: THREE.Texture = tex;
    const dry = (x: number, z: number) => this.waterLevel(x, z) === null;
    if (splat) paintRoadLinks(splat, SIZE, dry);
    else {
      const drawn = roadAlbedo(tex.image, SIZE, dry);
      if (drawn) {
        terrainTexture = new THREE.CanvasTexture(drawn);
        tex.dispose();
      }
    }
    terrainTexture.colorSpace = THREE.SRGBColorSpace;
    terrainTexture.anisotropy = 4;
    this.splat = splat;
    this.buildTerrain(terrainTexture);
    this.buildRivers();
    this.ready = true;
    this.growCover();

    const byAsset = new Map<string, WorldPlacement[]>();
    for (const p of [...placements.map(stallTrade), ...this.extra]) {
      if (SKIP.has(p.asset)) continue;
      const list = byAsset.get(p.asset);
      if (list) list.push(p);
      else byAsset.set(p.asset, [p]);
    }
    // nearest first, so the town around the player fills in before the far jungle
    const dist = (list: WorldPlacement[]) => Math.min(...list.map((p) => Math.hypot(-p.x - near.x, p.y - near.z)));
    const names = [...byAsset.keys()].sort((a, b) => dist(byAsset.get(a)!) - dist(byAsset.get(b)!));
    const close = new Set(names.filter((n) => dist(byAsset.get(n)!) < NEAR));
    this.counts.near = [0, close.size];
    this.counts.assets = [0, names.length];
    const loader = new GLTFLoader();
    const solver = makeSolver();
    const one = async (name: string) => {
      try {
        const gltf = await loader.loadAsync(`${this.url}/${name}.glb`);
        if (this.disposed) return;
        const geo = mergeAsset(gltf.scene);
        if (geo) {
          const solid = !SOFT.has(name) && !(name in TRUNK);
          const cells = solid ? await solver.solve(geo.attributes.position.array as Float32Array) : null;
          if (this.disposed) return;
          let foot = name in TRUNK ? TRUNK[name] : 0;
          if (cells) for (let i = 0; i < cells.length; i += 6) foot = Math.max(foot, Math.hypot(Math.abs(cells[i]) + cells[i + 2], Math.abs(cells[i + 1]) + cells[i + 3]));
          this.assets.set(name, { name, cells, foot });
          // plants are drawn leafy (plants.ts); what blocks the way is still the model's own shape
          const plant = isPlant(name) ? makePlant(name, gltf.scene) : null;
          if (plant) {
            geo.dispose();
            this.plantGeos.push(plant.near, plant.far);
          }
          // the parts that move (flags, sails, lamps: motion.ts) are drawn apart from the rest, which keeps one geometry
          const moving = plant ? null : mergeAsset(gltf.scene, true);
          const still = moving ? mergeAsset(gltf.scene, false) : null;
          if (moving && still) geo.dispose();
          this.place(name, plant?.near ?? still ?? geo, byAsset.get(name)!, plant ?? undefined, moving);
        }
      } catch (e) {
        console.warn("[world] could not load", name, e);
      }
      this.counts.assets[0]++;
      if (close.has(name)) this.counts.near[0]++;
    };
    const queue = [...names];
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (queue.length && !this.disposed) await one(queue.shift()!);
      }),
    );
    solver.close();
    this.loaded = true;
  }

  /** grass, leaves and stones round the camera (cover.ts), laid by the ground's weights */
  private growCover() {
    const splat = this.splat;
    if (!splat) return;
    const version = () => this.version;
    this.cover = new GroundCover(
      {
        get version() {
          return version();
        },
        weights: (x, z, out) => weightsAt(splat, (HALF - x) / SIZE, (HALF - z) / SIZE, out),
        height: (x, z) => this.ground(x, z),
        wet: (x, z) => {
          const level = this.waterLevel(x, z);
          return level !== null && level > this.ground(x, z) - 0.05;
        },
        blocked: (x0, z0, x1, z1) => this.footprints(x0, z0, x1, z1),
      },
      COVER[this.quality],
    );
    this.root.add(this.cover.group);
  }

  /**
   * The ground each placed thing takes up: a tree's trunk, or the rectangle round whatever of a building comes down
   * to the ground (its walls or its posts), turned as it stands. Answers for those near the box.
   */
  private footprints(x0: number, z0: number, x1: number, z1: number): ((x: number, z: number) => boolean)[] {
    const out: ((x: number, z: number) => boolean)[] = [];
    const reach = 70;
    for (let bx = Math.floor((x0 - reach) / BUCKET); bx <= Math.floor((x1 + reach) / BUCKET); bx++)
      for (let bz = Math.floor((z0 - reach) / BUCKET); bz <= Math.floor((z1 + reach) / BUCKET); bz++)
        for (const i of this.buckets.get(bx * 100000 + bz) ?? []) {
          const q = this.placed[i];
          const a = this.assets.get(q.p.asset);
          if (!a || a.foot <= 0) continue;
          if (q.x + a.foot < x0 || q.x - a.foot > x1 || q.z + a.foot < z0 || q.z - a.foot > z1) continue;
          if (!a.cells) {
            const r = a.foot;
            out.push((x, z) => (x - q.x) * (x - q.x) + (z - q.z) * (z - q.z) < r * r);
            continue;
          }
          const base = this.baseOf(a);
          if (!base) continue;
          const c = Math.cos(q.yaw);
          const s = Math.sin(q.yaw);
          out.push((x, z) => {
            // the point in the asset's own frame (the inverse of boxesOf's turn)
            const dx = q.x - x;
            const dz = q.z - z;
            const lx = dx * c - dz * s;
            const lz = dx * s + dz * c;
            return lx > base[0] && lx < base[1] && lz > base[2] && lz < base[3];
          });
        }
    return out;
  }

  /** the rectangle (x0, x1, z0, z1 in its own frame) round an asset's solid spans that come near its origin's height */
  private baseOf(a: Asset): number[] | null {
    let base = this.bases.get(a.name);
    if (base === undefined) {
      base = [Infinity, -Infinity, Infinity, -Infinity];
      const cl = a.cells!;
      for (let i = 0; i < cl.length; i += 6) {
        if (cl[i + 4] > 0.6 || cl[i + 5] < 0.15) continue;
        base[0] = Math.min(base[0], cl[i] - cl[i + 2] - 0.15);
        base[1] = Math.max(base[1], cl[i] + cl[i + 2] + 0.15);
        base[2] = Math.min(base[2], cl[i + 1] - cl[i + 3] - 0.15);
        base[3] = Math.max(base[3], cl[i + 1] + cl[i + 3] + 0.15);
      }
      if (base[0] > base[1]) base = null;
      this.bases.set(a.name, base);
    }
    return base;
  }
  private bases = new Map<string, number[] | null>();

  private buildTerrain(tex: THREE.Texture) {
    const H = this.H!;
    if (this.splat) this.groundLook = makeGround({ size: this.quality === "low" ? 256 : 512, splat: { map: this.splat, span: SIZE }, seabed: this.water?.seabed });
    const mat = this.groundLook?.material ?? new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
    if (this.splat) tex.dispose();
    this.terrainMat = mat;

    const side = CH + 1;
    const grid = side * side;
    // edge vertices in a fixed order: north row, south row, west column, east column
    const edgeVert = (k: number, t: number) => (k === 0 ? t : k === 1 ? CH * side + t : k === 2 ? t * side : t * side + CH);
    for (const { s } of LOD) {
      const idx: number[] = [];
      for (let r = 0; r < CH; r += s)
        for (let c = 0; c < CH; c += s) {
          const a = r * side + c;
          const b = a + s;
          const d = a + s * side;
          const e = d + s;
          idx.push(a, d, b, b, d, e);
        }
      for (let k = 0; k < 4; k++)
        for (let t = 0; t < CH; t += s) {
          const v0 = edgeVert(k, t);
          const v1 = edgeVert(k, t + s);
          const s0 = grid + k * side + t;
          const s1 = s0 + s;
          idx.push(v0, s0, v1, v1, s0, s1);
        }
      this.lodIndex.push(new THREE.BufferAttribute(new Uint16Array(idx), 1));
    }
    const at = (r: number, c: number) => H[Math.max(0, Math.min(N - 1, r)) * N + Math.max(0, Math.min(N - 1, c))];
    for (let j = 0; j < NCH; j++)
      for (let i = 0; i < NCH; i++) {
        const n = grid + 4 * side;
        const pos = new Float32Array(n * 3);
        const nor = new Float32Array(n * 3);
        const uv = new Float32Array(n * 2);
        const write = (v: number, r: number, c: number, drop: number) => {
          const h = at(r, c);
          pos.set([-HALF + c * STEP, h - drop, -HALF + r * STEP], v * 3);
          const nx = -(at(r, c + 1) - at(r, c - 1)) / (2 * STEP);
          const nz = -(at(r + 1, c) - at(r - 1, c)) / (2 * STEP);
          const l = Math.hypot(nx, 1, nz);
          nor.set([nx / l, 1 / l, nz / l], v * 3);
          uv.set([c / (N - 1), 1 - r / (N - 1)], v * 2);
        };
        for (let r = 0; r <= CH; r++) for (let c = 0; c <= CH; c++) write(r * side + c, j * CH + r, i * CH + c, 0);
        for (let k = 0; k < 4; k++)
          for (let t = 0; t <= CH; t++) {
            const v = edgeVert(k, t);
            write(grid + k * side + t, j * CH + Math.floor(v / side), i * CH + (v % side), SKIRT);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        g.setIndex(this.lodIndex[LOD.length - 1]);
        g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, mat);
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        this.root.add(mesh);
        // chunk centre, local x = -HALF + (i + 0.5) * 500, local z likewise; game = (-local x, -local z)
        this.chunks.push({ mesh, x: HALF - (i + 0.5) * CH * STEP, z: HALF - (j + 0.5) * CH * STEP, lod: LOD.length - 1 });
      }
  }

  /** River surfaces: one mesh over every grid square whose four corners are wet and above the sea. */
  private buildRivers() {
    const W = this.W!;
    const idx: number[] = [];
    const used = new Map<number, number>();
    const pos: number[] = [];
    // a dry corner takes its neighbours' level and runs on into the bank, so the water's edge is where it meets the
    // ground and not the grid's saw teeth
    const level = (i: number) => {
      if (W[i] > 0.05) return W[i];
      let sum = 0;
      let n = 0;
      for (const d of [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1]) {
        const w = W[i + d];
        if (w > 0.05) {
          sum += w;
          n++;
        }
      }
      return n ? sum / n : 0;
    };
    const vert = (i: number) => {
      let v = used.get(i);
      if (v === undefined) {
        v = pos.length / 3;
        used.set(i, v);
        pos.push(-HALF + (i % N) * STEP, level(i) + 0.04, -HALF + Math.floor(i / N) * STEP);
      }
      return v;
    };
    for (let r = 0; r < N - 1; r++)
      for (let c = 0; c < N - 1; c++) {
        const a = r * N + c;
        const q = [a, a + 1, a + N, a + N + 1];
        if (!q.some((k) => W[k] > 0.05)) continue;
        // not where the bank falls away below the water: it would hang in the air over a drop
        if (q.some((k) => W[k] <= 0.05 && this.H![k] < level(k) - 0.6)) continue;
        const [va, vb, vd, ve] = q.map(vert);
        idx.push(va, vd, vb, vb, vd, ve);
      }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, this.water!.material);
    mesh.receiveShadow = true;
    this.root.add(mesh);
  }

  /** hulls ride the swell: each placement's matrix is laid again with its roll, pitch and heave (the moving parts share them) */
  private rock(mesh: THREE.InstancedMesh, items: WorldPlacement[], now: number) {
    const par = ROCKING[this.nameOf.get(mesh) ?? ""];
    if (!par) return;
    const m4 = this.tmpM;
    const q = this.tmpQ;
    const tilt = this.tmpT;
    const v = this.tmpV;
    items.forEach((p, i) => {
      const r = rockAt(par, now, hash(p.x, p.y));
      v.set(p.x, p.z + r.heave, -p.y);
      q.setFromAxisAngle(this.up, (p.yaw_deg * Math.PI) / 180);
      tilt.setFromEuler(this.tmpE.set(r.pitch, 0, r.roll));
      mesh.setMatrixAt(i, m4.compose(v, q.multiply(tilt), this.one));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  private nameOf = new Map<THREE.InstancedMesh, string>();
  private tmpM = new THREE.Matrix4();
  private tmpQ = new THREE.Quaternion();
  private tmpT = new THREE.Quaternion();
  private tmpV = new THREE.Vector3();
  private tmpE = new THREE.Euler();
  private up = new THREE.Vector3(0, 1, 0);
  private one = new THREE.Vector3(1, 1, 1);

  private place(name: string, geo: THREE.BufferGeometry, list: WorldPlacement[], plant?: Plant, moving?: THREE.BufferGeometry | null) {
    if (plant) this.leafy ??= plantMaterial();
    const squares = new Map<string, WorldPlacement[]>();
    const shell = Object.values(INTERIORS).some(room => room.shell === name);
    for (const p of list) {
      const k = `${Math.floor(p.x / SQUARE)},${Math.floor(p.y / SQUARE)}`;
      const sq = squares.get(k);
      if (sq) sq.push(p);
      else squares.set(k, [p]);
      // for the colliders, in game coordinates
      const g = toGame(p.x, p.y);
      const yaw = (p.yaw_deg * Math.PI) / 180;
      const i = this.placed.push({ p, x: g.x, y: p.z, z: g.z, yaw, boxes: null }) - 1;
      if (shell && !this.shells.has(name)) this.shells.set(name, this.placed[i]);
      const key = Math.floor(g.x / BUCKET) * 100000 + Math.floor(g.z / BUCKET);
      const b = this.buckets.get(key);
      if (b) b.push(i);
      else this.buckets.set(key, [i]);
    }
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const up = new THREE.Vector3(0, 1, 0);
    const tint = new THREE.Color();
    for (const items of squares.values()) {
      // shuffled, so drawing only the first part of a far square thins it evenly
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(hash(items[i].x, items[i].y) * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      const mesh = new THREE.InstancedMesh(geo, plant ? this.leafy! : this.assetMat, items.length);
      let cx = 0;
      let cz = 0;
      items.forEach((p, i) => {
        v.set(p.x, p.z, -p.y);
        q.setFromAxisAngle(up, (p.yaw_deg * Math.PI) / 180);
        mesh.setMatrixAt(i, m4.compose(v, q, one));
        // no two neighbours quite the same green
        if (plant) {
          const a = hash(p.y, p.x);
          const b = 0.86 + hash(p.x + 7, p.y - 3) * 0.26;
          mesh.setColorAt(i, tint.setRGB(b * (0.92 + a * 0.2), b, b * (1.04 - a * 0.14)));
        }
        cx += p.x;
        cz += p.y;
      });
      mesh.computeBoundingSphere();
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.root.add(mesh);
      this.nameOf.set(mesh, name);
      const own = this.meshesOf.get(name);
      if (own) own.push(mesh);
      else this.meshesOf.set(name, [mesh]);
      // the moving parts stand in the same places, so they share the placements and are shown and thinned with them
      let live: THREE.InstancedMesh | undefined;
      if (moving) {
        live = new THREE.InstancedMesh(moving, motionMaterial(), items.length);
        live.instanceMatrix = mesh.instanceMatrix;
        live.computeBoundingSphere();
        live.visible = false;
        this.root.add(live);
        this.meshesOf.get(name)!.push(live);
      }
      const g = toGame(cx / items.length, cz / items.length);
      this.squares.push({ mesh, x: g.x, z: g.z, range: range(name), small: SMALL.has(name), n: items.length, thin: !LANDMARK.has(name) && items.length > 3, plant, live, rock: ROCKING[name] ? items : undefined });
    }
    this.version++;
  }

  dispose() {
    this.disposed = true;
    if (this.art?.url) URL.revokeObjectURL(this.art.url);
    this.art = null;
    this.cover?.dispose();
    this.cover = null;
    const geos = new Set<THREE.BufferGeometry>();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      if (m.material && m.material !== this.assetMat && m.material !== this.terrainMat && m.material !== this.water?.material && m.material !== this.leafy && m.material !== motionMaterial()) (m.material as THREE.Material).dispose();
    });
    this.water?.dispose();
    for (const g of this.plantGeos) geos.add(g);
    for (const g of geos) g.dispose();
    this.leafy?.dispose();
    this.terrainMat?.map?.dispose();
    this.terrainMat?.dispose();
    this.groundLook?.dispose();
    this.assetMat.dispose();
    this.root.removeFromParent();
  }
}
