import { cone, egg, field, loft } from "./field.mjs";
import { KIND, add, cross, curve, drape, mix, occlusion, ring, rng, sculpture, settle, ss, sub, unit } from "./bake.mjs";
import * as M from "./horse.mjs";
const { sin, cos, min, max, abs, hypot, PI, sqrt } = Math, { flesh, torso, H } = M, r = rng(31), S = sculpture(M.bones);
const GOLD = { c: [0.72, 0.44, 0.13], rough: 0.32, metal: 1, kind: KIND.plain }, LEATHER = { c: [0.07, 0.032, 0.017], rough: 0.5 }, IRON = { c: [0.32, 0.3, 0.27], rough: 0.35, metal: 1 };
const shade = (x, y, z) => {
  const leg = 1 - ss(0.42, 0.72, y), face = ss(1.2, 1.36, z) * ss(1.2, 1.5, y), low = 1 - ss(0.8, 1.05, y), top = ss(1.3, 1.45, y) * (1 - ss(0.5, 0.75, z));
  const n = 0.5 + 0.25 * sin(x * 9 + z * 5) + 0.25 * sin(y * 11 - z * 7);
  let c = mix([0.2, 0.076, 0.031], [0.15, 0.055, 0.024], n);
  c = mix(c, [0.27, 0.13, 0.062], low * 0.55 * (1 - leg));
  c = mix(c, [0.1, 0.036, 0.018], top * 0.7);
  return mix(mix(c, [0.017, 0.013, 0.012], leg), [0.022, 0.017, 0.016], face * 0.9);
};
const eye = H(0.235, -0.014, 0.066);
S.surface(flesh, { ...M.size, step: M.size.step * (+process.env.ROUGH || 1) }, (p, n) => {
  const [x, y, z] = p, ax = abs(x), e = hypot(ax - eye[0], y - eye[1], z - eye[2]);
  let c = shade(x, y, z), rough = 0.5;
  const star = 1 - ss(0.016, 0.026, hypot(x * 1.3, (y - H(0.24, 0.03)[1]) * 0.75));
  if (n[2] > 0.2 && y > 1.5 && y < 1.75) c = mix(c, [0.62, 0.55, 0.47], star * ss(1.0, 1.1, z));
  if (y < 0.094) c = mix([0.05, 0.04, 0.032], [0.1, 0.082, 0.062], ss(0, 0.08, y)), rough = 0.42;
  if (e < 0.0215) c = [0.011, 0.006, 0.004], rough = 0.05;
  else if (e < 0.028) c = mix([0.02, 0.014, 0.012], c, ss(0.021, 0.028, e));
  const w = y < 0.09 ? { [(z > 0 ? "f6" : "b5") + (x < 0 ? "R" : "L")]: 1 } : flesh.weights(x, y, z, M.size.soft);
  return { c, rough, w, kind: e < 0.0215 || y < 0.09 ? KIND.plain : KIND.coat, ao: 0.25 + 0.75 * occlusion(flesh, p, n, 0.3) };
});
const body = field(torso.prims), skin = (p, soft = 0.06) => flesh.weights(...p, soft);
const top = (z) => {
  let y = 2;
  for (let i = 0; i < 80; i++) y -= max(0.0005, body.d(0, y, z) * 0.7);
  return y;
};

const fall = (p, d, len, segs, width, { gravity = 5, off = 0.006, away = 0, wave = 0 } = {}, tone = 1) => {
  const pts = [p], h = len / segs, ph = r() * 6;
  for (let i = 0; i < segs; i++) {
    d = unit(add(d, [0, -1, 0], gravity * h));
    let q = add(p, d, h);
    q[2] += wave * h * sin(ph + i * 1.3);
    const e = flesh.d(...q) - off * min(1, (i + 1) / 3) - away * i / segs;
    if (e < 0) q = add(q, flesh.grad(...q), -e);
    d = unit(add(d, unit(sub(q, p)), 1.2));
    pts.push(p = q);
  }
  const g = flesh.grad(...pts[1]), side = unit(cross(g, sub(pts[segs], pts[0])));
  S.strand(pts, width, side, (t, q) => ({ c: [0.03 * tone, 0.021 * tone, 0.016 * tone].map((v) => v * (0.55 + 0.6 * t)), rough: 0.42, ao: 0.45 + 0.55 * t, n: flesh.grad(...q), w: skin(q, 0.07) }));
};
for (let i = 0; i < 640; i++) {
  const t = r(), z = mix(0.4, 0.985, t), s = r() < 0.2 ? -1 : 1, x = s * (0.002 + r() * 0.013), y = top(z) - 0.012;
  fall([x, y, z], unit([s * (0.75 + r() * 0.5), 0.75 + r() * 0.35, -0.25 + (r() - 0.5) * 0.7]), (s < 0 ? 0.09 : 0.17 + 0.1 * sin(t * PI)) * (0.75 + r() * 0.5), 9, 0.012 + r() * 0.008, { gravity: 14, off: 0.006 + r() * 0.016, wave: 0.25 }, 0.7 + r() * 0.8);
}
for (let i = 0; i < 70; i++) fall([(r() - 0.5) * 0.04, 1.785 + r() * 0.012, 0.985 + r() * 0.025], unit([(r() - 0.5) * 0.5, -0.1, 0.8]), 0.14 + r() * 0.1, 9, 0.009 + r() * 0.006, { gravity: 30, off: 0.004 + r() * 0.012, wave: 0.3 }, 0.7 + r() * 0.8);

const tail = curve([[0, 1.3, -0.69], [0, 1.275, -0.79], [0, 1.13, -0.862], [0, 0.92, -0.885], [0, 0.68, -0.885], [0, 0.44, -0.87], [0, 0.3, -0.86]], 40);
const chain = ["tail1", "tail2", "tail3", "tail4"], knots = [1.27, 1.12, 0.86, 0.6], hang = (y) => {
  let i = 0;
  while (i < 2 && y < knots[i + 1]) i++;
  const t = ss(0, 1, (knots[i] - y) / (knots[i] - knots[i + 1]));
  return { [chain[i]]: 1 - t, [chain[i + 1]]: t };
};
S.tube(tail.slice(0, 22), (v) => 0.034 * (1 - v * 0.6), (v, p) => ({ c: [0.03, 0.02, 0.015], rough: 0.6, w: hang(p[1]) }));
for (let i = 0; i < 420; i++) {
  const from = r() ** 1.3 * 0.36, to = min(1, from + 0.5 + r() * 0.4), a = r() * 2 * PI, k = sqrt(r()), tone = 0.6 + r() * 0.9, wob = r() * 6;
  const pts = Array.from({ length: 10 }, (_, j) => {
    const t = mix(from, to, j / 9), [, y, z] = tail[Math.round(t * 40)], R = (0.026 + 0.055 * ss(0, 0.45, t)) * (1 - 0.55 * ss(0.6, 1, t)) * (j ? k : 1);
    return [cos(a) * R + 0.008 * sin(wob + j), y, z + sin(a) * R * 1.1 + 0.008 * cos(wob + j * 0.8)];
  });
  const out = [cos(a), 0.15, sin(a)];
  S.strand(pts, 0.014 + r() * 0.01, [-sin(a), 0, cos(a)], (t, p) => ({ c: [0.03, 0.021, 0.016].map((v) => v * tone), rough: 0.42, ao: 0.35 + 0.65 * k, n: unit(out), w: hang(p[1]) }));
}

const NZ = 34, NU = 18, cloth = (z0, z1, drop, off, paint, wave = 0) => {
  const rows = Array.from({ length: NZ + 1 }, (_, j) => {
    const v = j / NZ, z = mix(z1, z0, v);
    return drape(body, z, 1.6, drop(v), NU, off);
  });
  S.grid(NU * 2, NZ, (u, v) => {
    const i = Math.round(u * NU * 2) - NU, j = Math.round(v * NZ), p = [...rows[j][abs(i)]], low = abs(i) / NU;
    if (i < 0) p[0] = -p[0];
    p[0] += Math.sign(i) * wave * low ** 3 * (0.5 + 0.5 * sin(p[2] * 38));
    const L = drop(v);
    return { ...paint(low * L * Math.sign(i), v * (z1 - z0), L, z1 - z0), p, w: skin(p, 0.1), ao: 0.95 - 0.3 * (1 - low) };
  });
};
cloth(-0.36, 0.3, (v) => 0.56 + 0.035 * cos(v * 2 * PI), 0.012, (u, v, L, W) => ({ c: [0.3, 0.018, 0.014], rough: 0.82, kind: KIND.cloth, uv: [u, min(L - abs(u), v, W - v)] }), 0.012);
const flap = (v) => 0.5 - 0.1 * abs(v * 2 - 1) ** 3;
cloth(-0.11, 0.19, flap, 0.026, () => ({ ...LEATHER, kind: KIND.plain }));
const y0 = top(0), seat = field([
  loft("spine", [[-0.25, top(-0.25) + 0.055, 0.15, 0.045, 0.04], [-0.17, top(-0.17) + 0.035, 0.165, 0.035, 0.04], [0, y0 + 0.03, 0.13, 0.032, 0.05], [0.13, top(0.13) + 0.045, 0.1, 0.04, 0.05], [0.22, top(0.22) + 0.075, 0.085, 0.05, 0.06]], 0.03),
  loft("spine", [[-0.285, top(-0.28) + 0.09, 0.13, 0.05, 0.06], [-0.255, top(-0.25) + 0.07, 0.15, 0.05, 0.05]], 0.03),
  cone("spine", [0, top(0.24) + 0.08, 0.235], [0, top(0.24) + 0.17, 0.265], 0.03, 0.02, 0.03),
  egg("spine", [0, top(0.24) + 0.185, 0.268], [0.03, 0.022, 0.03], [0.3], 0.01)
]);
S.surface(seat, { lo: [-0.25, 1.2, -0.42], hi: [0.25, 1.75, 0.36], step: 0.009, tris: 1800 }, (p) => {
  const knob = p[1] > top(0.24) + 0.163 && p[2] > 0.2;
  return knob ? { ...GOLD, w: "spine" } : { ...LEATHER, c: [0.1, 0.042, 0.02], rough: 0.4, w: "spine" };
});
S.tube(curve([[-0.15, top(-0.27) + 0.05, -0.27], [-0.11, top(-0.27) + 0.12, -0.3], [0, top(-0.27) + 0.143, -0.31], [0.11, top(-0.27) + 0.12, -0.3], [0.15, top(-0.27) + 0.05, -0.27]], 20), 0.008, { ...GOLD, w: "spine" });

const strap = (path, w, t, o, f = flesh) => S.band(f, path, w, t, (v, p) => ({ ...LEATHER, ...o, w: o?.w ?? skin(p, 0.05) }));
strap(ring(flesh, [0, 1.08, 0.15], [1, 0, 0], [0, 1, 0], 0.03, -PI - 0.6, 0.6, 60), 0.075, 0.006, { c: [0.24, 0.02, 0.014], rough: 0.8 });
{
  const c = [0, 1.12, 0.35], U = [1, 0, 0], W = unit([0, 0.05, 1]);
  strap(ring(flesh, c, U, W, 0.004, -0.55, PI + 0.55, 50), 0.042, 0.005, {});
  for (let i = 0; i < 7; i++) {
    const p = ring(flesh, c, U, W, 0.01, PI * (0.22 + 0.56 * i / 6), 9, 1)[0];
    S.ball(p, [0.016, 0.016, 0.012], { ...GOLD, w: skin(p, 0.05) }, 10, 6);
    S.ball(add(p, [0, -0.045, 0.004]), [0.009, 0.026, 0.009], { c: [0.42, 0.03, 0.02], rough: 0.8, w: skin(p, 0.05) }, 8, 6);
  }
}
strap(curve([[0.02, top(-0.33) + 0.0, -0.33], [0.02, top(-0.5), -0.5], [0.03, top(-0.6), -0.6]], 16).map((p) => settle(flesh, p, 0.004)), 0.03, 0.005, {});
for (const s of [-1, 1]) {
  strap(curve([[s * 0.2, 1.3, 0.055], [s * 0.285, 1.12, 0.07], [s * 0.315, 0.95, 0.085], [s * 0.325, 0.86, 0.09]], 14).map((p, i) => i < 10 && flesh.d(...p) < 0.036 ? settle(flesh, p, 0.036) : p), 0.03, 0.005, { w: "spine" });
  const c = [s * 0.33, 0.775, 0.09];
  S.tube(Array.from({ length: 25 }, (_, i) => {
    const a = i / 24 * 2 * PI + PI / 2;
    return add(c, [cos(a) * 0.062, max(-0.075, sin(a) * 0.095), 0]);
  }), 0.0065, { ...IRON, w: "spine" }, { sides: 6, up: [0, 0, 1] });
  S.ball(add(c, [0, -0.076, 0]), [0.058, 0.008, 0.026], { ...IRON, w: "spine" }, 12, 6);
}
const face = { ...LEATHER, w: "head" };
const n = [0, 0.68, 0.74], hood = (s, a, b, off = 0.003, at = -0.05) => ring(flesh, [0, ...H(s, at).slice(1)], [1, 0, 0], unit(n), off, a, b, 36);
strap(hood(0.62, 0, 2 * PI), 0.024, 0.004, { ...face, c: [0.28, 0.02, 0.015] });
strap(hood(0.1, -0.1, PI + 0.1, 0.004), 0.026, 0.004, { ...face, c: [0.28, 0.02, 0.015] });
const bit = H(0.87, -0.078, 0.053);
for (const s of [-1, 1]) {
  const line = curve([[0.0, 1.79, 0.925], [0.06, 1.755, 0.945], H(0.12, -0.075, 0.09), H(0.4, -0.06, 0.08), H(0.66, -0.055, 0.06), H(0.84, -0.066, 0.055)], 26).map(([x, y, z]) => settle(flesh, [x * s, y, z], 0.003));
  strap(line, 0.02, 0.004, face);
  strap(curve([H(0.1, -0.09, 0.085), H(0.24, -0.2, 0.05), H(0.27, -0.235, 0.0)], 12).map(([x, y, z]) => settle(flesh, [x * s, y, z], 0.003)), 0.016, 0.004, face);
  for (const p of [H(0.1, -0.052, 0.09), H(0.62, -0.055, 0.07)]) S.ball(settle(flesh, [p[0] * s, p[1], p[2]], 0.005), [0.007, 0.016, 0.016], { ...GOLD, w: "head" }, 10, 6);
  S.tube(Array.from({ length: 19 }, (_, i) => [s * bit[0], bit[1] + 0.024 * sin(i / 18 * 2 * PI), bit[2] + 0.024 * cos(i / 18 * 2 * PI)]), 0.004, { ...GOLD, w: "head" }, { sides: 5, up: [1, 0, 0] });
}
S.ball(settle(flesh, [0, ...H(0.13, 0.06).slice(1)], 0.004), [0.02, 0.024, 0.012], { ...GOLD, w: "head" }, 12, 8);
S.save("horse", { marks: { seat: [0, y0 + 0.062, 0.0], bit, neck: [0, top(0.42) + 0.02, 0.42], foot: [0.33, 0.712, 0.1] } });
