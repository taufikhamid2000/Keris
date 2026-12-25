import { scale, ledge, wall, heights } from "./climb.js";
const { sin, cos, min, max, abs, hypot, atan2, ceil, PI } = Math;
export const R = 0.2, HEIGHT = 1.66, UP = 0.42;
const STEP = 0.18, EPS = 1e-5, LOW = 0.12, G = 11, FAR = 8;
const probes = [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]];

export const MOVES = {
  vault: { seconds: 0.46, touch: 0.18, release: 0.72 },
  climb: { seconds: 0.58, touch: 0.18, release: 0.78 },
  jump: { seconds: 0.36, touch: null, release: null },
  catch: { seconds: 0.14, touch: 0, release: 1 },
  hang: { seconds: 0.42, touch: 0, release: 1 },
  pull: { seconds: 0.84, touch: 0, release: 0.8 },
  leap: { seconds: 0.74, touch: null, release: null },
  fall: { seconds: 0.64, touch: null, release: null },
  land: { seconds: 0.18, touch: null, release: null },
  roll: { seconds: 0.46, touch: null, release: null },
  scale: { seconds: 1, touch: 0, release: 1 }
};

export const mix = (a, b, p) => a + (b - a) * p;
export const point = (a, d, y = a.y) => ({ x: a.x + sin(a.facing) * d, y, z: a.z + cos(a.facing) * d, facing: a.facing });
export const move = (name, from, to = from, extra) => ({ name, from, to, seconds: MOVES[name].seconds, ...extra });

export function path(move, p) {
  const { name, from, to, via, over } = move;
  if (p <= 0) return { ...from };
  if (p >= 1) return { ...to };
  let a = from, b = to, t = p, arc = move.arc || 0;
  if (name === "vault") {
    if (p < via.p) {
      b = via;
      t = p / via.p;
    } else if (p < over.p) {
      a = via;
      b = over;
      t = (p - via.p) / (over.p - via.p);
      arc = 0.09;
    } else {
      a = over;
      t = (p - over.p) / (1 - over.p);
    }
  } else if (name === "climb" || name === "pull") {
    if (p < 0.62) {
      b = via;
      t = p / 0.62;
    } else {
      a = via;
      t = (p - 0.62) / 0.38;
      arc = 0.08;
    }
  } else if (name === "fall" && via) {
    if (p < 0.3) {
      b = via;
      t = p / 0.3;
    } else {
      a = via;
      t = ((p - 0.3) / 0.7) ** 2;
    }
  } else if (name === "leap" && via) {
    if (p < 0.7) {
      b = via;
      t = p / 0.7;
    } else {
      a = via;
      t = (p - 0.7) / 0.3;
    }
  } else if (name === "fall") t *= t;
  const facing = name === "fall" || name === "leap" ? mix(from.facing, to.facing, min(1, p * 2)) : from.facing;
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) + 4 * arc * t * (1 - t), z: mix(a.z, b.z, t), facing };
}

export function span(s, from, margin = 0) {
  const dx = sin(from.facing), dz = cos(from.facing);
  const x = from.x - s.x, z = from.z - s.z;
  if (s.r != null) {
    const d = -x * dx - z * dz, h = (s.r + margin) ** 2 - (x * dz - z * dx) ** 2;
    return h < 0 ? null : [d - Math.sqrt(h), d + Math.sqrt(h)];
  }
  let lo = -Infinity, hi = Infinity;
  function cut(u, v, left, right) {
    if (abs(v) < EPS) return u >= left - margin && u <= right + margin;
    const a = (left - margin - u) / v, b = (right + margin - u) / v;
    lo = max(lo, min(a, b));
    hi = min(hi, max(a, b));
    return lo <= hi;
  }
  if (s.x0 != null) return cut(from.x, dx, s.x0, s.x1) && cut(from.z, dz, s.z0, s.z1) ? [lo, hi] : null;
  const c = cos(s.a), b = sin(s.a);
  return cut(x * c - z * b, dx * c - dz * b, -s.hx, s.hx) &&
    cut(x * b + z * c, dx * b + dz * c, -s.hz, s.hz) ? [lo, hi] : null;
}

export function gap(s, x, z, push) {
  if (s.x0 != null) return max(s.x0 - x, x - s.x1, s.z0 - z, z - s.z1);
  const dx = x - s.x, dz = z - s.z;
  let nx = dx, nz = dz, d;
  if (s.r != null) {
    d = hypot(dx, dz) - s.r;
  } else {
    const c = cos(s.a), b = sin(s.a), u = dx * c - dz * b, v = dx * b + dz * c;
    const du = abs(u) - s.hx, dv = abs(v) - s.hz;
    if (max(du, dv) <= 0) return max(du, dv);
    const a = Math.sign(u) * max(0, du), h = Math.sign(v) * max(0, dv);
    nx = a * c + h * b;
    nz = -a * b + h * c;
    d = hypot(a, h);
  }
  if (push && d < R - EPS) {
    const scale = (R - d) / (hypot(nx, nz) || 1);
    push.x += nx * scale;
    push.z += nz * scale;
  }
  return d;
}

const spot = (s, y) => s.lean ? s.lean(y) : s;
const free = (s) => !s.person && !s.slick && !s.closed;

export class Motion {
  constructor(world) {
    this.w = world;
    for (const s of world.boxes) if (s.y0 <= -3 && s.y1 >= 4 && min(s.hx, s.hz) < 0.17) s.slick = true;
    this.solids = [...world.circles, ...world.boxes];
    this.tops = this.solids.filter(s => !s.person && !s.closed && (s.r != null ? s.r >= 0.3 : min(s.hx, s.hz) >= 0.18));
    this.flat = new Set(this.tops);
    this.hull = world.hull;
    this.nets = world.nets ?? [];
    this.moves = [];
    this.elapsed = 0;
    this.buffer = 0;
    this.x = 0;
    this.z = 5.2;
    this.feet = this.floor(this.x, this.z, 0);
    this.heading = PI;
    this.speeds = [0, 0];
    this.safe = this.here();
  }
  roof(x, z, y = this.feet + STEP, closed = true) {
    let f = -Infinity;
    for (const s of this.w.roofs) {
      if (s.closed && !closed || gap(s, x, z) > 0) continue;
      const h = s.h(x, z);
      if (h <= y && h > f) f = h;
    }
    return f;
  }
  pokes(s, roof) {
    return s.y0 < roof && s.y1 >= roof && s.y1 < roof + 1.8;
  }
  floor(x, z, y = this.feet) {
    const limit = y + STEP;
    let f = this.roof(x, z, limit, false);
    for (const s of this.w.floors) {
      if (gap(s, x, z) > 0) continue;
      const h = s.at ? s.at(x, z) : s.y;
      if (h <= limit && h > f) f = h;
    }
    for (const s of this.tops) if (s.y1 <= limit && s.y1 > f && gap(s, x, z) <= 0 && !this.pokes(s, this.roof(x, z, s.y1))) f = s.y1;
    return f;
  }
  footing(x, z, y) {
    return Number.isFinite(y) && probes.every(([a, b]) => abs(this.floor(x + a, z + b, y) - y) <= STEP);
  }
  hits(x, z, y = this.feet, r = R, height = HEIGHT, push, low = EPS, step = low) {
    const roof = this.roof(x, z, y + 0.02);
    for (const s of this.w.roofs) {
      if (gap(s, x, z) >= r - EPS) continue;
      const h = s.h(max(s.x0, min(s.x1, x)), max(s.z0, min(s.z1, z)));
      if (y < h - max(EPS, low) && y + height > h - 0.16) return true;
    }
    for (const s of this.solids) {
      if (s.y0 >= y + height || s.y1 <= y + (step > low && this.flat.has(s) ? step : low) || this.pokes(s, roof)) continue;
      if (gap(s, x, z, push) < r - EPS) return true;
    }
    return this.hull ? this.hull.hit(x, z, y + max(0.25, low), r, max(0.05, height - max(0.25, low)), push) : false;
  }
  sheet(x, z, y) {
    return this.w.floors.some(f => {
      if (gap(f, x, z) > 0) return false;
      const h = f.at ? f.at(x, z) : f.y;
      return h > y + UP + 0.03 && h < y + HEIGHT + 0.12;
    });
  }
  body(x, z, y, push, step = LOW, r = R) {
    return this.hits(x, z, y, r, HEIGHT, push, LOW, step) || this.sheet(x, z, y);
  }
  clear(x, y, z) {
    return y >= 0.2 && !this.hits(x, z, y - 0.13, 0.13, 0.26);
  }
  push(x, z) {
    const q = { x, z };
    for (let i = 0; i < 8; i++) {
      const y = this.floor(q.x, q.z);
      if (abs(y - this.feet) > STEP) return null;
      if (!this.hits(q.x, q.z, y, R, HEIGHT, q)) return this.footing(q.x, q.z, y) ? { ...q, y } : null;
    }
    return null;
  }
  here() {
    return { x: this.x, y: this.feet, z: this.z, facing: this.heading };
  }
  start(...moves) {
    const end = moves.at(-1).to;
    if (!this.footing(end.x, end.z, end.y) || abs(this.floor(end.x, end.z, end.y) - end.y) > EPS) return false;
    for (const m of moves) {
      const n = m.from === m.to ? 1 : 32;
      for (let i = 0; i <= n; i++) {
        const { x, y, z } = path(m, i / n);
        if (this.hits(x, z, y, R, HEIGHT, undefined, 0.06) || this.w.floors.some(f => gap(f, x, z) <= 0 && (f.at ? f.at(x, z) : f.y) > y + 0.06 && (f.at ? f.at(x, z) : f.y) < y + HEIGHT)) return false;
        if (m.name === "roll" && (!this.footing(x, z, y) || abs(this.floor(x, z, y) - y) > EPS)) return false;
      }
    }
    this.play(moves);
    return true;
  }
  play(moves) {
    this.moves = moves;
    this.elapsed = 0;
  }
  around(dt) {
    const a = this.area ??= Object.create(this, Object.fromEntries(["solids", "tops", "w", "hull", "nets"].map(k => [k, { value: null, writable: true }])));
    this.stale = (this.stale ?? 0) - dt;
    if (this.stale > 0 && hypot(this.x - a.cx, this.z - a.cz) < 1.5) return a;
    this.stale = 0.2;
    a.cx = this.x;
    a.cz = this.z;
    const close = s => s.x0 != null ? gap(s, a.cx, a.cz) < FAR : hypot(s.x - a.cx, s.z - a.cz) < FAR + (s.r ?? s.hx + s.hz);
    a.solids = this.solids.filter(close);
    a.tops = this.tops.filter(close);
    a.nets = this.nets.filter(close);
    a.w = { floors: this.w.floors.filter(close), roofs: this.w.roofs.filter(close) };
    a.hull = this.hull;
    return a;
  }
  sacred(x, z) {
    return !!this.w.sanctuary?.some(s => gap(s, x, z) <= 0);
  }
  deep(x, z) {
    return !!this.sea?.open(x, z);
  }
  fit(a, x, z, base) {
    const q = { x, z };
    for (let i = 0; i < 10; i++) {
      const f = a.floor(q.x, q.z, base + UP - STEP), y = f < base - UP ? base : f, was = { ...q };
      if (!a.body(q.x, q.z, y, q, UP)) return { ...q, y: f };
      if (hypot(q.x - was.x, q.z - was.z) < 1e-4) return null;
      if (hypot(q.x - x, q.z - z) > 0.4) return null;
    }
    return null;
  }
  escape(a, y) {
    for (let d = 0.1; d <= 2; d += 0.1) for (let i = 0; i < 12; i++) {
      const x = this.x + sin(i * PI / 6) * d, z = this.z + cos(i * PI / 6) * d;
      if (!a.body(x, z, y, undefined, UP)) return { x, z };
    }
    return null;
  }
  lip(from, a = this.area ?? this) {
    for (let d = 0; d < 1.3; d += 0.05) {
      const p = point(from, d);
      if (a.floor(p.x, p.z, from.y + 0.1) < from.y - UP) return d;
    }
    return 9;
  }
  launch(name, vx, vz, vy, extra) {
    this.play([{ name, live: "fly", vx, vz, vy, t: 0, high: this.feet, top: max(2.6, hypot(vx, vz)), p: 0, rest: 0, cool: 0, ...extra }]);
    this.forecast(this.moves[0]);
  }
  forecast(m) {
    const a = this.around(0);
    const [vx, vz] = m.aim ?? [m.vx, m.vz];
    let { x, z, feet: y } = this, vy = m.vy, t = 0;
    m.wet = false;
    while (t < 4) {
      t += 0.05;
      vy -= G * 0.05;
      const f = a.floor(x += vx * 0.05, z += vz * 0.05, y - STEP + LOW);
      y += vy * 0.05;
      if (y < this.sea?.level && f < this.sea.level - 0.6) {
        m.wet = true;
        break;
      }
      if (vy < 0 && f >= y) break;
    }
    m.left = t;
    m.ask = 0.15;
  }
  jump(run, speed) {
    const h = this.heading;
    this.launch(run ? "leap" : "jump", sin(h) * speed, cos(h) * speed, run ? 4.5 : 3.7, { leapt: true });
  }
  hangDown(a) {
    const from = this.here(), d = this.lip(from, a);
    if (d > 0.9) return false;
    const below = point(from, d + 0.3), drop = from.y - a.floor(below.x, below.z, from.y);
    if (drop < 2.2) {
      this.launch("fall", sin(this.heading) * 1.8, cos(this.heading) * 1.8, 0.8);
      return true;
    }
    const facing = from.facing + PI, edge = point(from, d), grip = { ...point(from, d + 0.3), y: edge.y - 2, facing }, via = point(from, d + 0.28, edge.y + 0.04);
    if (a.body(grip.x, grip.z, grip.y) || a.body(via.x, via.z, via.y)) {
      this.launch("fall", sin(this.heading) * 1.8, cos(this.heading) * 1.8, 0.8);
      return true;
    }
    this.play([move("fall", from, grip, { via, edge }), move("catch", grip, grip, { edge }), { name: "hang", live: "hang", edge, grip, p: 0 }]);
    return true;
  }
  vault(a, from, speed) {
    for (const s of a.solids) {
      if (!free(s) || s.y1 - from.y < UP || s.y1 - from.y > 1.12 || s.y0 > from.y + 0.7) continue;
      const near = span(s, from), ray = near && span(s, from, R + 0.01);
      if (!ray || near[0] < 0 || near[0] > 1.05 || near[1] - near[0] > 0.9) continue;
      const [enter, leave] = ray, d = leave + 0.32, to = point(from, d), y = a.floor(to.x, to.z, from.y);
      to.y = abs(y - from.y) <= STEP ? y : s.y1 - 0.3;
      if (this.holy(a, from, s.y1, y)) continue;
      const via = point(from, max(0, enter), s.y1 + 0.02), over = point(from, leave, via.y);
      via.p = max(0.3, enter / d);
      over.p = max(via.p + 0.2, leave / d);
      const m = move("vault", from, to, { edge: { ...point(from, near[0]), y: s.y1 }, via, over, seconds: max(0.4, d / speed) });
      let ok = true;
      for (let i = 1; ok && i <= 16; i++) {
        const q = path(m, i / 16);
        ok = !a.body(q.x, q.z, q.y, undefined, UP);
      }
      if (!ok) continue;
      this.play([m]);
      return true;
    }
    return false;
  }
  holy(a, from, h, beyond) {
    return this.sacred(from.x, from.z) && (h - from.y > 1.4 || beyond < from.y - 1.2);
  }
  mount(a, l) {
    const from = this.here(), { edge, grip, to, over } = l, h = edge.y, rise = h - from.y;
    const via = { ...l.via, facing: grip.facing }, end = { ...to, facing: grip.facing }, at = { ...from, facing: grip.facing };
    const extra = { edge, via, over };
    if (over) {
      const w = wall(a, grip.x, h + 1.2, grip.z, grip.facing, 1), d = w && a.nets.includes(w.s) ? w.d - 0.3 : -1, q = d > 0 && point(grip, d, h + 0.02);
      if (q && !a.body(q.x, q.z, q.y, undefined, LOW, 0.14)) Object.assign(extra, { net: true }), Object.assign(end, q);
    }
    if (rise <= 1.4) {
      this.play([move("climb", at, end, extra)]);
      return true;
    }
    const low = { ...grip, y: rise > 2 ? h - 2 : from.y };
    const reach = hypot(low.x - from.x, low.z - from.z, low.y - from.y);
    if (rise > 2 && !this.moves[0]?.live) this.play([move("jump", at, low, { edge, arc: 0.1 }), move("catch", low, low, { edge }), move("pull", low, end, extra)]);
    else if (reach > 0.05) this.play([{ ...move("catch", at, low, { edge }), seconds: 0.14 + 0.12 * reach }, move("pull", low, end, extra)]);
    else this.play([move("pull", low, end, extra)]);
    return true;
  }
  up(a, run, speed) {
    const from = this.here();
    if (run && this.vault(a, from, speed)) return true;
    const net = wall(a, from.x, from.y + 1.6, from.z, from.facing, 0.95);
    if (net && a.nets.includes(net.s) && scale.start(this, a, 0.3)) return true;
    const l = ledge(a, from, 1.05, UP, 2.5);
    if (l && !this.holy(a, from, l.edge.y, l.under)) return this.mount(a, l);
    if (scale.start(this, a, 0.3)) return true;
    const under = scale.under(this, a);
    if (under) return this.play(under) ?? true;
    if (run) {
      const d = this.lip(from, a);
      const out = point(from, d + 0.15);
      if (d > 0.12 && d < min(1.1, 0.24 * speed) && !a.body(out.x, out.z, from.y)) {
        this.buffer = d / speed + 0.08;
        this.brink = true;
        return false;
      }
    }
    this.jump(run, speed);
    return true;
  }
  advance(dt, dx, dz, run, press) {
    const x = this.x, z = this.z, speed = dt ? hypot(dx, dz) / dt : 0;
    run = run && speed > 0;
    if (press) {
      this.input = press;
      this.buffer = 0.15;
      this.brink = false;
    }
    if (dt <= 0) return 0;
    const a = this.around(dt), first = this.moves[0];
    if (first?.live) {
      if (first.live === "fly") this.fly(a, first, dt, dx, dz, run);
      else if (first.live === "scale") scale.step(this, a, first, dt, dx, dz, run);
      else this.dangle(a, first, dt);
      if (this.input && (this.buffer -= dt) <= 0) this.input = null;
      return this.gone(x, z, dt);
    }
    if (!first || first.name === "land") {
      if (speed) this.heading = atan2(dx, dz);
      if (this.input === "down" && this.hangDown(a)) this.input = null;
      else if (this.input === "up" && !this.brink && this.up(a, run, speed)) this.input = null;
      if (this.input && (this.buffer -= dt) <= 0) this.input = null;
      if (!this.moves[0]?.live && (!this.moves[0] || this.moves[0].name === "land")) this.go(a, dt, dx, dz, run, speed);
    }
    this.action = this.moves[0];
    if (this.action?.live) this.p = this.action.p;
    else if (this.action) {
      this.elapsed += dt;
      this.p = min(1, this.elapsed / this.action.seconds);
      if (this.action.name === "land") this.action.from = this.action.to = this.here();
      const pos = path(this.action, this.p);
      this.x = pos.x;
      this.z = pos.z;
      this.feet = pos.y;
      this.heading = pos.facing;
      if (this.p === 1) {
        this.elapsed -= this.action.seconds;
        const done = this.moves.shift();
        if (done.net && scale.start(this, a, 0)) this.action = this.moves[0];
        else if (done.over || done.name === "vault") {
          const d = done.name === "vault" ? hypot(done.to.x - done.from.x, done.to.z - done.from.z) / done.seconds : 1.3;
          if (!this.moves.length && a.floor(this.x, this.z, this.feet) < this.feet - STEP) this.launch("fall", sin(this.heading) * d, cos(this.heading) * d, 0, { cool: 0.5 });
        }
      }
    }
    return this.gone(x, z, dt);
  }
  gone(x, z, dt) {
    this.speeds = [(this.x - x) / dt, (this.z - z) / dt];
    return hypot(this.x - x, this.z - z);
  }
  go(a, dt, dx, dz, run, speed) {
    let base = a.floor(this.x, this.z, this.feet + UP - STEP);
    if (!(base >= this.feet - UP)) return this.launch("fall", ...this.speeds.map(v => max(-6.5, min(6.5, v))), 0);
    if (a.body(this.x, this.z, base, undefined, UP)) {
      const q = this.fit(a, this.x, this.z, base) ?? this.escape(a, base);
      if (q) {
        const d = hypot(q.x - this.x, q.z - this.z), k = min(1, 2.5 * dt / (d || 1));
        this.x += (q.x - this.x) * k;
        this.z += (q.z - this.z) * k;
        return;
      }
    } else if (!this.moves[0]) this.safe = this.here();
    const n = ceil(hypot(dx, dz) / 0.08);
    for (let i = 0; i < n; i++) {
      const x = this.x + dx / n, z = this.z + dz / n;
      const q = this.fit(a, x, z, base) || (dx && this.fit(a, x, this.z, base)) || (dz && this.fit(a, this.x, z, base));
      if (!q) break;
      this.x = q.x;
      this.z = q.z;
      if (q.y < base - UP) {
        if (this.input === "up") {
          this.input = null;
          this.jump(run, speed);
        } else this.launch("fall", dx / dt, dz / dt, 0);
        return;
      }
      base = q.y;
    }
    const d = base - this.feet, v = dt * (d > 0 ? 3 + speed * 0.9 : 3.4 + speed);
    this.feet += abs(d) < 0.02 ? d : max(-v, min(v, d));
  }
  fly(a, m, dt, dx, dz, run) {
    const want = hypot(dx, dz) / dt;
    m.t += dt;
    m.cool -= dt;
    this.heading += atan2(sin((m.back ?? this.heading) - this.heading), cos((m.back ?? this.heading) - this.heading)) * min(1, dt * 12);
    m.aim = want ? [dx / dt, dz / dt] : null;
    if (want) {
      const cap = max(m.top, want), ax = dx / dt - m.vx, az = dz / dt - m.vz, l = hypot(ax, az) || 1, k = min(1, 9 * dt / l);
      m.vx += ax * k;
      m.vz += az * k;
      const v = hypot(m.vx, m.vz);
      if (v > cap) m.vx *= cap / v, m.vz *= cap / v;
      if (m.t > 0.15 && !m.back) {
        const h = atan2(dx, dz);
        this.heading += atan2(sin(h - this.heading), cos(h - this.heading)) * min(1, dt * 5);
      }
    }
    if (this.input === "up" && (m.rest > 0.15 || !m.leapt && m.t < 0.14)) {
      this.input = null;
      return this.jump(run, want);
    }
    const toward = want && m.cool <= 0 ? { ...this.here(), facing: atan2(dx, dz) } : null;
    if (toward && m.t > 0.08) {
      if (m.t > 0.12 && a.nets.length && [0.3, 0.55].some(d => {
        const w = wall(a, this.x, this.feet + 1.5, this.z, toward.facing, d);
        return w && a.nets.includes(w.s);
      }) && scale.start(this, a, 0, toward.facing)) return;
      const l = ledge(a, toward, 0.6 + 0.03 * hypot(m.vx, m.vz), m.vy < 0 ? 0.35 : 1.2, 2.25);
      if (l && !(l.edge.y > m.high + 2.6) && !this.holy(a, { ...toward, y: min(toward.y, m.high) }, l.edge.y, l.under)) return this.mount(a, l);
    }
    const n = max(1, ceil(max(hypot(m.vx, m.vz), abs(m.vy)) * dt / 0.08)), h = dt / n;
    for (let i = 0; i < n; i++) {
      m.vy = max(-24, m.vy - G * h);
      const x = this.x + m.vx * h, z = this.z + m.vz * h;
      if (x !== this.x || z !== this.z) {
        const q = this.glide(a, x, z);
        if (hypot(q.x - x, q.z - z) > 0.004) {
          if (toward && m.t > 0.1 && scale.start(this, a, 0, toward.facing)) return;
          const k = 1 / h, vx = (q.x - this.x) * k, vz = (q.z - this.z) * k, v = hypot(vx, vz), top = hypot(m.vx, m.vz);
          m.vx = v > top ? vx * top / v : vx;
          m.vz = v > top ? vz * top / v : vz;
        }
        this.x = q.x;
        this.z = q.z;
      }
      const y = this.feet + m.vy * h;
      if (m.vy > 0) {
        const q = { x: this.x, z: this.z };
        let free = false;
        for (let k = 0; k < 4 && !free && hypot(q.x - this.x, q.z - this.z) < 0.1; k++) free = !a.body(q.x, q.z, y, q);
        if (free) Object.assign(this, { x: q.x, z: q.z, feet: y });
        else if (a.body(this.x, this.z, this.feet)) this.feet = y;
        else m.vy = 0;
        m.high = max(m.high, this.feet);
        continue;
      }
      const f = a.floor(this.x, this.z, this.feet - STEP + LOW), sea = this.sea;
      if (sea && y < sea.level - 0.1 && f < sea.level - 0.8) {
        this.feet = y;
        return sea.enter(this, m);
      }
      if (f >= y) return this.meet(a, m, f, want);
      if (a.body(this.x, this.z, y) && !a.body(this.x, this.z, this.feet)) {
        m.rest += h;
        m.vy = 0;
        let out = null;
        for (let d = 0.08; !out && d < 0.7; d += 0.08) for (let k = 0; k < 12 && !out; k++) {
          const t = this.heading + (k % 2 ? 1 : -1) * ceil(k / 2) * PI / 6, qx = this.x + sin(t) * d, qz = this.z + cos(t) * d;
          if (!a.body(qx, qz, y - 0.1) && !a.body(qx, qz, this.feet)) out = [sin(t), cos(t)];
        }
        if (out) {
          this.x += out[0] * 2.4 * h;
          this.z += out[1] * 2.4 * h;
          m.vx = out[0];
          m.vz = out[1];
        } else if (m.rest > 1) {
          const q = this.escape(a, y - 0.1) ?? this.safe;
          this.x = q.x;
          this.z = q.z;
        }
        continue;
      }
      this.feet = y;
      if (y < -9) {
        Object.assign(this, { x: this.safe.x, z: this.safe.z, feet: this.safe.y });
        return this.play([]);
      }
    }
    if ((m.ask -= dt) < 0) this.forecast(m);
    else m.left -= dt;
    this.action = m;
    const long = m.t + max(0, m.left);
    if (m.wet && m.high - this.sea.level > 2.4 && (m.diving || m.left > 0.25)) {
      m.diving = true;
      m.p = max(m.p, min(1, m.t / long));
      m.edge = { x: this.x, y: -99, z: this.z, plunge: min(1, (m.lead = (m.lead ?? 0) + dt) / min(0.75, 0.8 * (m.whole ??= max(0.4, m.left)))), dt };
      this.p = m.p;
      return;
    }
    m.edge = undefined;
    if (long > 1 && m.name !== "fall" && m.t > 0.55) {
      m.name = "fall";
      m.p = 0.3;
    }
    const p = m.name === "fall" ? m.left > 0.25 ? min(0.7, m.p + dt * 1.2) : 1 - 0.3 * max(0, m.left) / 0.25 : m.t / max(0.4, min(long, 1));
    m.p = this.p = min(1, max(m.p, p));
  }
  glide(a, x, z) {
    const q = { x, z };
    if (!a.body(x, z, this.feet, q)) return { x, z };
    if (a.body(this.x, this.z, this.feet)) {
      const e = { x: this.x, z: this.z };
      for (let i = 0; i < 6 && a.body(e.x, e.z, this.feet, e); i++);
      const d = hypot(e.x - this.x, e.z - this.z);
      if (d > 0.4) return { x: this.x, z: this.z };
      return d ? e : { x, z };
    }
    for (let i = 0; i < 8; i++) {
      if (hypot(q.x - this.x, q.z - this.z) > 0.2) break;
      const was = { ...q };
      if (!a.body(was.x, was.z, this.feet, q)) return was;
      if (was.x === q.x && was.z === q.z) break;
    }
    if (!a.body(x, this.z, this.feet)) return { x, z: this.z };
    if (!a.body(this.x, z, this.feet)) return { x: this.x, z };
    return { x: this.x, z: this.z };
  }
  meet(a, m, f, want) {
    this.feet = f;
    const fell = m.high - f, sea = this.sea, to = this.here();
    if (sea && f < sea.level - 0.12) sea.splash(this, fell);
    this.speeds = [m.vx, m.vz];
    if (fell > 2.2 && want > 1.5) {
      const end = point(to, max(1, min(1.8, want * 0.4)));
      end.y = a.floor(end.x, end.z, f + 0.2);
      const roll = move("roll", to, end);
      if (abs(end.y - f) < 0.3 && [0.25, 0.5, 0.75, 1].every(p => {
        const q = path(roll, p);
        return !a.body(q.x, q.z, q.y, undefined, UP) && abs(a.floor(q.x, q.z, q.y) - q.y) < 0.15;
      })) return this.settle(roll);
    }
    this.settle({ ...move("land", to), seconds: fell > 4 ? 0.42 : fell > 1.2 ? 0.26 : 0.16 });
  }
  settle(m) {
    this.play([m]);
    this.action = m;
    this.p = 0;
  }
  dangle(a, m, dt) {
    this.action = m;
    m.p = this.p = min(1, m.p + dt / MOVES.hang.seconds);
    if (!this.input) return;
    const press = this.input, from = this.here();
    this.input = null;
    const l = press === "up" && ledge(a, from, 0.8, 1.5, 2.2);
    if (l) this.mount(a, l);
    else if (press === "down") this.launch("fall", 0, 0, 0, { cool: 0.5 });
  }
}
export { wall, ledge, heights, spot, free };
