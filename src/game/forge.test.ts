import { describe, expect, it } from "vitest";
import { FORGE, FORGE_MAX, cleanForged, forgePrice, forgedWeapon } from "./forge";
import { WEAPONS, WEAPON_IDS, type WeaponDef } from "./weapons";
import { SHOPS, cleanWallet, defaultWallet, forge, forgeCost, type Wallet } from "./trade";
import { GUARD_HP } from "./engine/shared";
import { defaultSave, parseSave, serializeSave } from "./save";

const rich = (o: Partial<Wallet> = {}): Wallet => ({ ...defaultWallet(), pitis: 500, ...o });
/** light strikes to bring a fresh guard down */
const lights = (w: WeaponDef) => Math.ceil(GUARD_HP / w.damage);

describe("the smith's steps", () => {
  it("an unforged blade is the blade as it was", () => {
    for (const id of WEAPON_IDS) expect(forgedWeapon(id, 0)).toEqual(WEAPONS[id]);
  });
  it("each step changes only what it says, and the second keeps the first", () => {
    for (const id of WEAPON_IDS) {
      const one = forgedWeapon(id, 1);
      const two = forgedWeapon(id, 2);
      for (const k of Object.keys(WEAPONS[id]) as (keyof WeaponDef)[]) {
        expect(one[k]).toBe(k in FORGE[id][0].set ? FORGE[id][0].set[k] : WEAPONS[id][k]);
        expect(two[k]).toBe(k in FORGE[id][1].set ? FORGE[id][1].set[k] : one[k]);
      }
    }
  });
  it("every step makes the blade better and never worse", () => {
    const better: Record<keyof WeaponDef, 1 | -1> = { reach: 1, arc: 1, dur: -1, hitAt: -1, damage: 1, hold: -1, heavyDur: -1, heavyHitAt: -1, heavyDamage: 1, stagger: 1, shove: 1, parry: 1, hear: -1 };
    for (const id of WEAPON_IDS)
      for (let t = 1; t <= FORGE_MAX; t++) {
        const was = forgedWeapon(id, t - 1);
        const now = forgedWeapon(id, t);
        let gained = false;
        for (const k of Object.keys(better) as (keyof WeaponDef)[]) {
          expect(Math.sign(now[k] - was[k]) * better[k]).toBeGreaterThanOrEqual(0);
          gained ||= now[k] !== was[k];
        }
        expect(gained).toBe(true);
      }
  });
  it("a blow still lands inside its strike at every step", () => {
    for (const id of WEAPON_IDS)
      for (let t = 0; t <= FORGE_MAX; t++) {
        const w = forgedWeapon(id, t);
        expect(w.hitAt).toBeLessThan(w.dur);
        expect(w.heavyHitAt).toBeLessThan(w.heavyDur);
      }
  });
  it("does what the panel says", () => {
    expect(lights(WEAPONS.keris)).toBe(3);
    expect(lights(forgedWeapon("keris", 1))).toBe(2); // honed: two light strikes kill
    expect(forgedWeapon("keris", 2).heavyDamage).toBeGreaterThanOrEqual(GUARD_HP); // re-forged: a heavy thrust kills
    expect(forgedWeapon("keris", 2).parry).toBeGreaterThan(WEAPONS.keris.parry);
    expect(forgedWeapon("tombak", 1).dur).toBeLessThan(WEAPONS.tombak.dur);
    expect(lights(forgedWeapon("tombak", 2))).toBe(2);
    expect(forgedWeapon("tombak", 2).reach).toBeGreaterThan(WEAPONS.tombak.reach);
    expect(forgedWeapon("parang", 1).hear).toBeLessThan(WEAPONS.parang.hear);
    expect(forgedWeapon("parang", 2).dur).toBeLessThan(WEAPONS.parang.dur);
  });
  it("asks more for the second step, and nothing past the last", () => {
    for (const id of WEAPON_IDS) {
      expect(forgePrice(id, 0)).toBeGreaterThan(0);
      expect(forgePrice(id, 1)!).toBeGreaterThan(forgePrice(id, 0)!);
      expect(forgePrice(id, FORGE_MAX)).toBeNull();
    }
  });
});

describe("at the forge", () => {
  it("the smith sells the blades and knives he makes, and forges", () => {
    expect(SHOPS.pandai_besi.forge).toBe(true);
    for (const id of ["pisau", "parang", "tombak"] as const) expect(SHOPS.pandai_besi.sells).toContain(id);
    expect(Object.entries(SHOPS).filter(([, s]) => s.forge).map(([k]) => k)).toEqual(["pandai_besi"]);
  });
  it("takes the coins and a step, twice, then no more", () => {
    let w = rich();
    for (let t = 0; t < FORGE_MAX; t++) {
      const r = forge(w, "keris");
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.w.pitis).toBe(w.pitis - forgePrice("keris", t)!);
      expect(r.w.forged.keris).toBe(t + 1);
      w = r.w;
    }
    expect(forge(w, "keris")).toEqual({ ok: false, why: "max" });
  });
  it("forges only a blade you own, and only when you can pay", () => {
    expect(forge(rich(), "tombak")).toEqual({ ok: false, why: "notOwned" });
    expect(forge(rich({ arms: ["tombak"] }), "tombak").ok).toBe(true);
    expect(forge(rich({ pitis: forgePrice("keris", 0)! - 1 }), "keris")).toEqual({ ok: false, why: "poor" });
  });
  it("a greeting takes a little off, as at any shop", () => {
    expect(forgeCost("keris", 0, true)!).toBeLessThan(forgeCost("keris", 0)!);
    const r = forge(rich(), "keris", true);
    expect(r.ok && r.w.pitis).toBe(500 - forgeCost("keris", 0, true)!);
  });
  it("leaves the rest of the wallet as it was", () => {
    const w = rich({ arms: ["parang"], wield: "parang", bag: { nasi: 2 }, forged: { keris: 1 } });
    const r = forge(w, "parang");
    expect(r.ok && r.w).toEqual({ ...w, pitis: 500 - forgePrice("parang", 0)!, forged: { keris: 1, parang: 1 } });
  });
});

describe("kept in the save", () => {
  it("only known blades, the keris and those owned, in whole steps up to the last", () => {
    expect(cleanForged({ keris: 2, tombak: 1, parang: 7, kail: 1, sumpit: 2 }, ["parang"])).toEqual({ keris: 2, parang: FORGE_MAX });
    expect(cleanForged({ keris: 1.7, parang: -1, tombak: "2" }, ["parang", "tombak"])).toEqual({ keris: 1 });
    expect(cleanForged(null, [])).toEqual({});
    expect(cleanForged("x", [])).toEqual({});
  });
  it("an old save without it forges nothing; a new one keeps it", () => {
    const old = cleanWallet({ pitis: 30, arms: ["tombak"], wield: "tombak" });
    expect(old.forged).toEqual({});
    expect(forgedWeapon(old.wield, old.forged[old.wield] ?? 0)).toEqual(WEAPONS.tombak);
    const d = { ...defaultSave(), wallet: { ...defaultWallet(), arms: ["tombak" as const], forged: { keris: 2, tombak: 1 } } };
    expect(parseSave(serializeSave(d))?.wallet.forged).toEqual({ keris: 2, tombak: 1 });
  });
});
