import { Group } from "three";
import { describe, expect, it } from "vitest";
import type { Game } from "./engine";
import { jobs } from "./engine/jobs";
import { JOB_FIND, jobById, type JobId, type JobLog } from "./jobs";
import type { Vec2 } from "./logic";
import { defaultWallet } from "./trade";

const at = (id: JobId, n: number): Vec2 => {
  const s = jobById(id)!.steps[n];
  if (s.kind !== "find") throw Error(`${id} ${n} is not a find`);
  return s.at;
};
/** the betel box by the Perigi Raja, and Jusuh's tackle on the river bank */
const WELL = at("tepak", 0);
const BANK = at("jusuh", 1);
const BOTH: JobLog = { ikan: 1, tepak: 0, jusuh: 1 };

const town = (jobLog: JobLog, p: Vec2) => {
  const saved: JobLog[] = [];
  const marked: (Vec2 | null)[] = [];
  const built: Group[] = [];
  const g = Object.assign(Object.create(jobs), {
    def: { world: "melaka" },
    jobLog,
    jobTrack: null,
    jobProp: null,
    wallet: defaultWallet(),
    p: { x: p.x, y: 0, z: p.z },
    mounted: false,
    carrying: null,
    dayT: 0,
    lang: "en",
    dest: null,
    cb: { onJobs: (l: JobLog) => saved.push(l) },
    toast() {},
    setDestination: (x: number | null, z?: number) => marked.push(x === null ? null : { x, z: z! }),
    buildJobProp: () => {
      built.push(new Group());
      return built[built.length - 1];
    },
  }) as Game;
  const go = (to: Vec2, off = 0) => {
    g.p.x = to.x + off;
    g.p.z = to.z;
    // (the ground there, whatever it is)
    jobs.stepJobs.call(g);
    if (g.jobProp) g.p.y = g.jobProp.position.y;
    jobs.stepJobs.call(g);
  };
  return { g, go, saved, marked, built };
};

describe("things to be found for two jobs at once", () => {
  it("shows and gives up the one at hand, though the other job comes first in the list", () => {
    const { g, go, saved, marked } = town(BOTH, BANK);
    go(BANK, JOB_FIND + 5);
    expect(g.jobProp?.visible).toBe(true);
    expect(g.jobProp?.position.x).toBe(BANK.x);
    expect(g.jobProp?.position.z).toBe(BANK.z);
    expect(g.jobLog).toEqual(BOTH);
    go(BANK);
    // only that job goes on, is saved and is marked
    expect(g.jobLog).toEqual({ ...BOTH, jusuh: 2 });
    expect(saved).toEqual([{ ...BOTH, jusuh: 2 }]);
    expect(g.jobTrack).toBe("jusuh");
    expect(marked).toHaveLength(1);
    // the far one is not shown from here
    expect(g.jobProp?.visible).toBe(false);
  });

  it("then moves the same box to the other", () => {
    const { g, go, built } = town(BOTH, BANK);
    go(BANK);
    go(WELL, JOB_FIND + 5);
    expect(g.jobProp?.visible).toBe(true);
    expect(g.jobProp?.position.x).toBe(WELL.x);
    go(WELL);
    expect(g.jobLog).toEqual({ ...BOTH, jusuh: 2, tepak: 1 });
    expect(built).toHaveLength(1);
  });

  it("works in the other order, and with one job alone", () => {
    const both = town(BOTH, WELL);
    both.go(WELL);
    expect(both.g.jobLog).toEqual({ ...BOTH, tepak: 1 });
    const one = town({ ikan: 1, jusuh: 1 }, BANK);
    one.go(BANK);
    expect(one.g.jobLog).toEqual({ ikan: 1, jusuh: 2 });
  });

  it("leaves it lying for someone mounted or carrying, and shows nothing with no find to make", () => {
    for (const busy of [{ mounted: true }, { carrying: {} }]) {
      const { g, go } = town(BOTH, BANK);
      Object.assign(g, busy);
      go(BANK);
      expect(g.jobLog).toEqual(BOTH);
      expect(g.jobProp?.visible).toBe(true);
    }
    // Jusuh not yet spoken to
    const { g, go, built } = town({ ikan: 1, jusuh: 0 }, BANK);
    go(BANK);
    expect(built).toHaveLength(0);
    expect(g.jobLog).toEqual({ ikan: 1, jusuh: 0 });
  });
});
