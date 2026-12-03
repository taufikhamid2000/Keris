import { Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { BUTT, holdArm, holdOf, makeHalberd, wield } from "./halberd";

const calm = { dead: false, carried: false, stun: 0, stagger: 0, flinch: 0, atk: null, alert: false, locked: false };

/** a right arm hanging: shoulder, elbow, wrist */
function arm() {
  const holder = new Object3D();
  const figure = new Object3D();
  holder.add(figure);
  const upper = new Object3D();
  upper.name = "upperarm_r";
  upper.position.set(-0.2, 1.45, 0);
  const lower = new Object3D();
  lower.name = "lowerarm_r";
  lower.position.set(0, -0.28, 0);
  const hand = new Object3D();
  hand.name = "hand_r";
  hand.position.set(0, -0.27, 0);
  figure.add(upper);
  upper.add(lower);
  lower.add(hand);
  return { holder, figure, hand };
}

describe("the guards' halberd", () => {
  it("is carried by the guard's state", () => {
    expect(holdOf(calm)).toBe("carry");
    expect(holdOf({ ...calm, alert: true })).toBe("ready");
    expect(holdOf({ ...calm, alert: true, atk: 0.2 })).toBe("thrust");
    expect(holdOf({ ...calm, stagger: 1 })).toBe("reel");
    expect(holdOf({ ...calm, locked: true, stagger: 1 })).toBe("down");
    expect(holdOf({ ...calm, dead: true })).toBe("down");
    expect(holdOf({ ...calm, dead: true, carried: true })).toBe("gone");
  });
  it("bends the arm forward under the shaft, the same however often it is asked", () => {
    const { holder, figure, hand } = arm();
    holder.rotation.y = 2.2;
    for (let i = 0; i < 3; i++) holdArm(figure);
    holder.updateWorldMatrix(true, true);
    const at = figure.worldToLocal(hand.getWorldPosition(new Vector3()));
    expect(at.z).toBeGreaterThan(0.24);
    expect(at.y).toBeLessThan(1.25);
    expect(at.y).toBeGreaterThan(1.1);
  });
  it("stands in the hand with its butt clear of the ground on patrol, and lies flat once he is down", () => {
    const { holder, figure } = arm();
    const h = makeHalberd();
    holder.add(h);
    wield(h, figure, holder, "carry");
    expect(h.position.y - BUTT).toBeGreaterThan(-0.15);
    expect(h.position.z).toBeGreaterThan(0.2);
    wield(h, figure, holder, "down");
    h.updateMatrixWorld(true);
    expect(Math.abs(h.localToWorld(new Vector3(0, 1, 0)).y - h.position.y)).toBeLessThan(1e-6);
  });
});
