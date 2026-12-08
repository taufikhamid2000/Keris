// Boxes filed by the patch of ground they stand over, so a question about one spot reads only what stands there.
// The open map gathers every solid box round the player, and by the Istana that is some 57,000 (each half-metre
// column of the palace and its balairung is one): the body, the camera, the horses and every guard near used to ask
// all of them, several times a frame. Pure (no three.js).
import type { Box } from "./logic";

/** the patches are this many metres a side */
const CELL = 2;
/** a level spread wider than this many patches gets bigger ones */
const MAX_CELLS = 1 << 18;
/** a box over more patches than this is not filed but handed to every question (a long wall round a whole level) */
const WIDE = 256;
/** a segment's pieces are widened by this, as raycastBoxes widens its own bounds */
const EPS = 1e-6;

/** The boxes as a plain list (every one is looked at) or filed by place (only those near the question). */
export type Boxes = readonly Box[] | BoxIndex;

export class BoxIndex {
  readonly cell: number;
  private ox = 0;
  private oz = 0;
  private w = 0;
  private h = 0;
  /** patch k's boxes are items[start[k] .. start[k + 1]) */
  private start: Int32Array;
  private items: Int32Array;
  /** filed nowhere: too wide, or not a proper box (NaN or endless), so always handed out as the plain list would */
  private wide: number[] = [];
  /** which question last handed each box out, so a box over many patches goes out once */
  private mark: Uint32Array;
  private stamp = 0;

  constructor(
    readonly boxes: readonly Box[],
    cell = CELL,
  ) {
    const n = boxes.length;
    this.mark = new Uint32Array(n);
    // a proper box: its edges are numbers (x - x is 0 only for one) and in order. The edges are read once into a
    // packed copy: the boxes lie all over memory, and reading them twice cost more than all the rest
    const bad = new Uint8Array(n);
    const edge = new Float64Array(n * 4);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let b = 0; b < n; b++) {
      const box = boxes[b];
      const x0 = box.minX;
      const x1 = box.maxX;
      const z0 = box.minZ;
      const z1 = box.maxZ;
      if (!(x0 <= x1 && z0 <= z1 && x0 - x0 === 0 && x1 - x1 === 0 && z0 - z0 === 0 && z1 - z1 === 0)) {
        bad[b] = 1;
        continue;
      }
      const o = b * 4;
      edge[o] = x0;
      edge[o + 1] = x1;
      edge[o + 2] = z0;
      edge[o + 3] = z1;
      if (x0 < minX) minX = x0;
      if (x1 > maxX) maxX = x1;
      if (z0 < minZ) minZ = z0;
      if (z1 > maxZ) maxZ = z1;
    }
    let c = cell;
    let w = 0;
    let h = 0;
    if (minX <= maxX) {
      while ((Math.floor((maxX - minX) / c) + 1) * (Math.floor((maxZ - minZ) / c) + 1) > MAX_CELLS) c *= 2;
      w = Math.floor((maxX - minX) / c) + 1;
      h = Math.floor((maxZ - minZ) / c) + 1;
    }
    this.ox = minX;
    this.oz = minZ;
    this.w = w;
    this.h = h;
    this.cell = c;
    const size = w * h;
    // count each patch's boxes, then lay them out patch by patch
    const start = new Int32Array(size + 1);
    const span = new Int32Array(n * 4);
    const wide = this.wide;
    for (let b = 0; b < n; b++) {
      if (bad[b]) {
        wide.push(b);
        continue;
      }
      const o = b * 4;
      const i0 = Math.floor((edge[o] - minX) / c);
      const i1 = Math.floor((edge[o + 1] - minX) / c);
      const j0 = Math.floor((edge[o + 2] - minZ) / c);
      const j1 = Math.floor((edge[o + 3] - minZ) / c);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > WIDE) {
        bad[b] = 1;
        wide.push(b);
        continue;
      }
      span[o] = i0;
      span[o + 1] = i1;
      span[o + 2] = j0;
      span[o + 3] = j1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) start[j * w + i + 1]++;
    }
    for (let k = 0; k < size; k++) start[k + 1] += start[k];
    const items = new Int32Array(start[size]);
    const fill = start.slice(0, size);
    for (let b = 0; b < n; b++) {
      if (bad[b]) continue;
      const o = b * 4;
      const i0 = span[o];
      const i1 = span[o + 1];
      const j1 = span[o + 3];
      for (let j = span[o + 2]; j <= j1; j++) for (let i = i0; i <= i1; i++) items[fill[j * w + i]++] = b;
    }
    this.start = start;
    this.items = items;
  }

  /** The boxes over the rectangle x0..x1, z0..z1 (its edges included), each once, added to out. */
  over(x0: number, z0: number, x1: number, z1: number, out: Box[] = []): Box[] {
    this.next();
    this.collect(x0, z0, x1, z1, out);
    return out;
  }

  /**
   * The boxes over the ground the segment from a to b crosses, each once, added to out: every box the segment meets
   * is among them (looked at piece by piece, so a long diagonal does not take in the whole square round it).
   */
  along(a: { x: number; z: number }, b: { x: number; z: number }, out: Box[] = []): Box[] {
    this.next();
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const n = Math.max(1, Math.min(4096, Math.ceil(Math.hypot(dx, dz) / this.cell)));
    let px = a.x;
    let pz = a.z;
    for (let k = 1; k <= n; k++) {
      // each piece starts exactly where the last ended, so nothing slips between them
      const qx = k === n ? b.x : a.x + (dx * k) / n;
      const qz = k === n ? b.z : a.z + (dz * k) / n;
      this.collect(Math.min(px, qx) - EPS, Math.min(pz, qz) - EPS, Math.max(px, qx) + EPS, Math.max(pz, qz) + EPS, out);
      px = qx;
      pz = qz;
    }
    return out;
  }

  /** Is any box over the rectangle x0..x1, z0..z1 one that `test` takes? Stops at the first, and builds no list. */
  some(x0: number, z0: number, x1: number, z1: number, test: (b: Box) => boolean): boolean {
    this.next();
    const { boxes, mark, stamp, w, h, cell, start, items } = this;
    const i0 = Math.max(0, Math.floor((x0 - this.ox) / cell));
    const i1 = Math.min(w - 1, Math.floor((x1 - this.ox) / cell));
    const j0 = Math.max(0, Math.floor((z0 - this.oz) / cell));
    const j1 = Math.min(h - 1, Math.floor((z1 - this.oz) / cell));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * w + i;
        for (let s = start[k], e = start[k + 1]; s < e; s++) {
          const b = items[s];
          if (mark[b] === stamp) continue;
          mark[b] = stamp;
          if (test(boxes[b])) return true;
        }
      }
    for (const b of this.wide) {
      if (mark[b] === stamp) continue;
      mark[b] = stamp;
      if (test(boxes[b])) return true;
    }
    return false;
  }

  private next() {
    if (++this.stamp === 0xffffffff) {
      this.mark.fill(0);
      this.stamp = 1;
    }
  }

  private collect(x0: number, z0: number, x1: number, z1: number, out: Box[]) {
    const { boxes, mark, stamp, w, h, cell, start, items } = this;
    const i0 = Math.max(0, Math.floor((x0 - this.ox) / cell));
    const i1 = Math.min(w - 1, Math.floor((x1 - this.ox) / cell));
    const j0 = Math.max(0, Math.floor((z0 - this.oz) / cell));
    const j1 = Math.min(h - 1, Math.floor((z1 - this.oz) / cell));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * w + i;
        for (let s = start[k], e = start[k + 1]; s < e; s++) {
          const b = items[s];
          if (mark[b] === stamp) continue;
          mark[b] = stamp;
          out.push(boxes[b]);
        }
      }
    for (const b of this.wide) {
      if (mark[b] === stamp) continue;
      mark[b] = stamp;
      out.push(boxes[b]);
    }
  }
}

/** A list's index, and what it was made from: the list, its length then, and the version it was at. */
export interface Filed {
  src: readonly Box[];
  n: number;
  v: number;
  ix: BoxIndex;
}

/**
 * The index of `src`, the one made before while it is the same list at the same length and version, else a new one.
 * Whoever fills the list again in place (the open map gathering round the player) bumps the version.
 */
export const refile = (src: readonly Box[], v: number, was: Filed | null): Filed =>
  was && was.src === src && was.n === src.length && was.v === v ? was : { src, n: src.length, v, ix: new BoxIndex(src) };

/** the boxes near the rectangle, from the file, or the whole list as it is */
export const boxesOver = (boxes: Boxes, x0: number, z0: number, x1: number, z1: number): readonly Box[] => (boxes instanceof BoxIndex ? boxes.over(x0, z0, x1, z1) : boxes);

/** the boxes the segment can meet, from the file, or the whole list as it is */
export const boxesAlong = (boxes: Boxes, a: { x: number; z: number }, b: { x: number; z: number }): readonly Box[] => (boxes instanceof BoxIndex ? boxes.along(a, b) : boxes);

/** every box, filed or not */
export const allBoxes = (boxes: Boxes): readonly Box[] => (boxes instanceof BoxIndex ? boxes.boxes : boxes);
