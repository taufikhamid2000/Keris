// The open map: loading it, unloading it and dressing it.
import * as THREE from "three";
import { loadView, sameLoad, type LoadView } from "../loadProgress";
import { MODELS_URL } from "../models";
import { World } from "../world";
import { pasarPlacements } from "../pasar";
import { pandaiPlacements } from "../pandai";
import { Weather } from "../daycycle";
import { RainView } from "../rain";
import { dist2D, type Box } from "../logic";
import { QUALITY } from "../touch";
import { buildNav } from "../nav";
import { BoxIndex } from "../boxIndex";
import { hudMsg } from "../hudMsg";
import { placeWalks } from "../worldWalks";
import { waymarkers } from "../waymarkers";
import { TORCH, FAR_AI, NAV_SPAN, NAV_MOVE, WORLD_LAMPS, WORLD_FOG, setTerrain, terrainAt, groundHeight, dropRiderView, instanceModel } from "./shared";
import type { Game } from "./index";

export const openWorld = {
  // ---- the open map (world.ts)
  attachWorld(this: Game): void {
    if (!this.def.world) return;
    const w = new World(
      `${MODELS_URL}/world`,
      this.def.world === "melaka" ? [...pasarPlacements(), ...pandaiPlacements()] : [],
      this.quality === "low" ? "low" : "high",
    );
    this.world = w;
    setTerrain(w);
    this.dayT = 0;
    this.weather = new Weather(this.def.seed);
    this.nightSaid = null;
    this.rainSaid = false;
    this.rain = new RainView();
    this.scene.add(this.rain.mesh);
    // the lamp pool is made once and kept (adding lights later would recompile every material)
    if (!this.worldLamps.length)
      for (let i = 0; i < (this.quality === "low" ? WORLD_LAMPS.low : WORLD_LAMPS.high); i++) {
        const l = new THREE.PointLight(0xffa04a, 0, WORLD_LAMPS.range, 1.5);
        l.position.set(0, -50, 0);
        this.scene.add(l);
        this.worldLamps.push(l);
      }
    if (!this.torchLights.length)
      for (let i = 0; i < (this.quality === "low" ? TORCH.lights.low : TORCH.lights.high); i++) {
        const l = new THREE.PointLight(0xff9a3a, 0, TORCH.range, 1.6);
        l.position.set(0, -50, 0);
        this.scene.add(l);
        this.torchLights.push(l);
      }
    this.sunDisc.visible = false;
    this.worldAt = null;
    this.worldPlaced = false;
    this.level.root.add(w.root);
    this.camera.far = QUALITY[this.quality].fogFar * WORLD_FOG * 1.1;
    this.camera.updateProjectionMatrix();
    this.worldFailed = false;
    // (back from a mission: the place they come back to first)
    w.load(this.backAt() ?? this.level.start).catch((e) => {
      console.warn("[world] map failed to load", e);
      if (this.world === w) this.worldFailed = true;
      this.toast(hudMsg("play.toast.worldFailed"));
    });
  },

  loading(this: Game): LoadView | null {
    const w = this.world;
    if (!w) return null;
    const [done, total] = this.rigsDone ? [1, 1] : this.rigsIn;
    return loadView({ ...w.counts, ground: w.ready, people: [done + (this.horseDone ? 1 : 0), total + 1], failed: this.worldFailed });
  },

  reportLoad(this: Game): void {
    const v = this.loading();
    if (this.loadSent !== undefined && sameLoad(this.loadSent, v)) return;
    this.loadSent = v;
    this.cb.onLoad?.(v);
  },

  detachWorld(this: Game): void {
    this.rain?.dispose();
    this.rain = null;
    this.skyLook = null;
    this.sightMul = this.hearMul = 1;
    for (const l of this.worldLamps) l.intensity = 0;
    for (const l of this.torchLights) l.intensity = 0;
    this.sunDisc.visible = true;
    this.resetSky();
    this.crowdView?.dispose();
    this.crowdView = null;
    this.homeView?.dispose();
    this.homeView = null;
    this.courtView?.dispose();
    this.courtView = null;
    this.court = null;
    this.sawahView?.dispose();
    this.sawahView = null;
    this.sawah = null;
    this.pasarLife?.dispose();
    this.pasarLife = null;
    this.streetView?.dispose();
    this.streetView = null;
    this.street = null;
    this.companyView?.dispose();
    this.companyView = null;
    this.company = null;
    this.siteHouses.clear();
    this.istanaAt = null;
    this.jemaah = null;
    this.gelanggang = null;
    this.prayerKey = "";
    this.praying = false;
    this.doorView?.dispose();
    this.doorView = null;
    this.homes = null;
    this.homesAt = null;
    this.forcing = null;
    this.chat = null;
    this.greetedShops.clear();
    this.tauntedShops.clear();
    this.ownHome = null;
    this.faunaView?.dispose();
    this.faunaView = null;
    this.fauna = null;
    this.crowd = null;
    this.riders = null;
    for (const v of this.riderViews.values()) dropRiderView(v);
    this.riderViews.clear();
    this.worldPeople = false;
    this.laneCells.clear();
    this.horsesLaid = false;
    this.myHorse = null;
    this.called = null;
    this.boatsLaid = false;
    this.myBoat = null;
    this.lastMount = null;
    this.boatCalled = null;
    this.boatBoxes = null;
    this.waterGrid = null;
    this.waterFull = false;
    this.boatmen = null;
    for (const g of this.boatmenGroups.values()) g.removeFromParent();
    this.boatmenGroups.clear();
    this.boatPeople = [];
    this.boatPool.clear();
    this.boatView?.dispose();
    this.boatView = null;
    this.routeGrid = null;
    this.pins = [];
    this.dest = null;
    this.route = null;
    this.walk = null;
    this.worldWalks = [];
    this.autoRide = null;
    this.destBeam?.removeFromParent();
    this.destBeam = null;
    this.worldNav = null;
    if (!this.world) return;
    this.world.dispose();
    this.world = null;
    setTerrain(null);
    this.camera.far = 400;
    this.camera.updateProjectionMatrix();
  },

  /**
   * Once a frame on the open map: false (hold still) until the ground, the places near the start and the people are
   * in (loadProgress.ts); then stand the player on it once, and
   * gather the solid assets round them whenever they have moved a few metres or more assets have loaded.
   */
  worldTick(this: Game): boolean {
    const w = this.world!;
    if (!this.worldPlaced && !this.loading()?.playable) return false;
    if (!this.worldPlaced && this.storyBack) this.arriveBack(w);
    const p = this.p;
    const C = this.level.colliders;
    if (!this.worldAt || Math.hypot(p.x - this.worldAt.x, p.z - this.worldAt.z) > 6 || this.worldAt.v !== w.version) {
      this.worldAt = { x: p.x, z: p.z, v: w.version };
      C.length = 0;
      w.collidersNear(p.x, p.z, 28, C);
      const O = this.level.occluders;
      O.length = 0;
      for (const b of C) if (b.maxY - b.minY >= 1.5) O.push(b);
      if (this.homes) for (const d of this.homes.doors) C.push(...d.boxes);
      // filed again by place when next asked (this.solid, this.occluding)
      this.collidersV++;
    }
    if (!this.worldPlaced) {
      this.worldPlaced = true;
      p.y = groundHeight(p.x, p.z, 99, C);
      p.vy = 0;
      this.camPos.set(0, 0, 0); // start behind the player, not on the way there from the title's view
    }
    if (!this.worldPeople) this.peopleTheWorld(w);
    if (!this.horsesLaid && w.loaded) {
      this.horsesLaid = true;
      this.worldHorses(w);
      this.findOwnHome(w);
      if (this.def.world === "melaka") {
        this.worldWalks = placeWalks((x, z) => w.waterLevel(x, z) === null, (at) => {
          const clear = this.clearSpot(w, at, 48, 2);
          return clear ? { ...clear, y: terrainAt(clear.x, clear.z) } : null;
        });
        w.root.add(waymarkers(this.worldWalks));
      }
    }
    if (!this.boatsLaid && w.loaded) {
      this.boatsLaid = true;
      this.worldBoats(w);
    }
    this.worldNavTick(w);
    return true;
  },

  /**
   * Lay the guards' walking grid round the player again once they have walked NAV_MOVE metres from its middle (or more
   * of the town has loaded, at most every 2 s), while any guard is near enough to use it. The ground is not flat, so
   * each collider is taken as its height above what is under it (navBase), snapped to a quarter metre so a house's
   * floor or a flat roof is one surface: guards go round houses, under stilts, and climb onto floors, verandahs and
   * low flat roofs after you. Over water, anything up to 6 m above it (a bridge, a jetty, a moored boat) is deck:
   * walked on, not round. Deep water elsewhere is no-go.
   */
  worldNavTick(this: Game, w: World): void {
    const p = this.p;
    const n = this.worldNav;
    if (n && Math.hypot(p.x - n.x, p.z - n.z) < NAV_MOVE && (n.v === w.version || this.time - n.t < 2)) return;
    if (!this.guards.some((g) => !g.dead && dist2D(g, p) < FAR_AI)) {
      if (n && Math.hypot(p.x - n.x, p.z - n.z) > NAV_SPAN) this.worldNav = null; // walked off it: guards fall back to the near set
      return;
    }
    const h = NAV_SPAN / 2;
    const x = Math.round(p.x);
    const z = Math.round(p.z);
    const raw: Box[] = [];
    w.collidersNear(x, z, h + 2, raw);
    const snap = (v: number) => Math.round(v * 4) / 4;
    const cell = (a: number, c: number) => (Math.floor(a * 2) + 20000) * 40000 + (Math.floor(c * 2) + 20000);
    const deck = new Set<number>();
    const rel: Box[] = [];
    for (const b of raw) {
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const wl = w.swimmable(cx, cz) ? w.waterLevel(cx, cz) : null;
      if (wl !== null && b.maxY > wl + 0.3 && b.maxY < wl + 6) {
        for (let a = b.minX; a < b.maxX + 0.25; a += 0.5) for (let c = b.minZ; c < b.maxZ + 0.25; c += 0.5) deck.add(cell(a, c));
        continue;
      }
      const g = wl ?? terrainAt(cx, cz);
      rel.push({ ...b, minY: b.minY - g, maxY: snap(b.maxY - g) });
    }
    const grid = buildNav(rel, {
      minX: x - h,
      maxX: x + h,
      minZ: z - h,
      maxZ: z + h,
      minTop: 0.3,
      maxLayers: 6,
      wetAt: (a, c) => w.swimmable(a, c) && !deck.has(cell(a, c)),
    });
    this.worldNav = { grid, x, z, v: w.version, t: this.time, solid: new BoxIndex(raw) };
    this.nav = grid;
    for (const g of this.guards) g.agent.setNav(grid);
  },

  /** Put the level's horses out, each with a model (or a block horse while none is loaded). */
  /** Replace the built-in jungle trees and ferns with the loaded models, if any. */
  dressFoliage(this: Game): void {
    this.dressRocks();
    const m = this.plantModels;
    const fo = this.level.foliage;
    if (!m) return;
    if (m.trees.length && fo.trees.length) {
      fo.treeGroup.clear();
      m.trees.forEach((model, k) => fo.treeGroup.add(instanceModel(model, fo.trees.filter((_, i) => i % m.trees.length === k), true)));
    }
    if (m.fern && fo.ferns.length) {
      fo.fernGroup.clear();
      fo.fernGroup.add(instanceModel(m.fern, fo.ferns, false));
    }
  },

  dressRocks(this: Game): void {
    const ms = this.rockModels;
    const fo = this.level.foliage;
    if (!ms.length || !fo.rocks.length) return;
    fo.rockGroup.clear();
    ms.forEach((model, k) => fo.rockGroup.add(instanceModel(model, fo.rocks.filter((r) => r.kind % ms.length === k), true)));
  },
};

export type OpenWorldSystem = typeof openWorld;
