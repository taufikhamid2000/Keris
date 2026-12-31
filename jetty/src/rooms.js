import * as THREE from "three";
import { crouch, drop, ladder, onBeam } from "./beams.js";
import { bed, books, gold, loft, meet, nobat, sit } from "./chambers.js";
import { devout, still } from "./devout.js";
import { BACK, BAY, CX, CZ, END, FL, FRONT, HALF, into, LOFT, place, ROOMS, seen, TOP } from "./floorplan.js";
import { furniture, painted } from "./furniture.js";
import { loadHero } from "./hero.js";
import { palace } from "./istana.js";
import { GB } from "./kit.js";
import { picture } from "./load.js";
import { rng } from "./noise.js";
import { reacting } from "./poses.js";
import { trouble } from "./wanted.js";
import { ceiling, curtain, gables, lofts, partitions, shutters, stairs } from "./walls.js";
import { say } from "./words.js";
const { min, max, abs, hypot, PI } = Math, V3 = THREE.Vector3;
const PEOPLE = [
  { room: "books", who: "beras", at: [20.2, -10.2], turn: 0.35, pose: "read", skin: [0.92, 0.84, 0.78], cloth: [0.75, 0.86, 0.8], name: "Encik Yusuf, palace scribe", lines: ["I copy one page a day. A tired hand makes mistakes.", "We wrap each book in cloth. The damp here eats paper faster than rats do.", "Tales of old heroes are for reading aloud. Come back some evening and listen."] },
  { room: "nobat", who: "rempah", at: [-26.35, -4.75], turn: PI / 2, pose: "rest", skin: [0.8, 0.72, 0.66], cloth: [1.05, 0.82, 0.3], name: "Pak Leman, nobat drummer", lines: ["When the nobat plays, a Sultan is being honoured. We don’t play for dancing.", "My father had this drum before me. My son will have it after me.", "Please don’t touch the drums. Not even to see if they’re dusty."] },
  { room: "gold", who: "awang", at: [27.3, -8], turn: -0.9, guard: true, skin: [0.86, 0.78, 0.72], name: "Megat, treasury guard", lines: ["You have seen it. Now go, before I have to shout.", "I count the chests every night. The number never changes, and it had better not."] },
  { room: "hall", who: "dara", at: [16.7, 3], turn: -1.2, name: "Dayang Seri, keeper of the curtain", lines: ["Behind this curtain are the Sultan’s own rooms. Nobody goes in uncalled.", "If the curtain is closed, the answer is no. It is always closed."] }
];

function assemble(f, mats, S, many) {
  const { M, one, kits, Z, jars, chests, chestW, chestG, bright, see } = f;
  for (const [n, o] of Object.entries(kits)) for (const [k, gb] of Object.entries(o)) if (gb.p.length) {
    const m = one(Z[n].at, gb, mats[k]);
    if (n !== "walls" || k !== "wood") see.push(m);
  }
  for (const [n, list] of Object.entries(chests)) see.push(many(Z[n].at, chestW, M.hall, list), many(Z[n].at, chestG, bright, list));
  const heaps = {}, home = ([, , m]) => {
    const [x, y, z] = m.elements.slice(12);
    return y > FL + LOFT - 0.1 ? "loft" : Object.keys(ROOMS).find((n) => x > ROOMS[n][0] && x < ROOMS[n][1] && z > ROOMS[n][2] && z < ROOMS[n][3]);
  };
  for (const j of jars) ((heaps[j[0]] ??= {})[home(j)] ??= []).push(j[2]);
  for (const [name, by] of Object.entries(heaps)) for (const [n, list] of Object.entries(by)) {
    const from = S.kit.goods[name][0];
    see.push(many(Z[n].at, from.geo, from.mat, list));
  }
}

async function court({ renderer, world, folk, see }, Z) {
  const people = await Promise.all(PEOPLE.map(async ({ room, who, at: [x, z], turn, pose, skin: s, cloth, guard, name, lines }) => {
    const m = await loadHero(renderer, { dir: `people/${who}/`, ...who === "dara" ? { skin: "people/skin_f", bumps: 0.25 } : {} });
    if (cloth) m.mats.cloth.color.setRGB(...cloth);
    if (guard) {
      m.mats.cloth.map = picture("people/guard/cloth_color.webp", false);
      m.mats.cloth.map.colorSpace = THREE.SRGBColorSpace;
    }
    if (s) m.mats.skin.color.multiply(new THREE.Color(...s));
    const p = { x: CX + x, y: TOP + FL + (room === "nobat" ? 0.18 : pose ? 0.02 : 0), z: CZ + z };
    m.group.position.set(p.x, p.y, p.z);
    m.group.rotation.y = turn;
    const circle = { x: p.x, z: p.z, r: pose ? 0.36 : 0.24, y0: p.y, y1: p.y + (pose ? 1 : 1.6), person: true };
    world.circles.push(circle);
    Z[room].folk.add(m.group);
    see.push(...m.see);
    const guest = { who: "court", crew: false, m, ...p, circle, home: { x: p.x, z: p.z }, flinch: 0, dodge: 0, point: 0, away: new V3(0, 0, 1), step: null, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, a: turn, look: 0, dy: 0, dp: 0, n: 0, tall: pose ? 0.8 : 1.5, name: say(name), lines: lines.map(say) };
    if (!pose) return Object.assign(guest, { body: reacting(m.group, m.bone) });
    const set = devout(m.group, m.bone);
    Object.defineProperty(guest, "step", { get: () => null, set() {} });
    return Object.assign(guest, { body: { reset() {}, pose() {} }, m: { ...m, move: (_, dt) => set(still(pose), dt || 1, 99) } });
  }));
  folk.list.push(...people);
  return people.flatMap((p) => p.m.meshes);
}

export { BACK, BAY, CX, CZ, FL, FRONT, HALF, LOFT, TOP };
export async function loadRooms({ renderer, S, world, folk, M, root, hall, land, outer, see, many, one, planks, plank, drape, pillow, roofed, pad, wallBox, post, skin, plain, base, POST, DARK, CARVE, HW, YEL, RED }) {
  const warm = [0.5, 0.21, 0.065], art = skin({ ...plain, map: painted(), normalMap: base.normalMap, roughness: 0.9 }, "prop", { shade: 1, glow: warm });
  const bright = skin({ ...plain, color: new THREE.Color(1, 0.46, 0.05), metalness: 0.62, roughness: 0.34 }, "prop", { shade: 1, glow: [0.26, 0.13, 0.03] });
  const mats = { wood: M.hall, carve: M.hallCarve, gold: bright, cloth: M.cloth, art }, r = rng(1511), tone = (a = 0.62, b = 0.95) => {
    const g = a + r() * (b - a);
    return [g, g * 0.78, g * 0.6];
  };
  const Z = {}, kits = {}, zone = (n) => {
    Z[n] = { at: n === "hall" ? hall : new THREE.Group(), folk: new THREE.Group() };
    if (n !== "hall") root.add(Z[n].at);
    outer.add(Z[n].folk);
    return kits[n] = Object.fromEntries(Object.keys(mats).map((k) => [k, new GB()]));
  };
  for (const n of [...Object.keys(ROOMS), "loft", "walls"]) zone(n);
  const f = { M, see, one, plank, planks, roofed, pad, wallBox, post, POST, DARK, CARVE, HW, YEL, RED, kits, Z, r, tone, bright, ...furniture({ kits, drape, pillow, wallBox, post, CARVE, RED }) };
  let who = { feet: 0, x: 0, z: 0 };
  partitions(f);
  gables(f);
  ceiling(f);
  lofts(pad, (x, z) => palace.loft(who) || who.rung ? TOP + FL + LOFT : -Infinity);
  for (const furnish of [meet, nobat, books, gold, shutters, sit, bed, loft, stairs]) furnish(f);
  const drapes = curtain(f);
  assemble(f, mats, S, many);
  const bodies = await court({ renderer, world, folk, see }, Z);
  S.hideInDeck.push(...bodies);
  S.hideInWater.push(...bodies);

  const coarse = matchMedia("(pointer:coarse)").matches;
  let open = 0, clock = 0, was = {}, told = {}, noise = 0, heard = 0;
  const hail = (who, line, wait = 14) => {
    if (clock < (told[line] ?? 0)) return;
    told[line] = clock + wait;
    folk.hail(say(who), say(line), 3.4);
  };
  const KADIR = "Tun Kadir, keeper of the hall";
  return {
    court: Z.hall.folk,
    enter(hero, input) {
      if (hero.rung) hero.rung = false;
      return ladder(hero, input) ?? (input.down && palace.loft(hero) ? crouch() : null);
    },
    update(hero, cam, dt, near) {
      who = hero;
      clock += dt;
      if (hero.mode?.name !== "ladder") hero.rung = false;
      const p = place(hero), v = place({ x: cam.position.x, z: cam.position.z, feet: cam.position.y }), aloft = palace.loft(hero);
      const parts = p.y < 4.5 && p.y > -0.3 && (hypot(p.x - END, p.z - 0.8) < 1.25 || abs(p.z - 0.8) < 3 && abs(p.x - END) < 4 && (v.x - END) * (p.x - END) < 0);
      open += (+parts - open) * min(1, dt * 6);
      if (open < 0.01) open = 0;
      drapes.forEach((g) => g.scale.z = 1.06 - 0.86 * open);
      if (aloft) {
        const roof = TOP + roofed(v.x, v.z) - 0.3;
        cam.position.y = max(min(cam.position.y, roof), hero.feet + 0.25);
      }
      for (const z of Object.values(Z)) z.at.visible = z.folk.visible = false;
      land.visible = true;
      if (!near) return;
      const on = seen(cam, open);
      for (const n of [...on, "walls"]) if (Z[n]) Z[n].at.visible = Z[n].folk.visible = true;
      land.visible = on.has("out");
      if (dt <= 0) return;
      const gold = into("gold", p), own = into("sit", p) || into("bed", p, 0);
      if (into("books", p) && p.x > 20.4) hail("Megat, treasury guard", "That’s close enough. The next room is the Sultan’s treasury.");
      if (p.x > 13.6 && p.x < END && abs(p.z - 0.8) < 2.6 && abs(p.y) < 1) hail("Dayang Seri, keeper of the curtain", "Stop there, please. The curtain is closed, and the Sultan’s rooms are behind it.");
      if (gold && !was.gold) trouble(2);
      if (own && !was.own) trouble(2);
      was = { gold, own };
      if (onBeam(hero) && !hero.mode && !hero.action) {
        hero.offer = { text: say(coarse ? "Drop down" : "Drop down. C to crouch"), label: "Drop down", go: () => drop(hero) };
        noise += hero.speed > 3 ? dt : -dt * 0.3;
      } else noise = max(0, noise - dt * 0.5);
      if (hero.mode?.name === "crouch" && onBeam(hero)) hero.offer = { text: say("Drop down"), label: "Drop down", go: () => drop(hero) };
      noise = max(0, noise);
      if (noise > 0.9) {
        noise = 0;
        folk.hail(say(KADIR), say(heard++ % 2 ? "There’s a man up in the beams! Guards!" : "What was that? Rats in the beams again?"), 3.2);
        if (heard % 2 === 0) trouble(1);
      }
    }
  };
}
