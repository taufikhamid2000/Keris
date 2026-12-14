// Wayang kulit: one mission told again by the dalang as a shadow play. Plain data and helpers, no three.js, so the
// UI can import it too. The look itself (ink silhouettes on a lit kelir) is in wayangLook.ts, used by the engine only.
import { DICTS, t as tr, type Lang } from "./i18n";
import type { Vec2 } from "./logic";

/** A mission played as a shadow play: the blencong (oil lamps behind the kelir) and how far each one throws light. */
export interface WayangDef {
  lamps: Vec2[];
  /** metres from a blencong within which the player's shadow lands on the screen */
  r: number;
}

/** In the lamp's light, guards see further and quicker: range and rate multipliers at full closeness. */
export const SHADOW = { range: 0.5, rate: 1.4 };

/** How far the player's shadow is "on the screen": 0 out of every lamp's light, up to 1 right under a blencong. */
export function shadowOnScreen(w: WayangDef | undefined, p: Vec2, hidden: boolean): number {
  if (!w || hidden) return 0;
  let k = 0;
  for (const l of w.lamps) k = Math.max(k, 1 - Math.hypot(p.x - l.x, p.z - l.z) / w.r);
  return Math.max(0, Math.min(1, k));
}

/** Guard vision while the player's shadow is on the screen (k from shadowOnScreen): a longer reach and a faster meter. */
export function shadowVision<V extends { range: number; halfAngle: number }>(vis: V, k: number): V & { rate: number } {
  if (k <= 0) return { ...vis, rate: 1 };
  return { ...vis, range: vis.range * (1 + SHADOW.range * k), rate: 1 + SHADOW.rate * k };
}

/** The nearest blencong to a point (null without lamps). */
export function nearestLamp(w: WayangDef | undefined, p: Vec2): Vec2 | null {
  if (!w?.lamps.length) return null;
  return w.lamps.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));
}

export type DalangCue = "begin" | "resume" | "checkpoint" | "spotted" | "body" | "kill" | "shadow" | "escape";

/** How many lines the dalang has for each cue (strings/hud.ts, wayang.line.*). They are said in turn, so one does not come back until the others have. */
const LINES: Record<DalangCue, number> = { begin: 2, resume: 1, checkpoint: 2, spotted: 3, body: 1, kill: 4, shadow: 2, escape: 1 };

/** The tale's three endings (strings/hud.ts, wayang.end.*), chosen by how it was played. */
export type Ending = "ghost" | "merciful" | "bloody";

/** More kills than this (the target aside) make the bloody tale. */
export const BLOODY_KILLS = 3;

/** Which ending a finished run earns: unseen and sparing is the ghost tale, many kills the bloody one, else merciful. */
export function endingFor(kills: number, alerts: number): Ending {
  if (kills >= BLOODY_KILLS) return "bloody";
  return alerts === 0 ? "ghost" : "merciful";
}

/**
 * The dalang: narration lines in the subtitle style, and a count of the Pendekar's kills for the ending.
 * Silent (and harmless to call) on any mission that is not a shadow play.
 */
export class Dalang {
  private on = false;
  private kills = 0;
  private turn: Partial<Record<DalangCue, number>> = {};
  private text = "";
  private t = 0;
  /** seconds before another "shadow on the screen" warning */
  private shadowCd = 0;
  private wasLit = false;
  /** the line to say once the current one is done (the run for the jetty, after the checkpoint) */
  private next: DalangCue | null = null;

  /** A new attempt: from the beginning, or from the checkpoint with the target already down. */
  begin(active: boolean, fromCheckpoint: boolean) {
    this.on = active;
    this.kills = 0;
    this.text = "";
    this.t = 0;
    this.shadowCd = 8;
    this.wasLit = false;
    this.next = null;
    if (active) this.cue(fromCheckpoint ? "resume" : "begin");
  }

  cue(kind: DalangCue) {
    if (!this.on) return;
    if (kind === "kill") this.kills++;
    if (kind === "checkpoint") this.next = "escape";
    const i = this.turn[kind] ?? 0;
    this.turn[kind] = i + 1;
    const line = `wayang.line.${kind}.${i % LINES[kind]}`;
    // a kill line waits for a louder line (spotted, checkpoint) that is still being said
    if (kind === "kill" && this.t > 1.5) return;
    this.text = line;
    // long enough to read in either language
    this.t = 3 + Math.max(DICTS.ms[line].length, DICTS.en[line].length) * 0.045;
  }

  /** Once a frame: time the line out, and warn the first time a while that the player's shadow is on the screen. */
  tick(dt: number, shadow: number) {
    if (!this.on) return;
    this.t = Math.max(0, this.t - dt);
    this.shadowCd = Math.max(0, this.shadowCd - dt);
    if (this.t <= 0 && this.next) {
      const n = this.next;
      this.next = null;
      this.cue(n);
    }
    const lit = shadow > 0.35;
    if (lit && !this.wasLit && this.shadowCd <= 0 && this.t <= 0) {
      this.cue("shadow");
      this.shadowCd = 30;
    }
    this.wasLit = lit;
  }

  /** The key of the line being said now ("" when he is quiet). */
  get line(): string {
    return this.on && this.t > 0 ? this.text : "";
  }

  /** The win screen's title and body for this run, or null when this is not a shadow play. */
  ending(alerts: number, lang: Lang): { title: string; body: string } | null {
    if (!this.on) return null;
    const key = `wayang.end.${endingFor(this.kills, alerts)}`;
    return { title: tr(lang, `${key}.title`), body: tr(lang, `${key}.body`) };
  }
}
