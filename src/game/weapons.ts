// Senjata: the blade in hand. The keris is always carried; a tombak (spear) and a parang (cleaver) are bought at the
// shops, switched with B (right stick click) or in the pause menu's gear tab, and drawn into the hand while fighting.
// Two more things are owned the same way but are not blades: the sumpit (blowpipe; owning one fills the tool belt
// with damak each time out) and the kail (rod and line, for fishing). See tools.ts and engine.ts.
// Pure data, so menus and tests use it without three.js.

export type WeaponId = "keris" | "tombak" | "parang";
export const WEAPON_IDS: readonly WeaponId[] = ["keris", "tombak", "parang"];
/** what can be owned: the blades, the sumpit and the kail */
export type ArmId = WeaponId | "sumpit" | "kail";
export const ARM_IDS: readonly ArmId[] = ["keris", "tombak", "parang", "sumpit", "kail"];

export interface WeaponDef {
  /** reach of a strike (m), and the half-angle in front it lands in (rad) */
  reach: number;
  arc: number;
  /** a light strike: its length (s), when in it the blow lands, its damage */
  dur: number;
  hitAt: number;
  damage: number;
  /** a heavy strike: hold this long, then dur / hitAt / damage, and how long it staggers */
  hold: number;
  heavyDur: number;
  heavyHitAt: number;
  heavyDamage: number;
  stagger: number;
  /** a heavy blow throws the guard back this far (m) */
  shove: number;
  /** the parry window, as a share of the keris's */
  parry: number;
  /** guards this close to a struck guard hear it */
  hear: number;
}

/**
 * keris: quick, the widest parry window, quiet.
 * tombak: reach past a guard's (he must close in), but slow and narrow, a smaller parry; a heavy thrust shoves him off.
 * parang: two light cuts or one heavy blow kill, but every cut is slow and loud and the parry is short.
 */
export const WEAPONS: Record<WeaponId, WeaponDef> = {
  keris: { reach: 2.3, arc: 1.0, dur: 0.45, hitAt: 0.15, damage: 1, hold: 0.45, heavyDur: 0.6, heavyHitAt: 0.15, heavyDamage: 2, stagger: 1.2, shove: 0, parry: 1, hear: 9 },
  tombak: { reach: 3.4, arc: 0.55, dur: 0.6, hitAt: 0.28, damage: 1, hold: 0.55, heavyDur: 0.75, heavyHitAt: 0.25, heavyDamage: 2, stagger: 1.4, shove: 1.6, parry: 0.75, hear: 9 },
  parang: { reach: 2.1, arc: 1.2, dur: 0.6, hitAt: 0.24, damage: 2, hold: 0.6, heavyDur: 0.85, heavyHitAt: 0.25, heavyDamage: 3, stagger: 1.2, shove: 0, parry: 0.8, hear: 15 },
};

/** a sumpit's darts each time out, and the most the belt holds */
export const DARTS = 6;
export const DARTS_MAX = 10;
/** a dart: how far it flies (m), and how long the guard it hits sleeps (s) */
export const DART = { range: 55, sleep: 14 };

export const isWeapon = (v: unknown): v is WeaponId => (WEAPON_IDS as readonly unknown[]).includes(v);
export const isArm = (v: unknown): v is ArmId => (ARM_IDS as readonly unknown[]).includes(v);

/** the next owned blade after `cur` (the keris is always owned) */
export function nextWeapon(owned: readonly ArmId[], cur: WeaponId): WeaponId {
  const have = WEAPON_IDS.filter((w) => w === "keris" || owned.includes(w));
  const i = have.indexOf(cur);
  return have[(i + 1) % have.length];
}
