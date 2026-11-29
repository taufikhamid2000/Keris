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

describe("village stalls", () => {
  it("gives the fruit stalls out of town a mix of trades, the same every time", async () => {
    const { stallTrade } = await import("./pasar");
    const got = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const p = { asset: "gerai", x: i * 37.1, y: i * -91.3, z: 1, yaw_deg: 0 };
      const a = stallTrade(p).asset;
      expect(stallTrade(p).asset).toBe(a);
      expect(["gerai", "gerai_ikan", "gerai_sirih", "gerai_beras"]).toContain(a);
      got.add(a);
    }
    expect(got.size).toBeGreaterThan(2);
    expect(stallTrade({ asset: "kedai_kecil", x: 1, y: 2, z: 0, yaw_deg: 0 }).asset).toBe("kedai_kecil");
  });
});
