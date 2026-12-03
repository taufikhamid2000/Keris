import { Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { reach, spread } from "./riding";

describe("reach", () => {
  // an arm of two 0.3 m bones hanging from a shoulder turned every which way
  const make = () => {
    const root = new Object3D();
    root.rotation.set(0.3, 1.2, -0.5);
    const upper = new Object3D();
    upper.rotation.set(-0.8, 0.2, 1.4);
    const lower = new Object3D();
    lower.position.set(0, -0.3, 0);
    lower.rotation.set(0.5, -0.9, 0.1);
    const end = new Object3D();
    end.position.set(0.3, 0, 0);
    root.add(upper);
    upper.add(lower);
    lower.add(end);
    root.updateMatrixWorld(true);
    return { upper, lower, end };
  };
  const at = (o: Object3D) => o.getWorldPosition(new Vector3());
  it("puts the hand on the mark, the elbow bent the way asked", () => {
    const { upper, lower, end } = make();
    const target = new Vector3(0.2, -0.25, 0.3);
    reach(upper, lower, end, target, new Vector3(0, -1, 0));
    expect(at(end).distanceTo(target)).toBeLessThan(1e-6);
    expect(at(lower).y).toBeLessThan(target.y / 2);
    expect(at(lower).length()).toBeCloseTo(0.3);
  });
  it("stretches toward a mark out of reach", () => {
    const { upper, lower, end } = make();
    reach(upper, lower, end, new Vector3(2, 0, 0), new Vector3(0, -1, 0));
    expect(at(end).x).toBeGreaterThan(0.59);
  });
});

describe("astride", () => {
  // a thigh pointing ahead, hung from a pelvis turned every which way, as a rig's bones are
  const make = (side: "l" | "r") => {
    const figure = new Object3D();
    figure.rotation.y = 1.1;
    const pelvis = new Object3D();
    pelvis.rotation.set(0.7, -0.4, 2.0);
    figure.add(pelvis);
    const thigh = new Object3D();
    thigh.name = "thigh_" + side;
    pelvis.add(thigh);
    figure.updateMatrixWorld(true);
    // the knee, straight ahead of the figure
    const knee = new Object3D();
    knee.position.copy(thigh.worldToLocal(figure.localToWorld(new Vector3(0, 0, 0.45))));
    thigh.add(knee);
    return { figure, knee };
  };
  it("takes each knee out to its own side and down", () => {
    for (const [side, sign] of [["l", 1], ["r", -1]] as const) {
      const { figure, knee } = make(side);
      spread(figure);
      figure.updateMatrixWorld(true);
      const at = figure.worldToLocal(knee.getWorldPosition(new Vector3()));
      expect(at.x * sign).toBeGreaterThan(0.2);
      expect(at.y).toBeLessThan(-0.1);
      expect(at.z).toBeGreaterThan(0.2);
    }
  });
});
