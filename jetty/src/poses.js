import * as THREE from "three";
import { MOVES } from "./parkour.js";
const { min, max, sin, cos, sqrt, PI } = Math, RAD = PI / 180;
const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();

const STAND = { hip: [0.86, 0], lean: 3, bend: 4, head: 0, tilt: 0, twist: 0, tuck: 0, l: [0.11, 0.07, 0.04, 0], r: [-0.11, 0.07, -0.04, 0], L: [0.28, 0.84, 0.12], R: [-0.28, 0.84, 0.08] };
const HANG = { hip: [1.03, 0], lean: 0, bend: 2, head: -14, l: [0.1, 0.16, 0, 50], r: [-0.1, 0.22, 0.06, 45], L: [0.24, 1.86, 0.25], R: [-0.24, 1.86, 0.25] };

const POSES = {
  jump: [
    [0, { hip: [0.76, 0], lean: 14, bend: 10, l: [0.11, 0.07, 0.02, 0], r: [-0.11, 0.07, -0.03, 0], L: [0.34, 0.8, -0.12], R: [-0.34, 0.8, -0.12] }],
    [0.18, { hip: [0.87, 0], lean: 5, l: [0.11, 0.02, -0.02, 40], r: [-0.11, 0.02, -0.06, 40], L: [0.34, 1.05, 0.22], R: [-0.34, 1.05, 0.22] }],
    [0.55, { hip: [0.85, 0], lean: 8, l: [0.12, 0.17, -0.06, 30], r: [-0.12, 0.23, 0.08, 20], L: [0.38, 1.2, 0.26], R: [-0.38, 1.2, 0.24] }],
    [1, { hip: [0.8, 0], lean: 12, bend: 8, l: [0.12, 0.07, 0.06, 0], r: [-0.12, 0.07, -0.02, 0], L: [0.38, 1.12, 0.28], R: [-0.38, 1.12, 0.26] }]
  ],
  stride: [
    [0, { hip: [0.86, 0], lean: 10, twist: 8, l: [0.1, 0.07, -0.4, 55], r: [-0.1, 0.34, 0.24, 10], L: [0.3, 1.12, 0.34], R: [-0.34, 0.98, -0.2] }],
    [0.45, { hip: [0.9, 0], lean: 10, twist: 8, l: [0.1, 0.3, -0.46, 60], r: [-0.1, 0.26, 0.42, 0], L: [0.36, 1.2, 0.36], R: [-0.42, 1.05, -0.2] }],
    [1, { hip: [0.82, 0], lean: 12, bend: 5, l: [0.1, 0.3, -0.22, 45], r: [-0.1, 0.07, 0.16, -4], L: [0.32, 1.05, 0.22], R: [-0.34, 0.98, -0.02] }]
  ],
  catch: [
    [0, HANG],
    [1, { ...HANG, hip: [1, 0.05], lean: -14, bend: 10, head: -6, l: [0.1, 0.17, 0.3, 30], r: [-0.1, 0.24, 0.24, 30] }]
  ],
  hang: [
    [0, { ...HANG, hip: [1, 0.05], lean: -14, bend: 10, head: -6, l: [0.1, 0.17, 0.3, 30], r: [-0.1, 0.24, 0.24, 30] }],
    [0.5, { ...HANG, hip: [1.01, -0.02], lean: 7, bend: -2, l: [0.1, 0.15, -0.16, 55], r: [-0.1, 0.2, -0.1, 50] }],
    [1, HANG]
  ],
  pull: [
    [0, HANG],
    [0.16, { hip: [0.94, -0.02], lean: 6, bend: 8, head: -12, l: [0.1, 0.12, 0.08, 40], r: [-0.12, 0.34, 0.16, 25], L: [0.24, 1.25, 0.46], R: [-0.24, 1.25, 0.46] }],
    [0.34, { hip: [0.84, -0.04], lean: 30, bend: 14, head: -20, l: [0.1, 0.1, -0.12, 50], r: [-0.14, 0.3, 0.16, 25], L: [0.24, 0.75, 0.4], R: [-0.24, 0.75, 0.4] }],
    [0.5, { hip: [0.66, -0.06], lean: 50, bend: 20, head: -30, l: [0.12, 0.08, -0.2, 50], r: [-0.18, 0.26, 0.22, 10], L: [0.24, 0.32, 0.34], R: [-0.24, 0.32, 0.34] }],
    [0.64, { hip: [0.5, -0.06], lean: 58, bend: 26, head: -36, l: [0.14, 0.1, -0.14, 45], r: [-0.2, 0.05, 0.32, 0], L: [0.24, 0.02, 0.3], R: [-0.24, 0.02, 0.3] }],
    [0.8, { hip: [0.54, -0.02], lean: 48, bend: 22, head: -34, l: [0.13, 0.06, 0.02, 25], r: [-0.16, -0.02, 0.12, 0], L: [0.3, 0.4, 0.4], R: [-0.3, 0.4, 0.4] }],
    [1, { hip: [0.8, 0], lean: 14, bend: 8, l: [0.11, 0.07, 0.08, 0], r: [-0.11, 0.07, -0.04, 0], L: [0.3, 0.84, 0.2], R: [-0.3, 0.84, 0.16] }]
  ],
  climb: [
    [0, { hip: [0.8, 0], lean: 14, bend: 6, l: [0.11, 0.07, 0.06, 0], r: [-0.11, 0.07, -0.08, 10], L: [0.28, 1.05, 0.34], R: [-0.28, 1.05, 0.34] }],
    [0.2, { hip: [0.84, 0], lean: 26, bend: 10, head: -14, l: [0.11, -0.04, -0.08, 45], r: [-0.13, 0.16, 0.08, 20], L: [0.24, 0.64, 0.46], R: [-0.24, 0.64, 0.46] }],
    [0.42, { hip: [0.68, -0.02], lean: 44, bend: 16, head: -26, l: [0.12, 0.06, -0.18, 45], r: [-0.18, 0.28, 0.2, 10], L: [0.24, 0.32, 0.38], R: [-0.24, 0.32, 0.38] }],
    [0.62, { hip: [0.52, -0.04], lean: 54, bend: 22, head: -34, l: [0.14, 0.1, -0.14, 45], r: [-0.2, 0.05, 0.32, 0], L: [0.24, 0.02, 0.3], R: [-0.24, 0.02, 0.3] }],
    [0.8, { hip: [0.58, -0.02], lean: 42, bend: 18, head: -28, l: [0.13, 0.06, 0.02, 25], r: [-0.16, -0.02, 0.12, 0], L: [0.3, 0.5, 0.4], R: [-0.3, 0.5, 0.4] }],
    [1, { hip: [0.82, 0], lean: 12, bend: 6, l: [0.11, 0.07, 0.08, 0], r: [-0.11, 0.07, -0.04, 0], L: [0.3, 0.86, 0.18], R: [-0.3, 0.86, 0.14] }]
  ],
  vault: [
    [0, { hip: [0.84, 0], lean: 14, bend: 6, twist: 10, l: [0.1, 0.06, -0.3, 45], r: [-0.1, 0.3, 0.26, 10], L: [0.28, 1, 0.38], R: [-0.32, 0.95, -0.16] }],
    [0.2, { hip: [0.66, 0], lean: 42, bend: 14, head: -28, tilt: -14, twist: -6, l: [-0.02, 0.14, -0.34, 50], r: [-0.26, 0.22, 0.24, 15], L: [0.26, 0.5, 0.4], R: [-0.42, 0.9, 0.1] }],
    [0.45, { hip: [0.46, -0.04], lean: 40, bend: 14, head: -28, tilt: -34, l: [-0.3, 0.12, -0.26, 40], r: [-0.44, 0.12, 0.28, 10], L: [0.2, 0, 0.1], R: [-0.46, 0.85, 0.28] }],
    [0.72, { hip: [0.62, 0], lean: 26, bend: 8, head: -14, tilt: -16, l: [-0.08, 0.2, -0.16, 35], r: [-0.2, 0.1, 0.34, -5], L: [0.38, 0.55, -0.14], R: [-0.4, 0.95, 0.2] }],
    [1, { hip: [0.82, 0], lean: 12, bend: 5, twist: -8, l: [0.1, 0.24, -0.3, 45], r: [-0.1, 0.07, 0.2, -6], L: [0.28, 0.98, 0.26], R: [-0.32, 0.92, -0.12] }]
  ],
  leap: [
    [0, { hip: [0.88, 0], lean: 12, twist: 10, l: [0.09, 0.05, -0.42, 60], r: [-0.1, 0.4, 0.26, 10], L: [0.3, 1.18, 0.38], R: [-0.36, 0.98, -0.24] }],
    [0.28, { hip: [0.9, 0], lean: 12, bend: 6, twist: 8, l: [0.1, 0.24, -0.5, 60], r: [-0.1, 0.32, 0.48, 5], L: [0.6, 1.26, 0.22], R: [-0.6, 1.1, -0.14] }],
    [0.6, { hip: [0.84, 0], lean: 20, bend: 12, l: [0.11, 0.34, -0.08, 35], r: [-0.11, 0.3, 0.26, 10], L: [0.6, 1.3, 0.24], R: [-0.6, 1.24, 0.16] }],
    [0.86, { hip: [0.82, -0.04], lean: 16, bend: 12, l: [0.11, 0.16, 0.24, -5], r: [-0.11, 0.12, 0.32, -10], L: [0.44, 1.3, 0.36], R: [-0.44, 1.3, 0.34] }],
    [1, { hip: [0.8, -0.03], lean: 16, bend: 12, l: [0.12, 0.07, 0.12, 0], r: [-0.12, 0.07, 0.08, 0], L: [0.42, 1.2, 0.38], R: [-0.42, 1.2, 0.36] }]
  ],
  scale: [
    [0, HANG],
    [1, HANG]
  ],
  fall: [
    [0, { hip: [0.84, 0], lean: 10, l: [0.1, 0.06, -0.12, 30], r: [-0.1, 0.18, 0.18, 10], L: [0.4, 1, 0.12], R: [-0.4, 1, 0.08] }],
    [0.3, { hip: [0.84, 0], lean: 8, bend: 6, l: [0.11, 0.1, -0.14, 45], r: [-0.12, 0.2, 0.2, 15], L: [0.6, 1.1, 0.14], R: [-0.6, 1.04, 0.08] }],
    [0.7, { hip: [0.86, 0], lean: 10, bend: 10, head: 10, l: [0.12, 0.14, 0, 30], r: [-0.13, 0.2, 0.12, 25], L: [0.61, 1.26, 0.2], R: [-0.61, 1.2, 0.16] }],
    [1, { hip: [0.84, -0.02], lean: 14, bend: 12, head: 8, l: [0.13, 0.08, 0.1, 10], r: [-0.13, 0.08, 0.05, 10], L: [0.46, 1.1, 0.3], R: [-0.46, 1.1, 0.28] }]
  ],
  land: [
    [0, { hip: [0.78, -0.03], lean: 18, bend: 12, l: [0.13, 0.07, 0.1, 0], r: [-0.13, 0.07, 0.05, 0], L: [0.44, 1, 0.32], R: [-0.44, 1, 0.3] }],
    [0.55, { hip: [0.54, -0.1], lean: 38, bend: 18, head: -22, l: [0.14, 0.07, 0.1, 0], r: [-0.14, 0.07, 0.05, 0], L: [0.34, 0.52, 0.42], R: [-0.34, 0.52, 0.4] }],
    [1, { hip: [0.62, -0.07], lean: 32, bend: 14, head: -18, l: [0.13, 0.07, 0.1, 0], r: [-0.13, 0.07, 0.05, 0], L: [0.32, 0.62, 0.34], R: [-0.32, 0.62, 0.32] }]
  ],
  roll: [
    [0, { hip: [0.7, -0.02], lean: 34, bend: 20, l: [0.13, 0.07, 0.1, 0], r: [-0.13, 0.07, 0.02, 0], L: [0.32, 0.6, 0.5], R: [-0.32, 0.6, 0.48] }],
    [0.16, { hip: [0.64, 0.04], lean: 78, bend: 46, head: 40, tuck: 0.1, l: [0.12, 0.15, -0.14, 40], r: [-0.12, 0.16, -0.24, 50], L: [0.24, 0.08, 0.5], R: [-0.24, 0.08, 0.48] }],
    [0.3, { hip: [0.65, 0.02], lean: 138, bend: 62, head: 58, tuck: 0.8, l: [0.12, 0.3, -0.2, 40], r: [-0.12, 0.3, -0.3, 50], L: [0.24, 0.08, 0.4], R: [-0.24, 0.08, 0.38] }],
    [0.44, { hip: [0.33, 0.02], lean: 200, bend: 62, head: 50, tuck: 1 }],
    [0.64, { hip: [0.17, 0], lean: 278, bend: 50, head: 44, tuck: 1 }],
    [0.82, { hip: [0.32, -0.12], lean: 334, bend: 40, head: 16, tuck: 0.2, l: [0.13, 0.07, 0.12, 0], r: [-0.13, 0.07, 0.04, 0], L: [0.3, 0.55, 0.45], R: [-0.3, 0.55, 0.43] }],
    [1, { hip: [0.62, -0.05], lean: 388, bend: 16, head: -14, l: [0.13, 0.07, 0.1, 0], r: [-0.13, 0.07, 0, 0], L: [0.3, 0.8, 0.32], R: [-0.3, 0.8, 0.26] }]
  ]
};
const HIP = 1, LEAN = 3, BEND = 4, HEAD = 5, TILT = 6, TWIST = 7, TUCK = 8, FEET = 9, HANDS = 17, SIZE = 23;
const row = ([p, o]) => {
  const k = { ...STAND, ...o };
  return [p, ...k.hip, k.lean, k.bend, k.head, k.tilt, k.twist, k.tuck, ...k.l, ...k.r, ...k.L, ...k.R];
};
const KEYS = Object.fromEntries(Object.entries(POSES).map(([n, keys]) => [n, keys.map(row)])), REACH = row([0, HANG]);

function sample(keys, p, out) {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], z = keys[i - 1] ?? a, c = keys[i + 2] ?? b, d = b[0] - a[0], t = (p - a[0]) / d, u = 1 - t;
  for (let k = 1; k < SIZE; k++) {
    const v = (b[k] - z[k]) / (b[0] - z[0]) * d, w = (c[k] - a[k]) / (c[0] - a[0]) * d;
    out[k] = u * u * ((1 + 2 * t) * a[k] + t * v) + t * t * ((3 - 2 * t) * b[k] - u * w);
  }
}

const loop = (keys, p) => {
  const n = keys.length, i = Math.floor(p * n) % n, t = ss(0, 1, p * n % 1), b = keys[(i + 1) % n];
  return keys[i].map((v, k) => v + (b[k] - v) * t);
};
const ARMS = [[0.1, 1.02, 0.02], [0.42, 0.86, 0.1], [0.5, 0.52, 0.2], [0.17, 0.32, 0.27], [0.1, 0.62, 0.17]];
const LEGS = [[0.09, -0.85, -0.02, 70], [0.09, -0.85, -0.02, 70], [0.13, -0.74, 0.02, 60], [0.25, -0.42, -0.06, 10], [0.42, -0.66, 0, 0]];
const swimming = ({ kind, phase = 0, tip = 0, t = 0, high = 0 }) => {
  if (kind === "tread" || kind === "hover") {
    const a = phase * 1.5, c = phase * 1.9, up = kind === "hover" ? 0.25 : 0.06, scull = 0.13 * sin(a);
    const foot = (s, b) => [s * (0.15 + 0.07 * sin(b)), 0.12 + 0.08 * cos(b), -0.06 + 0.17 * cos(b), 28];
    return [0, 0.85 + up + 0.02 * sin(a), 0, 14 + up * 60, 4, -10, 0, 5 * sin(c), 0, ...foot(1, c).map((v, i) => i === 1 ? v + up : v), ...foot(-1, c + PI).map((v, i) => i === 1 ? v + up : v), 0.44 + scull, 1.16 + up, 0.34, -0.44 - scull, 1.16 + up, 0.34];
  }
  const plunge = kind === "plunge", go = plunge ? ss(0.1, 0.5, t) : 1, lean = (plunge ? 12 + 128 * ss(0.12, 1, t) : kind === "crawl" ? 80 : 78) + tip * 57;
  const hip = plunge ? 0.86 + 0.34 * go : 1.2 + high, hz = 0, C = cos(lean * RAD), D = sin(lean * RAD);
  const at = (x, u, f) => [x, hip + u * C - f * D, hz + u * D + f * C];
  if (plunge) return [0, hip, hz, lean, -4, 6, 0, 0, 0, ...at(0.09, -0.82, 0), lean + 30 * go, ...at(-0.09, -0.82, 0), lean + 34 * go, ...at(0.3 - 0.2 * go, 0.4 + 0.62 * go, 0.2 - 0.16 * go), ...at(-0.3 + 0.2 * go, 0.4 + 0.62 * go, 0.2 - 0.16 * go)];
  if (kind === "breast") {
    const p = phase / (2 * PI) % 1, [x, u, f] = loop(ARMS, p), [lx, lu, lf, toe] = loop(LEGS, p), rise = 10 * ss(0.35, 0.6, p) * ss(0.95, 0.7, p);
    return [0, hip, hz, lean - rise, -5, -38 + tip * 20, 0, 0, 0, ...at(lx, lu, lf), lean + toe - rise, ...at(-lx, lu, lf), lean + toe - rise, ...at(x, u, f), ...at(-x, u, f)];
  }
  const hand = (s, a) => at(s * (0.19 + 0.13 * max(0, -sin(a))), 0.47 + 0.55 * cos(a), 0.5 * sin(a) * (sin(a) < 0 ? 0.72 : 1));
  const foot = (s, a) => [...at(s * 0.09, -0.83, 0.13 * sin(a)), lean + 60 + 16 * cos(a)];
  return [0, hip, hz, lean, -3, -34, 0, 26 * sin(phase), 0, ...foot(1, phase * 3), ...foot(-1, phase * 3 + PI), ...hand(1, phase), ...hand(-1, phase + PI)];
};

export function acting(group, bone, rest, cloth, play) {
  const bones = Object.values(bone), rests = Object.entries(rest).map(([n, q]) => [bone[n], Q().fromArray(q)]);
  const hold = () => ({ q: bones.map(Q), at: V(), cloth: [...cloth] }), raw = hold(), was = hold(), now = new Array(SIZE).fill(0);
  const take = (h) => {
    bones.forEach((b, i) => h.q[i].copy(b.quaternion));
    h.at.copy(bone.pelvis.position);
    cloth.forEach((n, i) => h.cloth[i] = n);
  };
  const back = (h, w) => {
    if (w <= 0) return;
    bones.forEach((b, i) => b.quaternion.slerp(h.q[i], w));
    bone.pelvis.position.lerp(h.at, w);
    h.cloth.forEach((n, i) => cloth[i] += (n - cloth[i]) * w);
  };
  const m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), e = new THREE.Euler(), third = V(), up = Q(), q = Q(), q2 = Q(), hips = Q();
  const at = V(), to = V(), out = V(), axis = V(), one = V(), two = V(), goal = V(), pole = V(), grip = V(), tips = V(), palm = V(), v = V();
  const basis = (x, y, r) => r.setFromRotationMatrix(m.makeBasis(x, y, third.crossVectors(x, y)));
  const turn = (b, r) => b.quaternion.copy(b.parent.getWorldQuaternion(up).invert()).multiply(r);
  const bent = (b, x, y = 0, z = 0) => b.quaternion.setFromEuler(e.set(x * RAD, y * RAD, z * RAD, "ZXY"));
  const joint = (upper, lower, end) => {
    const a = lower.position.clone().normalize(), b = end.position.clone().normalize(), n = V().crossVectors(a, b).normalize();
    return { upper, lower, a: lower.position.length(), b: end.position.length(), qa: basis(a, n, Q()).invert(), qb: basis(b, n, Q()).invert() };
  };
  const reach = (j) => {
    to.subVectors(goal, j.upper.getWorldPosition(at));
    const d = min((j.a + j.b) * 0.998, max(0.05, to.length())), k = (j.a * j.a + d * d - j.b * j.b) / (2 * j.a * d);
    to.normalize();
    out.copy(pole).addScaledVector(to, -pole.dot(to)).normalize();
    axis.crossVectors(out, to);
    one.copy(to).multiplyScalar(k).addScaledVector(out, sqrt(1 - k * k));
    two.copy(to).multiplyScalar(d).addScaledVector(one, -j.a).normalize();
    turn(j.upper, basis(one, axis, q).multiply(j.qa));
    turn(j.lower, basis(two, axis, q).multiply(j.qb));
  };
  const sides = ["l", "r"].map((s, i) => {
    const b = (n) => bone[n + "_" + s], hand = b("hand"), along = b("middle_01").position.clone().normalize();
    const across = V().subVectors(b("index_01").position, b("pinky_01").position).normalize().multiplyScalar(i ? 1 : -1), palm = V().crossVectors(across, along).normalize();
    return {
      s: i ? -1 : 1, foot: b("foot"), hand, clavicle: b("clavicle"), shoulder: b("upperarm"), twist: b("forearm_twist"),
      leg: joint(b("thigh"), b("calf"), b("foot")), arm: joint(b("upperarm"), b("lowerarm"), hand),
      flat: basis(along, palm, Q()).invert(), curl: V().crossVectors(along, palm).normalize(), fore: hand.position.clone().normalize(),
      fingers: ["index", "middle", "ring", "pinky"].flatMap((f) => [1, 2, 3].map((n) => [b(f + "_0" + n), n]))
    };
  });
  const place = (i, tuck, x, y, z) => {
    goal.fromArray(now, i).applyMatrix4(group.matrixWorld);
    if (tuck > 0) goal.lerp(v.set(x, y, z).applyMatrix4(bone.pelvis.matrixWorld), tuck);
  };
  const aim = (tuck, x, y, z) => pole.set(x, y, z).applyQuaternion(group.quaternion).lerp(v.set(x, y, z).applyQuaternion(hips), tuck);
  let float = 0;
  const solve = (edge, held, over, grips) => {
    for (const [b, r] of rests) b.quaternion.copy(r);
    cloth.fill(0);
    const tuck = min(1, max(0, now[TUCK])), fold = now[BEND] / 3, twist = now[TWIST];
    bone.pelvis.position.set(0, now[HIP], now[HIP + 1]);
    bent(bone.pelvis, now[LEAN], -twist / 2, now[TILT]);
    for (const n of ["spine_01", "spine_02", "spine_03"]) bent(bone[n], fold, twist / 2);
    bent(bone.neck_01, now[HEAD] / 2, -twist / 2);
    bent(bone.head, now[HEAD] / 2, -twist / 2, -now[TILT] / 2);
    bone.pelvis.updateWorldMatrix(true, true);
    bone.pelvis.getWorldQuaternion(hips);
    sides.forEach((o, i) => {
      const f = FEET + i * 4;
      place(f, tuck, o.s * 0.12, -0.3, 0.2);
      aim(max(tuck, float), o.s * 0.22, 0.15, 1);
      reach(o.leg);
      q2.copy(group.quaternion).multiply(q.setFromAxisAngle(v.set(1, 0, 0), now[f + 3] * RAD));
      if (tuck > 0) q2.slerp(q.setFromAxisAngle(v.set(1, 0, 0), 40 * RAD).premultiply(hips), tuck);
      turn(o.foot, q2);
      place(HANDS + i * 3, tuck, o.s * 0.2, 0, 0.4);
      const w = held[i];
      let a = 0;
      if (grips) {
        const g = grips[i];
        a = 0.5;
        tips.set(-o.s * 0.12, 1, 0).applyQuaternion(group.quaternion);
        palm.set(sin(g.a), 0, cos(g.a));
        tips.addScaledVector(palm, -palm.dot(tips)).normalize();
        goal.set(g.x, g.y, g.z).addScaledVector(palm, -0.035 - g.off).addScaledVector(tips, -0.08);
      } else if (w > 0) {
        a = ss(0.25, -0.15, o.shoulder.getWorldPosition(at).y - edge.y) * 74 * RAD;
        tips.set(-o.s * 0.22 * cos(a), sin(a), cos(a)).normalize().applyQuaternion(group.quaternion);
        palm.set(0, -cos(a), sin(a)).applyQuaternion(group.quaternion);
        palm.addScaledVector(tips, -palm.dot(tips)).normalize();
        grip.set(o.s * (over ? 0.14 : 0.23), 0, over ? 0.14 : 0).applyQuaternion(group.quaternion).add(edge);
        grip.addScaledVector(tips, 0.02 - 0.12 * sin(a)).addScaledVector(palm, -0.035);
        goal.lerp(grip, w);
      }
      const high = goal.y - o.shoulder.getWorldPosition(at).y;
      bent(o.clavicle, 0, 0, o.s * 26 * ss(-0.1, 0.45, high));
      if (float > 0.5) aim(1, o.s, -0.1, -0.5);
      else aim(tuck, o.s * (0.25 + 0.5 * ss(-0.1, 0.35, high)), -0.6, -0.5);
      reach(o.arm);
      if (w <= 0) return;
      o.hand.getWorldQuaternion(q2);
      turn(o.hand, q2.slerp(basis(tips, palm, q).multiply(o.flat), w));
      const h = o.hand.quaternion;
      o.twist.quaternion.setFromAxisAngle(o.fore, Math.atan(o.fore.dot(v.set(h.x, h.y, h.z)) / h.w));
      for (const [b, n] of o.fingers) b.quaternion.slerp(q.setFromAxisAngle(o.curl, (8 + sin(a) * [58, 34, 22][n - 1]) * RAD), w);
    });
  };
  let last = null, before = 0, left = 0, since = 0;
  const act = (name, p, edge, speed) => {
    if (name !== last || p < before) {
      if (!last && left <= 0) take(raw);
      take(was);
      last = name;
    }
    before = p;
    group.updateMatrixWorld();
    sample(KEYS[name === "jump" && !edge && speed > 1 ? "stride" : name], p, now);
    const { seconds, touch, release } = MOVES[name], over = name === "vault";
    let w = 0;
    if (edge && touch === null) {
      w = ss(0.3, 1, p);
      for (let k = 1; k < SIZE; k++) now[k] += (REACH[k] - now[k]) * w;
    } else if (edge) w = ss(touch - 0.18, touch, p) * (1 - ss(release, release + 0.12, p));
    solve(edge, [w, over ? 0 : w], over);
    back(was, 1 - ss(0, 0.1, p * seconds));
  };
  const ease = (dt) => {
    if (last) {
      take(was);
      last = null;
      left = 1;
    }
    if (left <= 0) return play();
    back(raw, 1);
    play();
    take(raw);
    left -= dt / 0.18;
    back(was, ss(0, 1, left));
  };
  const swim = (how, dt) => {
    const want = swimming(how), k = min(1, dt * 11);
    if (last !== "swim") {
      if (!last && left <= 0) take(raw);
      take(was);
      last = "swim";
      since = before = 0;
      want.forEach((v, i) => now[i] = v);
    }
    want.forEach((v, i) => now[i] += (v - now[i]) * k);
    group.updateMatrixWorld();
    float = ss(35, 60, now[LEAN]);
    solve(null, [0, 0], false);
    float = 0;
    since += dt;
    back(was, 1 - ss(0, 0.22, since));
  };
  const cling = (limbs, dt) => {
    if (last !== "scale") {
      if (!last && left <= 0) take(raw);
      take(was);
      last = "scale";
      since = before = 0;
    }
    group.updateMatrixWorld();
    const [L, R, l, r] = limbs, y = group.position.y, k = min(1, dt * 12);
    const side = (g) => v.set(g.x, g.y, g.z).applyMatrix4(m2.copy(group.matrixWorld).invert());
    const lift = min(0.12, max(-0.12, ((L.y + R.y) / 2 - y - 1.79) * 0.5)), sway = (L.y - R.y) * 14;
    const zh = (side(L).z + side(R).z) / 2, zf = (side(l).z + side(r).z) / 2, tip = max(-0.25, min(0.75, (zh - zf) / 1.5));
    const want = row([0, { hip: [0.92 + lift - 0.08 * max(0, tip), max(-0.1, min(0.4, zf - 0.28 + 0.75 * tip))], lean: 9 + Math.atan(tip) / RAD, bend: 3, head: -16 - 20 * tip, tilt: max(-7, min(7, -sway * 0.5)), twist: max(-9, min(9, -sway)) }]);
    [l, r].forEach((g, i) => {
      const f = FEET + i * 4, q = side(g);
      want[f] = q.x;
      want[f + 1] = q.y;
      want[f + 2] = q.z - 0.14 - (g.off ?? 0);
      want[f + 3] = -24;
    });
    for (let i = 1; i < SIZE; i++) now[i] = since && (i < FEET) ? now[i] + (want[i] - now[i]) * k : want[i];
    solve(null, [1, 1], false, [L, R].map((g) => ({ ...g, off: g.off ?? 0 })));
    since += dt;
    back(was, 1 - ss(0, 0.2, since));
  };
  return { act, ease, swim, cling };
}

export function reacting(group, bone) {
  const limbs = ["l", "r"].map((s, i) => ({ s: i ? -1 : 1, ...Object.fromEntries(["upperarm", "lowerarm", "hand", "thigh", "calf", "foot"].map((n) => [n, bone[n + "_" + s]])), at: V(), flat: Q() }));
  const spine = [bone.spine_01, bone.spine_02, bone.spine_03];
  const bones = [bone.pelvis, ...spine, bone.neck_01, bone.head, ...limbs.flatMap((o) => [o.upperarm, o.lowerarm, o.thigh, o.calf, o.foot])];
  const kept = bones.map(Q), hip = V(), none = Q(), up = Q(), q = Q(), a = V(), b = V(), to = V(), pole = V(), axis = V(), dir = V();
  let saved = false;
  const turn = (o, r) => {
    o.parent.getWorldQuaternion(up);
    o.quaternion.premultiply(up).premultiply(r).premultiply(up.invert());
  };
  const aim = (o, end, d, w) => {
    o.getWorldPosition(a);
    end.getWorldPosition(b).sub(a).normalize();
    turn(o, q.setFromUnitVectors(b, d).slerp(none, 1 - w));
  };
  const local = (x, y, z) => dir.set(x, y, z).normalize().applyQuaternion(group.quaternion);
  const plant = (o) => {
    o.thigh.getWorldPosition(a);
    const m = o.calf.position.length(), n = o.foot.position.length();
    to.subVectors(o.at, a);
    const d = min((m + n) * 0.998, to.length()), k = (m * m + d * d - n * n) / (2 * m * d);
    to.normalize();
    pole.set(o.s * 0.2, 0, 1).applyQuaternion(group.quaternion);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    dir.copy(to).multiplyScalar(k).addScaledVector(pole, sqrt(max(0, 1 - k * k)));
    aim(o.thigh, o.calf, dir, 1);
    o.calf.getWorldPosition(a);
    aim(o.calf, o.foot, dir.subVectors(o.at, a).normalize(), 1);
    o.foot.quaternion.copy(o.foot.parent.getWorldQuaternion(up).invert()).multiply(o.flat);
  };
  const reset = () => {
    if (!saved) return;
    bones.forEach((o, i) => o.quaternion.copy(kept[i]));
    bone.pelvis.position.copy(hip);
  };
  const pose = ({ flinch, dodge, point, away, target, step }) => {
    bones.forEach((o, i) => kept[i].copy(o.quaternion));
    hip.copy(bone.pelvis.position);
    saved = true;
    if (flinch + dodge + point < 0.01 && !step) return;
    group.updateMatrixWorld(true);
    for (const o of limbs) {
      o.foot.getWorldPosition(o.at);
      o.foot.getWorldQuaternion(o.flat);
      if (!step) continue;
      const lead = (o.s > 0) === step.left, t = min(1, max(0, lead ? step.t / 0.55 : (step.t - 0.45) / 0.55)), lag = ss(0, 1, t) - ss(0, 1, step.t);
      o.at.x += (step.x1 - step.x0) * lag;
      o.at.z += (step.z1 - step.z0) * lag;
      o.at.y += 0.07 * sin(PI * t);
    }
    bone.pelvis.position.y -= 0.11 * flinch + 0.03 * dodge + (step ? 0.03 * sin(PI * step.t) : 0);
    axis.set(away.z, 0, -away.x);
    for (const o of spine) turn(o, q.setFromAxisAngle(axis, (dodge * 8 + flinch * 5) * RAD));
    axis.set(1, 0, 0).applyQuaternion(group.quaternion);
    for (const o of [bone.spine_03, bone.neck_01]) turn(o, q.setFromAxisAngle(axis, flinch * 12 * RAD));
    const side = target && a.copy(target).sub(group.position).applyQuaternion(q.copy(group.quaternion).invert()).x > 0 ? 1 : -1;
    for (const o of limbs) {
      plant(o);
      aim(o.upperarm, o.lowerarm, local(o.s * 0.5, -0.8, 0.3), dodge * 0.8);
      aim(o.lowerarm, o.hand, local(o.s * 0.15, 0.25, 0.9), dodge * 0.8);
      aim(o.upperarm, o.lowerarm, local(o.s * 0.4, -0.45, 0.75), flinch);
      aim(o.lowerarm, o.hand, local(-o.s * 0.3, 0.9, 0.3), flinch);
      if (!target || o.s !== side) continue;
      o.upperarm.getWorldPosition(a);
      aim(o.upperarm, o.lowerarm, dir.subVectors(target, a).normalize(), point);
      o.lowerarm.getWorldPosition(a);
      aim(o.lowerarm, o.hand, dir.subVectors(target, a).normalize(), point);
    }
  };
  return { reset, pose };
}
