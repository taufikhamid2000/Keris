// Perjalanan: fast travel on the open map. In 1511 one hired a perahu tambang (a ferry) along the coast and the river,
// or a bullock cart on the roads; so: from the pause map, to any stop the player has already reached, for a few pitis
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
