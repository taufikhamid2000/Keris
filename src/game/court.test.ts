import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, it } from "vitest";
import { floorUnder } from "./body";
import { COURT, Court, SEATS, courtSet, inIstana } from "./court";
import { kindOf } from "./folk";
import { toWorld, type HouseAt } from "./homes";
import type { RigTemplate } from "./models";
import { placedBoxes, solidSpans } from "./solid";

const h: HouseAt = { i: 7, asset: "istana", x: 100, y: 12, z: -50, yaw: 0.9 };
const NOON = 0.5;
const MIDNIGHT = 0.02;
/** the player at a point of the Istana's Blender frame, at a height above its origin */
const at = (bx: number, by: number, bz: number) => toWorld(h, bx, by, bz);
const outside = at(0, -40, 0);
const live = (c: Court) => c.people.filter((q) => q !== null);
const whoAt = (c: Court, who: string) => SEATS.flatMap((s, i) => (s.who === who && c.people[i] ? [c.people[i]!] : []));

describe("the Istana's court and household", () => {
  it("by day the Sultan sits in state on his throne, the court before him and the household behind", () => {
    const c = new Court();
    c.update(h, NOON, outside);
    expect(c.set).toBe("day");
    const [sultan] = whoAt(c, "sultan");
    const throne = at(0, 4.15, 2.4 + 1.595);
    expect(sultan.kind).toBe("sultan");
    expect(sultan.pose).toBe("bersila");
    expect(sultan.lie).toBe(false);
    expect(Math.hypot(sultan.x - throne.x, sultan.z - throne.z)).toBeLessThan(0.01);
    expect(sultan.y).toBeCloseTo(throne.y);
    // facing down the hall, toward its front door
    const door = at(0, -7, 0);
    expect(Math.cos(sultan.yaw - Math.atan2(door.x - sultan.x, door.z - sultan.z))).toBeGreaterThan(0.99);
    expect(whoAt(c, "chief")).toHaveLength(6);
    expect(whoAt(c, "courtier")).toHaveLength(4);
    expect(whoAt(c, "hulubalang")).toHaveLength(4);
    expect(whoAt(c, "permaisuri")).toHaveLength(1);
    expect(whoAt(c, "cook")).toHaveLength(1);
    expect(live(c)).toHaveLength(SEATS.filter((s) => s.when !== "night").length);
    expect(live(c).every((q) => !q.lie)).toBe(true);
  });

  it("by night the hall is empty but for its guard, and the Sultan and the consort sleep in their beds", () => {
    const c = new Court();
    c.update(h, MIDNIGHT, outside);
    expect(c.set).toBe("night");
    const [sultan] = whoAt(c, "sultan");
    expect(sultan.lie).toBe(true);
    expect(sultan.y).toBeCloseTo(h.y + 6.0 + 0.86 + 0.12);
    expect(whoAt(c, "permaisuri")[0].lie).toBe(true);
    expect(whoAt(c, "chief")).toHaveLength(0);
    expect(whoAt(c, "courtier")).toHaveLength(0);
    expect(whoAt(c, "hulubalang")).toHaveLength(4);
    expect(live(c)).toHaveLength(SEATS.filter((s) => s.when !== "day").length);
  });

  it("changes over only once the player is out of the Istana, the guard staying as they were", () => {
    const c = new Court();
    const inHall = at(0, -3, 2.4);
    expect(inIstana(h, inHall)).toBe(true);
    expect(inIstana(h, at(0, -14, 2.0))).toBe(true);
    // under the stilts, on the ground, is not in it
    expect(inIstana(h, at(10, 0, 0))).toBe(false);
    c.update(h, COURT.day[1] - 0.01, inHall);
    const guard = whoAt(c, "hulubalang")[0];
    const sultan = whoAt(c, "sultan")[0];
    // evening comes while the player is in the hall: the court sits on
    c.update(h, COURT.day[1] + 0.01, inHall);
    expect(c.set).toBe("day");
    expect(whoAt(c, "sultan")[0]).toBe(sultan);
    // down the stair and away from it, it is night in the Istana
    c.update(h, COURT.day[1] + 0.02, outside);
    expect(c.set).toBe("night");
    expect(whoAt(c, "sultan")[0].lie).toBe(true);
    expect(whoAt(c, "hulubalang")[0]).toBe(guard);
  });

  it("is there only near the Istana, and is found as the hour has it on coming back", () => {
    const c = new Court();
    c.update(h, NOON, outside);
    const far = { x: h.x + COURT.near + 5, y: h.y, z: h.z };
    c.update(h, NOON, far);
    expect(live(c)).toHaveLength(0);
    expect(c.set).toBeNull();
    // back at night, straight up into the hall: the night is already there
    c.update(h, MIDNIGHT, at(0, -3, 2.4));
    expect(c.set).toBe("night");
    expect(whoAt(c, "sultan")[0].lie).toBe(true);
    // and no Istana, no court
    c.update(null, NOON, outside);
    expect(live(c)).toHaveLength(0);
  });

  it("keeps to its core on Low quality", () => {
    const c = new Court(true);
    c.update(h, NOON, outside);
    expect(live(c)).toHaveLength(SEATS.filter((s) => s.core && s.when !== "night").length);
    expect(whoAt(c, "sultan")).toHaveLength(1);
    expect(live(c).length).toBeLessThan(SEATS.filter((s) => s.when !== "night").length);
  });

  it("the hour's set: the court sits from morning to Maghrib", () => {
    expect(courtSet(0.25)).toBe("night");
    expect(courtSet(0.3)).toBe("day");
    expect(courtSet(0.78)).toBe("day");
    expect(courtSet(0.8)).toBe("night");
  });

  it("the Istana's people wear their own clothes once the figure under them is in", () => {
    const tpl = {} as RigTemplate;
    expect(kindOf(0, undefined, { penghulu: tpl, woman: tpl }, false, false, "sultan")).toBe("sultan");
    expect(kindOf(2, undefined, { woman: tpl }, false, false, "dayang")).toBe("dayang");
    expect(kindOf(0, undefined, {}, false, false, "hulubalang")).toBe("hulubalang");
    // the orang besar's model not in yet: a townsman for now
    expect(kindOf(0, undefined, {}, false, false, "sultan")).toBe("man");
  });
});

const dir = "public/models/world";

async function spans(name: string) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const doc = await io.read(`${dir}/${name}.glb`);
  const pos: number[] = [];
  const e = [0, 0, 0];
  for (const node of doc.getRoot().listNodes()) {
    const w = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const a = prim.getAttribute("POSITION")!;
      const idx = prim.getIndices();
      for (let i = 0; i < (idx ?? a).getCount(); i++) {
        a.getElement(idx ? idx.getScalar(i) : i, e);
        for (let k = 0; k < 3; k++) pos.push(w[k] * e[0] + w[4 + k] * e[1] + w[8 + k] * e[2] + w[12 + k]);
      }
    }
  }
  return solidSpans(new Float32Array(pos));
}

describe.skipIf(!["istana", "balairung"].every((n) => fs.existsSync(`${dir}/${n}.glb`)))("the court in the real Istana", () => {
  it("everyone sits, stands or lies on something there: a floor, a mat, the throne's cushion, a bed", async () => {
    const boxes = [...placedBoxes(await spans("istana"), h), ...placedBoxes(await spans("balairung"), h)];
    const off: string[] = [];
    for (const s of SEATS) {
      const p = at(s.bx, s.by, s.z);
      const g = floorUnder(p.x, p.z, p.y, boxes, h.y - 1);
      if (Math.abs(g - p.y) > 0.25) off.push(`${s.who} at ${s.bx}, ${s.by}: stands at ${(s.z).toFixed(2)}, the floor there is ${(g - h.y).toFixed(2)}`);
    }
    expect(off).toEqual([]);
  }, 120000);
});
