// Moving between levels.
import { buildLevel, disposeLevel } from "../level";
import { LEVELS, type LevelDef } from "../levels";
import { exitsOf, type ExitDef } from "../worldgraph";
import { NavDebug } from "../navDebug";
import { QUALITY } from "../touch";
import { packFog } from "../fog";
import { buildNav } from "../nav";
import type { Game } from "./index";

export const travel = {
  /** Switch missions on the title screen: rebuild the map, nav grid and guards in place, no reload. */
  setLevel(this: Game, def: LevelDef): void {
    if (def === this.def || (this.phase !== "title" && this.phase !== "won" && this.phase !== "lost")) return;
    this.swapLevel(def);
  },

  /** Gate travel: queue the swap; update() ends first, the swap runs at the end of the frame. */
  travel(this: Game, toId: string, arrive: { x: number; z: number; rotY: number }): void {
    const e = exitsOf(this.def.id).find((x) => x.to === toId && x.arrive.x === arrive.x && x.arrive.z === arrive.z);
    this.pendingTravel = e ?? { id: "", at: { x: 0, z: 0, w: 0, d: 0 }, to: toId, arrive, label: "" };
  },

  doTravel(this: Game, e: ExitDef): void {
    const def = LEVELS.find((l) => l.id === e.to);
    if (!def || this.phase !== "playing") return;
    if (this.fogDirty && this.fog.cols) {
      this.fogDirty = false;
      this.cb.onExplored?.(this.def.id, packFog(this.fog.seen));
    }
    this.swapLevel(def, e.arrive);
    this.clearFog();
    this.clearKapitan(true);
    this.run = { time: 0, alerts: 0, fromStart: true };
    this.tideSaid = null;
    this.chron.begin(def.id, "start", this.guards.length);
    this.dalang.begin(!!def.wayang, false);
    this.shade = 0;
    this.gateDwell = 0;
    this.gateNow = null;
    this.gateCd = 1.5;
    this.gateFade = 1;
    this.cb.onTravel?.(def);
    this.cb.onCheckpoint?.("start");
  },

  swapLevel(this: Game, def: LevelDef, spawn?: { x: number; z: number; rotY: number }): void {
    this.scene.remove(this.level.root);
    // geometries and the level's own materials go; materials from the shared cache are kept
    this.detachWorld();
    disposeLevel(this.level);
    for (const g of this.guards) {
      g.rig?.dispose();
      this.scene.remove(g.group);
    }
    this.guards = [];
    this.clearKapitan(true);
    this.def = def;
    this.fog = { cols: 0, rows: 0, seen: new Uint8Array(0), at: -1 };
    this.fogSaved = null;
    this.fogDirty = false;
    this.level = buildLevel(def, { lampLights: QUALITY[this.quality].lampLights });
    this.attachWorld();
    this.lampTimer = 0;
    this.loot = this.buildLoot();
    this.charm = this.buildCharm();
    this.charmPopT = null;
    this.pantun.build(this.level.root);
    this.takeBoats();
    this.takeHorses();
    this.dressFoliage();
    this.nav = buildNav(this.level.colliders, this.navBounds());
    this.scene.add(this.level.root);
    if (this.navDbg) {
      this.scene.remove(this.navDbg.group);
      this.navDbg = new NavDebug(this.nav);
      this.scene.add(this.navDbg.group);
    }
    this.level.guards.forEach((gd, i) => this.guards.push(this.makeGuard(gd.waypoints, !!gd.isTarget, i)));
    this.wayangLook?.setActive(!!def.wayang);
    this.resetWorld(spawn);
  },
};

export type TravelSystem = typeof travel;
