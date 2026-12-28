import * as THREE from "three";
const { min, max, sqrt, PI } = Math, RAD = PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const ease = (t) => t * t * (3 - 2 * t);

const STAND = { hip: [0.87, 0], lean: 3, bend: 2, head: 0, l: [0.1, 0.07, 0.03, 0], r: [-0.1, 0.07, -0.05, 0], L: [0.27, 0.84, 0.1], R: [-0.27, 0.84, 0.08] };
export const BOUND = { head: 18, L: [0.07, 0.86, -0.2], R: [-0.07, 0.88, -0.22] };
export const DIVE = [
  [0, { hip: [0.84, 0], lean: 20, bend: 8, head: -12, l: [0.1, 0.07, -0.3, 45], r: [-0.1, 0.25, 0.2, 10], L: [0.3, 1.1, 0.42], R: [-0.3, 1.1, 0.42] }],
  [0.16, { hip: [0.8, 0.05], lean: 54, bend: 8, head: -34, l: [0.1, 0.22, -0.62, 70], r: [-0.1, 0.36, -0.48, 80], L: [0.26, 0.98, 0.72], R: [-0.26, 0.98, 0.72] }],
  [0.32, { hip: [0.62, 0.08], lean: 70, bend: 6, head: -34, l: [0.1, 0.34, -0.72, 90], r: [-0.1, 0.42, -0.62, 95], L: [0.2, 0.72, 0.7], R: [-0.2, 0.72, 0.7] }],
  [0.56, { hip: [0.24, 0.08], lean: 78, bend: 4, head: -36, l: [0.13, 0.18, -0.72, 95], r: [-0.13, 0.12, -0.7, 90], L: [0.24, 0.24, 0.72], R: [-0.24, 0.24, 0.72] }],
  [0.68, { hip: [0.17, 0.08], lean: 80, bend: 2, head: -30, l: [0.13, 0.1, -0.72, 90], r: [-0.13, 0.1, -0.7, 90], L: [0.25, 0.2, 0.7], R: [-0.25, 0.2, 0.7] }],
  [1.05, { hip: [0.18, 0.06], lean: 76, bend: 0, head: -34, l: [0.13, 0.1, -0.72, 90], r: [-0.14, 0.1, -0.66, 85], L: [0.25, 0.2, 0.66], R: [-0.25, 0.2, 0.66] }],
  [1.4, { hip: [0.46, -0.04], lean: 50, bend: 12, head: -26, l: [0.13, 0.07, 0.24, 0], r: [-0.13, 0.09, -0.46, 72], L: [0.24, 0.3, 0.6], R: [-0.24, 0.3, 0.6] }],
  [1.8, { hip: [0.7, -0.04], lean: 32, bend: 12, head: -14, l: [0.13, 0.07, 0.18, 0], r: [-0.13, 0.08, -0.26, 35], L: [0.26, 0.6, 0.55], R: [-0.26, 0.6, 0.55] }],
  [2.3, STAND]
];
export const FELL = [
  [0, { ...STAND, lean: 14, l: [0.1, 0.07, -0.3, 45], r: [-0.1, 0.3, 0.24, 10], L: [0.3, 1.05, 0.3], R: [-0.3, 1.05, 0.3] }],
  [0.16, { hip: [0.8, 0.1], lean: 30, bend: -10, head: -14, l: [0.1, 0.1, -0.36, 50], r: [-0.1, 0.18, 0.05, 25], L: [0.42, 1.2, 0.5], R: [-0.42, 1.2, 0.5] }],
  [0.36, { hip: [0.42, 0.16], lean: 70, bend: 0, head: -28, l: [0.1, 0.12, -0.52, 75], r: [-0.12, 0.16, -0.46, 75], L: [0.34, 0.2, 0.86], R: [-0.34, 0.2, 0.86] }],
  [0.46, { hip: [0.14, 0.16], lean: 88, bend: -2, head: -22, l: [0.13, 0.1, -0.66, 90], r: [-0.13, 0.12, -0.64, 95], L: [0.36, 0.06, 0.82], R: [-0.36, 0.06, 0.78] }],
  [0.95, { hip: [0.14, 0.16], lean: 88, bend: -3, head: -16, l: [0.13, 0.1, -0.66, 90], r: [-0.13, 0.1, -0.64, 90], L: [0.36, 0.06, 0.74], R: [-0.34, 0.06, 0.7] }],
  [1.35, { hip: [0.42, 0.04], lean: 68, bend: 10, head: -8, l: [0.11, 0.09, -0.42, 80], r: [-0.11, 0.09, -0.4, 80], L: [0.22, 0.06, 0.55], R: [-0.22, 0.06, 0.55] }],
  [1.7, { hip: [0.5, 0], lean: 34, bend: 12, head: 12, l: [0.12, 0.07, 0.24, 0], r: [-0.12, 0.09, -0.42, 72], L: [0.14, 0.62, -0.16], R: [-0.14, 0.62, -0.18] }],
  [2.1, { hip: [0.85, 0], lean: 10, bend: 8, head: 20, l: [0.1, 0.07, 0.04, 0], r: [-0.1, 0.07, -0.06, 0], L: [0.07, 0.86, -0.2], R: [-0.07, 0.88, -0.22] }]
];
export const DONE = 2.1, HIT = 0.32;

export function frame(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, A] = keys[i], [b, B] = keys[i + 1], k = ease(min(1, max(0, (t - a) / (b - a))));
  return Object.fromEntries(Object.keys(A).map((n) => [n, Array.isArray(A[n]) ? A[n].map((v, j) => v + (B[n][j] - v) * k) : A[n] + (B[n] - A[n]) * k]));
}

export function puppet({ group, bone, meshes }, rest) {
  const bones = Object.values(bone), kept = bones.map(Q), hip = V(), rests = Object.entries(rest).map(([n, q]) => [bone[n], Q().fromArray(q)]);
  const cloth = meshes.find((m) => m.morphTargetInfluences)?.morphTargetInfluences ?? [];
  let was = [], saved = false;
  const e = new THREE.Euler(), up = Q(), q = Q(), hips = Q(), a = V(), b = V(), to = V(), pole = V(), dir = V(), goal = V();
  const bent = (o, x, y = 0, z = 0) => o.quaternion.setFromEuler(e.set(x * RAD, y * RAD, z * RAD, "YXZ"));
  const turn = (o, end, d) => {
    o.getWorldPosition(a);
    end.getWorldPosition(b).sub(a).normalize();
    o.parent.getWorldQuaternion(up);
    o.quaternion.premultiply(up).premultiply(q.setFromUnitVectors(b, d)).premultiply(up.invert());
  };
  const reach = (one, two, end, x, y, z) => {
    one.getWorldPosition(a);
    const j = two.position.length(), k = end.position.length();
    to.subVectors(goal, a);
    const d = min((j + k) * 0.998, max(0.12, to.length())), h = (j * j + d * d - k * k) / (2 * j * d);
    to.normalize();
    pole.set(x, y, z).applyQuaternion(hips);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    const near = a.clone();
    turn(one, two, dir.copy(to).multiplyScalar(h).addScaledVector(pole, sqrt(max(0, 1 - h * h))));
    goal.copy(near).addScaledVector(to, d);
    two.getWorldPosition(a);
    turn(two, end, dir.subVectors(goal, a).normalize());
  };
  const m4 = new THREE.Matrix4(), third = V(), out = V(), face = V(), fist = Q(), basis = (x, y, r) => r.setFromRotationMatrix(m4.makeBasis(x, y, third.crossVectors(x, y)));
  const sides = ["l", "r"].map((n, i) => {
    const f = (k) => bone[k + "_" + n], along = f("middle_01").position.clone().normalize(), across = V().subVectors(f("index_01").position, f("pinky_01").position).normalize().multiplyScalar(i ? 1 : -1), palm = V().crossVectors(across, along).normalize();
    return { n, s: i ? -1 : 1, ...Object.fromEntries(["thigh", "calf", "foot", "upperarm", "lowerarm", "hand"].map((k) => [k, f(k)])), flat: basis(along, palm, Q()).invert(), curl: V().crossVectors(along, palm).normalize(), along, fingers: ["index", "middle", "ring", "pinky"].flatMap((k) => [1, 2, 3].map((j) => [f(k + "_0" + j), j])), thumb: [2, 3].map((j) => f("thumb_0" + j)) };
  });
  const aim = (g) => g.isVector3 ? goal.copy(g) : goal.fromArray(g).applyMatrix4(group.matrixWorld);
  const release = () => {
    if (!saved) return;
    bones.forEach((o, i) => o.quaternion.copy(kept[i]));
    bone.pelvis.position.copy(hip);
    was.forEach((n, i) => cloth[i] = n);
    saved = false;
  };
  const lay = (k, w = 1) => {
    bones.forEach((o, i) => kept[i].copy(o.quaternion));
    hip.copy(bone.pelvis.position);
    was = [...cloth];
    saved = true;
    if (w <= 0) return;
    if (k.hip) {
      for (const [o, r] of rests) o.quaternion.copy(r);
      bone.pelvis.position.set(k.hip[2] ?? 0, k.hip[0], k.hip[1]).lerpVectors(hip, bone.pelvis.position, w);
      const turned = k.turn ?? 0, twist = k.twist ?? 0;
      bent(bone.pelvis, k.lean, turned, k.tilt ?? 0);
      for (const n of ["spine_01", "spine_02", "spine_03"]) bent(bone[n], k.bend / 3, twist / 3);
      for (const n of ["neck_01", "head"]) bent(bone[n], k.head / 2, -(turned + twist) * (k.look ?? 0) / 2, -(k.tilt ?? 0) / 2);
      cloth.forEach((n, i) => cloth[i] = n * (1 - w));
    } else if (k.head) bone.neck_01.quaternion.multiply(q.setFromAxisAngle(a.set(1, 0, 0), k.head * RAD));
    group.updateMatrixWorld(true);
    bone.pelvis.getWorldQuaternion(hips);
    for (const o of sides) {
      const foot = k[o.n], hand = k[o.n.toUpperCase()];
      if (foot) {
        aim(foot.slice(0, 3));
        reach(o.thigh, o.calf, o.foot, o.s * 0.2, 0, 1);
        o.foot.parent.getWorldQuaternion(up).invert();
        o.foot.quaternion.copy(up).multiply(group.quaternion).multiply(q.setFromEuler(e.set(foot[3] * RAD, (foot[4] ?? 0) * RAD, 0, "YXZ")));
      }
      if (hand) {
        aim(hand);
        const elbow = k[o.n.toUpperCase() + "e"], hold = k[o.n.toUpperCase() + "h"];
        elbow ? reach(o.upperarm, o.lowerarm, o.hand, ...elbow) : reach(o.upperarm, o.lowerarm, o.hand, o.s * 0.5, -0.5, -0.6);
        if (hold) {
          out.set(hold[0], hold[1], hold[2]).normalize().applyQuaternion(group.quaternion);
          face.set(hold[3], hold[4], hold[5]).applyQuaternion(group.quaternion);
          face.addScaledVector(out, -face.dot(out)).normalize();
          o.hand.quaternion.copy(o.hand.parent.getWorldQuaternion(up).invert()).multiply(basis(out, face, fist).multiply(o.flat));
          for (const [f, n] of o.fingers) f.quaternion.setFromAxisAngle(o.curl, [6 + 80 * hold[6], 8 + 94 * hold[6], 5 + 62 * hold[6]][n - 1] * RAD);
          o.thumb.forEach((f, n) => f.quaternion.setFromAxisAngle(o.curl, [18, 34][n] * hold[6] * RAD));
        }
      }
    }
    if (w < 1) bones.forEach((o, i) => o.quaternion.slerpQuaternions(kept[i], q.copy(o.quaternion), w));
  };
  return { lay, release };
}

export function runner(m, hero, scale) {
  const clips = Object.fromEntries(hero.clips.filter((c) => c.name !== "idle").map((c) => [c.name, new THREE.AnimationClip("own_" + c.name, c.duration, c.tracks.filter((t) => !t.name.includes("morph")).map((t) => {
    if (!t.name.endsWith(".position")) return t;
    const own = t.clone();
    own.values = t.values.map((v) => v * scale);
    return own;
  }))]));
  const acts = { idle: m.acts.idle, walk: m.mixer.clipAction(clips.walk), run: m.mixer.clipAction(clips.run) };
  let part = 0, rest = 0, v = 0;
  const set = (n, w, t) => {
    const a = acts[n];
    if (!a.isRunning()) {
      a.play();
      a.paused = true;
    }
    a.setEffectiveWeight(w);
    a.time = t * a.getClip().duration;
  };
  return (speed, dt) => {
    v += (speed - v) * min(1, dt * 9);
    if (v < 0.03 && !speed) v = 0;
    const go = min(1, (v / 2.32) ** 0.6), run = ease(min(1, max(0, (v - 2.5) / 1.5)));
    part = go ? (part + v * dt / ((1.82 + 1.05 * run) * max(go, 0.25))) % 1 : 0;
    rest = (rest + dt / acts.idle.getClip().duration) % 1;
    set("idle", 1 - go, rest);
    set("walk", go * (1 - run), part);
    set("run", go * run, part);
    m.mixer.update(0);
  };
}
