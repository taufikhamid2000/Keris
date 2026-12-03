// The ground's surfaces, painted at load: eight tiling layers (colour, with a height in alpha, and the normals that
// height gives), stamped blade by blade, leaf by leaf and stone by stone into arrays that wrap at the edges. Plain
// arithmetic, no canvas, so the tests can run it. ground.ts draws the map with them.

/** the order of the layers, in the textures and in the splat weights */
export const LAYERS = ["sand", "mud", "grass", "jungle", "path", "padi", "rock", "town"] as const;
export type Layer = (typeof LAYERS)[number];

/** metres of ground one repeat of each layer covers */
export const TILE: Record<Layer, number> = { sand: 3.4, mud: 3.8, grass: 3.2, jungle: 4.2, path: 3.6, padi: 4.0, rock: 6.5, town: 4.4 };

/** how strongly each layer's height tilts its normals */
const BUMP: Record<Layer, number> = { sand: 1.1, mud: 2.2, grass: 1.7, jungle: 2.0, path: 1.9, padi: 1.5, rock: 3.2, town: 1.4 };

type RGB = readonly [number, number, number];

/** a tiling field of value noise, 0..1, `cells` lattice cells across */
function noiseField(S: number, cells: number, rnd: () => number): Float32Array {
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const out = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const cy = (y / S) * cells;
    const y0 = Math.floor(cy);
    let fy = cy - y0;
    fy = fy * fy * (3 - 2 * fy);
    const r0 = (y0 % cells) * cells;
    const r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < S; x++) {
      const cx = (x / S) * cells;
      const x0 = Math.floor(cx);
      let fx = cx - x0;
      fx = fx * fx * (3 - 2 * fx);
      const a = x0 % cells;
      const b = (x0 + 1) % cells;
      out[y * S + x] = (g[r0 + a] * (1 - fx) + g[r0 + b] * fx) * (1 - fy) + (g[r1 + a] * (1 - fx) + g[r1 + b] * fx) * fy;
    }
  }
  return out;
}

/** octaves of it, each twice as fine and half as strong, 0..1 */
function fbm(S: number, cells: number, octaves: number, rnd: () => number): Float32Array {
  const out = new Float32Array(S * S);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = noiseField(S, Math.min(S, cells << o), rnd);
    for (let i = 0; i < out.length; i++) out[i] += amp * n[i];
    total += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

class Canvas {
  readonly rgb: Float32Array;
  readonly h: Float32Array;
  /** pixels in a metre */
  readonly ppm: number;
  private seed: number;

  constructor(
    readonly S: number,
    tile: number,
    seed: number,
  ) {
    this.rgb = new Float32Array(S * S * 3);
    this.h = new Float32Array(S * S);
    this.ppm = S / tile;
    this.seed = seed;
  }

  rnd = () => (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
  range(a: number, b: number) {
    return a + (b - a) * this.rnd();
  }
  pick(list: readonly RGB[]): RGB {
    return list[Math.floor(this.rnd() * list.length)];
  }

  /** the bed: a blend of two colours by broad noise, speckled, with a low rolling height */
  base(a: RGB, b: RGB, cells: number, speckle: number, h0: number, h1: number) {
    const S = this.S;
    const n = fbm(S, cells, 4, this.rnd);
    const f = fbm(S, cells * 12, 2, this.rnd);
    for (let i = 0; i < S * S; i++) {
      const t = smooth(0.3, 0.7, n[i]);
      const k = 1 + (f[i] - 0.5) * speckle + (this.rnd() - 0.5) * speckle * 0.7;
      for (let c = 0; c < 3; c++) this.rgb[i * 3 + c] = (a[c] + (b[c] - a[c]) * t) * k;
      this.h[i] = h0 + (h1 - h0) * clamp01(n[i] * 0.7 + f[i] * 0.3);
    }
  }

  private put(x: number, y: number, col: RGB, k: number, height: number, alpha: number) {
    const S = this.S;
    const i = (((y % S) + S) % S) * S + (((x % S) + S) % S);
    if (height < this.h[i]) return;
    for (let c = 0; c < 3; c++) this.rgb[i * 3 + c] += (col[c] * k - this.rgb[i * 3 + c]) * alpha;
    this.h[i] += (height - this.h[i]) * alpha;
  }

  /**
   * A rounded thing lying on the ground: an ellipse (metres), turned, domed from `lo` at its rim to `hi` at its
   * middle, lit a little on top. Anything already higher stays above it. A `shadow` first darkens the ground under it.
   */
  stone(x: number, y: number, rx: number, ry: number, turn: number, col: RGB, lo: number, hi: number, rough = 0.12, shadow = 0.35) {
    const S = this.S;
    const px = x * S;
    const py = y * S;
    const a = Math.max(0.8, rx * this.ppm);
    const b = Math.max(0.8, ry * this.ppm);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const R = Math.ceil(Math.max(a, b) * 1.45) + 1;
    for (let pass = shadow > 0 ? 0 : 1; pass < 2; pass++)
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++) {
          const gx = Math.floor(px) + i;
          const gy = Math.floor(py) + j;
          const dx = gx - px - (pass ? 0 : a * 0.28);
          const dy = gy - py - (pass ? 0 : b * 0.28);
          const u = (dx * c + dy * s) / (a * (pass ? 1 : 1.2));
          const v = (-dx * s + dy * c) / (b * (pass ? 1 : 1.2));
          const d = u * u + v * v;
          if (d > 1) continue;
          if (pass === 0) {
            const k = (((gy % S) + S) % S) * S + (((gx % S) + S) % S);
            if (this.h[k] < lo) for (let n = 0; n < 3; n++) this.rgb[k * 3 + n] *= 1 - shadow * (1 - d);
            continue;
          }
          const dome = Math.sqrt(1 - d);
          const lit = 0.82 + 0.3 * dome - 0.06 * (u + v) + (this.rnd() - 0.5) * rough;
          this.put(gx, gy, col, lit, lo + (hi - lo) * dome, d > 0.8 ? 0.75 : 1);
        }
  }

  /** a blade or twig: a tapering, slightly bent stroke from (x, y), `len` metres along `turn`, `wide` at its root */
  blade(x: number, y: number, turn: number, len: number, wide: number, bend: number, root: RGB, tip: RGB, h0: number, h1: number) {
    const S = this.S;
    const L = len * this.ppm;
    const steps = Math.max(2, Math.ceil(L * 1.4));
    let px = x * S;
    let py = y * S;
    let dir = turn;
    const col: [number, number, number] = [0, 0, 0];
    for (let n = 0; n < steps; n++) {
      const t = n / (steps - 1);
      const w = Math.max(0.5, wide * this.ppm * (1 - t * 0.85));
      const nx = -Math.sin(dir);
      const ny = Math.cos(dir);
      for (let c = 0; c < 3; c++) col[c] = root[c] + (tip[c] - root[c]) * t;
      const half = w / 2;
      for (let o = -half; o <= half; o += 0.8) {
        const side = 1 - (o / (half + 0.5)) * 0.18;
        this.put(Math.round(px + nx * o), Math.round(py + ny * o), col, side, h0 + (h1 - h0) * t, 0.92);
      }
      px += (Math.cos(dir) * L) / steps;
      py += (Math.sin(dir) * L) / steps;
      dir += bend / steps;
    }
  }

  /** a fallen leaf: a pointed oval with its midrib */
  leaf(x: number, y: number, turn: number, len: number, col: RGB, h: number) {
    const S = this.S;
    const a = Math.max(1.5, (len / 2) * this.ppm);
    const b = a * this.range(0.34, 0.55);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const px = x * S;
    const py = y * S;
    const R = Math.ceil(a) + 2;
    for (let pass = 0; pass < 2; pass++)
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++) {
          const gx = Math.floor(px) + i;
          const gy = Math.floor(py) + j;
          const dx = gx - px - (pass ? 0 : 1.6);
          const dy = gy - py - (pass ? 0 : 1.6);
          const u = (dx * c + dy * s) / a;
          const v = (-dx * s + dy * c) / b;
          // pointed at both ends: the width falls off as the square of the way along
          const edge = 1 - u * u;
          if (edge <= 0 || Math.abs(v) > edge) continue;
          if (pass === 0) {
            const k = (((gy % S) + S) % S) * S + (((gx % S) + S) % S);
            if (this.h[k] < h) for (let n = 0; n < 3; n++) this.rgb[k * 3 + n] *= 0.72;
            continue;
          }
          const rib = Math.abs(v) * b < 0.7 ? 1.22 : 1;
          const lit = rib * (0.92 + 0.18 * (v / (edge + 0.001)) * 0.5 + (this.rnd() - 0.5) * 0.1);
          this.put(gx, gy, col, lit, h + 0.06 * Math.abs(v), 1);
        }
  }

  /** dark lines wandering across: cracks in rock and dried mud */
  cracks(count: number, len: number, depth: number, dark: number) {
    const S = this.S;
    for (let n = 0; n < count; n++) {
      let x = this.rnd() * S;
      let y = this.rnd() * S;
      let dir = this.rnd() * Math.PI * 2;
      const steps = Math.ceil(len * this.ppm * this.range(0.4, 1));
      for (let k = 0; k < steps; k++) {
        dir += (this.rnd() - 0.5) * 0.7;
        x += Math.cos(dir);
        y += Math.sin(dir);
        for (let o = 0; o < 2; o++) {
          const i = ((((Math.floor(y) + o) % S) + S) % S) * S + (((Math.floor(x) % S) + S) % S);
          const f = o ? 0.5 : 1;
          this.h[i] = Math.max(0, this.h[i] - depth * f);
          for (let c = 0; c < 3; c++) this.rgb[i * 3 + c] *= 1 - dark * f;
        }
      }
    }
  }
}

const TAU = Math.PI * 2;

const PAINT: Record<Layer, (c: Canvas, area: number) => void> = {
  sand(c, area) {
    c.base([203, 183, 142], [184, 162, 122], 4, 0.16, 0.25, 0.45);
    // wind ripples
    const S = c.S;
    const warp = fbm(S, 3, 3, c.rnd);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const r = Math.sin(((y + warp[i] * S * 0.35) / S) * TAU * 14);
        c.h[i] += 0.09 * r;
        for (let k = 0; k < 3; k++) c.rgb[i * 3 + k] *= 1 + 0.045 * r;
      }
    for (let n = 0; n < area * 55; n++) c.stone(c.rnd(), c.rnd(), c.range(0.006, 0.016), c.range(0.004, 0.012), c.rnd() * TAU, c.pick([[226, 215, 190], [150, 130, 100], [215, 196, 170], [120, 105, 86]]), 0.4, 0.62, 0.1, 0.2);
    for (let n = 0; n < area * 1.6; n++) c.stone(c.rnd(), c.rnd(), c.range(0.018, 0.034), c.range(0.012, 0.022), c.rnd() * TAU, c.pick([[236, 228, 210], [214, 188, 166]]), 0.55, 0.8);
    for (let n = 0; n < area * 1.4; n++) c.blade(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.08, 0.3), 0.012, c.range(-1, 1), [112, 90, 66], [134, 112, 84], 0.55, 0.6);
  },
  mud(c, area) {
    c.base([92, 72, 52], [68, 53, 39], 5, 0.18, 0.12, 0.55);
    for (let n = 0; n < area * 34; n++) c.stone(c.rnd(), c.rnd(), c.range(0.04, 0.17), c.range(0.016, 0.055), c.range(-0.9, 0.9), c.pick([[88, 69, 49], [76, 59, 43], [92, 73, 53]]), 0.2, c.range(0.35, 0.66), 0.22, 0.1);
    c.cracks(Math.round(area * 4), 0.7, 0.22, 0.3);
    for (let n = 0; n < area * 5; n++) c.blade(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.06, 0.22), 0.012, c.range(-1.4, 1.4), [60, 50, 32], [110, 98, 60], 0.45, 0.55);
    for (let n = 0; n < area * 5; n++) c.stone(c.rnd(), c.rnd(), c.range(0.008, 0.018), c.range(0.006, 0.012), c.rnd() * TAU, [128, 114, 94], 0.45, 0.65);
  },
  grass(c, area) {
    c.base([74, 86, 38], [104, 92, 52], 5, 0.3, 0.05, 0.3);
    const greens: RGB[] = [[88, 122, 40], [104, 138, 46], [76, 108, 36], [122, 146, 56], [96, 128, 52]];
    // tufts of blades fanning from a root, short ones first
    for (let n = 0; n < area * 75; n++) {
      const x = c.rnd();
      const y = c.rnd();
      const g = c.pick(greens);
      const dry = c.rnd() < 0.12;
      const root: RGB = dry ? [132, 116, 62] : [g[0] * 0.68, g[1] * 0.68, g[2] * 0.68];
      const tip: RGB = dry ? [188, 170, 104] : [g[0] * 1.3, g[1] * 1.22, g[2] * 1.15];
      const top = c.range(0.45, 0.95);
      const spread = c.rnd() * TAU;
      for (let k = 0; k < 6; k++) c.blade(x + c.range(-0.006, 0.006), y + c.range(-0.006, 0.006), spread + (k / 6) * TAU + c.range(-0.5, 0.5), c.range(0.05, 0.14), c.range(0.012, 0.02), c.range(-1.2, 1.2), root, tip, 0.2, top);
    }
    // creeping broad-leaved weeds among it
    for (let n = 0; n < area * 2.2; n++) {
      const x = c.rnd();
      const y = c.rnd();
      for (let k = 0; k < 7; k++) c.leaf(x + c.range(-0.02, 0.02), y + c.range(-0.02, 0.02), c.rnd() * TAU, c.range(0.035, 0.065), c.pick([[82, 128, 48], [104, 146, 58]]), 0.75);
    }
    for (let n = 0; n < area * 4; n++) c.stone(c.rnd(), c.rnd(), 0.009, 0.009, 0, c.pick([[226, 220, 150], [224, 224, 214]]), 0.85, 0.95, 0.05, 0);
  },
  jungle(c, area) {
    c.base([62, 48, 31], [44, 42, 25], 5, 0.35, 0.05, 0.3);
    // moss, then the litter, layer on layer, the freshest on top
    for (let n = 0; n < area * 16; n++) c.stone(c.rnd(), c.rnd(), c.range(0.04, 0.14), c.range(0.025, 0.08), c.rnd() * TAU, c.pick([[60, 76, 32], [52, 74, 30], [72, 92, 38]]), 0.15, 0.32, 0.7, 0);
    const old: RGB[] = [[92, 66, 40], [104, 78, 46], [78, 56, 36], [116, 92, 56]];
    const fresh: RGB[] = [[142, 100, 50], [160, 120, 58], [112, 106, 46], [76, 100, 40], [126, 84, 44], [170, 142, 82]];
    for (let n = 0; n < area * 34; n++) c.leaf(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.08, 0.19), c.pick(old), c.range(0.3, 0.52));
    for (let n = 0; n < area * 4; n++) c.blade(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.15, 0.55), 0.018, c.range(-0.8, 0.8), [66, 48, 32], [92, 72, 50], 0.55, 0.6);
    for (let n = 0; n < area * 13; n++) c.leaf(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.09, 0.22), c.pick(fresh), c.range(0.6, 0.85));
    for (let n = 0; n < area * 2; n++) {
      const x = c.rnd();
      const y = c.rnd();
      for (let k = 0; k < 5; k++) c.leaf(x + c.range(-0.03, 0.03), y + c.range(-0.03, 0.03), c.rnd() * TAU, c.range(0.06, 0.1), [70, 112, 42], 0.9);
    }
  },
  path(c, area) {
    // Melaka's red laterite, trodden hard
    c.base([166, 118, 82], [140, 100, 72], 4, 0.2, 0.3, 0.5);
    for (let n = 0; n < area * 90; n++) c.stone(c.rnd(), c.rnd(), c.range(0.006, 0.015), c.range(0.005, 0.012), c.rnd() * TAU, c.pick([[180, 136, 100], [126, 84, 62], [168, 144, 122], [112, 82, 64]]), 0.42, 0.58, 0.12, 0.22);
    for (let n = 0; n < area * 5; n++) c.stone(c.rnd(), c.rnd(), c.range(0.018, 0.05), c.range(0.012, 0.032), c.rnd() * TAU, c.pick([[148, 110, 86], [130, 100, 82], [164, 124, 96]]), 0.5, c.range(0.65, 0.85), 0.34, 0.3);
    c.cracks(Math.round(area * 0.9), 0.5, 0.12, 0.16);
    for (let n = 0; n < area * 3; n++) c.blade(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.03, 0.1), 0.01, c.range(-1, 1), [150, 128, 74], [180, 164, 104], 0.55, 0.65);
  },
  padi(c, area) {
    c.base([86, 76, 46], [66, 70, 40], 4, 0.2, 0.1, 0.35);
    // seedlings in their rows, standing in the wet
    const rows = 16;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < rows; j++) {
        const x = (i + 0.5) / rows + c.range(-0.007, 0.007);
        const y = (j + 0.5) / rows + c.range(-0.007, 0.007);
        for (let k = 0; k < 9; k++) c.blade(x, y, c.rnd() * TAU, c.range(0.05, 0.12), 0.016, c.range(-1, 1), [92, 118, 40], c.pick([[168, 190, 72], [188, 196, 84], [140, 176, 62]]), 0.4, c.range(0.6, 0.95));
      }
    for (let n = 0; n < area * 6; n++) c.blade(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.08, 0.2), 0.012, c.range(-0.6, 0.6), [140, 122, 68], [172, 154, 90], 0.36, 0.42);
  },
  rock(c, area) {
    c.base([124, 119, 108], [92, 90, 82], 3, 0.24, 0.2, 0.7);
    for (let n = 0; n < area * 2.4; n++) c.stone(c.rnd(), c.rnd(), c.range(0.12, 0.55), c.range(0.08, 0.32), c.range(-0.35, 0.35), c.pick([[130, 124, 112], [110, 106, 96], [142, 132, 118]]), 0.35, c.range(0.6, 0.95), 0.26, 0.45);
    c.cracks(Math.round(area * 1.3), 1.6, 0.35, 0.34);
    for (let n = 0; n < area * 12; n++) c.stone(c.rnd(), c.rnd(), c.range(0.015, 0.07), c.range(0.012, 0.05), c.rnd() * TAU, c.pick([[168, 170, 140], [112, 126, 70], [188, 184, 170]]), 0.4, 0.5, 0.5, 0);
  },
  town(c, area) {
    c.base([158, 126, 92], [134, 108, 80], 4, 0.18, 0.32, 0.5);
    for (let n = 0; n < area * 55; n++) c.stone(c.rnd(), c.rnd(), c.range(0.006, 0.014), c.range(0.005, 0.01), c.rnd() * TAU, c.pick([[170, 142, 108], [118, 96, 72], [182, 168, 146]]), 0.45, 0.58, 0.1, 0.2);
    for (let n = 0; n < area * 1.4; n++) c.stone(c.rnd(), c.rnd(), c.range(0.02, 0.05), c.range(0.015, 0.035), c.rnd() * TAU, [146, 130, 112], 0.52, 0.8);
    // straw, husks and the odd leaf trodden in
    for (let n = 0; n < area * 14; n++) c.blade(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.04, 0.14), 0.009, c.range(-0.7, 0.7), [178, 152, 98], [204, 182, 126], 0.55, 0.6);
    for (let n = 0; n < area * 1.8; n++) c.leaf(c.rnd(), c.rnd(), c.rnd() * TAU, c.range(0.07, 0.13), c.pick([[138, 110, 62], [112, 114, 56]]), 0.62);
  },
};

export interface Painted {
  size: number;
  /** LAYERS.length squares one after another: sRGB colour, height in alpha */
  colour: Uint8Array;
  /** the same layout: the surface normal's x and y (down the texture's u and v) about 128 */
  normal: Uint8Array;
  /** each layer's average colour, sRGB 0..255 */
  mean: Record<Layer, [number, number, number]>;
}

export function paintLayer(layer: Layer, size: number): { colour: Uint8Array; normal: Uint8Array; mean: [number, number, number] } {
  const c = new Canvas(size, TILE[layer], 1511 + LAYERS.indexOf(layer) * 7919);
  PAINT[layer](c, TILE[layer] * TILE[layer]);
  const colour = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const sum = [0, 0, 0];
  const byte = (v: number) => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));
  // height differences are per pixel: scaled so a layer looks the same however finely it is painted
  const k = (BUMP[layer] * size) / 256;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      for (let n = 0; n < 3; n++) {
        const v = byte(c.rgb[i * 3 + n]);
        colour[i * 4 + n] = v;
        sum[n] += v;
      }
      colour[i * 4 + 3] = byte(c.h[i] * 255);
      const dx = (c.h[y * size + ((x + 1) % size)] - c.h[y * size + ((x + size - 1) % size)]) * k;
      const dy = (c.h[((y + 1) % size) * size + x] - c.h[((y + size - 1) % size) * size + x]) * k;
      const l = Math.hypot(dx, dy, 1);
      normal.set([byte(128 - (dx / l) * 127), byte(128 - (dy / l) * 127), byte(128 + 127 / l), 255], i * 4);
    }
  const n = size * size;
  return { colour, normal, mean: [sum[0] / n, sum[1] / n, sum[2] / n] };
}

export function paintGround(size: number): Painted {
  const bytes = size * size * 4;
  const colour = new Uint8Array(bytes * LAYERS.length);
  const normal = new Uint8Array(bytes * LAYERS.length);
  const mean = {} as Painted["mean"];
  LAYERS.forEach((l, i) => {
    const p = paintLayer(l, size);
    colour.set(p.colour, i * bytes);
    normal.set(p.normal, i * bytes);
    mean[l] = p.mean;
  });
  return { size, colour, normal, mean };
}
