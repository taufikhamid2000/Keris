import { land, stamp } from "./blows.js";
import { enter, leave } from "./bout.js";
import { armed, chest, hear, knows, nearest, prone } from "./foes.js";
import { finish } from "./lesson.js";
import { BLOCK, BLOCKD, DRAWN, FALL, GUARD, HURT, MOVES, RISE, mix, play, sway } from "./silat.js";
import { wrap } from "./sums.js";
import { say } from "./words.js";
const { sin, cos, min, max, atan2, hypot, PI } = Math;
const ROLL = 0.36, RESTED = 0.4, PACE = 2.1, CHAIN = ["punch", "elbow", "kick"], EDGE = ["slash", "stab", "slash"];
const base = (s) => armed(s) ? DRAWN : GUARD;

function begin(s, name, m = MOVES[name]) {
  const { h } = s;
  s.act = { name, m, t: 0, hit: false, tired: h.spent };
  h.energy = max(0, h.energy - 0.045);
  h.winded = 0.7;
  if (!h.energy) h.spent = true;
  hear(s, "swing");
  s.idle = 0;
}

function fire(s, fresh) {
  const { h } = s, f = nearest(s, 3.2), d = f ? hypot(f.b.x - h.x, f.b.z - h.z) : 9, held = f?.st === "dizzy" && f.held && d < 1.9;
  const low = d > 1.5 ? prone(s, 2.6) : null;
  if (low) {
    const name = !armed(s) && (low.trod ?? 0) % 3 === 1 ? "pound" : "stomp";
    begin(s, name);
    s.act.on = low;
    return;
  }
  s.target = f ?? s.target;
  const throws = !armed(s) && knows(s, "throw");
  if (held && knows(s, "disarm") && (s.lesson === "disarm" || !f.bare && !(throws && f.weapon === "fist"))) {
    f.held = false;
    return begin(s, "disarm", armed(s) ? MOVES.slash : MOVES.disarm);
  }
  if (held && throws) {
    f.held = false;
    f.st = "thrown";
    f.t = 0;
    return begin(s, "throw");
  }
  if (s.guarding && knows(s, "sweep") && !armed(s)) return begin(s, "sweep");
  if (s.clock - s.slipped < 0.7 && d < 2.3 && knows(s, "counter")) {
    s.slipped = -9;
    return begin(s, "counter");
  }
  if (fresh && f?.st === "wind" && !f.done && !f.counter && d < 2.2 && knows(s, "stop")) return begin(s, "stop");
  if (s.clock - s.chained > 0.95) s.chain = 0;
  begin(s, (armed(s) ? EDGE : CHAIN)[s.chain % 3]);
  s.chain++;
}

export function strike(s) {
  const { h } = s;
  if (!h || s.clock - s.struck < 0.06) return;
  const fresh = s.clock - s.struck > RESTED;
  s.struck = s.clock;
  h.tried.hits++;
  if (s.down || s.hurt && (s.hurt.keys || s.hurt.t < 0.2) || !enter(s)) return;
  if (s.dodge) return void (s.next = s.dodge.t > ROLL - 0.1);
  if (s.act) {
    s.next = true;
    return;
  }
  fire(s, fresh);
}

function roll(s, dx, dz) {
  const { h } = s;
  if (s.dodge || s.down || s.hurt?.keys || h.spent) return;
  const l = hypot(dx, dz), a = s.target ? atan2(h.x - s.target.b.x, h.z - s.target.b.z) : h.heading + PI;
  s.dodge = { t: 0, x: l ? dx / l : sin(a), z: l ? dz / l : cos(a) };
  h.energy = max(0, h.energy - 0.14);
  h.winded = 0.7;
  if (!h.energy) h.spent = true;
  s.act = s.next = null;
  s.rolled = s.clock;
  hear(s, "swing");
}

export function swap(s) {
  const { folk, h } = s;
  if (!h || s.clock - s.drawnAt < 0.4 || s.down) return;
  if (!armed(s) && !enter(s)) return;
  s.drawnAt = s.clock;
  s.belt.draw(!armed(s));
  hear(s, armed(s) ? "drawn" : "sheathed");
  s.chain = 0;
  const near = folk.list.find((p) => p.m?.group.visible && hypot(p.x - h.x, p.z - h.z) < 4);
  if (armed(s) && near && !nearest(s, 6)) folk.startle?.(near, h.x, h.z);
}

function slide(s, dx, dz) {
  const { h } = s, q = h.push(h.x + dx, h.z + dz) || (dx && h.push(h.x + dx, h.z)) || (dz && h.push(h.x, h.z + dz));
  if (!q) return 0;
  const d = hypot(q.x - h.x, q.z - h.z);
  h.x = q.x;
  h.z = q.z;
  return d;
}

function fallen(s, d0) {
  const { h, down } = s, { f } = down;
  down.t += d0;
  if (f.friendly) {
    if (down.t > 1.6 && !down.told) down.told = true, s.folk.hail(f.b.name, say("Down is not beaten. Breathe, and get up."), 3, f.b);
    if (down.t > 3.8) h.health = max(h.health, 0.6), finish(s, false), h.done?.("spar"), s.down = null;
  } else if (down.t > 1.9 && !down.sent && !s.woken) down.sent = s.woken = true, h.fallen?.();
}

function dodging(s, d0) {
  const k = s.dodge.t / ROLL, v = 5.4 * (1 - k) ** 0.7, gone = slide(s, s.dodge.x * v * d0, s.dodge.z * v * d0);
  if ((s.dodge.t += d0) > ROLL) {
    s.dodge = null;
    if (s.next) s.next = null, fire(s);
  }
  return gone;
}

function swinging(s, f, d0) {
  const { h } = s, { m } = s.act, rate = s.act.tired ? 0.72 : 1, was = s.act.t;
  let gone = 0;
  s.act.t += d0 * rate;
  if (s.act.on) {
    const [x, z] = chest(s.act.on), dx = x - h.x, dz = z - h.z, d = hypot(dx, dz);
    if (d > 0.15) h.heading += wrap(atan2(dx, dz) - h.heading) * min(1, d0 * 14);
    if (s.act.t < m.hit && d > 0.56) gone = slide(s, dx / d * min(d - 0.56, 6.6 * d0), dz / d * min(d - 0.56, 6.6 * d0));
  }
  if (s.act.t < m.hit && m.lunge) {
    const d = f ? hypot(f.b.x - h.x, f.b.z - h.z) : 9, far = min(m.lunge, max(0, d - 0.82)) / m.hit;
    gone = slide(s, sin(h.heading) * far * d0 * rate, cos(h.heading) * far * d0 * rate);
  }
  if (was < m.hit && s.act.t >= m.hit) m.ground ? stamp(s, s.act.on, m) : land(s, m);
  if (!s.act) return gone;
  if (s.next && s.act.t > m.seconds * 0.62 && s.act.name !== "throw") {
    s.next = null;
    s.chained = s.clock;
    s.act = null;
    fire(s);
  } else if (s.act && s.act.t >= m.seconds) s.act = null, s.chained = s.clock;
  return gone;
}

function walking(s, f, input, dt) {
  const { h } = s;
  let gone = 0;
  if (input.up) roll(s, input.dx, input.dz);
  const l = hypot(input.dx, input.dz);
  if (l > 0 && input.run && !s.guarding && (!f || (f.b.x - h.x) * input.dx + (f.b.z - h.z) * input.dz < 0)) return leave(s), gone;
  if (l > 0) {
    const v = (s.guarding ? 1.2 : PACE) * dt / l;
    gone = slide(s, input.dx * v, input.dz * v);
    if (!f) h.heading += wrap(atan2(input.dx, input.dz) - h.heading) * min(1, dt * 9);
  }
  const y = h.floor(h.x, h.z);
  if (h.feet - y > 0.4 || !Number.isFinite(y)) leave(s);
  else h.feet += (y - h.feet) * min(1, dt * 14);
  s.idle = s.foes.some((o) => o.on && !o.down && hypot(o.b.x - h.x, o.b.z - h.z) < 7) || s.guarding || s.power ? 0 : s.idle + dt;
  if (s.idle > (armed(s) ? 5 : 2.2)) leave(s);
  return gone;
}

export const stance = (s) => ({
  name: "fight",
  get out() {
    return !!s.down;
  },
  step(_, input, dt) {
    const want = s.guarding;
    s.guarding = !s.act && !s.dodge && !s.down && !s.hurt && (s.h.keys.has("KeyL") || s.h.keys.has("Block") || !!s.h.pads?.[5]);
    if (s.guarding && !want) s.since = s.clock;
    const d0 = s.freeze > 0 ? 0 : dt;
    let gone = 0;
    for (const f of s.foes) if (f.on && !s.opening.foes.has(f)) s.opening.foes.set(f, { x: f.b.x, z: f.b.z, y: f.b.y, yaw: f.b.yaw, cd: max(0.9, f.cd) });
    const f = s.target?.on && !s.target.down ? s.target : null;
    if (f && !s.down && !s.act?.on && !s.hurt?.keys) {
      const a = atan2(f.b.x - s.h.x, f.b.z - s.h.z);
      s.h.heading += wrap(a - s.h.heading) * min(1, dt * (s.act ? 16 : 10));
    }
    if (s.push) {
      gone += slide(s, s.push.x * s.push.v * d0, s.push.z * s.push.v * d0);
      if ((s.push.v -= d0 * 7) <= 0) s.push = null;
    }
    if (s.down) return fallen(s, d0), gone;
    if (s.hurt && (s.hurt.t += d0) > (s.hurt.long ?? 0.42)) s.hurt = null;
    if (s.hurt?.keys) return gone;
    return gone + (s.dodge ? dodging(s, d0) : s.act ? swinging(s, f, d0) : walking(s, f, input, dt));
  },
  pose(_, dt) {
    const d0 = s.freeze > 0 ? 0 : dt;
    s.breath += dt;
    s.w = min(1, s.w + dt / 0.12);
    s.self.release();
    s.h.hero.move(0, dt);
    const v = min(1, s.h.speed / PACE);
    s.step += (v - s.step) * min(1, dt * 12);
    let k = s.guarding ? armed(s) ? BLOCKD : BLOCK : sway(base(s), s.breath, s.step);
    if (s.act) k = play(s.act.m.keys, s.act.t);
    if (armed(s) && /^(stop|counter)$/.test(s.act?.name)) k = { ...k, R: DRAWN.R, Rh: DRAWN.Rh, Re: DRAWN.Re };
    if (s.dodge) k = mix(k, { ...base(s), hip: [0.6, 0, 0], lean: 20 * (s.dodge.x * sin(s.h.heading) + s.dodge.z * cos(s.h.heading)), tilt: 16 * (s.dodge.x * cos(s.h.heading) - s.dodge.z * sin(s.h.heading)) * -1, bend: 18 }, sin(min(1, s.dodge.t / ROLL) * PI));
    if (s.hurt) k = play(s.hurt.keys ?? HURT, s.hurt.t);
    if (s.down) k = s.down.f.friendly && s.down.t > 2.4 ? play(RISE, s.down.t - 2.4) : play(FALL, s.down.t);
    s.last = s.last && !(s.act && s.act.t < 0.02) ? mix(s.last, k, min(1, (d0 || dt * 0.05) * (s.act || s.hurt || s.down ? 60 : 13))) : k;
    s.h.hero.group.updateMatrixWorld(true);
    s.self.lay(s.last, s.w);
  }
});
