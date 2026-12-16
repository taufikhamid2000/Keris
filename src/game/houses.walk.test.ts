// Walks the player up to every house door against the real models' shapes. Needs public/models/world (not in git):
// skipped where it is missing.
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, it } from "vitest";
import { CROUCH_H, PLAYER_R, floorUnder, lowOverhead, pushOut } from "./body";
import { HOUSES, STAIRS, toWorld, withStairs, type HouseAt } from "./homes";
import type { Box } from "./logic";
import { placedBoxes, solidSpans } from "./solid";

const dir = "public/models/world";
const names = Object.keys(HOUSES).filter((n) => HOUSES[n].doors.length);
const have = [...names, "masjid"].every((n) => fs.existsSync(`${dir}/${n}.glb`));

// All rotations use the same local geometry. Build fresh world boxes for each walk.
const geometry = new Map<string, Promise<Float32Array>>();
function spans(name: string) {
  const cached = geometry.get(name);
  if (cached) return cached;
  const result = loadSpans(name);
  geometry.set(name, result);
  return result;
}

async function loadSpans(name: string) {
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

/** walk the way (house frame) over flat ground as the engine does on foot; where the feet end up, or null if stuck */
function walk(h: HouseAt, boxes: Box[], way: number[][], y0 = 0) {
  const pts = way.map(([bx, by]) => toWorld(h, bx, by, 0));
  const p = { x: pts[0].x, y: y0, z: pts[0].z };
  let vy = 0;
  let ducked = false;
  let w = 1;
  for (let t = 0; t < 1500 && w < pts.length; t++) {
    const dx = pts[w].x - p.x;
    const dz = pts[w].z - p.z;
    const l = Math.hypot(dx, dz);
    if (l < 0.25) {
      w++;
      continue;
    }
    const s = Math.min(l, (ducked ? 1.7 : 3.4) / 60);
    p.x += (dx / l) * s;
    p.z += (dz / l) * s;
    pushOut(p, PLAYER_R, boxes, p.y, CROUCH_H);
    vy -= 20 / 60;
    p.y += vy / 60;
    const g = floorUnder(p.x, p.z, p.y, boxes, 0);
    if (p.y <= g) {
      p.y = g;
      vy = 0;
    }
    ducked = lowOverhead(p, boxes);
  }
  return w >= pts.length ? { y: p.y, ducked } : { y: p.y, ducked, stuck: [w, p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2)].join(" ") };
}

describe.skipIf(!have)("walking into the houses", () => {
  const h: HouseAt = { i: 0, asset: "", x: 0, y: 0, z: 0, yaw: 0 };
  const boxesOf = async (name: string, yaw: number) => withStairs(placedBoxes(await spans(name), { ...h, yaw }), { ...h, yaw }, HOUSES[name].stairs ?? []);

  for (const name of names)
    for (const yaw of [0, 0.7, 2.4, 3.9, 5.5])
      it(`${name} at yaw ${yaw}: up the stairs and in at the doors`, async () => {
        const boxes = await boxesOf(name, yaw);
        const at = { ...h, yaw };
        const failed: string[] = [];
        for (const d of HOUSES[name].doors) {
          const out = d.side === "S" ? -1 : 1;
          // the stair on that side nearest the door; a shop's floor-level front needs none
          const st = (HOUSES[name].stairs ?? []).filter((s) => Math.sign(s.foot - s.head) === out && Math.abs(s.bx - d.bx) < 2.5).sort((a, b) => Math.abs(a.bx - d.bx) - Math.abs(b.bx - d.bx))[0];
          const x = st ? st.bx : d.bx;
          const foot = st ? st.foot + out * 0.9 : d.by + out * 2;
          const near = d.by + out * 0.6;
          const r = walk(at, boxes, [[x, foot], [x, st ? st.head : near], [x, near], [d.bx, near], [d.bx, d.by - out * 0.8]]);
          if (r.stuck || Math.abs(r.y - d.z) > 0.35) failed.push(`${d.side} ${d.bx}: ${r.stuck ?? "ended at height " + r.y.toFixed(2)}`);
        }
        expect(failed).toEqual([]);
      });

  it("the mosque: through the gate, up the steps and into the prayer hall", async () => {
    for (const yaw of [0, (68 * Math.PI) / 180]) {
      const at = { ...h, yaw };
      const boxes = withStairs(placedBoxes(await spans("masjid"), at), at, STAIRS.masjid);
      const r = walk(at, boxes, [[0, -30], [0, -20], [0, -16], [0, -11], [0, -7]]);
      expect(r.stuck).toBeUndefined();
      expect(r.y).toBeGreaterThan(0.9);
    }
  });

  it("a crouch takes the player in under a stilt house, ducked", async () => {
    // between the posts, from the back of the one house and (a sampan lies under its back half) the front of the other
    const ways: [string, number[][]][] = [["rumah_bujang", [[0, 6], [0, 0.8]]], ["rumah_nelayan", [[1.9, -6], [1.9, -0.8]]]];
    for (const [name, way] of ways) {
      const r = walk(h, await boxesOf(name, 0), way);
      expect(r.stuck, name).toBeUndefined();
      expect(r.y, name).toBeLessThan(0.2);
      if (name === "rumah_bujang") expect(r.ducked).toBe(true);
    }
  });
});

describe.skipIf(!["rumah_dapur", "rumah_besar"].every((n) => fs.existsSync(`${dir}/${n}.glb`)))("the houses that have grown (tumbuh.ts)", () => {
  const boxesAt = async (name: string, yaw: number) => {
    const at: HouseAt = { i: 0, asset: name, x: 0, y: 0, z: 0, yaw };
    return { at, boxes: withStairs(placedBoxes(await spans(name), at), at, HOUSES[name].stairs ?? []) };
  };
  const ways: [string, string, number, number[][]][] = [
    // out of the rumah ibu's side door, down onto the selang, into the dapur past the hearth to its back door; and back
    ["rumah_dapur", "ibu to dapur", 1.6, [[0, -1.0], [1.5, -1.3], [2.6, -1.3], [4.0, -1.3], [5.6, -1.3], [6.5, -1.0], [6.6, 1.3], [7.0, 1.5]]],
    ["rumah_dapur", "dapur to ibu", 1.3, [[7.0, 1.5], [6.6, 1.3], [6.5, -1.0], [5.6, -1.3], [4.0, -1.3], [2.6, -1.3], [1.5, -1.3], [0, -1.0]]],
    // out of the back door along the selang into the dapur; out onto the pelantar by the jars; onto the side serambi
    ["rumah_besar", "ibu to dapur", 1.8, [[0, 0], [1.75, 0], [1.75, 2.4], [1.75, 3.6], [1.75, 5.6], [2.5, 8.4]]],
    ["rumah_besar", "dapur to ibu", 1.5, [[2.5, 8.4], [1.75, 5.6], [1.75, 3.6], [1.75, 2.4], [1.75, 0], [0, 0]]],
    ["rumah_besar", "to the pelantar", 1.8, [[1.75, 0], [1.75, 2.4], [1.75, 3.4], [0.2, 3.4], [-0.9, 3.5]]],
    ["rumah_besar", "to the side serambi", 1.8, [[-2.5, -1.8], [-3.5, -1.8], [-4.6, -1.8], [-5.4, 0.5]]],
  ];
  const ends: Record<string, number> = { "rumah_dapur ibu to dapur": 1.3, "rumah_dapur dapur to ibu": 1.6, "rumah_besar ibu to dapur": 1.5, "rumah_besar dapur to ibu": 1.8, "rumah_besar to the pelantar": 1.3, "rumah_besar to the side serambi": 1.45 };
  for (const [name, what, from, way] of ways)
    it(`${name}: ${what}`, async () => {
      for (const yaw of [0, 2.4]) {
        const { at, boxes } = await boxesAt(name, yaw);
        const r = walk(at, boxes, way, from + 0.1);
        expect(r.stuck, `yaw ${yaw}`).toBeUndefined();
        // on that floor and not the next (they are a step of 0.2 to 0.35 apart; the slats come out of the cells a little high)
        expect(Math.abs(r.y - ends[`${name} ${what}`]), `yaw ${yaw}`).toBeLessThan(0.12);
      }
    }, 60000);
});

describe.skipIf(!["istana", "balairung"].every((n) => fs.existsSync(`${dir}/${n}.glb`)))("the Istana's rooms", () => {
  const at: HouseAt = { i: 0, asset: "istana", x: 0, y: 0, z: 0, yaw: 0.9 };
  const FLOOR = 2.4;
  const UPPER = 6.0;
  // the shell and the throne hall inside it, as the game has them (the hall's colliders are always on)
  let built: Promise<Box[]> | null = null;
  const palace = () => (built ??= Promise.all([spans("istana"), spans("balairung")]).then(([a, b]) => [...placedBoxes(a, at), ...placedBoxes(b, at)]));

  it("from the hall, round the throne to its rear door, along the covered walk, into the inner house and up its stair to the Sultan's chamber", async () => {
    const boxes = await palace();
    // up the step beside the dais and down behind it, or along the side past the chiefs' platform
    for (const way of [[[0, 0], [0, 1.0], [3.8, 1.3], [3.8, 6.1], [0, 6.1], [0, 7.8]], [[0, -4], [-3.5, -5.5], [-7.0, -5.6], [-7.0, 6.2], [0, 6.2], [0, 7.8]]]) {
      const w = walk(at, boxes, way, FLOOR + 0.1);
      expect(w.stuck).toBeUndefined();
      expect(w.y).toBeCloseTo(FLOOR, 0);
    }
    const r = walk(at, boxes, [[0, 6.1], [0, 7.8], [0, 13], [0, 17], [0, 21], [0, 24.4]], FLOOR + 0.1);
    expect(r.stuck).toBeUndefined();
    expect(r.y).toBeCloseTo(FLOOR, 0);
    const up = walk(at, boxes, [[0, 24.4], [3.9, 24.4], [3.9, 19.2], [7.0, 19.2], [7.0, 25.4], [7.0, 27.4], [2.5, 27.4]], FLOOR + 0.1);
    expect(up.stuck).toBeUndefined();
    expect(up.y).toBeGreaterThan(UPPER - 0.3);
  }, 60000);

  it("into the armoury and the treasury, and on through the two rooms of each outer wing to its far end", async () => {
    const boxes = await palace();
    for (const s of [-1, 1]) {
      const r = walk(at, boxes, [[0, 0], [s * 4, -0.2], [s * 7, -0.2], [s * 9, 0], [s * 13.5, 0], [s * 16, 0], [s * 20, 0], [s * 22, 0], [s * 25, 0]], FLOOR + 0.1);
      expect(r.stuck, `side ${s}`).toBeUndefined();
      expect(r.y).toBeCloseTo(FLOOR, 0);
    }
  }, 120000);

  it("to the kitchen over its bridge, through the east door", async () => {
    const boxes = await palace();
    const r = walk(at, boxes, [[0, 24.4], [3.9, 24.4], [3.9, 29.2], [11, 29.2], [14.8, 29.2], [16.0, 27.2]], FLOOR + 0.1);
    expect(r.stuck).toBeUndefined();
    expect(r.y).toBeCloseTo(FLOOR, 0);
  }, 60000);
});

describe.skipIf(!fs.existsSync(`${dir}/pandai_besi.glb`))("the smith's forge", () => {
  const at: HouseAt = { i: 0, asset: "pandai_besi", x: 0, y: 0, z: 0, yaw: 0.9 };
  it("in at the open front to the anvil, on the ground, and along the bench where the wares are sold", async () => {
    const boxes = placedBoxes(await spans("pandai_besi"), at);
    // from the road, past the front posts, up to the anvil (the smith sits just behind it)
    const r = walk(at, boxes, [[-0.8, -4.5], [-0.8, -2.6], [-0.6, -0.65]], 0);
    expect(r.stuck).toBeUndefined();
    expect(r.y).toBeLessThan(0.1);
    // along the front of the bench, within a word of whoever minds it
    const b = walk(at, boxes, [[0.4, -3.4], [1.2, -2.4], [2.6, -2.4]], 0);
    expect(b.stuck).toBeUndefined();
    expect(Math.hypot(2.6 - HOUSES.pandai_besi.day[0][0], -2.4 - HOUSES.pandai_besi.day[0][1])).toBeLessThan(2.6);
  }, 60000);
});
