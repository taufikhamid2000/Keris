// Kenalan: six people of the town with names, homes and days of their own, who ask for help more than once (jobs.ts)
// and whose days change with what the player has done for them.
//  - Awang, the smith of the Pasar's forge, and Budin, the orphan who runs his errands, live near it.
//  - Dara dries and sells fish; her husband Jusuh fished until the Portuguese ships came.
//  - Melur sells sirih; her mother Suri is ailing at home.
// By day each is at work (or kept at home by their trouble), in the evening at home, and by night asleep. They change
// over only where the player is not near enough to see it. Once all is well they eat together at Awang's in the evening.
// They are invented (rekaan). Plain data and rules, light enough for the save (jobs.ts) to read; company.ts puts them in
// their places, engine/kenalan.ts finds their houses and draws them.
import type { Kind } from "./folk";
import type { DayPart } from "./homes";
import type { JobId } from "./jobs";
import type { Vec2 } from "./logic";
import type { Anim } from "./models";
import { FORGES } from "./pandai";
import { pasarPlacements } from "./pasar";

export type KenalanId = "awang" | "budin" | "dara" | "jusuh" | "melur" | "suri";

/** a house or a stall of the open map, by what it is and where it stands */
export interface Site {
  asset: string;
  x: number;
  z: number;
}

const stall = (i: number): Site => {
  const p = pasarPlacements()[i];
  return { asset: p.asset, x: -p.x, z: p.y };
};
export const SITES = {
  forge: { asset: "pandai_besi", x: FORGES[0].x, z: FORGES[0].z } as Site,
  sirih: stall(10),
  ikan: stall(11),
  // three houses a short walk from the Pasar (placements.json; kenalan.test.ts checks that they are there)
  awang: { asset: "rumah_serambi", x: -136.75, z: 406.24 } as Site,
  melur: { asset: "rumah_bujang", x: -183.51, z: 414.24 } as Site,
  jusuh: { asset: "rumah_bujang", x: -174.54, z: 505.61 } as Site,
};
export type SiteId = keyof typeof SITES;

/** a place in a site's own (Blender) frame, what is done there and the way faced, as homes.ts's spots */
export interface Seat {
  site: SiteId;
  bx: number;
  by: number;
  z: number;
  pose: Anim | "lie";
  fx?: number;
  fy?: number;
  /** which of the site's day spots (homes.ts) this is: whoever else would be there stands down */
  spot?: number;
}

export interface Kenalan {
  id: KenalanId;
  kind: Kind;
  /** their figure's scale, where it is not a grown person's */
  size?: number;
  home: SiteId;
  /** the jobs that are part of their story, in order: what they say goes by how many are done */
  story: JobId[];
}

export const KENALAN: readonly Kenalan[] = [
  { id: "awang", kind: "pandai", home: "awang", story: ["bilah", "budin", "kenduri"] },
  { id: "budin", kind: "man", size: 0.8, home: "awang", story: ["budin", "kenduri"] },
  { id: "dara", kind: "woman", home: "jusuh", story: ["ikan", "jusuh", "kenduri"] },
  { id: "jusuh", kind: "man", home: "jusuh", story: ["jusuh", "kenduri"] },
  { id: "melur", kind: "woman", home: "melur", story: ["tepak", "suri", "kenduri"] },
  { id: "suri", kind: "woman", home: "melur", story: ["suri", "kenduri"] },
];
export const kenalanById = (id: KenalanId) => KENALAN.find((k) => k.id === id)!;

export type Done = (job: JobId) => boolean;
/** how far their story has come */
export const stageOf = (id: KenalanId, done: Done) => kenalanById(id).story.filter(done).length;

const at = (site: SiteId, [bx, by, z, pose, fx, fy]: [number, number, number, Anim | "lie", number?, number?], spot?: number): Seat => ({ site, bx, by, z, pose, fx, fy, spot });

/** by day: at work, or where their trouble keeps them until it is mended */
const DAY: Record<KenalanId, (done: Done) => Seat> = {
  awang: () => at("forge", [-0.5, 0.55, 0, "tempa"], 1),
  // afraid of the patrols, he keeps to the house; after, he minds the forge's bench
  budin: (done) => (done("budin") ? at("forge", [1.8, -0.75, 0, "tawar"], 0) : at("awang", [-1.8, -4.3, 1.45, "bersila"])),
  dara: () => at("ikan", [0.3, 0.5, 0, "bersila"], 0),
  // idle in his doorway; after, he sells his catch beside his wife
  jusuh: (done) => (done("jusuh") ? at("ikan", [-0.6, 0.2, 0, "tawar"], 1) : at("jusuh", [0.2, -2.75, 1.6, "bersila"])),
  melur: () => at("sirih", [-0.6, 0.2, 0, "tawar"], 1),
  // not well; after, she sits with her daughter at the stall
  suri: (done) => (done("suri") ? at("sirih", [0.3, 0.5, 0, "bersila"], 0) : at("melur", [0.2, -2.75, 1.6, "bersila"])),
};

/** at home in the evening, the first and the second of a house (the floors of homes.ts) */
const EVENING: Record<KenalanId, Seat> = {
  awang: at("awang", [-1.5, 0, 1.8, "bersila", 1, 0]),
  budin: at("awang", [0.6, 0.6, 1.8, "bersila", -1, 0]),
  dara: at("jusuh", [-1.0, 0.2, 1.6, "bersila", 1, 0]),
  jusuh: at("jusuh", [0.9, -0.2, 1.6, "bersila", -1, 0]),
  melur: at("melur", [-1.0, 0.2, 1.6, "bersila", 1, 0]),
  suri: at("melur", [0.9, -0.2, 1.6, "bersila", -1, 0]),
};
/** after the kenduri: all six round the tray at Awang's, the side by the door left open */
const TOGETHER: Record<KenalanId, Seat> = {
  awang: at("awang", [0, 1.2, 1.8, "bersila", 0, -1]),
  budin: at("awang", [-1.2, 0.9, 1.8, "bersila", 1, -1]),
  jusuh: at("awang", [1.2, 0.9, 1.8, "bersila", -1, -1]),
  dara: at("awang", [1.6, -0.3, 1.8, "bersila", -1, 0]),
  melur: at("awang", [-1.6, -0.3, 1.8, "bersila", 1, 0]),
  suri: at("awang", [-1.2, -1.5, 1.8, "bersila", 1, 1]),
};
const NIGHT: Record<KenalanId, Seat> = {
  awang: at("awang", [-2.2, 1.1, 1.8, "lie"]),
  budin: at("awang", [1.0, 1.0, 1.8, "lie"]),
  dara: at("jusuh", [-1.6, 0.4, 1.6, "lie"]),
  jusuh: at("jusuh", [0.1, 0.5, 1.6, "lie"]),
  melur: at("melur", [-1.6, 0.4, 1.6, "lie"]),
  suri: at("melur", [0.1, 0.5, 1.6, "lie"]),
};

/** where one of them is at this part of the day */
export function seatOf(id: KenalanId, part: DayPart, done: Done): Seat {
  if (part === "day") return DAY[id](done);
  if (part === "night") return NIGHT[id];
  return done("kenduri") ? TOGETHER[id] : EVENING[id];
}
/** that place on the map, near enough to walk to */
export function whereIs(id: KenalanId, part: DayPart, done: Done): Vec2 {
  const s = SITES[seatOf(id, part, done).site];
  return { x: s.x, z: s.z };
}
