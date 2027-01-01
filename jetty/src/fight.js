import * as THREE from "three";
import { again, ask, enter, leave } from "./bout.js";
import { MEN, any, armed, chest, foe, nearest, prone, real, remove, speak } from "./foes.js";
import { gauges, show, spend } from "./gauge.js";
import { loadHero } from "./hero.js";
import { ground } from "./land.js";
import { RING, coach, finish, learnt, lessons, ring, spar } from "./lesson.js";
import { file } from "./load.js";
import { stance, strike, swap } from "./moves.js";
import { body, brain, place, shaft } from "./rival.js";
import { BLOCKS, halo, summon, wane } from "./spirit.js";
import { wrap } from "./sums.js";
import { puppet } from "./tackle.js";
import { taste } from "./taste.js";
import { THUGS, thugs } from "./thugs.js";
import { say } from "./words.js";
const { min, max, abs, hypot, atan2, random, PI } = Math, v = new THREE.Vector3(), SEE = 4.6;
const TAUNTS = ["Lay down your hands!", "You dare raise your hand to the Sultan’s men?", "Hold him! Don’t let him dance!"], BEATEN = ["Enough! Enough!", "He fights like the wind."];
const ANSWERS = { spear: "A spear. Step sideways, out of its line.", fist: "Fists come in pairs. Block just before the first one lands.", parang: "A parang swings wide. Let it pass, then strike." };
const read = async (n) => JSON.parse(new TextDecoder().decode(await file(n + "/pose.json")));
export { MEN };

async function bring(s) {
  s.called = true;
  for (const n of s.men) {
    const [m, pose] = await Promise.all([loadHero(s.renderer, { dir: `people/${n.o.who}/` }), read("people/" + n.o.who)]);
    m.mats.cloth.color.setRGB(...n.o.cloth);
    m.mats.skin.color.multiply(new THREE.Color(...n.o.skin));
    m.group.visible = false;
    s.group.add(m.group);
    s.S.thin?.base.push(...m.see);
    Object.assign(n, { m, pose, puppet: puppet(m, pose.bones) });
  }
  s.ready = true;
}

function takeOn(s, g) {
  const f = foe({ kind: "guard", g, b: g, ...MEN.guard, weapon: g.spear ? "spear" : "fist", on: true, provoked: true, puppet: g.puppet ??= puppet(g.m, s.guardly.bones) });
  f.up = () => {
    remove(s, f);
    Object.assign(g, { brain: { state: "patrol", timer: 0 }, meter: 0, seen: null, way: null });
  };
  f.beaten = () => random() < 0.6 && speak(s, { ...g, name: say("Palace guard") }, any(BEATEN));
  g.name = say("Palace guard");
  g.duel = {
    get down() {
      return f.down;
    },
    step(dt) {
      g.sees = !f.down;
      g.v = 0;
      brain(s, f, dt);
    },
    before: () => f.puppet.release(),
    after(dt) {
      body(s, f, dt);
      shaft(f);
    }
  };
  s.foes.push(f);
  return f;
}

function start(s, hero) {
  s.h = hero;
  s.self = puppet(s.h.hero, s.mine.bones);
  s.belt = s.h.hero.belt;
  s.h.health = 1;
  s.law = s.h.parts.find((p) => p.guards && p.nav);
  s.h.strike = () => strike(s);
  s.h.lock = (side) => lock(s, side);
  s.nav = s.law?.nav;
  addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    if (e.code === "KeyJ") strike(s);
    if (e.code === "KeyL" && nearest(s, 6)) enter(s);
    if (e.code === "KeyZ") swap(s);
  });
  const mouse = (e, on) => {
    if (e.pointerType !== "mouse" || !document.pointerLockElement) return;
    if (e.button === 0 && on) strike(s);
    if (e.button === 1 && on) lock(s);
    if (e.button === 2) on ? (s.h.press("Block"), nearest(s, 6) && enter(s)) : s.h.release("Block");
  };
  addEventListener("pointerdown", (e) => mouse(e, true));
  addEventListener("pointerup", (e) => mouse(e, false));
}

function join(s, n, o) {
  n.f = foe({ kind: "lanun", b: n.b, man: n.m, puppet: n.puppet, on: true, ...o });
  s.foes.push(n.f);
  s.guests.push(n);
  n.m.group.visible = true;
  return n.f;
}

function dismiss(s) {
  for (const n of s.guests.splice(0)) {
    remove(s, n.f);
    n.puppet.release();
    n.f = null;
    n.circle.y0 = n.circle.y1 = -1000;
    n.m.group.visible = false;
  }
}

function notice(s, hunted, lively) {
  const { h, foes } = s;
  for (const g of s.law.guards) {
    const d = hypot(g.x - h.x, g.z - h.z), f = foes.find((o) => o.g === g);
    if (!f && lively && !s.bout && (hunted && g.brain.state === "alert" && d < SEE || d < 1.7 && s.act) && abs(g.y - h.feet) < 0.8 && !(s.clock < g.cooled)) {
      const n = takeOn(s, g);
      n.provoked = hunted;
      if (random() < 0.5) speak(s, g, any(TAUNTS));
    } else if (f && !f.down && (d > SEE + 3 || f.provoked && !hunted && !s.act && s.clock - (f.hitAt ?? 0) > 3 || !lively && s.clock - (f.idle ??= s.clock) > 0.6)) remove(s, f);
    else if (f && lively) f.idle = undefined;
  }
}

function lock(s, side = 0) {
  const { h } = s, seen = s.foes.filter((f) => f.on && !f.down && hypot(f.b.x - h.x, f.b.z - h.z) < 9 && abs(f.b.y - h.feet) < 1.5), at = (f) => wrap(atan2(f.b.x - h.x, f.b.z - h.z) + PI - h.yaw);
  if (side && s.locked) {
    const from = at(s.locked), next = seen.filter((f) => f !== s.locked && (at(f) - from) * side < 0).sort((a, b) => abs(at(a) - from) - abs(at(b) - from))[0];
    if (next) s.locked = s.target = next, h.heard?.push("knock");
    return true;
  }
  if (s.locked) return s.locked = null, h.heard?.push("knock"), true;
  const f = nearest(s, 9) ?? seen[0];
  if (!f || h.mode !== s.mode && !enter(s)) return false;
  s.locked = s.target = f;
  h.heard?.push("knock");
  return true;
}

function held(s, dt) {
  const { h } = s, f = s.locked;
  if (!f) return;
  if (h.mode !== s.mode || !s.foes.includes(f) || f.down || !f.on || hypot(f.b.x - h.x, f.b.z - h.z) > 11) {
    s.locked = null;
    if (h.mode === s.mode && !s.down) {
      const next = nearest(s, 7);
      if (next) s.locked = s.target = next;
    }
    return;
  }
  const d = hypot(f.b.x - h.x, f.b.z - h.z), a = wrap(atan2(f.b.x - h.x, f.b.z - h.z) + PI - 0.3 * min(1, 1.6 / max(d, 0.5)) - h.yaw), k = min(1, dt * 7);
  h.yaw += a * k;
  h.pitch += (-0.16 - h.pitch) * k * 0.6;
}

function offers(s, dt) {
  const { h } = s;
  s.target = s.act ? s.target : nearest(s, SEE) ?? (s.target?.down ? null : s.target);
  if (s.target && !s.target.friendly && !s.target.bare && !s.met[s.target.weapon] && s.clock - s.taught > 5) s.met[s.target.weapon] = 1, s.taught = s.clock, h.tell?.(ANSWERS[s.target.weapon], 4.5);
  const acts = [{ label: say(!nearest(s, 1.5) && prone(s, 2.6) ? "Stomp" : "Strike"), key: "J", go: h.strike }, { label: say("Block"), key: "L", hold: "Block", go() {} }, { label: say(armed(s) ? "Sheathe the keris" : "Draw the keris"), key: "Z", go: () => swap(s) }];
  if (s.clean >= BLOCKS && !s.power && s.foes.some(real)) acts.push({ label: "Call the ancestor", key: "G", go: () => summon(s) });
  if (s.locked || nearest(s, 6)) acts.push({ label: s.locked ? "Unlock" : "Lock on", key: "B", pad: "R3", go: () => lock(s) });
  h.acts = acts;
  if (dt > 0) {
    if (abs(h.yaw - s.yawed) > 1e-4) s.looked = s.clock;
    if (!s.locked && s.clock - s.looked > 0.7 && s.target && !s.down) h.yaw += wrap(atan2(s.target.b.x - h.x, s.target.b.z - h.z) + PI - 0.5 - h.yaw) * min(1, dt * 1.7);
    held(s, dt);
    const low = s.act?.on ?? (!s.locked && !nearest(s, 3) && s.clock - s.looked > 0.5 ? prone(s, 2.8) : null);
    if (low || s.hurt?.keys) {
      const k = min(1, dt * 4), [x, z] = low ? chest(low) : [h.x, h.z];
      if (low) s.side = wrap(h.yaw - atan2(x - h.x, z - h.z) - PI) > 0 ? 1 : -1, h.yaw += wrap(atan2(x - h.x, z - h.z) + PI + s.side * 1.05 - h.yaw) * k;
      h.pitch += (-0.42 - h.pitch) * k;
    }
    s.yawed = h.yaw;
  }
}

function frame(s, cam, dt) {
  if (s.wide > 0.01) {
    cam.getWorldDirection(v);
    let far = 0;
    while (far < 1.15 * s.wide && !s.h.hits(cam.position.x - v.x * (far + 0.1), cam.position.z - v.z * (far + 0.1), cam.position.y - v.y * far - 0.13, 0.13, 0.26)) far += 0.1;
    cam.position.addScaledVector(v, -far);
    cam.position.y += 0.16 * s.wide;
    cam.updateMatrixWorld();
  }
  if (s.shake > 0.001) {
    if (taste.shake !== 0) {
      cam.position.x += (random() - 0.5) * s.shake * 2;
      cam.position.y += (random() - 0.5) * s.shake * 2;
      cam.updateMatrixWorld();
    }
    s.shake *= Math.exp(-dt * 11);
  }
}

function update(s, hero, cam, dt) {
  if (!s.h) start(s, hero);
  const { h, foes, teacher } = s;
  s.clock += dt;
  s.freeze = max(0, s.freeze - dt);
  s.safe = max(0, s.safe - dt);
  wane(s, dt);
  if (h.mode !== s.mode) {
    if (s.w) s.self.release();
    s.w = 0;
    s.last = null;
    if (armed(s) && h.mode) s.belt.draw(false);
    if (s.bout && (h.mode || hypot(h.x - RING.x, h.z - RING.z) > 9)) finish(s, false);
  }
  const hunted = s.law && s.law.hunted, lively = h.mode === s.mode;
  if (!lively && !hunted && !foes.some((f) => f.on && !f.down)) s.saved = false;
  if (s.law) notice(s, hunted, lively);
  if (dt > 0) {
    if (!s.called && (cam.position.z < -10 || s.clock > 7)) bring(s).catch(() => s.called = false);
    if (!hunted && !lively && !s.bout) h.health = min(max(0.5, h.health), h.health + dt * 0.02);
    for (const f of [...foes]) if (f.kind !== "guard") brain(s, f, dt);
    coach(s, cam, dt);
    thugs(s, dt);
  }
  if (s.ready && teacher.m.group.visible) place(s, teacher, dt);
  if (s.mood !== "away") s.gang.forEach((n) => place(s, n, dt));
  for (const n of s.guests) place(s, n, dt);
  h.floored = !!s.down;
  h.locked = !!s.locked;
  if (lively && s.down) ask(s);
  else if (lively) offers(s, dt);
  else if (!h.mode && !h.action && nearest(s, 2.6)) h.acts.push({ label: say("Strike"), key: "J", go: () => strike(s) }, { label: "Lock on", key: "B", pad: "R3", go: () => lock(s) });
  s.wide += (+(lively && !!s.target) - s.wide) * min(1, dt * 3);
  frame(s, cam, dt);
  spend(s, dt);
  show(s, cam);
}

function reset(s) {
  if (s.bout) finish(s, false);
  s.down = null;
  leave(s);
  for (const f of [...s.foes]) f.kind === "guard" && (f.puppet.release(), remove(s, f));
  if (s.mood !== "away") s.told = -99, s.mood = "flee";
}

const actions = (s) => ({
  home: null,
  foes: s.foes,
  teacher: s.teacher,
  read,
  again: () => again(s),
  strike: () => strike(s),
  swap: () => swap(s),
  spar: (move) => spar(s, move),
  join: (n, o) => join(s, n, o),
  dismiss: () => dismiss(s),
  engage: () => enter(s),
  reset: () => reset(s),
  thugs: () => s.gangT = 0,
  get ready() {
    return s.ready;
  },
  get moves() {
    return s.moves;
  },
  set moves(l) {
    s.moves = [...l];
  },
  get skill() {
    return s.skill;
  },
  set skill(n) {
    Object.assign(s, learnt(n));
  },
  get state() {
    const { h, act, clean, power, mood, guarding } = s;
    return { mode: h?.mode?.name, act: act?.name, t: act?.t, locked: s.locked?.b.name ?? null, down: !!s.down, health: h?.health, clean, power, mood, guarding, armed: armed(s), foes: s.foes.map((f) => `${f.kind}:${f.st}:${f.hp}`) };
  },
  get w() {
    return s.w;
  }
});

function recruit(world) {
  return [{ who: "steward", cloth: [0.5, 0.47, 0.44], skin: [0.88, 0.8, 0.74], name: "Pak Damar, silat teacher" }, ...THUGS].map((o, i) => {
    const b = { x: 0, z: 0, y: -40, yaw: 0, name: say(o.name), tall: 1.55 };
    const circle = { x: 0, z: 0, r: 0.24, y0: -1000, y1: -1000, person: true, mover: true };
    world.circles.push(circle);
    return { o, m: null, b, circle, pose: null, i, f: null, puppet: null, move: null, v: 0 };
  });
}

export async function loadFight({ renderer, S, world, folk }) {
  const [mine, guardly] = await Promise.all([read("hero"), read("people/awang")]);
  const group = new THREE.Group(), glow = halo(), men = recruit(world), [teacher, ...gang] = men;
  const s = {
    renderer, S, world, folk, mine, guardly, group, glow, men, teacher, gang, ...gauges(), foes: [], guests: [],
    h: null, self: null, belt: null, nav: null, law: null, mode: null, ready: false, called: false,
    act: null, next: null, locked: null, chain: 0, chained: 0, struck: -9, dodge: null, push: null, guarding: false, since: -9, drawnAt: -9,
    target: null, hurt: null, down: null, lost: null, opening: null, woken: false, saved: false, safe: 0, best: {}, met: {}, taught: -9,
    clock: 0, freeze: 0, shake: 0, quiet: 0, idle: 0, looked: 0, yawed: 0, wide: 0, w: 0, step: 0, breath: 0, last: null,
    pale: 1, held: 0, had: 1, clean: 0, power: 0, skill: 0, moves: [], lesson: null, slipped: -9, rolled: -9, bout: 0, mood: "away", told: 0
  };
  try {
    Object.assign(s, learnt(localStorage.getItem("keris-silat")));
  } catch {
  }
  s.mode = stance(s);
  s.teach = lessons(s);
  Object.assign(teacher.b, { x: RING.x - 0.5, z: RING.z - 1.1, y: ground(RING.x - 0.5, RING.z - 1.1), yaw: 0.5 });
  s.court = ring(S);
  group.add(glow, s.court);
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  s.gangT = 200 + random() * 120;
  s.api = actions(s);
  return { groups: [group], see: [glow], update: (hero, cam, dt) => update(s, hero, cam, dt), fight: s.api, keep: () => ({ fight: { woken: s.woken, best: s.best, met: s.met } }), recall({ fight: o }) {
    if (o) s.woken = !!o.woken, s.best = { ...o.best }, s.met = { ...o.met };
  } };
}
