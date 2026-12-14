import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BoxIndex } from "./boxIndex";
import { PLAYER_R, pushOut } from "./body";
import { clearContact } from "./engagement";
import { Game } from "./engine";
import { Crowd, seeded, type Person } from "./folk";
import { household } from "./homes";
import { hudMsgKey } from "./hudMsg";
import { DICTS } from "./i18n";
import { melakaGuards } from "./melaka";
import { PASAR } from "./pasar";
import { road, roads } from "./roads";
import type { Box } from "./logic";
import { STREET, STREET_KINDS, Street, clearWay, type StreetCtx, type StreetGuard, type StreetKind, type StreetWorld } from "./street";
import { defaultWallet, type Wallet } from "./trade";

/** one straight road, 400 m along x at z = 0, with a house every 20 m; nothing but dry, flat ground */
function town(over: Partial<StreetWorld> = {}): StreetWorld {
  const c = new Crowd([road(Array.from({ length: 101 }, (_, i) => ({ x: i * 4, z: 0 })))]);
  const houses = Array.from({ length: 21 }, (_, i) => ({ x: i * 20, z: 9 }));
  return {
    near: (x, z, r) => c.pointsNear(x, z, r),
    length: (i) => c.roadAt(i).length,
    side: () => 2,
    spot: (i, s, side) => c.spotOn(i, s, side),
    ground: () => 0,
    clear: () => true,
    walk: () => true,
    dry: () => true,
    homes: (x, z, r) => houses.filter((h) => Math.hypot(h.x - x, h.z - z) < r),
    ...over,
  };
}
const ctx = (over: Partial<StreetCtx> = {}): StreetCtx => ({ p: { x: 200, y: 0, z: 0, moving: false }, onFoot: true, calm: true, danger: false, part: "day", guards: [], ...over });
const DT = 1 / 30;
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** step until `stop`, the player moved by `walk` each step; all the news heard */
function run(st: Street, c: StreetCtx, secs: number, walk: (t: number) => void = () => {}, stop: () => boolean = () => false) {
  const news: string[] = [];
  for (let t = 0; t < secs && !stop(); t += DT) {
    walk(t);
    news.push(...st.update(DT, c));
  }
  return news;
}
/** the player walks or runs toward a place */
const toward = (c: StreetCtx, at: () => { x: number; z: number }, speed: number) => () => {
  const q = at();
  const d = gap(c.p, q) || 1;
  const go = Math.min(d, speed * DT);
  c.p.x += ((q.x - c.p.x) / d) * go;
  c.p.z += ((q.z - c.p.z) / d) * go;
  c.p.moving = go > 0;
};
const [thief, trader, child, mother] = [0, 1, 2, 3].map((i) => (st: Street) => st.people[i]!);

describe("when street events come", () => {
  it("wait for quiet walking, come one at a time, and never the same twice running", () => {
    const st = new Street(town(), seeded(4));
    expect(run(st, ctx({ calm: false }), 400)).toEqual([]);
    expect(run(st, ctx({ onFoot: false }), 400)).toEqual([]);
    const c = ctx({ guards: [{ id: 1, x: 240, z: 0.8, free: true }] });
    const seen: string[] = [];
    for (let i = 0; i < 12; i++) {
      const t0 = st.wait;
      expect(t0).toBeGreaterThanOrEqual(i ? STREET.every[0] : STREET.first[0]);
      const [first] = run(st, c, t0 + 30, undefined, () => !!st.kind);
      expect(first).toBe(`${st.kind}.start`);
      expect(first).not.toBe(seen[seen.length - 1]);
      seen.push(first);
      expect(STREET_KINDS.some((k) => st.begin(k, c))).toBe(false);
      st.end();
      // well away, so its people go
      st.update(DT, ctx({ p: { x: 200, y: 0, z: 300, moving: false } }));
      expect(st.people.every((q) => !q)).toBe(true);
    }
    expect(new Set(seen).size).toBe(3);
  });
  it("leave the night alone, and empty country", () => {
    for (const k of STREET_KINDS) {
      expect(new Street(town(), seeded(1)).begin(k, ctx({ part: "night", guards: [{ id: 1, x: 240, z: 0, free: true }] }))).toBe(false);
      expect(new Street(town({ homes: () => [] }), seeded(1)).begin(k, ctx())).toBe(false);
    }
  });
  it("cost nothing to pass by: each ends by itself once the player is gone, and its people go only out of sight", () => {
    for (const k of STREET_KINDS) {
      const st = new Street(town(), seeded(2));
      const c = ctx({ guards: [{ id: 1, x: 240, z: 0.8, free: true }] });
      expect(st.begin(k, c)).toBe(true);
      let nearest = Infinity;
      let had = st.people.filter((q) => q);
      run(st, c, 90, () => {
        c.p.z -= 3.4 * DT;
        for (const q of had) if (!st.people.includes(q)) nearest = Math.min(nearest, gap(q!, c.p));
        had = st.people.filter((q) => q);
      });
      expect([k, st.kind, st.held]).toEqual([k, null, []]);
      expect(st.people.every((q) => !q)).toBe(true);
      expect(nearest).toBeGreaterThan(STREET.out - 1);
    }
  });
});

describe("the thief", () => {
  const start = () => {
    const st = new Street(town(), seeded(7));
    const c = ctx();
    expect(st.begin("pencuri", c)).toBe(true);
    return { st, c };
  };
  it("runs past the player, and is not caught by someone standing still or riding", () => {
    for (const over of [{}, { onFoot: false }]) {
      const { st, c } = start();
      Object.assign(c, over);
      c.p.moving = !c.onFoot;
      let close = Infinity;
      const news = run(st, c, 60, () => void (close = thief(st) ? Math.min(close, gap(thief(st), c.p)) : close), () => !st.kind);
      expect(close).toBeLessThan(6);
      expect(news).toEqual(["pencuri.away"]);
    }
  });
  it("outpaces a walk, and is run down by a sprint", () => {
    const { st, c } = start();
    expect(run(st, c, 60, toward(c, () => thief(st), 6.2), () => st.phase !== "run")).toEqual(["pencuri.caught"]);
    expect(st.phase).toBe("goods");
    const slow = start();
    // (a walker who gives chase once he is by)
    run(slow.st, slow.c, 9);
    const was = gap(thief(slow.st), slow.c.p);
    expect(run(slow.st, slow.c, 20, toward(slow.c, () => thief(slow.st), 3.4))).toEqual([]);
    expect(gap(thief(slow.st), slow.c.p)).toBeGreaterThan(was + 20);
  });
  it("is cornered where the road ends, and gives himself up to whoever walks up", () => {
    const { st, c } = start();
    run(st, c, 60, toward(c, () => ({ x: thief(st).x + 20, z: 3 }), 6.2), () => !!thief(st).pose);
    expect([st.phase, thief(st).pose]).toEqual(["run", "crouchIdle"]);
    expect(run(st, c, 30, toward(c, () => thief(st), 3.4), () => st.phase !== "run")).toEqual(["pencuri.caught"]);
  });
  it("is not caught through a wall, though within reach, but is over a low one or from the open side", () => {
    const beside = (maxY: number) => {
      let solid = new BoxIndex([]);
      const st = new Street(town({ clear: (a, b) => clearContact(a, b, solid) }), seeded(7));
      const c = ctx();
      expect(st.begin("pencuri", c)).toBe(true);
      run(st, c, 60, toward(c, () => ({ x: thief(st).x + 20, z: 3 }), 6.2), () => !!thief(st).pose);
      // cornered, a wall along the road beside him and the player on the other side of it
      const q = thief(st);
      solid = new BoxIndex([{ minX: q.x - 4, maxX: q.x + 4, minY: 0, maxY, minZ: q.z + 0.5, maxZ: q.z + 0.6 }]);
      Object.assign(c.p, { x: q.x, z: q.z + 1, moving: true });
      return { st, c, q };
    };
    const { st, c, q } = beside(3);
    expect(run(st, c, 2)).toEqual([]);
    expect(st.phase).toBe("run");
    c.p.z = q.z - 1;
    expect(st.update(DT, c)).toEqual(["pencuri.caught"]);
    const low = beside(0.6);
    expect(low.st.update(DT, low.c)).toEqual(["pencuri.caught"]);
  });
  it("gets away in his own time from someone who keeps beside him behind a wall", () => {
    const st = new Street(town({ clear: () => false }), seeded(7));
    const c = ctx();
    expect(st.begin("pencuri", c)).toBe(true);
    let near = 0;
    let cornered = 0;
    const news = run(st, c, 200, () => {
      const q = thief(st);
      Object.assign(c.p, { x: q.x, z: q.z + 1, moving: true });
      near++;
      if (q.pose) cornered += DT;
    }, () => !st.kind);
    expect(near).toBeGreaterThan(100);
    expect(news).toEqual(["pencuri.away"]);
    expect(cornered).toBeCloseTo(STREET.thief.cornered, 0);
  });
  it("is held off by what stands round the player now, not when the street was made", () => {
    const g = Object.create(Game.prototype) as Game;
    Object.defineProperty(g, "solid", { writable: true, value: new BoxIndex([]) });
    Object.assign(g, { world: {}, crowd: {} });
    const w = g.streetWorld();
    const [a, b] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1.2 }];
    expect(w.clear(a, b)).toBe(true);
    Object.assign(g, { solid: new BoxIndex([{ minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: 0.5, maxZ: 0.6 }]) });
    expect(w.clear(a, b)).toBe(false);
  });
  it("leaves the goods to be given back, once, for a reward", () => {
    const { st, c } = start();
    expect(st.speak(trader(st)).opt).toBeNull();
    expect(st.answer("goods")).toBeNull();
    run(st, c, 60, toward(c, () => thief(st), 6.2), () => st.phase !== "run");
    run(st, c, 60, toward(c, () => trader(st), 3.4), () => gap(c.p, trader(st)) < 2);
    expect(st.speak(trader(st))).toEqual({ line: "say.goods", opt: "goods", pay: 0 });
    expect(st.answer("goods")).toEqual({ line: "say.returned", pay: STREET.pay.pencuri });
    expect(st.answer("goods")).toBeNull();
    expect(st.speak(trader(st)).pay).toBe(0);
    expect(st.talkable()).not.toContain(st.people[0]);
  });
});

describe("the toll", () => {
  const start = () => {
    const guards: StreetGuard[] = [
      { id: 5, x: 240, z: 0.8, free: true },
      { id: 6, x: 240, z: -0.8, free: true },
      { id: 7, x: 300, z: 0, free: true },
    ];
    const st = new Street(town(), seeded(3));
    const c = ctx({ guards });
    expect(st.begin("peras", c)).toBe(true);
    return { st, c, guards };
  };
  it("holds the pair by the trader, and they let him go poorer if nobody steps in", () => {
    const { st, c } = start();
    const at = { ...trader(st) };
    expect(st.held.sort()).toEqual([5, 6]);
    expect(run(st, c, STREET.toll.time + 2, undefined, () => !st.kind)).toEqual(["peras.paid"]);
    expect(st.held).toEqual([]);
    expect(gap(at, { x: 240, z: 0 })).toBeLessThan(4.5);
  });
  it("is over the moment either looks away; he runs from them, waits, and gives thanks once", () => {
    const { st, c, guards } = start();
    guards[1].free = false;
    expect(st.update(DT, c)).toEqual(["peras.freed"]);
    expect(st.held).toEqual([]);
    const was = gap(trader(st), guards[0]);
    run(st, c, 12);
    expect(gap(trader(st), guards[0])).toBeGreaterThan(was + 20);
    expect(st.speak(trader(st))).toEqual({ line: "say.freed", opt: null, pay: STREET.pay.peras });
    expect(st.speak(trader(st)).pay).toBe(0);
  });
  it("is not counted as his rescue when the guards are simply gone (the player began again)", () => {
    const { st, c, guards } = start();
    guards[0].x = guards[1].x = 100;
    expect(st.update(DT, c)).toEqual([]);
    expect(st.kind).toBeNull();
  });
  it("does not start by guards with something on their minds", () => {
    const busy = [{ id: 5, x: 240, z: 0.8, free: true }, { id: 6, x: 244, z: 0, free: false }];
    expect(new Street(town(), seeded(3)).begin("peras", ctx({ guards: busy }))).toBe(false);
  });
});

describe("the lost child", () => {
  const start = (seed = 5) => {
    const st = new Street(town(), seeded(seed));
    const c = ctx();
    expect(st.begin("anak", c)).toBe(true);
    return { st, c };
  };
  const meet = () => {
    const s = start();
    const heard = run(s.st, s.c, 60, toward(s.c, () => child(s.st), 3.4), () => gap(s.c.p, child(s.st)) < 2);
    expect(heard).toEqual(["anak.cry"]);
    expect(s.st.speak(child(s.st)).opt).toBe("walk");
    expect(s.st.answer("walk")?.line).toBe("say.come");
    return s;
  };
  it("is a small figure, and follows the player home to his mother", () => {
    const { st, c } = meet();
    expect(child(st).size).toBeLessThan(0.8);
    const home = st.focus()!;
    expect(gap(home, mother(st))).toBeLessThan(0.01);
    let back = 0;
    const news = run(st, c, 120, (t) => {
      toward(c, () => home, 3.4)();
      if (t > 4 && st.kind) back = Math.max(back, gap(child(st), c.p));
    }, () => !st.kind);
    expect(news).toEqual(["anak.home"]);
    expect(back).toBeLessThan(9);
    // he goes to her, and they stay there together
    run(st, c, 10);
    expect(gap(child(st), mother(st))).toBeLessThan(1.1);
  });
  it("keeps to the player's own steps, so not through what the player went round", () => {
    const { st, c } = meet();
    const way = [{ x: c.p.x, z: -20 }, { x: c.p.x + 25, z: -20 }, { x: c.p.x + 25, z: -2 }];
    const trod: { x: number; z: number }[] = [];
    let i = 0;
    let off = 0;
    run(st, c, 30, () => {
      if (way[i] && gap(c.p, way[i]) < 0.1) i++;
      if (way[i]) toward(c, () => way[i], 3.4)();
      trod.push({ x: c.p.x, z: c.p.z });
      off = Math.max(off, Math.min(...trod.map((q) => gap(q, child(st)))));
    }, () => !st.kind || !way[i]);
    expect(off).toBeLessThan(2.1);
  });
  it("is not home while a wall stands between him and his mother, but is as soon as the way is open", () => {
    const near = (make: (m: { x: number; z: number }) => Box[]) => {
      let solid = new BoxIndex([]);
      const st = new Street(town({ walk: (a, b) => clearWay(a, b, solid, () => 0), clear: (a, b) => clearContact(a, b, solid) }), seeded(5));
      const c = ctx();
      expect(st.begin("anak", c)).toBe(true);
      run(st, c, 60, toward(c, () => child(st), 3.4), () => gap(c.p, child(st)) < 2);
      st.answer("walk");
      const m = mother(st);
      solid = new BoxIndex(make(m));
      // the two of them at the far side of it, 4 m from her
      Object.assign(child(st), { x: m.x, z: m.z - 4 });
      Object.assign(c.p, { x: m.x, z: m.z - 5, moving: false });
      return { st, c, m: { x: m.x, z: m.z } };
    };
    const open = near(() => []);
    expect(open.st.update(DT, open.c)).toEqual(["anak.home"]);
    // a mother with her back to a post is still reached
    const post = near((m) => [{ minX: m.x - 0.1, maxX: m.x + 0.1, minY: 0, maxY: 3, minZ: m.z + 0.1, maxZ: m.z + 0.3 }]);
    expect(run(post.st, post.c, 20, toward(post.c, () => ({ x: post.m.x + 1, z: post.m.z }), 3.4), () => !post.st.kind)).toEqual(["anak.home"]);

    const { st, c, m } = near((q) => [{ minX: q.x - 5, maxX: q.x + 5, minY: 0, maxY: 3, minZ: q.z - 2.1, maxZ: q.z - 2 }]);
    expect(run(st, c, 3)).toEqual([]);
    expect(st.phase).toBe("walk");
    // round the end of it
    const way = [{ x: m.x + 7, z: m.z - 5 }, { x: m.x + 7, z: m.z + 1 }, { x: m.x, z: m.z + 1 }];
    let i = 0;
    const news = run(st, c, 40, () => {
      if (way[i] && gap(c.p, way[i]) < 0.15) i++;
      if (way[i]) toward(c, () => way[i], 3.4)();
    }, () => !st.kind);
    expect(news).toEqual(["anak.home"]);
    // and he walks on to her, not through it
    run(st, c, 8);
    expect(gap(child(st), m)).toBeLessThan(1.1);
  });
  it("calls out and waits when left behind, and comes on again when fetched", () => {
    const { st, c } = meet();
    c.p.x += 40;
    expect(run(st, c, 5)).toEqual(["anak.wait"]);
    const at = { ...child(st) };
    run(st, c, 5);
    expect(gap(at, child(st))).toBe(0);
    run(st, c, 30, toward(c, () => child(st), 3.4), () => gap(c.p, child(st)) < 2);
    c.p.z -= 4;
    run(st, c, 4);
    expect(gap(at, child(st))).toBeGreaterThan(1);
  });
  it("keeps down while there is a fight, and stays put while the player rides, swims or is on a roof", () => {
    for (const [over, y] of [[{ danger: true }, 0], [{ onFoot: false }, 0], [{}, 5]] as const) {
      const { st, c } = meet();
      const at = { ...child(st) };
      Object.assign(c, over);
      c.p.y = y;
      run(st, c, 3, () => void (c.p.z -= 2 * DT));
      expect(gap(at, child(st))).toBeLessThan(0.01);
      if (c.danger) expect(child(st).pose).toBe("crouchIdle");
    }
  });
  it("is taken home by a neighbour if the player goes off without him", () => {
    const { st, c } = meet();
    c.p.z -= STREET.far + 5;
    expect(st.update(DT, c)).toEqual(["anak.neighbour"]);
    expect(st.kind).toBeNull();
  });
  /** the child met, with these boxes standing about (given from where he is), and whether he is ever inside one */
  const among = (make: (x: number, z: number) => Box[], dry: (x: number, z: number) => boolean = () => true) => {
    let solid = new BoxIndex([]);
    const st = new Street(town({ dry: (x, z) => dry(x, z), walk: (a, b) => clearWay(a, b, solid, () => 0) }), seeded(5));
    const c = ctx();
    expect(st.begin("anak", c)).toBe(true);
    run(st, c, 60, toward(c, () => child(st), 3.4), () => gap(c.p, child(st)) < 2);
    st.answer("walk");
    const from = { x: child(st).x, z: child(st).z };
    solid = new BoxIndex(make(from.x, from.z));
    const inside = () => {
      const q = child(st);
      const at = { x: q.x, z: q.z };
      pushOut(at, 0.1, solid, 0, 1.2);
      return gap(at, q) > 1e-6;
    };
    return { st, c, from, inside, solid: () => solid };
  };
  /** the player walks these places in turn, pushed out of what is solid as the engine does, at so many frames a second */
  const walkWay = (s: ReturnType<typeof among>, way: { x: number; z: number }[], speed: number, fps = 30) => {
    const news: string[] = [];
    let hit = 0;
    let i = 0;
    for (let t = 0; t < 60 && i < way.length && s.st.kind; t += 1 / fps) {
      const d = gap(s.c.p, way[i]);
      const go = Math.min(d, speed / fps);
      if (d < 0.15) {
        i++;
        continue;
      }
      s.c.p.x += ((way[i].x - s.c.p.x) / d) * go;
      s.c.p.z += ((way[i].z - s.c.p.z) / d) * go;
      s.c.p.moving = true;
      pushOut(s.c.p, PLAYER_R, s.solid(), 0);
      news.push(...s.st.update(1 / fps, s.c));
      if (s.inside()) hit++;
    }
    return { news, hit };
  };
  const wallAt = (x: number, z: number): Box => ({ minX: x - 6, maxX: x + 6, minY: 0, maxY: 3, minZ: z - 5.1, maxZ: z - 5 });

  it("goes round a corner with the player, close in or at a run on a slow phone, and never through it", () => {
    for (const [speed, fps] of [[3.4, 30], [6.2, 30], [6.2, 12]]) {
      const s = among((x, z) => [{ minX: x + 3, maxX: x + 9, minY: 0, maxY: 3, minZ: z - 12, maxZ: z - 3 }]);
      const { x, z } = s.from;
      // along the near wall, hard round the corner and up the side
      const r = walkWay(s, [{ x: x + 7, z: z - 2.55 }, { x: x + 2.55, z: z - 2.55 }, { x: x + 2.55, z: z - 12 }], speed, fps);
      expect([speed, fps, r.hit, r.news]).toEqual([speed, fps, 0, []]);
      run(s.st, s.c, 6);
      expect(gap(child(s.st), s.c.p)).toBeLessThan(2.1);
    }
  });
  it("can step away from a post he stands against, but not through a wall", () => {
    const way = (b: Box, to: { x: number; z: number }) => clearWay({ x: 0, z: 0 }, to, new BoxIndex([b]), () => 0);
    const post: Box = { minX: 0.05, maxX: 0.25, minY: 0, maxY: 2, minZ: -0.1, maxZ: 0.1 };
    expect(way(post, { x: -2, z: 0 })).toBe(true);
    expect(way({ ...post, maxX: 3 }, { x: 2, z: 0 })).toBe(false);
    expect(way({ minX: -5, maxX: 5, minY: 0, maxY: 3, minZ: 0.3, maxZ: 0.34 }, { x: 0, z: 2 })).toBe(false);
  });
  it("goes round a corner the player takes at a running jump", () => {
    const s = among((x, z) => [{ minX: x + 3, maxX: x + 9, minY: 0, maxY: 3, minZ: z - 12, maxZ: z - 3 }]);
    const { x, z } = s.from;
    const near = walkWay(s, [{ x: x + 5, z: z - 2.55 }], 6.2);
    // in the air round the corner (4.5 m in 0.72 s)
    Object.assign(s.c, { onFoot: false, hop: true });
    s.c.p.y = 1.2;
    const over = walkWay(s, [{ x: x + 2.55, z: z - 2.55 }, { x: x + 2.55, z: z - 5 }], 6.2);
    Object.assign(s.c, { onFoot: true, hop: false });
    s.c.p.y = 0;
    const after = walkWay(s, [{ x: x + 2.55, z: z - 12 }], 6.2);
    expect([near, over, after]).toEqual(Array(3).fill({ news: [], hit: 0 }));
    run(s.st, s.c, 6);
    expect(gap(child(s.st), s.c.p)).toBeLessThan(2.1);
  });
  it("does not follow over a wall the player climbs: he calls once, waits, and comes on round it when fetched", () => {
    const s = among((x, z) => [wallAt(x, z)]);
    const { x, z } = s.from;
    walkWay(s, [{ x, z: z - 4.5 }], 3.4);
    // up and over, not on the ground meanwhile
    s.c.onFoot = false;
    run(s.st, s.c, 0.6);
    s.c.onFoot = true;
    s.c.p.z = z - 8;
    const heard = run(s.st, s.c, 10, () => void expect(s.inside()).toBe(false));
    expect(heard).toEqual(["anak.wait"]);
    expect(child(s.st).z).toBeGreaterThan(z - 5);
    expect(child(s.st).pose).toBe("wonder");
    // round by the end of it, back to him, and round again with him
    const back = walkWay(s, [{ x: x + 7, z: z - 7 }, { x: x + 7, z: z - 4 }, { x: x + 1, z: z - 4 }, { x: x + 7, z: z - 4 }, { x: x + 7, z: z - 7 }, { x, z: z - 7 }], 3.4);
    expect(back).toEqual({ news: [], hit: 0 });
    run(s.st, s.c, 6);
    expect(gap(child(s.st), s.c.p)).toBeLessThan(2.1);
  });
  it("does not cross water the player jumps, nor a crate, but steps over what is low", () => {
    const over = (s: ReturnType<typeof among>) => {
      const { x, z } = s.from;
      walkWay(s, [{ x, z: z - 2.5 }], 3.4);
      Object.assign(s.c, { onFoot: false, hop: true });
      s.c.p.y = 1.2;
      run(s.st, s.c, 0.6, () => void (s.c.p.z -= 6 * DT));
      Object.assign(s.c, { onFoot: true, hop: false });
      s.c.p.y = 0;
      s.c.p.z = z - 6;
      run(s.st, s.c, 8);
      return child(s.st).z - z;
    };
    let ditch = Infinity;
    const wet = among((_x, z) => ((ditch = z), []), (_x, z) => z > ditch - 3 || z < ditch - 5);
    expect(over(wet)).toBeGreaterThan(-3);
    const crate = (h: number) => among((x, z) => [{ minX: x - 1, maxX: x + 1, minY: 0, maxY: h, minZ: z - 5, maxZ: z - 4 }]);
    expect(over(crate(0.9))).toBeGreaterThan(-4);
    expect(over(crate(0.4))).toBeLessThan(-4);
  });
  it("never lives across the water", () => {
    const st = new Street(town({ dry: (x) => x < 195 || x > 205 }), seeded(5));
    for (let i = 0; i < 20; i++) {
      if (!st.begin("anak", ctx())) continue;
      const a = child(st).x;
      st.answer("walk");
      expect(a < 200).toBe(st.focus()!.x < 200);
      st.end();
      st.update(DT, ctx({ p: { x: 200, y: 0, z: 400, moving: false } }));
    }
  });
});

describe("what is said", () => {
  it("every line, goal and answer has its words", () => {
    const say = ["chase", "goods", "returned", "toll", "freed", "lost", "come", "follow", "safe", "waiting", "mother", "bye"].map((k) => `street.say.${k}`);
    const goal = ["run", "goods", "bully", "thanks", "lost", "walk"].map((k) => `street.goal.${k}`);
    const toast = ["pencuri.start", "pencuri.caught", "pencuri.away", "peras.start", "peras.freed", "peras.paid", "anak.start", "anak.neighbour", "pay"].map((k) => `street.toast.${k}`);
    const talk = ["pencuri.start", "peras.start", "anak.cry", "anak.wait", "anak.home"].map((k) => `street.talk.${k}`);
    const who = ["trader", "child", "mother"].map((k) => `street.who.${k}`);
    for (const k of [...say, ...goal, ...toast, ...talk, ...who, "chat.opt.goods", "chat.opt.walk"]) expect(DICTS.ms, k).toHaveProperty([k]);
  });
});

/** the engine's own methods over just the state they touch */
function play(kind: StreetKind, guards: object[] = []) {
  const g = Object.create(Game.prototype) as Game;
  const st = new Street(town(), seeded(5));
  const own: Record<string, unknown> = {
    def: { world: "melaka", objective: { kind: "free" } },
    crowd: {},
    world: { loaded: true },
    street: st,
    guards,
    p: { x: 200, y: 0, z: 0, yaw: 0, moving: false, grounded: true },
    lang: "en",
    wallet: defaultWallet(),
    dest: null,
    chat: null,
    jobLog: {},
    dayT: 0,
    toast: vi.fn(),
    streetCtx: () => ctx({ p: { ...g.p }, guards: (guards as { id: number; x: number; z: number; brain: { state: string } }[]).map((q) => ({ id: q.id, x: q.x, z: q.z, free: q.brain.state === "patrol" })) }),
    setW: (w: Wallet) => void (g.wallet = w),
    setDestination: (x: number | null, z = 0) => ((g.dest = x === null ? null : { x, z }), true),
  };
  for (const [k, v] of Object.entries(own)) Object.defineProperty(g, k, { value: v, writable: true, configurable: true });
  expect(g.tryStreet(kind)).toBe(true);
  return { g, st };
}

describe("playing them", () => {
  it("the patrol is kept by the trader only while at peace, and nothing else about it is touched", () => {
    const guard = () => ({ id: 5, x: 240, z: 0.8, yaw: 9, wait: 0, meter: 0, brain: { state: "patrol" } });
    const [a, far] = [guard(), { ...guard(), id: 8, x: 320 }];
    const { g, st } = play("peras", [a, far]);
    g.stepStreet(DT);
    const t = st.people[1]!;
    expect(a).toEqual({ ...guard(), wait: 0.5, yaw: Math.atan2(t.x - a.x, t.z - a.z) });
    expect(far).toEqual({ ...guard(), id: 8, x: 320 });
    a.brain.state = "suspicious";
    a.wait = 0;
    g.stepStreet(DT);
    expect([a.wait, st.phase]).toEqual([0, "thanks"]);
  });
  it("the child's way home is marked when he is taken along, and paid for and lifted there", () => {
    const { g, st } = play("anak");
    expect(g.talkStreet({} as Person)).toBe(false);
    expect(g.talkStreet(st.people[2]!)).toBe(true);
    expect(g.chat!.opts).toEqual(["walk", "bye"]);
    g.pickStreet("walk");
    expect(g.chat!.line.map(hudMsgKey)).toEqual(["street.say.come"]);
    expect(g.dest).toEqual(st.focus());
    expect(hudMsgKey(g.jobGoal())).toBe("street.goal.walk");
    const q = st.people[2]!;
    Object.assign(q, { x: st.focus()!.x + 3, z: st.focus()!.z });
    Object.assign(g.p, { x: q.x + 1, z: q.z });
    g.stepStreet(DT);
    expect(g.wallet.pitis).toBe(defaultWallet().pitis + STREET.pay.anak);
    expect([g.dest, st.kind]).toEqual([null, null]);
  });
});

const dir = "public/models/world";
const have = ["placements.json", "terrain_w.f32"].every((f) => fs.existsSync(`${dir}/${f}`));
describe.skipIf(!have)("on the real map", () => {
  it("each finds its place all over the town by day, and leaves the player clear of them at first", () => {
    const W = new Float32Array(fs.readFileSync(`${dir}/terrain_w.f32`).buffer.slice(0));
    const dry = (x: number, z: number) => W[Math.round((4000 - z) / 7.8125) * 1025 + Math.round((4000 - x) / 7.8125)] < -9000;
    const placed = JSON.parse(fs.readFileSync(`${dir}/placements.json`, "utf8")) as { asset: string; x: number; y: number; z: number }[];
    const houses = placed
      .filter((p) => p.asset.startsWith("rumah_") && p.asset !== "rumah_ulama")
      .map((p, i) => ({ i, asset: p.asset, x: -p.x, y: p.z, z: p.y, yaw: 0 }))
      .filter((h) => household(h) > 0);
    const rs = roads(dry);
    const c = new Crowd(rs);
    const w = town({
      clear: () => true,
      walk: () => true,
      near: (x, z, r) => c.pointsNear(x, z, r),
      length: (i) => c.roadAt(i).length,
      spot: (i, s, side) => c.spotOn(i, s, side),
      dry,
      homes: (x, z, r) => houses.filter((h) => Math.hypot(h.x - x, h.z - z) < r),
    });
    const guards = melakaGuards(rs, dry).map((g, id) => ({ id, ...g.waypoints[0], free: true }));
    const spots = c.pointsNear(PASAR.x, PASAR.z, 500).filter((_, i) => i % 12 === 0);
    expect(spots.length).toBeGreaterThan(20);
    const found: Record<StreetKind, number> = { pencuri: 0, peras: 0, anak: 0 };
    spots.forEach((p, i) => {
      for (const k of STREET_KINDS) {
        const st = new Street(w, seeded(i));
        if (!st.begin(k, ctx({ p: { x: p.x, y: 0, z: p.z, moving: false }, guards }))) continue;
        found[k]++;
        for (const q of st.people) if (q) expect(gap(q, p)).toBeGreaterThan(15);
      }
    });
    for (const k of STREET_KINDS) expect([k, found[k] / spots.length > 0.15]).toEqual([k, true]);
  });
});
