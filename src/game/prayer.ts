// Solat dan silat: the life of the town at its set hours.
//
// The five prayers: at each, the beduk is struck and the azan called from the masjid and the surau; the folk go in
// and stand in rows behind the imam, facing the qibla (each hall's +Y, the mihrab wall), and the streets go quiet
// while it lasts. On Friday the midday prayer is the Jumaat: the masjid fills, the surau stand empty.
//
// Silat: in the cool of the morning and after Asar, young men practise in pairs in a gelanggang by the balairung,
// the guru calling the moves. Pure data and timing; engine/village.ts places and draws the people.
import type { Anim } from "./models";

/** each prayer's start (a fraction of the day: 0 midnight) */
export const PRAYERS = [
  { id: "subuh", f: 0.215 },
  { id: "zohor", f: 0.545 },
  { id: "asar", f: 0.685 },
  { id: "maghrib", f: 0.8 },
  { id: "isyak", f: 0.855 },
] as const;
export type PrayerId = (typeof PRAYERS)[number]["id"] | "jumaat";

/** how long the folk are at prayer (a share of the day: about 50 minutes); halls this near the player fill */
export const PRAYER = { last: 0.035, near: 140, halls: 3, most: 70, hear: 450 };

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

/** the prayer on at f (and how far into it, 0..1), or null */
export function prayerAt(f: number, friday: boolean): { id: PrayerId; k: number } | null {
  for (const p of PRAYERS)
    if (f >= p.f && f < p.f + PRAYER.last) return { id: friday && p.id === "zohor" ? "jumaat" : p.id, k: (f - p.f) / PRAYER.last };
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

/** the posture by seconds into the prayer, two rakaat and a sitting over and over; the imam leads by a beat */
export function prayerPose(t: number, imam: boolean): Anim {
  const one = RAKAAT.reduce((s, [, d]) => s + d, 0);
  let c = (t + (imam ? 0.6 : 0)) % (one * 2 + SITTING);
  if (c >= one * 2) return "tahiyat";
  c %= one;
  for (const [a, d] of RAKAAT) {
    if (c < d) return a;
    c -= d;
  }
  return "qiyam";
}

// ---------------------------------------------------------------- silat

/** the hours of practice (fractions of the day) */
export const SILAT = { times: [[0.29, 0.36], [0.71, 0.78]] as [number, number][], pairs: 3, gap: 2.6, apart: 1.3, beat: 1.1, see: 130, hear: 12 };

export const silatOn = (f: number) => SILAT.times.some(([a, b]) => f >= a && f < b);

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
