// What the player does with their hands that the animation library has no clip for: an obor held up in the left hand,
// an overhand throw, pepper flung underhand, a sumpit raised to the mouth, and a dip to take something off the ground.
// Each is laid over whatever clip is playing (idle, walk, crouch, a strike) after the mixer has run. The hands are sent
// to points and each arm bends to reach its point (two bones, the elbow toward a pole); the back bends and turns, and
// for a pickup the hips go down while the feet stay where the clip put them. Points are given in a frame of the body
// (out toward the hand's own side, up, ahead) and placed in the world through the bones' own world places, so no
// bone's axes need to be known. Bones are found by name (the pendekar's: upperarm_l, lowerarm_l, hand_l, middle_01_l,
// spine_01..03, Head, pelvis, thigh_l, calf_l, foot_l); a figure without them is left as its clip has it.
import * as THREE from "three";
import { MANTLE, type MantlePose } from "./mantle";

export type Side = "l" | "r";
export type GestureKind = "throw" | "fling" | "blow" | "pick";

/** how long each takes (s), and when the thing leaves the hand, the dart the pipe, or the hand closes on what it takes */
export const GESTURE: Record<GestureKind, { dur: number; release: number }> = {
  throw: { dur: 0.55, release: 0.14 },
  fling: { dur: 0.45, release: 0.15 },
  blow: { dur: 0.6, release: 0.22 },
  pick: { dur: 0.8, release: 0.36 },
};

export interface Gesture {
  kind: GestureKind;
  /** seconds since it began */
  t: number;
  /** the hand it is made with (a sumpit takes both) */
  side: Side;
  /** the way it is made (a world yaw, as the player's) and, for the sumpit, the aim's rise (radians, up +) */
  yaw: number;
  pitch: number;
  /** a pickup: the spot reached for (world) */
  at: THREE.Vector3 | null;
}

/** (out, up, ahead) from the shoulder, in metres; out is toward the hand's own side */
export type V = [number, number, number];

/** the obor held up in the left hand: the fist from the shoulder, and the way the elbow points */
export const TORCH_HOLD: { hand: V; pole: V } = { hand: [0.12, -0.12, 0.28], pole: [0.5, -1, -0.25] };
/**
 * a pickup at its lowest: how far the hips go down (m), how far forward they tip and the back bends on from them
 * (radians), and how high over the spot the wrist stops (m; the fingers reach on down)
 */
export const PICK = { drop: 0.45, hinge: 0.55, bend: 0.55, over: 0.22 };
/** the gesture's own way is kept within this of where the body faces (radians), so the arm never reaches round behind */
const TURN_MAX = 1.4;

export interface Key {
  /** seconds from the start */
  at: number;
  /** how far the arm is in the gesture's pose (0: the clip's own) */
  w: number;
  hand: V;
  pole: V;
  /** the chest turned away from the throwing side (+) or toward it (-), radians */
  twist: number;
  /** the back bent forward, radians */
  bend: number;
}

const key = (at: number, w: number, hand: V, pole: V, twist: number, bend: number): Key => ({ at, w, hand, pole, twist, bend });

/** an overhand throw: drawn back past the ear, let go ahead and above it, and on down across the body */
export const THROW: Key[] = [
  key(0, 0, [0.06, 0.16, -0.22], [1, 0.2, -0.2], 0, 0),
  key(0.1, 1, [0.06, 0.16, -0.22], [1, 0.2, -0.2], -0.4, -0.08),
  key(0.17, 1, [0, 0.2, 0.42], [1, -0.1, 0], 0.15, 0.12),
  key(0.3, 1, [-0.24, -0.34, 0.3], [1, -0.3, 0.2], 0.35, 0.25),
  key(0.55, 0, [-0.24, -0.34, 0.3], [1, -0.3, 0.2], 0, 0),
];

/** pepper flung underhand: from low behind the hip, up and out ahead, the hand held there while the cloud goes */
export const FLING: Key[] = [
  key(0, 0, [0.08, -0.48, -0.12], [0.5, 0, -1], 0, 0),
  key(0.08, 1, [0.08, -0.48, -0.12], [0.5, 0, -1], -0.2, 0.05),
  key(0.17, 1, [-0.05, -0.05, 0.5], [0.6, -1, 0], 0.2, 0.15),
  key(0.28, 1, [-0.08, 0.05, 0.48], [0.6, -1, 0], 0.2, 0.12),
  key(0.45, 0, [-0.08, 0.05, 0.48], [0.6, -1, 0], 0, 0),
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const mixV = (a: V, b: V, u: number): V => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];

/** The pose `t` seconds in, eased between the keys either side. */
export function keyAt(keys: Key[], t: number): Key {
  if (t <= keys[0].at) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (t > b.at) continue;
    const a = keys[i - 1];
    const u = ease((t - a.at) / Math.max(1e-6, b.at - a.at));
    return { at: t, w: mix(a.w, b.w, u), hand: mixV(a.hand, b.hand, u), pole: mixV(a.pole, b.pole, u), twist: mix(a.twist, b.twist, u), bend: mix(a.bend, b.bend, u) };
  }
  return keys[keys.length - 1];
}

/** 0..1 through a held pose: eased in by `inT`, held, eased out from `outT` to `end` */
export function held(t: number, inT: number, outT: number, end: number): number {
  return t < inT ? ease(t / inT) : t < outT ? 1 : 1 - ease((t - outT) / Math.max(1e-6, end - outT));
}

/** how far into its pose a gesture is at its time (0 at the start and the end) */
export function gestureWeight(g: Gesture): number {
  if (g.kind === "throw") return keyAt(THROW, g.t).w;
  if (g.kind === "fling") return keyAt(FLING, g.t).w;
  if (g.kind === "blow") return held(g.t, 0.14, 0.44, GESTURE.blow.dur);
  return held(g.t, 0.3, 0.46, GESTURE.pick.dur);
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const UP = new THREE.Vector3(0, 1, 0);
const NONE = new THREE.Quaternion();
const SPINE: [string, number][] = [
  ["spine_01", 0.3],
  ["spine_02", 0.35],
  ["spine_03", 0.35],
];

/** a frame of the body: ahead and left in the world for a yaw (x += sin, z += cos, as the player moves) */
function frameOf(yaw: number, ahead: THREE.Vector3, left: THREE.Vector3) {
  ahead.set(Math.sin(yaw), 0, Math.cos(yaw));
  left.set(Math.cos(yaw), 0, -Math.sin(yaw));
}

/** (out, up, ahead) for one side, as a way in the world */
function worldOf(v: V, side: Side, ahead: THREE.Vector3, left: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const outward = side === "l" ? 1 : -1;
  return out.copy(left).multiplyScalar(v[0] * outward).addScaledVector(UP, v[1]).addScaledVector(ahead, v[2]);
}

// scratch, so a frame allocates nothing
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _pq = new THREE.Quaternion();
const _rq = new THREE.Quaternion();
const _wq = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Vector3();
const _h = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _side = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _goal = new THREE.Vector3();
const _target = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _knuckle = new THREE.Vector3();
const _shift = new THREE.Vector3();
const _gAhead = new THREE.Vector3();
const _gLeft = new THREE.Vector3();
const _bAhead = new THREE.Vector3();
const _bLeft = new THREE.Vector3();
const _knee = new THREE.Vector3();
const _rear = new THREE.Vector3();
const _front = new THREE.Vector3();
const _way = new THREE.Vector3();
const _across = new THREE.Vector3();
const _edge = new THREE.Vector3();
const _stand = new THREE.Vector3();
const _tip = new THREE.Quaternion();
const _feet = [
  { at: new THREE.Vector3(), q: new THREE.Quaternion() },
  { at: new THREE.Vector3(), q: new THREE.Quaternion() },
];

/** One figure's bones, moved over its clip each frame and put back before the mixer runs again. */
export class Poser {
  private bones = new Map<string, THREE.Object3D>();
  private kept = new Map<THREE.Object3D, { q: THREE.Quaternion; p: THREE.Vector3 }>();
  private touched: THREE.Object3D[] = [];
  /** set while a sumpit is up (`piped` this frame): where the mouth is and the way the pipe points (world) */
  readonly mouth = new THREE.Vector3();
  readonly pipeDir = new THREE.Vector3(0, 0, 1);
  piped = false;

  constructor(readonly figure: THREE.Object3D) {
    figure.traverse((o) => {
      if (o.name && !this.bones.has(o.name)) this.bones.set(o.name, o);
    });
  }

  bone(name: string): THREE.Object3D | null {
    return this.bones.get(name) ?? null;
  }

  /** Can it make the gestures at all (a figure with arms)? */
  get able(): boolean {
    return !!this.bone("upperarm_l") && !!this.bone("lowerarm_l") && !!this.bone("hand_l") && !!this.bone("upperarm_r") && !!this.bone("lowerarm_r") && !!this.bone("hand_r");
  }

  /**
   * Put back what the clip set, before the mixer runs again: it writes only the values that changed since it last
   * wrote, so a bone moved here would otherwise keep this frame's pose under a clip that holds still.
   */
  restore() {
    for (const o of this.touched) {
      const k = this.kept.get(o)!;
      o.quaternion.copy(k.q);
      o.position.copy(k.p);
    }
    this.touched.length = 0;
  }

  private keep(o: THREE.Object3D) {
    if (this.touched.includes(o)) return;
    let k = this.kept.get(o);
    if (!k) {
      k = { q: new THREE.Quaternion(), p: new THREE.Vector3() };
      this.kept.set(o, k);
    }
    k.q.copy(o.quaternion);
    k.p.copy(o.position);
    this.touched.push(o);
  }

  /** Turn a bone by a rotation given in the world, about its own joint. */
  private rotateWorld(o: THREE.Object3D, q: THREE.Quaternion) {
    this.keep(o);
    if (o.parent) o.parent.getWorldQuaternion(_pq);
    else _pq.identity();
    _rq.copy(_pq).invert().multiply(q).multiply(_pq);
    o.quaternion.premultiply(_rq);
    o.updateWorldMatrix(false, true);
  }

  /** Turn a bone about a world axis (through its joint). */
  turn(o: THREE.Object3D, axis: THREE.Vector3, angle: number) {
    if (Math.abs(angle) < 1e-5) return;
    this.rotateWorld(o, _wq.setFromAxisAngle(axis, angle));
  }

  /** Turn a bone so that its child lies along `dir` (a way in the world), `w` of the way there. */
  aim(o: THREE.Object3D, child: THREE.Object3D, dir: THREE.Vector3, w: number) {
    child.getWorldPosition(_from).sub(o.getWorldPosition(_to));
    if (_from.lengthSq() < 1e-12 || dir.lengthSq() < 1e-12 || w <= 0) return;
    _wq.setFromUnitVectors(_from.normalize(), _to.copy(dir).normalize());
    if (w < 1) _wq.slerp(NONE, 1 - w);
    this.rotateWorld(o, _wq);
  }

  /**
   * Bend a limb of three bones (shoulder, elbow, wrist or hip, knee, ankle) so its end reaches `to` (world), the middle
   * joint toward `pole`, `w` of the way from the clip's own. Out of reach, it points straight at it.
   */
  reach(names: readonly [string, string, string], to: THREE.Vector3, pole: THREE.Vector3, w: number): boolean {
    const a = this.bone(names[0]);
    const b = this.bone(names[1]);
    const c = this.bone(names[2]);
    if (!a || !b || !c || w <= 0) return false;
    a.getWorldPosition(_s);
    b.getWorldPosition(_e);
    c.getWorldPosition(_h);
    const la = _s.distanceTo(_e);
    const lb = _e.distanceTo(_h);
    _dir.copy(to).sub(_s);
    let d = _dir.length();
    if (d < 1e-6 || la < 1e-6 || lb < 1e-6) return false;
    _dir.divideScalar(d);
    d = Math.min(Math.max(d, Math.abs(la - lb) + 1e-4), la + lb - 1e-4);
    // the middle joint: along the line by x, and off it toward the pole by h
    const x = (la * la - lb * lb + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, la * la - x * x));
    _side.copy(pole).addScaledVector(_dir, -pole.dot(_dir));
    if (_side.lengthSq() < 1e-10) _side.set(0, -1, 0).addScaledVector(_dir, _dir.y);
    if (_side.lengthSq() < 1e-10) _side.set(1, 0, 0);
    _side.normalize();
    _mid.copy(_s).addScaledVector(_dir, x).addScaledVector(_side, h).sub(_s);
    _goal.copy(_s).addScaledVector(_dir, d);
    this.aim(a, b, _mid, w);
    this.aim(b, c, _goal.sub(b.getWorldPosition(_e)), w);
    return true;
  }

  /** Move a bone by a world offset (its children with it). */
  private shift(o: THREE.Object3D, by: THREE.Vector3) {
    this.keep(o);
    const at = o.getWorldPosition(_to).add(by);
    o.position.copy(o.parent ? o.parent.worldToLocal(at) : at);
    o.updateWorldMatrix(false, true);
  }

  /** Give a bone this rotation in the world. */
  private setWorldQuat(o: THREE.Object3D, q: THREE.Quaternion) {
    this.keep(o);
    if (o.parent) o.parent.getWorldQuaternion(_pq);
    else _pq.identity();
    o.quaternion.copy(_pq.invert().multiply(q));
    o.updateWorldMatrix(false, true);
  }

  /** where the hand holds something (world): between the wrist and the knuckles */
  grip(side: Side, out: THREE.Vector3): THREE.Vector3 | null {
    const hand = this.bone(`hand_${side}`);
    if (!hand) return null;
    hand.getWorldPosition(out);
    const k = this.bone(`middle_01_${side}`);
    if (k) out.lerp(k.getWorldPosition(_knuckle), 0.6);
    return out;
  }

  /** which way the forearm points (world, unit), for what the hand holds */
  forearm(side: Side, out: THREE.Vector3): THREE.Vector3 | null {
    const lo = this.bone(`lowerarm_${side}`);
    const hand = this.bone(`hand_${side}`);
    if (!lo || !hand) return null;
    return hand.getWorldPosition(out).sub(lo.getWorldPosition(_knuckle)).normalize();
  }

  /** the end of one arm to a point given from its shoulder in a frame */
  private reachFrom(side: Side, hand: V, pole: V, w: number, ahead: THREE.Vector3, left: THREE.Vector3) {
    const up = this.bone(`upperarm_${side}`);
    if (!up) return;
    up.getWorldPosition(_target).add(worldOf(hand, side, ahead, left, _pole));
    worldOf(pole, side, ahead, left, _pole);
    this.reach([`upperarm_${side}`, `lowerarm_${side}`, `hand_${side}`], _target, _pole, w);
  }

  /** The hips down by `drop` (m) and tipped forward by `hinge` (radians), the knees bending so the feet stay where the clip has them. */
  private crouch(drop: number, hinge: number, ahead: THREE.Vector3, left: THREE.Vector3) {
    const pelvis = this.bone("pelvis");
    if (!pelvis || drop <= 0) return;
    const sides: Side[] = ["l", "r"];
    sides.forEach((sd, i) => {
      const foot = this.bone(`foot_${sd}`);
      if (!foot) return;
      foot.getWorldPosition(_feet[i].at);
      foot.getWorldQuaternion(_feet[i].q);
    });
    this.shift(pelvis, _shift.set(0, -drop, 0));
    this.turn(pelvis, left, hinge);
    sides.forEach((sd, i) => {
      const foot = this.bone(`foot_${sd}`);
      if (!foot) return;
      // the knee forward and a little out over the toes
      _knee.copy(ahead).addScaledVector(left, sd === "l" ? 0.2 : -0.2);
      this.reach([`thigh_${sd}`, `calf_${sd}`, `foot_${sd}`], _feet[i].at, _knee, 1);
      this.setWorldQuat(foot, _feet[i].q);
    });
  }

  /**
   * Over a ledge (mantle.ts): the hands on its edge, the hips kept outside it until they are over the top, then one
   * foot up onto it and the other after, coming down where the standing clip will have them at `to`.
   */
  mantle(c: { from: THREE.Vector3; to: THREE.Vector3; lip: number }, feet: THREE.Vector3, yaw: number, m: MantlePose) {
    const pelvis = this.bone("pelvis");
    if (!pelvis) return;
    this.figure.updateWorldMatrix(true, true);
    _way.copy(c.to).sub(c.from).setY(0);
    if (_way.lengthSq() < 1e-6) _way.set(Math.sin(yaw), 0, Math.cos(yaw));
    _way.normalize();
    _across.set(_way.z, 0, -_way.x);
    _edge.copy(c.from).addScaledVector(_way, c.lip).setY(c.to.y);
    const past = (v: THREE.Vector3) => (v.x - _edge.x) * _way.x + (v.z - _edge.z) * _way.z;
    const sides: Side[] = ["l", "r"];
    // where the clip has the feet under the body, before the hips move
    sides.forEach((sd, i) => {
      const foot = this.bone(`foot_${sd}`);
      if (!foot) return;
      foot.getWorldPosition(_feet[i].at);
      foot.getWorldQuaternion(_feet[i].q);
    });
    const back = Math.min(0, -MANTLE.hang - past(pelvis.getWorldPosition(_mid))) * (1 - m.over);
    this.shift(pelvis, _shift.copy(_way).multiplyScalar(back * m.w).setY(-m.drop * m.w));
    this.turn(pelvis, _across, m.lean * 0.4 * m.w);
    for (const [name, share] of SPINE) {
      const b = this.bone(name);
      if (b) this.turn(b, _across, m.lean * 0.6 * share * m.w);
    }
    sides.forEach((sd, i) => {
      const foot = this.bone(`foot_${sd}`);
      if (!foot) return;
      const step = sd === "r" ? m.lead : m.trail;
      const at = _feet[i].at;
      // standing: the same place under the body once it has arrived
      _stand.copy(at).sub(feet).add(c.to);
      // hanging: under the hips and clear of the wall, toes down
      at.addScaledVector(_way, back);
      at.addScaledVector(_way, Math.min(0, -MANTLE.hang - past(at)));
      const top = Math.max(at.y, _stand.y + 0.1 * Math.sin(Math.PI * step.ahead));
      const y = at.y + (top - at.y) * step.up;
      at.lerp(_stand, step.ahead).setY(y);
      _knee.copy(_way).addScaledVector(_across, sd === "l" ? 0.2 : -0.2);
      this.reach([`thigh_${sd}`, `calf_${sd}`, `foot_${sd}`], at, _knee, m.w);
      _tip.setFromAxisAngle(_across, 0.6 * (1 - step.up) * m.w).multiply(_feet[i].q);
      this.setWorldQuat(foot, _tip);
    });
    if (m.hands <= 0) return;
    for (const sd of sides) {
      _target.copy(_edge).addScaledVector(_across, sd === "l" ? 0.22 : -0.22).addScaledVector(_way, 0.04);
      _target.y += 0.04;
      worldOf([0.8, -0.6, -0.5], sd, _way, _across, _pole);
      this.reach([`upperarm_${sd}`, `lowerarm_${sd}`, `hand_${sd}`], _target, _pole, m.hands);
    }
  }

  /** The knees giving by `drop` (m) as the feet land, the back folding a little over them. */
  land(yaw: number, drop: number) {
    if (drop <= 0.001) return;
    this.figure.updateWorldMatrix(true, true);
    frameOf(yaw, _bAhead, _bLeft);
    const lean = MANTLE.fold * drop;
    this.crouch(drop, lean * 0.4, _bAhead, _bLeft);
    for (const [name, share] of SPINE) {
      const b = this.bone(name);
      if (b) this.turn(b, _bLeft, lean * 0.6 * share);
    }
  }

  /**
   * Lay this frame's hands and back over the clip. `yaw` is the way the body faces, `torch` how far the left arm is
   * up holding the obor (0..1), `gest` the gesture being made, if any; `feetY` the ground under the player (a pickup
   * with no spot reaches for the ground there).
   */
  apply(s: { yaw: number; torch: number; gest: Gesture | null; feetY: number }) {
    this.piped = false;
    this.figure.updateWorldMatrix(true, true);
    const g = s.gest;
    frameOf(s.yaw, _bAhead, _bLeft);
    frameOf(g ? s.yaw + Math.min(TURN_MAX, Math.max(-TURN_MAX, wrap(g.yaw - s.yaw))) : s.yaw, _gAhead, _gLeft);
    let bend = 0;
    let twist = 0;
    let arm: Key | null = null;
    let w = 0;
    if (g) {
      w = gestureWeight(g);
      if (g.kind === "throw" || g.kind === "fling") {
        arm = keyAt(g.kind === "throw" ? THROW : FLING, g.t);
        bend = arm.bend;
        // turned away from the throwing hand is to the left for the right hand
        twist = arm.twist * (g.side === "r" ? 1 : -1);
      } else if (g.kind === "blow") bend = 0.06 * w;
      else {
        bend = PICK.bend * w;
        this.crouch(PICK.drop * w, PICK.hinge * w, _gAhead, _gLeft);
      }
    }
    // the back: bent forward and turned, a share at each joint
    for (const [name, share] of SPINE) {
      const b = this.bone(name);
      if (!b) continue;
      this.turn(b, _gLeft, bend * share);
      this.turn(b, UP, twist * share);
    }
    // the obor up in the left hand (a throw with that hand takes the arm on from there)
    if (s.torch > 0) this.reachFrom("l", TORCH_HOLD.hand, TORCH_HOLD.pole, s.torch, _bAhead, _bLeft);
    if (!g || w <= 0) return;
    if (arm) this.reachFrom(g.side, arm.hand, arm.pole, w, _gAhead, _gLeft);
    else if (g.kind === "blow") this.raisePipe(g, w);
    else {
      const to = g.at ? _target.copy(g.at) : this.figure.getWorldPosition(_target).addScaledVector(_gAhead, 0.45).addScaledVector(_gLeft, g.side === "l" ? 0.12 : -0.12).setY(s.feetY);
      to.y += PICK.over;
      worldOf([0.7, 0.2, -0.6], g.side, _gAhead, _gLeft, _pole);
      this.reach([`upperarm_${g.side}`, `lowerarm_${g.side}`, `hand_${g.side}`], to, _pole, w);
    }
  }

  /** both hands on the sumpit, its end at the mouth, along the aim */
  private raisePipe(g: Gesture, w: number) {
    const head = this.bone("Head");
    if (!head) return;
    head.getWorldPosition(this.mouth).addScaledVector(_gAhead, 0.1).addScaledVector(UP, 0.03);
    this.pipeDir.copy(_gAhead).multiplyScalar(Math.cos(g.pitch)).addScaledVector(UP, Math.sin(g.pitch)).normalize();
    this.piped = true;
    // the wrists sit a hand's breadth under the pipe: the right by the mouth, the left along it
    _rear.copy(this.mouth).addScaledVector(this.pipeDir, 0.1).addScaledVector(UP, -0.06);
    _front.copy(this.mouth).addScaledVector(this.pipeDir, 0.42).addScaledVector(UP, -0.06);
    this.reach(["upperarm_r", "lowerarm_r", "hand_r"], _rear, worldOf([0.7, -1, -0.2], "r", _gAhead, _gLeft, _pole), w);
    this.reach(["upperarm_l", "lowerarm_l", "hand_l"], _front, worldOf([0.6, -1, 0], "l", _gAhead, _gLeft, _pole), w);
  }
}
