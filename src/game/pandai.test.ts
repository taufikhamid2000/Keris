// The smiths' forges of the open map. The second half reads the real map (public/models/world, not in git) and is
// skipped where it is missing.
import fs from "node:fs";
import { Object3D } from "three";
import { describe, expect, it } from "vitest";
import { FORGES, pandaiPlacements } from "./pandai";
import { PASAR, PASAR_R, pasarPlacements } from "./pasar";
import { SHOPS } from "./trade";
import { HOUSES, HOUSE_NAMES, Homes, atHome, toWorld, type HouseAt } from "./homes";
import { PADS, levelGround } from "./pads";
import { kindOf, type Person } from "./folk";
import { dressSmith } from "./cloth";

const list = pandaiPlacements();
const at = (p: (typeof list)[number]): HouseAt => ({ i: 0, asset: p.asset, x: -p.x, y: p.z, z: p.y, yaw: (p.yaw_deg * Math.PI) / 180 });

describe("the forges", () => {
  it("are smiths who sell, forge and are minded all day, and nobody's there at night", () => {
    expect(list.length).toBe(3);
    for (const p of list) {
      expect(SHOPS[p.asset].forge).toBe(true);
      expect(HOUSES[p.asset]).toBeDefined();
      expect(PADS[p.asset]).toBeDefined();
      expect(HOUSE_NAMES.has(p.asset)).toBe(true);
      expect(atHome(at(p), "day")).toBeGreaterThan(0);
      expect(atHome(at(p), "night")).toBe(0);
      expect(atHome(at(p), "evening")).toBe(0);
    }
  });
  it("are spread through the town: one at the Pasar's edge facing into it, the others far from it and each other", () => {
    const d = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
    const byPasar = FORGES.filter((f) => d(f, PASAR) < 130);
    expect(byPasar.length).toBe(1);
    expect(d(byPasar[0], PASAR)).toBeGreaterThan(PASAR_R);
    const p = list[FORGES.indexOf(byPasar[0])];
    const a = (p.yaw_deg * Math.PI) / 180;
    expect(Math.sin(a) * (-PASAR.x - p.x) - Math.cos(a) * (PASAR.z - p.y)).toBeGreaterThan(0);
    for (let i = 0; i < FORGES.length; i++) for (let j = i + 1; j < FORGES.length; j++) expect(d(FORGES[i], FORGES[j])).toBeGreaterThan(300);
  });
  it("the map marks them where they stand", () => {
    expect(FORGES).toEqual(list.map((p) => ({ x: -p.x, z: p.y })));
  });
  it("every stall of the Pasar has its trader (each trade's stall is a house the townsfolk keep)", () => {
    for (const p of pasarPlacements()) expect(HOUSE_NAMES.has(p.asset)).toBe(true);
  });
  it("the smith at the anvil and his helper at the bellows work bare to the waist, in the smith's own figure", () => {
    for (const p of list) {
      const h = at(p);
      const m = new Homes();
      m.setHouses([h]);
      for (let k = 0; k < 3; k++) m.update(0.1, 0.5, toWorld(h, 0, -4, 0), false, []);
      const here = m.people.filter((q): q is Person => !!q);
      const work = here.filter((q) => q.pose === "tempa" || q.pose === "embus");
      expect(work.length).toBeGreaterThan(0);
      for (const q of work) expect(q.kind).toBe("pandai");
      // whoever minds the bench is a townsman or townswoman as at any stall
      for (const q of here.filter((q) => !work.includes(q))) expect(q.kind).toBeUndefined();
    }
  });
  it("until the smith's figure is in, a townsman works the forge in his place (never a townswoman)", () => {
    const t = { role: "pandai", object: new Object3D(), clips: {} } as const;
    for (let i = 0; i < 10; i++) {
      expect(kindOf(i, "pandai_besi", { woman: t, pandai: t }, false, false, "pandai")).toBe("pandai");
      expect(kindOf(i, "pandai_besi", { woman: t }, false, false, "pandai")).toBe("man");
    }
  });
  it("dresses each smith in cotton of his own: a kain, a belt and a headcloth, never the royal yellow", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const d = dressSmith(i);
      seen.add(`${d.baju}/${d.samping}/${d.kepala}`);
      for (const c of [d.baju, d.samping, d.kepala]) {
        const [r, g, b] = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
        expect(r > 150 && g > 110 && b < 70).toBe(false);
      }
    }
    expect(seen.size).toBeGreaterThan(4);
  });
});

const dir = "public/models/world";
const have = ["placements.json", "terrain_h.f32", "terrain_w.f32"].every((f) => fs.existsSync(`${dir}/${f}`));

describe.skipIf(!have)("on the real map", () => {
  const N = 1025;
  const STEP = 8000 / (N - 1);
  const HALF = 4000;
  const read = (f: string) => new Float32Array(fs.readFileSync(`${dir}/${f}`).buffer.slice(0));
  it("each stands on dry ground, level under it, and nothing else stands in it", () => {
    const placements = JSON.parse(fs.readFileSync(`${dir}/placements.json`, "utf8")) as { asset: string; x: number; y: number; z: number; yaw_deg: number }[];
    const H = read("terrain_h.f32");
    const W = read("terrain_w.f32");
    levelGround({ H, W, n: N, step: STEP, half: HALF }, [...placements, ...pasarPlacements(), ...list], -9000);
    for (const p of list) {
      const h = at(p);
      const [x0, x1, y0, y1] = PADS.pandai_besi;
      for (let bx = x0; bx <= x1; bx += 0.8)
        for (let by = y0; by <= y1; by += 0.8) {
          const c = Math.cos(h.yaw);
          const s = Math.sin(h.yaw);
          // the house frame's (bx, by) in game coordinates (homes.ts toWorld)
          const x = h.x - (bx * c + -by * s);
          const z = h.z - (-bx * s + -by * c);
          const col = Math.round((HALF - x) / STEP);
          const row = Math.round((HALF - z) / STEP);
          expect(W[row * N + col]).toBeLessThan(-9000);
          expect(Math.abs(H[row * N + col] - p.z)).toBeLessThan(0.35);
        }
      // nothing placed within its walls (the trees, bushes and houses round it stand clear)
      for (const q of placements) expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeGreaterThan(5.5);
    }
  });
});
