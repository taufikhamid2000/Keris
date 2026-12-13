import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { Game } from "./engine";
import { household } from "./homes";
import { DICTS } from "./i18n";
import { JOBS, active, cleanJobs, doStep, jobById, jobDone, jobWith, offered, stepAt, stepOf, takeJob, type JobLog, type Keeper, type Spoken, type Who } from "./jobs";
import { hudMsgKey } from "./hudMsg";
import type { KenalanId } from "./kenalan";
import { defaultSave, exportCode, importCode, parseSave, resetProgress, sanitize } from "./save";
import { defaultWallet, type Wallet } from "./trade";
import type { Person } from "./folk";
import type { ChatOpt } from "./engine/types";

const job = (id: string) => jobById(id)!;
const keepers = JOBS.flatMap((j) => j.steps.flatMap((s) => (s.kind === "find" || typeof s.who === "string" ? [] : [s.who])));
/** someone met by name, wherever they are */
const met = (id: KenalanId): Spoken => ({ id, x: 0, z: 0 });
const ALL = Object.fromEntries(JOBS.map((j) => [j.id, 0])) as JobLog;
const wallet = (bag: Wallet["bag"] = {}): Wallet => ({ ...defaultWallet(), bag });

describe("the townsfolk's jobs", () => {
  it("are asked by people who are really there by day", () => {
    for (const k of keepers) expect(household({ i: 0, asset: k.asset, x: k.x, y: 0, z: k.z, yaw: 0 }), `${k.asset} at ${k.x}, ${k.z}`).toBeGreaterThan(0);
  });
  it("have all their words", () => {
    for (const j of JOBS) {
      const keys = ["name", "ask", "yes", "wait", ...j.steps.map((_, i) => `goal.${i}`), ...j.steps.flatMap((s, i) => (s.kind === "find" ? [] : [`give.${i}`]))];
      for (const k of keys) expect(DICTS.ms, k).toHaveProperty([`job.${j.id}.${k}`]);
    }
  });
  it("are offered once, only by the one who gives them", () => {
    const j = job("bilah");
    expect(jobWith({}, wallet(), met("awang"))).toEqual({ job: j, act: "offer" });
    expect(jobWith({}, wallet(), met("budin"))).toBeNull();
    // the others at the same forge have no names, and no job to give
    expect(jobWith({}, wallet(), { asset: "pandai_besi", x: -114, z: 374.7 })).toBeNull();
    expect(jobWith({ ...ALL, bilah: 2 }, wallet(), met("awang"))?.act).not.toBe("offer");
    expect(takeJob({ bilah: 1 }, j)).toEqual({ bilah: 1 });
  });
  it("go from one smith to the next, and pay once at the end", () => {
    const j = job("bilah");
    const [a, b] = j.steps.map((s) => ({ asset: "pandai_besi", ...stepAt(s, {}) }));
    let log = takeJob({}, j);
    const w = wallet();
    expect(jobWith(log, w, met("awang"))?.act).toBe("wait");
    expect(jobWith(log, w, b)).toBeNull();
    expect(jobWith(log, w, a)?.act).toBe("give");
    const one = doStep(log, w, j)!;
    expect([one.done, one.w.pitis]).toEqual([false, w.pitis]);
    log = one.log;
    const two = doStep(log, one.w, j)!;
    expect([two.done, two.w.pitis]).toEqual([true, w.pitis + j.pay]);
    expect(doStep(two.log, two.w, j)).toBeNull();
    expect(active(two.log)).toEqual([]);
    expect(offered(two.log)).not.toContain(j);
  });
  it("take only what was asked out of the bag, and nothing while it is short", () => {
    const j = job("ikan");
    const log = takeJob({}, j);
    expect(doStep(log, wallet({ ikan_segar: 2 }), j)).toBeNull();
    expect(jobWith(log, wallet({ ikan_segar: 2 }), met("dara"))?.act).toBe("wait");
    expect(doStep(log, wallet({ ikan_segar: 5, beras: 1 }), j)!.w.bag).toEqual({ ikan_segar: 2, beras: 1 });
    expect(doStep(log, wallet({ ikan_segar: 3 }), j)!.w.bag).toEqual({});
  });
  it("live in the save; an older save has none, and nonsense is dropped", () => {
    const old = JSON.parse(JSON.stringify(defaultSave())) as Record<string, unknown>;
    delete old.jobs;
    old.stops = ["istana"];
    const d = parseSave(JSON.stringify(old));
    expect([d.jobs, d.stops]).toEqual([{}, ["istana"]]);
    expect(sanitize({ ...defaultSave(), jobs: { ikan: 1, tepak: 99, bilah: -1, x: 2 } }).jobs).toEqual({ ikan: 1, tepak: 2 });
    for (const v of [null, 3, "x", [], { ikan: "1" }, { ikan: 0.5 }]) expect(cleanJobs(v)).toEqual({});
    const s = { ...defaultSave(), jobs: { tepak: 1 } };
    expect(importCode(exportCode(s))?.jobs).toEqual({ tepak: 1 });
    expect(resetProgress(s).jobs).toEqual({});
  });
});

/** the engine's own methods over just the state they touch */
function play(log: JobLog = {}, w = wallet()) {
  const onJobs = vi.fn();
  const g = Object.create(Game.prototype) as Game;
  const own = {
    def: { world: "melaka", objective: { kind: "free" } },
    p: { x: 0, y: 0, z: 0, yaw: 0 },
    cb: { onJobs },
    lang: "en",
    jobLog: log,
    jobTrack: null,
    jobProp: null,
    wallet: w,
    tauntedShops: new Set<number>(),
    dayT: 0,
    chat: null,
    dest: null as { x: number; z: number } | null,
    toast: vi.fn(),
    setW(n: Wallet) {
      g.wallet = n;
    },
    setDestination(x: number | null, z = 0) {
      g.dest = x === null ? null : { x, z };
      return true;
    },
  };
  for (const [k, v] of Object.entries(own)) Object.defineProperty(g, k, { value: v, writable: true, configurable: true });
  let known: KenalanId | null = null;
  Object.defineProperty(g, "knownAs", { value: () => known });
  const meet = (k: Who) => {
    known = typeof k === "string" ? k : null;
    const at: Keeper = typeof k === "string" ? { asset: "pandai_besi", x: 0, z: 0 } : k;
    const who = { x: at.x, y: 0, z: at.z, asset: at.asset, house: 7 } as Person;
    const t = g.jobTalk(who);
    const opts: ChatOpt[] = ["greet", "trade", ...(t ? [t.act === "give" ? "jobGive" : "job"] as ChatOpt[] : []), "bye"];
    g.chat = { who, kind: "shop", shop: at.asset, house: 7, opts, sel: 0, line: [], panel: null };
  };
  const said = () => g.chat!.line.map(hudMsgKey);
  return { g, onJobs, meet, said };
}

describe("playing a job", () => {
  it("asks first, can be put off, and is taken on a yes with its way marked", () => {
    const { g, onJobs, meet, said } = play();
    const j = job("bilah");
    meet(j.giver);
    g.pickJob("job");
    expect(g.chat!.opts).toEqual(["greet", "trade", "jobYes", "jobNo", "bye"]);
    g.pickJob("jobNo");
    expect(g.chat!.opts).toEqual(["greet", "trade", "job", "bye"]);
    expect(g.jobLog).toEqual({});
    g.pickJob("job");
    g.pickJob("jobYes");
    expect(g.chat!.opts).toEqual(["greet", "trade", "bye"]);
    expect(said()).toEqual(["job.bilah.yes"]);
    expect(onJobs).toHaveBeenLastCalledWith({ bilah: 0 });
    expect(g.dest).toEqual(stepAt(j.steps[0], {}));
  });
  it("is handed over step by step, and the last marker is lifted", () => {
    const { g, meet, said } = play({ bilah: 0 });
    const j = job("bilah");
    for (const [i, s] of j.steps.entries()) {
      if (s.kind === "find") continue;
      meet(s.who);
      expect(g.chat!.opts).toContain("jobGive");
      g.pickJob("jobGive");
      expect(said()).toEqual([`job.bilah.give.${i}`]);
      expect(g.chat!.opts).not.toContain("jobGive");
    }
    expect(jobDone(g.jobLog, j)).toBe(true);
    expect(g.wallet.pitis).toBe(wallet().pitis + j.pay);
    expect(g.dest).toBeNull();
    expect(g.jobGoal()).toBe("");
  });
  it("is not offered by a shopkeeper who was insulted, but what he waits for is still taken", () => {
    const { g, meet } = play({}, wallet({ ikan_segar: 3 }));
    const j = job("ikan");
    g.tauntedShops.add(7);
    meet(j.giver);
    expect(g.chat!.opts).not.toContain("job");
    g.jobLog = { ikan: 0 };
    meet(j.giver);
    expect(g.chat!.opts).toContain("jobGive");
  });
  it("marks the jobs on offer, where one under way leads, and those done", () => {
    const { g } = play({ tepak: 0, ikan: 1 });
    const m = new Map(g.jobMarks()!.map((q) => [q.id, q]));
    expect([m.get("tepak")!.state, m.get("ikan")!.state, m.get("bilah")!.state]).toEqual(["active", "done", "offer"]);
    expect({ x: m.get("tepak")!.x, z: m.get("tepak")!.z }).toEqual(stepAt(stepOf(g.jobLog, job("tepak"))!, {}));
  });
});

const dir = "public/models/world";
describe.skipIf(!fs.existsSync(`${dir}/terrain_w.f32`))("on the real map", () => {
  it("what is to be found lies on dry ground", () => {
    const W = new Float32Array(fs.readFileSync(`${dir}/terrain_w.f32`).buffer.slice(0));
    for (const s of JOBS.flatMap((j) => j.steps))
      if (s.kind === "find") expect(W[Math.round((4000 - s.at.z) / 7.8125) * 1025 + Math.round((4000 - s.at.x) / 7.8125)]).toBeLessThan(-9000);
  });
});
