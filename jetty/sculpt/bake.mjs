import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { nets, ss } from "./field.mjs";
const { sin, cos, min, max, abs, hypot, PI, sqrt, round, floor } = Math;
await MeshoptSimplifier.ready;
export const KIND = { coat: 0, hide: 1, cloth: 2, plain: 3, hair: 4, gilt: 5 };
export const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / (hypot(...a) || 1));
export const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
export { ss };

export function sculpture(bones) {
  const names = [], list = [];
  for (const [n, p, x, y, z] of bones) for (const s of n.includes("*") ? ["L", "R"] : [""]) {
    names.push(n.replace("*", s));
    list.push([n.replace("*", s), p?.replace("*", s) ?? null, s === "R" ? -x : x, y, z]);
  }
  const V = [], I = [], id = Object.fromEntries(names.map((n, i) => [n, i]));
  const vert = (p, n, c, { ao = 1, rough = 0.6, metal = 0, kind = KIND.plain, uv = [0, 0], w }) => {
    const top = Object.entries(typeof w === "string" ? { [w]: 1 } : w).map(([b, k]) => [id[b], k]).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, b) => a + b[1], 0);
    while (top.length < 4) top.push([0, 0]);
    V.push({ p, n, c, ao, rough, metal, kind, uv, w: top.map(([b, k]) => [b, k / all]) });
    return V.length - 1;
  };
  const surface = (f, { lo, hi, step, tris }, paint) => {
    const m = nets(f.d, lo, hi, step), P = new Float32Array(m.pos), N = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) N.set(f.grad(P[i], P[i + 1], P[i + 2], step), i);
    const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.idx), P, 3, N, 3, [0.25, 0.25, 0.25], null, tris * 3, 1, []);
    const map = new Map();
    for (const i of idx) {
      if (!map.has(i)) {
        const p = [...P.subarray(i * 3, i * 3 + 3)], n = [...N.subarray(i * 3, i * 3 + 3)], o = paint(p, n);
        map.set(i, vert(p, n, o.c, o));
      }
      I.push(map.get(i));
    }
    return map.size;
  };
  const grid = (nu, nv, at, { two = false, closeU = false } = {}) => {
    const pts = [], base = V.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(at(i / nu, j / nv));
    const q = (i, j) => pts[j * (nu + 1) + i];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const o = q(i, j), a = closeU && (i === 0 || i === nu) ? [q(nu - 1, j), q(1, j)] : [q(max(0, i - 1), j), q(min(nu, i + 1), j)];
      const n = o.n ?? unit(cross(sub(a[1].p, a[0].p), sub(q(i, min(nv, j + 1)).p, q(i, max(0, j - 1)).p)));
      vert(o.p, n, o.c, o);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + nu + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
      if (two) I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };
  const tube = (path, r, o, { sides = 7, flat = 1, up = [0, 1, 0] } = {}) => {
    const n = path.length - 1, R = typeof r === "function" ? r : () => r, C = typeof o === "function" ? o : () => o;
    let side = null;
    const frame = path.map((p, i) => {
      const t = unit(sub(path[min(n, i + 1)], path[max(0, i - 1)]));
      const s = side ? unit(add(side, t, -dot(side, t))) : unit(cross(up, t));
      side = s;
      return [s, cross(t, s)];
    });
    grid(sides, n, (u, v) => {
      const i = round(v * n), [s, b] = frame[i], a = u * 2 * PI, x = cos(a) * R(v), y = sin(a) * R(v) * flat, d = C(v, path[i]);
      return { ...d, p: add(add(path[i], s, x), b, y), n: unit(add(s.map((q) => q * cos(a) * flat), b, sin(a))) };
    });
  };
  const band = (f, path, w, thick, o) => {
    const n = path.length - 1, C = typeof o === "function" ? o : () => o, X = [-0.5, -0.46, 0, 0.46, 0.5], Y = [0, 0.9, 1.1, 0.9, 0], N = [[-1, 0.2], [-0.5, 1], [0, 1], [0.5, 1], [1, 0.2]];
    let run = 0;
    const far = path.map((p, i) => run += i ? hypot(...sub(p, path[i - 1])) : 0);
    grid(4, n, (u, v) => {
      const i = round(v * n), j = round(u * 4), t = unit(sub(path[min(n, i + 1)], path[max(0, i - 1)])), g = f.grad(...path[i]), s = unit(cross(t, g)), m = unit(cross(s, t));
      return { ...C(v, path[i]), uv: [X[j] * w, far[i] % 3], p: add(add(path[i], s, X[j] * w), m, Y[j] * thick), n: unit(add(s.map((q) => q * N[j][0]), m, N[j][1])) };
    });
  };
  const ball = (c, r, o, nu = 14, nv = 10, turn = (p) => p) => {
    const s = Array.isArray(r) ? r : [r, r, r];
    grid(nu, nv, (u, v) => {
      const a = u * 2 * PI, b = v * PI, n = [sin(b) * cos(a), cos(b), sin(b) * sin(a)];
      return { ...o, p: add(c, turn(n.map((k, i) => k * s[i]))), n: unit(turn(n.map((k, i) => k / s[i]))) };
    });
  };
  const strand = (pts, width, side, o) => {
    const n = pts.length - 1, b = V.length;
    pts.forEach((p, i) => {
      const t = i / n, d = unit(sub(pts[min(n, i + 1)], pts[max(0, i - 1)])), s = unit(add(side, d, -dot(side, d))), w = width * (t < 0.2 ? 0.6 + t * 2 : 1) * sqrt(max(0.02, 1 - t ** 3)), q = o(t, p), m = q.n ?? unit(cross(s, d)), turn = dot(cross(s, d), m) < 0 ? -1 : 1;
      for (const k of [-turn, turn]) vert(add(p, s, k * w / 2), unit(add(m, s, k * 0.55)), q.c, { ...q, kind: KIND.hair, uv: [(k + 1) / 2, t] });
      if (i < n) I.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2);
    });
  };
  const save = (name, extra = {}) => {
    const n = V.length, lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const v of V) for (let k = 0; k < 3; k++) lo[k] = min(lo[k], v.p[k]), hi[k] = max(hi[k], v.p[k]);
    const big = max(...[0, 1, 2].map((k) => hi[k] - lo[k]));
    const order = MeshoptSimplifier && I, pos = new Uint16Array(n * 3), uv = new Uint16Array(n * 2), nor = new Int8Array(n * 3), col = new Uint8Array(n * 3), fx = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), b255 = (v) => max(0, min(255, round(v * 255)));
    V.forEach((v, i) => {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = round((v.p[k] - lo[k]) / big * 65535), nor[i * 3 + k] = round(v.n[k] * 127), col[i * 3 + k] = b255(sqrt(v.c[k]));
      uv[i * 2] = round((v.uv[0] + 4) / 8 * 65535), uv[i * 2 + 1] = round((v.uv[1] + 4) / 8 * 65535);
      fx.set([b255(v.ao), b255(v.rough), b255(v.metal), v.kind], i * 4);
      let left = 255;
      v.w.forEach(([b, k], j) => {
        const q = j === 3 ? 0 : min(left, round(k * 255));
        si[i * 4 + j] = b, sw[i * 4 + j] = q, left -= q;
      });
      sw[i * 4] += left;
    });
    const wide = n > 65535, idx = wide ? new Uint32Array(order) : new Uint16Array(order), parts = [idx, pos, uv, nor, col, fx, si, sw];
    let head = JSON.stringify({ n, i: I.length, wide, lo, big, bones: list, ...extra });
    head += " ".repeat((4 - (Buffer.byteLength(head) + 4) % 4) % 4);
    const L = Buffer.alloc(4);
    L.writeUInt32LE(Buffer.byteLength(head));
    const out = gzipSync(Buffer.concat([L, Buffer.from(head), ...parts.flatMap((p) => [Buffer.from(p.buffer), Buffer.alloc((4 - p.byteLength % 4) % 4)])]), { level: 9 });
    const dir = new URL("../assets/ride1/", import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL(name + ".bin.gz", dir), out);
    console.log(name, n, "vertices", I.length / 3, "triangles", round(out.length / 1024), "KB");
  };
  return { vert, surface, grid, tube, band, ball, strand, save, V, I };
}

const rays = Array.from({ length: 22 }, (_, i) => {
  const y = 1 - (i + 0.5) / 22, a = i * 2.39996, r = sqrt(1 - y * y);
  return [r * cos(a), y, r * sin(a)];
});
export const curve = (P, n) => {
  const at = (i) => P[min(P.length - 1, max(0, i))];
  return Array.from({ length: n + 1 }, (_, k) => {
    const s = k / n * (P.length - 1), i = min(P.length - 2, floor(s)), t = s - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t));
  });
};
export const occlusion = (f, p, n, reach) => {
  const s = unit(abs(n[1]) > 0.8 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), b = cross(n, s);
  let open = 0, all = 0;
  for (const r of rays) {
    const d = [0, 1, 2].map((k) => s[k] * r[0] + n[k] * r[1] + b[k] * r[2]);
    let t = reach * 0.06, free = 1;
    for (let i = 0; i < 7 && t < reach; i++) {
      const e = min(f.d(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t), p[1] + d[1] * t + 0.02);
      free = min(free, max(0, 6 * e / t));
      if (free < 0.02) break;
      t += max(e, reach * 0.07);
    }
    open += free * r[1];
    all += r[1];
  }
  return open / all;
};
export const settle = (f, p, off) => {
  for (let i = 0; i < 4; i++) {
    const d = f.d(...p) - off;
    if (abs(d) < 0.0008) break;
    p = add(p, f.grad(...p), -d);
  }
  return p;
};
export const drape = (f, z, top, length, n, off) => {
  let p = settle(f, [0.0005, top, z], off), out = [p], h = length / n, hang = 0;
  for (let i = 0; i < n; i++) {
    let q = p;
    for (let k = 0; k < 4; k++) {
      const g = f.grad(...q);
      if (hang || g[1] < 0.06 && q[0] > 0.05) {
        hang = 1;
        q = [q[0], q[1] - h / 4, z];
        const d = f.d(...q) - off;
        if (d < 0) q[0] -= d / max(0.3, f.grad(...q)[0]);
      } else {
        const l = hypot(g[0], g[1]) || 1;
        q = [q[0] + g[1] / l * h / 4, q[1] - g[0] / l * h / 4, z];
        const d = f.d(...q) - off;
        q = [q[0] - d * g[0], q[1] - d * g[1], z];
      }
    }
    out.push(p = q);
  }
  return out;
};
export const ring = (f, c, U, W, off, a0 = 0, a1 = 2 * PI, n = 48) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * i / n, d = add(U.map((v) => v * cos(a)), W, sin(a));
  let t = 0.01;
  for (let k = 0; k < 60; k++) {
    const e = f.d(...add(c, d, t)) - off;
    if (e > -0.0008 && k > 2) break;
    t += max(0.0015, -e * 0.7);
  }
  return add(c, d, t);
});
