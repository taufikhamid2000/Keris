import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { FELLED, GROWN, growHouses, TUMBUH, wantsToGrow } from "./tumbuh";
import { HOUSES, isHeadman, toWorld, type HouseAt } from "./homes";
import { PADS } from "./pads";
import { SITES } from "./kenalan";

/** plain houses far from any road (the roads run inside the map's few hundred metres round the town) */
const far = (asset: string, x: number, y: number, yaw_deg = 0) => ({ asset, x: 3000 + x, y: 3000 + y, z: 5, yaw_deg });
/** the first spot along a line where a house of this kind wants to grow */
function wanting(asset: string, from = 0) {
  for (let k = from; ; k += 37) if (wantsToGrow(far(asset, k, 0))) return far(asset, k, 0);
}

describe("houses that have grown", () => {
  it("every grown kind is a house with doors, a pad and a stair to each door", () => {
    for (const to of Object.values(GROWN)) {
      expect(HOUSES[to].doors.length).toBe(2);
      expect(PADS[to]).toBeDefined();
      expect(HOUSES[to].stairs?.length).toBe(2);
    }
  });

  it("a grown house keeps the plain one's front door and stair, so the street in front of it is the same", () => {
    for (const [from, to] of Object.entries(GROWN)) {
      expect(HOUSES[to].doors[0]).toEqual(HOUSES[from].doors[0]);
      expect(HOUSES[to].stairs![0]).toEqual(HOUSES[from].stairs![0]);
      expect(HOUSES[to].rooms[0]).toEqual(HOUSES[from].rooms[0]);
      // and the new ground takes in the old
      const [a0, a1, b0, b1] = PADS[from];
      const [c0, c1, d0, d1] = PADS[to];
      expect(c0 <= a0 && c1 >= a1 && d0 <= b0 && d1 >= b1).toBe(true);
    }
  });

  it("a house alone on its plot grows, keeps its spot, and the list keeps its order", () => {
    const p = wanting("rumah_bujang");
    const out = growHouses([far("teratak", -500, 0), p]);
    expect(out.length).toBe(2);
    expect(out[0].asset).toBe("teratak");
    expect(out[1]).toEqual({ ...p, asset: "rumah_dapur" });
  });

  it("not every house grows: about the share wanted", () => {
    const list = Array.from({ length: 400 }, (_, k) => far("rumah_bujang", (k % 20) * 40, Math.floor(k / 20) * 40));
    const n = growHouses(list).filter((p) => p.asset === "rumah_dapur").length;
    expect(n / list.length).toBeGreaterThan(TUMBUH.share.rumah_bujang - 0.1);
    expect(n / list.length).toBeLessThan(TUMBUH.share.rumah_bujang + 0.1);
  });

  it("a neighbour, a forest tree or a road where the kitchen would go keeps the house as it was", () => {
    const p = wanting("rumah_bujang");
    // the dapur stands at +X of the house (yaw 0): Blender +x
    expect(growHouses([p, { ...p, asset: "rumah_bujang", x: p.x + 9 }])[0].asset).toBe("rumah_bujang");
    expect(growHouses([p, { ...p, asset: "pokok_hutan", x: p.x + 7, y: p.y }])[0].asset).toBe("rumah_bujang");
    // a tree well clear of it does not
    expect(growHouses([p, { ...p, asset: "pokok_hutan", x: p.x - 9, y: p.y }])[0].asset).toBe("rumah_dapur");
    // the forges and stalls placed in code count too
    expect(growHouses([p], [{ ...p, asset: "pandai_besi", x: p.x + 8 }])[0].asset).toBe("rumah_bujang");
    // wet or steep ground under the new wing
    expect(growHouses([p], [], [], (x) => x > -p.x - 4)[0].asset).toBe("rumah_bujang");
  });

  it("the family clears a few plants of its own yard where the kitchen goes, and no more", () => {
    const p = wanting("rumah_bujang");
    const yard = [
      { ...p, asset: "pokok_mempelam", x: p.x + 7, y: p.y },
      { ...p, asset: "banana_clump", x: p.x + 8.5, y: p.y + 1 },
      { ...p, asset: "pokok_rambutan", x: p.x - 8, y: p.y },
    ];
    const out = growHouses([p, ...yard]);
    expect(out.map((q) => q.asset)).toEqual(["rumah_dapur", FELLED, FELLED, "pokok_rambutan"]);
    expect(out[1].x).toBe(yard[0].x);
    // too many in the way, and it stays as it was
    const thick = Array.from({ length: TUMBUH.fell + 1 }, (_, k) => ({ ...p, asset: "banana_single", x: p.x + 5.5 + k, y: p.y }));
    expect(growHouses([p, ...thick]).map((q) => q.asset)).toEqual([p.asset, ...thick.map((q) => q.asset)]);
  });

  it("two neighbours never both grow into the same ground", () => {
    for (let k = 0; k < 60; k++) {
      const a = wanting("rumah_bujang", k * 3);
      const b = { ...a, x: a.x - 13, y: a.y + 0.5 };
      const out = growHouses([a, b]);
      const pads = out.map((p) => {
        const h: HouseAt = { i: 0, asset: p.asset, x: -p.x, y: p.z, z: p.y, yaw: (p.yaw_deg * Math.PI) / 180 };
        const [x0, x1] = PADS[p.asset];
        return [toWorld(h, x0, 0, 0).x, toWorld(h, x1, 0, 0).x].sort((u, v) => u - v);
      });
      expect(pads[0][1] < pads[1][0] || pads[1][1] < pads[0][0]).toBe(true);
    }
  });

  it("an orang besar's house always grows when it has room, and he is still at home in it", () => {
    let p = far("rumah_serambi", 0, 0);
    for (let k = 1; !isHeadman({ i: 0, asset: p.asset, x: -p.x, y: p.z, z: p.y, yaw: 0 }); k++) p = far("rumah_serambi", k * 13, 0);
    const out = growHouses([p])[0];
    expect(out.asset).toBe("rumah_besar");
    expect(isHeadman({ i: 0, asset: out.asset, x: -out.x, y: out.z, z: out.y, yaw: 0 })).toBe(true);
  });

  it("the named townsfolk's homes stay as they are", () => {
    for (const s of Object.values(SITES).filter((s) => s.asset in GROWN)) {
      const p = { asset: s.asset, x: -s.x, y: s.z, z: 5, yaw_deg: 0 };
      expect(growHouses([p], [], [{ x: s.x, z: s.z }])[0].asset).toBe(s.asset);
    }
  });
});

const dir = "public/models/world";
describe.skipIf(!fs.existsSync(`${dir}/placements.json`))("on the real map", () => {
  const placed = JSON.parse(fs.readFileSync(`${dir}/placements.json`, "utf8")) as { asset: string; x: number; y: number; z: number; yaw_deg: number }[];
  const out = growHouses(placed);

  it("a good share of the town's houses have grown, and the rest of the map is untouched", () => {
    const count = (list: typeof placed, a: string) => list.filter((p) => p.asset === a).length;
    const dapur = count(out, "rumah_dapur");
    const besar = count(out, "rumah_besar");
    console.log(`[tumbuh] rumah_dapur ${dapur} of ${count(placed, "rumah_bujang")}, rumah_besar ${besar} of ${count(placed, "rumah_serambi")}`);
    expect(dapur).toBeGreaterThan(200);
    expect(besar).toBeGreaterThan(120);
    // a few yard plants for each, never a forest tree
    const felled = out.filter((p) => p.asset === FELLED).length;
    console.log(`[tumbuh] yard plants cleared ${felled}`);
    expect(felled).toBeLessThanOrEqual((dapur + besar) * TUMBUH.fell);
    expect(out.length).toBe(placed.length);
    for (let i = 0; i < placed.length; i++) {
      if (out[i].asset === placed[i].asset) expect(out[i]).toBe(placed[i]);
      else expect(out[i].asset === FELLED || GROWN[placed[i].asset] === out[i].asset).toBe(true);
    }
  });

  it("the named townsfolk's houses are still there as they were", () => {
    for (const s of Object.values(SITES).filter((s) => s.asset in GROWN))
      expect(out.some((p) => p.asset === s.asset && Math.hypot(-p.x - s.x, p.y - s.z) < 1)).toBe(true);
  });
});
