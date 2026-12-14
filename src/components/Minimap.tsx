"use client";

import { memo } from "react";
import type { MapState } from "@/game/engine";
import type { LevelDef } from "@/game/levels";
import { DEFAULT_LANG } from "@/game/i18n";
import { MapView } from "./PauseMenu";

/** metres the minimap shows across, and the pixels it is drawn in (markers keep a size on screen from these) */
const SPAN_M = 160;
const SIZE_PX = 100;
const UNIT = SPAN_M / SIZE_PX;
/** layers the minimap leaves out: hiding spots and gates are the pause map's business */
const SHOW = { hide: false, gates: false, regions: false, places: false } as const;

type Layer = { def: LevelDef; s: MapState };

/** The picture is only redrawn once the player has moved a metre or turned a few degrees, not on every HUD tick. */
const same = (a: Layer, b: Layer) =>
  a.def === b.def &&
  a.s.route === b.s.route &&
  a.s.walk === b.s.walk &&
  a.s.dest === b.s.dest &&
  a.s.pins === b.s.pins &&
  a.s.home === b.s.home &&
  a.s.story?.x === b.s.story?.x &&
  a.s.story?.z === b.s.story?.z &&
  a.s.mapImage === b.s.mapImage &&
  a.s.escape === b.s.escape &&
  a.s.objective?.x === b.s.objective?.x &&
  a.s.objective?.z === b.s.objective?.z &&
  Math.round(a.s.player.x) === Math.round(b.s.player.x) &&
  Math.round(a.s.player.z) === Math.round(b.s.player.z) &&
  Math.round(a.s.player.yaw * 12) === Math.round(b.s.player.yaw * 12);

const Picture = memo(function Picture({ def, s }: Layer) {
  const { x, z } = s.player;
  const r = SPAN_M / 2;
  return <MapView def={def} s={s} view={{ x: -x - r, y: -z - r, w: SPAN_M, h: SPAN_M }} unit={UNIT} show={SHOW} lang={DEFAULT_LANG} />;
}, same);

/**
 * The round map inside the compass: the ground around the player, turned with the camera so that up is where the
 * camera looks (north follows the compass ring), with the marker, route, pins and objective drawn by the pause map.
 */
export default function Minimap({ def, s, northDeg }: { def: LevelDef; s: MapState; northDeg: number }) {
  return (
    <div className="minimap" aria-hidden="true">
      <div className="minimap-turn" style={{ transform: `rotate(${northDeg}deg)` }}>
        <Picture def={def} s={s} />
      </div>
    </div>
  );
}
