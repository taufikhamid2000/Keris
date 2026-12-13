// A figure sat astride a horse: the library has no riding clip, so the sitting pose's legs are turned out and down
// round the barrel (astride). `saddled` then makes a rider of it: carried by the horse's back, leaning into a gallop
// and rising out of the saddle, feet in the stirrups, fists closed on the reins.
import * as THREE from "three";
import { clamp, wrapAngle } from "./logic";
import type { HorseRig } from "./horse";
import type { Rig } from "./models";

/** where the pelvis sits, in the horse's frame (feet of the horse at 0, facing +z) */
export const SEAT = new THREE.Vector3(0, 1.54, -0.04);
/** the thighs: turned out from straight ahead, and the knees dropped (radians) */
export const SPLAY = 0.72;
export const DROP = 0.42;

/** turn a bone by r, given in the figure's frame (x its left, y up, z ahead) */
function turn(figure: THREE.Object3D, bone: THREE.Object3D, r: THREE.Quaternion) {
  const f = figure.getWorldQuaternion(new THREE.Quaternion());
  const p = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  const world = f.clone().multiply(r).multiply(f.invert());
  bone.quaternion.premultiply(p.clone().invert().multiply(world).multiply(p));
}

const about = (x: number, y: number, z: number, a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), a);

/** spread a seated figure's legs astride (left is +x) */
export function spread(figure: THREE.Object3D) {
  for (const [side, sign] of [["l", 1], ["r", -1]] as const) {
    const thigh = figure.getObjectByName("thigh_" + side);
    if (!thigh) continue;
    turn(figure, thigh, about(0, 1, 0, sign * SPLAY).multiply(about(1, 0, 0, DROP)));
    // the feet point ahead again, mostly
    const foot = figure.getObjectByName("foot_" + side);
    if (foot) turn(figure, foot, about(0, 1, 0, -sign * SPLAY * 0.7));
  }
}

/** sit the rig in the saddle: `mount` is its parent, and `seat` where the pelvis goes in its frame (the horse's, as given) */
export function astride(rig: Rig, mount: THREE.Object3D, seat: THREE.Vector3 = SEAT) {
  mount.add(rig.object);
  rig.play("sit", 0);
  rig.update(0.5);
  spread(rig.object);
  mount.updateWorldMatrix(true, true);
  const pelvis = rig.object.getObjectByName("pelvis");
  if (pelvis) rig.object.position.add(seat.clone().sub(mount.worldToLocal(pelvis.getWorldPosition(new THREE.Vector3()))));
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** in the standing horse's frame, left then right: where the wrists hold the reins, and where the balls of the feet stand */
export const GRIP = [V(0.095, 1.66, 0.23), V(-0.095, 1.66, 0.23)];
export const STIRRUP = [V(0.3, 0.84, 0.19), V(-0.3, 0.84, 0.19)];
/** the right wrist with something in that hand (a blade, a torch) */
export const READY = V(-0.37, 1.84, 0.25);

const world = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

/** turn a bone by r, given in world axes */
function swing(bone: THREE.Object3D, r: THREE.Quaternion) {
  const p = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.premultiply(p.clone().invert().multiply(r).multiply(p));
  bone.updateWorldMatrix(false, true);
}

/** Two bones brought to put `end` at `target` (world), the middle joint bent toward `pole` (a world direction). */
export function reach(upper: THREE.Object3D, lower: THREE.Object3D, end: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3) {
  const a = world(upper);
  const l1 = world(lower).distanceTo(a);
  const l2 = world(end).distanceTo(world(lower));
  const to = target.clone().sub(a);
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.999);
  to.normalize();
  const cos = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const out = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
  const mid = a.clone().addScaledVector(to, l1 * cos).addScaledVector(out, l1 * Math.sqrt(1 - cos * cos));
  swing(upper, new THREE.Quaternion().setFromUnitVectors(world(lower).sub(a).normalize(), mid.clone().sub(a).normalize()));
  const at = a.clone().addScaledVector(to, d);
  swing(lower, new THREE.Quaternion().setFromUnitVectors(world(end).sub(world(lower)).normalize(), at.sub(world(lower)).normalize()));
}

/** a hand's own directions in the world: along the fingers, and out of the palm (the side the thumb is on) */
function palm(hand: THREE.Object3D, side: string) {
  const at = (n: string) => world(hand.getObjectByName(n + side)!);
  const along = at("middle_01_").sub(world(hand)).normalize();
  const out = along.clone().cross(at("index_01_").sub(at("pinky_01_"))).normalize();
  if (out.dot(at("thumb_03_").sub(world(hand))) < 0) out.negate();
  return { along, out };
}

const frame = (along: THREE.Vector3, out: THREE.Vector3) => {
  const o = out.clone().addScaledVector(along, -out.dot(along)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, o, along.clone().cross(o)));
};

/** close the fingers on something (a rein, a haft), curling toward the palm */
function fist(hand: THREE.Object3D, side: string) {
  const { along, out } = palm(hand, side);
  const axis = along.clone().cross(out).normalize();
  for (const f of ["index", "middle", "ring", "pinky"])
    for (const [i, a] of [[1, 0.95], [2, 1.15], [3, 0.8]]) {
      const b = hand.getObjectByName(`${f}_0${i}_${side}`);
      if (b) swing(b, new THREE.Quaternion().setFromAxisAngle(axis, a));
    }
}

export interface Saddled {
  /** once a frame after the horse's own update; `armed` when the right hand has something else to hold */
  update(dt: number, horse: HorseRig | null, armed?: boolean): void;
  /** where the right fist is, in the mount's frame */
  fist: THREE.Vector3;
  /** carry things slung on the back (kept beside the rig in the mount) along with the rider's chest */
  carry(things: THREE.Object3D, at: THREE.Vector3): void;
}

/** Sit `rig` astride in `mount`, whose origin is `lift` above the horse's feet (and over its middle), as a live rider. */
export function saddled(rig: Rig, mount: THREE.Object3D, lift = 0): Saddled {
  astride(rig, mount, SEAT.clone().setY(SEAT.y - lift));
  const figure = rig.object;
  mount.updateWorldMatrix(true, true);
  const bone = (n: string) => figure.getObjectByName(n);
  const sides = (["l", "r"] as const).map((s, i) => ({
    s,
    sign: i ? -1 : 1,
    arm: [bone("upperarm_" + s), bone("lowerarm_" + s), bone("hand_" + s)],
    leg: [bone("thigh_" + s), bone("calf_" + s), bone("foot_" + s)],
    ball: bone("ball_" + s),
    ankle: new THREE.Vector3(),
    foot: new THREE.Quaternion(),
  }));
  const spine = [bone("spine_01"), bone("spine_02"), bone("neck_01")];
  const chest = bone("spine_03");
  const whole = sides.every((s) => s.ball && [...s.arm, ...s.leg].every(Boolean)) && spine.every(Boolean) && !!chest;
  const out: Saddled = { update: () => {}, fist: GRIP[1].clone().setY(GRIP[1].y - lift), carry: () => {} };
  if (!whole) return out;
  const mountQ = mount.getWorldQuaternion(new THREE.Quaternion());
  for (const s of sides) {
    fist(s.arm[2]!, s.s);
    // how the foot sits on its ball, in the mount's frame
    s.ankle.copy(mount.worldToLocal(world(s.leg[2]!)).sub(mount.worldToLocal(world(s.ball!))));
    s.foot.copy(mountQ.clone().invert().multiply(s.leg[2]!.getWorldQuaternion(new THREE.Quaternion())));
  }
  const rest: [THREE.Object3D, THREE.Quaternion][] = [];
  figure.traverse((o) => void ((o as THREE.Bone).isBone && rest.push([o, o.quaternion.clone()])));
  figure.updateMatrix();
  const sat = figure.matrix.clone();
  const chestRest = mount.matrixWorld.clone().invert().multiply(chest!.matrixWorld).invert();
  const up = new THREE.Matrix4().makeTranslation(0, lift, 0);
  const down = new THREE.Matrix4().makeTranslation(0, -lift, 0);
  const carried = new THREE.Matrix4();
  const still = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  let lean = 0;
  let free = 0;
  let clock = 0;

  out.update = (dt, horse, armed = false) => {
    const b = horse?.back?.();
    const { t, move, gal } = b ?? { t: 0, move: 0, gal: 0 };
    clock += dt;
    free = THREE.MathUtils.clamp(free + (armed ? dt : -dt) * 6, 0, 1);
    carried.copy(b?.matrix ?? still);
    // the horse's pitch under the seat, which the body partly takes up to stay upright
    const e = carried.elements;
    const tip = Math.atan2(e[6], e[5]);
    lean += (0.04 * move + 0.36 * gal - lean) * Math.min(1, dt * 4);
    const rise = Math.max(0, Math.sin(t * 2 - 1.1)) * 0.045 * gal + Math.max(0, Math.sin(t * 2 - 0.6)) * 0.012 * move * (1 - gal);
    const bend = lean + Math.sin(t - 0.7) * 0.08 * gal - tip * 0.6 + Math.sin(clock * 1.5) * 0.008;
    const sway = Math.sin(t) * 0.045 * move * (1 - gal);

    // the whole man goes with the horse's back, and lifts off it
    const m = down.clone().multiply(carried).multiply(up);
    m.elements[13] += rise;
    m.multiply(sat).decompose(figure.position, figure.quaternion, scale);
    for (const [o, q] of rest) o.quaternion.copy(q);
    mount.updateWorldMatrix(true, false);
    figure.updateMatrixWorld(true);
    turn(figure, spine[0]!, about(1, 0, 0, bend * 0.55).multiply(about(0, 0, 1, sway)));
    figure.updateMatrixWorld(true);
    turn(figure, spine[1]!, about(1, 0, 0, bend * 0.45));
    figure.updateMatrixWorld(true);
    turn(figure, spine[2]!, about(1, 0, 0, -bend * 0.65).multiply(about(0, 0, 1, -sway)));
    figure.updateMatrixWorld(true);

    mount.getWorldQuaternion(mountQ);
    const dir = (x: number, y: number, z: number) => V(x, y, z).normalize().applyQuaternion(mountQ);
    /** a point of the standing horse, carried with its back, in the world */
    const on = (p: THREE.Vector3) => mount.localToWorld(p.clone().applyMatrix4(carried).setY(p.clone().applyMatrix4(carried).y - lift));
    const turned = new THREE.Quaternion().setFromRotationMatrix(carried);
    const hands: THREE.Vector3[] = [];
    for (const s of sides) {
      // the feet stay in the irons, however the seat rises
      const ball = on(STIRRUP[s.sign > 0 ? 0 : 1]);
      reach(s.leg[0]!, s.leg[1]!, s.leg[2]!, ball.add(s.ankle.clone().applyQuaternion(turned).applyQuaternion(mountQ)), dir(s.sign * 0.7, 0.2, 1));
      const flat = mountQ.clone().multiply(turned).multiply(s.foot);
      swing(s.leg[2]!, flat.multiply(s.leg[2]!.getWorldQuaternion(new THREE.Quaternion()).invert()));

      // the hands give and take with the head's nod, and go forward in a gallop
      const grip = GRIP[s.sign > 0 ? 0 : 1].clone();
      grip.y -= 0.02 * gal;
      grip.z += 0.1 * gal + Math.sin(t * 2) * (0.018 * move + 0.03 * gal);
      const k = s.sign < 0 ? free : 0;
      grip.lerp(READY, k);
      const [upper, lower, hand] = s.arm as THREE.Object3D[];
      reach(upper, lower, hand, on(grip), dir(s.sign * (0.55 + 0.3 * k), -0.6, -0.6));
      // thumbs up, palms facing each other; the wrist's twist shared with the forearm
      const now = palm(hand, s.s);
      const want = frame(dir(-s.sign * 0.3 * (1 - k), -0.3 + 0.2 * k, 0.9), dir(-s.sign, -0.25, 0));
      const r = want.multiply(frame(now.along, now.out).invert());
      const axis = world(hand).sub(world(lower)).normalize();
      const along = axis.clone().multiplyScalar(V(r.x, r.y, r.z).dot(axis));
      const twist = new THREE.Quaternion(along.x, along.y, along.z, r.w).normalize();
      if (twist.w < 0) twist.set(-twist.x, -twist.y, -twist.z, -twist.w);
      const half = new THREE.Quaternion().slerp(twist, 0.5);
      swing(lower, half);
      swing(hand, r.multiply(half.invert()));
      const held = palm(hand, s.s);
      const knuckles = mount.worldToLocal(world(hand).addScaledVector(held.along, 0.075).addScaledVector(held.out, 0.025));
      if (s.sign < 0) out.fist.copy(knuckles);
      hands.push(knuckles.setY(knuckles.y + lift));
    }
    // with the right hand busy, both reins run to the left
    if (free > 0) hands[1].lerp(hands[0], free);
    horse?.rein?.(hands);
  };

  out.carry = (things, at) => {
    const now = mount.matrixWorld.clone().invert().multiply(chest!.matrixWorld);
    now.multiply(chestRest).multiply(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z)).decompose(things.position, things.quaternion, scale);
  };
  out.update(0, null);
  return out;
}

interface Gait {
  walk: number;
  gallop: number;
  turn: number;
  accel: number;
  drag: number;
}

/** A horse can pivot at a walk. Pull up before reversing instead of galloping in a wide arc. */
export function steerHorse(yaw: number, speed: number, aim: number | null, sprint: boolean, gait: Gait, dt: number) {
  const diff = aim === null ? 0 : wrapAngle(aim - yaw);
  const slow = clamp(1 - speed / gait.walk, 0, 1);
  const turn = gait.turn * (1 + 0.55 * slow) * dt;
  const alignment = Math.cos(diff);
  const want = aim === null ? 0 : (sprint ? gait.gallop : gait.walk) * Math.max(0, alignment);
  const brake = gait.drag * (aim === null ? 1.5 : 1 + Math.max(0, -alignment));
  return {
    yaw: yaw + clamp(diff, -turn, turn),
    speed: speed + clamp(want - speed, -brake * dt, gait.accel * dt),
  };
}
