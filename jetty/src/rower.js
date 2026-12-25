import * as THREE from "three";
const { min, max, sqrt, sin, cos, PI } = Math, RAD = PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
export const PADDLE = 1.62, GRIP = 0.5;

export function rower({ group, bone, move }) {
  const bones = Object.values(bone), kept = bones.map(Q), seen = bones.map(Q), hip = V(), seenHip = V();
  let saved = false, left = 0;
  const m = new THREE.Matrix4(), e = new THREE.Euler(), third = V(), up = Q(), q = Q(), a = V(), b = V(), to = V(), pole = V(), dir = V(), along = V(), palm = V(), goal = V();
  const basis = (x, y, r) => r.setFromRotationMatrix(m.makeBasis(x, y, third.crossVectors(x, y)));
  const world = (o, r) => o.quaternion.copy(o.parent.getWorldQuaternion(up).invert()).multiply(r);
  const bent = (o, x, y = 0, z = 0) => o.quaternion.setFromEuler(e.set(x * RAD, y * RAD, z * RAD, "ZXY"));
  const aim = (o, end, d) => {
    o.getWorldPosition(a);
    end.getWorldPosition(b).sub(a).normalize();
    o.parent.getWorldQuaternion(up);
    o.quaternion.premultiply(up).premultiply(q.setFromUnitVectors(b, d)).premultiply(up.invert());
  };
  const reach = (upper, lower, end, x, y, z) => {
    upper.getWorldPosition(a);
    const j = lower.position.length(), k = end.position.length();
    to.subVectors(goal, a);
    const d = min((j + k) * 0.998, max(0.1, to.length())), h = (j * j + d * d - k * k) / (2 * j * d);
    to.normalize();
    pole.set(x, y, z).applyQuaternion(group.quaternion);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    aim(upper, lower, dir.copy(to).multiplyScalar(h).addScaledVector(pole, sqrt(max(0, 1 - h * h))));
    lower.getWorldPosition(a);
    aim(lower, end, dir.subVectors(goal, a).normalize());
  };
  const sides = ["l", "r"].map((n, i) => {
    const f = (k) => bone[k + "_" + n], hand = f("hand"), out = f("middle_01").position.clone().normalize();
    const across = V().subVectors(f("index_01").position, f("pinky_01").position).normalize().multiplyScalar(i ? 1 : -1), face = V().crossVectors(across, out).normalize();
    return { s: i ? -1 : 1, hand, upperarm: f("upperarm"), lowerarm: f("lowerarm"), twist: f("forearm_twist"), thigh: f("thigh"), calf: f("calf"), foot: f("foot"), flat: basis(out, face, Q()).invert(), curl: V().crossVectors(out, face).normalize(), fore: hand.position.clone().normalize(), fingers: ["index", "middle", "ring", "pinky"].flatMap((k) => [1, 2, 3].map((j) => [f(k + "_0" + j), j])) };
  });
  const watch = () => {
    bones.forEach((o, i) => seen[i].copy(o.quaternion));
    seenHip.copy(bone.pelvis.position);
    left = 1;
  };
  const release = () => {
    if (!saved) return;
    bones.forEach((o, i) => o.quaternion.copy(kept[i]));
    bone.pelvis.position.copy(hip);
    saved = false;
  };
  const blend = (dt) => {
    if (left <= 0) return;
    left -= dt / 0.35;
    const w = max(0, left) ** 2 * (3 - 2 * max(0, left));
    bones.forEach((o, i) => o.quaternion.slerp(seen[i], w));
    bone.pelvis.position.lerp(seenHip, w);
  };
  const sit = (dt, { lean, twist, side, top, blade }) => {
    release();
    move(0, dt);
    bones.forEach((o, i) => kept[i].copy(o.quaternion));
    hip.copy(bone.pelvis.position);
    saved = true;
    bone.pelvis.position.set(0, 0.38, 0);
    bent(bone.pelvis, lean * 0.4 - 6);
    for (const n of ["spine_01", "spine_02", "spine_03"]) bent(bone[n], lean * 0.3 + 2, twist / 3);
    bent(bone.neck_01, -lean * 0.6, -twist / 2);
    bent(bone.head, -lean * 0.5, -twist / 2);
    group.updateMatrixWorld(true);
    const shaft = dir.subVectors(blade, top).normalize().clone(), rise = shaft.clone().negate();
    for (const o of sides) {
      goal.set(o.s * 0.13, 0.09, 0.47 + o.s * 0.05).applyMatrix4(group.matrixWorld);
      reach(o.thigh, o.calf, o.foot, o.s * 0.3, 0.6, 1);
      world(o.foot, q.copy(group.quaternion));
      const at = 0.06 + (GRIP - 0.06) * (0.5 + 0.5 * o.s * side), held = top.clone().addScaledVector(shaft, at);
      o.upperarm.getWorldPosition(a);
      along.subVectors(held, a);
      along.addScaledVector(rise, -along.dot(rise)).normalize();
      palm.crossVectors(rise, along).multiplyScalar(-o.s);
      goal.copy(held).addScaledVector(along, -0.085).addScaledVector(palm, -0.03);
      reach(o.upperarm, o.lowerarm, o.hand, o.s * 0.7, -0.6, -0.4);
      world(o.hand, basis(along, palm, q).multiply(o.flat));
      const h = o.hand.quaternion;
      o.twist.quaternion.setFromAxisAngle(o.fore, Math.atan(o.fore.dot(b.set(h.x, h.y, h.z)) / h.w));
      for (const [f, n] of o.fingers) f.quaternion.setFromAxisAngle(o.curl, [62, 78, 45][n - 1] * RAD);
    }
    blend(dt);
  };
  return { sit, watch, release, blend };
}

export function stroke(phase, power, side) {
  const c = cos(phase * 2 * PI), s = sin(phase * 2 * PI), over = 1 - Math.abs(side);
  return {
    lean: 7 + power * (7 + 8 * c),
    twist: -side * power * 14 * c,
    side,
    top: [side * 0.13, 0.94 + power * 0.05 * c + over * 0.05, 0.36 + power * 0.05 * c],
    blade: [side * 1.02, -0.38 + power * (0.12 - 0.34 * s) + 0.12 * (1 - power) + over * 0.75, 0.2 + power * 0.62 * c + over * 0.9]
  };
}
