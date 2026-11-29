import { describe, expect, it } from "vitest";
import { PASAR, pasarPlacements } from "./pasar";
import { BRIDGE, REGIONS } from "./melaka";
import { SHOPS } from "./trade";
import { HOUSES } from "./homes";

describe("the Pasar", () => {
  const list = pasarPlacements();
  it("is shops and stalls that trade and have keepers", () => {
    expect(list.length).toBeGreaterThanOrEqual(15);
    for (const p of list) {
      expect(SHOPS[p.asset]).toBeDefined();
      expect(HOUSES[p.asset]).toBeDefined();
    }
  });
  it("lies by the bridge on the town bank, all within a short walk of its middle", () => {
    expect(Math.hypot(PASAR.x - BRIDGE.x, PASAR.z - BRIDGE.z)).toBeLessThan(180);
    for (const p of list) expect(Math.hypot(-p.x - PASAR.x, p.y - PASAR.z)).toBeLessThan(70);
  });
  it("every front faces the middle", () => {
    for (const p of list) {
      const a = (p.yaw_deg * Math.PI) / 180;
      const fx = Math.sin(a);
      const fy = -Math.cos(a);
      const tx = -PASAR.x - p.x;
      const ty = PASAR.z - p.y;
      expect(fx * tx + fy * ty).toBeGreaterThan(0);
    }
  });
  it("is named on the map", () => expect(REGIONS.some((r) => r.name[0] === "Pasar")).toBe(true));
});
