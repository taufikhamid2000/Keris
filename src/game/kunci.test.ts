import { describe, expect, it } from "vitest";
import { KUNCI, lockSpot, stance } from "./kunci";

describe("silat in a fight", () => {
  it("sets the locked guard out from the player at the poses' distance", () => {
    const at = lockSpot({ x: 1, z: 1 }, { x: 1, z: 3, yaw: 0 });
    expect(at.x).toBeCloseTo(1);
    expect(at.z).toBeCloseTo(1 + KUNCI.apart);
    const same = lockSpot({ x: 0, z: 0 }, { x: 0, z: 0, yaw: Math.PI });
    expect(Math.hypot(same.x, same.z)).toBeCloseTo(KUNCI.apart);
  });
  it("parries with the tangkis, and stands in the kuda-kuda only when still with a foe near", () => {
    expect(stance(true, true, false)).toBe("tangkis");
    expect(stance(false, false, true)).toBe("kuda");
    expect(stance(false, true, true)).toBeNull();
    expect(stance(false, false, false)).toBeNull();
  });
});
