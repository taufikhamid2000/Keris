// The foliage painted at load: one atlas of leaf sprigs and whole fronds (cut out by alpha) and a tiling bark.
// Plain arithmetic, no canvas, so the tests can run it; plants.ts hangs them on the trees.

/** the atlas is 4 x 4 cells; a frond takes two side by side, running left (stalk) to right (tip) */
export const CELLS = {
  plain: [0, 0, 1],
  forest: [1, 0, 1],
  mango: [2, 0, 1],
  rambutan: [3, 0, 1],
  durian: [0, 1, 1],
  bamboo: [1, 1, 1],
  bakau: [2, 1, 1],
  bush: [3, 1, 1],
  coconut: [0, 2, 2],
  fern: [2, 2, 2],
  banana: [0, 3, 2],
  nipah: [2, 3, 2],
} as const;
export type CellName = keyof typeof CELLS;

type RGB = readonly [number, number, number];

const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

class Cell {
  readonly px: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly rnd: () => number,
  ) {
    this.px = new Uint8ClampedArray(w * h * 4);
  }

  range(a: number, b: number) {
    return a + (b - a) * this.rnd();
  }

  private put(x: number, y: number, c: RGB, k: number) {
    if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return;
    const i = (Math.floor(y) * this.w + Math.floor(x)) * 4;
    this.px[i] = c[0] * k;
    this.px[i + 1] = c[1] * k;
    this.px[i + 2] = c[2] * k;
    this.px[i + 3] = 255;
  }

  /**
   * A leaf from its stalk at (x, y), `len` pixels along `turn`, `wide` across at its broadest: pointed, with a pale
   * midrib and side veins, one half a shade darker, and a dark rim so the leaves stand apart.
   */
  leaf(x: number, y: number, turn: number, len: number, wide: number, col: RGB, bend = 0) {
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const R = Math.ceil(len + wide);
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const u = (i * c + j * s) / len;
        if (u < 0 || u > 1) continue;
        const v = -i * s + j * c - bend * u * u * len;
        const half = (wide / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.05)), 0.8) * (1 - Math.pow(u, 6));
        const a = Math.abs(v);
        if (a > half) continue;
        const rib = a < 0.8 ? 1.3 : (((u * len - a * 1.3) % 7) + 7) % 7 < 1.1 ? 1.12 : 1;
        const edge = half - a < 1.2 ? 0.72 : 1;
        this.put(x + i, y + j, col, (v > 0 ? 1.06 : 0.86) * rib * edge * (0.9 + 0.2 * u) * (0.95 + this.rnd() * 0.1));
      }
  }

  /** a stalk or twig from one point to another */
  line(x0: number, y0: number, x1: number, y1: number, wide: number, col: RGB) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const w = wide * (1 - t * 0.6);
      for (let o = -w / 2; o <= w / 2; o += 0.7) for (let q = 0; q < 2; q++) this.put(x0 + (x1 - x0) * t + o * (q ? 1 : 0), y0 + (y1 - y0) * t + o * (q ? 0 : 1), col, 1 - (o / (w + 1)) * 0.3);
    }
  }

  dot(x: number, y: number, r: number, col: RGB, hairs = 0) {
    for (let k = 0; k < hairs; k++) {
      const a = this.rnd() * Math.PI * 2;
      this.line(x, y, x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.7, 1, [col[0] * 1.1, col[1] * 1.3, col[2]]);
    }
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) this.put(x + i, y + j, col, 1.15 - ((i + j + 2 * r) / (4 * r)) * 0.5);
  }

  /**
   * A round sprig: twigs from the middle, each set with leaves, the deeper ones darker, and gaps between so the sky
   * shows through.
   */
  sprig(greens: readonly RGB[], leaves: number, len: number, wide: number, droop = 0) {
    const cx = this.w / 2;
    const cy = this.h / 2;
    const R = Math.min(cx, cy) - 4;
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + this.range(-0.3, 0.3);
      this.line(cx, cy, cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72, 4, [86, 70, 48]);
    }
    for (let n = 0; n < leaves; n++) {
      const depth = n / leaves; // later ones lie on top
      const a = this.rnd() * Math.PI * 2;
      const l = len * this.range(0.75, 1.2);
      const d = Math.sqrt(this.rnd()) * Math.max(4, R - l * 0.9);
      let turn = a + this.range(-0.9, 0.9);
      if (droop) turn = turn * (1 - droop) + (Math.PI / 2 + this.range(-0.7, 0.7)) * droop;
      const g = greens[Math.floor(this.rnd() * greens.length)];
      const k = 0.58 + 0.55 * depth;
      this.leaf(cx + Math.cos(a) * d, cy + Math.sin(a) * d, turn, Math.min(l, R - d + l * 0.1), wide * this.range(0.8, 1.15), [g[0] * k, g[1] * k, g[2] * k], this.range(-0.12, 0.12));
    }
  }

  /** a feathered frond: a midrib the length of the cell with narrow leaflets raked toward the tip */
  frond(greens: readonly RGB[], pairs: number, wide: number, rake: number, rib: RGB) {
    const mid = this.h / 2;
    for (let k = 0; k < pairs; k++) {
      const t = 0.07 + (k / pairs) * 0.9;
      const x = t * this.w;
      const reach = (this.h / 2 - 5) * Math.pow(Math.sin(Math.PI * (0.12 + t * 0.86)), 0.55);
      for (const side of [-1, 1]) {
        const g = greens[Math.floor(this.rnd() * greens.length)];
        const turn = side * (rake + this.range(-0.09, 0.09));
        this.leaf(x + this.range(-3, 3), mid, turn, Math.min(reach / Math.sin(rake), this.w - x + reach * 0.25), wide * this.range(0.8, 1.15), g, side * this.range(0.02, 0.14));
      }
    }
    this.line(2, mid, this.w - 6, mid, 7, rib);
  }

  /** a banana leaf: one broad blade, ribbed from the middle, torn here and there to the midrib */
  blade(col: RGB) {
    const mid = this.h / 2;
    const tears = Array.from({ length: 9 }, () => ({ x: this.range(0.2, 0.92), side: this.rnd() < 0.5 ? -1 : 1, deep: this.range(0.35, 0.95), gap: this.range(1.5, 5) }));
    for (let x = 1; x < this.w - 1; x++) {
      const u = x / this.w;
      const half = u < 0.08 ? 0 : (this.h / 2 - 4) * Math.pow(Math.sin(Math.PI * Math.min(1, (u - 0.08) * 1.02 + 0.03)), 0.55);
      for (let y = Math.floor(mid - half); y <= mid + half; y++) {
        const v = (y - mid) / (half || 1);
        // the veins and the tears run out from the midrib, leaning toward the tip
        const along = x - Math.abs(y - mid) * 0.38;
        if (tears.some((t) => Math.sign(v) === t.side && Math.abs(v) > 1 - t.deep && Math.abs(along - t.x * this.w) < t.gap * Math.abs(v))) continue;
        const vein = (((along % 9) + 9) % 9) < 1.4 ? 1.14 : 1;
        const rim = Math.abs(v) > 0.93 ? 1.18 : 1;
        this.put(x, y, col, (v > 0 ? 1.04 : 0.9) * vein * rim * (0.88 + 0.24 * u) * (0.96 + this.rnd() * 0.08));
      }
    }
    this.line(2, mid, this.w - 5, mid, 9, [168, 182, 96]);
  }
}

const PAINT: Record<Exclude<CellName, "plain">, (c: Cell) => void> = {
  forest: (c) => c.sprig([[74, 112, 48], [92, 132, 52], [62, 98, 46], [110, 140, 58]], 120, 42, 21),
  mango: (c) => c.sprig([[52, 100, 44], [68, 116, 46], [96, 128, 52], [44, 86, 42]], 105, 58, 16, 0.55),
  rambutan: (c) => c.sprig([[70, 116, 50], [90, 136, 54], [118, 146, 62]], 135, 36, 21),
  durian: (c) => c.sprig([[82, 106, 52], [104, 122, 60], [138, 132, 74], [66, 94, 50]], 125, 46, 14, 0.35),
  bamboo: (c) => c.sprig([[122, 152, 62], [146, 168, 70], [102, 136, 56], [176, 174, 94]], 105, 56, 9, 0.4),
  bakau: (c) => c.sprig([[56, 108, 62], [74, 126, 66], [46, 92, 56]], 140, 32, 23),
  bush: (c) => c.sprig([[78, 124, 46], [104, 146, 54], [62, 104, 42], [128, 156, 66]], 170, 27, 17),
  coconut: (c) => c.frond([[92, 132, 48], [114, 150, 52], [78, 116, 46], [146, 160, 66]], 46, 12, 0.92, [164, 164, 84]),
  fern: (c) => c.frond([[72, 122, 46], [94, 146, 52], [60, 106, 44]], 40, 13, 1.24, [96, 104, 52]),
  banana: (c) => c.blade([104, 150, 56]),
  nipah: (c) => c.frond([[82, 126, 62], [104, 142, 66], [68, 108, 56]], 34, 17, 0.7, [138, 128, 74]),
};

export const ATLAS = 1024;
const CELL = ATLAS / 4;

/** One level of the atlas, RGBA, row 0 first. */
export interface Level {
  data: Uint8Array;
  width: number;
  height: number;
}

/** how much of a cell shows (alpha past half) at a scale of its alpha */
const coverage = (a: Float32Array, k: number) => {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] * k > 127.5) n++;
  return n / a.length;
};

/**
 * The atlas and its smaller copies. Shrinking blurs the leaves' edges away, so each cell's alpha is scaled back up
 * until as much of it shows as at full size (or distant crowns would thin to nothing); and the clear pixels carry the
 * leaves' own colour, so no dark rim bleeds in.
 */
export function paintAtlas(): Level[] {
  const base = new Uint8Array(ATLAS * ATLAS * 4);
  const cells: { x: number; y: number; w: number; cover: number }[] = [];
  (Object.keys(CELLS) as CellName[]).forEach((name, index) => {
    const [cx, cy, span] = CELLS[name];
    const w = CELL * span;
    const cell = new Cell(w, CELL, seeded(811 + index * 613));
    if (name === "plain") cell.px.fill(255);
    else PAINT[name](cell);
    const sum = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < cell.px.length; i += 4)
      if (cell.px[i + 3]) {
        sum[0] += cell.px[i];
        sum[1] += cell.px[i + 1];
        sum[2] += cell.px[i + 2];
        n++;
      }
    const alpha = new Float32Array(w * CELL);
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < w; x++) {
        const from = (y * w + x) * 4;
        const to = ((cy * CELL + y) * ATLAS + cx * CELL + x) * 4;
        const shown = cell.px[from + 3] > 0;
        for (let k = 0; k < 3; k++) base[to + k] = shown ? cell.px[from + k] : sum[k] / (n || 1);
        base[to + 3] = cell.px[from + 3];
        alpha[y * w + x] = cell.px[from + 3];
      }
    cells.push({ x: cx * CELL, y: cy * CELL, w, cover: coverage(alpha, 1) });
  });
  const levels: Level[] = [{ data: base, width: ATLAS, height: ATLAS }];
  let prev = levels[0];
  while (prev.width > 1) {
    const size = prev.width / 2;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        for (let k = 0; k < 4; k++) {
          const p = (y * 2 * prev.width + x * 2) * 4 + k;
          data[(y * size + x) * 4 + k] = (prev.data[p] + prev.data[p + 4] + prev.data[p + prev.width * 4] + prev.data[p + prev.width * 4 + 4] + 2) >> 2;
        }
    prev = { data, width: size, height: size };
    // kept apart from the next level's filtering: the stored copy has its alpha restored, the chain goes on unscaled
    const shown = new Uint8Array(data);
    const scale = size / ATLAS;
    for (const c of cells) {
      const x0 = Math.floor(c.x * scale);
      const y0 = Math.floor(c.y * scale);
      const w = Math.max(1, Math.floor(c.w * scale));
      const h = Math.max(1, Math.floor(CELL * scale));
      if (w < 4) continue;
      const alpha = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) alpha[y * w + x] = data[((y0 + y) * size + x0 + x) * 4 + 3];
      let lo = 0.5;
      let hi = 8;
      for (let i = 0; i < 14; i++) {
        const k = (lo + hi) / 2;
        if (coverage(alpha, k) < c.cover) lo = k;
        else hi = k;
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) shown[((y0 + y) * size + x0 + x) * 4 + 3] = Math.min(255, alpha[y * w + x] * lo);
    }
    levels.push({ data: shown, width: size, height: size });
  }
  return levels;
}

/** a tiling bark: long furrows and flakes, grey, to be tinted */
export function paintBark(w = 128, h = 256): Uint8Array {
  const rnd = seeded(977);
  const field = (cx: number, cy: number) => {
    const g = Array.from({ length: cx * cy }, rnd);
    return (x: number, y: number) => {
      const u = (x / w) * cx;
      const v = (y / h) * cy;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const fx = (u - i) * (u - i) * (3 - 2 * (u - i));
      const fy = (v - j) * (v - j) * (3 - 2 * (v - j));
      const at = (a: number, b: number) => g[(((b % cy) + cy) % cy) * cx + (((a % cx) + cx) % cx)];
      return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
    };
  };
  const furrow = field(16, 5);
  const wander = field(6, 12);
  const flake = field(24, 32);
  const grain = field(64, 128);
  const moss = field(4, 6);
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const f = furrow(x + (wander(x, y) - 0.5) * 14, y);
      const deep = Math.max(0, 1 - Math.abs(f - 0.5) * 7);
      const v = 0.82 + (flake(x, y) - 0.5) * 0.5 + (grain(x, y) - 0.5) * 0.3 - deep * 0.42;
      const green = Math.max(0, moss(x, y) - 0.62) * 1.8;
      const i = (y * w + x) * 4;
      data[i] = Math.max(0, Math.min(255, 200 * v * (1 - green * 0.45)));
      data[i + 1] = Math.max(0, Math.min(255, 200 * v));
      data[i + 2] = Math.max(0, Math.min(255, 196 * v * (1 - green * 0.55)));
      data[i + 3] = 255;
    }
  return data;
}
