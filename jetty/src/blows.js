import { any, armed, chest, disarm, hear, left, real, shove } from "./foes.js";
import { praise } from "./lesson.js";
import { TUMBLE } from "./silat.js";
import { BLOCKS } from "./spirit.js";
import { trouble } from "./wanted.js";
import { say } from "./words.js";
const { sin, cos, min, max, abs, hypot, random, PI } = Math;
const PARRY = 0.26, ENOUGH = 0.08, BARELY = 0.04, HARM = { thrust: 0.2, chop: 0.16, cross: 0.13, reap: 0.14 }, MIGHT = { guard: 32, thug: 24, lanun: 29 };

function fell(s, f, out) {
  f.down = true;
  f.out = out;
  f.st = "fall";
  f.t = 0;
  f.trod = f.blows = 0;
  f.rest = out ? f.friendly ? 1.4 : f.kind === "guard" ? 24 : 60 : 0.9;
  hear(s, "fall");
  if (!out) return;
  if (f.kind !== "lanun" || !left(s)) delete s.best[f.kind];
  f.beaten?.();
}

function strikes(s, f, m, dx, dz, d) {
  if (f.down || f.st === "rise") return;
  if (!/^(dizzy|wind|open)$/.test(f.st) && !m.trip && !m.sure && random() < f.wary * (f.bare ? 0.3 : 1) + (f.taken > 1 ? 0.25 : 0)) {
    f.st = "ward";
    f.t = 0;
    f.taken = 0;
    f.cd = 0.05;
    s.push = { x: -dx / d, z: -dz / d, v: 1.5 };
    s.freeze = 0.05;
    s.act = s.next = null;
    s.hurt = { t: 0.17 };
    return hear(s, "block");
  }
  if (f.st === "wind" && f.counter && !f.done && !m.trip) {
    s.push = { x: -dx / d, z: -dz / d, v: 1 };
    return hear(s, "block");
  }
  if (s.act?.name === s.lesson && (s.lesson !== "stop" || f.st === "wind" && !f.done)) praise(s, f);
  if (s.act?.name === "disarm") disarm(s, f);
  const lethal = armed(s) && !f.friendly, hit = m.hurt + (s.h.force ?? 0) + (/^(dizzy|open)$/.test(f.st) ? 1 : 0) + (s.world.holder === "damar" ? 1 : 0);
  f.hp -= hit;
  const firm = f.st === "wind" && !f.done && f.t > 0.14 && !m.push && !m.trip && f.hp > 0;
  if (!firm) f.st = "hurt", f.t = 0;
  f.taken = s.clock - (f.hitAt ?? -9) < 1.4 ? (f.taken ?? 0) + 1 : 1;
  f.hitAt = s.clock;
  shove(f, dx, dz, firm ? 0.1 : m.push ?? 0.45);
  s.freeze = lethal ? 0.09 : m.hurt > 1 ? 0.08 : 0.055;
  s.shake = max(s.shake, 0.012 + 0.01 * m.hurt);
  hear(s, lethal ? "cut" : m.hurt > 1 ? "hard" : "hit");
  if (m.trip || f.hp <= 0) fell(s, f, f.hp <= 0);
  else if (!firm && (f.taken > 2 || m.push) && s.clock > f.steady) f.st = "dizzy", f.taken = 0, f.steady = s.clock + 4.5;
  if (f.kind === "guard" && !f.provoked) f.provoked = true, trouble(armed(s) ? 3 : 2, "blame");
}

export function risk(s, f) {
  const mine = s.h.parts.find((p) => p.fit)?.fit.me().strength ?? 15, his = f.might ?? (f.friendly ? 42 : MIGHT[f.kind] ?? 26);
  return min(0.8, max(0.08, 0.24 + (his - mine) / 70 + 0.16 * (f.trod ?? 0))) * (f.out ? 0.55 : 1);
}

export function stamp(s, f, m) {
  if (!f.down || f.st !== "fall") return;
  const [x, z] = chest(f), { h } = s;
  if (hypot(x - h.x, z - h.z) > 1.15) return;
  f.blows = (f.blows ?? 0) + 1;
  if (!(f.out && h.health < 0.2) && random() < risk(s, f)) {
    Object.assign(f, { st: "reap", t: 0, trod: 0, kept: f.t });
    hear(s, "swing");
    if (pain(s, f, { name: "reap" }) && !s.down) s.hurt = { t: 0, keys: TUMBLE, long: 1.4 }, hear(s, "fall");
    if (!f.out || f.friendly) s.folk.hail(f.b.name, say(f.friendly ? "A man on the floor still has legs." : any(["Got your leg!", "Not so easy!"])), 2.4, f.b);
    return;
  }
  f.trod = (f.trod ?? 0) + 1;
  f.jolt = 0.3;
  s.freeze = 0.07;
  s.shake = max(s.shake, 0.026);
  hear(s, "hard");
  if (f.kind === "guard") trouble(2, "blame");
  if (f.out) return void (f.rest += f.trod < 5 ? 2 : 0);
  f.hp -= m.hurt + (h.force ?? 0);
  f.hitAt = s.clock;
  f.rest = max(f.rest, f.t + 0.1);
  if (f.hp > 0) return;
  const t = f.t;
  fell(s, f, true);
  f.t = t;
  f.rest += t;
}

const bystanders = (s) => s.folk.list.filter((p) => p.m?.group.visible && p.circle && hypot(p.x - s.h.x, p.z - s.h.z) < 2 && !s.foes.some((f) => f.b === p)).map((b) => ({ b, on: true, innocent: true }));

export function land(s, m) {
  const { folk, h } = s;
  let any = false;
  for (const f of [...s.foes, ...bystanders(s)]) {
    if (!f.on || f.down) continue;
    const dx = f.b.x - h.x, dz = f.b.z - h.z, d = hypot(dx, dz) || 1;
    if (d > m.reach + 0.12 || abs(f.b.y - h.feet) > 0.9 || (sin(h.heading) * dx + cos(h.heading) * dz) / d < (f === s.target ? 0.35 : 0.72)) continue;
    any = true;
    if (f.innocent) {
      folk.startle?.(f.b, h.x, h.z);
      folk.hail(f.b.name, say("Are you mad? That hurt!"), 2.6, f.b);
      hear(s, "hit");
      trouble(armed(s) ? 3 : 2, "throw");
      break;
    }
    if (s.act.name === "throw") {
      f.hp -= m.hurt - 1;
      if (s.lesson === "throw") praise(s, f);
      f.b.yaw = h.heading + PI;
      shove(f, cos(h.heading), -sin(h.heading), 1.2);
      s.freeze = 0.08;
      for (const o of s.foes) if (o !== f && o.on && !o.down && !o.friendly && hypot(o.b.x - f.b.x, o.b.z - f.b.z) < 2.2) o.st = "hurt", o.t = 0, shove(o, o.b.x - h.x, o.b.z - h.z, 0.8);
      fell(s, f, f.hp <= 0);
      break;
    }
    if (f.st === "wind" && f.t < 0.2 && f.weapon === "spear" && random() < 0.35 && !f.friendly) {
      hear(s, "block");
      s.push = { x: -dx / d, z: -dz / d, v: 1 };
      break;
    }
    strikes(s, f, m, dx, dz, d);
    break;
  }
  if (!any) s.shake = max(s.shake, 0);
}

function lose(s, f) {
  const n = left(s), was = s.best[f.kind];
  s.down = { t: 0, f };
  s.act = s.next = s.dodge = s.hurt = null;
  s.clean = s.power = 0;
  hear(s, "fall");
  s.lost = { n, was, who: s.opening?.foes.size > 1 ? null : f.b.name };
  s.best[f.kind] = min(was ?? 1, n);
  if (!f.friendly) s.folk.hail(f.b.name, say(any(["Stay down!", "Had enough?"])), 2.2, f.b);
}

export function pain(s, f, m) {
  const { h } = s;
  if (s.dodge && s.dodge.t < 0.34 || s.act?.name === "throw" || s.down || s.safe > 0 || s.hurt?.keys) return hear(s, "swing"), false;
  const dx = h.x - f.b.x, dz = h.z - f.b.z, d = hypot(dx, dz) || 1;
  if (s.guarding && !s.act && -(sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.1) {
    if (s.clock - s.since < PARRY) {
      f.st = "dizzy";
      f.t = 0;
      f.held = true;
      s.freeze = 0.12;
      s.shake = 0.02;
      h.energy = min(1, h.energy + 0.15);
      h.train?.("lock", "focus", 0.4);
      hear(s, "lock");
      if (real(f) && !s.power && s.clean < BLOCKS && ++s.clean === BLOCKS) h.tell?.("The keris is warm. The ancestor will come if you call.", 4);
      return true;
    }
    h.energy = max(0, h.energy - 0.12);
    s.shake = 0.015;
    hear(s, "block");
    s.push = { x: dx / d, z: dz / d, v: 1.3 };
    if (h.energy > 0) return true;
    h.spent = true;
  }
  const cost = HARM[m.name], before = h.health;
  h.health = max(f.friendly ? 0.12 : 0, before - cost * (h.guarded ?? 1) * (f.soft ?? 1) * (s.world.holder === "damar" ? 0.55 : 1));
  if (h.health <= 0 && before > ENOUGH && !s.saved) s.saved = true, s.safe = 1.2, h.health = BARELY;
  s.hurt = { t: 0 };
  s.act = s.next = null;
  s.guarding = false;
  s.push = { x: dx / d, z: dz / d, v: 2.2 };
  s.freeze = 0.07;
  s.shake = 0.035;
  s.red.style.transition = "none";
  s.red.style.opacity = 0.75;
  requestAnimationFrame(() => {
    s.red.style.transition = "opacity .6s";
    s.red.style.opacity = 0;
  });
  hear(s, "hurt");
  if (h.health <= 0 || f.friendly && h.health <= 0.121) lose(s, f);
  return true;
}
