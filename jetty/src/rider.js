import * as THREE from "three";
const { min, max, sqrt, PI } = Math, RAD = PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();

export function rider({ group, bone, move }) {
  const bones = Object.values(bone), kept = bones.map(Q), from = bones.map(Q), hip = V(), fromHip = V(), fromAt = V(), fromTurn = Q();
  let saved = false;
  const m = new THREE.Matrix4(), e = new THREE.Euler(), third = V(), up = Q(), q = Q(), a = V(), b = V(), to = V(), pole = V(), dir = V(), goal = V(), along = V(), palm = V();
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
  const release = () => {
    if (!saved) return;
    bones.forEach((o, i) => o.quaternion.copy(kept[i]));
    bone.pelvis.position.copy(hip);
    saved = false;
  };
  const hold = () => {
    bones.forEach((o, i) => from[i].copy(o.quaternion));
    fromHip.copy(bone.pelvis.position);
    fromAt.copy(group.position);
    fromTurn.copy(group.quaternion);
  };
  const blend = (w) => {
    if (w >= 1) return;
    bones.forEach((o, i) => o.quaternion.slerpQuaternions(from[i], q.copy(o.quaternion), w));
    bone.pelvis.position.lerpVectors(fromHip, a.copy(bone.pelvis.position), w);
    group.position.lerpVectors(fromAt, a.copy(group.position), w);
    group.quaternion.slerpQuaternions(fromTurn, q.copy(group.quaternion), w);
  };
  const sit = (dt, { seat, turn, high, lean, twist, look, feet, hands, thumbs, knee, elbow, toe }) => {
    release();
    move(0, dt);
    bones.forEach((o, i) => kept[i].copy(o.quaternion));
    hip.copy(bone.pelvis.position);
    saved = true;
    group.quaternion.copy(turn);
    group.position.copy(seat).addScaledVector(dir.set(0, 1, 0).applyQuaternion(turn), high - 0.92);
    bone.pelvis.position.set(0, 0.92, 0);
    bent(bone.pelvis, lean * 0.45 - 4);
    for (const n of ["spine_01", "spine_02", "spine_03"]) bent(bone[n], lean * 0.18 + 2, twist / 3);
    bent(bone.neck_01, -lean * 0.45, look * 0.5 - twist / 2);
    bent(bone.head, -lean * 0.45, look * 0.5 - twist / 2);
    group.updateMatrixWorld(true);
    sides.forEach((o, i) => {
      goal.copy(feet[i]);
      reach(o.thigh, o.calf, o.foot, o.s * knee[0], knee[1], knee[2]);
      world(o.foot, q.copy(group.quaternion).multiply(up.setFromEuler(e.set(toe * RAD, o.s * 14 * RAD, 0, "YXZ"))));
      o.upperarm.getWorldPosition(a);
      const rise = pole.copy(thumbs[i]).normalize().clone();
      along.subVectors(hands[i], a);
      along.addScaledVector(rise, -along.dot(rise)).normalize();
      palm.crossVectors(rise, along).multiplyScalar(-o.s);
      goal.copy(hands[i]).addScaledVector(along, -0.085).addScaledVector(palm, -0.03);
      reach(o.upperarm, o.lowerarm, o.hand, o.s * elbow[0], elbow[1], elbow[2]);
      world(o.hand, basis(along, palm, q).multiply(o.flat));
      const h = o.hand.quaternion;
      o.twist.quaternion.setFromAxisAngle(o.fore, Math.atan(o.fore.dot(b.set(h.x, h.y, h.z)) / h.w));
      for (const [f, n] of o.fingers) f.quaternion.setFromAxisAngle(o.curl, [66, 82, 48][n - 1] * RAD);
    });
  };
  return { sit, release, hold, blend };
}
