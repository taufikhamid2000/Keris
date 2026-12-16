// Duit dan dagangan: the purse, the bag (it fills: BAG_CAP), the peti at home, the saddlebags and the sampan's hold,
// the arms kept for good (weapons.ts), and what the shops of the open map sell and buy.
// Pure data and rules (no DOM, no three.js), so trade.test.ts covers them.
import { isArm, isWeapon, type ArmId, type WeaponId } from "./weapons";
import { cleanForged, forgePrice } from "./forge";
import { isOutfit, type OutfitId } from "./outfit";
//
// Money is the pitis, the small tin coin of Melaka's market. Food is eaten from the bag for health; knives and lada
// go straight to the tool belt; goods (cloth, porcelain, gold, pepper by the sack) are found in houses and sold to the
// shops that deal in them. The peti in the player's own rumah keeps whatever is put in it.

export type ItemId = "nasi" | "buah" | "ikan_kering" | "pisau" | "lada" | "kain" | "tembikar" | "emas" | "lada_karung" | "beras" | "sirih" | "rempah" | "tombak" | "parang" | "sumpit" | "damak" | "obor" | "kail" | "ikan_segar" | "ikan_besar" | "kancil" | "ayam" | "baju_kapas" | "baju_nila" | "baju_sakhlat";
export const ITEM_IDS: readonly ItemId[] = ["nasi", "buah", "ikan_kering", "pisau", "lada", "kain", "tembikar", "emas", "lada_karung", "beras", "sirih", "rempah", "tombak", "parang", "sumpit", "damak", "obor", "kail", "ikan_segar", "ikan_besar", "kancil", "ayam", "baju_kapas", "baju_nila", "baju_sakhlat"];

export interface ItemDef {
  /** what it is for: eaten for health, a tool for the belt, goods to sell, or arms (weapons.ts) and clothes (outfit.ts) kept for good */
  kind: "food" | "tool" | "goods" | "arm" | "clothes";
  /** price in pitis at a shop that sells it */
  price: number;
  /** health a mouthful gives back (food) */
  heal?: number;
  /** the tool it fills (tool) */
  tool?: "knife" | "pepper" | "dart" | "torch";
  /** the arm it is (arm) */
  arm?: ArmId;
  /** the set it is (clothes) */
  outfit?: OutfitId;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  nasi: { kind: "food", price: 5, heal: 2 },
  buah: { kind: "food", price: 2, heal: 1 },
  ikan_kering: { kind: "food", price: 3, heal: 1 },
  pisau: { kind: "tool", price: 12, tool: "knife" },
  lada: { kind: "tool", price: 6, tool: "pepper" },
  kain: { kind: "goods", price: 18 },
  tembikar: { kind: "goods", price: 24 },
  emas: { kind: "goods", price: 60 },
  lada_karung: { kind: "goods", price: 14 },
  beras: { kind: "goods", price: 8 },
  sirih: { kind: "goods", price: 3 },
  rempah: { kind: "goods", price: 30 },
  tombak: { kind: "arm", price: 45, arm: "tombak" },
  parang: { kind: "arm", price: 28, arm: "parang" },
  sumpit: { kind: "arm", price: 22, arm: "sumpit" },
  damak: { kind: "tool", price: 2, tool: "dart" },
  obor: { kind: "tool", price: 3, tool: "torch" },
  // fishing and hunting
  kail: { kind: "arm", price: 6, arm: "kail" },
  ikan_segar: { kind: "food", price: 4, heal: 1 },
  ikan_besar: { kind: "goods", price: 14 },
  kancil: { kind: "goods", price: 12 },
  ayam: { kind: "food", price: 6, heal: 2 },
  baju_kapas: { kind: "clothes", price: 25, outfit: "kapas" },
  baju_nila: { kind: "clothes", price: 40, outfit: "nila" },
  baju_sakhlat: { kind: "clothes", price: 90, outfit: "sakhlat" },
};

/** what each kind of shop sells, and the goods it will buy; a smith also forges the blades you own (forge.ts) */
export const SHOPS: Record<string, { sells: ItemId[]; buys: ItemId[]; forge?: true }> = {
  gerai: { sells: ["buah"], buys: [] },
  // the Pasar's stalls, one trade each (scripts/blender/gerai.py)
  gerai_ikan: { sells: ["ikan_kering", "kail"], buys: ["ikan_segar", "ikan_besar"] },
  gerai_beras: { sells: ["beras"], buys: ["beras"] },
  gerai_sirih: { sells: ["sirih"], buys: [] },
  // the forest-goods trader: spice, and the blowpipes and darts of the orang hulu
  gerai_rempah: { sells: ["rempah", "lada", "sumpit", "damak"], buys: ["lada_karung", "rempah"] },
  kedai_kecil: { sells: ["nasi", "lada", "obor", "parang"], buys: ["lada_karung", "beras", "sirih", "ikan_segar", "kancil", "ayam"] },
  kedai_cina: { sells: ["pisau", "tembikar"], buys: ["tembikar", "emas", "rempah"] },
  kedai_deret: { sells: ["nasi", "kain", "tombak", "baju_kapas", "baju_nila"], buys: ["kain", "lada_karung", "emas", "rempah", "ikan_besar", "kancil"] },
  // the pandai besi at his forge (pandai.ts): the knives and blades he makes, and the blades you bring him
  pandai_besi: { sells: ["pisau", "parang", "tombak"], buys: [], forge: true },
  // the boatmen of the open map (boatmen.ts): a fisherman's catch, a ferryman's river trade, a merchant's prahu
  sampan_nelayan: { sells: ["ikan_segar", "ikan_kering", "kail"], buys: ["beras", "kain", "sirih"] },
  sampan_tambang: { sells: ["nasi", "buah", "sirih"], buys: ["lada_karung", "tembikar", "kain", "ikan_besar"] },
  prahu_saudagar: { sells: ["kain", "tembikar", "rempah", "beras", "baju_sakhlat"], buys: ["emas", "lada_karung", "ikan_besar", "kancil"] },
};

/** which boatman's shop each kind of boat carries (boatmen.ts) */
export const BOAT_SHOP: Record<"nelayan" | "tambang" | "saudagar", string> = { nelayan: "sampan_nelayan", tambang: "sampan_tambang", saudagar: "prahu_saudagar" };

/** Selling from your own sampan's hold to whoever is near (a bank, another boat): goods and food, at this share of the price, three to a buyer */
export const HAWK_SHARE = 0.8;
export const HAWK_MAX = 3;
export const hawkable = (id: ItemId) => ITEMS[id].kind === "goods" || ITEMS[id].kind === "food";
export const hawkPrice = (id: ItemId) => Math.max(1, Math.floor(ITEMS[id].price * HAWK_SHARE));

/** a shop pays this share of the price for what it buys */
export const SELL_SHARE = 0.6;
/** a greeting first: this much off */
export const GREET_OFF = 0.1;
/** most of one thing in the bag, and in the peti */
export const BAG_MAX = 20;
export const PETI_MAX = 99;
/** the most a body carries on foot, all goods and food together (tools ride the belt) */
export const BAG_CAP = 24;
/** a store away from the bag: the peti at home, the saddlebags (on whatever is ridden), the sampan's hold */
export type Store = "peti" | "pelana" | "petak";
/** how much each holds, all things together */
export const STORE_CAP: Record<Store, number> = { peti: 999, pelana: 30, petak: 60 };
export const PITIS_MAX = 99999;

export interface Wallet {
  pitis: number;
  /** arms owned besides the keris (kept for good), and the blade in hand */
  arms: ArmId[];
  wield: WeaponId;
  /** clothes owned besides his own (kept for good), and the set worn (outfit.ts) */
  clothes: OutfitId[];
  wear: OutfitId;
  /** how many times each blade has been to the smith (forge.ts) */
  forged: Partial<Record<WeaponId, number>>;
  bag: Partial<Record<ItemId, number>>;
  /** the peti at home, and the coins kept in it */
  peti: Partial<Record<ItemId, number>>;
  /** the saddlebags (on the horse or the elephant ridden) and the sampan's hold */
  pelana: Partial<Record<ItemId, number>>;
  petak: Partial<Record<ItemId, number>>;
  petiPitis: number;
}

export function defaultWallet(): Wallet {
  return { pitis: 10, arms: [], wield: "keris", clothes: [], wear: "pendekar", forged: {}, bag: {}, peti: {}, pelana: {}, petak: {}, petiPitis: 0 };
}

const isItem = (k: string): k is ItemId => (ITEM_IDS as readonly string[]).includes(k);
const count = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
function cleanItems(v: unknown, max: number): Partial<Record<ItemId, number>> {
  const out: Partial<Record<ItemId, number>> = {};
  if (v && typeof v === "object")
    for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
      const c = count(n, max);
      if (isItem(k) && c > 0) out[k] = c;
    }
  return out;
}

/** A wallet from the save, field by field (anything odd falls back to nothing). */
export function cleanWallet(v: unknown): Wallet {
  if (!v || typeof v !== "object") return defaultWallet();
  const o = v as Record<string, unknown>;
  const arms = Array.isArray(o.arms) ? [...new Set(o.arms.filter((a): a is ArmId => isArm(a) && a !== "keris"))] : [];
  const wield = isWeapon(o.wield) && (o.wield === "keris" || arms.includes(o.wield)) ? o.wield : "keris";
  const clothes = Array.isArray(o.clothes) ? [...new Set(o.clothes.filter((c): c is OutfitId => isOutfit(c) && c !== "pendekar"))] : [];
  const wear = isOutfit(o.wear) && clothes.includes(o.wear) ? o.wear : "pendekar";
  return { pitis: count(o.pitis, PITIS_MAX), arms, wield, clothes, wear, forged: cleanForged(o.forged, arms), bag: cleanItems(o.bag, BAG_MAX), peti: cleanItems(o.peti, PETI_MAX), pelana: cleanItems(o.pelana, PETI_MAX), petak: cleanItems(o.petak, PETI_MAX), petiPitis: count(o.petiPitis, PITIS_MAX) };
}

export const have = (w: Wallet, id: ItemId) => w.bag[id] ?? 0;
/** everything in a bag or store, counted together */
export const load = (m: Partial<Record<ItemId, number>>) => Object.values(m).reduce<number>((a, n) => a + (n ?? 0), 0);
/** room left in the bag */
export const bagRoom = (w: Wallet) => Math.max(0, BAG_CAP - load(w.bag));

function add(m: Partial<Record<ItemId, number>>, id: ItemId, n: number, max: number) {
  const c = Math.max(0, Math.min(max, (m[id] ?? 0) + n));
  const out = { ...m };
  if (c > 0) out[id] = c;
  else delete out[id];
  return out;
}

/** a shop's price for one (a greeted shopkeeper takes GREET_OFF off) */
export function buyPrice(id: ItemId, greeted = false): number {
  return Math.max(1, Math.round(ITEMS[id].price * (greeted ? 1 - GREET_OFF : 1)));
}
export function sellPrice(id: ItemId): number {
  return Math.max(1, Math.floor(ITEMS[id].price * SELL_SHARE));
}

export type TradeResult = { ok: true; w: Wallet } | { ok: false; why: "poor" | "full" | "none" | "notSold" | "notBought" };

/**
 * Buy one from a shop of this kind. Tools are not bagged: `room` says how many more the belt holds (0: full), and
 * the caller hands them over.
 */
export function buy(w: Wallet, shop: string, id: ItemId, greeted = false, room = Infinity): TradeResult {
  const s = SHOPS[shop];
  if (!s?.sells.includes(id)) return { ok: false, why: "notSold" };
  const price = buyPrice(id, greeted);
  const arm = ITEMS[id].arm;
  const outfit = ITEMS[id].outfit;
  if ((arm && w.arms.includes(arm)) || (outfit && w.clothes.includes(outfit))) return { ok: false, why: "full" };
  if (w.pitis < price) return { ok: false, why: "poor" };
  if (arm) return { ok: true, w: { ...w, pitis: w.pitis - price, arms: [...w.arms, arm], wield: isWeapon(arm) ? arm : w.wield } };
  if (outfit) return { ok: true, w: { ...w, pitis: w.pitis - price, clothes: [...w.clothes, outfit], wear: outfit } };
  if (ITEMS[id].kind === "tool") {
    if (room <= 0) return { ok: false, why: "full" };
    return { ok: true, w: { ...w, pitis: w.pitis - price } };
  }
  if (have(w, id) >= BAG_MAX || bagRoom(w) <= 0) return { ok: false, why: "full" };
  return { ok: true, w: { ...w, pitis: w.pitis - price, bag: add(w.bag, id, 1, BAG_MAX) } };
}

/** Sell one from the bag to a shop that deals in it. */
export function sell(w: Wallet, shop: string, id: ItemId): TradeResult {
  const s = SHOPS[shop];
  if (!s?.buys.includes(id)) return { ok: false, why: "notBought" };
  if (have(w, id) <= 0) return { ok: false, why: "none" };
  return { ok: true, w: { ...w, pitis: Math.min(PITIS_MAX, w.pitis + sellPrice(id)), bag: add(w.bag, id, -1, BAG_MAX) } };
}

/** what a smith asks to take a blade now at `tier` one step further (a greeted one takes GREET_OFF off), or null when it is done */
export function forgeCost(id: WeaponId, tier: number, greeted = false): number | null {
  const p = forgePrice(id, tier);
  return p === null ? null : Math.max(1, Math.round(p * (greeted ? 1 - GREET_OFF : 1)));
}

export type ForgeResult = { ok: true; w: Wallet } | { ok: false; why: "poor" | "max" | "notOwned" };

/** Have the smith take one of your blades a step further (forge.ts): the coins for it, and the step kept in the wallet. */
export function forge(w: Wallet, id: WeaponId, greeted = false): ForgeResult {
  if (id !== "keris" && !w.arms.includes(id)) return { ok: false, why: "notOwned" };
  const tier = w.forged[id] ?? 0;
  const price = forgeCost(id, tier, greeted);
  if (price === null) return { ok: false, why: "max" };
  if (w.pitis < price) return { ok: false, why: "poor" };
  return { ok: true, w: { ...w, pitis: w.pitis - price, forged: { ...w.forged, [id]: tier + 1 } } };
}

/** Sell one from the sampan's hold (the petak) to a passer-by: coins in, the item out of the hold. */
export function hawkSell(w: Wallet, id: ItemId): TradeResult {
  if (!hawkable(id)) return { ok: false, why: "notBought" };
  if ((w.petak[id] ?? 0) <= 0) return { ok: false, why: "none" };
  return { ok: true, w: { ...w, pitis: Math.min(PITIS_MAX, w.pitis + hawkPrice(id)), petak: add(w.petak, id, -1, PETI_MAX) } };
}

/** Eat one from the bag: the health it gives back, and the bag after. */
export function eat(w: Wallet, id: ItemId): { heal: number; w: Wallet } | null {
  const d = ITEMS[id];
  if (d.kind !== "food" || have(w, id) <= 0) return null;
  return { heal: d.heal ?? 0, w: { ...w, bag: add(w.bag, id, -1, BAG_MAX) } };
}

/** Put one (or all the coins: id "pitis", the peti only) into a store, or take it back out into the bag. */
export function stash(w: Wallet, id: ItemId | "pitis", into: boolean, store: Store = "peti"): Wallet {
  if (store !== "peti") {
    if (id === "pitis") return w;
    const st = w[store];
    if (into ? (w.bag[id] ?? 0) <= 0 || load(st) >= STORE_CAP[store] || (st[id] ?? 0) >= PETI_MAX : (st[id] ?? 0) <= 0 || bagRoom(w) <= 0 || (w.bag[id] ?? 0) >= BAG_MAX) return w;
    return { ...w, bag: add(w.bag, id, into ? -1 : 1, BAG_MAX), [store]: add(st, id, into ? 1 : -1, PETI_MAX) };
  }
  if (id === "pitis") {
    return into ? { ...w, pitis: 0, petiPitis: Math.min(PITIS_MAX, w.petiPitis + w.pitis) } : { ...w, petiPitis: 0, pitis: Math.min(PITIS_MAX, w.pitis + w.petiPitis) };
  }
  const from = into ? w.bag : w.peti;
  const to = into ? w.peti : w.bag;
  if ((from[id] ?? 0) <= 0 || (to[id] ?? 0) >= (into ? PETI_MAX : BAG_MAX) || (!into && bagRoom(w) <= 0)) return w;
  const a = add(from, id, -1, into ? BAG_MAX : PETI_MAX);
  const b = add(to, id, 1, into ? PETI_MAX : BAG_MAX);
  return into ? { ...w, bag: a, peti: b } : { ...w, peti: a, bag: b };
}

// ---------------------------------------------------------------- what is in a house

/** what a rummage through a house turns up: r is a 0..1 source (the house's own, so it is the same every time) */
export function lootOf(asset: string, r: () => number): { pitis: number; items: ItemId[] } {
  const span = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pick = (list: ItemId[], chance: number) => (r() < chance ? [list[Math.floor(r() * list.length)]] : []);
  switch (asset) {
    case "teratak":
      return { pitis: span(0, 3), items: pick(["buah"], 0.4) };
    case "rumah_bujang":
      return { pitis: span(2, 9), items: pick(["nasi", "kain", "lada_karung"], 0.6) };
    case "rumah_nelayan":
      return { pitis: span(3, 10), items: pick(["nasi", "lada_karung"], 0.6) };
    case "rumah_dapur":
      return { pitis: span(3, 12), items: [...pick(["nasi", "kain", "lada_karung"], 0.7), ...pick(["tembikar"], 0.2)] };
    case "rumah_serambi":
      return { pitis: span(6, 18), items: [...pick(["kain", "tembikar"], 0.8), ...pick(["emas"], 0.15)] };
    case "rumah_besar":
      return { pitis: span(10, 26), items: [...pick(["kain", "tembikar"], 0.9), ...pick(["emas"], 0.25)] };
    case "kedai_kecil":
      return { pitis: span(10, 25), items: pick(["lada_karung", "nasi"], 0.8) };
    case "kedai_deret":
      return { pitis: span(15, 35), items: [...pick(["kain"], 0.9), ...pick(["emas"], 0.2)] };
    case "kedai_cina":
      return { pitis: span(20, 45), items: [...pick(["tembikar"], 0.9), ...pick(["emas"], 0.35)] };
    case "rumah_ulama":
      return { pitis: 0, items: [] }; // kitab and rehal; nothing to take
    default:
      return { pitis: 0, items: [] };
  }
}

/** a rummage's finds into the wallet (what the bag has no room for is left behind) */
export function takeLoot(w: Wallet, l: { pitis: number; items: ItemId[] }): Wallet {
  let bag = w.bag;
  for (const id of l.items) if (load(bag) < BAG_CAP) bag = add(bag, id, 1, BAG_MAX);
  return { ...w, pitis: Math.min(PITIS_MAX, w.pitis + l.pitis), bag };
}

// ---------------------------------------------------------------- directions

/** the compass point of a game direction (north is +z, east is -x, as the pause map draws them) */
export function compass(dx: number, dz: number): "utara" | "timur_laut" | "timur" | "tenggara" | "selatan" | "barat_daya" | "barat" | "barat_laut" {
  const a = Math.atan2(-dx, dz); // 0 north, +pi/2 east
  const k = (Math.round(a / (Math.PI / 4)) + 8) % 8;
  return (["utara", "timur_laut", "timur", "tenggara", "selatan", "barat_daya", "barat", "barat_laut"] as const)[k];
}
