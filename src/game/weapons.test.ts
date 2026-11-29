import { describe, expect, it } from "vitest";
import { WEAPONS, nextWeapon } from "./weapons";
import { buy, cleanWallet, defaultWallet, SHOPS } from "./trade";

describe("weapons", () => {
  it("each blade trades something for something", () => {
    expect(WEAPONS.tombak.reach).toBeGreaterThan(WEAPONS.keris.reach);
    expect(WEAPONS.tombak.parry).toBeLessThan(WEAPONS.keris.parry);
    expect(WEAPONS.parang.damage).toBeGreaterThan(WEAPONS.keris.damage);
    expect(WEAPONS.parang.hear).toBeGreaterThan(WEAPONS.keris.hear);
    expect(WEAPONS.parang.heavyDamage).toBeGreaterThanOrEqual(3); // one heavy blow kills a 3-health guard
    for (const w of Object.values(WEAPONS)) {
      expect(w.hitAt).toBeLessThan(w.dur);
      expect(w.heavyHitAt).toBeLessThan(w.heavyDur);
    }
  });

  it("switches through the blades owned only", () => {
    expect(nextWeapon([], "keris")).toBe("keris");
    expect(nextWeapon(["parang"], "keris")).toBe("parang");
    expect(nextWeapon(["parang"], "parang")).toBe("keris");
    expect(nextWeapon(["tombak", "parang", "sumpit"], "tombak")).toBe("parang");
  });

  it("is bought once, kept, and taken in hand", () => {
    const w = { ...defaultWallet(), pitis: 100 };
    const shop = Object.keys(SHOPS).find((k) => SHOPS[k].sells.includes("tombak"))!;
    const r = buy(w, shop, "tombak");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.w.arms).toEqual(["tombak"]);
    expect(r.w.wield).toBe("tombak");
    expect(r.w.bag.tombak).toBeUndefined();
    const again = buy(r.w, shop, "tombak");
    expect(again.ok).toBe(false);
  });

  it("the save keeps only real arms, and no blade not owned in hand", () => {
    expect(cleanWallet({ pitis: 1, arms: ["parang", "keris", "bogus", "parang"], wield: "parang" })).toMatchObject({ arms: ["parang"], wield: "parang" });
    expect(cleanWallet({ pitis: 1, arms: [], wield: "tombak" }).wield).toBe("keris");
    expect(cleanWallet({ pitis: 1 })).toMatchObject({ arms: [], wield: "keris" });
  });
});
