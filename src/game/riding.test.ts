import { Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { spread } from "./riding";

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
