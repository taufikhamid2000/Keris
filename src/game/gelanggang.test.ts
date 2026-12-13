import { describe, expect, it } from "vitest";
import { Crowd, isWoman, seeded, type Person } from "./folk";
import { GELANGGANG, Gelanggang, type SilatPhase } from "./gelanggang";
import { FootPaths } from "./footpaths";
import { Jemaah, type Town } from "./jemaah";
import { SILAT } from "./prayer";
import { DAY } from "./daycycle";
import { road } from "./roads";
import type { Box, Vec2 } from "./logic";

// the gelanggang at the middle, the pairs down it to the south (-z) and the guru at its head to the north; a lane
// along z = -30 south of it and another along x = 32 east of it; two blocks to the north, a wall to the west
const box = (x0: number, z0: number, x1: number, z1: number, h = 4): Box => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, minY: -1, maxY: h });
const SOLID: Box[] = [box(-24, 12, -12, 22), box(10, 14, 22, 24), box(-30, -20, -29, 10)];
const town: Town = {
  halls: () => [],
  houses: () => [],
  *solid(x, z, r, out) {
    for (const b of SOLID) {
      if (b.maxX > x - r && b.minX < x + r && b.maxZ > z - r && b.minZ < z + r) out.push(b);
      yield;
    }
  },
  ground: () => 0,
  dry: () => true,
  ready: true,
};
const LANES = [
  road([
    { x: -70, z: -30 },
    { x: 70, z: -30 },
  ]),
  road([
    { x: 32, z: -60 },
    { x: 32, z: 50 },
  ]),
];
const RING = { x: 0, z: 0, yaw: 0 };
/** seconds of play from the call to the start, and of the afternoon's practice */
const LEAD = SILAT.lead * DAY.length;
const LONG = (SILAT.times[1][1] - SILAT.times[1][0]) * DAY.length;
const ALL = 1 + SILAT.pairs * 2;

/** the crowd and the gelanggang run together, as the engine runs them */
function run(c: Crowd, g: Gelanggang, p: Vec2, phase: SilatPhase, secs: number, look?: (t: number) => void) {
  for (let t = 0; t < secs; t += 0.1) {
    c.update(0.1, p, 16, () => 0);
    g.step(0.1, p, phase);
    look?.(t);
  }
}

/** everyone in the crowd, step by step: nobody jumps, appears or vanishes within 29 m of the player, or walks through a wall */
function watcher(c: Crowd, p: Vec2) {
  const last = new Map<Person, Vec2>();
  const n = { jumps: 0, vanished: 0, appeared: 0, walls: 0 };
  let first = true;
  return {
    look() {
      const now = new Set(c.people.filter((q): q is Person => !!q));
      if (!first) for (const q of now) if (!last.has(q) && Math.hypot(q.x - p.x, q.z - p.z) < 29) n.appeared++;
      first = false;
      for (const [q, was] of last)
        if (!now.has(q)) {
          last.delete(q);
          if (Math.hypot(q.x - p.x, q.z - p.z) < 29) n.vanished++;
        } else if (Math.hypot(q.x - was.x, q.z - was.z) > 0.5) n.jumps++;
      for (const q of now) {
        last.set(q, { x: q.x, z: q.z });
        if (q.busy && SOLID.some((b) => q.x > b.minX && q.x < b.maxX && q.z > b.minZ && q.z < b.maxZ)) n.walls++;
      }
    },
    n,
  };
}

const standing = (g: Gelanggang) => g.crew.filter((m) => m.state === "stand");
const roleOf = (g: Gelanggang, r: number) => g.crew.find((m) => m.role === r)!;

describe("the gelanggang", () => {
  const p = { x: 4, z: -22 };

  it("the pesilat walk over before the practice, set to in pairs with the guru at their head, and walk off to the lanes after it", () => {
    const c = new Crowd(LANES, seeded(1));
    const g = new Gelanggang(c, town, RING, seeded(2));
    run(c, g, p, null, 2);
    const w = watcher(c, p);
    w.look();
    const before = new Set(c.live);
    // called a while before the start: men off the lanes, others from round about
    run(c, g, p, "soon", LEAD, () => w.look());
    expect(g.crew.length).toBe(ALL);
    for (const m of g.crew) {
      expect(m.q.busy).toBe(true);
      expect(isWoman(c.people.indexOf(m.q))).toBe(false);
    }
    expect(g.crew.some((m) => before.has(m.q))).toBe(true);
    // everyone in their place soon after the start, facing their partner, each pair going through the moves
    run(c, g, p, "on", 6, () => w.look());
    expect(standing(g).length).toBe(ALL);
    expect(g.sparring).toBe(true);
    expect(g.guru).toBe(roleOf(g, 0).q);
    for (const m of standing(g)) {
      const at = g.place(m.role);
      expect(Math.hypot(m.q.x - at.x, m.q.z - at.z)).toBeLessThan(0.01);
      // at it: not one to stop and talk to
      expect(Jemaah.still(m.q)).toBe(true);
    }
    const a = roleOf(g, 1).q;
    const b = roleOf(g, 2).q;
    const turn = Math.atan2(b.x - a.x, b.z - a.z) - a.yaw;
    expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(0.05);
    const moves = new Set<string>();
    run(c, g, p, "on", LONG - 6, () => {
      w.look();
      moves.add(`${a.pose}/${b.pose}`);
    });
    expect(moves.has("kuda/kuda")).toBe(true);
    expect(moves.has("tumbuk/tangkis") || moves.has("tangkis/tumbuk")).toBe(true);
    // the end (the Maghrib azan): the salam, then off to the lanes, the guru after the pairs
    const crew = g.crew.map((m) => m.q);
    run(c, g, p, null, 0.5, () => w.look());
    for (const m of g.crew) expect(m.q.pose).toBe("salam");
    expect(g.sparring).toBe(false);
    const off = new Map<number, number>();
    const laneStarts = new Map<Person, number>();
    const walked = new Set<Person>();
    const watchLaneWalking = () => {
      for (const q of crew) {
        if (q.busy || walked.has(q)) continue;
        const start = laneStarts.get(q);
        if (start === undefined) laneStarts.set(q, q.s);
        else if (Math.abs(q.s - start) >= 0.0005) walked.add(q);
      }
    };
    run(c, g, p, null, 60, (t) => {
      w.look();
      for (const m of g.crew) if (m.state === "go" && !off.has(m.role)) off.set(m.role, t);
      watchLaneWalking();
    });
    expect(g.crew.length).toBe(0);
    expect(off.size).toBe(ALL);
    for (const [r, t] of off) if (r > 0) expect(off.get(0)!).toBeGreaterThanOrEqual(t);
    // back on the lanes and walking on
    const back = crew.filter((q) => c.people.includes(q));
    expect(back.length).toBe(ALL);
    run(c, g, p, null, 3, watchLaneWalking);
    for (const q of back) {
      expect(q.busy).toBe(false);
      expect(q.speed).toBeGreaterThan(0);
      // A single sample can catch the tick when an idle pause expires, before the next step.
      expect(walked.has(q)).toBe(true);
    }
    expect(w.n).toEqual({ jumps: 0, vanished: 0, appeared: 0, walls: 0 });
  });

  it("with nobody on the lanes near, those who come come into sight from behind something, not near the player", () => {
    const c = new Crowd([road([{ x: 300, z: 300 }, { x: 400, z: 300 }])], seeded(9));
    const g = new Gelanggang(c, town, RING, seeded(6));
    const watching = { x: 0, z: -20 };
    const sight = new FootPaths(SOLID, RING, town);
    const firsts = new Set<Vec2>();
    for (let t = -2; t < LEAD + 10; t += 0.1) {
      g.step(0.1, watching, t < 0 ? null : t < LEAD ? "soon" : "on");
      for (const m of g.crew) firsts.add(m.path[0]);
    }
    expect(firsts.size).toBe(ALL);
    for (const f of firsts) {
      expect(Math.hypot(f.x - watching.x, f.z - watching.z)).toBeGreaterThan(GELANGGANG.shy);
      expect(sight.seen(watching, f)).toBe(false);
    }
    expect(standing(g).length).toBe(ALL);
  });

  it("is found at it by a player who comes upon it, and let go when they leave", () => {
    const c = new Crowd(LANES, seeded(3));
    const g = new Gelanggang(c, town, RING, seeded(4));
    const far = { x: 0, z: -400 };
    run(c, g, far, "on", 5);
    expect(g.crew.length).toBe(0);
    run(c, g, { x: 0, z: -100 }, "on", 2);
    expect(standing(g).length).toBe(ALL);
    expect(g.sparring).toBe(true);
    run(c, g, far, "on", 1);
    expect(g.crew.length).toBe(0);
    expect(c.people.some((q) => q?.busy)).toBe(false);
  });

  it("scatters at a fright and does not set to again that practice", () => {
    const c = new Crowd(LANES, seeded(7));
    const g = new Gelanggang(c, town, RING, seeded(8));
    const near = { x: 0, z: -60 };
    run(c, g, { x: 0, z: -400 }, "on", 1);
    run(c, g, near, "on", 2);
    expect(g.sparring).toBe(true);
    const ran = c.scare({ x: 0, z: -4 }, 3).filter((q) => g.crew.some((m) => m.q === q));
    expect(ran.length).toBe(4);
    run(c, g, near, "on", 1);
    for (const q of ran) expect(q.busy).toBe(false);
    expect(g.sparring).toBe(false);
    run(c, g, near, "on", 40);
    expect(g.crew.length).toBe(0);
    expect(g.sparring).toBe(false);
  });
});
