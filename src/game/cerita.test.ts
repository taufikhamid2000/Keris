import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { TELLERS, ULAMA, dayOnly, lastTale, nextTale, talesDone, tellerAt, tells } from "./cerita";
import { MISSION_OF, STORY, isUnlocked, storyLevelId } from "./chapters";
import { Game } from "./engine";
import type { Person } from "./folk";
import { HOUSES, household } from "./homes";
import { hudMsgKey } from "./hudMsg";
import { DICTS } from "./i18n";
import { JOB_NEAR } from "./jobs";
import { KENALAN, type KenalanId } from "./kenalan";
import { LEVELS, type LevelDef } from "./levels";
import { MELAKA } from "./melaka";
import { defaultSave, parseSave, recordStart, recordWin, serializeSave, type SaveData } from "./save";

const RUN = { time: 60, alerts: 0, fromStart: true };
const win = (s: SaveData, level: string) => recordWin(s, RUN, MISSION_OF[level]).data;
const upTo = (n: number) => STORY.slice(0, n).reduce(win, defaultSave());

describe("the story's tellers", () => {
  it("are one for every mission, all six named people among them", () => {
    expect(STORY).toHaveLength(10);
    expect(Object.keys(TELLERS).sort()).toEqual([...STORY].sort());
    const named = new Set(Object.values(TELLERS).filter((w) => typeof w === "string"));
    expect(named).toEqual(new Set(KENALAN.map((k) => k.id)));
  });
  it("keep places someone is really at by day, the teacher himself near enough to be known", () => {
    for (const w of Object.values(TELLERS))
      if (typeof w !== "string") expect(household({ i: 0, asset: w.asset, x: w.x, y: 0, z: w.z, yaw: 0 }), w.asset).toBeGreaterThan(0);
    const [bx, by] = HOUSES.rumah_ulama.day[0];
    expect(Math.hypot(bx, by)).toBeLessThan(JOB_NEAR);
    expect(tells("masjid", { ...ULAMA, ulama: true })).toBe(true);
    expect(tells("masjid", { ...ULAMA })).toBe(false);
    expect(tells("masjid", { asset: "rumah_ulama", x: 490.73, z: 1071.53, ulama: true })).toBe(false);
  });
  it("have all their words in both tongues", () => {
    for (const l of STORY)
      for (const k of ["who", "ask", "after"])
        for (const d of [DICTS.ms, DICTS.en]) expect(d[`cerita.${l}.${k}`], `${l}.${k}`).toBeTruthy();
    for (const o of ["story", "storyGo", "storyNo"]) expect(DICTS.ms[`chat.opt.${o}`]).toBeTruthy();
  });
});

describe("how far the story has come", () => {
  it("is read from the save, whatever mission an old one has reached", () => {
    for (let n = 0; n <= STORY.length; n++) {
      const old = JSON.parse(serializeSave(upTo(n))) as Record<string, unknown>;
      // a save from before the jobs and the open map's stops
      delete old.jobs;
      delete old.stops;
      const s = parseSave(JSON.stringify(old));
      expect([nextTale(s), lastTale(s), talesDone(s)]).toEqual([STORY[n] ?? null, STORY[n - 1] ?? null, n]);
      if (n < STORY.length) expect(nextTale(s)).toBe(storyLevelId(s));
    }
  });
  it("goes to the first one missed when they were played out of order", () => {
    const s = ["harbour", "jungle", "kota"].reduce(win, defaultSave());
    expect([nextTale(s), lastTale(s), talesDone(s)]).toEqual(["kampung", "harbour", 3]);
    const none = win(defaultSave(), "plans");
    expect([nextTale(none), lastTale(none)]).toEqual(["harbour", null]);
  });
});

/** the engine's own methods over just the state they touch, with a save the way GameClient keeps it */
function town(save = defaultSave()) {
  const g = Object.create(Game.prototype) as Game;
  const held = { save };
  let known: KenalanId | null = null;
  const own: Record<string, unknown> = {
    def: MELAKA,
    phase: "playing",
    p: { x: 0, y: 0, z: 0, yaw: 0 },
    camYaw: 0,
    lang: "en",
    jobLog: {},
    jobTrack: null,
    dayT: 0,
    chat: null,
    hudTimer: 0,
    pendingTravel: null,
    storyBack: null,
    taleSaid: null,
    taleTried: null,
    guards: [],
    fogDirty: false,
    fog: { cols: 0 },
    chron: { begin: vi.fn() },
    dalang: { begin: vi.fn() },
    clearFog: vi.fn(),
    clearKapitan: vi.fn(),
    told: () => held.save,
    knownAs: () => known,
    swapLevel: vi.fn((def: LevelDef) => {
      g.def = def;
    }),
    clearSpot: (_: unknown, at: { x: number; z: number }) => ({ x: at.x + 4, z: at.z }),
    cb: {
      onTravel: vi.fn(),
      onCheckpoint: () => {
        held.save = recordStart(held.save, g.def.missionId);
      },
    },
  };
  for (const [k, v] of Object.entries(own)) Object.defineProperty(g, k, { value: v, writable: true, configurable: true });
  /** walk up to the teller of a mission and speak */
  const meet = (level: string) => {
    const w = TELLERS[level];
    known = typeof w === "string" ? w : null;
    const who = { ...tellerAt(level, {}), y: 0, house: 7, asset: typeof w === "string" ? "gerai" : w.asset, ulama: w === ULAMA } as Person;
    const hello = g.taleHello(who);
    g.chat = { who, kind: "folk", shop: null, house: 7, opts: ["greet", ...(g.taleWith(who) ? (["story"] as const) : []), "bye"], sel: 0, line: [], panel: null };
    return hello;
  };
  /** the end of the frame */
  const frame = () => {
    const e = g.pendingTravel;
    g.pendingTravel = null;
    if (e) g.doTravel(e);
  };
  const comeBack = () => {
    g.def = MELAKA;
    g.followTale();
    const at = g.backAt();
    g.arriveBack({} as never);
    return at;
  };
  return { g, held, meet, frame, comeBack, said: () => g.chat!.line.map(hudMsgKey) };
}

describe("the story, told in the town", () => {
  it("is walked through, all ten missions in order, each from its teller and back to them", () => {
    const { g, held, meet, frame, comeBack, said } = town();
    const played: string[] = [];
    for (const level of STORY) {
      // only the next one's teller has it to offer, and the map says who
      for (const other of STORY) {
        if (TELLERS[other] === TELLERS[level]) continue;
        meet(other);
        expect(g.chat!.opts, `${other} during ${level}`).not.toContain("story");
      }
      expect(g.storyMark()).toMatchObject({ level, ...tellerAt(level, {}), done: played.length, total: 10 });
      meet(level);
      g.pickStory("story");
      expect(said()).toEqual([`cerita.${level}.ask`]);
      expect(g.chat!.opts).toEqual(["greet", "storyGo", "storyNo", "bye"]);
      g.pickStory("storyGo");
      expect(g.chat).toBeNull();
      frame();
      expect(g.def).toBe(LEVELS.find((l) => l.id === level));
      expect(g.cb.onTravel).toHaveBeenLastCalledWith(g.def);
      expect(isUnlocked(held.save, level)).toBe(true);
      expect(held.save.checkpointMission).toBe(MISSION_OF[level]);
      held.save = win(held.save, level);
      played.push(level);
      // back beside the one who told it, who speaks of it once
      const at = comeBack();
      expect(at).toEqual(tellerAt(level, {}));
      expect(Math.hypot(g.p.x - at!.x, g.p.z - at!.z)).toBeLessThan(40);
      expect(g.storyBack).toBeNull();
      expect(meet(level)).toBe(`cerita.${level}.after`);
      expect(meet(level)).toBeNull();
    }
    expect(played).toEqual(STORY);
    expect(g.storyMark()).toBeNull();
    expect(g.storyGoal()).toBe("");
    for (const level of STORY) {
      meet(level);
      expect(g.chat!.opts).not.toContain("story");
    }
  });
  it("can be put off, and nothing begins", () => {
    const { g, meet, frame, said } = town();
    meet("harbour");
    g.pickStory("story");
    g.pickStory("storyNo");
    expect(said()).toEqual(["cerita.no"]);
    expect(g.chat!.opts).toEqual(["greet", "story", "bye"]);
    expect(g.chat!.opts[g.chat!.sel]).toBe("bye");
    frame();
    expect([g.def, g.storyBack]).toEqual([MELAKA, null]);
  });
  it("is still offered to one who comes back without having done it", () => {
    const { g, meet, frame, comeBack } = town(upTo(1));
    meet("kampung");
    g.pickStory("storyGo");
    frame();
    expect(comeBack()).toEqual(tellerAt("kampung", {}));
    expect(meet("kampung")).toBe("cerita.back");
    expect(g.chat!.opts).toContain("story");
  });
  it("comes back to the last mission's teller when the next was begun from the end screen", () => {
    const { g, held, meet, frame, comeBack } = town();
    meet("harbour");
    g.pickStory("storyGo");
    frame();
    held.save = win(held.save, "harbour");
    g.def = LEVELS.find((l) => l.id === "kampung")!;
    g.followTale();
    held.save = win(held.save, "kampung");
    expect(comeBack()).toEqual(tellerAt("kampung", {}));
  });
  it("leaves a start from the menus where it was", () => {
    const { g, comeBack } = town(upTo(3));
    g.def = LEVELS.find((l) => l.id === "jungle")!;
    g.followTale();
    expect(comeBack()).toBeNull();
    expect([g.p.x, g.p.z]).toEqual([0, 0]);
  });
  it("says when the teller is not to be seen", () => {
    const { g } = town(upTo(3));
    expect(dayOnly("jungle")).toBe(true);
    Object.assign(g.p, tellerAt("jungle", {}));
    expect(hudMsgKey(g.storyGoal())).toBe("cerita.goal");
    g.dayT = 0.2 * 1200; // dusk
    expect(hudMsgKey(g.storyGoal())).toBe("cerita.shut");
  });
});

const placed = "public/models/world/placements.json";
describe.skipIf(!fs.existsSync(placed))("on the real map", () => {
  it("the scholar's compound is where the teller is looked for", () => {
    const list = JSON.parse(fs.readFileSync(placed, "utf8")) as { asset: string; x: number; y: number }[];
    expect(list.some((p) => p.asset === ULAMA.asset && Math.hypot(-p.x - ULAMA.x, p.y - ULAMA.z) < 0.1)).toBe(true);
  });
});
