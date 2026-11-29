// Jalan ke tanda: the open map's route planner, for the map's destination marker and the horse that rides there.
//
// A* (Dijkstra steered by the straight-line distance still to go) over a CELL-metre grid of the whole map. Every
// cell is either passable (dry or a bridge deck, not too steep, no building on it) or not; a step along a road costs
// ROAD_COST, anything else OFF_COST, so the route keeps to the roads the way a rider would and leaves them where a
// short cut across open ground pays. The cell path is then pulled taut: straight runs replace the grid's zigzags,
// but never between road and open ground, so a route that follows a road keeps following it.
import type { Vec2 } from "./logic";
import type { Road } from "./roads";

export const ROUTE = { cell: 8, half: 4000, road: 1, off: 2.4, maxExpand: 600_000, snap: 12 };

export interface RouteWorld {
  /** a rider can be here (dry or on a deck, no building, not a cliff) */
  passable(x: number, z: number): boolean;
}

/** a small binary min-heap of cell ids by score */
class Heap {
  private ids: number[] = [];
  private f: number[] = [];
  get size() {
    return this.ids.length;
  }
  clear() {
    this.ids.length = 0;
    this.f.length = 0;
  }
  push(id: number, f: number) {
    const { ids, f: F } = this;
    let i = ids.length;
    ids.push(id);
    F.push(f);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (F[p] <= f) break;
      ids[i] = ids[p];
      F[i] = F[p];
      i = p;
    }
    ids[i] = id;
    F[i] = f;
  }
  pop(): number {
    const { ids, f: F } = this;
    const top = ids[0];
    const lid = ids.pop()!;
    const lf = F.pop()!;
    const n = ids.length;
    if (n) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && F[r] < F[l] ? r : l;
        if (F[c] >= lf) break;
        ids[i] = ids[c];
        F[i] = F[c];
        i = c;
      }
      ids[i] = lid;
      F[i] = lf;
    }
    return top;
  }
}

export class RouteGrid {
  readonly n: number;
  /** 0 not yet asked, 1 passable, 2 not */
  private pass: Uint8Array;
  private onRoad: Uint8Array;
  private g: Float32Array;
  private from: Int32Array;
  private seen: Uint32Array;
  private gen = 0;
  private heap = new Heap();

  constructor(
    private w: RouteWorld,
    roads: Road[],
    private cell = ROUTE.cell,
    private half = ROUTE.half,
  ) {
    this.n = Math.ceil((2 * half) / cell);
    const N = this.n * this.n;
    this.pass = new Uint8Array(N);
    this.onRoad = new Uint8Array(N);
    this.g = new Float32Array(N);
    this.from = new Int32Array(N);
    this.seen = new Uint32Array(N);
    // the roads, a cell either side
    for (const r of roads)
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1];
        const b = r.pts[i];
        const k = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (cell / 2)));
        for (let j = 0; j <= k; j++) {
          const x = a.x + ((b.x - a.x) * j) / k;
          const z = a.z + ((b.z - a.z) * j) / k;
          const c = this.idx(x, z);
          if (c >= 0) this.onRoad[c] = 1;
        }
      }
  }

  private cx(c: number) {
    return -this.half + ((c % this.n) + 0.5) * this.cell;
  }
  private cz(c: number) {
    return -this.half + (Math.floor(c / this.n) + 0.5) * this.cell;
  }
  /** the cell at game (x, z), or -1 off the map */
  idx(x: number, z: number) {
    const i = Math.floor((x + this.half) / this.cell);
    const j = Math.floor((z + this.half) / this.cell);
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i;
  }
  ok(c: number) {
    if (c < 0) return false;
    if (!this.pass[c]) this.pass[c] = this.w.passable(this.cx(c), this.cz(c)) ? 1 : 2;
    return this.pass[c] === 1;
  }
  road(c: number) {
    return this.onRoad[c] === 1;
  }

  /** the nearest passable cell to (x, z), within ROUTE.snap cells; -1 if none */
  private snap(x: number, z: number) {
    const c0 = this.idx(x, z);
    if (this.ok(c0)) return c0;
    const i0 = Math.floor((x + this.half) / this.cell);
    const j0 = Math.floor((z + this.half) / this.cell);
    for (let r = 1; r <= ROUTE.snap; r++) {
      let best = -1;
      let bd = Infinity;
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const i = i0 + di;
          const j = j0 + dj;
          if (i < 0 || j < 0 || i >= this.n || j >= this.n) continue;
          const c = j * this.n + i;
          const d = di * di + dj * dj;
          if (d < bd && this.ok(c)) {
            bd = d;
            best = c;
          }
        }
      if (best >= 0) return best;
    }
    return -1;
  }

  /**
   * A route from `a` to `b` as game points, starting at `a` and ending at `b` (or at the nearest reachable spot to
   * it); null when neither end is near passable ground or no way is found.
   */
  plan(a: Vec2, b: Vec2): Vec2[] | null {
    const s = this.snap(a.x, a.z);
    const t = this.snap(b.x, b.z);
    if (s < 0 || t < 0) return null;
    const gen = ++this.gen;
    const { g, from, seen, heap, n, cell } = this;
    const tx = this.cx(t);
    const tz = this.cz(t);
    const h = (c: number) => (Math.hypot(this.cx(c) - tx, this.cz(c) - tz) / cell) * ROUTE.road;
    heap.clear();
    g[s] = 0;
    from[s] = -1;
    seen[s] = gen;
    heap.push(s, h(s));
    // the closest cell to the goal reached so far, if the goal itself cannot be
    let best = s;
    let bestH = h(s);
    let expanded = 0;
    const D = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1];
    while (heap.size && expanded++ < ROUTE.maxExpand) {
      const c = heap.pop();
      if (c === t) {
        best = t;
        break;
      }
      const hc = h(c);
      if (hc < bestH) {
        bestH = hc;
        best = c;
      }
      const ci = c % n;
      for (let k = 0; k < 8; k++) {
        const d = c + D[k];
        const di = d % n;
        if (d < 0 || d >= n * n || Math.abs(di - ci) > 1 || !this.ok(d)) continue;
        // no cutting a corner past a blocked cell
        if (k >= 4 && (!this.ok(c + (di - ci)) || !this.ok(d - (di - ci)))) continue;
        const step = (k >= 4 ? Math.SQRT2 : 1) * (this.road(c) && this.road(d) ? ROUTE.road : ROUTE.off);
        const ng = g[c] + step;
        if (seen[d] === gen && ng >= g[d]) continue;
        seen[d] = gen;
        g[d] = ng;
        from[d] = c;
        heap.push(d, ng + h(d));
      }
    }
    const cells: number[] = [];
    for (let c = best; c >= 0; c = from[c]) cells.push(c);
    cells.reverse();
    const pts = this.taut(cells).map((c) => ({ x: this.cx(c), z: this.cz(c) }));
    pts[0] = { x: a.x, z: a.z };
    // the marker itself, if it is on passable ground (else the route ends at the nearest cell that is)
    if (best === t && this.ok(this.idx(b.x, b.z))) pts.push({ x: b.x, z: b.z });
    return pts;
  }

  /** Pull the cell path taut: skip ahead while the straight line stays passable and on the same kind of ground. */
  private taut(cells: number[]): number[] {
    if (cells.length < 3) return cells;
    const out = [cells[0]];
    let i = 0;
    while (i < cells.length - 1) {
      let j = i + 1;
      for (let k = Math.min(cells.length - 1, i + 40); k > i + 1; k--)
        if (this.line(cells[i], cells[k])) {
          j = k;
          break;
        }
      out.push(cells[j]);
      i = j;
    }
    return out;
  }

  private line(a: number, b: number) {
    const r = this.road(a);
    if (this.road(b) !== r) return false;
    const ax = this.cx(a);
    const az = this.cz(a);
    const bx = this.cx(b);
    const bz = this.cz(b);
    const k = Math.ceil(Math.hypot(bx - ax, bz - az) / (this.cell / 3));
    for (let i = 1; i < k; i++) {
      const c = this.idx(ax + ((bx - ax) * i) / k, az + ((bz - az) * i) / k);
      if (!this.ok(c) || this.road(c) !== r) return false;
    }
    return true;
  }
}
