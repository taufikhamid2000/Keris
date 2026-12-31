import { tailor } from "./dye.js";
import { aside as sheet, panel } from "./panel.js";
import { say } from "./words.js";
const { cos, hypot, sin } = Math, GOLD = [214, 170, 92], KEEPER = "devi";

const saddles = [
  { id: "roll", name: "Rolled leather", price: 20 },
  { id: "high", name: "High back", price: 32 }
];
export const WARES = {
  horseSeat: { name: "Horse saddle", mount: "horse", list: saddles },
  elephantSeat: { name: "Elephant saddle", mount: "elephant", list: saddles },
  hair: { name: "Hair", mine: true, list: [
    { id: "curls", name: "Short curls", price: 5 },
    { id: "braid", name: "Low braid", price: 8 }
  ] },
  face: { name: "Face", mine: true, list: [
    { id: "broad", name: "Broad jaw", price: 8 },
    { id: "taper", name: "High cheekbones", price: 8 }
  ] },
  cut: { name: "Shirt cut", mine: true, panel: "shirt", list: [
    { id: "baju", name: "Loose baju", price: 18 }
  ] },
  fold: { name: "Headcloth fold", mine: true, panel: "head", list: [
    { id: "tengkolok", name: "Tengkolok", price: 16 }
  ] },
  shirt: { name: "Shirt", mine: true, list: [
    { id: "white", name: "White cotton", price: 6, dye: [212, 206, 190] },
    { id: "red", name: "Madder red", price: 9, dye: [138, 44, 34] },
    { id: "green", name: "Leaf green", price: 9, dye: [62, 92, 62] },
    { id: "black", name: "Black", price: 12, dye: [40, 38, 40] },
    { id: "batik", name: "Brown batik", price: 22, dye: [98, 60, 36], motif: "batik", thread: [205, 178, 130] },
    { id: "songket", name: "Night blue songket", price: 45, dye: [34, 40, 78], motif: "songket", thread: GOLD, fine: true }
  ] },
  sarong: { name: "Sarong", mine: true, list: [
    { id: "blue", name: "Indigo", price: 8, dye: [44, 58, 104] },
    { id: "green", name: "Dark green", price: 8, dye: [34, 74, 54] },
    { id: "plum", name: "Plum", price: 10, dye: [86, 36, 74] },
    { id: "check", name: "Checked", price: 10, dye: [70, 76, 84], motif: "check", thread: [176, 80, 62] },
    { id: "batik", name: "Blue batik", price: 20, dye: [40, 62, 92], motif: "batik", thread: [206, 200, 180] },
    { id: "songket", name: "Black songket", price: 45, dye: [36, 28, 32], motif: "songket", thread: GOLD, fine: true }
  ] },
  head: { name: "Headcloth", mine: true, list: [
    { id: "white", name: "White cotton", price: 4, dye: [206, 200, 184] },
    { id: "blue", name: "Indigo", price: 5, dye: [46, 60, 106] },
    { id: "green", name: "Dark green", price: 5, dye: [38, 78, 56] },
    { id: "black", name: "Black", price: 6, dye: [40, 38, 40] }
  ] },
  hilt: { name: "Keris hilt", list: [
    { id: "horn", name: "Black horn", price: 12, dye: [30, 27, 26], tint: [0.022, 0.019, 0.017] },
    { id: "ivory", name: "Ivory", price: 24, dye: [222, 208, 176], tint: [0.66, 0.56, 0.4] },
    { id: "gold", name: "Gold", price: 60, dye: [212, 160, 68], tint: [0.8, 0.47, 0.12], metal: true },
    { id: "jade", name: "Green jade", rare: true, price: 90, dye: [70, 150, 104], tint: [0.06, 0.34, 0.17] }
  ] },
  sheath: { name: "Keris sheath", list: [
    { id: "pale", name: "Pale kemuning wood", price: 12, dye: [204, 160, 96], tint: [2.6, 2.9, 3.2] },
    { id: "black", name: "Black", price: 12, dye: [38, 32, 30], tint: [0.24, 0.42, 0.9] },
    { id: "red", name: "Red lacquer", price: 18, dye: [150, 34, 24], tint: [1.3, 0.28, 0.5] },
    { id: "flame", name: "Flame-grained wood", rare: true, price: 70, dye: [206, 104, 40], tint: [2.9, 1.5, 0.9] }
  ] },
  horse: { name: "Horse’s saddle cloth", steed: "horse", list: [
    { id: "blue", name: "Indigo", price: 14, dye: [40, 58, 120], tint: [0.02, 0.04, 0.17] },
    { id: "green", name: "Dark green", price: 14, dye: [28, 84, 54], tint: [0.012, 0.085, 0.035] },
    { id: "plum", name: "Plum", price: 16, dye: [92, 32, 84], tint: [0.105, 0.012, 0.085] },
    { id: "black", name: "Black", price: 18, dye: [34, 32, 36], tint: [0.014, 0.012, 0.016] }
  ] },
  reins: { name: "Horse’s reins", list: [
    { id: "red", name: "Madder red", price: 6, dye: [130, 34, 26], tint: [0.2, 0.014, 0.01] },
    { id: "black", name: "Black", price: 6, dye: [30, 28, 28], tint: [0.012, 0.01, 0.009] },
    { id: "pale", name: "Undyed leather", price: 6, dye: [176, 128, 78], tint: [0.4, 0.21, 0.08] }
  ] },
  elephant: { name: "Elephant’s cloth", steed: "elephant", list: [
    { id: "blue", name: "Indigo", price: 26, dye: [40, 58, 120], tint: [0.02, 0.045, 0.2] },
    { id: "green", name: "Dark green", price: 26, dye: [28, 84, 54], tint: [0.015, 0.11, 0.045] },
    { id: "red", name: "Madder red", price: 26, dye: [140, 30, 24], tint: [0.26, 0.014, 0.01] }
  ] }
};
const find = (part, id) => WARES[part].list.find((w) => w.id === id);
const POOR = ["That is good cloth. Come back with good money.", "Look all you like. Looking is free."], SOLD = ["Wear it well. Tell them Devi sold it.", "Good eye. The red never runs, and neither do I."];

export async function loadShop({ S, world, folk }) {
  const { head, nav, foot, show } = sheet("shop"), cutters = new Map(), own = new Set(), wearing = {};
  let h = null, page = null, trying = null, stale = true, turn = 0, from = null, lines = 0, aside = 0, kept = null, clock = 0, on = false;
  const heir = () => h.parts.find((p) => p.heirs)?.heirs.holder ?? "damak", slot = (part) => WARES[part].mine ? `${heir()}:${part}` : part, mark = (part, id) => `${slot(part)}:${id}`;
  const worn = (part) => trying && trying.part === part ? trying.id : wearing[slot(part)];
  const paint = () => {
    const man = h.hero.as ?? h.hero;
    if (!cutters.has(man)) cutters.set(man, tailor(man));
    const look = {};
    let fine = 0;
    for (const part of ["shirt", "sarong", "head"]) {
      const w = find(part, worn(part));
      if (w) look[part] = { dye: w.dye, motif: w.motif, thread: w.thread }, fine += w.fine ? 1 : 0;
    }
    cutters.get(man).cut(worn("cut"), worn("fold"), look.head?.dye, worn("hair"), worn("face"));
    cutters.get(man).dress(look);
    world.fine = trying ? world.fine : fine;
    for (const part of ["hilt", "sheath"]) h.hero.belt?.finish?.(part, find(part, worn(part)));
    const herd = h.parts.find((p) => p.herd)?.herd ?? [];
    for (const s of herd) {
      if (!s.steed) continue;
      s.steed.saddle?.(worn(s.name + "Seat"));
      s.steed.dye?.(find(s.name, worn(s.name))?.tint);
      if (s.reins) s.reins.mesh.material.color.setRGB(...find("reins", worn("reins"))?.tint ?? [0.06, 0.028, 0.015]);
    }
    kept = [man, ...herd.map((s) => s.steed)];
  };
  const mode = {
    name: "shop",
    step: () => 0,
    pose(_, dt) {
      h.hero.move(0, dt);
    }
  };
  const css = (c) => `rgb(${c.join(",")})`;
  const parts = () => Object.keys(WARES).filter((k) => !WARES[k].mine || k === "hair" || k === "face" || k === "fold" || k === "head" && worn("fold") || cutters.get(h.hero.as ?? h.hero)?.parts[WARES[k].panel ?? k]?.length);
  const draw = (at) => {
    head.textContent = page ? say(WARES[page].name) : say("Devi’s cloth");
    foot.textContent = say("You have %1 pitis.").replace("%1", world.pitis ?? 0);
    if (!page) return list.fill([...parts().map((k) => {
      const w = find(k, wearing[slot(k)]);
      return { label: WARES[k].name, value: say(w?.name ?? "As it was"), go: () => (page = k, from = list.at, draw(0)) };
    }), { label: "Leave", go: close }], at);
    const now = wearing[slot(page)];
    list.fill([{ label: "As it was", id: null, value: now ? "" : "✓", go: () => choose(null) }, ...WARES[page].list.filter((w) => !w.rare || own.has(mark(page, w.id))).map((w) => ({ label: w.name, id: w.id, dot: w.dye && css(w.dye), value: now === w.id ? "✓" : own.has(mark(page, w.id)) ? say("Yours") : `${w.price} pitis`, go: () => choose(w) })), { label: "Back", go: back }], at);
  };
  const devi = () => folk.list.find((p) => p.who === KEEPER);
  const choose = (w) => {
    const k = w && mark(page, w.id), p = devi();
    if (w && !own.has(k)) {
      if ((world.pitis ?? 0) < w.price) {
        trying = null;
        paint();
        return p && folk.hail(p.name, say(POOR[lines++ % 2]), 2.6, p);
      }
      world.pitis -= w.price;
      own.add(k);
      h.heard?.push("coins");
      if (p) folk.hail(p.name, say(SOLD[lines++ % 2]), 2.6, p);
    }
    if (w) wearing[slot(page)] = w.id;
    else delete wearing[slot(page)];
    trying = null;
    paint();
    draw();
  };
  const back = () => {
    if (!page) return close();
    page = trying = null;
    paint();
    draw(from);
  };
  const list = panel({ nav, hero: { set pads(v) {
    h.pads = v;
  }, get padded() {
    return h?.padded;
  }, set padded(v) {
    h.padded = v;
  } }, on: () => on, back, start: () => close(), chosen: (o) => {
    if (!page) return;
    const to = o && "id" in o ? { part: page, id: o.id } : null;
    if (to?.id === trying?.id && to?.part === trying?.part) return;
    trying = to;
    paint();
  } });
  const open = () => {
    if (world.halt || world.paper || h.mode || h.action) return;
    on = world.halt = world.live = true;
    page = trying = null;
    turn = 0;
    const p = devi();
    if (p) h.heading = Math.atan2(h.x - p.x, h.z - p.z);
    aside = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].find((a) => [-0.2, 0, 0.2].every((b) => clear(h.heading + a + b))) ?? 0;
    h.drop();
    h.mode = mode;
    h.offer = null;
    h.acts = [];
    paint();
    show(true);
    draw(0);
    list.wake();
  };
  const close = () => {
    if (!on) return;
    on = world.halt = world.live = false;
    trying = null;
    if (h.mode === mode) h.mode = null;
    show(false);
    h.drop();
    paint();
  };
  const clear = (a) => {
    for (let d = 0.6; d <= 3.2; d += 0.4) {
      const x = h.x + sin(a) * d, z = h.z + cos(a) * d;
      if (h.hits(x, z, h.feet + 0.7, 0.2, 0.6) || folk.list.some((p) => hypot(p.x - x, p.z - z) < 0.65)) return false;
    }
    return true;
  };
  const film = (cam, dt) => {
    turn += dt * 0.35;
    const mount = WARES[page]?.mount;
    if (mount) {
      const animal = h.parts.find(p=>p.herd)?.herd.find(s=>s.name===mount);
      const s = animal?.preview?.();
      if (s) {
        if (!kept?.includes(s)) paint();
        animal.wrapper.visible = true;
        const a = s.yaw + 1.35 + sin(turn)*.55, d = mount === "horse" ? 2 : 3.6;
        const y = s.y + s.marks.seat[1], side = cam.aspect > 1 ? d*.26 : 0;
        cam.position.set(s.x + sin(a)*d, y + d*.44, s.z + cos(a)*d);
        cam.lookAt(s.x + cos(a)*side, y, s.z - sin(a)*side);
        cam.updateMatrixWorld();
        return;
      }
    }
    const portrait = page === "face" || page === "hair";
    const cloth = page === "cut" || page === "fold";
    const near = page === "hilt" || page === "sheath", d = portrait ? .76 : cloth ? 1.85 : near ? 1.15 : 3, a = h.heading + (near ? -2.55 : portrait ? (page === "hair" ? 1.8 + sin(turn)*1.45 : sin(turn)*.65) : aside + (cloth ? 1.35 : 0.22) * sin(turn)), y = h.feet + (portrait ? (heir() === "som" ? 1.41 : 1.56) : cloth ? 1.29 : near ? 0.98 : 0.95);
    cam.position.set(h.x + sin(a) * d, y + (portrait ? .03 : .25), h.z + cos(a) * d);
    const side = cam.aspect > 1 ? d * 0.26 : 0;
    cam.lookAt(h.x + cos(a) * side, y - (near ? 0.03 : 0.07), h.z - sin(a) * side);
    cam.updateMatrixWorld();
    h.me.body.visible = true;
  };
  return {
    groups: [],
    shop: { open, close, wearing, own, paint, choose, give(part, id) {
      own.add(mark(part, id));
      wearing[slot(part)] = id;
      paint();
      return find(part, id).name;
    }, get page() {
      return page;
    }, set page(v) {
      page = v;
    } },
    keep: () => ({ shop: { own: [...own], wearing: { ...wearing } } }),
    recall({ shop }) {
      if (!shop) return;
      for (const k of shop.own ?? []) own.add(k);
      Object.assign(wearing, shop.wearing);
      stale = true;
    },
    update(hero, cam, dt) {
      h ??= hero;
      clock += dt;
      const man = h.hero.as ?? h.hero, herd = h.parts.find((p) => p.herd)?.herd ?? [];
      if (!on && Object.keys(wearing).length && (stale || !kept || [man, ...herd.map((s) => s.steed)].some((v, i) => v !== kept[i]))) stale = false, paint();
      if (on) return film(cam, dt);
      const p = devi();
      if (!p || h.mode || h.action || h.offer?.first || Math.abs(p.y - h.feet) > 1) return;
      const dx = p.x - h.x, dz = p.z - h.z, d = hypot(dx, dz);
      if (d < 2.6 && (sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.4) h.offer = { text: say("Look at Devi’s cloth"), label: "Cloth", go: open };
    }
  };
}
