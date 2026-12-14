// Pakaian: what the player wears. His own dark clothes are always his; other sets are bought at the cloth sellers (trade.ts)
// and kept for good, and changed in the pause menu's gear tab. They are dyes over the same figure (cloth.ts), on foot and
// in the saddle, and change nothing but the look.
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

export const isOutfit = (v: unknown): v is OutfitId => (OUTFIT_IDS as readonly unknown[]).includes(v);
