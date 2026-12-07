// What an animal does with itself besides getting about: a tail that swishes, ears that flick, a head that looks round,
// a hen's bob and peck, a monkey's scratch, an elephant's slow sway. One table of habits per kind, and one pure function
// of the time that says how every part stands at that moment, so any animal (and any new kind) uses the same motions.
// fauna.ts turns the pose into bones.
import type { Kind } from "./fauna";

export type Act = "stand" | "graze" | "walk" | "run" | "charge";

export interface Pose {
  /** head down (+) or up (-), radians */
  head: number;
  /** head turned, radians */
  look: number;
  /** head pushed forward (+) or back, metres: a hen's bob */
  bob: number;
  /** tail swing about its root, radians: (side to side, up and down) */
  tail: [number, number];
  /** ears: how far each is flicked or flapped, 0..1 */
  earL: number;
  earR: number;
  /** body scale in height from breathing (about 1) */
  breath: number;
  /** body rolled onto one side, radians */
  roll: number;
  /** a leg lifted: which (0..3 fore left, fore right, hind left, hind right) and how far, radians; -1 for none */
  leg: number;
  lift: number;
}

/** one habit: every `period` seconds there is `chance` of one lasting `last` seconds, begun at a time of its own */
interface Habit {
  period: number;
  chance: number;
  last: number;
  /** only while it is doing one of these */
  acts: Act[];
}

type Name = "swish" | "flick" | "glance" | "scratch" | "shake" | "look" | "flap" | "sniff";

interface Plan {
  habits: Partial<Record<Name, Habit>>;
  /** how fast and wide the tail goes in a swish, how big a breath is, how far a glance turns */
  tail: number;
  breath: number;
  glance: number;
  /** how it carries its head going along: a hen's bob */
  bob: number;
  /** a chewing nod while standing, radians */
  chew: number;
  /** a shifting of weight, radians */
  sway: number;
}

const STILL: Act[] = ["stand", "graze"];
const ALL: Act[] = ["stand", "graze", "walk", "run", "charge"];

const GRAZER: Plan = {
  habits: {
    swish: { period: 3.2, chance: 0.6, last: 1.1, acts: ALL },
    flick: { period: 2.1, chance: 0.5, last: 0.3, acts: ALL },
    glance: { period: 7, chance: 0.5, last: 2.4, acts: STILL },
    shake: { period: 22, chance: 0.4, last: 1.0, acts: STILL },
  },
  tail: 0.55,
  breath: 0.012,
  glance: 0.7,
  bob: 0,
  chew: 0,
  sway: 0,
};

/** a table of habits per kind: add a kind and give it the plan that suits it */
export const PLANS: Record<Kind, Plan> = {
  kerbau: { ...GRAZER, tail: 0.7, chew: 0.03, sway: 0.012, habits: { ...GRAZER.habits, swish: { period: 2.6, chance: 0.75, last: 1.4, acts: ALL } } },
  kambing: { ...GRAZER, glance: 0.9, habits: { ...GRAZER.habits, shake: { period: 14, chance: 0.5, last: 0.8, acts: STILL } } },
  kancil: {
    ...GRAZER,
    tail: 0.3,
    glance: 1.1,
    habits: { flick: { period: 1.4, chance: 0.6, last: 0.25, acts: ALL }, glance: { period: 4, chance: 0.7, last: 1.4, acts: STILL }, swish: { period: 5, chance: 0.4, last: 0.6, acts: STILL } },
  },
  kera: {
    ...GRAZER,
    tail: 0.4,
    glance: 1.2,
    habits: { glance: { period: 2.6, chance: 0.8, last: 1.0, acts: STILL }, scratch: { period: 9, chance: 0.6, last: 2.6, acts: STILL }, flick: { period: 3, chance: 0.4, last: 0.3, acts: ALL }, sniff: { period: 6, chance: 0.4, last: 1.4, acts: STILL } },
  },
  ayam: {
    habits: { look: { period: 3.4, chance: 0.7, last: 0.9, acts: ["stand", "graze"] }, scratch: { period: 12, chance: 0.4, last: 1.8, acts: STILL } },
    tail: 0.25,
    breath: 0.03,
    glance: 0.9,
    bob: 0.035,
    chew: 0,
    sway: 0,
  },
  gajah: {
    habits: { swish: { period: 4, chance: 0.6, last: 1.6, acts: ALL }, flap: { period: 2.8, chance: 0.7, last: 1.2, acts: STILL }, glance: { period: 9, chance: 0.5, last: 3, acts: STILL }, sniff: { period: 8, chance: 0.5, last: 2.2, acts: STILL } },
    tail: 0.4,
    breath: 0.008,
    glance: 0.4,
    bob: 0,
    chew: 0,
    sway: 0.03,
  },
  gajah_raja: {
    habits: { swish: { period: 5, chance: 0.4, last: 1.4, acts: ALL }, flap: { period: 3.6, chance: 0.5, last: 1.2, acts: STILL }, sniff: { period: 11, chance: 0.4, last: 2.2, acts: STILL } },
    tail: 0.3,
    breath: 0.008,
    glance: 0.3,
    bob: 0,
    chew: 0,
    sway: 0.02,
  },
};

const hash = (a: number, b: number) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/** 0..1 swell of a habit now: it comes in, holds and goes out, begun at a time that is its own */
export function habit(h: Habit | undefined, act: Act, time: number, seed: number): number {
  if (!h || !h.acts.includes(act)) return 0;
  const t = time + hash(seed, 1) * h.period;
  const slot = Math.floor(t / h.period);
  if (hash(slot, seed) > h.chance) return 0;
  const at = (t - slot * h.period) - hash(slot, seed + 7) * Math.max(0, h.period - h.last);
  if (at < 0 || at > h.last) return 0;
  return Math.sin((Math.PI * at) / h.last);
}

/** which way a habit turns this time (each goes one way or the other, changing with the slot) */
const side = (h: Habit | undefined, time: number, seed: number) => (h && hash(Math.floor((time + hash(seed, 1) * h.period) / h.period), seed + 3) > 0.5 ? 1 : -1);

export function poseOf(kind: Kind, act: Act, time: number, seed: number, step = 0): Pose {
  const plan = PLANS[kind];
  const moving = act === "walk" || act === "run" || act === "charge";
  const swish = habit(plan.habits.swish, act, time, seed);
  const flick = habit(plan.habits.flick, act, time, seed + 11);
  const flap = habit(plan.habits.flap, act, time, seed + 23);
  const glance = habit(plan.habits.glance, act, time, seed + 31);
  const look = habit(plan.habits.look, act, time, seed + 41);
  const scratch = habit(plan.habits.scratch, act, time, seed + 53);
  const shake = habit(plan.habits.shake, act, time, seed + 61);
  const sniff = habit(plan.habits.sniff, act, time, seed + 83);
  const run = act === "run" || act === "charge";

  // the tail: a lazy sway always, a swish in bursts, held up when it runs
  const tailX = Math.sin(time * 0.9 + seed) * 0.08 * plan.tail + swish * Math.sin(time * 11 + seed) * plan.tail;
  const tailY = run ? -0.6 : 0;
  // ears: a flick now and then, each on its own; flapping for an elephant is a slow wide beat
  const beat = kind.startsWith("gajah") ? flap * (0.5 + 0.5 * Math.sin(time * 6 + seed)) : 0;
  const earL = Math.max(flick * (hash(Math.floor(time * 2), seed) > 0.4 ? 1 : 0), beat);
  const earR = Math.max(flick * (hash(Math.floor(time * 2), seed + 5) > 0.4 ? 1 : 0), beat * 0.9);

  // the head: down to graze (fauna.ts adds the kind's dip), a glance to one side, a sniff (up and out), a shake
  const look1 = glance * plan.glance * side(plan.habits.glance, time, seed + 31) + look * plan.glance * Math.sin(time * 14 + seed) * 0.6 + shake * Math.sin(time * 18) * 0.35;
  const chew = act === "stand" && plan.chew ? Math.sin(time * 5 + seed) * plan.chew : 0;
  const head = -sniff * 0.25 + chew;

  // a hen's head runs ahead of its body
  const bob = plan.bob && moving ? Math.sin(step * 2) * plan.bob : plan.bob && act === "stand" ? look * 0.02 : 0;

  return {
    head,
    look: look1,
    bob,
    tail: [tailX, tailY],
    earL,
    earR,
    breath: 1 + Math.sin(time * 1.6 + seed) * plan.breath,
    roll: act === "stand" || act === "graze" ? Math.sin(time * 0.35 + seed) * plan.sway : 0,
    leg: scratch > 0 ? (kind === "ayam" ? 1 : 3) : -1,
    lift: scratch * 0.85 * (0.6 + 0.4 * Math.sin(time * 16)),
  };
}
