import * as THREE from "three";
import { air } from "./hours.js";
import { loadHero } from "./hero.js";
import { file } from "./load.js";
import { GB, mat4, rope, sag, wrap as wound } from "./kit.js";
import { ground } from "./land.js";
import { beyond, height, outside } from "./map.js";
import { gap } from "./parkour.js";
import { BLOCK, BLOCKD, DIZZY, DRAWN, FALL, GUARD, HURT, MOVES, RISE, SPEAR, mix, play, sway } from "./silat.js";
import { puppet, runner } from "./tackle.js";
import { taste } from "./taste.js";
import { trouble } from "./wanted.js";
import { say } from "./words.js";
import { wrap } from "./sums.js";
const { sin, cos, min, max, abs, hypot, atan2, random, floor, PI } = Math, V3 = THREE.Vector3;
const any = (l) => l[floor(random() * l.length)];
const PARRY = 0.26, ENOUGH = 0.08, BARELY = 0.04, ROLL = 0.36, BLOCKS = 3, CALLED = 10, ENDING = 2, LINE = 0.75, AGAIN = 0.2, OPEN = 0.9, SEE = 4.6, PACE = 2.1, RING = { x: -24.3, z: -54.6, r: 2.7 };
const CHAIN = ["punch", "elbow", "kick"], EDGE = ["slash", "stab", "slash"];
const SWINGS = { spear: "thrust", fist: "cross", parang: "chop" }, HARM = { thrust: 0.2, chop: 0.16, cross: 0.13 };
const TAUNTS = ["Lay down your hands!", "You dare raise your hand to the Sultan’s men?", "Hold him! Don’t let him dance!"], BEATEN = ["Enough! Enough!", "He fights like the wind."];
const TOLL = ["You there. Five pitis, and you walk on.", "This path belongs to us tonight. Five pitis."], GREED = ["Wrong answer.", "Then we take it ourselves."], ROUTED = ["Run! He knows silat!", "Not worth five pitis!"], THUGS = [{ who: "rempah", cloth: [0.42, 0.3, 0.24], skin: [0.84, 0.76, 0.7], name: "Dock thug" }, { who: "beras", cloth: [0.3, 0.34, 0.36], skin: [0.74, 0.66, 0.6], name: "Dock thug" }];
export const MEN = { guard: { hp: 5, full: 5, wary: 0.65 }, thug: { hp: 4, full: 4, wary: 0.2 } };
const ANSWERS = { spear: "A spear. Step sideways, out of its line.", fist: "Fists come in pairs. Block just before the first one lands.", parang: "A parang swings wide. Let it pass, then strike." };
const LESSONS = [
  { start: "Good. Strike me. Three in a row, without stopping to admire them.", win: "Not bad. Now you may learn to take an arm. Block just before I hit you, then strike.", skill: "New: block at the last moment, then strike to throw him" },
  { start: "Again. Wait for me this time. Let me come to you.", win: "Better. Here is the sweep. Hold your guard and strike low.", skill: "New: strike while blocking to sweep his legs" },
  { start: "Now draw the keris. I will not go easy.", win: "That keris has moved like that before. Whose was it?", skill: "Pak Damar has nothing more to teach you. Come back to spar." },
  { start: "Come, then. An old man needs the exercise.", win: "Ha! Go and eat something. You earned it.", skill: "" }
];

export async function loadFight({ renderer, S, world, folk }) {
  const read = async (n) => JSON.parse(new TextDecoder().decode(await file(n + "/pose.json")));
  const [mine, guardly] = await Promise.all([read("hero"), read("people/awang")]);
  const group = new THREE.Group(), see = [], style = document.createElement("style"), box = document.createElement("div"), red = document.createElement("div"), pips = document.createElement("div"), card = document.createElement("div"), threat = document.createElement("div"), spirit = document.createElement("div"), glow = halo();
  group.add(glow);
  see.push(glow);
  style.textContent = `#health{position:fixed;left:0;right:0;bottom:calc(20px + env(safe-area-inset-bottom));margin:auto;width:120px;height:6px;border-radius:3px;background:#0009;overflow:hidden;opacity:0;transition:opacity .4s;pointer-events:none}
#health i{position:absolute;inset:0;background:#d9553f;transform-origin:left}
#health i:first-child{background:#f4e6c8}
#health.last{box-shadow:0 0 0 2px #ffd79a,0 0 12px 3px #ffd79a}
#pain{position:fixed;inset:0;background:radial-gradient(ellipse at center,#5a0a0000 45%,#6a0d06cc);opacity:0;pointer-events:none}
#pips{position:fixed;left:0;top:0;display:flex;gap:4px;opacity:0;transition:opacity .2s;pointer-events:none;filter:drop-shadow(0 1px 2px #000)}
#pips i{width:9px;height:9px;transform:rotate(45deg);background:#f4e6c8;border:1px solid #1a1410}
#pips.open i{background:#ffc02e;box-shadow:0 0 8px 2px #ffc02e}
#pips i.off,#pips.open i.off{background:#0007;box-shadow:none}
#close{position:fixed;left:0;right:0;bottom:calc(74px + env(safe-area-inset-bottom));margin:auto;box-sizing:border-box;width:min(340px,72vw);padding:12px 18px;border-radius:12px;background:#080c0ecc;color:#f4ead6;text-align:center;font-size:16px;opacity:0;transition:opacity .25s;pointer-events:none}
#close.on{opacity:1}
#close div{position:relative;height:9px;margin:2px 0 9px;border-radius:5px;background:#26323a}
#close i{position:absolute;inset:0;border-radius:5px;background:#d9553f;transform-origin:left}
#close u{position:absolute;top:-4px;width:2px;height:17px;background:#ffd79a}
#threat i{position:fixed;top:42%;width:22px;height:22px;margin-top:-11px;border:solid #ff5a3c;border-width:6px 0 0 6px;filter:drop-shadow(0 0 3px #000) drop-shadow(0 0 2px #000);opacity:0;transition:opacity .08s;pointer-events:none}
#threat i:first-child{left:calc(20px + env(safe-area-inset-left));transform:rotate(-45deg)}
#threat i:last-child{right:calc(20px + env(safe-area-inset-right));transform:rotate(135deg)}
#threat i.on{opacity:1}
#spirit{position:fixed;left:0;right:0;bottom:calc(76px + env(safe-area-inset-bottom));margin:auto;width:170px;color:#ffd79a;text-align:center;font-size:15px;font-weight:600;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .2s;pointer-events:none}
#spirit.on{opacity:1}
#spirit div{height:8px;margin-top:3px;border-radius:4px;background:#0009;overflow:hidden}
#spirit i{display:block;height:100%;background:#ffc84a;transform-origin:left}
#spirit.ending{color:#ff8a6a;animation:ending .4s infinite alternate}
#spirit.ending i{background:#ff5a3c}
@keyframes ending{to{opacity:.45}}
body.now #spirit,body.now #threat,body.now #health,body.now #pips,body.now #close,body.clean #health{display:none}`;
  document.head.append(style);
  for (const [o, id] of [[box, "health"], [red, "pain"], [pips, "pips"], [card, "close"], [threat, "threat"], [spirit, "spirit"]]) {
    o.id = id;
    document.body.append(o);
  }
  box.innerHTML = "<i></i><i></i>";
  threat.innerHTML = "<i></i><i></i>";
  spirit.innerHTML = "<span></span><div><i></i></div>";
  card.innerHTML = "<div><i></i><u></u></div><span></span>";

  let h = null, self = null, belt = null, nav = null, law = null, clock = 0, act = null, next = null, chain = 0, chained = 0, w = 0, target = null, dodge = null, hurt = null, down = null, since = -9, guarding = false, freeze = 0, shake = 0, quiet = 0, idle = 0, looked = 0, yawed = 0, drawnAt = -9, breath = 0, wide = 0, skill = 0, step = 0, opening = null, lost = null, woken = false, best = {}, saved = false, safe = 0, clean = 0, power = 0, met = {}, taught = -9;
  const foes = [];
  try {
    skill = +localStorage.getItem("keris-silat") || 0;
  } catch {
  }
  const known = () => world.holder === "damar" ? 3 : skill, armed = () => !!belt?.drawn, hear = (n) => h.heard?.push(n), base = () => armed() ? DRAWN : GUARD;
  const speak = (who, line, seconds = 2.6) => {
    if (clock < quiet) return;
    quiet = clock + 3.4;
    folk.hail(who.name, say(line), seconds, who);
  };

  const foe = (o) => Object.assign({ hp: 4, full: 4, st: "near", t: 0, cd: 0.8 + random() * 0.7, side: random() < 0.5 ? 1 : -1, w: 0, sway: random() * 9, vx: 0, vz: 0, weapon: "fist", down: false, friendly: false, on: false, wary: 0.12, steady: 0 }, o);
  const roam = (x, z, y) => {
    const g = h.floor(x, z, y + 0.4);
    return !(g > -1.2) || abs(g - y) > 0.7 || h.solids.some((s) => !s.person && s.y0 < g + 1.6 && s.y1 > g + 0.35 && gap(s, x, z) < 0.26) ? null : g;
  }, stand = (x, z, y) => nav?.()?.stand(x, z, y) ?? (beyond(x, z) > 0 ? roam(x, z, y) : null);
  const straight = (a, b, y) => {
    if (!(beyond(b.x, b.z) > 0)) return nav().straight(a, b, y);
    const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / 0.6);
    for (let i = 1; i < n; i++) if ((y = stand(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, y)) === null) return false;
    return true;
  };
  const shove = (f, x, z, d) => {
    const l = hypot(x, z) || 1;
    f.vx = x / l * d * 5;
    f.vz = z / l * d * 5;
  };
  const walk = (f, dx, dz) => {
    const { b } = f;
    let x = b.x + dx, z = b.z + dz;
    for (const o of foes) if (o !== f && o.on && !o.down) {
      const u = x - o.b.x, v = z - o.b.z, d = hypot(u, v);
      if (d < 0.75 && d > 0.01) x += u / d * (0.75 - d) * 0.3, z += v / d * (0.75 - d) * 0.3;
    }
    const y = stand(x, z, b.y);
    if (y === null) return false;
    b.x = x;
    b.z = z;
    b.y += (y - b.y) * 0.4;
    return true;
  };
  const strikes = (f, m, dx, dz, d) => {
    if (f.down || f.st === "rise") return;
    if (!/^(dizzy|wind|open)$/.test(f.st) && !m.trip && random() < f.wary + (f.taken > 1 ? 0.25 : 0)) {
      f.st = "ward";
      f.t = 0;
      f.taken = 0;
      f.cd = 0.05;
      push = { x: -dx / d, z: -dz / d, v: 1.5 };
      freeze = 0.05;
      act = next = null;
      hurt = { t: 0.17 };
      return hear("block");
    }
    if (f.st === "wind" && f.counter && !f.done && !m.trip) {
      push = { x: -dx / d, z: -dz / d, v: 1 };
      return hear("block");
    }
    const lethal = armed() && !f.friendly, hit = m.hurt + (h.force ?? 0) + (/^(dizzy|open)$/.test(f.st) ? 1 : 0) + (world.holder === "damar" ? 1 : 0);
    f.hp -= hit;
    const firm = f.st === "wind" && !f.done && f.t > 0.14 && !m.push && !m.trip && f.hp > 0;
    if (!firm) f.st = "hurt", f.t = 0;
    f.taken = clock - (f.hitAt ?? -9) < 1.4 ? (f.taken ?? 0) + 1 : 1;
    f.hitAt = clock;
    shove(f, dx, dz, firm ? 0.1 : m.push ?? 0.45);
    freeze = lethal ? 0.09 : m.hurt > 1 ? 0.08 : 0.055;
    shake = max(shake, 0.012 + 0.01 * m.hurt);
    hear(lethal ? "cut" : m.hurt > 1 ? "hard" : "hit");
    if (m.trip || f.hp <= 0) fell(f, f.hp <= 0);
    else if (!firm && (f.taken > 2 || m.push) && clock > f.steady) f.st = "dizzy", f.taken = 0, f.steady = clock + 4.5;
    if (f.kind === "guard" && !f.provoked) f.provoked = true, trouble(armed() ? 3 : 2, "blame");
  };
  const fell = (f, out) => {
    f.down = true;
    f.out = out;
    f.st = "fall";
    f.t = 0;
    f.rest = out ? f.friendly ? 1.4 : f.kind === "guard" ? 24 : 60 : 0.9;
    hear("fall");
    if (!out) return;
    if (f.kind !== "lanun" || !left()) delete best[f.kind];
    f.beaten?.();
  };

  const free = (name) => !h.mode && !h.action && !h.sunk && !world.arrest && Number.isFinite(h.feet);
  const nearest = (reach) => {
    let best = null, top = 1e9;
    for (const f of foes) if (f.on && !f.down) {
      const dx = f.b.x - h.x, dz = f.b.z - h.z, d = hypot(dx, dz);
      if (d > reach || abs(f.b.y - h.feet) > 1) continue;
      const face = (sin(h.yaw + PI) * dx + cos(h.yaw + PI) * dz) / (d || 1), k = d - face * 0.9 - (f === target ? 0.5 : 0);
      if (k < top) top = k, best = f;
    }
    return best;
  };
  const real = (f) => f.on && !f.down && !f.friendly && f.kind !== "lanun";
  const summon = () => {
    if (h.mode !== mode || down || power || clean < BLOCKS || !foes.some(real)) return;
    clean = 0;
    power = CALLED;
    for (const f of foes) if (real(f) && /^(wind|ward)$/.test(f.st)) f.st = "near", f.t = 0;
    hear("gong");
  };
  const wane = (dt) => {
    if (!power) return;
    const was = power;
    power = max(0, power - dt);
    if (was > ENDING && power <= ENDING) hear("sheathed");
    if (!power) for (const f of foes) f.cd = max(f.cd, 0.5);
  };
  const enter = () => {
    if (h.mode === mode) return true;
    if (!free()) return false;
    h.mode = mode;
    h.moves = [];
    h.input = null;
    act = next = dodge = hurt = down = null;
    chain = 0;
    idle = 0;
    opening = { x: h.x, z: h.z, feet: h.feet, heading: h.heading, yaw: h.yaw, health: max(0.75, h.health), calm: mind()?.calm ?? 1, foes: new Map() };
    return true;
  };
  const mind = () => h.parts.find((p) => p.fit)?.fit;
  const left = () => {
    const all = [...opening?.foes.keys() ?? []].filter((f) => foes.includes(f)), full = all.reduce((a, f) => a + f.full, 0);
    return full ? all.reduce((a, f) => a + max(0, f.hp), 0) / full : 1;
  };
  const again = () => {
    if (!down || !opening) return;
    const { x, z, feet, heading, yaw, health, calm } = opening, m = mind();
    h.glare?.(1, 0, true);
    down = act = next = dodge = hurt = push = last = null;
    guarding = saved = false;
    chain = idle = power = 0;
    freeze = safe = 0;
    Object.assign(h, { x, z, feet, heading, turned: heading, yaw, health, energy: 1, spent: false, winded: 0, stale: 0 });
    if (m) m.slow && m.still(), m.calm = max(calm, 0.5);
    for (const [f, at] of opening.foes) if (foes.includes(f)) {
      Object.assign(f, { hp: f.full, down: false, out: false, on: true, st: "near", t: 0, cd: at.cd, taken: 0, held: false, done: false, steady: 0, vx: 0, vz: 0, pose: null });
      Object.assign(f.b, { x: at.x, y: at.y, z: at.z, yaw: at.yaw });
    }
    api.home?.();
    hear("drawn");
    requestAnimationFrame(() => h.glare?.(0, 420, true));
  };
  const leave = () => {
    self.release();
    if (h.mode === mode) h.mode = null;
    act = next = dodge = hurt = opening = null;
    guarding = false;
    power = 0;
    if (armed()) belt.draw(false);
  };
  const begin = (name) => {
    act = { name, m: MOVES[name], t: 0, hit: false, tired: h.spent };
    h.energy = max(0, h.energy - 0.045);
    h.winded = 0.7;
    if (!h.energy) h.spent = true;
    hear("swing");
    idle = 0;
  };
  let struck = -9;
  const strike = () => {
    if (!h || clock - struck < 0.06) return;
    struck = clock;
    h.tried.hits++;
    if (down || hurt && hurt.t < 0.2 || !enter()) return;
    if (dodge) return void (next = dodge.t > ROLL - 0.1);
    if (act) {
      next = true;
      return;
    }
    fire();
  };
  const fire = () => {
    const f = nearest(3.2);
    target = f ?? target;
    if (f && f.st === "dizzy" && !armed() && known() > 0 && hypot(f.b.x - h.x, f.b.z - h.z) < 1.9 && f.held) {
      f.held = false;
      f.st = "thrown";
      f.t = 0;
      return begin("throw");
    }
    if (guarding && known() > 1 && !armed()) return begin("sweep");
    if (clock - chained > 0.95) chain = 0;
    begin((armed() ? EDGE : CHAIN)[chain % 3]);
    chain++;
  };
  const roll = (dx, dz) => {
    if (dodge || down || h.spent) return;
    const l = hypot(dx, dz), a = target ? atan2(h.x - target.b.x, h.z - target.b.z) : h.heading + PI;
    dodge = { t: 0, x: l ? dx / l : sin(a), z: l ? dz / l : cos(a) };
    h.energy = max(0, h.energy - 0.14);
    h.winded = 0.7;
    if (!h.energy) h.spent = true;
    act = next = null;
    hear("swing");
  };
  const pain = (f, m) => {
    if (dodge && dodge.t < 0.34 || down || safe > 0) return hear("swing"), false;
    const dx = h.x - f.b.x, dz = h.z - f.b.z, d = hypot(dx, dz) || 1;
    if (guarding && !act && -(sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.1) {
      if (clock - since < PARRY) {
        f.st = "dizzy";
        f.t = 0;
        f.held = true;
        freeze = 0.12;
        shake = 0.02;
        h.energy = min(1, h.energy + 0.15);
        h.train?.("lock", "focus", 0.4);
        hear("lock");
        if (real(f) && !power && clean < BLOCKS && ++clean === BLOCKS) h.tell?.("The keris is warm. The ancestor will come if you call.", 4);
        return true;
      }
      h.energy = max(0, h.energy - 0.12);
      shake = 0.015;
      hear("block");
      push = { x: dx / d, z: dz / d, v: 1.3 };
      if (h.energy > 0) return true;
      h.spent = true;
    }
    const cost = HARM[m.name];
    const before = h.health;
    h.health = max(f.friendly ? 0.12 : 0, before - cost * (h.guarded ?? 1) * (f.soft ?? 1) * (world.holder === "damar" ? 0.55 : 1));
    if (h.health <= 0 && before > ENOUGH && !saved) saved = true, safe = 1.2, h.health = BARELY;
    hurt = { t: 0 };
    act = next = null;
    guarding = false;
    push = { x: dx / d, z: dz / d, v: 2.2 };
    freeze = 0.07;
    shake = 0.035;
    red.style.transition = "none";
    red.style.opacity = 0.75;
    requestAnimationFrame(() => {
      red.style.transition = "opacity .6s";
      red.style.opacity = 0;
    });
    hear("hurt");
    if (h.health <= 0 || f.friendly && h.health <= 0.121) drop(f);
    return true;
  };
  let push = null;
  const drop = (f) => {
    const n = left(), was = best[f.kind];
    down = { t: 0, f };
    act = next = dodge = hurt = null;
    clean = power = 0;
    hear("fall");
    lost = { n, was, who: opening?.foes.size > 1 ? null : f.b.name };
    best[f.kind] = min(was ?? 1, n);
    if (!f.friendly) folk.hail(f.b.name, say(any(["Stay down!", "Had enough?"])), 2.2, f.b);
  };
  const ask = () => {
    h.acts = [];
    if (down.t < 0.5 || down.sent || !down.f.friendly && !woken) return;
    h.offer = { text: say("Try again"), label: "Try again", first: true, go: again };
    if (!down.f.friendly) h.acts.push({ label: "Give up", key: "K", go: () => (down.sent = true, h.fallen?.()) });
  };

  const slide = (dx, dz) => {
    const q = h.push(h.x + dx, h.z + dz) || (dx && h.push(h.x + dx, h.z)) || (dz && h.push(h.x, h.z + dz));
    if (!q) return 0;
    const d = hypot(q.x - h.x, q.z - h.z);
    h.x = q.x;
    h.z = q.z;
    return d;
  };
  const mode = {
    name: "fight",
    get out() {
      return !!down;
    },
    step(_, input, dt) {
      const want = guarding;
      guarding = !act && !dodge && !down && !hurt && (h.keys.has("KeyL") || h.keys.has("Block") || !!h.pads?.[5]);
      if (guarding && !want) since = clock;
      const d0 = freeze > 0 ? 0 : dt;
      let gone = 0;
      for (const f of foes) if (f.on && !opening.foes.has(f)) opening.foes.set(f, { x: f.b.x, z: f.b.z, y: f.b.y, yaw: f.b.yaw, cd: max(0.9, f.cd) });
      const f = target?.on && !target.down ? target : null;
      if (f && !down) {
        const a = atan2(f.b.x - h.x, f.b.z - h.z);
        h.heading += wrap(a - h.heading) * min(1, dt * (act ? 16 : 10));
      }
      if (push) {
        gone += slide(push.x * push.v * d0, push.z * push.v * d0);
        if ((push.v -= d0 * 7) <= 0) push = null;
      }
      if (down) {
        down.t += d0;
        const { f } = down;
        if (f.friendly) {
          if (down.t > 1.6 && !down.told) down.told = true, folk.hail(f.b.name, say("Down is not beaten. Breathe, and get up."), 3, f.b);
          if (down.t > 3.8) h.health = max(h.health, 0.6), finish(false), down = null;
        } else if (down.t > 1.9 && !down.sent && !woken) down.sent = woken = true, h.fallen?.();
        return gone;
      }
      if (hurt && (hurt.t += d0) > 0.42) hurt = null;
      if (dodge) {
        const k = dodge.t / ROLL, v = 5.4 * (1 - k) ** 0.7;
        gone += slide(dodge.x * v * d0, dodge.z * v * d0);
        if ((dodge.t += d0) > ROLL) {
          dodge = null;
          if (next) next = null, fire();
        }
        return gone;
      }
      if (act) {
        const { m } = act, rate = act.tired ? 0.72 : 1, was = act.t;
        act.t += d0 * rate;
        if (act.t < m.hit && m.lunge) {
          const d = f ? hypot(f.b.x - h.x, f.b.z - h.z) : 9, far = min(m.lunge, max(0, d - 0.82)) / m.hit;
          gone += slide(sin(h.heading) * far * d0 * rate, cos(h.heading) * far * d0 * rate);
        }
        if (was < m.hit && act.t >= m.hit) land(m);
        if (next && act.t > m.seconds * 0.62 && act.name !== "throw") {
          next = null;
          chained = clock;
          act = null;
          fire();
        } else if (act && act.t >= m.seconds) act = null, chained = clock;
        return gone;
      }
      if (input.up) roll(input.dx, input.dz);
      const l = hypot(input.dx, input.dz);
      if (l > 0 && input.run && !guarding && (!f || (f.b.x - h.x) * input.dx + (f.b.z - h.z) * input.dz < 0)) return leave(), gone;
      if (l > 0) {
        const v = (guarding ? 1.2 : PACE) * dt / l;
        gone += slide(input.dx * v, input.dz * v);
        if (!f) h.heading += wrap(atan2(input.dx, input.dz) - h.heading) * min(1, dt * 9);
      }
      const y = h.floor(h.x, h.z);
      if (h.feet - y > 0.4 || !Number.isFinite(y)) leave();
      else h.feet += (y - h.feet) * min(1, dt * 14);
      idle = foes.some((o) => o.on && !o.down && hypot(o.b.x - h.x, o.b.z - h.z) < 7) || guarding || power ? 0 : idle + dt;
      if (idle > (armed() ? 5 : 2.2)) leave();
      return gone;
    },
    pose(_, dt) {
      const d0 = freeze > 0 ? 0 : dt;
      breath += dt;
      w = min(1, w + dt / 0.12);
      self.release();
      h.hero.move(0, dt);
      const v = min(1, h.speed / PACE);
      step += (v - step) * min(1, dt * 12);
      let k = guarding ? armed() ? BLOCKD : BLOCK : sway(base(), breath, step);
      if (act) k = play(act.m.keys, act.t);
      if (dodge) k = mix(k, { ...base(), hip: [0.6, 0, 0], lean: 20 * (dodge.x * sin(h.heading) + dodge.z * cos(h.heading)), tilt: 16 * (dodge.x * cos(h.heading) - dodge.z * sin(h.heading)) * -1, bend: 18 }, sin(min(1, dodge.t / ROLL) * PI));
      if (hurt) k = play(HURT, hurt.t);
      if (down) k = down.f.friendly && down.t > 2.4 ? play(RISE, down.t - 2.4) : play(FALL, down.t);
      last = last && !(act && act.t < 0.02) ? mix(last, k, min(1, (d0 || dt * 0.05) * (act || hurt || down ? 60 : 13))) : k;
      h.hero.group.updateMatrixWorld(true);
      self.lay(last, w);
    }
  };
  let last = null;
  const land = (m) => {
    let any = false;
    for (const f of [...foes, ...bystanders()]) {
      if (!f.on || f.down) continue;
      const dx = f.b.x - h.x, dz = f.b.z - h.z, d = hypot(dx, dz) || 1;
      if (d > m.reach + 0.12 || abs(f.b.y - h.feet) > 0.9 || (sin(h.heading) * dx + cos(h.heading) * dz) / d < (f === target ? 0.35 : 0.72)) continue;
      any = true;
      if (f.innocent) {
        folk.startle?.(f.b, h.x, h.z);
        folk.hail(f.b.name, say("Are you mad? That hurt!"), 2.6, f.b);
        hear("hit");
        trouble(armed() ? 3 : 2, "throw");
        break;
      }
      if (act.name === "throw") {
        f.hp -= m.hurt - 1;
        f.b.yaw = h.heading + PI;
        shove(f, cos(h.heading), -sin(h.heading), 1.2);
        freeze = 0.08;
        fell(f, f.hp <= 0);
        break;
      }
      if (f.st === "wind" && f.t < 0.2 && f.weapon === "spear" && random() < 0.35 && !f.friendly) {
        hear("block");
        push = { x: -dx / d, z: -dz / d, v: 1 };
        break;
      }
      strikes(f, m, dx, dz, d);
      break;
    }
    if (!any) shake = max(shake, 0);
  };
  const bystanders = () => folk.list.filter((p) => p.m?.group.visible && p.circle && hypot(p.x - h.x, p.z - h.z) < 2 && !foes.some((f) => f.b === p)).map((b) => ({ b, on: true, innocent: true }));

  const wind = (f, t = 0, more = f.weapon === "fist" && !f.friendly) => Object.assign(f, { st: "wind", t, more, done: false, cued: false, counter: f.st === "ward" });
  const brain = (f, dt) => {
    const { b } = f, dx = h.x - b.x, dz = h.z - b.z, d = hypot(dx, dz) || 1, a = atan2(dx, dz), d0 = freeze > 0 ? 0 : dt;
    f.t += d0;
    f.cd -= d0;
    f.sway += dt;
    f.pace = 0;
    if (f.vx || f.vz) {
      const k = Math.exp(-d0 * 7);
      walk(f, f.vx * d0, f.vz * d0);
      f.vx *= k;
      f.vz *= k;
      if (hypot(f.vx, f.vz) < 0.05) f.vx = f.vz = 0;
    }
    if (f.st === "fall") {
      if (f.t > f.rest + 0.8) f.st = "rise", f.t = 0;
      return;
    }
    if (f.st === "rise") {
      if (f.t > 1.5) {
        f.down = false;
        f.st = "near";
        f.cd = 0.9;
        if (f.out) f.hp = f.full, f.up?.();
      }
      return;
    }
    if (f.st === "thrown") {
      b.yaw += wrap(a - b.yaw) * min(1, dt * 12);
      if (f.t > 1.2) f.st = "near";
      return;
    }
    const m = MOVES[SWINGS[f.weapon]], spear = f.weapon === "spear";
    if (f.st === "open") {
      if (f.t > OPEN) f.st = "near", f.cd = 0.4;
      return;
    }
    if (f.st !== "wind" || f.t < 0.3) b.yaw += wrap(a - b.yaw) * min(1, dt * (spear ? 14 : 7));
    if (f.st === "ward") {
      if (f.t > 0.2) !power && d < MOVES[SWINGS[f.weapon]].reach + 0.35 && !down ? wind(f, 0.16) : f.st = "near";
      return;
    }
    if (f.st === "hurt") {
      if (f.t > 0.4) f.st = "near", f.cd = max(f.cd, 0.35);
      return;
    }
    if (f.st === "dizzy") {
      if (f.t > (f.held ? 1.6 : 1.1)) f.st = "near", f.held = false, f.cd = 0.5;
      return;
    }
    if (f.st === "wind") {
      if (f.t < m.hit && f.t > m.hit - 0.16 && d > 0.95) {
        const go = m.lunge * d0 / 0.16;
        spear ? walk(f, sin(b.yaw) * go, cos(b.yaw) * go) : walk(f, dx / d * go, dz / d * go);
      }
      if (!f.done && f.t >= m.hit) {
        f.done = true;
        hear("swing");
        const e = hypot(h.x - b.x, h.z - b.z), on = sin(b.yaw) * (h.x - b.x) + cos(b.yaw) * (h.z - b.z), off = abs(cos(b.yaw) * (h.x - b.x) - sin(b.yaw) * (h.z - b.z));
        f.missed = !(e < m.reach && (spear ? on > 0 && off < LINE : on > 0.8 * e) && abs(h.feet - b.y) < 0.9 && h.mode === mode && pain(f, { name: SWINGS[f.weapon] }));
      }
      if (f.t < m.seconds) return;
      if (f.weapon === "parang" && f.missed) f.st = "open", f.t = 0;
      else if (f.more && !down && !power && d < m.reach + 0.5) wind(f, AGAIN, false);
      else f.st = "near", f.cd = (f.rush ?? 0.9) * (0.6 + random());
      return;
    }
    const busy = foes.some((o) => o !== f && o.on && o.st === "wind"), away = power > 0 && !f.friendly, mine = f.cd < 0 && !busy && !down && !away && h.mode === mode, reach = m.reach - 0.25, ring = away ? 4.2 : mine ? reach : f.weapon === "spear" ? 2.5 : 2.15;
    if (mine && d < reach + 0.15) {
      wind(f);
      return;
    }
    const go = d > ring + (mine ? 0 : 0.25) ? 1 : d < ring - 0.35 ? -0.8 : 0, v = (mine || away ? 2.6 : 1.5) * dt, s = f.side * 0.55 * (go > 0 ? 0.4 : 1);
    const mx = dx / d * go + dz / d * s, mz = dz / d * go - dx / d * s;
    if (!walk(f, mx * v, mz * v)) f.side *= -1;
    else f.pace = 1;
    if (random() < dt * 0.25) f.side *= -1;
  };
  const body = (f, dt) => {
    const rest = f.weapon === "spear" ? SPEAR : f.weapon === "parang" ? DRAWN : GUARD, m = MOVES[SWINGS[f.weapon]];
    let k = sway(rest, f.sway, f.pace ? 0.8 : 0);
    if (f.st === "wind") k = play(m.keys, f.t);
    if (f.st === "hurt") k = play(HURT, f.t);
    if (f.st === "ward") k = BLOCK;
    if (f.st === "open") k = mix(play(MOVES.chop.keys, 0.68), DIZZY[0][1], 0.3);
    if (f.st === "dizzy") k = play(DIZZY, f.t % 1.2);
    if (f.st === "thrown") k = play([[0, DIZZY[0][1]], [0.3, { ...DIZZY[1][1], lean: 40, bend: 30, hip: [0.7, 0.1, 0] }], [0.5, FALL[1][1], "in"]], f.t);
    if (f.st === "fall") k = play(FALL, f.t);
    if (f.st === "rise") k = play(RISE, f.t);
    f.pose = f.pose ? mix(f.pose, k, min(1, (freeze > 0 ? 0 : dt) * (f.st === "near" ? 11 : 45))) : k;
    f.w = min(1, f.w + dt * 5);
    f.puppet.lay(f.pose, f.w);
  };
  const tip = new V3(), butt = new V3(), dir = new V3(), UP = new V3(0, 1, 0);
  const shaft = (f) => {
    const { spear, m, group } = f.g;
    if (!spear) return;
    if (f.down) {
      spear.position.set(0.55, 0.03, -0.9);
      spear.rotation.set(PI / 2 - 0.02, 0, 0.35);
      return;
    }
    const at = (n, out) => m.bone["hand_" + n].localToWorld(out.copy(m.bone["middle_01_" + n].position).multiplyScalar(0.92));
    group.updateMatrixWorld(true);
    group.worldToLocal(at("r", butt));
    group.worldToLocal(at("l", tip));
    dir.subVectors(tip, butt).normalize();
    spear.quaternion.setFromUnitVectors(UP, dir);
    spear.position.copy(butt).addScaledVector(dir, -0.72);
  };

  const takeOn = (g) => {
    const f = foe({ kind: "guard", g, b: g, ...MEN.guard, weapon: g.spear ? "spear" : "fist", on: true, provoked: true, puppet: g.puppet ??= puppet(g.m, guardly.bones) });
    f.up = () => {
      drop1(f);
      Object.assign(g, { brain: { state: "patrol", timer: 0 }, meter: 0, seen: null, way: null });
    };
    f.beaten = () => random() < 0.6 && speak({ ...g, name: say("Palace guard") }, any(BEATEN));
    g.name = say("Palace guard");
    g.duel = {
      get down() {
        return f.down;
      },
      step(dt) {
        g.sees = !f.down;
        g.v = 0;
        brain(f, dt);
      },
      before: () => f.puppet.release(),
      after(dt) {
        body(f, dt);
        shaft(f);
      }
    };
    foes.push(f);
    return f;
  };
  const drop1 = (f) => {
    const i = foes.indexOf(f);
    if (i >= 0) foes.splice(i, 1);
    if (f.g) {
      f.puppet.release();
      if (f.g.spear) f.g.spear.quaternion.identity();
      f.g.duel = null;
      f.g.cooled = clock + 1;
    }
    if (target === f) target = null;
  };

  const men = [{ who: "steward", cloth: [0.5, 0.47, 0.44], skin: [0.88, 0.8, 0.74], name: "Pak Damar, silat teacher" }, ...THUGS].map((o, i) => {
    const b = { x: 0, z: 0, y: -40, yaw: 0, name: say(o.name), tall: 1.55 };
    const circle = { x: 0, z: 0, r: 0.24, y0: -1000, y1: -1000, person: true, mover: true };
    world.circles.push(circle);
    return { o, m: null, b, circle, pose: null, i, f: null, puppet: null, move: null, v: 0 };
  });
  let ready = false, called = false;
  const bring = async () => {
    called = true;
    for (const n of men) {
      const [m, pose] = await Promise.all([loadHero(renderer, { dir: `people/${n.o.who}/` }), read("people/" + n.o.who)]);
      m.mats.cloth.color.setRGB(...n.o.cloth);
      m.mats.skin.color.multiply(new THREE.Color(...n.o.skin));
      m.group.visible = false;
      group.add(m.group);
      S.thin?.base.push(...m.see);
      Object.assign(n, { m, pose, puppet: puppet(m, pose.bones) });
    }
    ready = true;
  };
  const [teacher, ...gang] = men;
  Object.assign(teacher.b, { x: RING.x - 0.5, z: RING.z - 1.1, y: ground(RING.x - 0.5, RING.z - 1.1), yaw: 0.5 });
  const court = ring(S);
  group.add(court);
  S.hideInDeck.push(group);
  S.hideInWater.push(group);

  const guests = [];
  const join = (n, o) => {
    n.f = foe({ kind: "lanun", b: n.b, puppet: n.puppet, on: true, ...o });
    foes.push(n.f);
    guests.push(n);
    n.m.group.visible = true;
    return n.f;
  };
  const dismiss = () => {
    for (const n of guests.splice(0)) {
      drop1(n.f);
      n.puppet.release();
      n.f = null;
      n.circle.y0 = n.circle.y1 = -1000;
      n.m.group.visible = false;
    }
  };

  let bout = 0, gangT = 200 + random() * 120, pay = 0, mood = "away", told = 0;
  const place = (n, dt) => {
    const { m, b, circle, f } = n;
    m.group.position.set(b.x, b.y, b.z);
    m.group.rotation.y = b.yaw;
    Object.assign(circle, { x: b.x, z: b.z, y0: f?.down ? -1000 : b.y, y1: f?.down ? -1000 : b.y + 1.6 });
    n.puppet.release();
    n.move ??= runner(m, h.hero, n.pose.pelvis[1] / mine.pelvis[1]);
    n.move(f?.on ? 0 : n.v, dt);
    m.group.updateMatrixWorld(true);
    if (f?.on || f?.down) body(f, dt);
  };
  const spar = () => {
    const { b } = teacher, f = teacher.f = foe({ kind: "teacher", b, puppet: teacher.puppet, hp: 10 + min(3, skill) * 3, full: 10 + min(3, skill) * 3, friendly: true, on: true, soft: 0.8, cd: 1.4, wary: 0.36 + 0.06 * min(3, skill), rush: 0.75 - 0.12 * min(3, skill) });
    bout = 1;
    h.health = max(h.health, 0.6);
    f.beaten = () => finish(true);
    foes.push(f);
    target = f;
    enter();
    folk.hail(b.name, say(LESSONS[min(3, skill)].start), 4.2, b);
  };
  const finish = (won) => {
    if (!bout) return;
    bout = 0;
    const f = teacher.f, lesson = LESSONS[min(3, skill)];
    f.up = () => (drop1(f), teacher.f = null);
    if (!won) {
      f.on = false;
      f.up();
      return;
    }
    setTimeout(() => folk.hail(teacher.b.name, say(lesson.win), 4.6, teacher.b), 2600);
    if (skill < 3) {
      skill++;
      try {
        localStorage.setItem("keris-silat", skill);
      } catch {
      }
    }
    if (lesson.skill) setTimeout(() => h.tell?.(lesson.skill, 6), 5200);
    world.trust = min(3, (world.trust || 0) + 0.5);
  };

  const ambush = (cam) => {
    const back = atan2(-sin(cam.rotation.y), -cos(cam.rotation.y));
    for (let i = 0; i < 24; i++) {
      const a = h.yaw + (random() - 0.5) * 1.6 + (i % 2 ? PI : 0), d = 9 + random() * 6, x = h.x - sin(a) * d, z = h.z - cos(a) * d, y = stand(x, z, h.feet);
      if (y === null || !straight({ x, z }, h, y) && i < 18) continue;
      gang.forEach((n, k) => {
        Object.assign(n.b, { x: x + (k ? 0.7 : 0), z: z + (k ? 0.5 : 0), y, yaw: atan2(h.x - x, h.z - z) });
        n.f = null;
        n.v = 0;
        n.m.group.visible = true;
      });
      mood = "coming";
      told = clock;
      return;
    }
  };
  const settle = () => {
    pay = 0;
    mood = "flee";
    gangT = 380 + random() * 260;
    told = clock;
  };
  const anger = () => {
    mood = "fight";
    gang.forEach((n, k) => {
      const f = n.f = foe({ kind: "thug", b: n.b, puppet: n.puppet, ...MEN.thug, on: true, cd: 0.5 + k * 1.1 });
      f.beaten = () => {
        const left = gang.find((o) => o.f && !o.f.down);
        if (left) {
          left.f.on = false;
          drop1(left.f);
          left.f = null;
          speak(left.b, any(ROUTED));
        }
        const coins = 4 + floor(random() * 6);
        world.pitis = (world.pitis ?? 0) + coins;
        h.tell?.(say("They dropped %1 pitis.").replace("%1", coins), 4, true);
        world.trust = min(3, (world.trust || 0) + 1);
        settle();
      };
      foes.push(f);
    });
  };
  const thugs = (cam, dt) => {
    const calm = ready && world.holder !== "wan" && !h.mode && !h.action && !(law?.level > 0) && !world.arrest && !bout, open = !air.clear && (outside(h.x, h.z) > 0 ? abs(h.feet - height(h.x, h.z, true)) < 0.5 : h.z < 14 && h.z > -58 && h.feet < 1.2);
    if (mood === "away") {
      if (h.moved && calm && open && (world.pitis ?? 0) > 2 && (gangT -= dt) < 0) ambush(cam), gangT = max(gangT, 12);
      return;
    }
    const lead = gang[0].b, d = hypot(lead.x - h.x, lead.z - h.z);
    if (mood === "coming" || mood === "ask") {
      gang.forEach((n, k) => {
        const { b } = n, aim = { x: h.x + (k ? 0.9 : -0.2), z: h.z + (k ? 0.5 : 0) }, e = hypot(aim.x - b.x, aim.z - b.z), go = min(2.4, max(0, e - 1.55) * 3);
        n.v = go;
        b.yaw += wrap(atan2(h.x - b.x, h.z - b.z) - b.yaw) * min(1, dt * 7);
        if (go > 0.05) walk({ b }, (aim.x - b.x) / e * go * dt, (aim.z - b.z) / e * go * dt);
      });
      if (mood === "coming" && d < 2.6) {
        mood = "ask";
        told = clock;
        folk.hail(lead.name, say(any(TOLL)), 4, lead);
      }
      if (mood === "ask") {
        if ((world.pitis ?? 0) >= 5 && !h.mode) h.offer = { text: say("Pay 5 pitis. You have %1.").replace("%1", world.pitis), label: "Pay 5 pitis", first: true, go() {
          world.pitis -= 5;
          folk.hail(lead.name, say("Wise. Walk safely."), 2.6, lead);
          settle();
        } };
        if (h.mode === mode || clock - told > 8 && d < 4) {
          if (h.mode !== mode) folk.hail(lead.name, say(any(GREED)), 2.2, lead);
          anger();
          if (h.mode !== mode) enter();
        }
      }
      if (d > 17 || clock - told > 40) settle();
    }
    if (mood === "flee") {
      for (const n of gang) if (!n.f?.down) {
        const { b } = n, a = atan2(b.x - h.x, b.z - h.z);
        n.v = 4;
        b.yaw += wrap(a - b.yaw) * min(1, dt * 6);
        if (!walk({ b }, sin(b.yaw) * 4 * dt, cos(b.yaw) * 4 * dt)) b.yaw += 1.2;
      }
      if (clock - told > 7 && gang.every((n) => hypot(n.b.x - h.x, n.b.z - h.z) > 11 || clock - told > 40)) {
        gang.forEach((n) => {
          if (n.f) drop1(n.f), n.f = null;
          n.b.y = -40;
          n.circle.y0 = n.circle.y1 = -1000;
          n.m.group.visible = false;
        });
        mood = "away";
      }
    }
  };

  let pale = 1, held = 0, was = 1;
  const spend = (dt) => {
    if (h.health < was - 0.01) held = 0.5;
    was = h.health;
    if ((held -= dt) < 0) pale -= dt * 0.7;
    pale = max(pale, was);
  };
  const v = new V3();
  const warn = (cam) => {
    const from = [false, false];
    if (h.mode === mode && !down) for (const f of foes) {
      if (!f.on || f.st !== "wind" || f.done) continue;
      v.set(f.b.x, f.b.y + 1.1, f.b.z).applyMatrix4(cam.matrixWorldInverse);
      const side = +(v.x > 0), ahead = v.z < 0;
      if (ahead && abs(v.applyMatrix4(cam.projectionMatrix).x) < 0.97) continue;
      from[side] = true;
      if (!f.cued) f.cued = true, h.heard?.push({ cue: "threat", pan: side ? 0.85 : -0.85 });
    }
    from.forEach((on, i) => threat.children[i].classList.toggle("on", on));
  };
  const haunt = (cam) => {
    const lit = h.mode === mode && !down, late = power > 0 && power <= ENDING;
    spirit.classList.toggle("on", power > 0);
    spirit.classList.toggle("ending", late);
    if (power) {
      const left = `${say("Ancestor")} · ${Math.ceil(power)}`, [name, bar] = spirit.children;
      if (name.textContent !== left) name.textContent = left;
      bar.firstElementChild.style.transform = `scaleX(${power / CALLED})`;
    }
    const at = armed() ? belt.palm : belt.hip;
    glow.visible = lit && !!at && (power > 0 || clean >= BLOCKS);
    if (!glow.visible) return;
    at.getWorldPosition(glow.position);
    glow.position.addScaledVector(v.subVectors(cam.position, glow.position).normalize(), 0.3);
    glow.quaternion.copy(cam.quaternion);
    glow.material.uniforms.uHot.value = late ? 0.3 + 0.7 * +(power * 5 % 2 > 1) : power ? 1 : 0.6 + 0.2 * sin(clock * 5);
  };
  const show = (cam) => {
    warn(cam);
    haunt(cam);
    const [strip, bar] = box.children;
    box.classList.toggle("last", safe > 0);
    strip.style.transform = `scaleX(${pale})`;
    box.style.opacity = +(h.health < 0.995 || h.mode === mode);
    bar.style.transform = `scaleX(${h.health})`;
    const shut = h.mode === mode && !!down && down.t > 0.5 && !down.sent && !!lost;
    if (shut !== card.classList.contains("on")) {
      card.classList.toggle("on", shut);
      if (shut) {
        const { n, was, who } = lost, part = (v) => max(1, Math.round(v * 100)), [bar, mark] = card.firstElementChild.children;
        bar.style.transform = `scaleX(${1 - n})`;
        mark.hidden = was === undefined;
        mark.style.left = `${(1 - min(was ?? 1, n)) * 100}%`;
        card.lastElementChild.textContent = say(who ? "%1 had %2% left." : "They had %2% left.").replace("%1", who).replace("%2", part(n)) + (was === undefined ? "" : " " + (n < was ? say("Your best yet.") : say("Your best: %1%.").replace("%1", part(was))));
      }
    }
    const f = h.mode === mode && !down && target?.on && !target.down ? target : null;
    pips.style.opacity = +!!f;
    pips.classList.toggle("open", !!f && /^(dizzy|open)$/.test(f.st));
    if (!f) return;
    const n = min(6, f.full);
    if (pips.children.length !== n) pips.innerHTML = "<i></i>".repeat(n);
    [...pips.children].forEach((o, i) => o.classList.toggle("off", i >= Math.ceil(f.hp / f.full * n)));
    v.set(f.b.x, f.b.y + 1.76, f.b.z).project(cam);
    pips.style.transform = `translate(calc(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px - 50%),${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`;
  };

  const start = (hero) => {
    h = hero;
    self = puppet(h.hero, mine.bones);
    belt = h.hero.belt;
    h.health = 1;
    law = h.parts.find((p) => p.guards && p.nav);
    h.strike = strike;
    nav = law?.nav;
    addEventListener("keydown", (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey) return;
      if (e.code === "KeyJ") strike();
      if (e.code === "KeyL" && nearest(6)) enter();
      if (e.code === "KeyZ") swap();
    });
    const mouse = (e, on) => {
      if (e.pointerType !== "mouse" || !document.pointerLockElement) return;
      if (e.button === 0 && on) strike();
      if (e.button === 2) on ? (h.press("Block"), nearest(6) && enter()) : h.release("Block");
    };
    addEventListener("pointerdown", (e) => mouse(e, true));
    addEventListener("pointerup", (e) => mouse(e, false));
  };
  const swap = () => {
    if (!h || clock - drawnAt < 0.4 || down) return;
    if (!armed() && !enter()) return;
    drawnAt = clock;
    belt.draw(!armed());
    hear(armed() ? "drawn" : "sheathed");
    chain = 0;
    const near = folk.list.find((p) => p.m?.group.visible && hypot(p.x - h.x, p.z - h.z) < 4);
    if (armed() && near && !nearest(6)) folk.startle?.(near, h.x, h.z);
  };

  const update = (hero, cam, dt) => {
    if (!h) start(hero);
    clock += dt;
    freeze = max(0, freeze - dt);
    safe = max(0, safe - dt);
    wane(dt);
    if (h.mode !== mode) {
      if (w) self.release();
      w = 0;
      last = null;
      if (armed() && h.mode) belt.draw(false);
      if (bout && (h.mode || hypot(h.x - RING.x, h.z - RING.z) > 9)) finish(false);
    }
    const hunted = law && law.hunted, lively = h.mode === mode;
    if (!lively && !hunted && !foes.some((f) => f.on && !f.down)) saved = false;
    if (law) for (const g of law.guards) {
      const d = hypot(g.x - h.x, g.z - h.z), f = foes.find((o) => o.g === g);
      if (!f && lively && !bout && (hunted && g.brain.state === "alert" && d < SEE || d < 1.7 && act) && abs(g.y - h.feet) < 0.8 && !(clock < g.cooled)) {
        const n = takeOn(g);
        n.provoked = hunted;
        if (random() < 0.5) speak(g, any(TAUNTS));
      } else if (f && !f.down && (d > SEE + 3 || f.provoked && !hunted && !act && clock - (f.hitAt ?? 0) > 3 || !lively && clock - (f.idle ??= clock) > 0.6)) drop1(f);
      else if (f && lively) f.idle = undefined;
    }
    if (dt > 0) {
      if (!called && (cam.position.z < -10 || clock > 7)) bring().catch(() => called = false);
      if (!hunted && !lively && !bout) h.health = min(max(0.5, h.health), h.health + dt * 0.02);
      for (const f of [...foes]) if (f.kind !== "guard") brain(f, dt);
      const near = hypot(h.x - teacher.b.x, h.z - teacher.b.z);
      court.visible = hypot(h.x - RING.x, h.z - RING.z) < 26 * air.reach && cam.position.z < -20;
      if (ready) teacher.m.group.visible = !teacher.gone && near < 26 * air.reach && cam.position.z < -20;
      if (!teacher.f && ready && teacher.m.group.visible) {
        const hx = RING.x - 0.5, hz = RING.z - 1.1, e0 = hypot(hx - teacher.b.x, hz - teacher.b.z), e = e0 > 6 ? 0 : e0;
        if (e0 > 6 && near > 22) Object.assign(teacher.b, { x: hx, z: hz, y: ground(hx, hz) });
        teacher.v = e > 0.15 ? 1.3 : 0;
        if (e > 0.15) teacher.b.x += (hx - teacher.b.x) / e * 1.3 * dt, teacher.b.z += (hz - teacher.b.z) / e * 1.3 * dt;
        teacher.b.yaw += wrap((near < 7 ? atan2(h.x - teacher.b.x, h.z - teacher.b.z) : e > 0.15 ? atan2(hx - teacher.b.x, hz - teacher.b.z) : 0.5) - teacher.b.yaw) * min(1, dt * 4);
        if (near < 2.3 && e0 < 6 && !h.mode && !h.action && !(law?.level > 0)) h.offer = { text: say("Spar with Pak Damar"), label: "Spar", first: true, go: spar };
      }
      thugs(cam, dt);
    }
    if (ready && teacher.m.group.visible) place(teacher, dt);
    if (mood !== "away") gang.forEach((n) => place(n, dt));
    for (const n of guests) place(n, dt);
    h.floored = !!down;
    if (lively && down) ask();
    else if (lively) {
      target = act ? target : nearest(SEE) ?? (target?.down ? null : target);
      if (target && !target.friendly && !met[target.weapon] && clock - taught > 5) met[target.weapon] = 1, taught = clock, h.tell?.(ANSWERS[target.weapon], 4.5);
      const acts = [{ label: say("Strike"), key: "J", go: strike }, { label: say("Block"), key: "L", hold: "Block", go() {} }, { label: say(armed() ? "Sheathe the keris" : "Draw the keris"), key: "Z", go: swap }];
      if (clean >= BLOCKS && !power && foes.some(real)) acts.push({ label: "Call the ancestor", key: "G", go: summon });
      h.acts = acts;
      if (dt > 0) {
        if (abs(h.yaw - yawed) > 1e-4) looked = clock;
        if (clock - looked > 0.7 && target && !down) h.yaw += wrap(atan2(target.b.x - h.x, target.b.z - h.z) + PI - 0.5 - h.yaw) * min(1, dt * 1.7);
        yawed = h.yaw;
      }
    } else if (!h.mode && !h.action && nearest(2.6)) h.acts.push({ label: say("Strike"), key: "J", go: strike });
    wide += (+(lively && !!target) - wide) * min(1, dt * 3);
    if (wide > 0.01) {
      cam.getWorldDirection(v);
      let far = 0;
      while (far < 1.15 * wide && !h.hits(cam.position.x - v.x * (far + 0.1), cam.position.z - v.z * (far + 0.1), cam.position.y - v.y * far - 0.13, 0.13, 0.26)) far += 0.1;
      cam.position.addScaledVector(v, -far);
      cam.position.y += 0.16 * wide;
      cam.updateMatrixWorld();
    }
    if (shake > 0.001) {
      if (taste.shake !== 0) {
        cam.position.x += (random() - 0.5) * shake * 2;
        cam.position.y += (random() - 0.5) * shake * 2;
        cam.updateMatrixWorld();
      }
      shake *= Math.exp(-dt * 11);
    }
    spend(dt);
    show(cam);
  };
  const api = { home: null, again, foes, strike, swap, spar, teacher, join, dismiss, engage: enter, read, get ready() {
    return ready;
  }, get skill() {
    return skill;
  }, set skill(n) {
    skill = n;
  }, get state() {
    return { mode: h?.mode?.name, act: act?.name, t: act?.t, down: !!down, health: h?.health, clean, power, mood, guarding, armed: armed(), foes: foes.map((f) => `${f.kind}:${f.st}:${f.hp}`) };
  }, reset() {
    if (bout) finish(false);
    down = null;
    leave();
    for (const f of [...foes]) f.kind === "guard" && (f.puppet.release(), drop1(f));
    if (mood !== "away") told = -99, mood = "flee";
  }, thugs: () => gangT = 0, get w() {
    return w;
  } };
  return { groups: [group], see, update, fight: api, keep: () => ({ fight: { woken, best, met } }), recall({ fight: s }) {
    if (s) woken = !!s.woken, best = { ...s.best }, met = { ...s.met };
  } };
}

function halo() {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHot: { value: 0 } },
    vertexShader: "varying vec2 vAt; void main(){ vAt = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uHot; varying vec2 vAt; void main(){ float d = max(0., 1. - length(vAt)); gl_FragColor = vec4(vec3(1.5, .8, .2) * uHot * (d * d * .7 + pow(d, 8.) * 2.), 1.); }" }));
  o.visible = false;
  o.renderOrder = 9;
  return o;
}

function ring(S) {
  const { pier, mats } = S.kit, poles = new GB(), ropes = new GB(), g = new THREE.Group(), { x, z, r } = RING, at = (a, k = 1) => [x + sin(a) * r * k, z + cos(a) * r * k];
  const posts = Array.from({ length: 7 }, (_, i) => at(0.9 + i * 0.75));
  posts.forEach(([px, pz], i) => {
    const y = ground(px, pz);
    pier.pole(poles, "p" + i % 3, [px, y - 0.4, pz], [px, y + 0.78, pz], 0.5, [0.75, 0.66, 0.54], i);
    rope(ropes, wound([px, y + 0.6, pz], 0.06, 3, 0.024, i + 3), 0.011);
    if (i) {
      const [ax, az] = posts[i - 1];
      rope(ropes, sag([ax, ground(ax, az) + 0.64, az], [px, y + 0.64, pz], 0.07), 0.013);
    }
  });
  const disc = new THREE.CircleGeometry(r * 0.97, 48).rotateX(-PI / 2), P = disc.attributes.position, sand = new GB();
  for (let i = 0; i < P.count; i++) P.setY(i, ground(x + P.getX(i), z + P.getZ(i)) + 0.02);
  disc.computeVertexNormals();
  for (let i = 0, U = disc.attributes.uv; i < U.count; i++) U.setXY(i, U.getX(i) * 9, U.getY(i) * 9);
  sand.add(disc, mat4([x, 0, z]), { tint: [1.15, 0.92, 0.66] });
  const one = (gb, mat) => {
    const o = new THREE.InstancedMesh(gb.build(), mat, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.receiveShadow = o.castShadow = true;
    g.add(o);
  };
  one(poles, mats.pole);
  one(ropes, mats.rope);
  const floorMat = mats.sack;
  one(sand, floorMat);
  g.children[2].castShadow = false;
  return g;
}
