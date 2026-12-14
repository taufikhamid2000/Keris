// Waymarked walks link existing Melaka landmarks. Coordinates are game metres.
import { BRIDGE, MELAKA, WELL, bridgeHeads } from "./melaka";
import { FORGES } from "./pandai";
import { planToGame } from "./roads";
import type { Vec2, Vec3 } from "./logic";

export type WalkId = "river" | "royal" | "well";

export interface WalkStop extends Vec3 {
  name: string;
}

export interface WorldWalk {
  id: WalkId;
  color: string;
  stops: readonly WalkStop[];
}

export interface WalkProgress {
  walk: WorldWalk;
  next: number;
}

const ARRIVAL = 5;

/** Resolve each stop once against the loaded terrain and buildings. A walk needs every stop. */
export function placeWalks(dry: (x: number, z: number) => boolean, clear: (at: Vec2) => Vec3 | null): WorldWalk[] {
  const walks: WorldWalk[] = [];
  const add = (id: WalkId, color: string, stops: readonly [string, Vec2][]) => {
    const placed: WalkStop[] = [];
    for (const [name, at] of stops) {
      const ground = clear(at);
      if (!ground) return;
      placed.push({ ...ground, name });
    }
    walks.push({ id, color, stops: placed });
  };

  // The guard posts are right at the deck. Put the markers back on the approaches.
  const banks = bridgeHeads(BRIDGE, dry, 35);
  if (banks) {
    const [south, north] = banks.sort((a, b) => a.z - b.z);
    add("river", "#6ed6d2", [
      ["market", FORGES[0]],
      ["bridgeSouth", south],
      ["bridgeNorth", north],
      ["upeh", planToGame(548, 488)],
    ]);
  }
  add("royal", "#ee946e", [
    ["mosque", MELAKA.start],
    ["smithy", FORGES[1]],
    // Use the northern approach, outside the palace's footprint on the hill.
    ["palace", { x: -405, z: -298 }],
  ]);
  add("well", "#c5d48a", [
    ["hulu", planToGame(790, 590)],
    ["well", { x: WELL.x + 38, z: WELL.z - 28 }],
    ["bukitCina", planToGame(912, 540)],
  ]);
  return walks;
}

/** A stop is reached close to its sign, at ground level. Advance at most one stop per update. */
export function advanceWalk(active: WalkProgress, at: Vec3, onFoot: boolean): WalkProgress | null {
  const goal = active.walk.stops[active.next];
  if (!onFoot || Math.abs(at.y - goal.y) >= 2 || Math.hypot(at.x - goal.x, at.z - goal.z) >= ARRIVAL) return active;
  const next = active.next + 1;
  return next < active.walk.stops.length ? { walk: active.walk, next } : null;
}
