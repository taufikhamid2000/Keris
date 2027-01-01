import * as THREE from "three";
import { pain } from "./blows.js";
import { hear, walk } from "./foes.js";
import { BLOCK, CURL, DIZZY, DRAWN, FALL, GUARD, HURT, MOVES, REAP, RISE, SPEAR, mix, play, sway } from "./silat.js";
import { wrap } from "./sums.js";
import { runner } from "./tackle.js";
const { sin, cos, min, max, abs, hypot, atan2, random, PI } = Math, V3 = THREE.Vector3;
const LINE = 0.75, AGAIN = 0.2, OPEN = 0.9, SWINGS = { spear: "thrust", fist: "cross", parang: "chop" };
const tip = new V3(), butt = new V3(), dir = new V3(), UP = new V3(0, 1, 0);

const wind = (f, t = 0, more = f.weapon === "fist" && !f.friendly && !f.bare) => Object.assign(f, { st: "wind", t, more, done: false, cued: false, counter: f.st === "ward" });

function drift(s, f, d0) {
  if (!f.vx && !f.vz) return;
  const k = Math.exp(-d0 * 7);
  walk(s, f, f.vx * d0, f.vz * d0);
  f.vx *= k;
  f.vz *= k;
  if (hypot(f.vx, f.vz) < 0.05) f.vx = f.vz = 0;
}

function floored(f, a, dt) {
  if (f.st === "fall") {
    if (f.t > f.rest + 0.8) f.st = "rise", f.t = 0;
  } else if (f.st === "reap") {
    if (f.t > 0.45) f.out ? (f.st = "fall", f.t = f.kept) : (f.st = "rise", f.t = 0.35);
  } else if (f.st === "rise") {
    if (f.t > 1.5) {
      f.down = false;
      f.st = "near";
      f.cd = 0.9;
      if (f.out) f.hp = f.full, f.up?.();
    }
  } else if (f.st === "thrown") {
    f.b.yaw += wrap(a - f.b.yaw) * min(1, dt * 12);
    if (f.t > 1.2) f.st = "near";
  } else if (f.st === "open") {
    if (f.t > OPEN) f.st = "near", f.cd = 0.4;
  }
}

function reeling(s, f, m, d) {
  if (f.st === "ward") {
    if (f.t > 0.2) !s.power && d < m.reach + 0.35 && !s.down ? wind(f, 0.16) : f.st = "near";
  } else if (f.st === "hurt") {
    if (f.t > 0.4) f.st = "near", f.cd = max(f.cd, 0.35);
  } else if (f.st === "dizzy") {
    if (f.t > (f.held ? 1.6 : 1.1)) f.st = "near", f.held = false, f.cd = 0.5;
  }
}

function swinging(s, f, m, { dx, dz, d }, d0) {
  const { h } = s, { b } = f, spear = f.weapon === "spear";
  if (f.t < m.hit && f.t > m.hit - 0.16 && d > 0.95) {
    const go = m.lunge * d0 / 0.16;
    spear ? walk(s, f, sin(b.yaw) * go, cos(b.yaw) * go) : walk(s, f, dx / d * go, dz / d * go);
  }
  if (!f.done && f.t >= m.hit) {
    f.done = true;
    hear(s, "swing");
    const e = hypot(h.x - b.x, h.z - b.z), on = sin(b.yaw) * (h.x - b.x) + cos(b.yaw) * (h.z - b.z), off = abs(cos(b.yaw) * (h.x - b.x) - sin(b.yaw) * (h.z - b.z));
    f.missed = !(e < m.reach && (spear ? on > 0 && off < LINE : on > 0.8 * e) && abs(h.feet - b.y) < 0.9 && h.mode === s.mode && pain(s, f, { name: SWINGS[f.weapon] }));
    if (f.missed && s.clock - s.rolled < 0.6 && e < m.reach + 1.3) s.slipped = s.clock;
  }
  if (f.t < m.seconds) return;
  if (f.weapon === "parang" && f.missed) f.st = "open", f.t = 0;
  else if (f.more && !s.down && !s.power && d < m.reach + 0.5) wind(f, AGAIN, false);
  else f.st = "near", f.cd = (f.rush ?? (f.bare ? 2.2 : 0.9)) * (0.6 + random());
}

function prowl(s, f, m, { dx, dz, d }, dt) {
  const busy = s.foes.some((o) => o !== f && o.on && o.st === "wind"), away = s.power > 0 && !f.friendly, mine = f.cd < 0 && !busy && !s.down && !away && s.h.mode === s.mode, reach = m.reach - 0.25, ring = away ? 4.2 : mine ? reach : f.weapon === "spear" ? 2.5 : 2.15;
  if (mine && d < reach + 0.15) return void wind(f);
  const go = d > ring + (mine ? 0 : 0.25) ? 1 : d < ring - 0.35 ? -0.8 : 0, v = (mine || away ? 2.6 : 1.5) * dt, side = f.side * 0.55 * (go > 0 ? 0.4 : 1);
  const mx = dx / d * go + dz / d * side, mz = dz / d * go - dx / d * side;
  if (!walk(s, f, mx * v, mz * v)) f.side *= -1;
  else f.pace = 1;
  if (random() < dt * 0.25) f.side *= -1;
}

export function brain(s, f, dt) {
  const { b } = f, dx = s.h.x - b.x, dz = s.h.z - b.z, at = { dx, dz, d: hypot(dx, dz) || 1 }, a = atan2(dx, dz), d0 = s.freeze > 0 ? 0 : dt, m = MOVES[SWINGS[f.weapon]];
  f.t += d0;
  f.cd -= d0;
  f.sway += dt;
  f.pace = 0;
  drift(s, f, d0);
  if (/^(fall|rise|reap|thrown|open)$/.test(f.st)) return floored(f, a, dt);
  if (f.st !== "wind" || f.t < 0.3) b.yaw += wrap(a - b.yaw) * min(1, dt * (f.weapon === "spear" ? 14 : 7));
  if (/^(ward|hurt|dizzy)$/.test(f.st)) reeling(s, f, m, at.d);
  else if (f.st === "wind") swinging(s, f, m, at, d0);
  else prowl(s, f, m, at, dt);
}

export function body(s, f, dt) {
  const rest = f.weapon === "spear" ? SPEAR : f.weapon === "parang" ? DRAWN : GUARD, m = MOVES[SWINGS[f.weapon]];
  let k = sway(rest, f.sway, f.pace ? 0.8 : 0);
  if (f.st === "wind") k = play(m.keys, f.t);
  if (f.st === "hurt") k = play(HURT, f.t);
  if (f.st === "ward") k = BLOCK;
  if (f.st === "open") k = mix(play(MOVES.chop.keys, 0.68), DIZZY[0][1], 0.3);
  if (f.st === "dizzy") k = play(DIZZY, f.t % 1.2);
  if (f.st === "thrown") k = play([[0, DIZZY[0][1]], [0.3, { ...DIZZY[1][1], lean: 40, bend: 30, hip: [0.7, 0.1, 0] }], [0.5, FALL[1][1], "in"]], f.t);
  if (f.st === "fall") k = play(FALL, f.t);
  if (f.st === "fall" && (f.jolt -= dt) > 0) k = mix(k, CURL, sin(min(1, f.jolt / 0.3) * PI));
  if (f.st === "reap") k = play(REAP, f.t);
  if (f.st === "rise") k = play(RISE, f.t);
  f.pose = f.pose ? mix(f.pose, k, min(1, (s.freeze > 0 ? 0 : dt) * (f.st === "near" ? 11 : 45))) : k;
  f.w = min(1, f.w + dt * 5);
  f.puppet.lay(f.pose, f.w);
}

export function shaft(f) {
  const { spear, m, group } = f.g;
  if (!spear) return;
  if (f.bare) {
    spear.position.copy(f.lost.spot);
    spear.quaternion.copy(f.lost.turn);
    return;
  }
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
}

export function place(s, n, dt) {
  const { m, b, circle, f } = n;
  m.group.position.set(b.x, b.y, b.z);
  m.group.rotation.y = b.yaw;
  Object.assign(circle, { x: b.x, z: b.z, y0: f?.down ? -1000 : b.y, y1: f?.down ? -1000 : b.y + 1.6 });
  n.puppet.release();
  n.move ??= runner(m, s.h.hero, n.pose.pelvis[1] / s.mine.pelvis[1]);
  n.move(f?.on ? 0 : n.v, dt);
  m.group.updateMatrixWorld(true);
  if (f?.on || f?.down) body(s, f, dt);
}
