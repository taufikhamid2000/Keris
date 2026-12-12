// Pandai besi: the smith's forge, where a blade the player owns is made better. Each blade goes to the anvil twice,
// and each time the smith works on what that blade lacks (weapons.ts says what each is like):
//
//   keris   quick and quiet but light in the hand: honed, two light strikes kill; re-forged, a heavy thrust kills
//           and the parry opens wider
//   tombak  long but slow: a lighter head thrusts quicker; a new, longer head reaches further and two thrusts kill
//   parang  heavy but loud: honed, its cut is quiet; re-forged and balanced, it cuts quicker and parries longer
//
// The steps are set values, not sums, so each is read straight off the table. Pure data and rules (no DOM, no
// three.js), so forge.test.ts covers them; the wallet keeps how far each blade has been taken (trade.ts).
import { WEAPONS, WEAPON_IDS, type WeaponDef, type WeaponId } from "./weapons";

/** the most times a blade goes to the anvil */
export const FORGE_MAX = 2;

export interface ForgeStep {
  /** what the smith asks, in pitis */
  price: number;
  /** the blade's numbers this step sets (on top of those before it) */
  set: Partial<WeaponDef>;
}

export const FORGE: Record<WeaponId, readonly [ForgeStep, ForgeStep]> = {
  keris: [
    { price: 40, set: { damage: 1.5 } },
    { price: 90, set: { heavyDamage: 3, parry: 1.15 } },
  ],
  tombak: [
    { price: 35, set: { dur: 0.5, hitAt: 0.22, heavyDur: 0.65, heavyHitAt: 0.2 } },
    { price: 70, set: { damage: 1.5, reach: 3.7 } },
  ],
  parang: [
    { price: 25, set: { hear: 10 } },
    { price: 55, set: { dur: 0.5, hitAt: 0.2, heavyDur: 0.72, heavyHitAt: 0.21, parry: 0.95 } },
  ],
};

const tierOf = (n: number) => Math.max(0, Math.min(FORGE_MAX, Math.floor(n)));

/** A blade as it is after `tier` visits to the smith. */
export function forgedWeapon(id: WeaponId, tier = 0): WeaponDef {
  let w = WEAPONS[id];
  for (let k = 0; k < tierOf(tier); k++) w = { ...w, ...FORGE[id][k].set };
  return w;
}

/** The smith's price for the next step of a blade now at `tier` (before any greeting), or null when it is done. */
export function forgePrice(id: WeaponId, tier: number): number | null {
  const t = tierOf(tier);
  return t < FORGE_MAX ? FORGE[id][t].price : null;
}

/** How far each blade has been forged, from the save: known blades only, whole steps up to FORGE_MAX, the keris and owned blades only. */
export function cleanForged(v: unknown, owned: readonly string[]): Partial<Record<WeaponId, number>> {
  const out: Partial<Record<WeaponId, number>> = {};
  if (!v || typeof v !== "object") return out;
  for (const id of WEAPON_IDS) {
    const n = (v as Record<string, unknown>)[id];
    if (typeof n !== "number" || !Number.isFinite(n) || (id !== "keris" && !owned.includes(id))) continue;
    const t = tierOf(n);
    if (t > 0) out[id] = t;
  }
  return out;
}
