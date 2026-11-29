import { describe, expect, it } from "vitest";
import { WEAPONS, nextWeapon } from "./weapons";
import { buy, cleanWallet, defaultWallet, SHOPS, type Wallet } from "./trade";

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

describe("the bag, the saddlebags and the hold", () => {
  it("a bag fills: BAG_CAP things in all", async () => {
    const { BAG_CAP } = await import("./trade");
    const full = { ...defaultWallet(), pitis: 999, bag: { kain: 10, nasi: BAG_CAP - 10 } };
    expect(buy(full, "kedai_kecil", "nasi")).toEqual({ ok: false, why: "full" });
  });
  it("goods go into the saddlebags and the hold and come back out, never past either's room", async () => {
    const { stash, STORE_CAP } = await import("./trade");
    let w: Wallet = { ...defaultWallet(), bag: { kain: 3 } };
    w = stash(w, "kain", true, "pelana");
    expect(w.bag.kain).toBe(2);
    expect(w.pelana.kain).toBe(1);
    w = stash(w, "kain", true, "petak");
    expect(w.petak.kain).toBe(1);
    expect(stash(w, "pitis", true, "pelana")).toBe(w);
    w = stash(w, "kain", false, "pelana");
    expect(w.bag.kain).toBe(2);
    expect(w.pelana.kain).toBeUndefined();
    const crammed = { ...defaultWallet(), bag: { emas: 1 }, pelana: { kain: STORE_CAP.pelana } };
    expect(stash(crammed, "emas", true, "pelana")).toBe(crammed);
  });
  it("the save keeps them", () => {
    expect(cleanWallet({ pelana: { kain: 2, bogus: 1 }, petak: { emas: 1 } })).toMatchObject({ pelana: { kain: 2 }, petak: { emas: 1 } });
  });
});
