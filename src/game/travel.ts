// Perjalanan: hire a perahu tambang from the pause map to a stop already reached, for a few pitis
// and the hours the journey would take. Not with guards on the player's trail, nor swimming, carrying or in a fight.
// Pure data and rules; engine/map.ts does the move.
import type { Vec2 } from "./logic";
import { REGIONS } from "./melaka";
import { planToGame } from "./roads";

export interface Stop {
  id: string;
  /** [Malay, English] */
  name: [string, string];
  at: Vec2;
}

/** the named places of the land (not the sea, nor the great wilds), and the Istana */
export const STOPS: Stop[] = [
  ...REGIONS.filter((r) => !r.big && !r.water).map((r) => ({ id: r.name[1].toLowerCase().replace(/[^a-z]+/g, "_"), name: r.name, at: planToGame(r.u, r.v) })),
  { id: "istana", name: ["Istana Sultan", "The Sultan's Istana"], at: { x: -406.7, z: -366.7 } },
];

/** a stop is the player's to travel to once they have been this close */
export const STOP_KNOWN = 70;
/** pitis per km (at least TRAVEL.min); the journey's pace in m/s of the day's clock */
export const TRAVEL = { perKm: 3, min: 2, pace: 1.6, near: 40 };

// Show the departure, then cut to the booked stop, including the inland part of the trip.
// The village pangkalan in placements.json faces into the Melaka river. Its ladder is 8 m out.
export const JETTY = { x: 86.1, z: 330.75, yaw: -132.1 };
export const FERRY_SECONDS = 7;
const normal = { x: -Math.sin(JETTY.yaw * Math.PI / 180), z: -Math.cos(JETTY.yaw * Math.PI / 180) };
const upstream = { x: -normal.z, z: normal.x };

export function ferryDirection(to: Vec2): 1 | -1 {
  return (to.x - JETTY.x) * upstream.x + (to.z - JETTY.z) * upstream.z > 0 ? 1 : -1;
}

/** Start beside the landing, pull away from the piles, then turn along the channel. */
export function ferryAt(seconds: number, dir: 1 | -1) {
  const t = Math.max(0, Math.min(1, seconds / FERRY_SECONDS));
  const u = t * (0.45 + 0.55 * t);
  const along = dir * 26 * u;
  const out = 12 + 12 * u * (2 - u);
  const x = JETTY.x + normal.x * out + upstream.x * along;
  const z = JETTY.z + normal.z * out + upstream.z * along;
  const dx = 24 * (1 - u) * normal.x + dir * 26 * upstream.x;
  const dz = 24 * (1 - u) * normal.z + dir * 26 * upstream.z;
  // The landing is behind the boat in the opening shot. Drift back to see the bend ahead.
  const side = 6 - 2 * u;
  const back = dir * (2 + 5 * u);
  return {
    x, z, yaw: Math.atan2(dx, dz),
    eyeX: x + normal.x * side - upstream.x * back,
    eyeZ: z + normal.z * side - upstream.z * back,
    eyeY: 2.3 + 1.5 * u,
    fade: Math.max(0, 1 - Math.min(t, 1 - t) * 10),
  };
}

export const stopById = (id: string) => STOPS.find((s) => s.id === id) ?? null;

/** the fare from here to a stop */
export function fare(from: Vec2, to: Vec2): number {
  return Math.max(TRAVEL.min, Math.round((Math.hypot(to.x - from.x, to.z - from.z) / 1000) * TRAVEL.perKm));
}

/** hours the journey takes */
export function hoursFor(from: Vec2, to: Vec2): number {
  return Math.hypot(to.x - from.x, to.z - from.z) / TRAVEL.pace / 3600;
}

/** stops newly reached from here */
export function reached(p: Vec2, known: readonly string[]): string[] {
  return STOPS.filter((s) => !known.includes(s.id) && Math.hypot(s.at.x - p.x, s.at.z - p.z) < STOP_KNOWN).map((s) => s.id);
}

export const cleanStops = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === "string" && !!stopById(s)))] : []);
