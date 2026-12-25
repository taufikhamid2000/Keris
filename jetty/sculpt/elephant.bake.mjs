import { box, cone, egg, field } from "./field.mjs";
import { KIND, add, curve, drape, mix, occlusion, ring, rng, sculpture, settle, ss, sub, unit } from "./bake.mjs";
import * as M from "./elephant.mjs";
const { sin, cos, min, max, abs, hypot, PI, sqrt } = Math, { flesh, torso, skull } = M, r = rng(77), S = sculpture(M.bones);
const GOLD = { c: [0.7, 0.42, 0.12], rough: 0.34, metal: 1, kind: KIND.plain }, WOOD = { c: [0.14, 0.05, 0.025], rough: 0.45 }, GILT = { c: [0.7, 0.42, 0.12], rough: 0.4, metal: 1, kind: KIND.gilt }, RED = [0.27, 0.014, 0.012], YELLOW = [0.62, 0.3, 0.022];
const noise = (x, y, z) => 0.5 + 0.2 * sin(x * 7 + y * 5) + 0.17 * sin(y * 11 - z * 9 + 1) + 0.13 * sin(x * 19 + z * 17 + y * 13);
const pink = (p, k) => mix(p, [0.3, 0.165, 0.13], k);
const eye = M.eyes[0][1];
S.surface(flesh, { ...M.size, step: M.size.step * (+process.env.ROUGH || 1) }, (p, n) => {
  const [x, y, z] = p, ax = abs(x), e = hypot(ax - eye[0], y - eye[1], z - eye[2]), q = noise(x, y, z), speck = max(0, sin(x * 61 + 1) * sin(y * 57) * sin(z * 63 + 2));
  let c = mix([0.092, 0.08, 0.072], [0.14, 0.122, 0.108], q), rough = 0.75;
  c = pink(c, ss(1.72, 1.95, z) * ss(1.1, 2.0, y) * (1 - ss(2.35, 2.6, y)) * (0.1 + 0.7 * speck) * 0.8);
  c = mix(c, [0.17, 0.105, 0.065], (1 - ss(0.1, 0.95, y)) * (0.35 + 0.3 * q));
  if (e < 0.0445) c = [0.016, 0.008, 0.005], rough = 0.05;
  else if (e < 0.07) c = mix([0.035, 0.03, 0.028], c, ss(0.045, 0.07, e));
  return { c, rough, w: flesh.weights(x, y, z, M.size.soft), kind: e < 0.0445 ? KIND.plain : KIND.hide, ao: 0.2 + 0.8 * occlusion(flesh, p, n, 0.7) };
});
const skin = (p, soft = 0.12) => flesh.weights(...p, soft);
const top = (z) => {
  let y = 3.4;
  for (let i = 0; i < 90; i++) y -= max(0.0005, torso.d(0, y, z) * 0.7);
  return y;
};

for (const [bone, cx, cz, R, turns] of M.nails) for (const s of [-1, 1]) for (const a of turns) {
  const d = [sin(a) * s * 0.96, 0, cos(a)], c = settle(flesh, add([cx * s, 0.075, cz], d, R), -0.012);
  S.ball(c, [0.046, 0.05, 0.02], { c: [0.3, 0.25, 0.19], rough: 0.5, w: bone.replace("*", s < 0 ? "R" : "L") }, 10, 7, ([x, y, z]) => [x * d[2] + z * d[0], y, -x * d[0] + z * d[2]]);
}
for (const s of [-1, 1]) {
  const line = curve([[0.185, 1.97, 1.86], [0.2, 1.84, 1.98], [0.255, 1.68, 2.18], [0.3, 1.6, 2.42], [0.29, 1.62, 2.66], [0.25, 1.7, 2.82]].map(([x, y, z]) => [x * s, y, z]), 30), R = (v) => 0.064 * (1 - v ** 2.4 * 0.8) + 0.002;
  S.tube(line, (v) => v > 0.995 ? 0.004 : R(v), (v) => ({ c: mix([0.42, 0.33, 0.2], [0.62, 0.55, 0.42], v), rough: 0.3, w: "head", ao: 0.5 + 0.5 * ss(0.1, 0.4, v) }), { sides: 14 });
  for (const v of [0.42, 0.7]) S.tube(line.slice(Math.round(v * 30) - 1, Math.round(v * 30) + 2), () => R(v) + 0.01, { ...GOLD, w: "head" }, { sides: 14 });

  const wide = (v) => 0.72 * (0.42 + 0.58 * sin(PI * min(1, 0.16 + v * 0.62)) ** 0.8) * (1 - ss(0.72, 1, v) * 0.62), ear = (u, v, side) => {
    const root = mix([0.385, 2.76, 1.4], [0.36, 2.1, 1.5], v), out = unit([0.68, 0, -0.78]), W = wide(v), fold = ss(0.2, 0, v) * u;
    const p = add(root, out, W * u * (1 - fold * 0.25));
    p[1] += -0.18 * u * u * (0.3 + v) + 0.05 * u * (1 - v) - 0.1 * u * ss(0.6, 1, v);
    p[0] += 0.07 * sin(u * PI) + 0.022 * sin(v * 17 + u * 3) * u ** 2 + fold * 0.1;
    p[2] += 0.02 * sin(v * 11 + 1) * u + fold * 0.13;
    const t = (0.03 * (1 - u) + 0.009) * sqrt(max(0, 1 - u ** 10)) * side;
    return [(p[0] + t * 0.8) * s, p[1], p[2] + t * 0.65];
  };
  for (const side of [1, -1]) S.grid(16, 20, (u, v) => {
    const f = side * s > 0 ? u : 1 - u, p = ear(f, v, side), e = 0.004, a = sub(ear(min(1, f + e), v, side), ear(max(0, f - e), v, side)), b = sub(ear(f, min(1, v + e), side), ear(f, max(0, v - e), side)), n = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map((k) => k * (p[0] < 0 ? 1 : -1) * -side));
    const q = noise(...p), speck = max(0, sin(p[1] * 71) * sin(p[2] * 67 + s) + 0.25), L = s < 0 ? "R" : "L", k = ss(0, 0.28, f), g = ss(0.35, 0.95, f);
    return { p, n, c: pink(mix([0.085, 0.074, 0.067], [0.13, 0.112, 0.1], q), ss(0.45, 1, f) * (0.15 + 0.75 * speck) * 0.85), rough: 0.78, kind: KIND.hide, ao: 0.45 + 0.55 * ss(0, 0.5, f), w: { head: 1 - k, ["ear" + L]: k * (1 - g), ["flap" + L]: k * g } };
  });
}
for (let i = 0; i < 90; i++) {
  const s = r() < 0.5 ? -1 : 1, y = 1.02 - r() * 0.16, a = [s * 0.02, y, -1.65 + (r() - 0.5) * 0.03], l = 0.16 + r() * 0.2, k = 0.6 + r();
  S.strand(Array.from({ length: 5 }, (_, j) => add(a, [s * 0.05 * (j / 4) * r(), -l * j / 4, (r() - 0.5) * 0.04])), 0.009, [0, 0, 1], (t) => ({ c: [0.02 * k, 0.017 * k, 0.015 * k], rough: 0.5, w: "tail4", ao: 0.8, n: [s, 0.1, 0] }));
}

const sheet = (z0, z1, drop, NZ, NU, off, wave, paint) => {
  const rows = Array.from({ length: NZ + 1 }, (_, j) => drape(torso, mix(z1, z0, j / NZ), 3.2, drop(j / NZ), NU, off));
  S.grid(NU * 2, NZ, (u, v) => {
    const i = Math.round(u * NU * 2) - NU, j = Math.round(v * NZ), p = [...rows[j][abs(i)]], low = abs(i) / NU, L = drop(v), sg = Math.sign(i);
    p[0] = (p[0] + wave * ss(0.45, 1, low) * (0.6 + 0.4 * sin(p[2] * 21) + 0.3 * sin(p[2] * 47 + 1))) * (i < 0 ? -1 : 1);
    return { rough: 0.8, kind: KIND.cloth, ...paint(low * L * sg, v * (z1 - z0), L, z1 - z0), p, w: skin(settle(flesh, [...rows[j][abs(i)]].map((k, a) => a || i >= 0 ? k : -k), 0), 0.1), ao: 0.95 - 0.25 * ss(0.5, 0, low) };
  });
  return rows;
};
const skirt = (v) => 1.62 + 0.05 * cos(v * 4 * PI);
const rows = sheet(-1.02, 0.7, skirt, 40, 34, 0.034, 0.03, (u, v, L, W) => ({ c: RED, uv: [u, min(L - abs(u), v, W - v)] }));
sheet(-0.82, 0.52, (v) => 1.0 + 0.04 * cos(v * 4 * PI), 32, 22, 0.062, 0.03, (u, v, L, W) => ({ c: YELLOW, uv: [u, min(L - abs(u), v, W - v)] }));
rows.forEach((row, j) => {
  if (j % 2) return;
  for (const s of [-1, 1]) {
    const [x, y, z] = row.at(-1), p = [(x + 0.03) * s, y - 0.012, z], w = skin(settle(flesh, p, 0), 0.1);
    S.ball(p, 0.016, { ...GOLD, w }, 8, 6);
    S.ball(add(p, [0, -0.062, 0]), [0.014, 0.05, 0.014], { c: YELLOW, rough: 0.8, w }, 8, 6);
  }
});
for (const z of [-0.42, 0.3]) S.band(torso, ring(torso, [0, 1.85, z], [1, 0, 0], [0, 1, 0], 0.008, -PI - 0.4, 0.4, 60), 0.09, 0.012, (v, p) => ({ c: [0.2, 0.1, 0.045], rough: 0.8, w: skin(p, 0.1) }));
{
  const path = curve([[0.62, 2.35, 0.75], [0.6, 2.0, 1.08], [0.42, 1.62, 1.16], [0, 1.42, 1.14], [-0.42, 1.62, 1.16], [-0.6, 2.0, 1.08], [-0.62, 2.35, 0.75]], 50).map((p) => settle(flesh, p, 0.012));
  S.band(flesh, path, 0.075, 0.012, (v, p) => ({ c: RED, rough: 0.8, w: skin(p, 0.1) }));
  for (let i = 5; i < 46; i += 4) {
    const p = settle(flesh, path[i], 0.03), w = skin(p, 0.1);
    S.ball(add(p, [0, -0.02, 0.01]), [0.036, 0.042, 0.036], { ...GOLD, w }, 12, 8);
    S.ball(add(p, [0, -0.066, 0.012]), 0.012, { ...GOLD, w }, 8, 5);
  }
}
{
  const N = 26, half = (v) => 0.3 * (1 - ss(0.35, 1, v) * 0.97) + 0.004, at = (u, v) => {
    const a = mix(-0.62, 1.42, v), x = u * half(v);
    let c = [0, 2.42, 1.42], d = [0, cos(a), sin(a)], t = 0.9;
    for (let i = 0; i < 40; i++) t -= skull.d(x, c[1] + d[1] * t, c[2] + d[2] * t) - 0.012;
    return [x, c[1] + d[1] * t, c[2] + d[2] * t];
  };
  const P = Array.from({ length: N + 1 }, (_, j) => Array.from({ length: 13 }, (_, i) => at(i / 6 - 1, 1 - j / N)));
  S.grid(12, N, (u, v) => {
    const i = Math.round(u * 12), j = Math.round(v * N), p = P[j][i], h = half(1 - v), edge = min((1 - abs(i / 6 - 1)) * h, (1 - v) * 1.0 + 0.0);
    return { p, c: RED, rough: 0.8, kind: KIND.cloth, uv: [(i / 6 - 1) * h, edge * 1.35], w: skin(p, 0.06) };
  });
  for (const [v, k] of [[0.42, 0.07], [0.62, 0.05], [0.77, 0.036]]) {
    const p = at(0, v), n = flesh.grad(...p), y = unit([0, n[2], -n[1]]), turn = ([a, b, c]) => add(add([a, 0, 0], y, b), n, c);
    S.ball(add(p, n, 0.004), [k, k, 0.022], { ...GOLD, w: "head" }, 18, 8, turn);
    S.ball(add(p, n, 0.022), [k * 0.42, k * 0.42, 0.018], { c: [0.3, 0.008, 0.012], rough: 0.12, w: "head" }, 12, 6, turn);
    for (let i = 0; i < 10; i++) S.ball(add(add(p, turn([cos(i * 0.628) * k * 1.15, sin(i * 0.628) * k * 1.15, 0])), n, 0.006), k * 0.17, { ...GOLD, w: "head" }, 6, 5);
  }
  for (const s of [-1, 1]) for (let j = 1; j < N; j += 2) S.ball(add(P[j][s < 0 ? 0 : 12], [s * 0.004, 0, 0.006]), 0.011, { ...GOLD, w: "head" }, 7, 5);
  const p = at(0, 1);
  S.ball(add(p, [0, -0.02, 0.012]), 0.02, { ...GOLD, w: "head" }, 10, 7);
  S.ball(add(p, [0, -0.09, 0.02]), [0.018, 0.065, 0.018], { c: YELLOW, rough: 0.8, w: "head" }, 10, 7);
}

const B = max(top(0.3), top(-0.15), top(-0.55)) + 0.04, on = { w: "spine" };
const wood = (prims, lo, hi, tris, o, step = 0.013) => S.surface(field(prims), { lo, hi, step, tris }, (p) => ({ ...(typeof o === "function" ? o(p) : o), ...on }));
wood([box("spine", [0, B + 0.03, -0.17], [0.52, 0.035, 0.62], 0.015), ...[-0.62, 0.22].map((z) => box("spine", [0, B - 0.09, z], [0.43, 0.07, 0.05], 0.02, 0.02)), box("spine", [0.45, B - 0.09, -0.17], [0.045, 0.085, 0.56], 0.02, 0.02)], [-0.6, B - 0.25, -0.9], [0.6, B + 0.15, 0.55], 1600, WOOD);
wood([box("spine", [0, B + 0.125, -0.16], [0.44, 0.07, 0.56], 0.055)], [-0.55, B, -0.8], [0.55, B + 0.3, 0.5], 1500, (p) => ({ c: YELLOW, rough: 0.8, kind: KIND.cloth, uv: [p[0], min(0.44 - abs(p[0]), p[2] + 0.72, 0.4 - p[2]) + 0.03] }));
wood([egg("spine", [0.2, B + 0.33, -0.63], [0.2, 0.16, 0.075], [-0.2], 0.02)], [-0.5, B + 0.1, -0.8], [0.5, B + 0.55, -0.45], 900, (p) => ({ c: RED, rough: 0.8, kind: KIND.cloth, uv: [p[0], 0.09 + abs(p[1] - B - 0.33) * 0.3] }));
S.grid(26, 14, (u, v) => {
  const x = (1 - u * 2) * 0.5, y = v, arch = 0.42 + 0.3 * (1 - (abs(x) / 0.5) ** 1.7) + 0.03 * cos(x * 38);
  return { p: [x, B + 0.06 + (1 - y) * arch, -0.76 - 0.13 * (1 - y) + 0.05 * (x / 0.5) ** 2], ...GILT, n: [0, 0.2, 0.98], ...on };
});
S.tube(Array.from({ length: 41 }, (_, i) => {
  const x = i / 20 - 1;
  return [x * 0.5, B + 0.06 + 0.42 + 0.3 * (1 - abs(x) ** 1.7) + 0.03 * cos(x * 19), -0.89 + 0.05 * x * x];
}), 0.022, { ...GOLD, ...on }, { sides: 8 });
const post = (x, z, h, k = 1) => {
  const R = (v) => k * (0.021 + 0.013 * sin(v * PI * 5) ** 2 + (v < 0.08 || v > 0.92 ? 0.01 : 0));
  S.tube(Array.from({ length: 23 }, (_, i) => [x, B + 0.05 + h * i / 22, z]), R, { ...GOLD, ...on }, { sides: 10, up: [0, 0, 1] });
  S.ball([x, B + 0.05 + h + 0.03 * k, z], [0.036 * k, 0.04 * k, 0.036 * k], { ...GOLD, ...on }, 12, 8);
  S.ball([x, B + 0.05 + h + 0.075 * k, z], [0.013 * k, 0.026 * k, 0.013 * k], { ...GOLD, ...on }, 8, 6);
};
for (const s of [-1, 1]) {
  post(s * 0.48, 0.4, 0.3, 1.15);
  post(s * 0.48, -0.74, 0.46, 1.15);
  for (const z of [-0.5, -0.27, -0.04, 0.18]) post(s * 0.48, z, 0.2, 0.75);
  for (const h of [0.285]) S.tube(curve([[s * 0.48, B + h + 0.12, -0.74], [s * 0.48, B + h, -0.45], [s * 0.48, B + h - 0.01, 0], [s * 0.48, B + h + 0.02, 0.4]], 16), 0.02, { ...GOLD, ...on }, { sides: 8 });
}
S.save("elephant", { marks: { seat: [0, B + 0.2, 0.17], grip: [0.48, B + 0.39, 0.4], foot: [0.17, top(0.86) + 0.03, 0.86], top: B } });
