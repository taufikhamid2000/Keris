// Kerja: the jobs the people of the open map ask for. Each is given by a trader who stands at the same spot every day
// (a stall of the Pasar, pasar.ts; a smith at his forge, pandai.ts), is a few steps long, and pays in pitis once.
// The stories are invented (rekaan). Pure data and rules; engine/jobs.ts plays them, strings/jobs.ts has the words.
import type { Vec2 } from "./logic";
import { WELL } from "./melaka";
import { FORGES } from "./pandai";
import { pasarPlacements } from "./pasar";
import { PITIS_MAX, have, type ItemId, type Wallet } from "./trade";

/** someone to speak to: the kind of shop they keep, and where it stands */
export interface Keeper {
  asset: string;
  x: number;
  z: number;
}

export type JobStep =
  /** speak to them (with word, or a parcel) */
  | { kind: "talk"; who: Keeper }
  /** bring them this many of a thing, out of the bag */
  | { kind: "bring"; who: Keeper; item: ItemId; n: number }
  /** something left lying here: walk up to it */
  | { kind: "find"; at: Vec2 };

export type JobId = "bilah" | "ikan" | "tepak";

export interface Job {
  id: JobId;
  giver: Keeper;
  steps: JobStep[];
  /** pitis, at the last step */
  pay: number;
}

/** the steps done of each job taken (all of them: the job is finished); a job not in it was never taken */
export type JobLog = Partial<Record<JobId, number>>;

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

const PASAR_SMITH = smith(0);
const ROYAL_SMITH = smith(1);
const UPEH_SMITH = smith(2);
const SIRIH = stall(10);
const IKAN = stall(11);

export const JOBS: readonly Job[] = [
  // new blades from the Pasar's forge to the other two, past the patrols and over the bridge
  { id: "bilah", giver: PASAR_SMITH, steps: [{ kind: "talk", who: ROYAL_SMITH }, { kind: "talk", who: UPEH_SMITH }], pay: 35 },
  // fresh fish for a stall with nothing to dry: caught, or bought off a fisherman
  { id: "ikan", giver: IKAN, steps: [{ kind: "bring", who: IKAN, item: "ikan_segar", n: 3 }], pay: 30 },
  // a betel box left by the Perigi Raja, two kilometres off
  { id: "tepak", giver: SIRIH, steps: [{ kind: "find", at: { x: WELL.x, z: WELL.z } }, { kind: "talk", who: SIRIH }], pay: 45 },
];

export const jobById = (id: string): Job | null => JOBS.find((j) => j.id === id) ?? null;

/** the step a job is on, or null when it is finished or was never taken */
export function stepOf(log: JobLog, j: Job): JobStep | null {
  const n = log[j.id];
  return n === undefined ? null : (j.steps[n] ?? null);
}
export const jobDone = (log: JobLog, j: Job) => (log[j.id] ?? -1) >= j.steps.length;
export const active = (log: JobLog) => JOBS.filter((j) => stepOf(log, j));
export const offered = (log: JobLog) => JOBS.filter((j) => log[j.id] === undefined);

/** where a step is */
export const stepAt = (s: JobStep): Vec2 => (s.kind === "find" ? s.at : { x: s.who.x, z: s.who.z });

/** what a step still wants is in hand */
const ready = (s: JobStep, w: Wallet) => s.kind !== "bring" || have(w, s.item) >= s.n;

/** what can be said of a job to someone: take it on, hand over what they wait for, or hear again what is wanted */
export type JobTalk = { job: Job; act: "offer" | "give" | "wait" };

const isKeeper = (k: Keeper, asset: string | undefined, at: Vec2) => k.asset === asset && Math.hypot(k.x - at.x, k.z - at.z) < JOB_NEAR;

/** The job to speak of with whoever keeps `asset` here: one they can close first, then one they have on offer, then one under way. */
export function jobWith(log: JobLog, w: Wallet, asset: string | undefined, at: Vec2): JobTalk | null {
  let wait: Job | null = null;
  for (const job of active(log)) {
    const s = stepOf(log, job)!;
    const theirs = s.kind !== "find" && isKeeper(s.who, asset, at);
    if (theirs && ready(s, w)) return { job, act: "give" };
    if (theirs || isKeeper(job.giver, asset, at)) wait ??= job;
  }
  const job = offered(log).find((j) => isKeeper(j.giver, asset, at));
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
