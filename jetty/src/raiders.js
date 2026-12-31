import { FLEET } from "./berths.js";
import { flow } from "./current.js";
import { deep, fend, keelOf, newShip, ride, run, SHOT, toLocal, toWorld } from "./float.js";
import { newFire, slow } from "./fire.js";
import { arrive } from "./guns.js";
import { heading } from "./sail.js";
import { wrap } from "./sums.js";
import { LANCARAN, PERAHU, shape } from "./vessel.js";
const { abs, atan2, cos, hypot, max, min, PI, random, sign, sin } = Math;
export const RAIDERS = {
  perahu: { k: PERAHU, hp: 3, pace: { sail: 8, oars: 4.2, nimble: 1.9, haul: 2 }, load: 7, spread: 0.22, hurt: 0.06, paint: { sail: [0.2, 0.17, 0.15], flag: [0.035, 0.03, 0.03], trim: "black" } },
  aru: { k: LANCARAN, hp: 18, pace: { sail: 9, oars: 3.2, nimble: 1.3, haul: 1.5 }, load: 8, spread: 0.19, hurt: 0.05, paint: { sail: [0.23, 0.05, 0.035], flag: [0.035, 0.03, 0.03], trim: "black" } }
};
const FAR = 300, ROCKS = FLEET.map((o) => ({ x: o.x, z: o.z, hx: 3.6 * o.s, hz: 12.6 * o.s, a: o.a })), cut = {};
const plan = (k) => cut[k.name] ??= { f: shape(k), keel: keelOf(k, shape(k)) };

export function raider(kind, x, z, hd) {
  const o = RAIDERS[kind], { f, keel } = plan(o.k);
  return { kind, k: o.k, f, keel, hp: o.hp, full: o.hp, b: newShip({ x, z, hd, up: true, sail: 1, speed: 4 }), st: "hunt", t: 0, wait: 2 + random() * 3, side: random() < 0.5 ? 1 : -1, tatter: 0, out: false, sunk: 0, loot: 0, push: 0, fire: newFire() };
}
export function haven(x, z, keel = 2.4) {
  for (const [u, v] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) if (deep(x + u, z + v) < keel) return false;
  return !ROCKS.some((r) => hypot(r.x - x, r.z - z) < 26) && z < 460 && abs(x) < 955;
}

export function think(o, me, all, wind, dt, fire) {
  const { b, f, keel } = o, { pace, load } = RAIDERS[o.kind], dx = me.b.x - b.x, dz = me.b.z - b.z, d = hypot(dx, dz) || 1, to = atan2(dx, dz), way = heading(b.hd), mv = heading(me.b.hd);
  o.t += dt;
  o.d = d;
  if (o.out) {
    b.up = false;
    b.speed *= Math.exp(-dt * 0.5);
    b.spin *= Math.exp(-dt);
    o.sunk += dt;
    if (o.st !== "beaten") b.sunk = max(0, o.sunk - 0.6) ** 1.6 * 0.12, b.trim = o.lean * min(0.5, o.sunk * 0.07), b.list = o.roll * min(0.45, o.sunk * 0.06);
    ride(b, o.k, dt, null);
    return;
  }
  o.wait -= dt;
  let want = to, push = 1;
  const aim = arrive(b, me.b, SHOT, sin(mv) * me.b.speed, cos(mv) * me.b.speed), at = atan2(aim.x - b.x, aim.z - b.z), off = wrap(at - way), range = hypot(aim.x - b.x, aim.z - b.z);
  b.up = o.fire.heat < 0.2 && (d > 70 || o.st === "flee" || o.st === "shy");
  if (o.st === "flee") {
    want = to + PI + 0.25 * o.side;
    if (d > FAR) o.gone = true;
  } else if (o.kind === "aru") {
    const s = o.side, near = max(-0.75, min(1.1, (d - 58) / 45));
    want = to + s * (PI / 2 - near);
    if (o.t > 26) o.t = 0, o.side *= -1;
    const beam = sign(off) || 1;
    if (o.wait < 0 && d < 125 && abs(abs(off) - PI / 2) < 0.5) o.wait = load * (0.85 + 0.4 * random()), fire(o, beam, off, range);
  } else {
    if (o.st === "hunt") {
      want = at + (d > 95 ? 0.42 * o.side : 0);
      if (d < 88 && o.wait < 1.5) o.st = "aim", o.t = 0;
      if (d < 30) o.st = me.b.speed < 2.4 && me.rich ? "hook" : "break", o.t = 0;
    }
    if (o.st === "aim") {
      want = at;
      if (d < 24 || o.t > 8) o.st = "break", o.t = 0;
      else if (o.wait < 0 && abs(off) < 0.09) o.wait = load * (0.85 + 0.5 * random()), fire(o, 0, off, range), o.st = "break", o.t = 0, o.side = random() < 0.5 ? 1 : -1;
    }
    if (o.st === "shy") {
      want = to + (d < 120 ? PI - 0.3 * o.side : PI / 2 * o.side);
      if (o.t > 11) o.st = "hunt", o.t = 0;
    }
    if (o.st === "break") {
      want = to + o.side * (d < 45 ? 2.2 : 1.5);
      if (o.t > 4.5 + 2 * (o.wait > 3)) o.st = "hunt", o.t = 0;
    }
    if (o.st === "hook") {
      const [u, v] = toLocal(me.b, b.x, b.z), s = sign(u) || 1, [hx, hz] = toWorld(me.b, s * (me.f.half(0) + 1.9), 0.5), e = hypot(hx - b.x, hz - b.z);
      want = e > 5 ? atan2(hx - b.x, hz - b.z) : mv + (abs(wrap(mv - way)) > PI / 2 ? PI : 0);
      push = min(1, e / 9);
      if (e < 3.4 && abs(v) < 10) o.loot += dt, b.speed *= Math.exp(-dt * 1.5);
      else o.loot = max(0, o.loot - dt);
      if (me.b.speed > 3.4 || o.t > 22) o.st = "break", o.t = 0;
    }
  }
  for (const q of all) if (q !== o && !q.out) {
    const ex = b.x - q.b.x, ez = b.z - q.b.z, e = hypot(ex, ez);
    if (e < 20) want += max(-0.8, min(0.8, wrap(atan2(ex, ez) - want))) * (1 - e / 20);
  }
  if (o.st !== "hook" && d < 17) want += max(-1.2, min(1.2, wrap(atan2(-dx, -dz) - want))) * (1 - d / 17);
  const ahead = (a, r) => min(deep(b.x + sin(a) * r, b.z + cos(a) * r), ROCKS.some((q) => hypot(q.x - b.x - sin(a) * r, q.z - b.z - cos(a) * r) < 17) ? 0 : 9), need = -f.keel(0) + 0.9;
  if (min(ahead(way, 16), ahead(way, 30)) < need || min(ahead(want, 14), ahead(want, 26)) < need) {
    let best = -1e9, pick = want;
    for (let i = -6; i <= 6; i++) {
      const a = way + i * 0.42, v = min(1.5, ahead(a, 14)) + min(1.5, ahead(a, 28)) + min(1.5, ahead(a, 44)) - abs(wrap(a - want)) * 0.35 - abs(i) * 0.02;
      if (v > best) best = v, pick = a;
    }
    want = pick;
  }
  const e = wrap(want - way);
  if (abs(e) > 1.9 && b.speed > 2) push = 0.3;
  const [mx, mz] = run(b, { turn: max(-1, min(1, -e * 2.2)), go: push }, dt, wind, { ...pace, sail: pace.sail * slow(o.fire) });
  const [cx, cz] = flow(b.x, b.z);
  b.x += mx + cx * dt;
  b.z += mz + cz * dt;
  o.push = push;
  fend(b, keel, ROCKS.filter((r) => hypot(r.x - b.x, r.z - b.z) < 32));
  ride(b, o.k, dt, wind);
}

export const shy = (o) => o.st !== "flee" && Object.assign(o, { st: "shy", t: 0, loot: 0, wait: max(o.wait, 5) });
export function hit(o, n = 1) {
  if (o.out && o.st !== "beaten") return false;
  o.hp -= n;
  o.tatter = min(0.8, 1 - max(0, o.hp) / o.full);
  o.b.rolling += (random() - 0.5) * 0.5;
  if (o.kind === "aru" && o.hp <= 4 && !o.out) {
    Object.assign(o, { st: "beaten", out: true, sunk: 0 });
    return "beaten";
  }
  if (o.hp <= 0) {
    Object.assign(o, { st: "sink", out: true, sunk: 0, lean: random() < 0.5 ? 1 : -1, roll: random() < 0.5 ? 1 : -1 });
    return "sink";
  }
  if (o.kind === "perahu" && o.hp <= 1 && random() < 0.6) o.st = "flee";
  return "hit";
}
