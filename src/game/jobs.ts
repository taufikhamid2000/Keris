// Kerja: the jobs the people of the open map ask for. Each is given by one of the named people of the town (kenalan.ts),
// wherever the hour finds them, is a few steps long, and pays in pitis once. Some follow from others.
// The stories are invented (rekaan). Pure data and rules; engine/jobs.ts plays them, strings/jobs.ts has the words.
import type { DayPart } from "./homes";
import { whereIs, type KenalanId } from "./kenalan";
import type { Vec2 } from "./logic";
import { WELL } from "./melaka";
import { FORGES } from "./pandai";
import { pasarPlacements } from "./pasar";
import { PITIS_MAX, have, type ItemId, type Wallet } from "./trade";

/** a trader to speak to: the kind of shop they keep, and where it stands */
export interface Keeper {
  asset: string;
  x: number;
  z: number;
}

/** someone to speak to: one of the named people, or whoever keeps a shop */
export type Who = KenalanId | Keeper;

export type JobStep =
  /** speak to them (with word, or a parcel) */
  | { kind: "talk"; who: Who }
  /** bring them this many of a thing, out of the bag */
  | { kind: "bring"; who: Who; item: ItemId; n: number }
  /** something left lying here: walk up to it */
  | { kind: "find"; at: Vec2 };

export type JobId = "bilah" | "ikan" | "tepak" | "budin" | "jusuh" | "suri" | "kenduri";

export interface Job {
  id: JobId;
  giver: KenalanId;
  /** asked for only once these are done */
  after?: JobId[];
  steps: JobStep[];
  /** pitis, at the last step */
  pay: number;
}

/** the steps done of each job taken (all of them: the job is finished); a job not in it was never taken */
export type JobLog = Partial<Record<JobId, number>>;

/** where Jusuh's tackle box lies: a bare stretch of the river bank below his house */
const BANK: Vec2 = { x: -230, z: 560 };

/** a keeper is known by their trade and by being this near where the job says they are */
export const JOB_NEAR = 12;
/** a thing left lying is picked up from this close, on foot */
export const JOB_FIND = 2.5;

const smith = (i: number): Keeper => ({ asset: "pandai_besi", x: FORGES[i].x, z: FORGES[i].z });
/** a stall of the Pasar by its place in pasar.ts's list (jobs.test.ts checks that someone keeps it) */
const stall = (i: number): Keeper => {
  const p = pasarPlacements()[i];
  return { asset: p.asset, x: -p.x, z: p.y };
};

const ROYAL_SMITH = smith(1);
const UPEH_SMITH = smith(2);
const REMPAH = stall(8);

export const JOBS: readonly Job[] = [
  // new blades from the Pasar's forge to the other two, past the patrols and over the bridge
  { id: "bilah", giver: "awang", steps: [{ kind: "talk", who: ROYAL_SMITH }, { kind: "talk", who: UPEH_SMITH }], pay: 35 },
  // fresh fish for a stall with nothing to dry: caught, or bought off a fisherman
  { id: "ikan", giver: "dara", steps: [{ kind: "bring", who: "dara", item: "ikan_segar", n: 3 }], pay: 30 },
  // a betel box left by the Perigi Raja, two kilometres off
  { id: "tepak", giver: "melur", steps: [{ kind: "find", at: { x: WELL.x, z: WELL.z } }, { kind: "talk", who: "melur" }], pay: 45 },
  // the smith's errand boy, kept indoors by a fright: rice for him, and word to the smith
  { id: "budin", giver: "awang", after: ["bilah"], steps: [{ kind: "bring", who: "budin", item: "beras", n: 2 }, { kind: "talk", who: "awang" }], pay: 35 },
  // the fish seller's husband, idle since he lost his tackle on the bank, running from the ships' boats
  { id: "jusuh", giver: "dara", after: ["ikan"], steps: [{ kind: "talk", who: "jusuh" }, { kind: "find", at: BANK }, { kind: "talk", who: "jusuh" }], pay: 35 },
  // ginger and cloves from the spice seller for the betel seller's mother
  { id: "suri", giver: "melur", after: ["tepak"], steps: [{ kind: "talk", who: REMPAH }, { kind: "talk", who: "suri" }], pay: 35 },
  // all of them asked to eat together
  { id: "kenduri", giver: "awang", after: ["budin", "jusuh", "suri"], steps: [{ kind: "talk", who: "dara" }, { kind: "talk", who: "melur" }, { kind: "talk", who: "awang" }], pay: 60 },
];

export const jobById = (id: string): Job | null => JOBS.find((j) => j.id === id) ?? null;

/** the step a job is on, or null when it is finished or was never taken */
export function stepOf(log: JobLog, j: Job): JobStep | null {
  const n = log[j.id];
  return n === undefined ? null : (j.steps[n] ?? null);
}
export const jobDone = (log: JobLog, j: Job) => (log[j.id] ?? -1) >= j.steps.length;
export const active = (log: JobLog) => JOBS.filter((j) => stepOf(log, j));
/** finished, by name (as kenalan.ts asks it) */
export const doneIn = (log: JobLog) => (id: JobId) => jobDone(log, jobById(id)!);
export const offered = (log: JobLog) => JOBS.filter((j) => log[j.id] === undefined && (j.after ?? []).every(doneIn(log)));

/** where someone is at this part of the day (by night: at home, asleep) */
export function whoAt(who: Who, log: JobLog, part: DayPart = "day"): Vec2 {
  return typeof who === "string" ? whereIs(who, part, doneIn(log)) : { x: who.x, z: who.z };
}
/** where a step leads */
export const stepAt = (s: JobStep, log: JobLog, part?: DayPart): Vec2 => (s.kind === "find" ? s.at : whoAt(s.who, log, part));

/** what a step still wants is in hand */
const ready = (s: JobStep, w: Wallet) => s.kind !== "bring" || have(w, s.item) >= s.n;

/** what can be said of a job to someone: take it on, hand over what they wait for, or hear again what is wanted */
export type JobTalk = { job: Job; act: "offer" | "give" | "wait" };

/** the one being spoken to: what they keep and where they stand, and who they are, if they have a name */
export interface Spoken extends Vec2 {
  asset?: string;
  id?: KenalanId | null;
}
const isWho = (k: Who, q: Spoken) => (typeof k === "string" ? k === q.id : k.asset === q.asset && Math.hypot(k.x - q.x, k.z - q.z) < JOB_NEAR);

/** The job to speak of with them: one they can close first, then one they have on offer, then one under way. */
export function jobWith(log: JobLog, w: Wallet, q: Spoken): JobTalk | null {
  let wait: Job | null = null;
  for (const job of active(log)) {
    const s = stepOf(log, job)!;
    const theirs = s.kind !== "find" && isWho(s.who, q);
    if (theirs && ready(s, w)) return { job, act: "give" };
    if (theirs || isWho(job.giver, q)) wait ??= job;
  }
  const job = offered(log).find((j) => isWho(j.giver, q));
  if (job) return { job, act: "offer" };
  return wait && { job: wait, act: "wait" };
}

export const takeJob = (log: JobLog, j: Job): JobLog => (log[j.id] === undefined ? { ...log, [j.id]: 0 } : log);

/** The step done: what was brought handed over, and the pay at the last. Null when there is no step, or it still wants something. */
export function doStep(log: JobLog, w: Wallet, j: Job): { log: JobLog; w: Wallet; done: boolean } | null {
  const s = stepOf(log, j);
  if (!s || !ready(s, w)) return null;
  let next = w;
  if (s.kind === "bring") {
    const bag = { ...w.bag };
    const left = have(w, s.item) - s.n;
    if (left > 0) bag[s.item] = left;
    else delete bag[s.item];
    next = { ...w, bag };
  }
  const to = { ...log, [j.id]: log[j.id]! + 1 };
  const done = jobDone(to, j);
  if (done) next = { ...next, pitis: Math.min(PITIS_MAX, next.pitis + j.pay) };
  return { log: to, w: next, done };
}

/** The log from a save: real jobs only, each no further than its end. */
export function cleanJobs(v: unknown): JobLog {
  const out: JobLog = {};
  if (!v || typeof v !== "object") return out;
  for (const j of JOBS) {
    const n = (v as Record<string, unknown>)[j.id];
    if (typeof n === "number" && Number.isInteger(n) && n >= 0) out[j.id] = Math.min(n, j.steps.length);
  }
  return out;
}
