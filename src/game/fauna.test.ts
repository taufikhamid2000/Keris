import { describe, expect, it } from "vitest";
import { Fauna, KINDS, type FaunaWorld } from "./fauna";
import { seeded } from "./folk";

// a kampung of 60 houses on a 12 m grid, a field hut row, and a stand of jungle trees; dry and clear everywhere
const houses = Array.from({ length: 60 }, (_, i) => ({ x: (i % 10) * 12 - 60, z: Math.floor(i / 10) * 12 - 36 }));
const huts = Array.from({ length: 6 }, (_, i) => ({ x: 40 + i * 9, z: 50 }));
const trees = Array.from({ length: 120 }, (_, i) => ({ x: -70 + (i % 12) * 3, z: 40 + Math.floor(i / 12) * 3 }));
const world = (over: Partial<FaunaWorld> = {}): FaunaWorld => ({
  places: (x, z, r, names) => {
    const all = names.has("dangau") ? huts : names.has("pokok_hutan") ? trees : houses;
    return all.filter((p) => Math.hypot(p.x - x, p.z - z) < r);
  },
  clear: () => true,
  dry: () => true,
  ground: () => 2,
  ...over,
});

describe("animals", () => {
  it("keeps hens and goats by the houses, buffalo by the huts, within each kind's limit", () => {
    const f = new Fauna(world(), seeded(1));
    f.update(0.1, { x: 0, z: 0 }, false);
    const kinds = new Set(f.herds.map((h) => h.kind));
    expect(kinds.has("ayam")).toBe(true);
    expect(kinds.has("kerbau")).toBe(true);
    for (const k of Object.keys(KINDS) as (keyof typeof KINDS)[]) expect(f.herds.filter((h) => h.kind === k).length).toBeLessThanOrEqual(KINDS[k].max);
    for (const a of f.animals) expect(a.y).toBe(2);
  });

  it("puts the same herds back in the same yards", () => {
    const a = new Fauna(world(), seeded(1));
    const b = new Fauna(world(), seeded(99));
    a.update(0.1, { x: 0, z: 0 }, false);
    b.update(0.1, { x: 0, z: 0 }, false);
    expect(a.herds.map((h) => h.key).sort()).toEqual(b.herds.map((h) => h.key).sort());
  });

  it("wanders about home and stays near it", () => {
    const f = new Fauna(world(), seeded(2));
    f.update(0.1, { x: 0, z: 0 }, false);
    for (let i = 0; i < 600; i++) f.update(0.1, { x: 0, z: 0 }, false);
    for (const h of f.herds) for (const a of h.animals) expect(Math.hypot(a.x - h.home.x, a.z - h.home.z)).toBeLessThan(KINDS[h.kind].roam + 5);
    expect(f.animals.some((a) => a.step > 1)).toBe(true);
  });

  it("scatters hens from a running player, who is heard; walking past slowly is not", () => {
    const f = new Fauna(world(), seeded(3));
    f.update(0.1, { x: 0, z: 0 }, false);
    const hens = f.herds.find((h) => h.kind === "ayam")!;
    const at = { x: hens.animals[0].x + 1, z: hens.animals[0].z };
    expect(f.update(0.1, at, false).squawks).toEqual([]);
    const heard = f.update(0.1, at, true).squawks;
    expect(heard.length).toBeGreaterThan(0);
    expect(hens.animals.some((a) => a.act === "run")).toBe(true);
    const d0 = Math.hypot(hens.animals[0].x - at.x, hens.animals[0].z - at.z);
    for (let i = 0; i < 10; i++) f.update(0.1, at, false);
    expect(Math.hypot(hens.animals[0].x - at.x, hens.animals[0].z - at.z)).toBeGreaterThan(d0);
  });

  it("never walks into water", () => {
    const dry = (x: number) => x < 0;
    const f = new Fauna(world({ dry }), seeded(4));
    f.update(0.1, { x: -20, z: 0 }, false);
    for (let i = 0; i < 400; i++) f.update(0.1, { x: -20, z: 0 }, i % 50 === 0);
    for (const a of f.animals) expect(a.x).toBeLessThan(0.05);
  });
});

describe("crocodiles and elephants", () => {
  // a river: deep water for x > 0, the bank at x = 0
  const river = world({ dry: (x) => x <= 0, swim: (x) => x > 0, water: () => 1 });

  it("lie in the water by the bank, and go for a swimmer", () => {
    const f = new Fauna(river, seeded(5));
    for (let i = 0; i < 30; i++) f.update(0.1, { x: 0, z: 0 }, false);
    expect(f.crocs.length).toBeGreaterThan(0);
    for (const c of f.crocs) expect(c.x).toBeGreaterThan(0);
    const c = f.crocs[0];
    const swimmer = { x: c.x + 6, z: c.z };
    let bitten = false;
    for (let i = 0; i < 100 && !bitten; i++) bitten = f.update(0.1, swimmer, false, true).hits.some((h) => h.by === "buaya");
    expect(bitten).toBe(true);
  });

  it("leave someone on dry land alone, away from the edge", () => {
    const f = new Fauna(river, seeded(6));
    f.update(0.1, { x: -20, z: 0 }, false);
    for (let i = 0; i < 200; i++) expect(f.update(0.1, { x: -20, z: 0 }, false, false).hits).toEqual([]);
  });

  it("a wild elephant charges a player who comes close, and gives them a rest after", () => {
    const tusk = world({ places: (x, z, r, n) => (n.has("pokok_tualang") ? trees.slice(0, 40) : []).filter((p) => Math.hypot(p.x - x, p.z - z) < r) });
    const f = new Fauna(tusk, seeded(7));
    f.update(0.1, { x: -60, z: 50 }, false);
    const herd = f.herds.find((h) => h.kind === "gajah");
    expect(herd).toBeDefined();
    if (!herd) return;
    const g = herd.animals[0];
    const at = { x: g.x + 8, z: g.z };
    let hits = 0;
    for (let i = 0; i < 60; i++) hits += f.update(0.1, at, false).hits.length;
    expect(hits).toBe(1);
  });
});

describe("hunting", () => {
  it("a hen killed is gone from its herd, and stays gone when the yard is laid out again", () => {
    const f = new Fauna(world(), seeded(1));
    f.update(0.1, { x: 0, z: 0 }, false);
    const herd = f.herds.find((h) => h.kind === "ayam")!;
    const before = herd.animals.length;
    expect(f.kill(herd.animals[0])).toBe(true);
    expect(herd.animals.length).toBe(before - 1);
    // walk far off and back: the herds are laid out again
    f.update(0.1, { x: 5000, z: 5000 }, false);
    f.update(0.1, { x: 0, z: 0 }, false);
    const again = f.herds.find((h) => h.key === herd.key);
    expect(again ? again.animals.length : 0).toBe(before - 1);
  });
});
