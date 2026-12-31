import { chance } from "./map.js";
const { exp, floor, max, min, round } = Math;

export const GOODS = {
  fish: { name: "Dried fish", base: 4, pack: "basket", dye: [0.62, 0.47, 0.32] },
  rice: { name: "Rice", base: 5, pack: "sack", dye: [1, 0.9, 0.72] },
  tin: { name: "Tin", base: 8, pack: "bar", dye: [0.5, 0.52, 0.55] },
  pepper: { name: "Pepper", base: 10, pack: "sack", dye: [0.6, 0.5, 0.4] },
  cloth: { name: "Cloth", base: 13, pack: "bale", dye: [0.72, 0.2, 0.14] },
  nutmeg: { name: "Nutmeg", base: 16, pack: "sack", dye: [0.8, 0.58, 0.36] },
  china: { name: "Porcelain", base: 19, pack: "crate", dye: [0.85, 0.66, 0.46] },
  clove: { name: "Cloves", base: 22, pack: "sack", dye: [0.55, 0.33, 0.22] },
  gaharu: { name: "Incense wood", base: 25, pack: "bale", dye: [0.3, 0.2, 0.13] }
};
export const MARKETS = {
  upeh: { name: "Upeh", sells: { pepper: 0.82, tin: 0.86 }, wants: { fish: 1.4, rice: 1.2, cloth: 1.1, nutmeg: 1.1, china: 1.12, clove: 1.1 } },
  hilir: { name: "Hilir", sells: { fish: 0.65, tin: 0.8 }, wants: { rice: 1.32, pepper: 1.08, cloth: 1.25, china: 1.15, gaharu: 1.12 } },
  java: { name: "the ship from Java", sells: { rice: 0.65, nutmeg: 0.74, clove: 0.74 }, wants: { fish: 1.2, tin: 1.15, cloth: 1.38, china: 1.1 } },
  cambay: { name: "the ship from Cambay", sells: { cloth: 0.7 }, wants: { rice: 1.1, tin: 1.12, pepper: 1.2, nutmeg: 1.32, china: 1.22, clove: 1.32 } },
  china: { name: "the junk from China", sells: { china: 0.7 }, wants: { rice: 1.05, tin: 1.32, pepper: 1.46, nutmeg: 1.12, clove: 1.15, gaharu: 1.36 } },
  muar: { name: "Muar", sells: { gaharu: 0.74, rice: 0.8 }, wants: { tin: 1.2, cloth: 1.32, china: 1.28 } }
};
const order = Object.keys(GOODS), marts = Object.keys(MARKETS), STEP = 0.02, REST = 200;

export function quote(id, good, day = 0, drift = 0) {
  const m = MARKETS[id], cheap = m.sells[good], k = cheap ?? m.wants[good];
  if (!k) return null;
  const mid = GOODS[good].base * k * (0.92 + 0.16 * chance(day + marts.indexOf(id) * 7, order.indexOf(good) + 3)) * exp(drift * STEP), sell = max(1, round(mid * (cheap ? 0.84 : 0.97)));
  return { sell, buy: cheap ? max(sell + 1, round(mid * 1.05)) : null };
}
export const best = (good) => {
  const by = (kind, way) => marts.filter((m) => MARKETS[m][kind][good]).sort((a, b) => way * (MARKETS[a][kind][good] - MARKETS[b][kind][good]));
  return { from: by("sells", 1).slice(0, 2), to: by("wants", -1).slice(0, 2) };
};

export const newHold = () => ({ room: 12, goods: {}, paid: {}, freight: [], drift: {} });
export const used = (h) => Object.values(h.goods).reduce((a, n) => a + n, 0) + h.freight.reduce((a, f) => a + f.n, 0);
const slot = (id, good) => `${id}:${good}`;
export const price = (h, id, good, day) => quote(id, good, day, h.drift[slot(id, good)] ?? 0);
export function buy(h, id, good, day, purse) {
  const q = price(h, id, good, day);
  if (!q?.buy) return { no: "They have none to sell." };
  if (used(h) >= h.room) return { no: "The hold is full." };
  if (purse < q.buy) return { no: "That costs more than you have." };
  const n = h.goods[good] ?? 0, k = slot(id, good);
  h.paid[good] = ((h.paid[good] ?? 0) * n + q.buy) / (n + 1);
  h.goods[good] = n + 1;
  h.drift[k] = (h.drift[k] ?? 0) + 1;
  return { pay: -q.buy };
}
export const FINE = 1.05, NEAT = 1.1;
export const asks = (q, good, fine) => fine && good === "cloth" ? min(round(q.sell * FINE), (q.buy ?? 1e9) - 1) : q.sell;
export const carried = (f, neat) => round(f.pay * (neat ? NEAT : 1));
export function sell(h, id, good, day, fine = false) {
  const q = price(h, id, good, day), n = h.goods[good] ?? 0, k = slot(id, good);
  if (!n) return { no: "You have none aboard." };
  if (!q) return { no: "Nobody wants that here." };
  if (n > 1) h.goods[good] = n - 1;
  else delete h.goods[good], delete h.paid[good];
  h.drift[k] = (h.drift[k] ?? 0) - 1;
  return { pay: asks(q, good, fine) };
}
export function settle(h, dt) {
  for (const k in h.drift) if (Math.abs(h.drift[k] *= exp(-dt / REST)) < 0.05) delete h.drift[k];
}
export function lose(h, share) {
  const gone = {};
  for (const [k, n] of Object.entries(h.goods)) {
    const take = min(n, Math.ceil(n * share));
    gone[k] = take;
    if (n > take) h.goods[k] = n - take;
    else delete h.goods[k], delete h.paid[k];
  }
  const freight = h.freight.splice(0, Math.ceil(h.freight.length * share));
  for (const f of freight) gone[f.what] = (gone[f.what] ?? 0) + f.n;
  return gone;
}

const RUNS = {
  upeh: [["rice", "hilir"], ["pepper", "china"], ["cloth", "java"], ["tin", "cambay"], ["pepper", "cambay"], ["cloth", "muar"]],
  hilir: [["fish", "upeh"], ["tin", "china"], ["fish", "java"], ["tin", "upeh"], ["rice", "cambay"], ["tin", "muar"]],
  muar: [["gaharu", "china"], ["rice", "hilir"], ["gaharu", "upeh"]]
};
export function freight(id, day) {
  return RUNS[id] ? [0, 1].map((i) => {
    const [what, to] = RUNS[id][(day * 2 + i) % RUNS[id].length], n = 4 + 2 * floor(chance(day + 3, i + marts.indexOf(id) * 5) * 3);
    return { key: `${id}${day}${i}`, what, to, n, pay: round(8 + n * (id === "muar" || to === "muar" ? 4.6 : id === "hilir" || to === "hilir" ? 2.8 : 2.2)) };
  }) : [];
}

export const WORKS = {
  hold: { name: "A deeper hold", price: [60, 130], line: "Room for more cargo: 20 loads, then 30." },
  sails: { name: "Bigger sails", price: [80, 160], line: "She sails faster in any wind." },
  planks: { name: "Thicker planks", price: [70, 150], line: "The hull takes more hits before it fails." },
  guns: { name: "More guns", price: [90], line: "Three guns on each side, not two." }
};
export const HANDS = {
  rowers: { name: "Stronger rowers", price: 30, line: "They row faster, and turn her faster too.", pair: "With rice aboard they eat well, and row harder still." },
  gunner: { name: "A master gunner", price: 45, line: "The guns are ready again sooner.", pair: "With cloth aboard to cut for wadding, he loads even quicker." },
  carpenter: { name: "A ship’s carpenter", price: 40, line: "He mends the hull at sea, a little at a time.", pair: "With tin aboard he can patch her nearly whole." },
  pilot: { name: "A pilot", price: 35, line: "He sees other ships from further off and marks them on the dial." }
};
export const SHIPS = {
  lancaran: { name: "Helang Laut, lancaran", line: "The big one. A deep hold and guns along her sides, but she turns wide." },
  penjajap: { name: "Camar, penjajap", price: 240, room: 8, sail: 12.4, oars: 1.25, nimble: 1.7, haul: 1.5, tough: 0.7, line: "Small and quick. She outruns anyone, but holds only 8 loads and cannot take many hits." }
};
export const PAIRS = { rowers: "rice", gunner: "cloth", carpenter: "tin" };
export const ROOM = [12, 20, 30];
export const mend = (health, char = 0) => Math.ceil((1 - health) * 40 + char * 20);
