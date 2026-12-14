// The open map's roads, for the people who walk them (folk.ts) and the patrols (melaka.ts).
//
// The main tracks are baked by scripts/blender/terrain.py. Additional links use surveyed game coordinates and are
// painted on the loaded terrain by roadSurface.ts; the map and route planner use both sets.
import type { Vec2 } from "./logic";

export const ROAD_PATHS = [
  "M40 300 C150 340 280 400 380 455 C440 485 500 505 560 515",
  "M640 545 C650 580 655 610 660 640",
  "M700 690 C760 720 840 760 920 830 C980 880 1030 930 1080 990 C1110 1030 1130 1070 1150 1110",
  "M640 520 C700 540 760 560 800 580 C860 600 900 620 940 640",
  "M560 515 C600 470 640 420 680 380 C720 330 760 290 820 260 C900 220 980 210 1040 190",
  "M1040 190 C1080 140 1120 90 1165 55",
];

const SIZE = 8000;
const UPM = 1200 / SIZE;

/** A plan point (u east, v south) in game metres: Blender X = u / UPM - 4000, Y = 4000 - v / UPM; game x = -X, z = Y. */
export function planToGame(u: number, v: number): Vec2 {
  return { x: -(u / UPM - SIZE / 2), z: SIZE / 2 - v / UPM };
}

/** An absolute M/C/L SVG path sampled into plan points (16 steps a curve, as terrain.py's path_pts). */
export function samplePath(d: string, steps = 16): [number, number][] {
  const toks = d.match(/[MCLZ]|-?\d*\.?\d+/g) ?? [];
  const out: [number, number][] = [];
  let cmd = "";
  let cur: [number, number] = [0, 0];
  for (let i = 0; i < toks.length; ) {
    if (/[MCLZ]/.test(toks[i])) {
      cmd = toks[i++];
      if (cmd === "Z") continue;
    }
    const f = (k: number) => parseFloat(toks[i + k]);
    if (cmd === "M" || cmd === "L") {
      cur = [f(0), f(1)];
      out.push(cur);
      i += 2;
    } else if (cmd === "C") {
      const p0 = cur;
      const p1 = [f(0), f(1)];
      const p2 = [f(2), f(3)];
      const p3: [number, number] = [f(4), f(5)];
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const a = (1 - t) ** 3;
        const b = 3 * (1 - t) ** 2 * t;
        const c = 3 * (1 - t) * t * t;
        const e = t ** 3;
        out.push([a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]]);
      }
      cur = p3;
      i += 6;
    } else i++;
  }
  return out;
}

const MAIN_ROADS = ROAD_PATHS.map((path) => samplePath(path).map(([u, v]) => planToGame(u, v)));

/** Snap a surveyed plan point to the track it joins. */
function junction(main: number, u: number, v: number): Vec2 {
  const line = road(MAIN_ROADS[main]);
  const at = planToGame(u, v);
  const on = nearestOnRoads([line], at.x, at.z)!;
  const { x, z } = along(line, on.s);
  return { x, z };
}

export const ROAD_LINKS: readonly (readonly Vec2[])[] = [
  // Royal road to the mosque gate.
  [junction(1, 650.1, 585.8), planToGame(625.5, 588.3)],
  // From the eastern road between the houses of Kampung Hulu.
  [junction(3, 794.8, 577.5), planToGame(793.2, 583.2), planToGame(793.8, 586.2), planToGame(790.8, 589.8), planToGame(790, 589.9)],
  // The last stretch up the northern approach to the Istana.
  [planToGame(660, 640), planToGame(660.8, 644.7)],
  // Join the two roads near Pasar.
  [planToGame(640, 545), junction(3, 650.7, 523.6)],
  // From the eastern road to the southern bridge approach, on the town bank.
  [planToGame(640, 520), planToGame(630, 520.8), planToGame(615.6, 526.2), planToGame(614.7, 526.6)],
];
export const MAP_ROADS = [...MAIN_ROADS, ...ROAD_LINKS];

/** A walkable stretch of road: points in game metres and the distance along it at each. */
export interface Road {
  pts: Vec2[];
  at: number[];
  length: number;
  /** the stretch stops at water at its start / end (a river bank: where a bridge or a ford would be) */
  wet: [boolean, boolean];
  /** how far either side of the line people walk (folk.ts; FOLK.side when unset) */
  side?: number;
}

export function road(pts: Vec2[], wet: [boolean, boolean] = [false, false]): Road {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return { pts, at, length: at[at.length - 1], wet };
}

/**
 * The roads as stretches of dry ground: each track resampled every `step` metres and cut wherever `dry` says no
 * (a river crossing: the bridge is only solid near the player, so no one walks it from afar). Stretches shorter than
 * `min` metres are dropped.
 */
export function roads(dry: (x: number, z: number) => boolean, step = 4, min = 40): Road[] {
  return dryStretches(MAIN_ROADS, dry, step, min);
}

export function roadLinks(dry: (x: number, z: number) => boolean): Road[] {
  return dryStretches(ROAD_LINKS, dry, 4, 12).map((r) => ({ ...r, side: 1 }));
}

function dryStretches(plans: readonly (readonly Vec2[])[], dry: (x: number, z: number) => boolean, step: number, min: number): Road[] {
  const out: Road[] = [];
  for (const plan of plans) {
    let run: Vec2[] = [];
    let wetStart = false;
    const flush = (wetEnd: boolean) => {
      if (run.length > 1) {
        const r = road(run, [wetStart, wetEnd]);
        if (r.length >= min) out.push(r);
      }
      run = [];
      wetStart = true;
    };
    for (let i = 1; i < plan.length; i++) {
      const a = plan[i - 1];
      const b = plan[i];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
        if (dry(p.x, p.z)) run.push(p);
        else if (run.length) flush(true);
        else wetStart = true;
      }
    }
    flush(false);
  }
  return out;
}

/** The point `s` metres along a road (clamped to its ends) and the way the road runs there (unit x, z). */
export function along(r: Road, s: number): { x: number; z: number; dx: number; dz: number } {
  const t = Math.max(0, Math.min(r.length, s));
  let lo = 0;
  let hi = r.at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (r.at[mid] <= t) lo = mid;
    else hi = mid;
  }
  const a = r.pts[lo];
  const b = r.pts[hi];
  const seg = r.at[hi] - r.at[lo] || 1;
  const k = (t - r.at[lo]) / seg;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, dx: (b.x - a.x) / seg, dz: (b.z - a.z) / seg };
}

/** The nearest point on any road to (x, z): which road, how far along it, and how far away. */
export function nearestOnRoads(rs: Road[], x: number, z: number): { road: number; s: number; d: number } | null {
  let best: { road: number; s: number; d: number } | null = null;
  rs.forEach((r, ri) => {
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1];
      const b = r.pts[i];
      const ex = b.x - a.x;
      const ez = b.z - a.z;
      const L2 = ex * ex + ez * ez || 1;
      const k = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2));
      const d = Math.hypot(a.x + ex * k - x, a.z + ez * k - z);
      if (!best || d < best.d) best = { road: ri, s: r.at[i - 1] + k * Math.sqrt(L2), d };
    }
  });
  return best;
}
