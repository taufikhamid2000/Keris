import { WATER } from "./float.js";
import { P } from "./profile.js";
import { wrap } from "./sums.js";
const { abs, atan2, cos, hypot, max, min, random, sin } = Math;
export const CREW = 0.05, BUCKET = 0.24, REACH = 38, CONE = 0.75, SPARK = 3.5;

export const newFire = () => ({ heat: 0, char: 0, near: 0, safe: 0, puff: 0 });
export function kindle(f, heat = 0.3) {
  if (f.heat || f.safe > 0) return false;
  f.heat = heat;
  f.near = 0;
  return true;
}
export function quench(f, n = 1) {
  if (!f.heat) return false;
  f.heat = max(0, f.heat - n);
  if (f.heat) return false;
  f.safe = 40;
  return true;
}
export function burn(f, sail, force, dt, crew = CREW) {
  f.safe = max(0, f.safe - dt);
  if (!f.heat) return false;
  f.char = min(0.7, f.char + f.heat * dt * 0.025);
  const more = (0.03 + 0.04 * force) * (0.3 + 0.7 * sail) - crew;
  if (more < 0) return quench(f, -more * dt);
  f.heat = min(1, f.heat + more * dt);
  return false;
}
export const lee = (a, b, wind) => hypot(b.x - a.x, b.z - a.z) < REACH && abs(wrap(atan2(b.x - a.x, b.z - a.z) - wind.to)) < CONE;
export function spread(ships, wind, dt) {
  const lit = [];
  for (const o of ships) {
    const { fire: f } = o;
    if (!f.heat && !(f.safe > 0) && ships.some((q) => q !== o && q.fire.heat > 0.3 && lee(q.b, o.b, wind))) {
      f.near += dt * wind.force;
      if (f.near > SPARK && kindle(f, 0.25)) lit.push(o);
    } else f.near = max(0, f.near - dt);
  }
  return lit;
}
export const slow = (f) => 1 - 0.6 * min(1, f.char + 0.3 * f.heat);

export function blaze(S, f, b, hull, wind, dt) {
  if (!f.heat || !hull?.group.visible || (f.puff -= dt) > 0) return;
  f.puff = P.name === "phone" ? 0.13 : 0.07;
  const { x: vx, z: vz } = { x: sin(wind.to) * wind.force, z: cos(wind.to) * wind.force }, c = cos(b.hd), s = sin(b.hd);
  for (const { m, turn } of hull.sails) {
    const u = (random() - 0.5) * m.w * 0.8 * cos(turn.rotation.y), v = m.z, x = b.x - c * u - s * v, z = b.z + s * u - c * v, y = WATER + b.y + turn.position.y + 0.3 + random() * m.s * max(0.12, b.sail) * (0.3 + 0.7 * f.heat);
    S.dust?.puff(x, y, z, f.heat > 0.4 ? 4 : 2, { kind: "flame", size: 0.35 + 0.55 * f.heat, up: 2.2, vx: vx * 2.4, vz: vz * 2.4, wide: 2.6 });
    if (random() < 0.4) S.dust?.puff(x, y + 1, z, 1, { kind: "smoke", size: 0.8 + f.heat, up: 2.2, vx: vx * 5, vz: vz * 5, wide: 1.5 });
    if (f.heat > 0.3 && random() < 0.35) S.dust?.puff(x, y, z, 1, { kind: "flame", size: 0.12, up: 1, vx: vx * 22, vz: vz * 22, wide: 3 });
  }
}
