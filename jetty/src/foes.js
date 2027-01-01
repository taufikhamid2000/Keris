import * as THREE from "three";
import { beyond } from "./map.js";
import { gap } from "./parkour.js";
import { say } from "./words.js";
const { sin, cos, max, abs, hypot, random, floor, PI } = Math;
export const MEN = { guard: { hp: 5, full: 5, wary: 0.65 }, thug: { hp: 4, full: 4, wary: 0.2 } };
export const any = (l) => l[floor(random() * l.length)];
export const knows = (s, move) => s.world.holder === "damar" || s.lesson === move || s.moves.includes(move);
export const armed = (s) => !!s.belt?.drawn;
export const hear = (s, n) => s.h.heard?.push(n);

export function speak(s, who, line, seconds = 2.6) {
  if (s.clock < s.quiet) return;
  s.quiet = s.clock + 3.4;
  s.folk.hail(who.name, say(line), seconds, who);
}

export const foe = (o) => Object.assign({ hp: 4, full: 4, st: "near", t: 0, cd: 0.8 + random() * 0.7, side: random() < 0.5 ? 1 : -1, w: 0, sway: random() * 9, vx: 0, vz: 0, weapon: "fist", down: false, friendly: false, on: false, wary: 0.12, steady: 0 }, o);
export const real = (f) => f.on && !f.down && !f.friendly && f.kind !== "lanun";

function roam(s, x, z, y) {
  const { h } = s, g = h.floor(x, z, y + 0.4);
  return !(g > -1.2) || abs(g - y) > 0.7 || h.solids.some((o) => !o.person && o.y0 < g + 1.6 && o.y1 > g + 0.35 && gap(o, x, z) < 0.26) ? null : g;
}

export const stand = (s, x, z, y) => s.nav?.()?.stand(x, z, y) ?? (beyond(x, z) > 0 ? roam(s, x, z, y) : null);

export function straight(s, a, b, y) {
  if (!(beyond(b.x, b.z) > 0)) return s.nav().straight(a, b, y);
  const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / 0.6);
  for (let i = 1; i < n; i++) if ((y = stand(s, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, y)) === null) return false;
  return true;
}

export function shove(f, x, z, d) {
  const l = hypot(x, z) || 1;
  f.vx = x / l * d * 5;
  f.vz = z / l * d * 5;
}

export function walk(s, f, dx, dz) {
  const { b } = f;
  let x = b.x + dx, z = b.z + dz;
  for (const o of s.foes) if (o !== f && o.on && !o.down) {
    const u = x - o.b.x, v = z - o.b.z, d = hypot(u, v);
    if (d < 0.75 && d > 0.01) x += u / d * (0.75 - d) * 0.3, z += v / d * (0.75 - d) * 0.3;
  }
  const y = stand(s, x, z, b.y);
  if (y === null) return false;
  b.x = x;
  b.z = z;
  b.y += (y - b.y) * 0.4;
  return true;
}

export function nearest(s, reach) {
  const { h } = s, l = s.locked;
  if (l?.on && !l.down && s.foes.includes(l) && hypot(l.b.x - h.x, l.b.z - h.z) < reach && abs(l.b.y - h.feet) < 1) return l;
  let best = null, top = 1e9;
  for (const f of s.foes) if (f.on && !f.down) {
    const dx = f.b.x - h.x, dz = f.b.z - h.z, d = hypot(dx, dz);
    if (d > reach || abs(f.b.y - h.feet) > 1) continue;
    const face = (sin(h.yaw + PI) * dx + cos(h.yaw + PI) * dz) / (d || 1), k = d - face * 0.9 - (f === s.target ? 0.5 : 0);
    if (k < top) top = k, best = f;
  }
  return best;
}

export const chest = (f) => [f.b.x - sin(f.b.yaw) * 0.7, f.b.z - cos(f.b.yaw) * 0.7];

export function prone(s, reach) {
  const { h } = s;
  let best = null, top = reach;
  for (const f of s.foes) if (f.down && !(f.out && (f.friendly || f.blows > 2)) && f.st === "fall" && f.t > 0.4 && abs(f.b.y - h.feet) < 0.7) {
    const [x, z] = chest(f), d = hypot(x - h.x, z - h.z);
    if (d < top) top = d, best = f;
  }
  return best;
}

export function left(s) {
  const all = [...s.opening?.foes.keys() ?? []].filter((f) => s.foes.includes(f)), full = all.reduce((a, f) => a + f.full, 0);
  return full ? all.reduce((a, f) => a + max(0, f.hp), 0) / full : 1;
}

function tool(f) {
  let o = f.g?.spear;
  if (!o) f.man?.bone.hand_r?.traverse((n) => n.isMesh && (o ??= n));
  return o;
}

export function disarm(s, f) {
  const o = tool(f), { b } = f;
  f.bare = f.weapon;
  f.weapon = "fist";
  for (const o of s.foes) if (o !== f) o.cd = max(o.cd, 2.5);
  if (!o) return;
  f.lost = { o, home: o.parent, at: o.position.clone(), way: o.quaternion.clone() };
  s.group.attach(o);
  o.position.set(b.x + cos(b.yaw) * 0.7, b.y + 0.04, b.z - sin(b.yaw) * 0.7);
  o.quaternion.setFromEuler(new THREE.Euler(PI / 2, 0, 0.7 - b.yaw));
  Object.assign(f.lost, { spot: o.position.clone(), turn: o.quaternion.clone() });
}

export function rearm(f) {
  if (!f.bare) return;
  f.weapon = f.bare;
  f.bare = null;
  if (!f.lost) return;
  const { o, home, at, way } = f.lost;
  home.add(o);
  o.position.copy(at);
  o.quaternion.copy(way);
  f.lost = null;
}

export function remove(s, f) {
  const { foes } = s, i = foes.indexOf(f);
  if (i >= 0) foes.splice(i, 1);
  rearm(f);
  if (f.g) {
    f.puppet.release();
    if (f.g.spear) f.g.spear.quaternion.identity();
    f.g.duel = null;
    f.g.cooled = s.clock + 1;
  }
  if (s.target === f) s.target = null;
  if (s.locked === f) s.locked = null;
}
