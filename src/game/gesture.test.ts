import { Object3D, Quaternion, Vector3 } from "three";
import { MANTLE, mantlePose } from "./mantle";
import { describe, expect, it } from "vitest";
import { FLING, GESTURE, PICK, Poser, THROW, TORCH_HOLD, gestureWeight, held, keyAt, type Gesture } from "./gesture";

/** a figure standing in the holder (the player's group), named as the pendekar's bones: shoulders at 1.47, feet at 0.03 */
function body() {
  const holder = new Object3D();
  const figure = new Object3D();
  holder.add(figure);
  const bone = (name: string, parent: Object3D, x: number, y: number, z: number) => {
    const o = new Object3D();
    o.name = name;
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const root = bone("root", figure, 0, 0, 0);
  const pelvis = bone("pelvis", root, 0, 0.95, 0);
  const s1 = bone("spine_01", pelvis, 0, 0.1, 0);
  const s2 = bone("spine_02", s1, 0, 0.15, 0);
  const s3 = bone("spine_03", s2, 0, 0.15, 0);
  const neck = bone("neck_01", s3, 0, 0.15, 0);
  bone("Head", neck, 0, 0.1, 0);
  for (const [sd, x] of [
    ["l", 1],
    ["r", -1],
  ] as const) {
    const up = bone(`upperarm_${sd}`, s3, 0.19 * x, 0.12, 0);
    const lo = bone(`lowerarm_${sd}`, up, 0, -0.3, 0);
    const hand = bone(`hand_${sd}`, lo, 0, -0.26, 0);
    bone(`middle_01_${sd}`, hand, 0, -0.09, 0);
    const thigh = bone(`thigh_${sd}`, pelvis, 0.1 * x, -0.05, 0);
    const calf = bone(`calf_${sd}`, thigh, 0, -0.45, 0);
    const foot = bone(`foot_${sd}`, calf, 0, -0.42, 0);
    bone(`ball_${sd}`, foot, 0, -0.03, 0.12);
  }
  holder.updateWorldMatrix(true, true);
  return { holder, figure, poser: new Poser(figure) };
}

const at = (o: Object3D) => o.getWorldPosition(new Vector3());
/** a point in the figure's own frame (x left, y up, z ahead) */
const local = (figure: Object3D, o: Object3D) => figure.worldToLocal(at(o));
const gest = (kind: Gesture["kind"], t: number, extra: Partial<Gesture> = {}): Gesture => ({ kind, t, side: "r", yaw: 0, pitch: 0, at: null, ...extra });

describe("the player's own gestures", () => {
  it("eases between the keys and holds the ends", () => {
    expect(keyAt(THROW, 0).w).toBe(0);
    expect(keyAt(THROW, 0.1).w).toBe(1);
    expect(keyAt(THROW, 0.135).hand[2]).toBeGreaterThan(-0.22);
    expect(keyAt(THROW, 9).w).toBe(0);
    expect(held(0, 0.1, 0.4, 0.6)).toBe(0);
    expect(held(0.25, 0.1, 0.4, 0.6)).toBe(1);
    expect(held(0.6, 0.1, 0.4, 0.6)).toBe(0);
    // each is over by its end, and lets go while the arm is in its pose
    for (const kind of ["throw", "fling", "blow", "pick"] as const) {
      expect(gestureWeight(gest(kind, GESTURE[kind].dur))).toBeLessThan(1e-6);
      expect(gestureWeight(gest(kind, GESTURE[kind].release))).toBeGreaterThan(0.9);
    }
    expect(THROW[THROW.length - 1].at).toBeCloseTo(GESTURE.throw.dur, 6);
    expect(FLING[FLING.length - 1].at).toBeCloseTo(GESTURE.fling.dur, 6);
  });

  it("bends an arm so the hand reaches a point, the elbow toward the pole", () => {
    const { figure, poser } = body();
    const to = new Vector3(-0.3, 1.3, 0.35);
    poser.reach(["upperarm_r", "lowerarm_r", "hand_r"], to, new Vector3(0, -1, 0), 1);
    expect(at(poser.bone("hand_r")!).distanceTo(to)).toBeLessThan(1e-3);
    const shoulder = at(poser.bone("upperarm_r")!);
    const elbow = at(poser.bone("lowerarm_r")!);
    expect(elbow.y).toBeLessThan((shoulder.y + to.y) / 2);
    // the bones keep their lengths
    expect(shoulder.distanceTo(elbow)).toBeCloseTo(0.3, 4);
    expect(local(figure, poser.bone("hand_r")!).z).toBeCloseTo(0.35, 3);
  });

  it("holds the obor up ahead in the left hand, whichever way the player faces", () => {
    const { holder, figure, poser } = body();
    holder.rotation.y = 2.2;
    poser.apply({ yaw: 2.2, torch: 1, gest: null, feetY: 0 });
    const hand = local(figure, poser.bone("hand_l")!);
    expect(hand.x).toBeCloseTo(0.19 + TORCH_HOLD.hand[0], 3);
    expect(hand.y).toBeCloseTo(1.47 + TORCH_HOLD.hand[1], 3);
    expect(hand.z).toBeCloseTo(TORCH_HOLD.hand[2], 3);
    // the right arm is left as the clip has it
    expect(local(figure, poser.bone("hand_r")!).z).toBeCloseTo(0, 6);
  });

  it("draws a throw back past the shoulder and lets it go ahead and above", () => {
    const { figure, poser } = body();
    poser.apply({ yaw: 0, torch: 0, gest: gest("throw", 0.1), feetY: 0 });
    const back = local(figure, poser.bone("hand_r")!);
    poser.restore();
    poser.apply({ yaw: 0, torch: 0, gest: gest("throw", 0.17), feetY: 0 });
    const out = local(figure, poser.bone("hand_r")!);
    expect(back.z).toBeLessThan(-0.1);
    expect(back.y).toBeGreaterThan(1.47);
    expect(out.z).toBeGreaterThan(0.3);
    expect(out.y).toBeGreaterThan(1.5);
    // a left-handed throw (the obor) is its mirror
    poser.restore();
    poser.apply({ yaw: 0, torch: 0, gest: gest("throw", 0.1, { side: "l" }), feetY: 0 });
    expect(local(figure, poser.bone("hand_l")!).x).toBeGreaterThan(0.1);
    expect(local(figure, poser.bone("hand_l")!).z).toBeLessThan(-0.1);
  });

  it("throws the way it is aimed, not the way the feet point", () => {
    const { figure, poser } = body();
    // aimed a quarter turn to the left of where the body faces
    poser.apply({ yaw: 0, torch: 0, gest: gest("throw", 0.17, { yaw: Math.PI / 2 }), feetY: 0 });
    expect(local(figure, poser.bone("hand_r")!).x).toBeGreaterThan(0.1);
  });

  it("raises the sumpit to the mouth with both hands", () => {
    const { figure, poser } = body();
    poser.apply({ yaw: 0, torch: 0, gest: gest("blow", 0.3), feetY: 0 });
    const r = local(figure, poser.bone("hand_r")!);
    const l = local(figure, poser.bone("hand_l")!);
    expect(r.y).toBeGreaterThan(1.4);
    expect(l.y).toBeGreaterThan(1.4);
    expect(l.z).toBeGreaterThan(r.z + 0.2);
    expect(poser.piped).toBe(true);
    expect(poser.mouth.y).toBeGreaterThan(1.6);
    expect(poser.pipeDir.z).toBeCloseTo(1, 3);
    // put down again, it is not up
    poser.restore();
    poser.apply({ yaw: 0, torch: 0, gest: null, feetY: 0 });
    expect(poser.piped).toBe(false);
  });

  it("goes down for a pickup with the feet where they stood, and back as the clip had it", () => {
    const { figure, poser } = body();
    const names: string[] = [];
    figure.traverse((o) => o.name && names.push(o.name));
    const was = new Map(names.map((n) => [n, { q: poser.bone(n)!.quaternion.clone(), p: poser.bone(n)!.position.clone() }]));
    const feet = ["foot_l", "foot_r"].map((n) => at(poser.bone(n)!));
    const spot = new Vector3(-0.1, 0, 0.45);
    poser.apply({ yaw: 0, torch: 1, gest: gest("pick", 0.38, { at: spot }), feetY: 0 });
    ["foot_l", "foot_r"].forEach((n, i) => expect(at(poser.bone(n)!).distanceTo(feet[i])).toBeLessThan(1e-3));
    expect(at(poser.bone("pelvis")!).y).toBeCloseTo(0.95 - PICK.drop, 3);
    // the wrist is down over the spot (as near as the arm goes), the fingers reaching on to it
    const hand = at(poser.bone("hand_r")!);
    expect(hand.y).toBeLessThan(0.4);
    expect(hand.distanceTo(spot.clone().setY(PICK.over))).toBeLessThan(0.12);
    // the foot keeps its turn in the world
    expect(poser.bone("foot_l")!.getWorldQuaternion(new Quaternion()).angleTo(new Quaternion())).toBeLessThan(1e-3);
    poser.restore();
    for (const n of names) {
      expect(poser.bone(n)!.quaternion.angleTo(was.get(n)!.q)).toBeLessThan(1e-6);
      expect(poser.bone(n)!.position.distanceTo(was.get(n)!.p)).toBeLessThan(1e-6);
    }
  });

  it("leaves a figure without the bones alone", () => {
    const figure = new Object3D();
    const poser = new Poser(figure);
    expect(poser.able).toBe(false);
    expect(() => poser.apply({ yaw: 0, torch: 1, gest: gest("pick", 0.4), feetY: 0 })).not.toThrow();
    expect(poser.grip("r", new Vector3())).toBeNull();
  });
});

describe("climbing over a ledge", () => {
  const lip = 0.45;
  /** the figure k of the way over a ledge `rise` up, moved as the engine moves it */
  const over = (b: ReturnType<typeof body>, k: number, rise: number) => {
    const from = new Vector3();
    const to = new Vector3(0, rise, 1.35);
    b.poser.restore();
    b.holder.position.set(0, rise * Math.min(1, k * 1.6), 1.35 * k * k * (3 - 2 * k));
    b.poser.mantle({ from, to, lip }, b.holder.position, 0, mantlePose(k, k * (0.35 + rise * 0.13), rise, rise - b.holder.position.y));
  };

  it("has the hands on the edge on the way up and the feet on the ledge at the end", () => {
    const b = body();
    over(b, 0.36, 2);
    for (const sd of ["l", "r"]) {
      const hand = at(b.poser.bone(`hand_${sd}`)!);
      expect(hand.y).toBeCloseTo(2.04, 2);
      expect(hand.z).toBeCloseTo(lip + 0.04, 2);
    }
    over(b, 1, 2);
    for (const sd of ["l", "r"]) {
      const foot = at(b.poser.bone(`foot_${sd}`)!);
      expect(foot.y).toBeCloseTo(2.03, 2);
      expect(foot.z).toBeCloseTo(1.35, 2);
    }
    // the knees are as bent as the landing finds them
    const hips = at(b.poser.bone("pelvis")!).y;
    b.poser.restore();
    b.poser.land(0, MANTLE.sink);
    expect(at(b.poser.bone("pelvis")!).y).toBeCloseTo(hips, 3);
  });

  it("never puts a foot or the hips through the wall, and nothing jumps from one frame to the next", () => {
    const names = ["pelvis", "Head", "hand_l", "hand_r", "foot_l", "foot_r"];
    for (const rise of [0.8, 1.4, 2.4, 3.7]) {
      const b = body();
      const dur = 0.35 + rise * 0.13;
      let was: Vector3[] | null = null;
      for (let t = 0; t <= dur; t += 1 / 120) {
        over(b, t / dur, rise);
        const now = names.map((n) => at(b.poser.bone(n)!));
        for (const i of [0, 4, 5]) if (t > 0.12 && now[i].z > lip + 0.02) expect(now[i].y, `${names[i]} at ${(t / dur).toFixed(2)} of ${rise}`).toBeGreaterThan(rise - 0.02);
        if (was) now.forEach((v, i) => expect(v.distanceTo(was![i]), `${names[i]} at ${(t / dur).toFixed(2)} of ${rise}`).toBeLessThan(0.18));
        was = now;
      }
    }
  });
});
