// How far the open map has come in, as the loader shows it. The player walks once the ground, what stands near the
// start and the people are in; the far places go on arriving behind them. Pure: no React, no three.

/** done of total; total 0 while it is not yet known */
export type Count = readonly [done: number, total: number];

export interface LoadCounts {
  /** the terrain's own files */
  files: Count;
  /** the ground is built from them */
  ground: boolean;
  /** models standing near the start */
  near: Count;
  /** every model on the map */
  assets: Count;
  /** character models and the horse */
  people: Count;
  failed: boolean;
}

export type LoadStage = "ground" | "shape" | "town" | "people" | "far" | "done";

export interface LoadView {
  stage: LoadStage;
  /** whole percent towards being able to walk */
  ready: number;
  /** whole percent of everything */
  all: number;
  playable: boolean;
  done: boolean;
  failed: boolean;
}

const part = ([done, total]: Count) => (total > 0 ? Math.min(1, done / total) : 0);
const full = (c: Count) => c[1] > 0 && c[0] >= c[1];

export function loadView(c: LoadCounts): LoadView {
  const ground = c.ground ? 1 : 0;
  const playable = c.ground && full(c.near) && full(c.people);
  const done = playable && full(c.assets);
  const stage: LoadStage = !full(c.files) ? "ground" : !c.ground ? "shape" : !full(c.near) ? "town" : !full(c.people) ? "people" : done ? "done" : "far";
  const ready = 0.42 * part(c.files) + 0.08 * ground + 0.25 * part(c.near) + 0.25 * part(c.people);
  const all = 0.3 * part(c.files) + 0.05 * ground + 0.45 * part(c.assets) + 0.2 * part(c.people);
  // never 100 before it is true
  const pct = (v: number, whole: boolean) => (whole ? 100 : Math.min(99, Math.floor(v * 100)));
  return { stage, ready: pct(ready, playable), all: pct(all, done), playable, done, failed: c.failed };
}

export const sameLoad = (a: LoadView | null, b: LoadView | null) =>
  a === b || (!!a && !!b && a.stage === b.stage && a.ready === b.ready && a.all === b.all && a.playable === b.playable && a.failed === b.failed);
