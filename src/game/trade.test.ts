import { describe, expect, it } from "vitest";
import { BAG_MAX, BOAT_SHOP, HAWK_SHARE, ITEM_IDS, ITEMS, SHOPS, buy, hawkPrice, hawkSell, buyPrice, cleanWallet, compass, defaultWallet, eat, lootOf, sell, sellPrice, stash, takeLoot, type Wallet } from "./trade";
import { HOUSES, Homes, household, toWorld, type HouseAt } from "./homes";
import { defaultSave, parseSave, serializeSave } from "./save";

const rich = (o: Partial<Wallet> = {}): Wallet => ({ ...defaultWallet(), pitis: 100, ...o });

describe("buying and selling", () => {
  it("buys what the shop sells and takes the coins", () => {
    const r = buy(rich(), "kedai_kecil", "nasi");
    expect(r.ok && r.w.pitis).toBe(100 - buyPrice("nasi"));
    expect(r.ok && r.w.bag.nasi).toBe(1);
  });
  it("refuses what it does not sell, or what you cannot pay for", () => {
    expect(buy(rich(), "gerai", "emas")).toEqual({ ok: false, why: "notSold" });
    expect(buy(rich({ pitis: 1 }), "kedai_kecil", "nasi")).toEqual({ ok: false, why: "poor" });
  });
  it("a greeting takes a little off", () => expect(buyPrice("tembikar", true)).toBeLessThan(buyPrice("tembikar")));
  it("tools go to the belt, not the bag, and only while it has room", () => {
    const r = buy(rich(), "kedai_cina", "pisau", false, 2);
    expect(r.ok && r.w.bag.pisau).toBeUndefined();
    expect(buy(rich(), "kedai_cina", "pisau", false, 0)).toEqual({ ok: false, why: "full" });
  });
  it("the bag holds BAG_MAX of a thing", () => expect(buy(rich({ bag: { nasi: BAG_MAX } }), "kedai_kecil", "nasi")).toEqual({ ok: false, why: "full" }));
  it("sells only to a shop that deals in it, for less than it costs", () => {
    const w = rich({ bag: { emas: 1 } });
    expect(sell(w, "kedai_kecil", "emas")).toEqual({ ok: false, why: "notBought" });
    const r = sell(w, "kedai_cina", "emas");
    expect(r.ok && r.w.pitis).toBe(100 + sellPrice("emas"));
    expect(r.ok && r.w.bag.emas).toBeUndefined();
    expect(sellPrice("emas")).toBeLessThan(buyPrice("emas"));
  });
  it("every shop sells something and every item is dealt in somewhere", () => {
    for (const s of Object.values(SHOPS)) expect(s.sells.length).toBeGreaterThan(0);
    for (const id of ITEM_IDS) expect(Object.values(SHOPS).some((s) => s.sells.includes(id) || s.buys.includes(id))).toBe(true);
  });
});

describe("the bag and the peti", () => {
  it("eating takes one and gives health back; goods are not eaten", () => {
    const r = eat(rich({ bag: { nasi: 2 } }), "nasi");
    expect(r?.heal).toBeGreaterThan(0);
    expect(r?.w.bag.nasi).toBe(1);
    expect(eat(rich({ bag: { kain: 1 } }), "kain")).toBeNull();
    expect(eat(rich(), "nasi")).toBeNull();
  });
  it("things and coins go into the peti and come back out", () => {
    let w = rich({ bag: { kain: 2 } });
    w = stash(w, "kain", true);
    expect(w.bag.kain).toBe(1);
    expect(w.peti.kain).toBe(1);
    w = stash(w, "pitis", true);
    expect(w.pitis).toBe(0);
    expect(w.petiPitis).toBe(100);
    w = stash(stash(w, "pitis", false), "kain", false);
    expect(w.pitis).toBe(100);
    expect(w.bag.kain).toBe(2);
    expect(w.peti.kain).toBeUndefined();
  });
  it("a wallet from the save is cleaned field by field", () => {
    const w = cleanWallet({ pitis: -5, bag: { nasi: 3.7, bogus: 4, kain: "x" }, peti: null, petiPitis: 1e9 });
    expect(w.pitis).toBe(0);
    expect(w.bag).toEqual({ nasi: 3 });
    expect(w.peti).toEqual({});
    expect(w.petiPitis).toBe(99999);
  });
  it("the save keeps the wallet (and an old save gets a starting purse)", () => {
    const d = { ...defaultSave(), wallet: rich({ bag: { emas: 1 }, peti: { kain: 4 }, petiPitis: 7 }) };
    expect(parseSave(serializeSave(d)).wallet).toEqual(d.wallet);
    const old = JSON.parse(serializeSave(defaultSave()));
    delete old.wallet;
    expect(parseSave(JSON.stringify(old)).wallet).toEqual(defaultWallet());
  });
});

describe("looting", () => {
  it("what a house holds is the same every time, and grander houses hold more", () => {
    const seq = () => {
      let k = 0;
      return () => [0.9, 0.1, 0.5, 0.3, 0.7][k++ % 5];
    };
    expect(lootOf("rumah_serambi", seq())).toEqual(lootOf("rumah_serambi", seq()));
    const max = (a: string) => lootOf(a, () => 0.999).pitis;
    expect(max("kedai_cina")).toBeGreaterThan(max("teratak"));
    expect(lootOf("rumah_ulama", Math.random)).toEqual({ pitis: 0, items: [] });
  });
  it("finds go into the wallet", () => {
    const w = takeLoot(rich(), { pitis: 9, items: ["kain", "emas"] });
    expect(w.pitis).toBe(109);
    expect(w.bag).toEqual({ kain: 1, emas: 1 });
  });
});

describe("compass", () => {
  it("north is +z, east is -x", () => {
    expect(compass(0, 10)).toBe("utara");
    expect(compass(-10, 0)).toBe("timur");
    expect(compass(10, 0)).toBe("barat");
    expect(compass(0, -10)).toBe("selatan");
    expect(compass(-10, -10)).toBe("tenggara");
  });
});

describe("own house and rummaging (homes)", () => {
  const NOON = 0.5;
  const NIGHT = 0.05;
  const far = { x: 1e4, y: 0, z: 1e4 };
  function house(asset: string, full: boolean): HouseAt {
    for (let k = 0; k < 2000; k++) {
      const h: HouseAt = { i: k, asset, x: 100 + k * 13.7, y: 5, z: -40 + k * 3.1, yaw: 0.4 };
      if (full ? household(h) > 0 : household(h) === 0) return h;
    }
    throw new Error("none");
  }
  it("one's own rumah: no family, never barred, the peti inside", () => {
    const h = house("rumah_bujang", true);
    const m = new Homes();
    m.setHouses([h]);
    m.own = h.i;
    m.update(0.1, NIGHT, far, false, []);
    expect(m.doors[0].barred).toBe(false);
    expect(m.people.every((q) => !q)).toBe(true);
    const inside = toWorld(h, 0, 0, HOUSES.rumah_bujang.rooms[0][4]);
    expect(m.update(0.1, NIGHT, inside, false, []).shout).toBeNull();
    expect(m.atOwn(inside)).toBe(h);
    expect(m.lootable(inside)).toBeNull();
  });
  it("an empty house can be gone through once", () => {
    const h = house("rumah_serambi", false);
    const m = new Homes();
    m.setHouses([h]);
    const inside = toWorld(h, 0, 0, 1.8);
    m.update(0.1, NOON, inside, false, []);
    expect(m.lootable(inside)).toBe(h);
    m.rummage(h);
    expect(m.lootable(inside)).toBeNull();
  });
  it("not under the eyes of a shopkeeper at noon", () => {
    for (let k = 0; k < 400; k++) {
      const h: HouseAt = { i: k, asset: "kedai_kecil", x: k * 7.7, y: 0, z: k * 2.3, yaw: 0 };
      const m = new Homes();
      m.setHouses([h]);
      const inside = toWorld(h, 0, 0, 0.82);
      m.update(0.1, NOON, inside, false, []);
      if (m.people.some((q) => q)) {
        expect(m.lootable(inside)).toBeNull();
        return;
      }
    }
    throw new Error("no shop with a keeper in");
  });
  it("among sleepers, crouched, a rummage may stir them into crying out", () => {
    const h = house("rumah_bujang", true);
    const m = new Homes();
    m.setHouses([h]);
    const inside = toWorld(h, 0, 0, 1.6);
    expect(m.update(0.1, NIGHT, inside, true, []).shout).toBeNull();
    expect(m.lootable(inside)).toBe(h);
    m.rummage(h, () => 0); // stirs
    expect(m.update(0.1, NIGHT, inside, true, []).shout).not.toBeNull();
  });
});

describe("the catch and the kill", () => {
  it("fish and game sell at the stalls that deal in them, and the line is bought once", () => {
    expect(SHOPS.gerai_ikan.buys).toContain("ikan_besar");
    expect(SHOPS.kedai_kecil.buys).toContain("kancil");
    const w = { ...defaultWallet(), pitis: 50, bag: { ikan_besar: 1 } };
    const r = sell(w, "gerai_ikan", "ikan_besar");
    expect(r.ok && r.w.pitis).toBe(50 + sellPrice("ikan_besar"));
    const k = buy(w, "gerai_ikan", "kail");
    expect(k.ok && k.w.arms).toEqual(["kail"]);
    expect(k.ok && buy(k.w, "gerai_ikan", "kail").ok).toBe(false);
  });
});

describe("the boats' trade", () => {
  it("each kind of boatman has a shop of its own that sells and buys", () => {
    for (const shop of Object.values(BOAT_SHOP)) {
      expect(SHOPS[shop].sells.length).toBeGreaterThan(0);
      expect(SHOPS[shop].buys.length).toBeGreaterThan(0);
    }
  });
  it("no boatman sells something he also buys back (no loop to make coins from)", () => {
    for (const shop of Object.values(BOAT_SHOP)) for (const id of SHOPS[shop].sells) expect(SHOPS[shop].buys).not.toContain(id);
  });
  it("selling from the hold pays HAWK_SHARE of the price and empties the hold", () => {
    const w = { ...defaultWallet(), pitis: 0, petak: { kain: 2 } };
    const r = hawkSell(w, "kain");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.w.pitis).toBe(hawkPrice("kain"));
      expect(hawkPrice("kain")).toBe(Math.floor(ITEMS.kain.price * HAWK_SHARE));
      expect(r.w.petak.kain).toBe(1);
    }
    expect(hawkSell(w, "emas")).toEqual({ ok: false, why: "none" });
    expect(hawkSell({ ...w, petak: { pisau: 1 } }, "pisau")).toEqual({ ok: false, why: "notBought" });
  });
  it("hawking pays more than a shop does, but no more than the shop sells it for", () => {
    for (const id of ITEM_IDS.filter((i) => ITEMS[i].kind === "goods")) expect(hawkPrice(id)).toBeLessThanOrEqual(ITEMS[id].price);
  });
});
