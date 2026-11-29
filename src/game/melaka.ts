// Jelajah Melaka: the 8 x 8 km open map of Melaka in 1511 (world.ts streams the Blender terrain and assets).
// Free roam for now, reached with ?level=melaka and kept off the mission list: no patrols yet, one errand to give
// the walk a goal (the Perigi Raja below Bukit Cina, and back to the masjid).
//
// Positions are game metres: x = -Blender X, z = Blender Y (see world.ts). The start is an open spot 33 m south of
// the masjid; the well's position is in place_map.py.
import type { LevelDef } from "./levels";
import { mt } from "./strings/missions";

const START = { x: -132, z: 60 };
/** beside the Perigi Raja (Blender 2033, 533, ground 21.7), not inside its wall */
const WELL = { x: -2028, y: 21.65, z: 533 };

export const MELAKA: LevelDef = {
  id: "melaka",
  name: mt("melaka", "name"),
  missionId: "melaka-jelajah",
  seed: 1511,
  world: "melaka",
  // nothing of the district maps' kit: no flat shore, palisade or jetty (the open map has its own)
  shoreZ: -1e6,
  houses: [],
  finials: [],
  steps: [],
  towers: [],
  palisade: { minX: 1, maxX: 0, minZ: 1, maxZ: 0 },
  jetty: { x: 0, z: -1e5, w: 0.1, d: 0.1 },
  water: [],
  decks: [],
  boats: [],
  stalls: [],
  wells: [],
  cannons: [],
  hay: [],
  bushes: [],
  palms: [],
  prahus: [],
  ships: [],
  lamps: [],
  guards: [],
  objective: { kind: "steal", at: WELL },
  start: START,
  exit: START,
  bounds: { minX: -3990, maxX: 3990, minZ: -3990, maxZ: 3990, jettyZ: -1e9, jettyHalf: 0 },
  story: mt("melaka", "story"),
  checkpointLabel: mt("melaka", "checkpoint"),
  win: { title: mt("melaka", "winTitle"), body: mt("melaka", "winBody") },
  text: {
    objective: mt("melaka", "objective"),
    escape: mt("melaka", "escape"),
    targetDown: mt("melaka", "targetDown"),
    take: mt("melaka", "take"),
  },
};
