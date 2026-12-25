import { HEIGHT, UP, gap, mix, move, path, point, span, spot, free } from "./parkour.js";
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math, GAP = 0.3, HIGH = 2.12;
const turn = (from, to) => atan2(sin(to - from), cos(to - from));

export function heights(a, x, z, lo, hi) {
  const out = [], add = h => h > lo && h < hi && out.push(h);
  for (const f of a.w.floors) if (gap(f, x, z) <= 0) add(f.at ? f.at(x, z) : f.y);
  for (const f of a.w.roofs) if (!f.closed && gap(f, x, z) <= 0) add(f.h(x, z));
  for (const s of a.solids) if (free(s) && s.y1 > lo && s.y1 < hi && !(s.r < 0.25) && gap(s, x, z) <= 0) add(s.y1);
  if (a.hull) add(a.hull.top(x, z, lo, hi));
  return out.sort((p, q) => q - p);
}

export function ledge(a, from, reach, lo, hi) {
  let far = 1;
  for (let d = 0.04; d <= reach; d += 0.08 * far) {
    const p = point(from, d);
    for (const h of heights(a, p.x, p.z, from.y + lo, from.y + hi)) {
      const l = shelf(a, from, d, h);
      if (l) return l;
    }
  }
  return null;
}

function shelf(a, from, d, h) {
  const has = e => {
    const p = point(from, e);
    return heights(a, p.x, p.z, h - 0.1, h + 0.1).length > 0;
  };
  while (d > -0.1 && has(d - 0.02)) d -= 0.02;
  if (d <= -0.1) return null;
  const edge = point(from, d, h), via = point(from, d - GAP, h + 0.04), low = max(from.y, h - 2);
  if (a.body(via.x, via.z, via.y, undefined, UP)) return null;
  const free = q => {
    for (let y = max(from.y + 0.05, h - 2); y < h - 0.05; y += 0.3) if (a.body(q.x, q.z, y, undefined, 0.12, 0.17)) return false;
    return true;
  };
  let grip = { ...via, y: low };
  if (!free(grip)) {
    grip = { ...from, y: low };
    const k = [0.25, 0.5, 0.75];
    if (d < GAP || k.some(t => a.body(mix(grip.x, via.x, t), mix(grip.z, via.z, t), mix(low, via.y, t), undefined, 0.3, 0.14))) return null;
  }
  for (const e of [0.22, 0.32, 0.45, 0.6]) {
    const to = point(from, d + e), y = a.floor(to.x, to.z, h + 0.02);
    if (abs(y - h) < 0.2 && !a.body(to.x, to.z, y, undefined, UP)) return { edge, grip, via, to: { ...to, y }, under: y };
  }
  for (const e of [0.36, 0.5, 0.7, 0.9]) {
    const to = point(from, d + e, h - 0.25);
    if (!a.body(to.x, to.z, to.y, undefined, UP) && !a.body((to.x + grip.x) / 2, (to.z + grip.z) / 2, h + 0.1, undefined, UP)) return { edge, grip, via, to, over: true, under: a.floor(to.x, to.z, h) };
  }
  return null;
}

export function wall(a, x, y, z, facing, reach, inset = 0) {
  const from = { x, z, facing };
  let best = null;
  const take = (s, box) => {
    const ray = span(box, from);
    if (!ray || ray[0] < -0.06 || ray[0] > reach || best && ray[0] >= best.d) return;
    const d = ray[0], p = point(from, d);
    let t;
    if (box.r != null) t = atan2(box.x - p.x, box.z - p.z);
    else {
      const c = cos(box.a), b = sin(box.a), u = (p.x - box.x) * c - (p.z - box.z) * b, v = (p.x - box.x) * b + (p.z - box.z) * c;
      const side = box.hx - abs(u) < box.hz - abs(v), nu = side ? -Math.sign(u) : 0, nv = side ? 0 : -Math.sign(v);
      t = atan2(nu * c + nv * b, nv * c - nu * b);
    }
    best = { d, a: t, s };
  };
  for (const s of a.solids) if (free(s) && s.y0 <= y && s.y1 > y) take(s, s);
  for (const s of a.nets) if (s.y0 <= y && s.y1 > y) {
    const n = spot(s, y);
    take(s, inset ? { ...n, hx: max(0.1, n.hx - inset) } : n);
  }
  const h = a.hull?.ray(x, y, z, facing, reach);
  if (h && !(best?.d < h.d)) best = { ...h, s: a.hull };
  return best;
}

const LEVELS = [0.2, 0.65, 1.1, 1.55];
function face(a, x, y, z, facing, reach) {
  let best = null, n = 0, high = false, low = false;
  LEVELS.forEach((h, i) => {
    const w = wall(a, x, y + h, z, facing, reach, 0.24);
    if (!w || abs(turn(facing, w.a)) > 1.25) return;
    n++;
    if (i > 1) high = true;
    else low = true;
    const p = point({ x, z, facing }, w.d), far = w.d * cos(turn(facing, w.a));
    if (!best || far < best.far) best = { ...w, far, x: p.x, z: p.z };
  });
  return best && { ...best, n, high, low, bx: best.x - sin(best.a) * GAP, bz: best.z - cos(best.a) * GAP };
}

const LIMBS = [[-0.21, 1.86, "hand"], [0.21, 1.72, "hand"], [-0.14, 0.42, "foot"], [0.14, 0.2, "foot"]], PAIRS = [[0, 3], [1, 2]];
function hold(p, a, m, i, side, up) {
  const [s, h] = LIMBS[i], f = p.heading, y = p.feet + h + up * 0.2;
  for (const k of [1, 0.6, 0.25, 0]) for (const down of [0, 0.15, 0.3]) {
    const o = -s * k - side * 0.16, x = p.x - sin(f) * 0.1 + cos(f) * o, z = p.z - cos(f) * 0.1 - sin(f) * o, w = wall(a, x, y - down, z, f, 0.95);
    if (w) return { x: x + sin(f) * w.d, y: y - down, z: z + cos(f) * w.d, a: w.a };
  }
  const x = p.x + sin(f) * GAP - cos(f) * s, z = p.z + cos(f) * GAP + sin(f) * s;
  return { x, y, z, a: f };
}
function limbs(p, a, m, dt, side, up) {
  if (!m.limbs) {
    m.limbs = LIMBS.map((_, i) => hold(p, a, m, i, 0, 0));
    m.go = null;
  }
  if (m.go) {
    m.go.t = min(1, m.go.t + dt / m.go.s);
    const t = m.go.t, k = t * t * (3 - 2 * t);
    for (const { i, from, to } of m.go.list) m.limbs[i] = { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k), z: mix(from.z, to.z, k), a: from.a + turn(from.a, to.a) * k, off: 0.09 * sin(PI * t) };
    if (t === 1) m.go = null;
    return;
  }
  const f = p.heading, wrong = PAIRS.map(pair => max(...pair.map(i => {
    const l = m.limbs[i], [s, h] = LIMBS[i], dx = l.x - p.x, dz = l.z - p.z;
    return hypot(l.y - p.feet - h, -(dx * -cos(f) + dz * sin(f)) + s, 0.6 * max(0, abs(dx * sin(f) + dz * cos(f) - GAP) - 0.2));
  }))), k = wrong[0] > wrong[1] ? 0 : 1;
  if (wrong[k] < 0.17) return;
  m.go = { t: 0, s: max(0.12, 0.24 - 0.03 * hypot(side, up)), list: PAIRS[k].map(i => ({ i, from: m.limbs[i], to: hold(p, a, m, i, side, up) })) };
  if (hypot(side, up) > 0.1) p.heard?.push("grab");
}

export const scale = {
  near(p, a, heading, lift) {
    if (p.sacred(p.x, p.z)) return null;
    const w = face(a, p.x, p.feet + lift, p.z, heading, 0.95);
    return w?.high && w.n > 1 && !a.body(w.bx, w.bz, p.feet + lift, undefined, 0.12, 0.14) ? w : null;
  },
  start(p, a, lift, facing = p.heading) {
    const w = this.near(p, a, facing, lift);
    if (!w) return false;
    const yaw = p.yaw ?? p.heading - PI;
    p.play([{ name: "scale", live: "scale", p: 0, t: 0, lift, on: w.s, base: turn(yaw + PI, facing), edge: { x: w.x, y: p.feet + 1.8, z: w.z } }]);
    p.heading = facing;
    p.heard?.push("clutch");
    p.action = p.moves[0];
    p.p = 0;
    return true;
  },
  step(p, a, m, dt, dx, dz, run) {
    const v = hypot(dx, dz) / dt, yaw = p.yaw ?? p.heading - PI, press = p.input;
    m.t += dt;
    p.input = null;
    if (press === "down") return p.launch("fall", 0, 0, 0, { cool: 0.6 });
    let up = 0, side = 0;
    if (v) {
      const raw = turn(yaw + PI, atan2(dx, dz)) - (m.base ?? 0), flip = m.base == null && cos(turn(yaw + PI, p.heading)) < -0.2 ? -1 : 1;
      up = cos(raw);
      side = -sin(raw) * flip;
      if (abs(up) < 0.25) up = 0;
      if (abs(side) < 0.3) side = 0;
    } else m.base = null;
    if (press === "up") {
      const h = p.heading;
      p.launch("leap", -sin(h) * 3.4, -cos(h) * 3.4, 3.4, { cool: 0.35, back: h + PI, leapt: true });
      return;
    }
    const fast = v > 3 || run ? 1.35 : 1, f = p.heading;
    let y = p.feet + (m.lift > 0 ? min(m.lift, dt * 1.6) : 0) + up * dt * (up > 0 ? 1.25 : 1.5) * fast;
    if (m.lift > 0) m.lift -= dt * 1.6;
    if (up > 0) {
      const l = ledge(a, p.here(), 1.25, 0.5, HIGH);
      if (l && !(l.over && a.nets.includes(m.on))) return p.mount(a, l);
    }
    const rise = (o) => {
      const l = ledge(a, { ...p.here(), x: p.x - cos(f) * o, z: p.z + sin(f) * o }, 0.85, 0.5, HIGH);
      return !!l && !(l.over && a.nets.includes(m.on)) && p.mount(a, l);
    };
    if (up > 0 && m.stuck && [0.25, -0.25, 0.5, -0.5].some(rise)) return;
    if (up > 0 && m.stuck && !side) for (const o of [0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) {
      const n = face(a, p.x - cos(f) * o, p.feet + 0.12, p.z + sin(f) * o, f, 0.95);
      if (!n?.high || !n.low || a.body(n.bx, n.bz, p.feet, undefined, 0.12, 0.14)) continue;
      side = Math.sign(o);
      break;
    }
    if (y > p.feet && a.body(p.x, p.z, y, undefined, 0.12, 0.15) && !a.body(p.x, p.z, p.feet, undefined, 0.12, 0.15)) {
      if (up > 0 && this.out(p, a, a.nets.includes(m.on))) return;
      y = p.feet;
    }
    const sx = -cos(f) * side * dt * fast, sz = sin(f) * side * dt * fast;
    let w = face(a, p.x + sx, y, p.z + sz, f, 0.95), stuck = up > 0 && y === p.feet;
    if (side) {
      const s = Math.sign(side), t = f - s * PI / 2, n = face(a, p.x, y, p.z, t, 0.5);
      if (n && n.high && n.far < GAP + 0.06) w = n;
      else if (!w?.high) {
        const q = { x: p.x + sin(t) * 0.42 + sin(f) * 0.62, z: p.z + cos(t) * 0.42 + cos(f) * 0.62 }, c = face(a, q.x, y, q.z, f + s * PI / 2, 0.9);
        if (c?.high && !a.body(c.bx, c.bz, y, undefined, 0.12, 0.14)) {
          p.play([{ ...move("scale", p.here(), { x: c.bx, y, z: c.bz, facing: f + turn(f, c.a) }), live: "scale", turn: true, t: 0, p: 0, limbs: m.limbs, base: m.base, edge: m.edge }]);
          p.heading = f;
          m = p.moves[0];
          m.swing = { from: { x: p.x, z: p.z }, mid: { x: p.x + sin(t) * 0.42, z: p.z + cos(t) * 0.42 }, to: { x: c.bx, z: c.bz }, a: f, b: turn(f, c.a), t: 0 };
        }
      }
    }
    if (m.swing) {
      const g = m.swing;
      g.t = min(1, g.t + dt / 0.5);
      const t = g.t, u = 1 - t;
      p.x = u * u * g.from.x + 2 * u * t * g.mid.x + t * t * g.to.x;
      p.z = u * u * g.from.z + 2 * u * t * g.mid.z + t * t * g.to.z;
      p.heading = g.a + g.b * t;
      if (t === 1) m.swing = null;
    } else {
      if (!w?.high && side && up) {
        w = face(a, p.x + sx, p.feet, p.z + sz, f, 0.95);
        y = p.feet;
      }
      if (!w?.high || y < p.feet && !w.low && w.n < 2) {
        w = face(a, p.x, p.feet, p.z, f, 0.95);
        stuck = true;
        y = p.feet;
        if (!w) return p.launch("fall", 0, 0, 0, { cool: 0.4 });
        if (up < 0 && (m.end = (m.end ?? 0) + dt) > 0.25) return p.launch("fall", 0, 0, 0, { cool: 0.6 });
      }
      const ky = min(1, dt * 14), k = min(1, dt * 11), nx = p.x + (w.bx - p.x) * k, nz = p.z + (w.bz - p.z) * k, inside = a.body(p.x, p.z, p.feet, undefined, 0.12, 0.13);
      p.heading = f + turn(f, w.a) * ky;
      if (inside || !a.body(nx, nz, y, undefined, 0.12, 0.13)) {
        p.x = nx;
        p.z = nz;
        const g = a.floor(p.x, p.z, p.feet);
        if (up < 0 && g >= y - 0.02) {
          p.feet = max(y, min(g, p.feet));
          p.play([]);
          p.action = null;
          return;
        }
        p.feet = y;
      } else if (!inside && !a.body(p.x, p.z, y, undefined, 0.12, 0.13)) p.feet = y;
      if (inside && up <= 0 && (m.jam = (m.jam ?? 0) + dt) > 1.5) return p.launch("fall", 0, 0, 0, { cool: 0.6 });
      if (!inside) m.jam = 0;
    }
    m.stuck = stuck;
    if (w) m.on = w.s;
    const sea = p.sea;
    if (sea && !(m.lift > 0) && p.feet < sea.level - 1.15 && up <= 0 && p.deep(p.x, p.z)) return sea.enter(p, { vx: 0, vz: 0, vy: -0.4, soft: true });
    limbs(p, a, m, dt, stuck ? 0 : side, stuck ? 0 : up);
    m.edge = { x: p.x + sin(p.heading) * GAP, y: p.feet + 1.8, z: p.z + cos(p.heading) * GAP, limbs: m.limbs, dt };
    p.action = m;
    p.p = m.p = 0.5;
  },
  out(p, a, net) {
    const here = p.here();
    const moves = this.round(a, here, here.facing + PI) || net && this.round(a, here, here.facing);
    if (moves) p.play(moves);
    return !!moves;
  },
  under(p, a) {
    const here = p.here();
    if (p.sacred(p.x, p.z) || !heights(a, p.x, p.z, here.y + 1.2, here.y + 3).length) return null;
    for (const t of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const moves = this.round(a, here, here.facing + t * PI / 4);
      if (moves) return moves;
    }
    return null;
  },
  round(a, here, way) {
    const duck = (x, z, y, tall) => a.hits(x, z, y, 0.13, tall, undefined, 0.12);
    const back = { ...here, facing: way };
    for (let d = 0.04; d <= 2.6; d += 0.08) {
      const q = point(back, d);
      if (duck(q.x, q.z, here.y - 0.05, 1.45)) return null;
      const o = point(back, d - 0.12), hs = heights(a, o.x, o.z, here.y + HEIGHT - 0.5, here.y + 3);
      if (!hs.length || heights(a, q.x, q.z, here.y + 0.6, here.y + 3).length) continue;
      const l = ledge(a, { ...point(back, d + 0.24), y: hs[0] - 1.9, facing: way + PI }, 0.6, 1.2, 2.2);
      if (!l) continue;
      const edge = l.edge, land = a.floor(l.grip.x, l.grip.z, l.grip.y), grip = { ...l.grip, y: max(edge.y - 2, land), facing: here.facing + turn(here.facing, way + PI) }, via = { ...grip, y: max(land, min(here.y - 0.05, grip.y)) }, end = { ...l.to, facing: grip.facing };
      const leap = { ...move("leap", here, grip, { edge, via }), seconds: 0.45 + 0.25 * d };
      if ([0.2, 0.4, 0.6, 0.75, 0.9, 1].some(t => {
        const s = path(leap, t);
        return duck(s.x, s.z, s.y, t < 0.7 ? 1.45 : HEIGHT);
      })) continue;
      return [leap, move("catch", grip, grip, { edge }), move("hang", grip, grip, { edge }), move("pull", grip, end, { edge, via: { ...grip, y: edge.y + 0.04 }, over: l.over })];
    }
    return null;
  }
};
