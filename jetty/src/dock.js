import * as THREE from "three";
import { PORTS } from "./berths.js";
import { PACE } from "./float.js";
import { bounty } from "./battle.js";
import { aside, panel } from "./panel.js";
import { asks, best, buy, carried, freight, GOODS, HANDS, MARKETS, mend, newHold, PAIRS, price, ROOM, sell, settle, SHIPS, used, WORKS } from "./trade.js";
import { traders } from "./traders.js";
import { say } from "./words.js";
const { abs, cos, hypot, max, min, round, sin } = Math, OWED = 120, CLERK = { upeh: "latif", hilir: "samad", muar: "indera" };

const MAT = [1.12, 0.92, 0.64], WHITE = [1.55, 1.5, 1.4];
export const PAINTS = {
  sail: { name: "Sails", list: [
    { id: "plain", name: "Plain mat", price: 0, dye: [214, 176, 122], sail: MAT },
    { id: "red", name: "Red bands", price: 12, dye: [150, 40, 28], sail: MAT, mark: { at: [1, 4, 7], color: [0.62, 0.12, 0.07] } },
    { id: "blue", name: "Blue bands", price: 12, dye: [44, 62, 120], sail: MAT, mark: { at: [1, 4, 7], color: [0.1, 0.16, 0.42] } },
    { id: "black", name: "Black", price: 16, dye: [44, 40, 38], sail: [0.17, 0.15, 0.14] },
    { id: "white", name: "White cotton", price: 24, dye: [228, 222, 206], sail: WHITE },
    { id: "indigo", name: "Indigo and gold", rare: true, dye: [52, 62, 128], sail: [0.11, 0.14, 0.4], mark: { at: [0, 4, 8], color: [1.15, 0.72, 0.2] } },
    { id: "sunset", name: "Sunset", rare: true, dye: [224, 104, 40], sail: [1.2, 0.46, 0.13], mark: { at: [0, 1, 2], color: [0.72, 0.11, 0.07] } },
    { id: "night", name: "Black and silver", rare: true, dye: [66, 68, 76], sail: [0.1, 0.1, 0.12], mark: { at: [2, 6], color: [1.2, 1.24, 1.3] } }
  ] },
  trim: { name: "Hull", list: [
    { id: "", name: "Red and gold", price: 0, dye: [134, 30, 22] },
    { id: "blue", name: "Blue and gold", price: 14, dye: [36, 52, 116] },
    { id: "green", name: "Green and gold", price: 14, dye: [28, 88, 56] },
    { id: "black", name: "Black and gold", price: 14, dye: [40, 36, 35] },
    { id: "white", name: "White and gold", rare: true, dye: [226, 214, 186] }
  ] },
  flag: { name: "Flag", list: [
    { id: "red", name: "Red", price: 0, dye: [158, 28, 20], flag: [0.62, 0.05, 0.03] },
    { id: "white", name: "White", price: 5, dye: [226, 222, 210], flag: [0.9, 0.87, 0.78] },
    { id: "black", name: "Black", price: 5, dye: [40, 38, 38], flag: [0.045, 0.04, 0.04] },
    { id: "blue", name: "Blue", price: 5, dye: [40, 60, 130], flag: [0.04, 0.09, 0.36] },
    { id: "green", name: "Green", price: 5, dye: [30, 96, 58], flag: [0.03, 0.24, 0.1] },
    { id: "purple", name: "Purple", rare: true, dye: [96, 40, 128], flag: [0.24, 0.05, 0.34] }
  ] }
};
const css = (c) => `rgb(${c.map((v) => round(v <= 1.6 ? min(1, v) * 230 : v)).join(",")})`, fill = (line, ...a) => a.reduce((s, v, i) => s.replace(`%${i + 1}`, v), say(line));

export async function loadDock({ S, world, folk }) {
  const { head, sum, nav, foot, show } = aside("dock"), group = new THREE.Group(), hold = newHold(), works = { hold: 0, sails: 0, planks: 0, guns: 0 }, hands = {}, ships = {}, paint = { sail: "plain", trim: "", flag: "red" }, own = new Set(), taken = new Set();
  group.userData.own = true;
  let h = null, kapal = null, fleet = null, on = false, page = "", place = "", note = "", day = 1, hour = null, owe = OWED, clock = 0, from = 0, trying = null, stowed = "", tick = 0, turn = 0, seen = null, health = 1, char = 0;
  const part = (n) => h.parts.find((p) => p[n]), here = () => kapal.b.port === place, isPort = () => PORTS.some((p) => p.id === place), purse = () => world.pitis ?? 0;
  const earn = (n) => {
    world.pitis = purse() + n;
    h.heard?.push("coins");
  };
  const speak = (id, line, seconds = 3.4) => {
    const p = folk.list.find((q) => q.who === id);
    if (p) folk.hail(p.name, say(line), seconds, p);
  };
  const look = (part, id) => PAINTS[part].list.find((o) => o.id === id) ?? PAINTS[part].list[0];
  const dress = () => {
    const at = (p) => look(p, trying?.part === p ? trying.id : paint[p]), s = at("sail");
    kapal.hull?.dress({ sail: { sail: s.sail, mark: s.mark }, trim: at("trim").id, flag: at("flag").flag });
  };
  const pair = (k) => !!hands[k] && hold.goods[PAIRS[k]] > 0, fine = () => world.fine > 0, neat = () => part("shop")?.shop.wearing?.[`${part("heirs")?.heirs.holder ?? "damak"}:fold`] === "tengkolok";
  const fit = () => {
    const own = SHIPS[kapal.k.name];
    hold.room = own.room ?? ROOM[works.hold];
    Object.assign(kapal.quick, { sail: own.sail ?? PACE.sail * (1 + 0.09 * works.sails), haul: own.haul ?? 1, oars: PACE.oars * (own.oars ?? 1) * (pair("rowers") ? 1.5 : hands.rowers ? 1.3 : 1), nimble: (own.nimble ?? 1) * (hands.rowers ? 1.15 : 1) });
    Object.assign(kapal, { tough: own.tough ?? 1 + 0.45 * works.planks, load: pair("gunner") ? 0.58 : hands.gunner ? 0.7 : 1, sight: hands.pilot ? 1 : 0 });
    if (!kapal.hull) return;
    for (const s of kapal.hull.sails) s.turn.scale.setScalar(own.sail ? 1 : 1 + 0.05 * works.sails);
    for (const g of kapal.hull.mounts) g.on = !g.s || g.z !== kapal.k.guns.at(-1) || !!own.room || works.guns > 0;
  };
  const stow = () => {
    const key = JSON.stringify([hold.goods, hold.freight.map((f) => [f.what, f.n]), !!kapal.hull, hold.room]);
    if (key === stowed) return;
    stowed = key;
    kapal.load01 = used(hold) / hold.room;
    fit();
    const list = [];
    for (const [g, n] of [...hold.freight.map((f) => [f.what, f.n]), ...Object.entries(hold.goods)]) for (let i = 0; i < n; i++) list.push(GOODS[g]);
    kapal.stow(list);
  };

  const deal = (good, way) => {
    const r = way > 0 ? buy(hold, place, good, day, purse()) : sell(hold, place, good, day, fine());
    note = r.no ?? "";
    if (r.pay) earn(r.pay);
    draw();
  };
  const pay = (price, done) => {
    if (purse() < price) note = "That costs more than you have.";
    else earn(-price), note = "", done();
    draw();
  };
  const go = (to) => {
    if (!page) from = list.at;
    page = to;
    note = "";
    draw(0);
  };
  const names = (all) => all.map((m) => say(MARKETS[m].name)).join(", ");
  const about = (o) => {
    if (note) return say(note);
    if (o?.good) {
      const { from, to } = best(o.good), paid = hold.paid[o.good];
      return (paid ? fill("You paid about %1 each.", round(paid)) + "\n" : "") + fill("Cheap: %1. Wanted: %2.", names(from), names(to)) + (o.good === "cloth" ? "\n" + say("Buyers pay more for cloth if you wear songket.") : "");
    }
    return o?.line ? say(o.line) : page === "goods" || !isPort() ? say("‹ sells one, › buys one.") : "";
  };
  const goods = () => Object.keys(GOODS).filter((g) => price(hold, place, g, day)).map((g) => {
    const q = price(hold, place, g, day);
    return { good: g, label: GOODS[g].name, dot: css(GOODS[g].dye), less: asks(q, g, fine()), value: String(hold.goods[g] ?? 0), more: q.buy ?? "–", turn: (way) => deal(g, way) };
  });
  const due = () => hold.freight.filter((f) => f.to === place).map((f) => ({ label: fill("Hand over the %1", say(GOODS[f.what].name).toLowerCase()), value: `+${carried(f, neat())} pitis`, line: "The cargo they paid you to carry. Wear a tengkolok and he pays a little more.", go() {
    hold.freight.splice(hold.freight.indexOf(f), 1);
    earn(carried(f, neat()));
    h.done?.("cargo");
    h.train?.("haul", "strength", 0.6);
    draw();
  } }));
  const armed = ([k]) => !!kapal.fire || !/^(guns|gunner|pilot)$/.test(k);
  const sea = () => part("battle")?.battle, hunting = () => {
    const b = sea(), { hunt } = b;
    if (hunt?.done) return [{ label: "Collect the reward", value: `+${hunt.pay} pitis`, line: "For beating the sea robbers.", go() {
      earn(hunt.pay);
      h.done?.("hunt");
      b.hunt = null;
      draw();
    } }];
    if (hunt && !hunt.on) return [{ label: "Try the hunt again", value: `${hunt.pay} pitis`, line: fill("They hide behind %1. Beat them and come back for the money.", say(b.isle(hunt))), go() {
      hunt.on = true;
      draw();
    } }, { label: "Give up the hunt", line: "New work comes every morning.", go() {
      b.hunt = null;
      draw();
    } }];
    if (hunt) return [{ label: "Hunt sea robbers", value: say("Under way"), line: fill("They hide behind %1. The gold mark on the dial points there.", say(b.isle(hunt))) }];
    const o = bounty(day);
    return taken.has(`hunt${day}`) ? [] : [{ label: "Hunt sea robbers", value: `${o.pay} pitis`, line: fill("They hide behind %1. Beat them and come back for the money.", say(b.isle(o))), go() {
      b.hunt = { ...o, on: true };
      taken.add(`hunt${day}`);
      draw();
    } }];
  };
  const change = (id) => {
    if (used(hold) > (SHIPS[id].room ?? ROOM[works.hold])) return note = "Her hold is too small for this cargo. Sell some first.", draw();
    ships[kapal.k.name] = { health: kapal.health, char: kapal.blaze.char };
    kapal.swap(id);
    kapal.health = ships[id]?.health ?? 1;
    kapal.blaze.char = ships[id]?.char ?? 0;
    h.heard?.push("haul");
    note = "";
    draw();
  };
  const route = (f) => f.to === "muar" ? "Take it to: Muar, far down the coast past Hilir. Paid when you hand it over." : fill("Take it to: %1. Paid when you hand it over.", say(MARKETS[f.to].name));
  const PAGES = {
    "": () => !here() && isPort() ? [{ label: "Send for the ship", line: "The crew rows her here from wherever she is.", go() {
      close();
      kapal.fetch(PORTS.find((p) => p.id === place));
      speak(CLERK[place], "I’ll send a boat out. Watch the water, she won’t be long.");
    } }, { label: "Leave", go: () => close() }] : [
      ...due(), ...isPort() ? [
        { label: "Buy and sell", go: () => go("goods") },
        { label: "Carry cargo for pay", go: () => go("freight") },
        ...sea() && place !== "muar" ? hunting() : [],
        { label: "Hire crew", go: () => go("crew") },
        ships.penjajap && { label: "Change ships", go: () => go("ships") },
        place === "upeh" && { label: "The boatbuilder", go: () => go("yard") },
        worn() && repair()
      ] : goods(), { label: "Leave", go: () => close() }],
    goods: () => [...goods(), { label: "Back", go: () => back() }],
    freight: () => [...freight(place, day).filter((f) => !taken.has(f.key)).map((f) => ({ label: fill("%1 loads of %2", f.n, say(GOODS[f.what].name).toLowerCase()), value: `${f.pay} pitis`, line: route(f), go() {
      if (used(hold) + f.n > hold.room) note = "There is no room for it in the hold.";
      else hold.freight.push(f), taken.add(f.key), h.heard?.push("knock"), note = "";
      draw();
    } })), ...hold.freight.map((f) => ({ label: fill("%1 loads of %2", f.n, say(GOODS[f.what].name).toLowerCase()), value: say("Aboard"), line: route(f) })), { label: "Back", line: "New work comes every morning.", go: () => back() }],
    crew: () => [...Object.entries(HANDS).filter(armed).map(([k, o]) => ({ label: o.name, value: hands[k] ? say("Aboard") : `${o.price} pitis`, line: hands[k] && o.pair || o.line, go() {
      if (!hands[k]) pay(o.price, () => (hands[k] = true, fit()));
    } })), { label: "Back", go: () => back() }],
    ships: () => [...Object.entries(SHIPS).map(([id, o]) => ({ label: o.name, value: kapal.k.name === id ? say("In the water") : ships[id] || !o.price ? say("Laid up") : `${o.price} pitis`, line: o.line, go() {
      if (kapal.k.name === id) return;
      if (ships[id]) return change(id);
      if (owe > 0) return note = "Pay for the Helang Laut first, then we talk about another.", draw();
      pay(o.price, () => {
        ships[id] = { health: 1, char: 0 };
        speak("deraman", "She’s called Camar. Light as a gull, so don’t load her like an elephant.", 5);
      });
    } })), { label: "Back", line: "One ship sails at a time. The other waits at the jetty.", go: () => back() }],
    yard: () => [
      { label: ships.penjajap ? "Change ships" : "A second ship", go: () => go("ships") },
      owe > 0 && { label: "Pay for the ship", value: `${owe} pitis`, line: "Deraman built her and trusts you for the money. Pay what you can.", go() {
        const n = min(owe, purse());
        if (n < 1) return note = "You have nothing to pay with.", draw();
        owe -= n;
        earn(-n);
        note = "";
        if (!owe) speak("deraman", "Paid in full! She’s yours, down to the last peg. Any paint you like, no charge.", 5);
        draw();
      } },
      worn() && repair(),
      ...(kapal.k.name === "lancaran" ? Object.entries(WORKS) : []).filter(armed).map(([k, o]) => ({ label: o.name, value: works[k] >= o.price.length ? say("Done") : `${o.price[works[k]]} pitis`, line: o.line, go() {
        if (works[k] < o.price.length) pay(o.price[works[k]], () => (works[k]++, fit(), h.heard?.push("chop")));
      } })),
      ...Object.entries(PAINTS).map(([k, o]) => ({ label: o.name, value: say(look(k, paint[k]).name), line: "Change how she looks.", go: () => go(k) })), { label: "Back", go: () => back() }]
  };
  for (const k of Object.keys(PAINTS)) PAGES[k] = () => [...PAINTS[k].list.filter((o) => !o.rare || own.has(`${k}:${o.id}`)).map((o) => {
    const mine = !o.price || !owe || own.has(`${k}:${o.id}`);
    return { paint: o.id, label: o.name, dot: css(o.dye), value: paint[k] === o.id ? "✓" : mine ? say("Yours") : `${o.price} pitis`, go: () => pay(mine ? 0 : o.price, () => {
      own.add(`${k}:${o.id}`);
      paint[k] = o.id;
    }) };
  }), { label: "Back", go: () => back() }];
  const worn = () => kapal.health < 0.995 || kapal.blaze.char > 0.01, bill = () => mend(kapal.health, kapal.blaze.char);
  const repair = () => ({ label: "Mend the hull", value: `${bill()} pitis`, line: "If you are short of money, they mend what you can pay for.", go() {
    const cost = bill(), n = min(cost, purse());
    if (!n) return note = "You have nothing to pay with.", draw();
    earn(-n);
    h.heard?.push("chop");
    if (n === cost) kapal.health = 1, kapal.blaze.char = 0;
    else kapal.health = min(1, kapal.health + n / 40);
    note = "";
    draw();
  } });
  const title = () => page in PAINTS ? PAINTS[page].name : { goods: MARKETS[place].name, freight: "Carry cargo for pay", crew: "Hire crew", ships: "Your ships", yard: "Deraman’s yard" }[page] ?? MARKETS[place].name;
  const tell = (o = seen) => {
    seen = o;
    sum.textContent = `${purse()} pitis · ${fill("Cargo: %1 of %2", used(hold), hold.room)}`;
    foot.textContent = about(o);
  };
  const draw = (at) => {
    const t = say(title());
    head.textContent = t[0].toUpperCase() + t.slice(1);
    list.fill(PAGES[page](), at);
    tell(seen);
  };
  const back = () => {
    if (!page) return close();
    trying = null;
    dress();
    page = page in PAINTS ? "yard" : "";
    note = "";
    draw(page ? 0 : from);
  };
  const list = panel({ nav, hero: { set pads(v) {
    h.pads = v;
  }, get padded() {
    return h?.padded;
  }, set padded(v) {
    h.padded = v;
  } }, on: () => on, back, start: () => close(), chosen(o) {
    if (o?.label !== seen?.label) note = "";
    if (page in PAINTS) {
      const to = o && "paint" in o ? { part: page, id: o.paint } : null;
      if (to?.id !== trying?.id) trying = to, dress();
    }
    tell(o);
  } });
  const mode = {
    name: "trade",
    step: () => 0,
    pose(_, dt) {
      h.hero.move(0, dt);
    }
  };
  const open = (id, at = "") => {
    if (world.halt || world.paper || h.action || h.mode && h.mode.name !== "helm") return;
    on = world.halt = world.live = true;
    place = id;
    page = at;
    note = "";
    seen = null;
    h.drop();
    if (h.mode) kapal.trading = isPort() ? {} : fleet.beside(kapal.b, 60) ?? {};
    else h.mode = mode;
    h.offer = null;
    h.acts = [];
    show(true);
    draw(0);
    list.wake();
  };
  const close = () => {
    if (!on) return;
    on = world.halt = world.live = kapal.trading = false;
    trying = null;
    if (h.mode === mode) h.mode = null;
    show(false);
    h.drop();
    dress();
  };
  const film = (cam, dt) => {
    turn += dt * 0.12;
    const { b } = kapal, a = 0.95 + 0.35 * sin(turn), d = cam.aspect > 1 ? 21 : 30, off = cam.aspect > 1 ? d * 0.26 : 0;
    cam.position.set(b.x + sin(a) * d, 3.4, b.z + cos(a) * d);
    cam.lookAt(b.x + cos(a) * off, 2.6, b.z - sin(a) * off);
    cam.updateMatrixWorld();
  };
  const near = (id, reach = 2.7) => {
    const p = folk.list.find((q) => q.who === id && !q.gone);
    if (!p || abs(p.y - h.feet) > 1) return null;
    const dx = p.x - h.x, dz = p.z - h.z, d = hypot(dx, dz);
    return d < reach && (sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.3 ? p : null;
  };
  return {
    groups: [group],
    dock: { open, close, hold, works, hands, ships, paint, own, fit, give(part, id) {
      own.add(`${part}:${id}`);
      paint[part] = id;
      dress();
      return look(part, id).name;
    }, get page() {
      return page;
    }, get day() {
      return day;
    }, get hunted() {
      return taken.has(`hunt${day}`);
    }, get owe() {
      return owe;
    }, get fleet() {
      return fleet;
    } },
    keep: () => ({ dock: { goods: hold.goods, paid: hold.paid, freight: hold.freight, works, hands, ships, paint, own: [...own], taken: [...taken].slice(-12), owe, day, health: kapal?.health ?? health, char: +(kapal?.blaze.char ?? char).toFixed(2) } }),
    recall({ dock: s }) {
      if (!s) return;
      for (const k of ["goods", "paid"]) Object.assign(hold[k], s[k]);
      hold.freight.push(...s.freight ?? []);
      Object.assign(works, s.works);
      Object.assign(hands, s.hands);
      Object.assign(ships, s.ships);
      Object.assign(paint, s.paint);
      for (const k of s.own ?? []) own.add(k);
      for (const k of s.taken ?? []) taken.add(k);
      owe = s.owe ?? OWED;
      day = s.day ?? 1;
      health = s.health ?? 1;
      char = s.char ?? 0;
      if (kapal) kapal.health = health, kapal.blaze.char = char, kapal.fitted();
    },
    update(hero, cam, dt) {
      if (!h) h = hero;
      if (!kapal) {
        kapal = part("kapal")?.kapal;
        if (!kapal) return;
        kapal.fitted = () => (fit(), dress(), stowed = "");
        fleet = traders({ S, world, kapal, group, folk, towns: () => part("towns")?.towns });
        kapal.crowd = fleet.crowd;
        kapal.offer = () => {
          const o = fleet.beside(kapal.b), slow = abs(kapal.b.speed) < 3.2;
          if (!o || !slow) return false;
          h.offer = { text: fill("Trade with %1", say(MARKETS[o.kind].name)), label: "Trade", first: true, go: () => open(o.kind) };
          return true;
        };
        kapal.acts = (acts) => kapal.b.port && acts.push({ label: "Trade", key: "B", go: () => open(kapal.b.port) });
        kapal.health = health;
        kapal.blaze.char = char;
        kapal.fitted();
      }
      clock += dt;
      const now = part("cycle")?.cycle.time;
      if (hour !== null && now < hour - 12) day++;
      hour = now ?? hour;
      settle(hold, dt);
      stow();
      if (hands.carpenter && dt > 0 && kapal.health < (pair("carpenter") ? 0.95 : 0.75) && !kapal.aiming) kapal.health = min(pair("carpenter") ? 0.95 : 0.75, kapal.health + dt / 260);
      if (kapal.b.port && dt > 0 && kapal.health < 0.6) kapal.health = min(0.6, kapal.health + dt / 100);
      fleet.update(cam, kapal.wind, clock, dt);
      const { b } = kapal;
      if (b.port && dt > 0) b.sail += max(-dt / 1.5, min(dt / 1.5, (on && page === "sail" ? 1 : 0) - b.sail));
      if (kapal.sailing && (tick -= dt) < 0) {
        tick = 0.5;
        const o = fleet.beside(b, 46);
        if (o) fleet.hail(o, clock);
      }
      if (on) return (page === "yard" || page === "ships" || page in PAINTS) && here() && film(cam, dt);
      if (h.mode || h.action || h.offer?.first) return;
      const id = Object.keys(CLERK).find((k) => near(CLERK[k]));
      if (id) h.offer = { text: say(id === "muar" ? "Talk to the keeper of the landing" : "Talk to the harbour master’s clerk"), label: "Trade", go: () => open(id) };
      else if (near("deraman")) h.offer = { text: say("Talk to Deraman about the ship"), label: "Ship", go: () => open("upeh", b.port === "upeh" ? "yard" : "") };
    }
  };
}
