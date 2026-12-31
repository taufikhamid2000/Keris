import { EAST, height } from "./map.js";
import { lift } from "./lift.js";
import { catches, heading } from "./sail.js";
import { ss, wrap } from "./sums.js";
const { abs, atan, cos, hypot, max, min, PI, sign, sin } = Math;
export const WATER = -1.45, EDGE = { west: -965, east: EAST.x - 35, z: 470 };
export const PACE = { sail: 10, oars: 2.7, back: 1.7, turn: 0.4, spin: 0.2 };

export const newShip = (o) => ({ x: 0, z: 0, hd: 0, speed: 0, slip: 0, spin: 0, sail: 0, up: false, y: 0, vy: 0, roll: 0, rolling: 0, pitch: 0, pitching: 0, kick: 0, helm: 0, drive: 0, ...o });

export function run(b, { turn = 0, go = 0 }, dt, wind, { sail = PACE.sail, oars = PACE.oars, nimble = 1, haul = 1 } = {}) {
  b.helm += (turn - b.helm) * min(1, dt * 2.6);
  b.sail = max(0, min(1, b.sail + (b.up ? dt / 3 : -dt / 2.2) * haul));
  const off = wrap(wind.to - heading(b.hd)), pull = catches(off) * wind.force * b.sail, row = go > 0 ? oars * go : PACE.back * go, blown = pull * sail;
  b.drive = pull;
  const target = go < 0 ? min(blown * 0.3, blown * 0.3 + row) : max(blown, row) + min(blown, row) * 0.25, way = min(1, abs(b.speed) / 5);
  b.speed += (target - b.speed) * min(1, dt * (target > b.speed ? 0.26 : go < 0 ? 0.55 : 0.17));
  const want = -b.helm * nimble * (PACE.spin * (go ? 1 : 0.55) + (PACE.turn - PACE.spin * 0.55) * way) * (b.speed < -0.3 ? -0.7 : 1);
  b.spin += (want - b.spin) * min(1, dt * 1.5);
  b.hd = wrap(b.hd + b.spin * dt);
  const lee = sin(off) * b.sail * wind.force * 0.55, slide = b.spin * b.speed * 1.5 + lee;
  b.slip += (slide - b.slip) * min(1, dt * 1.1);
  const fx = -sin(b.hd), fz = -cos(b.hd);
  return [(fx * b.speed - fz * b.slip) * dt, (fz * b.speed + fx * b.slip) * dt];
}

export const WARN = 0.3, RIGHTED = 9;
export function heel(b, turn, spin, dt, wind, { load = 0, harm = 0, swing = 0.25, rate = 0.27 } = {}) {
  const m = spin * b.speed * swing - sin(wrap(wind.to - heading(b.hd))) * b.sail * wind.force, over = abs(turn) > 0.4 && b.sail > 0.5 ? abs(m) * (1 + 0.45 * load * load + 0.3 * harm) - 1.4 : 0, was = b.tip ?? 0;
  if (over > 0) b.lean = sign(m);
  b.tip = max(0, min(1, was + dt * (over > 0 ? min(0.8, over) * rate : -0.35)));
  return b.tip === 1 ? "over" : was < WARN && b.tip >= WARN ? "warn" : "";
}
export const lying = (t) => 1.3 * ss(0, 1.8, t) * (1 - ss(5.5, RIGHTED, t));

export function ride(b, k, dt, wind, wave = lift) {
  const c = cos(b.hd), s = sin(b.hd), a = k.L * 0.36, w = k.B * 0.42, at = (x, z) => wave(b.x - c * x - s * z, b.z + s * x - c * z).y;
  const bow = at(0, a), stern = at(0, -a), left = at(w, 0), right = at(-w, 0), off = wind ? wrap(wind.to - heading(b.hd)) : 0;
  const y = (bow + stern + left + right) / 4 * 0.9, pitch = -atan((bow - stern) / (2 * a)) * 0.85 - min(0.02, abs(b.speed) * 0.0022), roll = atan((left - right) / (2 * w)) * 0.45 - (wind ? sin(off) * b.sail * wind.force * 0.12 : 0) + b.spin * b.speed * 0.02 + (b.list ?? 0);
  const n = max(1, Math.ceil(dt / 0.02)), h = dt / n;
  for (let i = 0; i < n; i++) {
    b.vy += ((y - (b.sunk ?? 0) - b.y) * 9 - b.vy * 3.6) * h;
    b.y += b.vy * h;
    b.pitching += ((pitch + (b.trim ?? 0) - b.pitch) * 7 - b.pitching * 3) * h;
    b.pitch += b.pitching * h;
    b.rolling += ((roll - b.roll) * 5.5 - b.rolling * 1.5) * h;
    b.roll += b.rolling * h;
  }
}

export const toLocal = (b, x, z) => {
  const c = cos(b.hd), s = sin(b.hd), dx = x - b.x, dz = z - b.z;
  return [-dx * c + dz * s, -dx * s - dz * c];
};
export const toWorld = (b, x, z) => {
  const c = cos(b.hd), s = sin(b.hd);
  return [b.x - c * x - s * z, b.z + s * x - c * z];
};
export const deckY = (b, f, x, z) => WATER + b.y + f.floorAt(x, z) - sin(b.pitch) * z + sin(b.roll) * x;

export const deep = (x, z) => WATER - height(x, z, false);
export function keelOf(k, f) {
  return Array.from({ length: 9 }, (_, i) => {
    const z = (i / 8 - 0.5) * k.L * 0.9;
    return { z, r: max(0.3, f.half(z * 0.93) * 0.94), need: max(0.25, -f.keel(z) + 0.16) };
  });
}

function push(s, x, z, r) {
  const dx = x - s.x, dz = z - s.z;
  if (s.r != null) {
    const d = hypot(dx, dz) || 1e-6, k = s.r + r - d;
    return k > 0 ? [dx / d * k, dz / d * k] : null;
  }
  const c = cos(s.a), b = sin(s.a), u = dx * c - dz * b, v = dx * b + dz * c, du = abs(u) - s.hx, dv = abs(v) - s.hz;
  if (du >= r || dv >= r) return null;
  let a = 0, h = 0;
  if (du > 0 && dv > 0) {
    const d = hypot(du, dv);
    if (d >= r) return null;
    a = sign(u) * du / d * (r - d);
    h = sign(v) * dv / d * (r - d);
  } else if (du > dv) a = (sign(u) || 1) * (r - du);
  else h = (sign(v) || 1) * (r - dv);
  return [a * c + h * b, -a * b + h * c];
}

export function fend(b, keel, solids, depth = deep) {
  let hit = 0, ground = 0;
  for (let i = 0; i < 6; i++) {
    let most = 0;
    for (const { z, r, need } of keel) {
      const [x, y] = toWorld(b, 0, z), lx = x - b.x, lz = y - b.z, shove = (px, pz) => {
        const l = hypot(px, pz);
        most = max(most, l);
        b.x += px;
        b.z += pz;
        b.hd += (lz * px - lx * pz) / (z * z + 26);
        return l;
      };
      for (const s of solids) {
        const p = push(s, x, y, r);
        if (p) hit = max(hit, shove(p[0] * 0.8, p[1] * 0.8));
      }
      const d = depth(x, y);
      if (d < need) {
        const gx = depth(x + 2, y) - depth(x - 2, y), gz = depth(x, y + 2) - depth(x, y - 2), l = hypot(gx, gz) || 1, k = min(0.4, (need - d) * 1.6);
        ground = max(ground, shove(gx / l * k, gz / l * k));
      }
    }
    if (most < 0.005) break;
  }
  const x = max(EDGE.west, min(EDGE.east, b.x)), z = min(EDGE.z, b.z), edge = x !== b.x || z !== b.z;
  b.x = x;
  b.z = z;
  return { hit, ground, edge };
}

export const SHOT = 60, FALL = 9.8;
export const tilt = (range) => 0.5 * Math.asin(min(0.98, FALL * range / (SHOT * SHOT)));
export const bearing = (b, x, z) => wrap(Math.atan2(x - b.x, z - b.z) - heading(b.hd));
export const facing = (b) => wrap(b.hd + PI);
