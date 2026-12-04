// What blocks the way, worked out from a model's triangles. Pure (no three.js): it is slow enough to freeze the page,
// so world.ts runs it in a worker (solid.worker.ts).

import type { Box } from "./logic";

/** collider cells are this many metres a side */
const CELL = 0.5;
/** two surfaces in a cell this far apart or more leave room to walk between them (a floor and the roof over it) */
const GAP = 1.8;
/** spans are cut into slices this tall; neighbouring slices with the same footprint (to within TOL) share a box */
const SLICE = 0.2;
const TOL = 0.08;
/** a span shorter than this (a roof, a floor, a railing) is one box; above this over a span's bottom, it is one box */
const SHORT = 0.9;
/** high enough to be over a doorway even on the tallest stilts (the fisherman's floor is 2.4 m up) */
const HEADROOM = 4.2;

/**
 * The solid shape of an asset as half-metre columns, split where they are hollow. Every triangle is sampled over
 * its face (walls and posts included), each cell's heights are sorted, and a gap of GAP or more between two of them
 * starts a new span: a stilt house becomes posts, a floor, walls with doorways and a roof, and the room inside stays
 * open to walk in. Each span is then sliced by height and boxed to the rectangle its samples cover, so a plank wall is
 * a slab a few centimetres thick rather than a half-metre block, and a 0.95 m kampung doorway stays 0.95 m wide. Spans whose top is
 * within 15 cm of the origin are left out (paths, mats). Out: centre x, z, half-width x, z, bottom, top per span.
 */
export function solidSpans(pos: Float32Array): Float32Array {
  const ys = new Map<number, number[]>();
  const put = (x: number, z: number, y: number) => {
    const k = (Math.floor(x / CELL) + 4096) * 8192 + (Math.floor(z / CELL) + 4096);
    const l = ys.get(k);
    if (l) l.push(y, x, z);
    else ys.set(k, [y, x, z]);
  };
  const D = CELL * 0.45;
  for (let t = 0; t < pos.length; t += 9) {
    const ax = pos[t], ay = pos[t + 1], az = pos[t + 2];
    const bx = pos[t + 3], by = pos[t + 4], bz = pos[t + 5];
    const cx = pos[t + 6], cy = pos[t + 7], cz = pos[t + 8];
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - bx, cy - by, cz - bz), Math.hypot(ax - cx, ay - cy, az - cz)) / D));
    for (let i = 0; i <= n; i++)
      for (let j = 0; i + j <= n; j++) {
        const u = i / n;
        const v = j / n;
        const w = 1 - u - v;
        put(ax * w + bx * u + cx * v, az * w + bz * u + cz * v, ay * w + by * u + cy * v);
      }
  }
  const out: number[] = [];
  for (const l of ys.values()) {
    const order = Array.from({ length: l.length / 3 }, (_, i) => i * 3).sort((a, b) => l[a] - l[b]);
    // one span, order[a..b), sliced by height; a slice whose footprint matches the box below it (a run of wall, a
    // post) joins that box, and one that does not (a floor under a door jamb, a lintel over it) starts its own.
    // Short spans and everything over head height need no such care, and stay whole
    const emit = (a: number, b: number) => {
      const lo = l[order[a]];
      const whole = l[order[b - 1]] - lo < SHORT;
      let g: number[] | null = null; // x0, x1, z0, z1, y0, y1 of the box being built
      let k = a;
      while (k < b) {
        const sl = Math.floor((l[order[k]] - lo) / SLICE);
        const r = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
        for (; k < b && Math.floor((l[order[k]] - lo) / SLICE) === sl; k++) {
          const i = order[k];
          r[0] = Math.min(r[0], l[i + 1]);
          r[1] = Math.max(r[1], l[i + 1]);
          r[2] = Math.min(r[2], l[i + 2]);
          r[3] = Math.max(r[3], l[i + 2]);
          r[4] = Math.min(r[4], l[i]);
          r[5] = Math.max(r[5], l[i]);
        }
        if (g && (whole || (r[4] > lo + HEADROOM && g[4] > lo + HEADROOM) || (Math.abs(g[0] - r[0]) <= TOL && Math.abs(g[1] - r[1]) <= TOL && Math.abs(g[2] - r[2]) <= TOL && Math.abs(g[3] - r[3]) <= TOL))) {
          g[0] = Math.min(g[0], r[0]);
          g[1] = Math.max(g[1], r[1]);
          g[2] = Math.min(g[2], r[2]);
          g[3] = Math.max(g[3], r[3]);
          g[5] = r[5];
        } else {
          if (g) push(g);
          g = r;
        }
      }
      if (g) push(g);
    };
    const push = (g: number[]) => {
      if (g[5] >= 0.15) out.push((g[0] + g[1]) / 2, (g[2] + g[3]) / 2, (g[1] - g[0]) / 2, (g[3] - g[2]) / 2, g[4], g[5]);
    };
    let a = 0;
    for (let k = 1; k < order.length; k++) {
      if (l[order[k]] - l[order[k - 1]] >= GAP) {
        emit(a, k);
        a = k;
      }
    }
    emit(a, order.length);
  }
  return new Float32Array(out);
}

/** The boxes of an asset's spans (solidSpans) placed at game (x, y, z), turned yaw about +y. */
export function placedBoxes(cl: ArrayLike<number>, q: { x: number; y: number; z: number; yaw: number }): Box[] {
  const boxes: Box[] = [];
  // local (x, z) turned by yaw (three.js about +y), then half a turn into the game frame
  const c = Math.cos(q.yaw);
  const s = Math.sin(q.yaw);
  const ac = Math.abs(c);
  const as = Math.abs(s);
  for (let i = 0; i < cl.length; i += 6) {
    const lx = cl[i];
    const lz = cl[i + 1];
    const gx = q.x - (lx * c + lz * s);
    const gz = q.z - (-lx * s + lz * c);
    // the span's rectangle turned, then its bounds (at least 4 cm either way, so a wall has some body)
    const hx = Math.max(0.04, ac * cl[i + 2] + as * cl[i + 3]);
    const hz = Math.max(0.04, as * cl[i + 2] + ac * cl[i + 3]);
    // a span that reaches the ground goes on down into it; a floor (one thin layer) gets some thickness
    const bottom = cl[i + 4] > 0.5 ? q.y + Math.min(cl[i + 4], cl[i + 5] - 0.3) : q.y - 4;
    boxes.push({ minX: gx - hx, maxX: gx + hx, minZ: gz - hz, maxZ: gz + hz, minY: bottom, maxY: q.y + cl[i + 5] });
  }
  return boxes;
}
