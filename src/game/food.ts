// The two fishing seasons alternate each game day. Their timing, fish and sizes are game choices.
import { BAG_MAX, bagRoom, cleanWallet, have, takeLoot, type Wallet } from "./trade";

export const SPECIES = {
  belanak: { season: "dry", big: false, min: 14, max: 32 },
  siakap: { season: "dry", big: true, min: 40, max: 85 },
  gelama: { season: "wet", big: false, min: 12, max: 30 },
  sembilang: { season: "wet", big: true, min: 35, max: 70 },
} as const;
export type Species = keyof typeof SPECIES;
export const fishIds = Object.keys(SPECIES) as Species[];
export const fishSeason = (days: number) => Math.floor(days) % 2 ? "wet" : "dry";
export type Fish = "ikan_segar" | "ikan_besar";
type Journal = Partial<Record<Species, { count: number; best: number }>>;
export type FishingWallet = Wallet & { catches?: Journal };

export function cleanFishingWallet(v: unknown): FishingWallet {
  const w = cleanWallet(v);
  const raw = (v as FishingWallet | null)?.catches;
  if (!raw) return w;
  const catches: Journal = {};
  for (const id of fishIds) {
    const entry = raw[id];
    if (!entry || !Number.isSafeInteger(entry.count) || entry.count < 1) continue;
    if (!Number.isInteger(entry.best) || entry.best < SPECIES[id].min || entry.best > SPECIES[id].max) continue;
    catches[id] = { count: entry.count, best: entry.best };
  }
  return Object.keys(catches).length ? { ...w, catches } : w;
}

/** Only a fish that fits in the bag goes in the book. The market and Dara still take the same items. */
export function catchFish(w: FishingWallet, days: number, big: boolean, roll: number) {
  const item = big ? "ikan_besar" : "ikan_segar";
  if (!bagRoom(w) || have(w, item) >= BAG_MAX) return null;
  const id = fishIds.find((i) => SPECIES[i].season === fishSeason(days) && SPECIES[i].big === big)!;
  const { min, max } = SPECIES[id];
  const cm = min + Math.floor(roll * (max - min + 1));
  const old = w.catches?.[id];
  const catches = { ...w.catches, [id]: { count: (old?.count ?? 0) + 1, best: Math.max(cm, old?.best ?? 0) } };
  return { id, cm, w: { ...takeLoot(w, { pitis: 0, items: [item] }), catches } };
}

export const GRILL = { seconds: 5, plain: 30, rice: 60 };
export const isFish = (id: string): id is Fish => id === "ikan_segar" || id === "ikan_besar";

/** Charge once, when the player eats. Standing up or reloading part way leaves everything raw. */
export function eatGrill(w: Wallet, fish: Fish, rice: boolean) {
  if (!have(w, fish) || (rice && !have(w, "nasi"))) return null;
  const bag = { ...w.bag };
  for (const id of rice ? [fish, "nasi" as const] : [fish]) {
    const left = have(w, id) - 1;
    if (left) bag[id] = left;
    else delete bag[id];
  }
  return { w: { ...w, bag }, seconds: rice ? GRILL.rice : GRILL.plain };
}
