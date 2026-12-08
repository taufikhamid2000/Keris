// Solat dan silat: the life of the town at its set hours.
//
// The five prayers: at each, the beduk is struck and the azan called from the masjid and the surau; the folk walk
// there and go in, sit in rows behind the imam until the iqamah, then stand and pray together, facing the qibla (each
// hall's +Y, the mihrab wall); after it they go home (jemaah.ts walks them). On Friday the midday prayer is the
// Jumaat: the masjid fills, the surau stand empty.
//
// Silat: in the cool of the morning and after Asar, young men practise in pairs in a gelanggang by the balairung,
// the guru calling the moves; they walk there beforehand and away after (gelanggang.ts), the afternoon's ending at
// the Maghrib azan. Pure data and timing.
import type { Anim } from "./models";

/** each prayer's start (a fraction of the day: 0 midnight) */
export const PRAYERS = [
  { id: "subuh", f: 0.215 },
  { id: "zohor", f: 0.545 },
  { id: "asar", f: 0.685 },
  { id: "maghrib", f: 0.8 },
  { id: "isyak", f: 0.87 },
] as const;
export type PrayerId = (typeof PRAYERS)[number]["id"] | "jumaat";

/**
 * Shares of the day: from the azan the folk gather for `gather` (about 50 minutes, so they can walk there), then
 * stand together for the prayer itself (`last`, about 50). The nearest `halls` within `near` of the player fill,
 * kept while within `keep`, with no more than `most` people all told; the azan is heard within `hear`.
 */
export const PRAYER = { gather: 0.035, last: 0.035, near: 140, keep: 175, halls: 3, most: 70, hear: 450 };

/** the halls: their inside (Blender metres, the hall centred on the origin), floor height, and how many it holds */
export const HALLS: Record<string, { w: number; d: number; floor: number; max: number }> = {
  masjid: { w: 16.4, d: 16.4, floor: 1.1, max: 60 },
  surau_kecil: { w: 4.8, d: 4.8, floor: 1.25, max: 8 },
  surau_serambi: { w: 6.8, d: 6.8, floor: 1.45, max: 14 },
  surau_sungai: { w: 5.2, d: 6.4, floor: 1.65, max: 10 },
};
export const HALL_NAMES = new Set(Object.keys(HALLS));

/** the day number since the open map began (DAY.start is part of the first) */
export const dayNumber = (dayT: number, length: number, start: number) => Math.floor(start + dayT / length);
/** the game's first day is a Thursday, so the next is Friday */
export const isFriday = (day: number) => ((day % 7) + 7) % 7 === 1;

/** the prayer whose time it is at f, from its azan to the end of the prayer, and how long since the azan (a share of the day), or null */
export function prayerAt(f: number, friday: boolean): { id: PrayerId; since: number } | null {
  for (const p of PRAYERS)
    if (f >= p.f && f < p.f + PRAYER.gather + PRAYER.last) return { id: friday && p.id === "zohor" ? "jumaat" : p.id, since: f - p.f };
  return null;
}

/** how full a hall is for this prayer (0..1): the Jumaat fills the masjid and empties the surau */
export function share(asset: string, id: PrayerId): number {
  const masjid = asset === "masjid";
  if (id === "jumaat") return masjid ? 1 : 0;
  if (id === "maghrib" || id === "isyak") return masjid ? 0.55 : 0.9;
  if (id === "subuh") return masjid ? 0.3 : 0.6;
  return masjid ? 0.4 : 0.7;
}

/**
 * The way into each hall, in its Blender frame: from just inside the door out to the ground before its steps, each
 * point x, y and the height stood at there (null: the ground). Up the steps, over the serambi and in by the middle
 * door (scripts/blender/masjid.py, surau.py).
 */
export const HALL_DOORS: Record<string, [number, number, number | null][]> = {
  masjid: [[0, -8.1, 1.1], [0, -9.0, 1.1], [0, -14.7, 1.1], [0, -17.0, 1.0], [0, -18.8, 0], [0, -20.2, null]],
  surau_kecil: [[0, -2.2, 1.25], [0, -2.8, 1.25], [0, -2.9, 1.2], [0, -4.1, 0], [0, -4.9, null]],
  surau_serambi: [[0, -3.2, 1.45], [0, -3.8, 1.45], [0, -4.2, 1.15], [0, -6.45, 1.15], [0, -7.7, 0], [0, -8.5, null]],
  surau_sungai: [[0, -3.0, 1.65], [0, -3.6, 1.65], [0, -3.7, 1.6], [0, -5.5, 0], [0, -6.3, null]],
};

/**
 * Where the n at prayer stand, in the hall's Blender frame: the imam alone before the mihrab, the rest in rows
 * behind him filled from the middle out, the first row first.
 */
export function rows(asset: string, n: number): { bx: number; by: number; imam: boolean }[] {
  const h = HALLS[asset];
  if (!h || n <= 0) return [];
  const out: { bx: number; by: number; imam: boolean }[] = [{ bx: 0, by: h.d / 2 - 0.9, imam: true }];
  const across = Math.max(1, Math.floor((h.w - 0.6) / 0.75));
  for (let r = 0; out.length < n; r++) {
    const by = h.d / 2 - 2.3 - r * 1.25;
    if (by < -h.d / 2 + 0.5) break;
    for (let i = 0; i < across && out.length < n; i++) {
      // from the middle out: 0, +1, -1, +2, -2 ...
      const j = i === 0 ? 0 : i % 2 ? (i + 1) / 2 : -i / 2;
      out.push({ bx: j * 0.75, by, imam: false });
    }
  }
  return out;
}

/** a rakaat's postures and the seconds each is held: standing, bowing, upright again, the two prostrations and the sitting between */
export const RAKAAT: [Anim, number][] = [
  ["qiyam", 6],
  ["rukuk", 2.8],
  ["idle", 1.8],
  ["sujud", 2.8],
  ["tahiyat", 1.8],
  ["sujud", 2.8],
];
/** the longer sitting that follows every second rakaat */
export const SITTING = 5;

const ONE = RAKAAT.reduce((s, [, d]) => s + d, 0);
/** seconds of two rakaat and the sitting after */
export const PRAYED = ONE * 2 + SITTING;

/** the posture by seconds into the prayer, two rakaat and a sitting over and over; the imam leads by a beat */
export function prayerPose(t: number, imam: boolean): Anim {
  const one = ONE;
  let c = (t + (imam ? 0.6 : 0)) % PRAYED;
  if (c >= one * 2) return "tahiyat";
  c %= one;
  for (const [a, d] of RAKAAT) {
    if (c < d) return a;
    c -= d;
  }
  return "qiyam";
}

// ---------------------------------------------------------------- silat

/**
 * The hours of practice (fractions of the day), and how long before each the pesilat set out to be there for its
 * start (`lead`, a share of the day: about 45 minutes, 36 seconds of play). Three pairs `gap` metres apart down
 * the gelanggang, the two of a pair `apart`; a move each `beat` seconds; seen within `see` metres, the guru heard
 * within `hear`.
 */
export const SILAT = { times: [[0.29, 0.36], [0.76, 0.8]] as [number, number][], lead: 0.03, pairs: 3, gap: 2.6, apart: 1.3, beat: 1.1, see: 130, hear: 12 };

export const silatOn = (f: number) => SILAT.times.some(([a, b]) => f >= a && f < b);
/** a practice about to begin: the pesilat are on their way to it */
export const silatSoon = (f: number) => SILAT.times.some(([a]) => f >= a - SILAT.lead && f < a);

/** the moves in turn, the one attacking and the one answering; then they change over */
const BOUT: [Anim, Anim][] = [
  ["kuda", "kuda"],
  ["tumbuk", "tangkis"],
  ["kuda", "kuda"],
  ["heavy", "roll"],
  ["kuda", "kuda"],
  ["tumbuk", "tangkis"],
  ["kena", "kunci"], // the striking arm is taken and locked
  ["kuda", "kuda"],
];

/** what each of a pair does on beat b: the two change over every bout */
export function silatPose(beat: number, pair: number): [Anim, Anim] {
  const b = beat + pair * 2;
  const [att, def] = BOUT[((b % BOUT.length) + BOUT.length) % BOUT.length];
  return Math.floor(b / BOUT.length) % 2 ? [def, att] : [att, def];
}
