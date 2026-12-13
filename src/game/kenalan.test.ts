import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, it } from "vitest";
import { floorUnder } from "./body";
import { Company, NEAR } from "./company";
import { HOUSES, Homes, household, toWorld, type DayPart, type HouseAt } from "./homes";
import { DICTS } from "./i18n";
import { JOBS, doStep, doneIn, jobById, jobWith, offered, stepOf, takeJob, whoAt, type JobId, type JobLog } from "./jobs";
import { KENALAN, SITES, seatOf, stageOf, whereIs, type Done, type KenalanId, type Site, type SiteId } from "./kenalan";
import { placedBoxes, solidSpans } from "./solid";
import { defaultWallet, type Wallet } from "./trade";

const PARTS: DayPart[] = ["day", "evening", "night"];
const NONE: Done = () => false;
const ALL: Done = () => true;
const siteIds = Object.keys(SITES) as SiteId[];
const houseOf = (id: SiteId): HouseAt => ({ i: 100 + siteIds.indexOf(id), asset: SITES[id].asset, x: SITES[id].x, y: 0, z: SITES[id].z, yaw: 0.7 });
const find = (s: Site) => houseOf(siteIds.find((id) => SITES[id] === s)!);
const at = (id: SiteId) => ({ x: SITES[id].x, z: SITES[id].z });
const FAR = { x: 3000, z: 3000 };
const slot = (id: KenalanId) => KENALAN.findIndex((k) => k.id === id);

describe("the named people", () => {
  it("have a place at every hour, never two in one, before and after their troubles", () => {
    for (const done of [NONE, ALL])
      for (const part of PARTS) {
        const seats = KENALAN.map((k) => seatOf(k.id, part, done));
        const spots = new Set(seats.map((s) => `${s.site}:${s.bx},${s.by}`));
        expect(spots.size).toBe(KENALAN.length);
        for (const s of seats) if (part === "night") expect(s.pose).toBe("lie");
      }
  });
  it("take day spots at work that are the site's own", () => {
    for (const done of [NONE, ALL])
      for (const k of KENALAN) {
        const s = seatOf(k.id, "day", done);
        if (s.spot === undefined) continue;
        const [bx, by, z] = HOUSES[SITES[s.site].asset].day[s.spot];
        expect([s.bx, s.by, s.z], k.id).toEqual([bx, by, z]);
      }
  });
  it("change their days once helped: the boy back at the forge, the fisherman and the mother at the stalls", () => {
    for (const [id, job, from, to] of [["budin", "budin", "awang", "forge"], ["jusuh", "jusuh", "jusuh", "ikan"], ["suri", "suri", "melur", "sirih"]] as const) {
      expect(seatOf(id, "day", NONE).site).toBe(from);
      expect(seatOf(id, "day", (j) => j === job).site).toBe(to);
    }
    // and after the meal, all six are at the smith's of an evening
    expect(new Set(KENALAN.map((k) => seatOf(k.id, "evening", NONE).site)).size).toBe(3);
    expect(new Set(KENALAN.map((k) => seatOf(k.id, "evening", ALL).site))).toEqual(new Set(["awang"]));
  });
  it("have their words in both tongues, a greeting for each turn of their story", () => {
    for (const k of KENALAN) {
      const keys = ["name", "about", ...Array.from({ length: k.story.length + 1 }, (_, n) => `hello.${n}`)].map((q) => `kenalan.${k.id}.${q}`);
      for (const q of keys) {
        expect(DICTS.ms, q).toHaveProperty([q]);
        expect(DICTS.en, q).toHaveProperty([q]);
      }
      expect([stageOf(k.id, NONE), stageOf(k.id, ALL)]).toEqual([0, k.story.length]);
    }
    for (const j of JOBS) if (j.steps.some((s) => s.kind === "find")) expect(DICTS.ms).toHaveProperty([`job.toast.found.${j.id}`]);
  });
});

describe("their story, played through", () => {
  it("opens in order, can be finished, and each is paid for once", () => {
    let log: JobLog = {};
    let w: Wallet = { ...defaultWallet(), bag: { ikan_segar: 3, beras: 2 } };
    const order: JobId[] = [];
    expect(offered(log).map((j) => j.id)).toEqual(["bilah", "ikan", "tepak"]);
    for (let guard = 0; offered(log).length && guard < 20; guard++) {
      const j = offered(log)[0];
      expect((j.after ?? []).every((id) => order.includes(id))).toBe(true);
      expect(jobWith(log, w, { id: j.giver, x: 0, z: 0 })?.act).toBe("offer");
      log = takeJob(log, j);
      while (stepOf(log, j)) {
        const r = doStep(log, w, j)!;
        log = r.log;
        w = r.w;
      }
      order.push(j.id);
    }
    expect(order).toHaveLength(JOBS.length);
    expect(order[order.length - 1]).toBe("kenduri");
    expect(w.pitis).toBe(defaultWallet().pitis + JOBS.reduce((a, j) => a + j.pay, 0));
    expect(KENALAN.every((k) => stageOf(k.id, doneIn(log)) === k.story.length)).toBe(true);
  });
  it("goes on from a save made when only the first three jobs were known", () => {
    const log: JobLog = { bilah: 2, ikan: 0 };
    expect(offered(log).map((j) => j.id)).toEqual(["tepak", "budin"]);
  });
  it("leads to where each is at the hour", () => {
    expect(whoAt("awang", {}, "day")).toEqual(at("forge"));
    expect(whoAt("awang", {}, "evening")).toEqual(at("awang"));
    expect(whereIs("budin", "day", NONE)).toEqual(at("awang"));
    expect(whoAt("budin", { budin: jobById("budin")!.steps.length }, "day")).toEqual(at("forge"));
  });
});

describe("their comings and goings", () => {
  it("are found in their places by whoever comes near, and nowhere else", () => {
    const c = new Company();
    c.update(find, "day", NONE, FAR);
    expect(c.people.every((q) => !q)).toBe(true);
    c.update(find, "day", NONE, at("forge"));
    const awang = c.people[slot("awang")]!;
    expect([awang.asset, awang.pose, awang.kind, c.idOf(awang)]).toEqual(["pandai_besi", "tempa", "pandai", "awang"]);
    expect(c.people[slot("budin")]!.size).toBeLessThan(1);
    expect(c.idOf({ ...awang })).toBeNull();
    c.update(find, "day", NONE, FAR);
    expect(c.people.every((q) => !q)).toBe(true);
    // not before their houses are in
    c.update(() => null, "day", NONE, at("forge"));
    expect(c.people.every((q) => !q)).toBe(true);
  });
  it("turn back to what they were at when the player walks off", () => {
    const c = new Company();
    c.update(find, "day", NONE, at("ikan"));
    const dara = c.people[slot("dara")]!;
    const yaw = dara.yaw;
    dara.yaw = yaw + 1;
    c.update(find, "day", NONE, { x: dara.x + 2, z: dara.z });
    expect(dara.yaw).toBe(yaw + 1);
    c.update(find, "day", NONE, { x: dara.x + 8, z: dara.z });
    expect(dara.yaw).toBe(yaw);
  });
  it("never come or go in front of the player", () => {
    const c = new Company();
    const p = at("forge");
    c.update(find, "day", NONE, p);
    const was = c.people[slot("awang")];
    // dusk, with the player at the forge: he works on
    c.update(find, "evening", NONE, p);
    expect(c.people[slot("awang")]).toBe(was);
    // nor is he suddenly there at home, with the player by the house
    const home = at("awang");
    expect(Math.hypot(home.x - p.x, home.z - p.z)).toBeLessThan(NEAR.live);
    c.update(find, "evening", NONE, home);
    expect(c.people[slot("awang")]).toBe(was);
    // once they are away from both, he has gone home
    c.update(find, "evening", NONE, { x: home.x - 45, z: home.z + 30 });
    expect(c.people[slot("awang")]!.asset).toBe("rumah_serambi");
  });
  it("leave no one else in their places: the others at the stall stand down, and their houses are theirs", () => {
    let c = new Company();
    const h = new Homes();
    const houses = (["ikan", "jusuh"] as const).map(houseOf);
    const noon = 0.5;
    const go = (done: Done) => {
      c = new Company(); // come upon afresh: nobody changes places with the player by the stall
      c.update(find, "day", done, at("ikan"));
      h.setHouses(houses);
      h.kin = new Set([houseOf("jusuh").i]);
      h.taken = c.taken;
      h.update(0.1, noon, { x: 3000, y: 0, z: 3000 }, false, []);
      return h.people.filter((q) => q);
    };
    h.setHouses(houses);
    h.update(0.1, noon, { x: 3000, y: 0, z: 3000 }, false, []);
    const before = h.people.filter((q) => q?.asset === "gerai_ikan").length;
    expect(before).toBe(household(houseOf("ikan")));
    expect(before).toBe(2);
    for (const [done, left] of [[NONE, 1], [ALL, 0]] as const) {
      const others = go(done);
      expect(others.filter((q) => q!.asset === "gerai_ikan")).toHaveLength(left);
      expect(others.filter((q) => q!.house === houseOf("jusuh").i)).toHaveLength(0);
      for (const a of others) for (const b of c.people) if (b) expect(Math.hypot(a!.x - b.x, a!.z - b.z)).toBeGreaterThan(0.5);
    }
  });
  it("do not cry out at a friend in the house, nor have it rummaged", () => {
    const h = new Homes();
    const house = houseOf("jusuh");
    const inside = { ...toWorld(house, 0, 0, 1.6) };
    h.kin = new Set([house.i]);
    h.setHouses([house]);
    expect(h.update(0.1, 0.8, inside, false, []).shout).toBeNull();
    h.update(0.1, 0.5, inside, false, []);
    expect(h.lootable(inside)).toBeNull();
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

describe.skipIf(!["placements.json", "rumah_serambi.glb", "rumah_bujang.glb"].every((f) => fs.existsSync(`${dir}/${f}`)))("on the real map", () => {
  it("their houses stand where they are said to, are lived in, and none is the player's own", () => {
    const placed = JSON.parse(fs.readFileSync(`${dir}/placements.json`, "utf8")) as { asset: string; x: number; y: number }[];
    const start = { x: -132, z: 60 };
    const own = placed
      .filter((q) => q.asset === "rumah_bujang" || q.asset === "rumah_serambi")
      .map((q) => ({ x: -q.x, z: q.y }))
      .sort((a, b) => Math.hypot(a.x - start.x, a.z - start.z) - Math.hypot(b.x - start.x, b.z - start.z))[0];
    for (const id of ["awang", "melur", "jusuh"] as const) {
      const s = SITES[id];
      const q = placed.find((o) => o.asset === s.asset && Math.hypot(-o.x - s.x, o.y - s.z) < 2);
      expect(q, id).toBeDefined();
      expect(household({ ...houseOf(id), x: -q!.x, z: q!.y }), id).toBeGreaterThan(0);
      expect(Math.hypot(own.x - s.x, own.z - s.z)).toBeGreaterThan(50);
    }
  });
  it("each sits and sleeps on the floor of the house, clear of the walls", async () => {
    const off: string[] = [];
    for (const id of ["awang", "melur", "jusuh"] as const) {
      const h = { ...houseOf(id), yaw: 0 };
      const boxes = placedBoxes(await spans(SITES[id].asset), h);
      for (const part of PARTS)
        for (const done of [NONE, ALL])
          for (const k of KENALAN) {
            const s = seatOf(k.id, part, done);
            if (s.site !== id || s.z < 1) continue;
            const p = toWorld(h, s.bx, s.by, s.z);
            const g = floorUnder(p.x, p.z, p.y, boxes, -1);
            if (Math.abs(g - p.y) > 0.25) off.push(`${k.id} (${part}) sits at ${s.z}, the floor there is ${g.toFixed(2)}`);
            const r = 0.25;
            if (boxes.some((b) => p.x > b.minX - r && p.x < b.maxX + r && p.z > b.minZ - r && p.z < b.maxZ + r && (b.minY ?? 0) < s.z + 0.9 && (b.maxY ?? 9) > s.z + 0.35)) off.push(`${k.id} (${part}) is in something`);
          }
    }
    expect(off).toEqual([]);
  }, 60000);
});
