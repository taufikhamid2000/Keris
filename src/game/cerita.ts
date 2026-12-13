// Cerita: the story missions as the people of the town bring them. The next mission in the story's order (chapters.ts)
// is told by one person at a place that fits it: the six named people (kenalan.ts), and four who keep a place of their
// own. They are invented (rekaan). Nothing here is saved: how far the story has come is read from the missions the save
// already records, so a save from before this, at any mission, goes on from where it was.
// Pure data and rules; engine/cerita.ts plays them, strings/cerita.ts has the words.
import { MISSION_OF, STORY } from "./chapters";
import type { DayPart } from "./homes";
import { JOB_NEAR, whoAt, type JobLog, type Spoken, type Who } from "./jobs";
import type { Vec2 } from "./logic";
import { FORGES } from "./pandai";
import { pasarPlacements } from "./pasar";

/** the scholar's compound nearest the town, on the Istana's side (placements.json; cerita.test.ts checks that it is there) */
export const ULAMA = { asset: "rumah_ulama", x: -810.2, z: -337.71 };
/** the fruit stall on the Pasar's inland side (pasar.ts) */
const fruit = pasarPlacements()[12];

/** who tells of each mission (level id) */
export const TELLERS: Record<string, Who> = {
  // the battery holds the bridge his errand boy was chased from
  harbour: "awang",
  // the clerk bought his betel from her, and talked
  kampung: "melur",
  // the boy ran an errand to the penghulu's hall, and saw the chest
  plans: "budin",
  // her fruit comes down from the upper kampung's orchards, by the jungle
  jungle: { asset: fruit.asset, x: -fruit.x, z: fruit.y },
  // the old stories of the mountain, and the betel box laid on its summit
  ledang: "suri",
  // the dalang's people buy their betel from her
  wayang: "melur",
  // the boatwright built her husband's boat
  penjara: "dara",
  // he knows the water off Tanjung Tuan, and what the fishermen see there
  gualanun: "jusuh",
  masjid: ULAMA,
  // iron for the fort is wrung out of the smith of the royal town
  kota: { asset: "pandai_besi", x: FORGES[1].x, z: FORGES[1].z },
};

/** the part of a save the story is read from */
export type Told = { missions: Record<string, { completed: boolean }> };
const done = (save: Told, level: string) => !!save.missions[MISSION_OF[level]]?.completed;

/** the mission to be told next: the first of the story not yet completed; null once all are */
export const nextTale = (save: Told): string | null => STORY.find((l) => !done(save, l)) ?? null;

/** the mission completed just before that one: its teller has something to say of it */
export function lastTale(save: Told): string | null {
  const next = nextTale(save);
  return STORY[(next === null ? STORY.length : STORY.indexOf(next)) - 1] ?? null;
}

/** how many of the story's missions are behind the player */
export const talesDone = (save: Told): number => STORY.filter((l) => done(save, l)).length;

/** where its teller is at this part of the day */
export const tellerAt = (level: string, log: JobLog, part?: DayPart): Vec2 => whoAt(TELLERS[level], log, part);

/** one who keeps a place, and so is only there by day */
export const dayOnly = (level: string): boolean => typeof TELLERS[level] !== "string";

/** whether the one spoken to is the teller of this mission (at the scholar's: himself, not his students) */
export function tells(level: string, q: Spoken & { ulama?: boolean }): boolean {
  const w = TELLERS[level];
  if (typeof w === "string") return w === q.id;
  return w.asset === q.asset && Math.hypot(w.x - q.x, w.z - q.z) < JOB_NEAR && (w.asset !== ULAMA.asset || !!q.ulama);
}
