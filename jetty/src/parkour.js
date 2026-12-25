const { sin, cos, min, max, abs, hypot } = Math;
const R = 0.2, HEIGHT = 1.66, STEP = 0.18, EPS = 1e-5;
const probes = [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]];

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
    for (const s of this.w.floors) if (s.y <= limit && s.y > f && gap(s, x, z) <= 0) f = s.y;
    for (const s of this.tops) if (s.y1 <= limit && s.y1 < roof && s.y1 > f && gap(s, x, z) <= 0) f = s.y1;
    return f;
  }
  footing(x, z, y) {
    return Number.isFinite(y) && probes.every(([a, b]) => abs(this.floor(x + a, z + b, y) - y) <= STEP);
  }
  hits(x, z, y = this.feet, r = R, height = HEIGHT, push) {
    const roof = this.roof(x, z);
    if (y < roof - EPS && y + height > roof - 0.16) return true;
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
  go(dx, dz) {
    const n = Math.ceil(hypot(dx, dz) / 0.08) || 1;
    let mv = 0;
    for (let i = 0; i < n; i++) for (const [a, b] of [[dx / n, dz / n], [dx / n, 0], [0, dz / n]]) {
      if (!a && !b) continue;
      const q = this.push(this.x + a, this.z + b);
      if (!q) continue;
      mv += hypot(q.x - this.x, q.z - this.z);
      this.x = q.x;
      this.z = q.z;
      this.feet = q.y;
      break;
    }
    return mv;
  }
}
