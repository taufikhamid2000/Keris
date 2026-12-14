// Jobs from the people of the open map: taking them, doing their steps, and marking where they lead (../jobs.ts).
import * as THREE from "three";
import { JOB_FIND, JOBS, active, cleanJobs, doStep, jobById, jobDone, jobWith, offered, stepAt, stepOf, takeJob, whoAt, type Job, type JobLog, type JobStep, type JobTalk } from "../jobs";
import { have } from "../trade";
import { dayPart } from "../homes";
import { dayFraction } from "../daycycle";
import { dist2D, type Vec2 } from "../logic";
import { t as tr } from "../i18n";
import { hudMsg } from "../hudMsg";
import type { Person } from "../folk";
import { type JobMark } from "./types";
import { add, shadowMesh, std, terrainAt } from "./shared";
import type { Game } from "./index";

export const jobs = {
  /** the jobs taken (from the save, and after it is reset) */
  setJobs(this: Game, log: JobLog): void {
    this.jobLog = cleanJobs(log);
    this.hudTimer = 0;
  },

  /** the job the HUD speaks of: the last one taken or moved on, else the first under way */
  jobNow(this: Game): Job | null {
    if (this.def.world !== "melaka") return null;
    const on = active(this.jobLog);
    return on.find((j) => j.id === this.jobTrack) ?? on[0] ?? null;
  },

  /** what there is to say of a job to this person */
  jobTalk(this: Game, q: Person): JobTalk | null {
    if (this.def.world !== "melaka" || q.house === undefined) return null;
    const j = jobWith(this.jobLog, this.wallet, { asset: q.asset, x: q.x, z: q.z, id: this.knownAs(q) });
    // a shopkeeper who was insulted asks no favours
    return j?.act === "offer" && this.tauntedShops.has(q.house) ? null : j;
  },

  /** where a step leads at this hour */
  jobSpot(this: Game, s: JobStep): Vec2 {
    return stepAt(s, this.jobLog, dayPart(dayFraction(this.dayT)));
  },

  /** Take on the job spoken of: kept in the save, and its first place marked. */
  acceptJob(this: Game, id: string): void {
    const j = jobById(id);
    if (!j || this.jobLog[j.id] !== undefined) return;
    this.keepJobs(takeJob(this.jobLog, j), j);
    this.toast(hudMsg("job.toast.taken", { name: tr(this.lang, `job.${j.id}.name`) }));
  },

  /** The step a job is on is done: hand over, be paid, go on to the next. False when it still wants something. */
  stepJob(this: Game, j: Job): boolean {
    const r = doStep(this.jobLog, this.wallet, j);
    if (!r) return false;
    if (r.w !== this.wallet) this.setW(r.w);
    this.keepJobs(r.log, j);
    if (r.done) this.toast(hudMsg("job.toast.done", { name: tr(this.lang, `job.${j.id}.name`), n: j.pay }));
    return true;
  },

  keepJobs(this: Game, log: JobLog, j: Job): void {
    const was = this.jobLog[j.id] === undefined ? null : stepOf(this.jobLog, j);
    this.jobLog = log;
    this.jobTrack = j.id;
    this.cb.onJobs?.(log);
    this.hudTimer = 0;
    const s = stepOf(log, j);
    if (s) {
      // (what is to be brought is got elsewhere first: no marker on the one waiting for it)
      if (s.kind !== "bring") {
        const at = this.jobSpot(s);
        this.setDestination(at.x, at.z);
      }
    } else if (was && this.dest && dist2D(this.dest, this.jobSpot(was)) < 1) this.setDestination(null);
  },

  /** A thing to be found lies there while its step is on, and is picked up by walking to it. */
  stepJobs(this: Game): void {
    const prop = this.jobProp;
    // two may be lying about at once: the box is the nearer one
    let j: Job | null = null;
    let at: Vec2 | null = null;
    let d = Infinity;
    for (const q of this.def.world === "melaka" ? active(this.jobLog) : []) {
      const s = stepOf(this.jobLog, q)!;
      if (s.kind !== "find") continue;
      const away = dist2D(this.p, s.at);
      if (away < d) [j, at, d] = [q, s.at, away];
    }
    if (!j || !at) {
      if (prop) prop.visible = false;
      return;
    }
    if (d > 80) {
      if (prop) prop.visible = false;
      return;
    }
    const box = prop ?? (this.jobProp = this.buildJobProp());
    const y = terrainAt(at.x, at.z);
    box.position.set(at.x, y, at.z);
    box.visible = true;
    if (d < JOB_FIND && Math.abs(this.p.y - y) < 1.5 && !this.mounted && !this.carrying && this.stepJob(j)) {
      box.visible = false;
      this.toast(hudMsg(`job.toast.found.${j.id}`));
    }
  },

  /** a small brass-bound box with a faint glow, so it is seen in the grass; kept for the life of the game */
  buildJobProp(this: Game): THREE.Group {
    const g = new THREE.Group();
    const brass = std(0xc8963c, { metalness: 0.6, roughness: 0.4 });
    add(g, shadowMesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), brass), 0, 0.09);
    add(g, shadowMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), brass), 0, 0.23);
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.18, depthWrite: false })), 0, 0.2);
    this.scene.add(g);
    return g;
  },

  /** the HUD's line on the job in hand ("" when there is none) */
  jobGoal(this: Game): string {
    // something happening in the street just here comes first
    const now = this.streetGoal();
    if (now) return now;
    const j = this.jobNow();
    const s = j && stepOf(this.jobLog, j);
    if (!j || !s) return "";
    // whoever it is for is asleep, or (a shopkeeper) has shut for the night
    const part = dayPart(dayFraction(this.dayT));
    if (s.kind !== "find" && (part === "night" || (part === "evening" && typeof s.who !== "string")) && dist2D(this.p, this.jobSpot(s)) < 40) return hudMsg("job.shut");
    return this.goalOf(j);
  },

  goalOf(this: Game, j: Job): string {
    const s = stepOf(this.jobLog, j);
    const key = `job.${j.id}.goal.${this.jobLog[j.id]}`;
    return s?.kind === "bring" ? hudMsg(key, { have: have(this.wallet, s.item) }) : hudMsg(key);
  },

  /** the jobs for the pause map: those under way where they lead, those on offer where they are given, those done */
  jobMarks(this: Game): JobMark[] | undefined {
    if (this.def.world !== "melaka") return undefined;
    const log = this.jobLog;
    const part = dayPart(dayFraction(this.dayT));
    return [
      ...active(log).map((j) => ({ id: j.id, state: "active" as const, ...this.jobSpot(stepOf(log, j)!), goal: this.goalOf(j), pay: j.pay })),
      ...offered(log).map((j) => ({ id: j.id, state: "offer" as const, ...whoAt(j.giver, log, part), goal: hudMsg("map.job.offer"), pay: j.pay })),
      ...JOBS.filter((j) => jobDone(log, j)).map((j) => ({ id: j.id, state: "done" as const, ...whoAt(j.giver, log, part), goal: "", pay: j.pay })),
    ];
  },
};

export type JobsSystem = typeof jobs;
