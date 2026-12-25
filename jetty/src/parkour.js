const { sin, cos, min, max, abs, hypot } = Math;
const R = 0.2, HEIGHT = 1.66, STEP = 0.18, EPS = 1e-5;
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
  roll: { seconds: 0.46, touch: null, release: null }
};

const mix = (a, b, p) => a + (b - a) * p;
const point = (a, d, y = a.y) => ({ x: a.x + sin(a.facing) * d, y, z: a.z + cos(a.facing) * d, facing: a.facing });
const move = (name, from, to = from, extra) => ({ name, from, to, seconds: MOVES[name].seconds, ...extra });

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
  } else if (name === "fall") t *= t;
  const facing = name === "fall" ? mix(from.facing, to.facing, min(1, p * 2)) : from.facing;
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) + 4 * arc * t * (1 - t), z: mix(a.z, b.z, t), facing };
}

function span(s, from, margin = 0) {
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

function gap(s, x, z, push) {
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

export class Motion {
  constructor(world) {
    this.w = world;
    this.solids = [...world.circles, ...world.boxes];
    this.tops = this.solids.filter(s => !s.person && (s.r != null ? s.r >= 0.3 : min(s.hx, s.hz) >= 0.18));
    this.surfaces = [...this.tops, ...world.roofs, ...world.floors];
    this.moves = [];
    this.elapsed = 0;
    this.buffer = 0;
    this.x = 0;
    this.z = 5.2;
    this.feet = this.floor(this.x, this.z, 0);
    this.heading = Math.PI;
  }
  roof(x, z) {
    return this.w.roofs.find(s => gap(s, x, z) <= 0)?.h(x) ?? Infinity;
  }
  floor(x, z, y = this.feet) {
    const roof = this.roof(x, z), limit = y + STEP;
    let f = roof <= limit ? roof : -Infinity;
    for (const s of this.w.floors) {
      const h = s.at ? s.at(x, z) : s.y;
      if (h <= limit && h > f && gap(s, x, z) <= 0) f = h;
    }
    for (const s of this.tops) if (s.y1 <= limit && s.y1 < roof && s.y1 > f && gap(s, x, z) <= 0) f = s.y1;
    return f;
  }
  footing(x, z, y) {
    return Number.isFinite(y) && probes.every(([a, b]) => abs(this.floor(x + a, z + b, y) - y) <= STEP);
  }
  hits(x, z, y = this.feet, r = R, height = HEIGHT, push) {
    const roof = this.roof(x, z);
    for (const s of this.w.roofs) {
      if (gap(s, x, z) >= r - EPS) continue;
      const h = s.h(max(s.x0, min(s.x1, x)));
      if (y < h - EPS && y + height > h - 0.16) return true;
    }
    for (const s of this.solids) {
      if (s.y0 >= y + height || s.y1 <= y + EPS || (s.y0 < roof && y >= roof - EPS)) continue;
      if (gap(s, x, z, push) < r - EPS) return true;
    }
    return false;
  }
  clear(x, y, z) {
    return y >= 0.2 && !this.hits(x, z, y - 0.13, 0.13, 0.26);
  }
  push(x, z) {
    const q = { x, z };
    for (let i = 0; i < 4; i++) {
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
    const end = moves.at(-1).to, runUp = moves[0].runUp;
    if (!this.footing(end.x, end.z, end.y) || abs(this.floor(end.x, end.z, end.y) - end.y) > EPS) return false;
    for (const m of runUp ? [runUp, ...moves] : moves) {
      const n = m.from === m.to ? 1 : 96;
      for (let i = 0; i <= n; i++) {
        const { x, y, z } = path(m, i / n);
        if (y <= -1.45 || this.hits(x, z, y) || this.w.floors.some(f => (f.at ? f.at(x, z) : f.y) > y + EPS && gap(f, x, z) <= 0)) return false;
        if ((m === runUp || m.name === "roll") && (!this.footing(x, z, y) || abs(this.floor(x, z, y) - y) > EPS)) return false;
      }
    }
    this.moves = moves;
    this.elapsed = runUp ? -runUp.seconds : 0;
    return true;
  }
  lip(from) {
    let d = 0;
    for (const s of this.surfaces) {
      if (gap(s, from.x, from.z) > 0 || abs((s.h?.(from.x) ?? s.y1 ?? s.y) - from.y) > EPS) continue;
      d = max(d, span(s, from)[1]);
    }
    return d;
  }
  drop(run, hanging = false) {
    const from = this.here(), d = hanging ? 0 : this.lip(from);
    if (d > 0.7) return false;
    const handhold = !hanging && this.tops.some(s => s.handhold && s.y1 === from.y && gap(s, from.x, from.z) <= 0);
    const to = point(from, hanging ? 0 : d + (handhold ? 0.3 : 0.32));
    to.y = this.floor(to.x, to.z, from.y);
    const height = from.y - to.y;
    if (height <= (hanging ? EPS : STEP) || height - (handhold ? 2 : 0) > 3.2) return false;
    const edge = point(from, d), high = max(from.y, this.floor(edge.x, edge.z, from.y + 0.3));
    const via = hanging ? null : point(from, d + 0.25, high + 0.04);
    let descent;
    if (height > 3.2) {
      const grip = { ...to, y: edge.y - 2, facing: from.facing + Math.PI };
      descent = [move("fall", from, grip, { via, edge }), move("catch", grip, grip, { edge }),
        move("hang", grip, grip, { edge }), move("fall", grip, to)];
    } else descent = [move("fall", from, to, { via })];
    if (!run) return this.start(...descent, move("land", to));
    return this.start(...descent, move("roll", to, point(to, 1))) || this.start(...descent, move("roll", to));
  }
  vault(from, s, edge, speed) {
    const [enter, leave] = span(s, from, R + 0.01);
    const d = leave + 0.32, to = point(from, d);
    to.y = this.floor(to.x, to.z, from.y);
    if (abs(to.y - from.y) > STEP) return false;
    const via = point(from, max(0, enter), edge.y + 0.02), over = point(from, leave, via.y);
    via.p = max(0.12, enter / d);
    over.p = leave / d;
    return this.start(move("vault", from, to, { edge, via, over, seconds: d / speed }));
  }
  hop(from, speed) {
    const to = point(from, speed * MOVES.jump.seconds);
    const roof = this.w.roofs.find(r => gap(r, from.x, from.z) <= 0 && abs(r.h(from.x) - from.y) < EPS);
    if (roof && gap(roof, to.x, to.z) <= 0) {
      to.y = roof.h(to.x);
    } else {
      to.y = this.floor(to.x, to.z, from.y);
      if (abs(to.y - from.y) > STEP) return false;
    }
    return this.start(move("jump", from, to, { arc: 0.25 }));
  }
  up(run, speed) {
    const from = this.here(), lip = this.lip(from), beyond = point(from, lip + 0.08);
    const jumping = run && lip <= 1 + EPS && this.floor(beyond.x, beyond.z) < from.y - STEP;
    const stride = jumping ? max(0, lip - 0.17) : 0;
    const takeoff = point(from, stride);
    if (stride && this.roof(from.x, from.z) === from.y) takeoff.y = this.roof(takeoff.x, takeoff.z);
    const runUp = stride ? { from, to: takeoff, seconds: stride / speed } : undefined;
    const targets = [];
    let approaching = false;
    for (const s of this.surfaces) {
      const ray = span(s, from);
      if (!ray || ray[0] < 0) continue;
      const [d, end] = ray, { x, z } = point(from, d);
      const leap = jumping && d > lip + 0.1 && d - lip <= 3.2;
      const y = s.h?.(x) ?? s.y1 ?? s.y, rise = y - (leap ? takeoff.y : from.y);
      if (rise > 2.5 || (leap ? rise < -3.2 : s.y != null || rise < 0.4)) continue;
      if (!leap && d > 1.05) {
        if (d <= 1.05 + speed * this.buffer) approaching = true;
        continue;
      }
      targets.push({ s, d, end, edge: { x, y, z }, rise, leap });
    }
    if (!targets.length) return !approaching && this.hop(from, speed);
    targets.sort((a, b) => (a.rise < -STEP) - (b.rise < -STEP) || a.d - b.d);
    for (const { s, d, end, edge, rise, leap } of targets) {
      if (!leap && run && rise <= 1.1 && end - d <= 0.9 + EPS && this.vault(from, s, edge, speed)) return true;
      const room = span(s, from, -0.16);
      if (!room) continue;
      const to = point(from, min(room[0] + 0.04, room[1]), edge.y);
      if (s.h) to.y = s.h(to.x);
      if (leap && rise <= 0.7 && to.y - takeoff.y <= 0.7 && hypot(to.x - takeoff.x, to.z - takeoff.z) <= 3.2) {
        if (this.start(move("leap", takeoff, to, { runUp, arc: 0.76 }), move("land", to))) return true;
      }
      const grip = point(from, span(s, from, 0.3)[0], edge.y - 2);
      const via = { ...grip, y: max(edge.y, to.y) + 0.04 };
      if (leap || rise > 2) {
        const jump = leap ? move("leap", takeoff, grip, { edge, runUp, arc: 0.9 }) : move("jump", from, grip, { edge, arc: 0.1 });
        if (this.start(jump, move("catch", grip, grip, { edge }), move("hang", grip, grip, { edge }), move("pull", grip, to, { edge, via }))) return true;
      } else {
        if (this.start(move(rise <= 1.4 ? "climb" : "pull", from, to, { edge, via }))) return true;
      }
    }
    return false;
  }
  advance(dt, dx, dz, run, press) {
    const x = this.x, z = this.z, speed = dt ? hypot(dx, dz) / dt : 0;
    run = run && speed > 0;
    if (press) {
      this.input = press;
      this.buffer = 0.15;
    }
    if (this.moves[0]?.name === "hang" && this.input) {
      if (this.input === "up" && this.moves[1]?.name === "fall") this.up(false, 0);
      else if (this.input === "up") {
        this.moves.shift();
        this.elapsed = 0;
      } else this.drop(false, true);
      this.input = null;
    }
    if (!this.moves.length || this.moves[0].name === "land") {
      if (speed) this.heading = Math.atan2(dx, dz);
      const started = this.input && (this.input === "down" ? this.drop(run) : this.up(run, speed));
      if (started) this.input = null;
      else if (speed) this.go(dx, dz, run);
    }
    if (this.input && (this.buffer -= dt) <= 0) this.input = null;
    this.action = this.moves[0];
    if (this.action) {
      this.elapsed += dt;
      const runUp = this.elapsed < 0 ? this.action.runUp : null;
      this.p = runUp ? 1 + this.elapsed / runUp.seconds : min(1, this.elapsed / this.action.seconds);
      if (this.action.name === "land") this.action.from = this.action.to = this.here();
      const pos = path(runUp ?? this.action, this.p);
      this.x = pos.x;
      this.z = pos.z;
      this.feet = pos.y;
      this.heading = pos.facing;
      if (runUp) this.action = null;
      else if (this.p === 1) {
        this.elapsed -= this.action.seconds;
        this.moves.shift();
      }
    }
    return hypot(this.x - x, this.z - z);
  }
  go(dx, dz, run) {
    const n = Math.ceil(hypot(dx, dz) / 0.08) || 1;
    for (let i = 0; i < n; i++) {
      const x = this.x + dx / n, z = this.z + dz / n;
      if (!this.footing(x, z, this.floor(x, z)) && this.drop(run)) return;
      const q = this.push(x, z) || (dx && this.push(x, this.z)) || (dz && this.push(this.x, z));
      if (!q) return;
      this.x = q.x;
      this.z = q.z;
      this.feet = q.y;
    }
  }
}
