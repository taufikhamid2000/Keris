import { Object3D } from "three";
import { describe, expect, it } from "vitest";
import { Crowd, FOLK, LANE, lanesIn, seeded, type Person , kindOf, TALK, talkPose } from "./folk";
import { along, nearestOnRoads, planToGame, roads, samplePath } from "./roads";
import { BRIDGE, MELAKA, PATROL, bridgeHeads, melakaGuards } from "./melaka";

const everywhere = () => true;

describe("roads", () => {
  it("follows the plan paths into game metres", () => {
    const pts = samplePath("M0 0 C10 0 20 0 30 0");
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1][0]).toBeCloseTo(30);
    // plan (600, 600) is the map's centre; u east is game -x, v south is game -z
    expect(planToGame(600, 600)).toEqual({ x: -0, z: 0 });
    expect(planToGame(750, 600).x).toBeCloseTo(-1000);
    expect(planToGame(600, 750).z).toBeCloseTo(-1000);
  });

  it("is cut at water, and marks the banks", () => {
    const all = roads(everywhere);
    expect(all.length).toBe(6);
    // a river across the first road
    const r0 = all[0];
    const mid = along(r0, r0.length / 2);
    const cut = roads((x, z) => Math.hypot(x - mid.x, z - mid.z) > 20);
    const parts = cut.filter((r) => r.wet[0] || r.wet[1]);
    expect(parts.length).toBe(2);
    expect(parts[0].wet).toEqual([false, true]);
    expect(parts[1].wet).toEqual([true, false]);
    for (const r of parts) for (const p of r.pts) expect(Math.hypot(p.x - mid.x, p.z - mid.z)).toBeGreaterThan(19.9);
  });

  it("finds the nearest point along a road", () => {
    const all = roads(everywhere);
    const a = along(all[2], 300);
    const n = nearestOnRoads(all, a.x + a.dz * 3, a.z - a.dx * 3)!;
    expect(n.road).toBe(2);
    expect(n.s).toBeCloseTo(300, 0);
    expect(n.d).toBeCloseTo(3, 1);
  });
});

describe("townsfolk", () => {
  const rs = roads(everywhere);
  const onRoad = along(rs[2], 1000);
  const p = { x: onRoad.x, z: onRoad.z };

  it("keeps the count in the bubble round the player, on the roads", () => {
    const c = new Crowd(rs, seeded(1));
    c.update(0.1, p, 20, () => 5);
    expect(c.live.length).toBe(20);
    for (const q of c.live) {
      expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(FOLK.radius + 3);
      expect(nearestOnRoads(rs, q.x, q.z)!.d).toBeLessThan(FOLK.side + 0.1);
      expect(q.y).toBe(5);
    }
    for (let i = 0; i < 300; i++) c.update(0.1, p, 20, () => 5);
    expect(c.live.length).toBe(20);
  });

  it("sets newcomers down away from the player as they walk on", () => {
    const c = new Crowd(rs, seeded(2));
    c.update(0.1, p, 12, () => 0);
    // the player walks 400 m down the road: everyone left behind is replaced, out of the player's way
    const far = along(rs[2], 1400);
    const q = { x: far.x, z: far.z };
    c.update(0.1, q, 12, () => 0);
    expect(c.live.length).toBe(12);
    for (const o of c.live) expect(Math.hypot(o.x - q.x, o.z - q.z)).toBeGreaterThanOrEqual(FOLK.spawnMin - 0.5);
  });

  it("keeps a slot's person while they stay in the bubble", () => {
    const c = new Crowd(rs, seeded(3));
    c.update(0.1, p, 10, () => 0);
    const before = [...c.people];
    c.update(0.1, p, 10, () => 0);
    c.people.forEach((q, i) => expect(q).toBe(before[i]));
  });

  it("lets those over the count go only past the bubble's edge, not in front of the player", () => {
    const c = new Crowd(rs, seeded(5));
    c.update(0.1, p, 20, () => 0);
    expect(c.live.length).toBe(20);
    // fewer wanted (out of the market, say)
    for (let i = 0; i < 600; i++) {
      const before = c.live;
      c.update(0.1, p, 10, () => 0);
      for (const q of before) if (!c.people.includes(q)) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(FOLK.radius);
    }
    expect(c.live.length).toBeGreaterThanOrEqual(10);
  });

  it("sets someone let back onto the road (come out of a house to pray) walking on at a pace of their own", () => {
    const c = new Crowd(rs, seeded(6));
    c.update(0.1, p, 4, () => 0);
    const a = along(rs[2], 1010);
    const q: Person = { road: 0, s: 0, dir: 1, side: 0, speed: 0, x: a.x, y: 0, z: a.z, yaw: 0, idle: 0, fear: 0, from: null, cower: false, pace: 0, busy: true };
    c.adopt(q);
    c.release(q, { road: 2, s: 1010, side: 0 });
    expect(q.busy).toBe(false);
    expect(q.speed).toBeGreaterThanOrEqual(FOLK.walk[0]);
    for (let i = 0; i < 20; i++) c.update(0.1, p, 4, () => 0);
    expect(Math.abs(q.s - 1010)).toBeGreaterThan(1);
  });

  it("runs from a killing, then crouches", () => {
    const c = new Crowd(rs, seeded(4));
    c.update(0.1, p, 26, () => 0);
    const near = c.live.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 22);
    const seen = c.scare(p, 22);
    expect(seen.length).toBe(near.length);
    expect(c.scare(p, 22).length).toBe(0); // already running
    if (!seen.length) return;
    const q = seen[0];
    const d0 = Math.hypot(q.x - p.x, q.z - p.z);
    for (let i = 0; i < 100; i++) c.update(0.1, p, 26, () => 0);
    expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(d0 + 15);
    expect(q.cower).toBe(true);
  });
});

describe("Jelajah Melaka patrols", () => {
  const rs = roads(everywhere);
  const gs = melakaGuards(rs, everywhere);

  it("puts pairs on the town's roads and none near the start", () => {
    expect(gs.length).toBeGreaterThan(20);
    for (const g of gs) for (const w of g.waypoints) expect(Math.hypot(w.x - MELAKA.start.x, w.z - MELAKA.start.z)).toBeGreaterThan(PATROL.safe - 20);
    // the beats come in pairs, side by side
    const beats = gs.filter((g) => g.waypoints.length > 2);
    expect(beats.length % 2).toBe(0);
    expect(Math.hypot(beats[0].waypoints[0].x - beats[1].waypoints[0].x, beats[0].waypoints[0].z - beats[1].waypoints[0].z)).toBeCloseTo(1.6, 1);
  });

  it("keeps everyone out of the water", () => {
    const dry = (x: number, z: number) => Math.abs(x + 200) > 30 && z > -1e9;
    for (const g of melakaGuards(roads(dry), dry)) for (const w of g.waypoints) expect(dry(w.x, w.z)).toBe(true);
  });

  it("finds both ends of a bridge across a river", () => {
    // a river 40 m wide running north-south through the bridge
    const dry = (x: number) => Math.abs(x - BRIDGE.x) > 20;
    const h = bridgeHeads(BRIDGE, dry)!;
    expect(h).not.toBeNull();
    const xs = h.map((p) => p.x - BRIDGE.x).sort((a, b) => a - b);
    expect(xs[0]).toBeCloseTo(-26, 0);
    expect(xs[1]).toBeCloseTo(26, 0);
    for (const p of h) expect(p.z).toBeCloseTo(BRIDGE.z, 0);
  });
});

describe("lanes between the houses", () => {
  it("stops a lane at the first house and keeps long ones only", () => {
    // a house of reach 6 m at (80, 80) in cell (0, 0)
    const w = { clear: (x: number, z: number, r: number) => Math.hypot(x - 80, z - 80) > 6 + r, dry: () => true, ground: () => 0 };
    const ls = lanesIn(0, 0, w, seeded(7));
    expect(ls.length).toBeGreaterThan(3);
    for (const l of ls) {
      expect(l.length).toBeGreaterThanOrEqual(LANE.min);
      expect(l.side).toBeLessThan(1);
      for (const p of l.pts) expect(Math.hypot(p.x - 80, p.z - 80)).toBeGreaterThan(6 + LANE.clearance);
    }
  });
  it("does not climb a cliff", () => {
    const w = { clear: () => true, dry: () => true, ground: (x: number) => (x > 80 ? 10 : 0) };
    for (const l of lanesIn(0, 0, w, seeded(8))) {
      const hi = l.pts.map((p) => p.x > 80);
      expect(hi.every((v) => v === hi[0])).toBe(true);
    }
  });
});

describe("folk talking together", () => {
  it("two walkers who pass close stop face to face, talk a while, and go on", async () => {
    const { road } = await import("./roads");
    const r = road([{ x: 0, z: 0 }, { x: 0, z: 100 }]);
    const c = new Crowd([r], () => 0.1);
    const mk = (s: number, dir: 1 | -1): Person => ({ road: 0, s, dir, side: 0, speed: 1, x: 0, y: 0, z: s, yaw: 0, idle: 0, fear: 0, from: null, cower: false, pace: 0 });
    const a = mk(50, 1);
    const b = mk(51.5, -1);
    c.people = [a, b];
    c.update(0.1, { x: 30, z: 50 }, 2, () => 0);
    expect(a.with).toBe(b);
    expect(b.with).toBe(a);
    expect(c.talking).toHaveLength(1);
    expect(Math.abs(a.yaw - b.yaw)).toBeCloseTo(Math.PI, 1);
    for (let i = 0; i < 300; i++) c.update(0.1, { x: 30, z: 50 }, 2, () => 0);
    expect(a.with ?? null).toBeNull();
    expect(c.talking).toHaveLength(0);
    expect(a.chatCd).toBeGreaterThan(0);
  });
});

describe("kindOf", () => {
  const t = { role: "pendekar", object: new Object3D(), clips: {} } as const;
  const all = { woman: t, cina: t, gujerat: t };
  it("gives a merchant's shop his own people, once his figure is there", () => {
    expect(kindOf(1, "kedai_cina", all)).toBe("cina");
    expect(kindOf(1, "kedai_deret", all)).toBe("gujerat");
    expect(kindOf(1, "gerai_rempah", all)).toBe("gujerat");
    expect(kindOf(1, "kedai_cina", { woman: t })).toBe("woman");
  });
  it("leaves the other houses to the townsfolk", () => {
    expect(kindOf(1, "kedai_kecil", all)).toBe("woman");
    expect(kindOf(0, undefined, all)).toBe("man");
  });
});

describe("two talking", () => {
  const pair = () => {
    const a = { x: 0, z: 0 } as Person;
    const b = { x: 1, z: 0, with: a } as Person;
    a.with = b;
    return [a, b] as const;
  };
  it("take turns, one gesturing while the other listens, and change gestures", () => {
    const [a, b] = pair();
    const seen = new Set<string>();
    for (let k = 0; k < 8; k++) {
      const t = (k + 0.5) * TALK.turn;
      const now = [talkPose(a, t), talkPose(b, t)];
      expect(now.filter((p) => p === "idle")).toHaveLength(1);
      seen.add(now.join("/"));
    }
    expect(seen.size).toBe(4);
  });
  it("leaves the word with the one being overheard", () => {
    const [a, b] = pair();
    b.speaking = true;
    for (let k = 0; k < 4; k++) expect(talkPose(a, k * TALK.turn)).toBe("idle");
    expect(talkPose(b, 0)).not.toBe("idle");
  });
});

describe("the headman", () => {
  const t = { role: "pendekar", object: new Object3D(), clips: {} } as const;
  it("is the head of his own house, once his figure is there", () => {
    expect(kindOf(0, "rumah_serambi", { penghulu: t }, false, true)).toBe("penghulu");
    expect(kindOf(0, "rumah_serambi", { penghulu: t })).toBe("man");
    expect(kindOf(0, "rumah_serambi", {}, false, true)).toBe("man");
  });
});

describe("the ulama", () => {
  const t = { role: "pendekar", object: new Object3D(), clips: {} } as const;
  it("is the teacher himself, not the rest of his house", () => {
    expect(kindOf(0, "rumah_ulama", { ulama: t }, true)).toBe("ulama");
    expect(kindOf(0, "rumah_ulama", { ulama: t })).toBe("man");
  });
  it("is a townsman until his figure is there", () => {
    expect(kindOf(0, "rumah_ulama", {}, true)).toBe("man");
  });
});
