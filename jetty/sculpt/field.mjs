const { sqrt, min, max, abs, hypot, exp, sin, cos, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ball = (o, c, r) => Object.assign(o, { cx: c[0], cy: c[1], cz: c[2], cr: r });

export const cone = (bone, a, b, ra, rb, k = 0.04, flat = 1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz || 1e-9;
  return ball({ bone, k, d: (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], t = min(1, max(0, (px * bx + py * by + pz * bz) / bb));
    return hypot((px - bx * t) / flat, py - by * t, pz - bz * t) - mix(ra, rb, t);
  } }, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sqrt(bb) / 2 + max(ra, rb) * max(1, flat));
};
export const egg = (bone, c, r, [rx = 0, ry = 0, rz = 0] = [], k = 0.04) => {
  const X = [cos(rx), sin(rx)], Y = [cos(ry), sin(ry)], Z = [cos(rz), sin(rz)];
  return ball({ bone, k, d: (x, y, z) => {
    x -= c[0], y -= c[1], z -= c[2];
    let t = x * Y[0] - z * Y[1];
    z = x * Y[1] + z * Y[0], x = t;
    t = y * X[0] + z * X[1], z = -y * X[1] + z * X[0], y = t;
    t = x * Z[0] + y * Z[1], y = -x * Z[1] + y * Z[0], x = t;
    const a = x / r[0], b = y / r[1], e = z / r[2], k0 = sqrt(a * a + b * b + e * e), k1 = hypot(a / r[0], b / r[1], e / r[2]);
    return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1;
  } }, c, max(...r));
};
export const box = (bone, c, h, r = 0.01, k = 0, [rx = 0, ry = 0, rz = 0] = []) => {
  const X = [cos(rx), sin(rx)], Y = [cos(ry), sin(ry)], Z = [cos(rz), sin(rz)];
  return ball({ bone, k, d: (x, y, z) => {
    x -= c[0], y -= c[1], z -= c[2];
    let t = x * Y[0] - z * Y[1];
    z = x * Y[1] + z * Y[0], x = t;
    t = y * X[0] + z * X[1], z = -y * X[1] + z * X[0], y = t;
    t = x * Z[0] + y * Z[1], y = -x * Z[1] + y * Z[0], x = t;
    const a = abs(x) - h[0] + r, b = abs(y) - h[1] + r, e = abs(z) - h[2] + r;
    return hypot(max(a, 0), max(b, 0), max(e, 0)) + min(0, max(a, b, e)) - r;
  } }, c, hypot(...h));
};

const spline = (P, n) => {
  const out = [], at = (i) => P[min(P.length - 1, max(0, i))];
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) {
    const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  out.push(P.at(-1));
  return out;
};
export const loft = (bones, stations, k = 0.05, n = 12) => {
  const P = spline(stations.map((s) => [s[0], s[1], s[2], s[3], s[4], s[5] ?? 0]), n), N = P.length, at = [0, 0];
  let z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9, R = 0;
  for (const p of P) z0 = min(z0, p[0]), z1 = max(z1, p[0]), y0 = min(y0, p[1]), y1 = max(y1, p[1]), R = max(R, p[2], p[3], p[4]);
  const near = (y, z) => {
    let best = 1e9, bi = 0, bt = 0;
    for (let i = 0; i < N - 1; i++) {
      const a = P[i], b = P[i + 1], u = b[0] - a[0], v = b[1] - a[1], t = min(1, max(0, ((z - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))), e = z - a[0] - u * t, f = y - a[1] - v * t, d = e * e + f * f;
      if (d < best) best = d, bi = i, bt = t;
    }
    at[0] = bi;
    at[1] = bt;
  };
  return ball({ k, bone: Array.isArray(bones) ? null : bones,
    along: (y, z) => (near(y, z), (at[0] + at[1]) / n),
    weigh: Array.isArray(bones) ? (y, z) => {
      near(y, z);
      const s = (at[0] + at[1]) / n;
      let i = 0;
      while (i < bones.length - 2 && s > bones[i + 1][1]) i++;
      const [a, sa] = bones[i], [b, sb] = bones[i + 1], t = ss(0, 1, (s - sa) / (sb - sa));
      return [[a, 1 - t], [b, t]];
    } : null,
    d: (x, y, z) => {
      near(y, z);
      const a = P[at[0]], b = P[at[0] + 1], t = at[1], u = b[0] - a[0], v = b[1] - a[1], l = hypot(u, v), e = z - a[0] - u * t, f = y - a[1] - v * t;
      const end = (at[0] === 0 && t === 0) || (at[0] === N - 2 && t === 1), mm = (f * u - e * v) / l, nn = end ? mm : Math.sign(mm || 1) * hypot(e, f), over = end ? (e * u + f * v) / l : 0, pear = mix(a[5], b[5], t), h = nn > 0 ? mix(a[3], b[3], t) : mix(a[4], b[4], t), w = mix(a[2], b[2], t) * max(0.2, 1 - pear * nn / h);
      const p = x / w, q = nn / h, k0 = sqrt(p * p + q * q), k1 = hypot(p / w, q / h), d = k1 < 1e-9 ? -min(w, h) : k0 * (k0 - 1) / k1;
      return abs(over) > 1e-6 ? hypot(max(d, 0), over) + min(d, 0) : d;
    } }, [0, (y0 + y1) / 2, (z0 + z1) / 2], hypot(z1 - z0, y1 - y0) / 2 + R);
};

export const cut = (p) => Object.assign(p, { cut: true });
export function field(prims) {
  const d = (x0, y, z) => {
    const x = abs(x0);
    let f = 1e9;
    for (const p of prims) {
      const far = hypot(x - p.cx, y - p.cy, z - p.cz) - p.cr;
      if (p.cut) {
        if (far > p.k - f || far > 0.3) continue;
        const e = -p.d(x, y, z), h = max(p.k - abs(f - e), 0) / (p.k || 1);
        f = max(f, e) + h * h * p.k * 0.25;
        continue;
      }
      if (far > f + p.k) continue;
      const e = p.d(x, y, z), h = max(p.k - abs(f - e), 0) / (p.k || 1);
      f = min(f, e) - h * h * p.k * 0.25;
    }
    return f;
  };
  const grad = (x, y, z, e = 0.006) => {
    const g = [d(x + e, y, z) - d(x - e, y, z), d(x, y + e, z) - d(x, y - e, z), d(x, y, z + e) - d(x, y, z - e)], l = hypot(...g) || 1;
    return g.map((v) => v / l);
  };
  const weights = (x, y, z, soft) => {
    const all = [], w = {};
    let least = 1e9;
    for (const p of prims) if (!p.cut && (p.bone || p.weigh)) for (const s of p.bone?.includes("*") ? [1, -1] : [0]) {
      const e = p.d(s ? x * s : abs(x), y, z);
      least = min(least, e);
      all.push([p, e, s]);
    }
    for (const [p, e, s] of all) {
      const v = exp(-max(0, e - least) / soft);
      if (v > 0.01) for (const [b, k] of p.weigh ? p.weigh(y, z) : [[p.bone.replace("*", s < 0 ? "R" : "L"), 1]]) w[b] = (w[b] ?? 0) + v * k;
    }
    return w;
  };
  return { d, grad, weights, prims };
}

export function nets(f, lo, hi, s) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / s) + 1), B = 8, id = new Map(), pos = [], idx = [];
  const val = new Float32Array(n[0] * n[1] * n[2]).fill(NaN), key = (i, j, k) => (k * n[1] + j) * n[0] + i;
  const V = (i, j, k) => {
    const q = key(i, j, k);
    if (Number.isNaN(val[q])) val[q] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
    return val[q];
  };
  for (let c = 0; c < n[2]; c += B) for (let b = 0; b < n[1]; b += B) for (let a = 0; a < n[0]; a += B) {
    if (abs(f(lo[0] + (a + B / 2) * s, lo[1] + (b + B / 2) * s, lo[2] + (c + B / 2) * s)) > B * s * 1.6) continue;
    for (let k = c; k < min(c + B, n[2] - 1); k++) for (let j = b; j < min(b + B, n[1] - 1); j++) for (let i = a; i < min(a + B, n[0] - 1); i++) {
      let m = 0, cnt = 0, px = 0, py = 0, pz = 0;
      const v = [];
      for (let q = 0; q < 8; q++) if ((v[q] = V(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))) < 0) m |= 1 << q;
      if (!m || m === 255) continue;
      for (let q = 0; q < 8; q++) for (const e of [1, 2, 4]) if (!(q & e) && (m >> q & 1) !== (m >> (q | e) & 1)) {
        const t = v[q] / (v[q] - v[q | e]);
        px += (q & 1) + (e === 1 ? t : 0), py += (q >> 1 & 1) + (e === 2 ? t : 0), pz += (q >> 2) + (e === 4 ? t : 0), cnt++;
      }
      id.set(key(i, j, k), pos.length / 3);
      pos.push(lo[0] + (i + px / cnt) * s, lo[1] + (j + py / cnt) * s, lo[2] + (k + pz / cnt) * s);
    }
  }
  const U = [1, n[0], n[0] * n[1]];
  for (const q of id.keys()) for (let a = 0; a < 3; a++) {
    const u = U[(a + 1) % 3], v = U[(a + 2) % 3], A = val[q] < 0, Z = val[q + U[a]] < 0;
    if (A === Z || Number.isNaN(val[q + U[a]])) continue;
    const g = [id.get(q), id.get(q - u), id.get(q - u - v), id.get(q - v)];
    if (g.some((e) => e === undefined)) continue;
    idx.push(...A ? [g[0], g[1], g[2], g[0], g[2], g[3]] : [g[0], g[2], g[1], g[0], g[3], g[2]]);
  }
  return { pos, idx };
}
