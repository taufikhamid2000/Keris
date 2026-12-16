// Rumah berpenghuni: the kampung houses and the shops, their doors and the families in them, on the open map.
// A shop is open to walk into by day (its front shutters down); from dusk the shutters go up, barred, and the family
// sleeps behind them. A market stall has its trader by day and no one by night.
//
// Like the lamps and the townsfolk, only a bubble round the player is real: the doors of the nearest houses (a leaf
// each that swings open as someone walks up), and the people at home in the nearest few. A house is occupied or not
// by a hash of where it stands, so it is the same family every visit. By day some of them are about the house (on the
// serambi, under the floor, by the tempayan) and the rest are out; at dusk they sit indoors; at night they sleep, and
// the door is barred from inside with a palang. A barred door can be forced with the keris (held E): slow and loud.
// Walk in on a household that is awake, or stand up in one that sleeps, and they cry out for the guards; crouch and
// a sleeping house may never know.
import * as THREE from "three";
import type { Box, Vec2 } from "./logic";
import type { Anim } from "./models";
import type { Person } from "./folk";
import { STATIONED } from "./workProps";

export const HOMES = {
  /** houses this close have their doors and people made */
  near: 40,
  /** at most this many houses at once */
  houses: 10,
  /** at most this many people at home drawn */
  people: 12,
  /** share of houses with a family */
  occupied: 0.75,
  /** a door opens for anyone this close to its middle (m) */
  open: 1.5,
  /** swing speed (rad/s) and how far it opens */
  swing: 4,
  wide: 1.75,
  /** seconds of held E to break a palang, guards this close hear each heave, and how often */
  force: 2.6,
  forceHear: 14,
  forceBeat: 0.7,
  /** forcing wakes a sleeping household this often */
  wake: 0.4,
  /** rummaging through a sleeping house stirs it this often */
  stir: 0.35,
  /** a barred door is offered to force within this reach */
  reach: 1.6,
};

/** a spot in the house's Blender frame (x, y, height above its origin), what the person does there, facing (Blender dir) */
type Spot = [bx: number, by: number, z: number, pose: Anim | "lie", fx?: number, fy?: number];
interface Door {
  /** the doorway's middle in the Blender frame, its floor, width and height; S doors face -y, N doors +y */
  bx: number;
  by: number;
  z: number;
  w: number;
  h: number;
  side: "S" | "N";
  /** a shop front: board shutters, taken down by day and put up from dusk (barred, forced like a door) */
  shutters?: boolean;
}
export interface HouseKind {
  doors: Door[];
  /** rooms: x0, x1, y0, y1, floor height (Blender frame) */
  rooms: [number, number, number, number, number][];
  /** most people in the household */
  max: number;
  sleep: Spot[];
  sit: Spot[];
  day: Spot[];
  /** the model's stairs (the same in its Blender script), walked up as slopes */
  stairs?: Stair[];
  /** a shop: anyone may walk in by day */
  shop?: boolean;
  /** a market stall: the trader is there by day and goes home at dusk */
  stall?: boolean;
  /** never empty, and the whole household is home by day (the ulama teaching in his balai) */
  always?: boolean;
}

const SHOP_DOOR = 0.9;

/** a stair in a house's frame: w wide about bx, from the ground at by = foot up to `top` metres at by = head */
export interface Stair {
  bx: number;
  foot: number;
  head: number;
  top: number;
  w: number;
}

/** stairs of the models nobody lives in */
export const STAIRS: Record<string, Stair[]> = {
  masjid: [{ bx: 0, foot: -18.7, head: -17.1, top: 1.0, w: 5.0 }],
};

/** a stair's slope is walked as square steps this wide */
const TREAD = 0.15;
/** how far a stair's top step reaches in over the floor it comes up to */
const LANDING = 0.3;

/**
 * A house's boxes with its stairs made walkable. A stair as steep as a kampung's comes out of the half-metre cells as
 * blocks too tall to step up, so what the model has there (treads, side beams) is taken out and a slope of small
 * steps, only ever stood on, put in its place.
 */
export function withStairs(boxes: Box[], h: { x: number; y: number; z: number; yaw: number }, stairs: Stair[]): Box[] {
  const house = h as HouseAt;
  const out = boxes.filter((b) => {
    const q = toHouse(house, (b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
    return !stairs.some((s) => {
      const k = (q.by - s.foot) / (s.head - s.foot);
      // posts and walls stand far above the slope and stay
      return Math.abs(q.bx - s.bx) < s.w / 2 + 0.2 && k > -0.15 && k < 1 && b.maxY - h.y < s.top * Math.max(0, k) + 0.75;
    });
  });
  for (const s of stairs) {
    const run = Math.abs(s.head - s.foot);
    const dir = Math.sign(s.head - s.foot);
    const across = Math.ceil(s.w / TREAD);
    const along = Math.ceil((run + LANDING) / TREAD);
    for (let j = 0; j < along; j++) {
      const d = (j + 0.5) * TREAD;
      const y = h.y + s.top * Math.min(1, (d + TREAD / 2) / run);
      for (let i = 0; i < across; i++) {
        const c = toWorld(house, s.bx - s.w / 2 + ((i + 0.5) * s.w) / across, s.foot + dir * d, 0);
        const e = TREAD * 0.6;
        out.push({ minX: c.x - e, maxX: c.x + e, minZ: c.z - e, maxZ: c.z + e, minY: y - 0.1, maxY: y, ramp: true });
      }
    }
  }
  return out;
}

/** the four kampung houses of scripts/blender/kampung.py (sizes and doorways from there) */
export const HOUSES: Record<string, HouseKind> = {
  rumah_bujang: {
    stairs: [{ bx: 0, foot: -4.5, head: -3.1, top: 1.6, w: 0.9 }],
    doors: [{ bx: 0, by: -2.3, z: 1.6, w: 0.95, h: 2.0, side: "S" }],
    rooms: [[-3, 3, -2.3, 2.3, 1.6]],
    max: 3,
    sleep: [[-1.6, 0.4, 1.6, "lie"], [0.1, 0.5, 1.6, "lie"], [1.5, 0.3, 1.6, "lie"]],
    sit: [[-1.0, 0.2, 1.6, "sit", 1, 0], [0.9, -0.2, 1.6, "sit", -1, 0], [1.8, 0.9, 1.6, "sit", -1, -1]],
    day: [[0.2, -2.75, 1.6, "sit"], [1.2, 0.5, 0, "weave", 0, -1], [1.7, -4.6, 0, "sweep"]],
  },
  rumah_serambi: {
    stairs: [{ bx: 0, foot: -7.0, head: -5.6, top: 1.45, w: 0.9 }, { bx: 1.8, foot: 9.7, head: 8.3, top: 1.5, w: 0.9 }],
    doors: [
      { bx: 0, by: -3, z: 1.8, w: 0.95, h: 2.0, side: "S" },
      { bx: 1.8, by: 8.2, z: 1.5, w: 0.95, h: 2.0, side: "N" },
    ],
    rooms: [
      [-4, 4, -3, 3, 1.8],
      [-0.4, 4, 4.6, 8.2, 1.5],
    ],
    max: 3,
    sleep: [[-2.2, 1.1, 1.8, "lie"], [-0.6, 1.2, 1.8, "lie"], [1.0, 1.0, 1.8, "lie"]],
    sit: [[-1.5, 0, 1.8, "sit", 1, 0], [0.6, 0.6, 1.8, "sit", -1, 0], [1.6, 6.4, 1.5, "sit", 0, -1]],
    day: [[-1.8, -4.3, 1.45, "sit"], [-2.7, -4.7, 1.45, "sit", 1, 0], [1.2, 6.4, 1.5, "sit", 1, 0], [1.7, -7.3, 0, "pound"]],
  },
  // the houses that have grown (scripts/blender/rumah_dapur.py, tumbuh.ts): the rumah ibu is the plain house's, the
  // dapur and its back door new; the doorways between them along the selang are open
  rumah_dapur: {
    stairs: [{ bx: 0, foot: -4.5, head: -3.1, top: 1.6, w: 0.9 }, { bx: 7, foot: 3.22, head: 2.1, top: 1.3, w: 0.9 }],
    doors: [
      { bx: 0, by: -2.3, z: 1.6, w: 0.95, h: 2.0, side: "S" },
      { bx: 7, by: 2, z: 1.3, w: 0.95, h: 2.0, side: "N" },
    ],
    rooms: [
      [-3, 3, -2.3, 2.3, 1.6],
      [5, 9, -2, 2, 1.3],
    ],
    max: 3,
    sleep: [[-1.6, 0.4, 1.6, "lie"], [0.1, 0.5, 1.6, "lie"], [1.5, 0.3, 1.6, "lie"]],
    sit: [[-1.0, 0.2, 1.6, "sit", 1, 0], [0.9, -0.2, 1.6, "sit", -1, 0], [7.1, -0.4, 1.3, "sit", 1, 0]],
    day: [[0.2, -2.75, 1.6, "sit"], [7.2, 0.4, 1.3, "sit", 1, 0], [1.2, 0.5, 0, "weave", 0, -1], [1.7, -4.6, 0, "sweep"]],
  },
  rumah_besar: {
    stairs: [{ bx: 0, foot: -7.0, head: -5.6, top: 1.45, w: 0.9 }, { bx: 2.5, foot: 10.5, head: 9.1, top: 1.5, w: 0.9 }],
    doors: [
      { bx: 0, by: -3, z: 1.8, w: 0.95, h: 2.0, side: "S" },
      { bx: 2.5, by: 9, z: 1.5, w: 0.95, h: 2.0, side: "N" },
    ],
    rooms: [
      [-4, 4, -3, 3, 1.8],
      [0, 5, 5, 9, 1.5],
    ],
    max: 4,
    sleep: [[-2.4, 0.6, 1.8, "lie"], [-1.0, 0.2, 1.8, "lie"], [1.6, 0.2, 1.8, "lie"], [2.8, 0.9, 1.8, "lie"]],
    sit: [[-1.5, -0.6, 1.8, "sit", 1, 0], [0.6, -0.4, 1.8, "sit", -1, 0], [2.6, 7.0, 1.5, "sit", -1, 0], [-5.2, 0.6, 1.45, "sit", 1, 0]],
    day: [
      [-1.8, -4.3, 1.45, "sit"],
      [-5.2, 0.6, 1.45, "sit", 1, 0],
      [-0.9, 3.5, 1.3, "sit", 0, 1],
      [1.8, 7.0, 1.5, "sit", -1, 0],
      [1.7, -7.3, 0, "pound"],
    ],
  },
  rumah_nelayan: {
    stairs: [{ bx: -1.8, foot: -6.14, head: -3.9, top: 2.4, w: 0.9 }],
    doors: [{ bx: 0, by: -2.5, z: 2.4, w: 0.95, h: 2.0, side: "S" }],
    rooms: [[-3, 3, -2.5, 2.5, 2.4]],
    max: 3,
    sleep: [[-1.5, 0.6, 2.4, "lie"], [0.2, 0.7, 2.4, "lie"], [1.5, 0.5, 2.4, "lie"]],
    sit: [[-1.0, 0, 2.4, "sit", 1, 0], [1.0, 0.4, 2.4, "sit", -1, 0], [0, -0.9, 2.4, "sit", 0, 1]],
    day: [[1.0, -3.3, 2.4, "sit"], [5.2, -1.6, 0, "sweep", 0, 1], [0.9, -0.4, 0, "weave", 0, 1]],
  },
  teratak: {
    stairs: [{ bx: 0, foot: -2.44, head: -1.6, top: 0.8, w: 0.9 }],
    doors: [{ bx: 0, by: -1.5, z: 0.8, w: 0.95, h: 1.85, side: "S" }],
    rooms: [[-1.8, 1.8, -1.5, 1.5, 0.8]],
    max: 2,
    sleep: [[-0.6, -0.3, 0.8, "lie"], [0.7, -0.4, 0.8, "lie"]],
    sit: [[-0.5, 0, 0.8, "sit", 1, 0], [0.6, 0.3, 0.8, "sit", -1, 0]],
    day: [[1.2, -2.4, 0, "sweep"], [-2.0, -0.5, 0, "weave", 1, 0]],
  },
  // the shops of scripts/blender/kedai.py: the family lives behind and above the shop
  kedai_kecil: {
    stairs: [{ bx: 0, foot: -3.94, head: -3.1, top: 0.82, w: 0.9 }, { bx: 0, foot: 3.94, head: 3.1, top: 0.82, w: 0.9 }],
    doors: [
      { bx: 0, by: -3, z: 0.82, w: 3.4, h: 2.0, side: "S", shutters: true },
      { bx: 0, by: 3, z: 0.82, w: SHOP_DOOR, h: 2.0, side: "N" },
    ],
    rooms: [[-2.75, 2.75, -3, 3, 0.82]],
    max: 3,
    shop: true,
    sleep: [[-1.5, 1.2, 0.82, "lie"], [0.0, 1.3, 0.82, "lie"], [1.5, 1.1, 0.82, "lie"]],
    sit: [[-1.0, 0.8, 0.82, "sit", 1, 0], [1.0, 0.6, 0.82, "sit", -1, 0], [0, -0.6, 0.82, "sit", 0, 1]],
    day: [[1.6, -2.0, 0.82, "sit"], [-1.8, -4.2, 0, "tawar"], [0.5, 1.5, 0.82, "sit", 0, 1]],
  },
  kedai_cina: {
    doors: [
      { bx: 0, by: -5.5, z: 0.45, w: 5.0, h: 2.6, side: "S", shutters: true },
      { bx: 0, by: 5.5, z: 0.45, w: 1.0, h: 2.1, side: "N" },
    ],
    rooms: [[-3.5, 3.5, -5.5, 5.5, 0.45]],
    max: 3,
    shop: true,
    sleep: [[-1.5, 3.4, 0.45, "lie"], [0.0, 3.5, 0.45, "lie"], [1.5, 3.3, 0.45, "lie"]],
    sit: [[-1.0, 2.0, 0.45, "sit", 1, 0], [1.0, 2.4, 0.45, "sit", -1, 0], [0, 0.5, 0.45, "sit", 0, 1]],
    day: [[0.5, -3.3, 0.45, "tawar"], [-2.5, -3.0, 0.45, "sit"], [2.4, 1.0, 0.45, "sit", -1, 0]],
  },
  // three bays under one roof; the third's front is modelled shut, so only its back door
  kedai_deret: {
    stairs: [
      { bx: -5.15, foot: -6.84, head: -6.0, top: 0.8, w: 0.9 },
      { bx: 0, foot: -6.84, head: -6.0, top: 0.8, w: 0.9 },
      { bx: -5, foot: 4.94, head: 4.1, top: 0.92, w: 0.9 },
      { bx: 0, foot: 4.94, head: 4.1, top: 0.92, w: 0.9 },
      { bx: 5, foot: 4.94, head: 4.1, top: 0.92, w: 0.9 },
    ],
    doors: [
      { bx: -5, by: -4, z: 0.92, w: 4.0, h: 2.2, side: "S", shutters: true },
      { bx: 0, by: -4, z: 0.92, w: 4.0, h: 2.2, side: "S", shutters: true },
      { bx: 5, by: 4, z: 0.92, w: SHOP_DOOR, h: 2.0, side: "N" },
      { bx: 0, by: 4, z: 0.92, w: SHOP_DOOR, h: 2.0, side: "N" },
      { bx: -5, by: 4, z: 0.92, w: SHOP_DOOR, h: 2.0, side: "N" },
    ],
    rooms: [
      [-7.5, -2.5, -4, 4, 0.92],
      [-2.5, 2.5, -4, 4, 0.92],
      [2.5, 7.5, -4, 4, 0.92],
    ],
    max: 3,
    shop: true,
    sleep: [[-5, 2.0, 0.92, "lie"], [0, 2.2, 0.92, "lie"], [5, 2.0, 0.92, "lie"]],
    sit: [[-5, 1.0, 0.92, "sit", 0, -1], [0, 0.5, 0.92, "sit", 0, -1], [5, 1.0, 0.92, "sit", 0, -1]],
    day: [[-5, -5.2, 0.8, "sit"], [0, -3.0, 0.92, "tawar"], [5, 2.0, 0.92, "sit", 0, 1]],
  },
  // the scholar's compound of scripts/blender/rumah_ulama.py: the rumah ibu (its one door, off the serambi) is the
  // family's; by day the ulama sits at the back of the balai pengajian with his students at their book rests, which
  // anyone may walk into; at night all four sleep in the rumah ibu
  rumah_ulama: {
    stairs: [
      { bx: 0, foot: -7.15, head: -5.65, top: 1.45, w: 1.0 },
      { bx: 10, foot: -5.05, head: -3.85, top: 1.0, w: 1.0 },
    ],
    doors: [{ bx: 0, by: -3, z: 1.8, w: 1.0, h: 2.1, side: "S" }],
    rooms: [[-4.2, 4.2, -3, 3, 1.8]],
    max: 4,
    always: true,
    sleep: [[-3.0, 1.2, 1.8, "lie"], [-1.5, 1.3, 1.8, "lie"], [0.5, 1.2, 1.8, "lie"], [2.0, 1.1, 1.8, "lie"]],
    sit: [[-2.0, 0.2, 1.8, "sit", 1, 0], [-0.4, 0.8, 1.8, "sit", 0, -1], [1.2, 0.2, 1.8, "sit", -1, 0], [-1.6, -4.3, 1.45, "sit"]],
    day: [[10, 1.1, 1.2, "sit"], [8.67, -1.55, 1.0, "sit", 0, 1], [10.0, -1.55, 1.0, "sit", 0, 1], [11.33, -2.75, 1.0, "sit", 0, 1]],
  },
  // the smith's open shed of scripts/blender/pandai.py: no doors, nobody sleeps there, and by day it is never left
  // unminded: someone at the bench selling, the smith at his anvil (SEAT there), his helper at the bellows (BELLOWS);
  // any of them sells and forges (trade.ts)
  pandai_besi: {
    doors: [],
    rooms: [],
    max: 3,
    stall: true,
    always: true,
    sleep: [],
    sit: [],
    day: [[1.8, -0.75, 0, "tawar"], [-0.5, 0.55, 0, "tempa"], [-2.65, 1.55, 0, "embus", 1, 0]],
  },
  // an open stall: no doors, the trader by day (the Pasar's stalls of each trade share its frame)
  gerai: {
    doors: [],
    rooms: [],
    max: 2,
    stall: true,
    sleep: [],
    sit: [],
    day: [[0.3, 0.5, 0, "sit"], [-0.6, 0.2, 0, "tawar"]],
  },
};
// the Pasar's stalls of each trade share the fruit stall's frame (set before the names, or they would have no traders)
for (const k of ["gerai_ikan", "gerai_beras", "gerai_sirih", "gerai_rempah"]) HOUSES[k] = HOUSES.gerai;
export const HOUSE_NAMES: ReadonlySet<string> = new Set(Object.keys(HOUSES));

/** a placed house, in game coordinates (World.housesNear) */
export interface HouseAt {
  /** the placement's index: the key for its state */
  i: number;
  asset: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export type DayPart = "day" | "evening" | "night";
/** f: the day's fraction, 0 at midnight */
export function dayPart(f: number): DayPart {
  if (f < 0.24 || f >= 0.875) return "night";
  if (f >= 0.77) return "evening";
  return "day";
}

/** 0..1 from a house's spot and a salt: the same answer every visit */
export function hash01(x: number, z: number, salt = 0): number {
  let h = Math.imul(Math.round(x * 10) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul(Math.round(z * 10) + salt * 7919, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * Every household lights its lamp at its own hour of the evening (and puts it out at its own hour before dawn), the
 * same hour for the person you see lighting it, the windows and the light thrown on the ground. All in fractions of
 * the day; motion.ts reads the same numbers in the shader, with this hash.
 */
export const LAMP = {
  /** the first hour a lamp is lit, and how far the rest are spread */
  from: 0.775,
  span: 0.09,
  /** a person is at the lamp this long before it is lit (the clip is four seconds) */
  lead: 0.0033,
  /** a lamp takes this long to catch */
  soft: 0.0015,
  /** the earliest a lamp is put out before dawn, and the spread */
  out: 0.2,
  outSpan: 0.06,
};
export const lampHour = (x: number, z: number) => LAMP.from + LAMP.span * hash01(x, z, 31);
export const lampOut = (x: number, z: number) => LAMP.out + LAMP.outSpan * hash01(x, z, 32);
/** 0..1: how lit the household's lamp is at day fraction f */
export function lampGlow(f: number, x: number, z: number): number {
  const on = lampHour(x, z);
  if (f >= 0.5) return Math.min(1, Math.max(0, (f - on) / LAMP.soft));
  const off = lampOut(x, z);
  return 1 - Math.min(1, Math.max(0, (f - off) / LAMP.soft));
}
/** someone is at the lamp with the taper, about to light it */
export const lampLighting = (f: number, x: number, z: number) => {
  const on = lampHour(x, z);
  return f >= on - LAMP.lead && f < on;
};

/** one verandah house in eight is an orang besar's: the first of its household is him (most have grown, tumbuh.ts) */
export const isHeadman = (h: HouseAt) => (h.asset === "rumah_serambi" || h.asset === "rumah_besar") && hash01(h.x, h.z, 23) < 0.125;

/** how many live in the house (0: empty) */
export function household(h: HouseAt): number {
  const k = HOUSES[h.asset];
  if (!k) return 0;
  if (k.always) return k.max;
  if (hash01(h.x, h.z, 1) >= HOMES.occupied) return 0;
  return 1 + Math.floor(hash01(h.x, h.z, 2) * k.max);
}

/** of those, is person n at home by day (the rest are out about the town) */
export function homeByDay(h: HouseAt, n: number): boolean {
  return hash01(h.x, h.z, 10 + n) < 0.6;
}

/** how many are at home now */
export function atHome(h: HouseAt, part: DayPart): number {
  const n = household(h);
  if (HOUSES[h.asset]?.stall) return part === "day" ? n : 0;
  if (part !== "day") return n;
  let k = 0;
  if (HOUSES[h.asset].always) return n;
  for (let j = 0; j < n; j++) if (homeByDay(h, j)) k++;
  return k;
}

/** the door is barred from inside: someone home, and it is night. A shop's shutters are up and barred from dusk. */
export function isBarred(h: HouseAt, part: DayPart, forced: boolean, shutters = false): boolean {
  if (forced) return false;
  if (shutters) return part !== "day";
  return part === "night" && household(h) > 0;
}

/** a point of the house's Blender frame (bx, by, height) in game coordinates (as World.boxesOf turns its cells) */
export function toWorld(h: HouseAt, bx: number, by: number, bz: number): { x: number; y: number; z: number } {
  const lx = bx;
  const lz = -by;
  const c = Math.cos(h.yaw);
  const s = Math.sin(h.yaw);
  return { x: h.x - (lx * c + lz * s), y: h.y + bz, z: h.z - (-lx * s + lz * c) };
}
/** a game point in the house's Blender frame */
export function toHouse(h: HouseAt, x: number, z: number): { bx: number; by: number } {
  const dx = h.x - x;
  const dz = h.z - z;
  const c = Math.cos(h.yaw);
  const s = Math.sin(h.yaw);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return { bx: lx, by: -lz };
}
/**
 * The way out of a house by its front door, in its Blender frame: from inside, over the sill (down onto the serambi or
 * the landing at the stair's top), down the stair to the ground before it. Each point is x, y and the height stood at
 * there (null: the ground). It starts as far into the room behind the door as goes (up to 1.6 m), beyond where the door
 * swings open for them (HOMES.open): whoever comes out is seen to come through the door, and whoever goes in is out of
 * sight once it swings to behind them. Null for a stall, which has no door.
 */
export function wayOut(k: HouseKind): [number, number, number | null][] | null {
  const front = k.doors.filter((d) => d.side === "S");
  if (!front.length) return null;
  const d = front.reduce((a, b) => (Math.abs(b.bx) < Math.abs(a.bx) ? b : a));
  // the stair down from this door: going down toward -y, the one nearest across
  const st = (k.stairs ?? []).filter((s) => s.foot < s.head && Math.abs(s.bx - d.bx) < 2.5).sort((a, b) => Math.abs(a.bx - d.bx) - Math.abs(b.bx - d.bx))[0];
  const deep = [1.6, 1.1].find((t) => k.rooms.some(([x0, x1, y0, y1]) => d.bx > x0 + 0.3 && d.bx < x1 - 0.3 && d.by + t > y0 && d.by + t < y1 - 0.3)) ?? 0.5;
  const out: [number, number, number | null][] = [
    [d.bx, d.by + deep, d.z],
    [d.bx, d.by, d.z],
  ];
  if (st) {
    if (d.by - 0.35 > st.head + 0.05) out.push([d.bx, d.by - 0.35, st.top]);
    out.push([st.bx, st.head, st.top], [st.bx, st.foot, 0], [st.bx, st.foot - 0.7, null]);
  } else out.push([d.bx, d.by - 0.4, 0], [d.bx, d.by - 1.0, null]);
  return out;
}

/** a Blender-frame direction as a game facing (atan2 of the game direction, as the figures use) */
export function facing(h: HouseAt, fx: number, fy: number): number {
  const a = toWorld(h, 0, 0, 0);
  const b = toWorld(h, fx, fy, 0);
  return Math.atan2(b.x - a.x, b.z - a.z);
}

/** the room of house h the game point is in (its index), or -1 */
export function roomAt(h: HouseAt, x: number, y: number, z: number): number {
  const k = HOUSES[h.asset];
  if (!k) return -1;
  const { bx, by } = toHouse(h, x, z);
  return k.rooms.findIndex(([x0, x1, y0, y1, f]) => bx > x0 && bx < x1 && by > y0 && by < y1 && y > h.y + f - 0.4 && y < h.y + f + 2.2);
}

interface HouseState {
  /** rummaged through once already */
  looted: boolean;
  forced: boolean;
  /** woken by a forced door (a sleeping house otherwise sleeps on) */
  woke: boolean;
  /** cried out: they crouch where they are, afraid, for the rest of the visit */
  shouted: boolean;
}

export interface LiveDoor {
  key: string;
  house: HouseAt;
  door: Door;
  /** 0 shut .. HOMES.wide */
  angle: number;
  barred: boolean;
  /** the hinge in game coordinates and the leaf's game facing when shut */
  hinge: { x: number; y: number; z: number };
  yaw: number;
  mid: Vec2;
  /** the shut leaf's solid parts (in the level's colliders while the door is live); squashed out of the way when open */
  boxes: Box[];
}

export interface HomeEvents {
  /** a household cried out here */
  shout: Vec2 | null;
  /** the live doors changed: the colliders want gathering again */
  doorsChanged: boolean;
}

const OUT = -1e4;

export class Homes {
  private state = new Map<number, HouseState>();
  /** the player's own rumah (its placement index): no family, never barred, the peti inside */
  own = -1;
  /** the houses of the named people (kenalan.ts): theirs alone, and not to be rummaged; and the day spots they have at work ("<house>:<spot>") */
  kin: ReadonlySet<number> = new Set();
  taken: ReadonlySet<string> = new Set();
  /** the part of the day at the last update */
  private part: DayPart = "day";
  houses: HouseAt[] = [];
  doors: LiveDoor[] = [];
  /** one slot per figure, as the crowd's */
  people: (Person | null)[] = [];

  private st(i: number): HouseState {
    let s = this.state.get(i);
    if (!s) this.state.set(i, (s = { looted: false, forced: false, woke: false, shouted: false }));
    return s;
  }

  /** the nearest houses changed (World.housesNear round the player): make their doors */
  setHouses(list: HouseAt[]): boolean {
    const next = list.filter((h) => h.asset in HOUSES).slice(0, HOMES.houses);
    const same = next.length === this.houses.length && next.every((h, i) => h.i === this.houses[i].i);
    if (same) return false;
    this.houses = next;
    const old = new Map(this.doors.map((d) => [d.key, d]));
    this.doors = [];
    for (const h of next)
      HOUSES[h.asset].doors.forEach((d, j) => {
        const key = `${h.i}:${j}`;
        const keep = old.get(key);
        if (keep) {
          this.doors.push(keep);
          return;
        }
        // the hinge at the doorway's left (seen from outside); an N door's leaf runs the other way
        const hx = d.side === "S" ? d.bx - d.w / 2 : d.bx + d.w / 2;
        const hinge = toWorld(h, hx, d.by, d.z);
        const m = toWorld(h, d.bx, d.by, d.z);
        const live: LiveDoor = {
          key,
          house: h,
          door: d,
          angle: 0,
          barred: false,
          hinge,
          yaw: h.yaw + Math.PI + (d.side === "S" ? 0 : Math.PI),
          mid: { x: m.x, z: m.z },
          boxes: [],
        };
        // the shut leaf as four short boxes, so a turned house's door is not one wide square
        const segs = Math.max(4, Math.ceil(d.w / 0.25));
        for (let k = 0; k < segs; k++) {
          const t = (k + 0.5) / segs;
          const q = toWorld(h, d.side === "S" ? hx + d.w * t : hx - d.w * t, d.by, d.z);
          const r = d.w / (2 * segs) + 0.03;
          live.boxes.push({ minX: q.x - r, maxX: q.x + r, minZ: q.z - r, maxZ: q.z + r, minY: q.y, maxY: q.y + d.h });
        }
        this.doors.push(live);
      });
    return true;
  }

  /**
   * Once a frame. f: the day's fraction; p: the player (y their feet), crouched; others: anyone else a door opens for;
   * kin: those of the houses going in or out at their own doors (y their feet), for whom a barred door is unbarred.
   */
  update(dt: number, f: number, p: { x: number; y: number; z: number }, crouched: boolean, others: Vec2[], kin: readonly { x: number; y: number; z: number }[] = []): HomeEvents {
    const part = dayPart(f);
    this.part = part;
    const ev: HomeEvents = { shout: null, doorsChanged: false };
    // doors: barred at night where someone sleeps; otherwise they swing open for whoever walks up
    for (const d of this.doors) {
      const s = this.st(d.house.i);
      const near = (q: Vec2) => Math.hypot(q.x - d.mid.x, q.z - d.mid.z) < HOMES.open;
      // the household lets its own in and out (home from the masjid): the palang off while they pass, and on again
      const home = kin.some((q) => near(q) && Math.abs(q.y - d.hinge.y) < 1.2);
      d.barred = d.house.i === this.own || home ? false : isBarred(d.house, part, s.forced, d.door.shutters);
      // shutters are down by day and up when barred; a door swings for whoever walks up
      const want = s.forced || home ? HOMES.wide : d.barred ? 0 : d.door.shutters || near(p) || others.some(near) ? HOMES.wide : 0;
      const step = HOMES.swing * dt;
      d.angle = want > d.angle ? Math.min(want, d.angle + step) : Math.max(want, d.angle - step);
      const shut = d.angle < 0.45;
      for (let k = 0; k < d.boxes.length; k++) {
        const b = d.boxes[k];
        const top = shut ? d.hinge.y + d.door.h : OUT;
        const bottom = shut ? d.hinge.y : OUT;
        if (b.maxY !== top) {
          b.maxY = top;
          b.minY = bottom;
        }
      }
    }
    // walking in on a household
    for (const h of this.houses) {
      const n = h.i === this.own || this.kin.has(h.i) ? 0 : atHome(h, part);
      if (!n) continue;
      const s = this.st(h.i);
      if (s.shouted || roomAt(h, p.x, p.y, p.z) < 0) continue;
      if (part === "day" && HOUSES[h.asset].shop) continue; // the shop is open: walk in
      const asleep = part === "night" && !s.woke;
      if (asleep && crouched) continue;
      s.shouted = true;
      s.woke = true;
      ev.shout = { x: h.x, z: h.z };
    }
    this.placePeople(part, f);
    return ev;
  }

  /** the barred door within reach of p (from outside), if any */
  barredNear(p: Vec2): LiveDoor | null {
    let best: LiveDoor | null = null;
    let bd: number = HOMES.reach;
    for (const d of this.doors) {
      if (!d.barred) continue;
      const k = Math.hypot(p.x - d.mid.x, p.z - d.mid.z);
      if (k < bd) {
        bd = k;
        best = d;
      }
    }
    return best;
  }

  /** the palang broke: the door stays open, and the sleepers may have woken */
  force(d: LiveDoor, rand: () => number = Math.random) {
    const s = this.st(d.house.i);
    s.forced = true;
    if (rand() < HOMES.wake) s.woke = true;
  }

  /** the player is in a room of their own rumah */
  atOwn(p: { x: number; y: number; z: number }): HouseAt | null {
    const h = this.houses.find((q) => q.i === this.own);
    return h && roomAt(h, p.x, p.y, p.z) >= 0 ? h : null;
  }

  /** a house the player is inside and may rummage through (not their own, not yet done, not the scholar's) */
  lootable(p: { x: number; y: number; z: number }): HouseAt | null {
    for (const h of this.houses) {
      if (h.i === this.own || this.kin.has(h.i) || HOUSES[h.asset].always || HOUSES[h.asset].stall) continue;
      const s = this.st(h.i);
      if (s.looted || roomAt(h, p.x, p.y, p.z) < 0) continue;
      // not under the eyes of a household that is awake (a sleeping one, or an empty house, is fair game)
      if (atHome(h, this.part) > 0 && !(this.part === "night" && !s.woke)) continue;
      return h;
    }
    return null;
  }

  /**
   * Rummage through h: it is done for good, and a sleeping household may stir (and cry out on the next update).
   * Returns a 0..1 source of the house's own, for what is found (trade.lootOf).
   */
  rummage(h: HouseAt, rand: () => number = Math.random): () => number {
    const s = this.st(h.i);
    s.looted = true;
    if (atHome(h, "night") > 0 && rand() < HOMES.stir) s.woke = true;
    let k = 0;
    return () => hash01(h.x, h.z, 50 + k++);
  }

  /** a household that cried out (for tests and the HUD) */
  shouted(i: number): boolean {
    return this.state.get(i)?.shouted ?? false;
  }

  private placePeople(part: DayPart, f: number) {
    const out: Person[] = [];
    for (const h of this.houses) {
      const k = HOUSES[h.asset];
      const n = h.i === this.own || this.kin.has(h.i) ? 0 : household(h);
      const s = this.st(h.i);
      const spots = part === "night" ? (s.woke ? k.sit : k.sleep) : part === "evening" ? k.sit : k.day;
      if (!spots.length || (k.stall && part !== "day")) continue;
      let used = 0;
      for (let j = 0; j < n && out.length < HOMES.people; j++) {
        if (part === "day" && !k.stall && !k.always && !homeByDay(h, j)) continue;
        if (part === "day" && this.taken.has(`${h.i}:${used % spots.length}`)) {
          used++;
          continue;
        }
        const sp = spots[used++ % spots.length];
        // the evening's first task: the household's eldest stands at the lamp with a taper until it is lit
        const lighting = j === 0 && part === "evening" && !k.stall && !s.shouted && lampLighting(f, h.x, h.z);
        const at = toWorld(h, sp[0], sp[1], sp[2]);
        const lie = sp[3] === "lie" && !s.shouted;
        // (sitting at home is cross-legged on the floor)
        const pose: Anim = s.shouted ? "crouchIdle" : sp[3] === "lie" ? "idle" : sp[3] === "sit" ? "bersila" : sp[3];
        const doing: Anim = lighting ? "light" : pose;
        out.push({
          road: -1,
          s: 0,
          dir: 1,
          side: 0,
          speed: 0,
          x: at.x,
          y: at.y + (lie ? 0.12 : 0),
          z: at.z,
          yaw: facing(h, sp[4] ?? 0, sp[5] ?? -1),
          idle: 0,
          fear: 0,
          from: null,
          pace: 0,
          cower: s.shouted,
          pose: doing,
          lie,
          house: h.i,
          asset: h.asset,
          // the first of the scholar's household is the ulama himself, the rest his family and students
          ulama: h.asset === "rumah_ulama" && j === 0,
          penghulu: isHeadman(h) && j === 0,
          // the hammer and the bellows are a man's work here, done bare to the waist (pandai: the smith's own figure)
          kind: STATIONED.has(doing) ? "pandai" : undefined,
        });
      }
    }
    while (this.people.length < HOMES.people) this.people.push(null);
    for (let i = 0; i < this.people.length; i++) this.people[i] = out[i] ?? null;
  }
}

// ---------------------------------------------------------------- the doors' meshes

/** A leaf for each live door: planks on two battens, hung at its hinge, and the palang across inside while barred. */
export class DoorView {
  readonly root = new THREE.Group();
  private made = new Map<string, { g: THREE.Group; bar: THREE.Object3D }>();
  private wood = new THREE.MeshLambertMaterial({ color: 0x6e4a2c });
  private dark = new THREE.MeshLambertMaterial({ color: 0x3e2a18 });
  private geos: THREE.BufferGeometry[] = [];

  constructor() {
    this.root.name = "doors";
  }

  sync(doors: LiveDoor[]) {
    const live = new Set<string>();
    for (const d of doors) {
      live.add(d.key);
      let m = this.made.get(d.key);
      if (!m) {
        m = this.make(d);
        this.made.set(d.key, m);
      }
      if (d.door.shutters) {
        m.g.rotation.y = d.yaw;
        m.g.visible = d.angle < 0.45;
      } else m.g.rotation.y = d.yaw + d.angle;
      m.bar.visible = d.barred;
    }
    for (const [k, m] of this.made)
      if (!live.has(k)) {
        this.root.remove(m.g);
        this.made.delete(k);
      }
  }

  private geo(g: THREE.BufferGeometry) {
    this.geos.push(g);
    return g;
  }

  private make(d: LiveDoor) {
    const { w, h } = d.door;
    const g = new THREE.Group();
    g.position.set(d.hinge.x, d.hinge.y, d.hinge.z);
    // the leaf runs along the group's +x from the hinge; planks with a gap of shadow between (a shop front: many boards)
    const n = d.door.shutters ? Math.max(3, Math.round(w / 0.3)) : 3;
    const pw = (w - 0.02) / n;
    for (let k = 0; k < n; k++) {
      const plank = new THREE.Mesh(this.geo(new THREE.BoxGeometry(pw - 0.012, h - 0.04, 0.045)), this.wood);
      plank.position.set(0.01 + pw * (k + 0.5), h / 2, 0);
      plank.castShadow = plank.receiveShadow = true;
      g.add(plank);
    }
    for (const y of [0.35, h - 0.35]) {
      const batten = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w - 0.1, 0.1, 0.03)), this.dark);
      batten.position.set(w / 2, y, -0.035); // on the inner face (the leaf swings in toward -z)
      g.add(batten);
    }
    const bar = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w + 0.25, 0.09, 0.08)), this.dark);
    bar.position.set(w / 2, h * 0.5, -0.1);
    g.add(bar);
    this.root.add(g);
    return { g, bar };
  }

  dispose() {
    for (const g of this.geos) g.dispose();
    this.wood.dispose();
    this.dark.dispose();
    this.root.removeFromParent();
  }
}

