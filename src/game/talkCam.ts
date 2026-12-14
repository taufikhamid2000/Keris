// Talking face to face: where the camera stands while the player speaks to someone (over their shoulder, on the other's
// face), and how that one holds themselves while they speak. Rules only; engine/render.ts moves the camera by them.
import type { Anim } from "./models";
import { clamp, type Vec2, type Vec3 } from "./logic";
import { STATIONED } from "./workProps";

/** the camera's usual angle of view, up and down (degrees) */
export const CAM_FOV = 62;
export const TALK_CAM = {
  /** the angle of view on a face, on a wide screen and on an upright phone */
  fov: 40,
  fovTall: 54,
  /** metres behind the player and to one side of them, and the nearest it stands to the face */
  back: 0.75,
  side: 0.62,
  near: 2.3,
  /** how far up the picture the face is, as a share of its height from the middle: the words are at the bottom */
  lift: 0.22,
  /** seconds to come in, and to go back */
  ease: 0.6,
  /** a place nearer the face than this is of no use (m) */
  least: 0.8,
  /** kept off the wall behind (m) */
  wall: 0.2,
  /** someone this near the line of sight is in the way (m) */
  body: 0.35,
};

/**
 * The places to look from, best first: over the shoulder nearer the camera as it is, over the other, then past the
 * player. `turned`: the way someone faces who does not leave their work to turn round; their face is seen from before it.
 */
export function talkPlaces(eye: Vec3, face: Vec3, cam: Vec2, turned?: number): Vec3[] {
  const C = TALK_CAM;
  const dx = face.x - eye.x;
  const dz = face.z - eye.z;
  const d = Math.hypot(dx, dz) || 1;
  const fx = dx / d;
  const fz = dz / d;
  // (the right hand of one who faces that way)
  const rx = -fz;
  const rz = fx;
  const s = (cam.x - eye.x) * rx + (cam.z - eye.z) * rz < 0 ? -1 : 1;
  const back = Math.max(C.back, C.near - d);
  // level with someone standing; a little above someone sitting, a little below someone up on a floor
  const y = face.y + 0.05 + clamp((eye.y - face.y) * 0.5, -0.3, 0.5);
  const at = (b: number, side: number): Vec3 => ({ x: eye.x - fx * b + rx * side, y, z: eye.z - fz * b + rz * side });
  // a good way round to one side, for a wall at the player's back
  const round = (side: number): Vec3 => ({ x: face.x - fx * 1.5 + rx * side * 1.2, y, z: face.z - fz * 1.5 + rz * side * 1.2 });
  const all = [at(back, s * C.side), at(back, -s * C.side), round(s), round(-s)];
  // (seen well enough from the player's side when they happen to face that way)
  if (turned === undefined || -(Math.sin(turned) * fx + Math.cos(turned) * fz) > 0.6) return all;
  const before = (a: number): Vec3 => ({ x: face.x + Math.sin(turned + a) * 1.9, y, z: face.z + Math.cos(turned + a) * 1.9 });
  const near = (a: Vec3, b: Vec3) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z);
  return [...[before(0.7), before(-0.7)].sort(near), ...all];
}

/**
 * The first of them with nothing between it and the face, else the one that can be moved in and keep the most room.
 * `reach`: how far one can see from the face toward that place. Null when there is no room at all (the camera then stays).
 */
export function pickPlace(places: Vec3[], face: Vec3, reach: (to: Vec3, len: number) => number): Vec3 | null {
  let best: Vec3 | null = null;
  let most = TALK_CAM.least;
  for (const to of places) {
    const len = Math.hypot(to.x - face.x, to.y - face.y, to.z - face.z);
    const r = reach(to, len);
    if (r >= len) return to;
    const keep = r - TALK_CAM.wall;
    if (keep < most) continue;
    most = keep;
    const k = keep / len;
    best = { x: face.x + (to.x - face.x) * k, y: face.y + (to.y - face.y) * k, z: face.z + (to.z - face.z) * k };
  }
  return best;
}

/** how far along the way from the face to `to` the first of these people stands, else `len` */
export function pastPeople(face: Vec2, to: Vec2, len: number, people: Iterable<Vec2>): number {
  const dx = to.x - face.x;
  const dz = to.z - face.z;
  const l2 = dx * dx + dz * dz || 1;
  let first = 1;
  for (const q of people) {
    const k = ((q.x - face.x) * dx + (q.z - face.z) * dz) / l2;
    if (k <= 0 || k >= first) continue;
    if (Math.hypot(face.x + dx * k - q.x, face.z + dz * k - q.z) < TALK_CAM.body) first = k;
  }
  return first < 1 ? first * len : len;
}

/** how far below the face the camera looks from `dist` away, so that the face stands clear above the words */
export function aimDrop(dist: number, fov: number): number {
  return 2 * dist * Math.tan((fov * Math.PI) / 360) * TALK_CAM.lift;
}

/** 0..1 eased at both ends */
export const ease = (k: number) => k * k * (3 - 2 * k);

/** seconds someone takes over these words, and their hands with them */
export function sayTime(text: string): number {
  return text ? clamp(0.9 + text.length * 0.05, 1.4, 7) : 0;
}

/** work and rest done sitting: they speak from where they sit, they do not get up to it */
export const SEATED: ReadonlySet<Anim> = new Set<Anim>(["sit", "bersila", "weave", "tahiyat"]);
/** those who answer without leaving off: sitting, or a smith at his anvil */
export const keepsAt = (pose: Anim | undefined) => !!pose && (SEATED.has(pose) || STATIONED.has(pose));

/** what someone the player is talking to does: their hands go with their words (n: which line it is), else they listen */
export function listenPose(pose: Anim | undefined, saying: number, n: number): Anim {
  if (keepsAt(pose)) return pose!;
  if (saying > 0) return n % 2 ? "wonder" : "explain";
  return pose === "tawar" ? "tawar" : "idle";
}
