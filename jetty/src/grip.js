import * as THREE from "three";
const { min, max, sqrt, PI } = Math, RAD = PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const m = new THREE.Matrix4(), third = V(), up = Q(), q = Q(), a = V(), b = V(), to = V(), pole = V(), dir = V(), goal = V(), along = V(), palm = V(), fist = Q();
const basis = (x, y, r) => r.setFromRotationMatrix(m.makeBasis(x, y, third.crossVectors(x, y)));

export function grips({ group, bone }) {
  const aim = (o, end, d) => {
    o.getWorldPosition(a);
    end.getWorldPosition(b).sub(a).normalize();
    o.parent.getWorldQuaternion(up);
    o.quaternion.premultiply(up).premultiply(q.setFromUnitVectors(b, d)).premultiply(up.invert());
    o.updateMatrixWorld(true);
  };
  const sides = ["l", "r"].map((n, i) => {
    const f = (k) => bone[k + "_" + n], hand = f("hand"), out = f("middle_01").position.clone().normalize();
    const across = V().subVectors(f("index_01").position, f("pinky_01").position).normalize().multiplyScalar(i ? 1 : -1), face = V().crossVectors(across, out).normalize();
    return { s: i ? -1 : 1, hand, upperarm: f("upperarm"), lowerarm: f("lowerarm"), twist: f("forearm_twist"), flat: basis(out, face, Q()).invert(), out, face, curl: V().crossVectors(out, face).normalize(), fore: hand.position.clone().normalize(), fingers: ["index", "middle", "ring", "pinky"].flatMap((k, n) => [1, 2, 3].map((j) => [f(k + "_0" + j), j, n])), thumb: [1, 2, 3].map((j) => f("thumb_0" + j)), rest: null };
  });
  const hold = (i, at, rise, { curl = 1, elbow = [0.7, -0.8, -0.3], reach = null, deep = 0.085, off = 0.03, w = 1 } = {}) => {
    const o = sides[i], kept = w < 1 ? [o.upperarm, o.lowerarm, o.hand, o.twist, ...o.fingers.map((f) => f[0]), ...o.thumb].map((k) => [k, k.quaternion.clone()]) : null;
    group.updateMatrixWorld(true);
    o.upperarm.getWorldPosition(a);
    const r = dir.copy(rise).normalize().clone();
    reach ? along.copy(reach) : along.subVectors(at, a);
    along.addScaledVector(r, -along.dot(r)).normalize();
    palm.crossVectors(r, along).multiplyScalar(-o.s);
    goal.copy(at).addScaledVector(along, -deep).addScaledVector(palm, -off);
    const x = o.lowerarm.position.length(), y = o.hand.position.length();
    to.subVectors(goal, a);
    const d = min((x + y) * 0.998, max(0.1, to.length())), h = (x * x + d * d - y * y) / (2 * x * d);
    to.normalize();
    pole.set(o.s * elbow[0], elbow[1], elbow[2]).applyQuaternion(group.quaternion);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    aim(o.upperarm, o.lowerarm, dir.copy(to).multiplyScalar(h).addScaledVector(pole, sqrt(max(0, 1 - h * h))));
    o.lowerarm.getWorldPosition(a);
    aim(o.lowerarm, o.hand, dir.subVectors(goal, a).normalize());
    o.hand.quaternion.copy(o.hand.parent.getWorldQuaternion(up).invert()).multiply(basis(along, palm, fist).multiply(o.flat));
    const t = o.hand.quaternion;
    o.twist.quaternion.setFromAxisAngle(o.fore, Math.atan(o.fore.dot(b.set(t.x, t.y, t.z)) / t.w));
    for (const [f, n, k] of o.fingers) f.quaternion.setFromAxisAngle(o.curl, [62 + k * 5, 84, 50][n - 1] * RAD * curl);
    o.thumb.forEach((f, n) => {
      o.rest ??= o.thumb.map((k) => k.quaternion.clone());
      f.quaternion.copy(o.rest[n]).premultiply(q.setFromAxisAngle(n ? o.curl : o.out, (n ? [0, 16, 34][n] : -o.s * 34) * RAD * curl));
    });
    if (kept) for (const [k, was] of kept) k.quaternion.slerpQuaternions(was, q.copy(k.quaternion), w);
    o.upperarm.updateMatrixWorld(true);
  };
  return { hold, sides };
}
