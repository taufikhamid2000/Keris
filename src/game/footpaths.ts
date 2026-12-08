// Jalan kaki: the ways on foot to one spot (the foot of a hall's steps) from all round it. A half-metre grid over the
// ground there marks where a person can stand: nothing solid between the knee and the head, dry, and not hard against
// a wall. A search out from the spot gives every such square its distance on foot, so anyone on the grid can be shown
// the way in, and the way out to anywhere on it is the same way turned round. The ways come out as straight legs from
// corner to corner. Laid all at once, or a slice at a time over a few frames (more). Pure (no three.js).
import type { Box, Vec2 } from "./logic";

export const PATHS = {
  /** a square of the grid, metres */
  cell: 0.5,
  /** the grid reaches this far either way from its spot */
  half: 56,
  /** what is solid between these heights over the ground is in the way (stilts, walls, a low floor; not a high floor, a step or a sill) */
  knee: 0.3,
  head: 1.8,
  /** the most the ground may rise or fall from one square to the next */
  climb: 0.35,
  /** someone this near the grid's open squares can be shown the way from where they stand */
  snap: 1.6,
};

/** what the ground is like under the grid */
export interface PathGround {
  ground(x: number, z: number): number;
  dry(x: number, z: number): boolean;
}

/** a step to each of the eight squares round one: side steps cost 2, corner steps 3 (about √2 as much) */
const STEPS: [number, number, number][] = [
  [1, 0, 2],
  [-1, 0, 2],
  [0, 1, 2],
  [0, -1, 2],
  [1, 1, 3],
  [1, -1, 3],
  [-1, 1, 3],
  [-1, -1, 3],
];

export class FootPaths {
  /** squares a side, and the grid's corner (its least x and z) */
  readonly n: number;
  readonly x0: number;
  readonly z0: number;
  /** the spot every way leads to */
  readonly at: Vec2;
  /** how many squares the ways reach */
  reached = 0;
  /** 1: open ground a person can stand on, clear of walls */
  private ok: Uint8Array;
  /** 1: not to be stood on (something solid stands there, or it is water) */
  private block: Uint8Array;
  /** 1: something solid stands there (that hides what is behind it, as water does not) */
  private solid: Uint8Array;
  /** the ground's height at each square's middle */
  private g: Float32Array;
  /** the cost on foot from each square to the spot (STEPS), -1 where no way reaches */
  private d: Int32Array;
  /** the laying still to do */
  private job: Generator<void, void> | null;

  /** Laid now, or with `later` a slice at a time by more() (nothing else may be asked of it until it is done). */
  constructor(boxes: readonly Box[], at: Vec2, w: PathGround, half = PATHS.half, later = false) {
    const C = PATHS.cell;
    const n = Math.max(3, Math.round((2 * half) / C));
    this.n = n;
    this.x0 = at.x - (n * C) / 2;
    this.z0 = at.z - (n * C) / 2;
    this.at = { x: at.x, z: at.z };
    const N = n * n;
    this.g = new Float32Array(N);
    this.block = new Uint8Array(N);
    this.solid = new Uint8Array(N);
    this.ok = new Uint8Array(N);
    this.d = new Int32Array(N).fill(-1);
    this.job = this.lay(boxes, w);
    if (!later) this.finish();
  }

  /** all laid */
  get done(): boolean {
    return !this.job;
  }

  /** Lay on until the clock (performance.now()) reads `until`; true once all is laid. */
  more(until: number): boolean {
    while (this.job) {
      if (this.job.next().done) this.job = null;
      else if (performance.now() >= until) break;
    }
    return !this.job;
  }

  /** Lay the rest now. */
  finish() {
    while (this.job) if (this.job.next().done) this.job = null;
  }

  /** the laying, in slices of well under a millisecond */
  private *lay(boxes: readonly Box[], w: PathGround): Generator<void, void> {
    const C = PATHS.cell;
    const n = this.n;
    const { g, block, solid, ok, d } = this;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = this.x0 + (i + 0.5) * C;
        const z = this.z0 + (j + 0.5) * C;
        const k = j * n + i;
        g[k] = w.ground(x, z);
        if (!w.dry(x, z)) block[k] = 1;
      }
      if (j % 12 === 11) yield;
    }
    // what stands on each square, measured from the ground under its middle
    let count = 0;
    for (const b of boxes) {
      if (++count % 1500 === 0) yield;
      const i0 = Math.max(0, Math.floor((b.minX - this.x0) / C));
      const i1 = Math.min(n - 1, Math.floor((b.maxX - this.x0) / C));
      const j0 = Math.max(0, Math.floor((b.minZ - this.z0) / C));
      const j1 = Math.min(n - 1, Math.floor((b.maxZ - this.z0) / C));
      if (i0 > i1 || j0 > j1) continue;
      const gc = g[((j0 + j1) >> 1) * n + ((i0 + i1) >> 1)];
      if (!(b.minY < gc + PATHS.head && b.maxY > gc + PATHS.knee)) continue;
      for (let j = j0; j <= j1; j++) {
        block.fill(1, j * n + i0, j * n + i1 + 1);
        solid.fill(1, j * n + i0, j * n + i1 + 1);
      }
    }
    yield;
    // open only with nothing in the way on it or any square round it, so a walker keeps half a metre off a wall
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        if (block[k - n - 1] || block[k - n] || block[k - n + 1] || block[k - 1] || block[k] || block[k + 1] || block[k + n - 1] || block[k + n] || block[k + n + 1]) continue;
        ok[k] = 1;
      }
      if (j % 24 === 23) yield;
    }
    // the spot itself is always stood on (it is at the foot of steps, and the steps are solid), and so is what is
    // round it unless something stands there
    const si = Math.min(n - 2, Math.max(1, Math.floor((this.at.x - this.x0) / C)));
    const sj = Math.min(n - 2, Math.max(1, Math.floor((this.at.z - this.z0) / C)));
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const k = (sj + dj) * n + si + di;
        if (!block[k] || (!di && !dj)) ok[k] = 1;
      }
    yield;
    // out from the spot, cheapest first (Dial's buckets: no step costs more than 3)
    const s = sj * n + si;
    d[s] = 0;
    const buckets: number[][] = [[s], [], [], []];
    let left = 1;
    let reached = 0;
    for (let cost = 0; left > 0; cost++) {
      const list = buckets[cost & 3];
      for (let t = 0; t < list.length; t++) {
        const k = list[t];
        left--;
        if (d[k] !== cost) continue; // reached more cheaply since
        if (++reached % 3000 === 0) yield;
        const i = k % n;
        const j = (k - i) / n;
        for (const [di, dj, c] of STEPS) {
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue;
          const nk = nj * n + ni;
          if (!this.canStep(k, nk, di, dj)) continue;
          const nd = cost + c;
          if (d[nk] >= 0 && d[nk] <= nd) continue;
          d[nk] = nd;
          buckets[nd & 3].push(nk);
          left++;
        }
      }
      list.length = 0;
    }
    this.reached = reached;
  }

  /** from square k to its neighbour nk (di, dj over): both open, no corner cut, not too steep */
  private canStep(k: number, nk: number, di: number, dj: number): boolean {
    const ok = this.ok;
    if (!ok[nk] || !ok[k]) return false;
    const diag = di !== 0 && dj !== 0;
    if (diag && (!ok[k + di] || !ok[k + dj * this.n])) return false;
    return Math.abs(this.g[nk] - this.g[k]) <= PATHS.climb * (diag ? 1.5 : 1);
  }

  private cellOf(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / PATHS.cell);
    const j = Math.floor((z - this.z0) / PATHS.cell);
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i;
  }

  private mid(k: number): Vec2 {
    const i = k % this.n;
    return { x: this.x0 + (i + 0.5) * PATHS.cell, z: this.z0 + ((k - i) / this.n + 0.5) * PATHS.cell };
  }

  /** the reached square at (x, z), or the nearest one within PATHS.snap, or -1 */
  private near(x: number, z: number): number {
    const k = this.cellOf(x, z);
    if (k >= 0 && this.d[k] >= 0) return k;
    const C = PATHS.cell;
    const r = Math.ceil(PATHS.snap / C);
    const ci = Math.floor((x - this.x0) / C);
    const cj = Math.floor((z - this.z0) / C);
    let best = -1;
    let bd = PATHS.snap;
    for (let dj = -r; dj <= r; dj++)
      for (let di = -r; di <= r; di++) {
        const i = ci + di;
        const j = cj + dj;
        if (i < 0 || j < 0 || i >= this.n || j >= this.n) continue;
        const nk = j * this.n + i;
        if (this.d[nk] < 0) continue;
        const m = this.mid(nk);
        const e = Math.hypot(m.x - x, m.z - z);
        if (e < bd) {
          bd = e;
          best = nk;
        }
      }
    return best;
  }

  /** metres on foot from (x, z) to the spot, or Infinity where no way reaches */
  far(x: number, z: number): number {
    const k = this.near(x, z);
    if (k < 0) return Infinity;
    const m = this.mid(k);
    return (this.d[k] / 2) * PATHS.cell + Math.hypot(m.x - x, m.z - z);
  }

  /** a straight walk from a to b over open, gentle ground only (all of it on the grid) */
  clearLine(a: Vec2, b: Vec2): boolean {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.max(1, Math.ceil(len / (PATHS.cell / 2)));
    let prev = this.cellOf(a.x, a.z);
    for (let s = 1; s <= steps; s++) {
      const k = this.cellOf(a.x + ((b.x - a.x) * s) / steps, a.z + ((b.z - a.z) * s) / steps);
      if (k < 0 || !this.ok[k]) return false;
      if (k !== prev && prev >= 0 && Math.abs(this.g[k] - this.g[prev]) > PATHS.climb * 1.5) return false;
      prev = k;
    }
    return true;
  }

  /** The way from (x, z) to the spot: corners to walk to in turn, the first (x, z) itself and the last the spot. */
  wayFrom(x: number, z: number): Vec2[] | null {
    let k = this.near(x, z);
    if (k < 0) return null;
    const d = this.d;
    const n = this.n;
    // downhill on the cost, each step to the cheapest neighbour that can be stepped to
    const cells = [k];
    while (d[k] > 0) {
      const i = k % n;
      const j = (k - i) / n;
      let best = -1;
      let bd = d[k];
      for (const [di, dj] of STEPS) {
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue;
        const nk = nj * n + ni;
        if (d[nk] < 0 || d[nk] >= bd || !this.canStep(k, nk, di, dj)) continue;
        bd = d[nk];
        best = nk;
      }
      if (best < 0) break;
      k = best;
      cells.push(k);
    }
    // pulled taut: from each corner straight on to the farthest square still in plain sight
    const start = { x, z };
    const out: Vec2[] = [start];
    let from: Vec2 = start;
    const k0 = this.cellOf(x, z);
    if (k0 !== cells[0] || !this.ok[cells[0]]) {
      from = this.mid(cells[0]);
      out.push(from);
    }
    let seen = 0;
    for (let t = 1; t < cells.length; t++) {
      if (this.clearLine(from, this.mid(cells[t]))) {
        seen = t;
        continue;
      }
      from = this.mid(cells[Math.max(seen, t - 1)]);
      out.push(from);
      seen = t;
    }
    if (Math.hypot(out[out.length - 1].x - this.at.x, out[out.length - 1].z - this.at.z) > 0.01) out.push({ ...this.at });
    return out;
  }

  /** The way from the spot to (x, z): the way from there, turned round. */
  wayTo(x: number, z: number): Vec2[] | null {
    const w = this.wayFrom(x, z);
    return w ? w.reverse() : null;
  }

  /**
   * Someone at b is in sight from a: of three lines from a to b a person's width apart, one at least has nothing
   * solid on it (as far as the grid goes). So a wall or a house hides them, and a post or a trunk does not.
   */
  seen(a: Vec2, b: Vec2): boolean {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 1) return true;
    const nx = -(b.z - a.z) / len;
    const nz = (b.x - a.x) / len;
    for (const o of [0, -0.75, 0.75]) if (this.open(a.x + nx * o, a.z + nz * o, b.x + nx * o, b.z + nz * o)) return true;
    return false;
  }

  /** nothing solid on the line, its first and last half metre aside */
  private open(ax: number, az: number, bx: number, bz: number): boolean {
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(len / (PATHS.cell / 2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      if (t * len < 0.5 || (1 - t) * len < 0.5) continue;
      const k = this.cellOf(ax + (bx - ax) * t, az + (bz - az) * t);
      if (k >= 0 && this.solid[k]) return false;
    }
    return true;
  }

  /** A square the ways reach, between lo and hi metres on foot from the spot, that `take` takes (tried at random). */
  spot(lo: number, hi: number, rand: () => number, take: (x: number, z: number) => boolean = () => true): Vec2 | null {
    for (let t = 0; t < 400; t++) {
      const k = Math.floor(rand() * this.n * this.n);
      if (this.d[k] < 0) continue;
      const m = (this.d[k] / 2) * PATHS.cell;
      if (m < lo || m > hi) continue;
      const p = this.mid(k);
      if (take(p.x, p.z)) return p;
    }
    return null;
  }
}
