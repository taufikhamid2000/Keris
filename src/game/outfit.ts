// Pakaian: what the player wears. His own dark clothes are always his; other sets are bought at the cloth sellers (trade.ts)
// and kept for good, and changed in the pause menu's gear tab. They are dyes over the same figure (cloth.ts), on foot and
// in the saddle, and change how soon a guard who sees him is sure of him: by day what the town wears passes, by dark
// what is dark does.
// Short jackets of scarlet, silk or cotton over a cloth: Barbosa (fact sheet H38). The sets and their colours are invented.
// Never royal yellow, and no gold: that was for the court.
import type { Dress } from "./cloth";

export type OutfitId = "pendekar" | "kapas" | "nila" | "sakhlat";
export const OUTFIT_IDS: readonly OutfitId[] = ["pendekar", "kapas", "nila", "sakhlat"];

/** each set's dyes (null: the figure as it was made) */
export const OUTFITS: Record<OutfitId, Dress | null> = {
  pendekar: null,
  // undyed cotton over dull green
  kapas: { skin: 0xffffff, baju: 0xd8d0bc, samping: 0x34452c, kepala: 0xcfc6b0 },
  // indigo over undyed cotton
  nila: { skin: 0xffffff, baju: 0x213a66, samping: 0xcfc6b0, kepala: 0x26325a },
  // scarlet broadcloth over dark blue
  sakhlat: { skin: 0xffffff, baju: 0x741c17, samping: 0x1e2a4a, kepala: 0x2a2a30 },
};

/** how fast a guard who sees him makes him out, by full light and in the dark (1: as before there were clothes to change) */
export const NOTICE: Record<OutfitId, { light: number; dark: number }> = {
  pendekar: { light: 1.1, dark: 0.9 },
  kapas: { light: 0.85, dark: 1.3 },
  nila: { light: 0.95, dark: 1 },
  sakhlat: { light: 1.35, dark: 1.15 },
};

/** how dark the district maps' dusk is, 0..1: the pendekar's own clothes make no difference in it */
export const DUSK = 0.5;

/** that share for the light he stands in: dark 0 (day, or by a flame) .. 1 (night) */
export function noticeMul(id: OutfitId, dark: number): number {
  const n = NOTICE[id];
  return n.light + (n.dark - n.light) * Math.max(0, Math.min(1, dark));
}

export const isOutfit = (v: unknown): v is OutfitId => (OUTFIT_IDS as readonly unknown[]).includes(v);
