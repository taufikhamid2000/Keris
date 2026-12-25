import * as THREE from "three";
const { min, max, sin, cos, sqrt, abs, PI } = Math, RAD = PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const BASE = { hip: [0.87, 0], lean: 1, bend: 3, head: 4, turn: 0, l: [0.1, 0.07, 0.03, 0], r: [-0.1, 0.07, 0, 0], knee: [0.2, 0.15, 1], L: [0.25, 0.8, 0.05], R: [-0.25, 0.8, 0.05], tips: [0, -1, 0.1], palm: [-1, 0, 0], w: 0 };
const KNEEL = { l: [0.1, 0.1, 0, 72], r: [-0.1, 0.1, 0, 72], knee: [0.12, 0, 1] };
const FOLD = { L: [0.05, 1.06, 0.2], R: [-0.04, 1.09, 0.23], tips: [-1, 0.05, 0.15], palm: [0, 0, -1], w: 0.9 };
const LAP = { L: [0.13, 0.42, 0.36], R: [-0.13, 0.42, 0.36], tips: [0, -0.25, 1], palm: [0, -1, -0.25], w: 1 };
const SIT = { ...KNEEL, hip: [0.31, 0.06], lean: 2, bend: 6, head: 22, ...LAP };
const FLOOR = { hip: [0.14, -0.06], lean: -4, bend: 16, l: [-0.13, 0.08, 0.2, 30], r: [0.13, 0.07, 0.27, 30], knee: [1, 0.35, 0.25] };
export const POSES = {
  stand: {},
  takbir: { L: [0.2, 1.42, 0.16], R: [-0.2, 1.42, 0.16], tips: [0, 1, 0.05], palm: [0, 0, 1], w: 1, head: 10 },
  qiyam: { ...FOLD, head: 26 },
  rukuk: { hip: [0.86, -0.12], lean: 74, bend: 12, head: -4, L: [0.13, 0.52, 0.12], R: [-0.13, 0.52, 0.12], tips: [0, -0.9, 0.35], palm: [0, -0.35, -0.9], w: 1 },
  kneel: { ...KNEEL, hip: [0.52, 0.3], lean: 12, bend: 6, head: 16, L: [0.2, 0.42, 0.5], R: [-0.2, 0.42, 0.5] },
  sujud: { ...KNEEL, hip: [0.5, 0.36], lean: 104, bend: 28, head: -14, L: [0.22, 0.05, 0.92], R: [-0.22, 0.05, 0.92], tips: [0, 0, 1], palm: [0, -1, 0], w: 1 },
  sit: SIT,
  right: { ...SIT, turn: -68, head: 8 },
  left: { ...SIT, turn: 68, head: 8 },
  doa: { ...SIT, head: 18, L: [0.09, 0.78, 0.34], R: [-0.09, 0.78, 0.34], tips: [0, 0.55, 0.85], palm: [0, 0.85, -0.55], w: 1 },
  read: { ...FLOOR, head: 34, L: [0.17, 0.3, 0.42], R: [-0.15, 0.34, 0.5], tips: [-0.2, 0, 1], palm: [0, -1, 0], w: 0.8 },
  rest: { ...FLOOR, head: 2, L: [0.3, 0.22, 0.26], R: [-0.3, 0.22, 0.26], tips: [0, -0.2, 1], palm: [0, -1, -0.2], w: 0.9 }
};
const pack = (o) => {
  const k = { ...BASE, ...o };
  return [...k.hip, k.lean, k.bend, k.head, k.turn, ...k.l, ...k.r, ...k.knee, ...k.L, ...k.R, ...k.tips, ...k.palm, k.w];
};
const FLAT = Object.fromEntries(Object.entries(POSES).map(([n, o]) => [n, pack(o)]));
const LEAD = [["stand", 3], ["takbir", 1.8]], CYCLE = [["qiyam", 11], ["rukuk", 5], ["stand", 3], ["kneel", 1], ["sujud", 5.5], ["sit", 4], ["sujud", 5.5]];
const PRAYER = [...LEAD, ...CYCLE, ["kneel", 1], ...CYCLE, ["sit", 11], ["right", 3], ["left", 3], ["sit", 1.5], ["doa", 9], ["sit", 3]];
export const LENGTH = PRAYER.reduce((a, [, n]) => a + n, 0);

export function prayer(t) {
  let was = "stand";
  for (const [name, len] of PRAYER) {
    if (t < len) {
      const k = ss(0, name === "kneel" ? 1 : 1.5, max(0, t)), a = FLAT[was], b = FLAT[name];
      return a.map((v, i) => v + (b[i] - v) * k);
    }
    t -= len;
    was = name;
  }
  return FLAT.sit;
}
export const still = (name) => FLAT[name];
export const walking = (a) => pack({
  hip: [0.855 + 0.018 * cos(2 * a), 0], lean: 3,
  l: [0.09, 0.07 + 0.1 * max(0, -sin(a)), 0.27 * cos(a), 22 * max(0, -sin(a)) + 14 * max(0, -cos(a))],
  r: [-0.09, 0.07 + 0.1 * max(0, sin(a)), -0.27 * cos(a), 22 * max(0, sin(a)) + 14 * max(0, cos(a))],
  L: [0.26, 0.82, 0.04 - 0.17 * cos(a)], R: [-0.26, 0.82, 0.04 + 0.17 * cos(a)]
});
export const sweeping = (t) => {
  const s = sin(t * 2.1);
  return pack({ hip: [0.85, 0], lean: 14, bend: 12, head: 14, turn: 5 * s, L: [0.13 + 0.05 * s, 1.1, 0.26], R: [-0.03 + 0.13 * s, 0.82, 0.38], tips: [0, -0.3, 1], palm: [-1, 0, 0], w: 0.4 });
};
export const drumming = (hit) => pack({ lean: 5 + 5 * (1 - hit), head: 6, r: [-0.1, 0.07, -0.16, 0], l: [0.1, 0.07, 0.14, 0], L: [0.24, 0.9, 0.14], R: [-0.12 - 0.12 * hit, 1.2 + 0.34 * hit, 0.42 - 0.3 * hit] });

export function devout(group, bone) {
  const rests = Object.values(bone).map((b) => [b, b.quaternion.clone()]), k = bone.pelvis.position.y / 0.88;
  const m = new THREE.Matrix4(), e = new THREE.Euler(), third = V(), up = Q(), q = Q(), q2 = Q();
  const at = V(), to = V(), out = V(), axis = V(), one = V(), two = V(), goal = V(), pole = V(), tips = V(), palm = V();
  const basis = (x, y, r) => r.setFromRotationMatrix(m.makeBasis(x, y, third.crossVectors(x, y)));
  const turn = (b, r) => b.quaternion.copy(b.parent.getWorldQuaternion(up).invert()).multiply(r);
  const bent = (b, x, y = 0) => b.quaternion.setFromEuler(e.set(x * RAD, y * RAD, 0, "ZXY"));
  const joint = (upper, lower, end) => {
    const a = lower.position.clone().normalize(), b = end.position.clone().normalize(), n = V().crossVectors(a, b).normalize();
    return { upper, lower, a: lower.position.length(), b: end.position.length(), qa: basis(a, n, Q()).invert(), qb: basis(b, n, Q()).invert() };
  };
  const reach = (j) => {
    to.subVectors(goal, j.upper.getWorldPosition(at));
    const d = min((j.a + j.b) * 0.998, max(0.05, abs(j.a - j.b) + 0.01, to.length())), c = (j.a * j.a + d * d - j.b * j.b) / (2 * j.a * d);
    to.normalize();
    out.copy(pole).addScaledVector(to, -pole.dot(to)).normalize();
    axis.crossVectors(out, to);
    one.copy(to).multiplyScalar(c).addScaledVector(out, sqrt(max(0, 1 - c * c)));
    two.copy(to).multiplyScalar(d).addScaledVector(one, -j.a).normalize();
    turn(j.upper, basis(one, axis, q).multiply(j.qa));
    turn(j.lower, basis(two, axis, q).multiply(j.qb));
  };
  const sides = ["l", "r"].map((s, i) => {
    const b = (n) => bone[n + "_" + s], hand = b("hand"), along = b("middle_01").position.clone().normalize();
    const across = V().subVectors(b("index_01").position, b("pinky_01").position).normalize().multiplyScalar(i ? 1 : -1), flat = V().crossVectors(across, along).normalize();
    return { s: i ? -1 : 1, foot: b("foot"), hand, clavicle: b("clavicle"), shoulder: b("upperarm"), leg: joint(b("thigh"), b("calf"), b("foot")), arm: joint(b("upperarm"), b("lowerarm"), hand), flat: basis(along, flat, Q()).invert() };
  });
  const now = [...FLAT.stand];
  return (want, dt, rate = 7) => {
    const g = min(1, dt * rate);
    want.forEach((v, i) => now[i] += (v - now[i]) * g);
    for (const [b, r] of rests) b.quaternion.copy(r);
    const [hy, hz, lean, fold, head, yaw] = now, place = (i) => goal.set(now[i] * k, now[i + 1] * k, now[i + 2] * k).applyMatrix4(group.matrixWorld);
    group.updateMatrixWorld();
    bone.pelvis.position.set(0, hy * k, hz * k);
    bent(bone.pelvis, lean);
    for (const n of ["spine_01", "spine_02", "spine_03"]) bent(bone[n], fold / 3);
    bent(bone.neck_01, head / 2, yaw / 2);
    bent(bone.head, head / 2, yaw / 2);
    bone.pelvis.updateWorldMatrix(true, true);
    sides.forEach((o, i) => {
      place(6 + i * 4);
      pole.set(o.s * now[14], now[15], now[16]).applyQuaternion(group.quaternion);
      reach(o.leg);
      turn(o.foot, q2.copy(group.quaternion).multiply(q.setFromAxisAngle(axis.set(1, 0, 0), now[9 + i * 4] * RAD)));
      place(17 + i * 3);
      pole.set(o.s * 0.5, -0.6, -0.45).applyQuaternion(group.quaternion);
      reach(o.arm);
      const w = now[29];
      if (w < 0.01) return;
      tips.set(o.s * now[23], now[24], now[25]).normalize().applyQuaternion(group.quaternion);
      palm.set(o.s * now[26], now[27], now[28]).applyQuaternion(group.quaternion);
      palm.addScaledVector(tips, -palm.dot(tips)).normalize();
      o.hand.getWorldQuaternion(q2);
      turn(o.hand, q2.slerp(basis(tips, palm, q).multiply(o.flat), w));
    });
  };
}
