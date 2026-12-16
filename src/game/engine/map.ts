// The map: explored ground, travel stops, pins, destinations, routes and auto-ride.
import * as THREE from "three";
import { exitsOf, gateLabel } from "../worldgraph";
import { roadLinks, roads } from "../roads";
import { BRIDGE, bridgeHeads } from "../melaka";
import { ROUTE, RouteGrid } from "../route";
import { DAY, clock, dayFraction } from "../daycycle";
import { clamp, dist2D, wrapAngle, type Vec2 } from "../logic";
import { unpackFog } from "../fog";
import { STOPS, TRAVEL, FERRY_SECONDS, fare, hoursFor, reached, stopById } from "../travel";
import { FerryRide } from "./boats";
import { hudMsg } from "../hudMsg";
import { t as tr } from "../i18n";
import { FORGES } from "../pandai";
import { stepOf } from "../jobs";
import { advanceWalk, type WalkId } from "../worldWalks";
import { type MapState } from "./types";
import { DEST_ARRIVE, FOG, PINS, type Horse, terrainAt } from "./shared";
import type { Game } from "./index";

export const map = {
  clearFog(this: Game): void {
    // no map reveal on the open map (its grid would be millions of squares)
    if (this.def.world) {
      this.fog = { cols: 0, rows: 0, seen: new Uint8Array(0), at: -1 };
      return;
    }
    const b = this.def.bounds;
    const cols = Math.ceil((b.maxX - b.minX) / FOG.cell);
    const rows = Math.ceil((b.maxZ - b.minZ) / FOG.cell);
    this.fog = { cols, rows, seen: (this.fogSaved && unpackFog(this.fogSaved, cols * rows)) || new Uint8Array(cols * rows), at: -1 };
  },

  /** The save's explored map for the current level; used from the next fresh attempt, and merged in now. */
  setExplored(this: Game, packed: string | null): void {
    this.fogSaved = packed;
    const { cols, rows, seen } = this.fog;
    const old = packed && cols ? unpackFog(packed, cols * rows) : null;
    if (old) for (let i = 0; i < seen.length; i++) seen[i] |= old[i];
  },

  /** Mark the squares around the player as explored (only when they step into a new square). */
  reveal(this: Game): void {
    const b = this.def.bounds;
    const { cols, rows, seen } = this.fog;
    if (!cols) return;
    const cx = Math.floor((this.p.x - b.minX) / FOG.cell);
    const cz = Math.floor((this.p.z - b.minZ) / FOG.cell);
    const at = cz * cols + cx;
    if (at === this.fog.at) return;
    this.fog.at = at;
    const n = Math.ceil(FOG.r / FOG.cell);
    for (let z = Math.max(0, cz - n); z <= Math.min(rows - 1, cz + n); z++)
      for (let x = Math.max(0, cx - n); x <= Math.min(cols - 1, cx + n); x++) {
        const dx = (x + 0.5) * FOG.cell + b.minX - this.p.x;
        const dz = (z + 0.5) * FOG.cell + b.minZ - this.p.z;
        if (dx * dx + dz * dz <= FOG.r * FOG.r && !seen[z * cols + x]) {
          seen[z * cols + x] = 1;
          this.fogDirty = true;
        }
      }
  },

  /** Player, objective and run numbers for the pause menu. */
  mapState(this: Game): MapState {
    const o = this.def.objective;
    const tgt = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    return {
      player: { x: this.p.x, z: this.p.z, yaw: this.p.yaw },
      objective: tgt ? { x: tgt.x, z: tgt.z } : null,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      exits: exitsOf(this.def.id).map((e) => ({ id: e.id, x: e.at.x, z: e.at.z, label: gateLabel(this.lang, e), to: e.to })),
      escape: this.objective === "escape",
      noExit: this.def.objective.kind === "free",
      guards: this.guards.length,
      guardsDown: this.guards.filter((g) => g.dead).length,
      time: this.run.time,
      alerts: this.run.alerts,
      knives: this.knives,
      maxKnives: this.maxKnives,
      stones: this.stones,
      pepper: this.pepper,
      hp: this.hp,
      maxHp: this.maxHp,
      fog: { minX: this.def.bounds.minX, minZ: this.def.bounds.minZ, cell: FOG.cell, cols: this.fog.cols, rows: this.fog.rows, seen: this.fog.seen.slice() },
      dest: this.dest,
      route: this.route,
      walks: this.worldWalks,
      walk: this.walk,
      mount: this.horse || this.boat ? { kind: this.boat ? "boat" : "horse", auto: !!this.autoRide } : null,
      weapon: this.wallet.wield,
      darts: this.darts,
      travel: this.world ? this.travelList() : undefined,
      travelBlock: this.world ? this.travelBlock() : null,
      home: this.ownHome,
      forges: this.def.world === "melaka" ? FORGES : undefined,
      jobs: this.jobMarks(),
      story: this.storyMark(),
      pins: this.pins.slice(),
      mapImage: this.world?.mapImage() ?? null,
      day: this.world ? { f: dayFraction(this.dayT), clock: clock(dayFraction(this.dayT)), rain: this.weather.rain > 0.2 } : undefined,
    };
  },

  /** The little of MapState the HUD's minimap draws, cheap enough to build every HUD tick (no fog copy, no travel list). */
  miniMapState(this: Game): MapState {
    const o = this.def.objective;
    const tgt = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    const job = this.jobNow();
    const step = job && stepOf(this.jobLog, job);
    const at = tgt ?? this.streetMark() ?? (step ? this.jobSpot(step) : null);
    return {
      player: { x: this.p.x, z: this.p.z, yaw: this.p.yaw },
      objective: at ? { x: at.x, z: at.z } : null,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      exits: [],
      escape: this.objective === "escape",
      noExit: o.kind === "free",
      guards: 0,
      guardsDown: 0,
      time: 0,
      alerts: 0,
      knives: 0,
      maxKnives: 0,
      stones: 0,
      pepper: 0,
      hp: 0,
      maxHp: 0,
      fog: { minX: 0, minZ: 0, cell: 1, cols: 0, rows: 0, seen: new Uint8Array(0) },
      dest: this.dest,
      route: this.route,
      walk: this.walk,
      pins: this.pins,
      home: this.ownHome,
      story: this.storyMark(),
      mapImage: this.world?.mapImage() ?? null,
    };
  },

  /** The open map's close-up for the pause map zoomed in (World.mapDetail). */
  mapDetail(this: Game, sx0: number, sy0: number, sx1: number, sy1: number, w: number, h: number, done: (url: string | null) => void): void {
    if (!this.world) return done(null);
    this.world.mapDetail(sx0, sy0, sx1, sy1, w, h, done);
  },

  /** the travel stops reached (from the save) */
  setStops(this: Game, ids: readonly string[]): void {
    this.stops = [...ids];
  },

  stepStops(this: Game, dt: number): void {
    if (!this.world) return;
    this.stopT -= dt;
    if (this.stopT > 0) return;
    this.stopT = 1;
    for (const id of reached(this.p, this.stops)) {
      this.stops.push(id);
      this.cb.onStop?.(id);
      const st = stopById(id)!;
      this.toast(hudMsg("play.toast.stopKnown", { name: st.name[this.lang === "en" ? 1 : 0] }));
    }
  },

  travelList(this: Game): { id: string; name: string; x: number; z: number; fare: number; hours: number; ok: boolean; }[] {
    const w = this.wallet;
    return STOPS.filter((st) => this.stops.includes(st.id)).map((st) => {
      const fr = fare(this.p, st.at);
      return { id: st.id, name: st.name[this.lang === "en" ? 1 : 0], x: st.at.x, z: st.at.z, fare: fr, hours: hoursFor(this.p, st.at), ok: w.pitis >= fr && Math.hypot(st.at.x - this.p.x, st.at.z - this.p.z) > TRAVEL.near };
    });
  },

  /** why no one will carry the player now (a message key), or null */
  travelBlock(this: Game): string | null {
    if (this.guards.some((g) => !g.dead && (g.brain.state === "alert" || g.brain.state === "search"))) return "map.travel.hunted";
    if (this.swim) return "map.travel.swim";
    if (this.carrying) return "map.travel.carrying";
    if (this.boat) return "map.travel.boat";
    if (this.swing || this.charge !== null || this.kuncian || this.parryT > 0 || this.stabT > 0 || this.hurtAnimT > 0 || this.guards.some((g) => !g.dead && g.atk !== null)) return "map.travel.fighting";
    if (this.chat || this.climb || this.leap || this.roll || this.forcing || this.rest || this.pantun.choosing || !this.p.grounded) return "map.travel.busy";
    return null;
  },

  /**
   * Book from the pause map. Find a safe landing and price the whole trip before moving to the jetty.
   */
  fastTravel(this: Game, id: string): boolean {
    const st = stopById(id);
    const w = this.world;
    if (this.phase !== "paused" || !st || !w || !this.stops.includes(id) || this.travelBlock() || dist2D(this.p, st.at) <= TRAVEL.near) return false;
    const fr = fare(this.p, st.at);
    if (this.wallet.pitis < fr) return false;
    const at = this.clearSpot(w, st.at, 40);
    if (!at) return false;
    const hours = hoursFor(this.p, st.at);
    const rode = this.horse;
    const h = rode ?? (this.myHorse && dist2D(this.myHorse, this.p) < 30 ? this.myHorse : null);
    const ride = new FerryRide(st, at, h, fr, hours);
    this.stopFishing();
    if (rode) {
      rode.speed = 0;
      this.horse = null;
      this.autoRide = null;
    }
    this.called = null;
    this.boatCalled = null;
    this.eagle = false;
    this.boat = ride;
    this.boatPeople.push(ride.man);
    this.scene.add(ride.group);
    this.introKey = "";
    this.setPhase("intro");
    this.stepFerry(0);
    return true;
  },

  /** Reuse the cutscene controls and bars. The story intro and its completion callback stay untouched. */
  stepFerry(this: Game, dt: number): void {
    const ride = this.boat;
    if (!(ride instanceof FerryRide)) return;
    ride.t += dt;
    if (ride.t >= FERRY_SECONDS) return this.finishFerry();
    const fade = ride.pose(this);
    const key = fade.toFixed(2);
    if (this.introKey === key) return;
    this.introKey = key;
    const text = tr(this.lang, "map.travel.sailing", { name: ride.stop.name[this.lang === "en" ? 1 : 0] });
    this.cb.onIntro?.({ text, opacity: 1 - fade, fade });
  },

  /** Skip and natural arrival settle the very same booking once. */
  finishFerry(this: Game): void {
    const ride = this.boat;
    const w = this.world;
    if (!(ride instanceof FerryRide) || !w) return;
    this.boat = null;
    this.boatPeople = this.boatPeople.filter((q) => q !== ride.man);
    ride.dispose();
    const { stop: st, landing: at, horse: h, fare: fr, hours } = ride;
    this.setW({ ...this.wallet, pitis: this.wallet.pitis - fr });
    const y = terrainAt(at.x, at.z);
    Object.assign(this.p, { x: at.x, y, z: at.z, vy: 0, grounded: true, moving: false, running: false });
    this.p.yaw = Math.atan2(st.at.x - at.x, st.at.z - at.z) || this.p.yaw;
    this.camYaw = this.p.yaw;
    this.camPos.set(0, 0, 0);
    if (h) {
      const hs = this.clearSpot(w, { x: at.x + Math.cos(this.p.yaw) * 3, z: at.z - Math.sin(this.p.yaw) * 3 }, 10);
      if (hs) Object.assign(h, { x: hs.x, z: hs.z, y: terrainAt(hs.x, hs.z), speed: 0, yaw: this.p.yaw });
    }
    this.dayT += (hours / 24) * DAY.length;
    if (!this.walk && this.dest && dist2D(this.p, this.dest) < 60) this.setDestination(null);
    else if (this.dest) this.route = this.planRoute(this.p, this.dest);
    this.stopT = 0;
    this.toast(hudMsg("play.toast.travelled", { name: st.name[this.lang === "en" ? 1 : 0], h: Math.max(1, Math.round(hours)), n: fr }));
    this.hudTimer = 0;
    this.setPhase("playing");
    this.lock();
  },

  /** The open map: drop a pin at (x, z), or lift the one within `r` metres of it. At most PINS of them. */
  togglePin(this: Game, x: number, z: number, r: number): void {
    const i = this.pins.findIndex((p) => Math.hypot(p.x - x, p.z - z) < r);
    if (i >= 0) this.pins.splice(i, 1);
    else {
      this.pins.push({ x, z });
      if (this.pins.length > PINS) this.pins.shift();
    }
  },

  /**
   * The open map's marker (from the pause map): plan the way there from the player, along the roads where it pays,
   * and stand a beam of light on it. Null clears it.
   */
  setDestination(this: Game, x: number | null, z = 0): boolean {
    this.walk = null;
    return this.setRouteDestination(x, z);
  },

  startWalk(this: Game, id: WalkId): void {
    if (!this.world?.ready) return;
    const walk = this.worldWalks.find((w) => w.id === id);
    if (!walk) return;
    this.walk = { walk, next: 0 };
    this.autoRide = null;
    const first = walk.stops[0];
    this.setRouteDestination(first.x, first.z);
  },

  stepDestination(this: Game): void {
    const active = this.walk;
    if (active) {
      const next = advanceWalk(active, this.p, this.p.grounded && !this.mounted && !this.climb && !this.leap);
      if (next === active) return;
      this.walk = next;
      if (next) {
        const stop = next.walk.stops[next.next];
        this.setRouteDestination(stop.x, stop.z);
        this.toast(hudMsg("map.walk.reached", { n: next.next, total: next.walk.stops.length }));
      } else {
        this.setRouteDestination(null);
        this.toast(hudMsg("map.walk.done"));
      }
      return;
    }
    if (this.dest && dist2D(this.p, this.dest) < DEST_ARRIVE) {
      this.setRouteDestination(null);
      this.toast(hudMsg("play.toast.arrived"));
    }
  },

  setRouteDestination(this: Game, x: number | null, z = 0): boolean {
    // a ride under way goes on to a new marker (on the way planned below); clearing the marker ends it
    const riding = !!this.autoRide;
    this.autoRide = null;
    const w = this.world;
    if (x === null || !w?.ready) {
      this.dest = null;
      this.route = null;
      if (this.destBeam) this.destBeam.visible = false;
      return x === null;
    }
    this.dest = { x, z };
    this.route = this.planRoute(this.p, this.dest);
    if (!this.destBeam) {
      this.destBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 120, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.35, depthWrite: false, fog: false }),
      );
      this.scene.add(this.destBeam);
    }
    this.destBeam.visible = true;
    this.destBeam.material.color.set(this.walk?.walk.color ?? 0xffd24a);
    this.destBeam.position.set(x, terrainAt(x, z) + 60, z);
    if (riding && this.route && (this.horse || this.boat)) this.autoRide = { i: 1, slow: 0, replans: 0 };
    return !!this.route;
  },

  planRoute(this: Game, from: Vec2, to: Vec2): Vec2[] | null {
    const w = this.world;
    if (!w) return null;
    if (this.boat) return this.planWaterRoute(from, to);
    if (!this.routeGrid || (!this.routeFull && w.loaded)) {
      this.routeFull = w.loaded;
      const fp = w.footprint(ROUTE.cell, ROUTE.half);
      const n = Math.ceil((2 * ROUTE.half) / ROUTE.cell);
      const heads = bridgeHeads(BRIDGE, (a, c) => w.waterLevel(a, c) === null);
      const onBridge = (x: number, z: number) => {
        if (!heads) return false;
        const [a, b] = heads;
        const ex = b.x - a.x;
        const ez = b.z - a.z;
        const k = clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1), 0, 1);
        return Math.hypot(a.x + ex * k - x, a.z + ez * k - z) < 5;
      };
      const S = ROUTE.cell / 2;
      const dry = (x: number, z: number) => w.waterLevel(x, z) === null;
      this.routeGrid = new RouteGrid(
        {
          passable: (x, z) => {
            const i = Math.floor((x + ROUTE.half) / ROUTE.cell);
            const j = Math.floor((z + ROUTE.half) / ROUTE.cell);
            if (fp[j * n + i]) return onBridge(x, z);
            if (w.waterLevel(x, z) !== null) return onBridge(x, z);
            const g = terrainAt(x, z);
            // not up a cliff: the ground rises less than 3.5 m across the cell any way
            return Math.max(Math.abs(terrainAt(x + S, z) - g), Math.abs(terrainAt(x - S, z) - g), Math.abs(terrainAt(x, z + S) - g), Math.abs(terrainAt(x, z - S) - g)) < 1.75;
          },
        },
        [...roads(dry), ...roadLinks(dry)],
      );
    }
    return this.routeGrid.plan(from, to);
  },

  /** G on a horse or in a sampan: ride (or paddle) the route to the marker, or stop. */
  toggleAutoRide(this: Game): void {
    // The sampan shares G with fishing. A marked route keeps priority until a line is out.
    if (this.boat && (this.fishing || (!this.dest && !this.autoRide && this.castSpot()))) {
      this.fishKey();
      return;
    }
    if (!this.horse && !this.boat) {
      if (this.dest) this.toast(hudMsg("play.toast.autoNeedHorse"));
      return;
    }
    if (this.autoRide) {
      this.autoRide = null;
      return;
    }
    if (!this.dest) {
      this.toast(hudMsg("play.toast.autoNoMark"));
      return;
    }
    this.route = this.planRoute(this.p, this.dest);
    if (!this.route) {
      this.toast(hudMsg("play.toast.autoNoWay"));
      return;
    }
    this.autoRide = { i: 1, slow: 0, replans: 0 };
    this.lookIdle = 99;
    this.toast(hudMsg(this.boat ? "play.toast.autoPaddleOn" : this.horse?.kind === "gajah" ? "play.toast.gajahAutoOn" : "play.toast.autoOn"));
  },

  /**
   * The horse rides itself along the route: it looks a few points ahead, gallops on the straight and walks the bends,
   * and plans again from where it is if it is held up (a cart, a wall); it stops at the marker.
   */
  autoSteer(this: Game, h: Horse, dt: number): { yaw: number; speed: number } | null {
    const r = this.route;
    const a = this.autoRide!;
    if (!r || !this.dest) {
      this.autoRide = null;
      return null;
    }
    while (a.i < r.length - 1 && Math.hypot(r[a.i].x - h.x, r[a.i].z - h.z) < 7) a.i++;
    const to = r[a.i];
    const left = Math.hypot(this.dest.x - h.x, this.dest.z - h.z);
    if (a.i >= r.length - 1 && Math.hypot(to.x - h.x, to.z - h.z) < 4) {
      this.autoRide = null;
      this.toast(hudMsg(left < 15 ? "play.toast.autoArrived" : h.kind === "gajah" ? "play.toast.gajahAutoNear" : "play.toast.autoNear"));
      return null;
    }
    const yaw = Math.atan2(to.x - h.x, to.z - h.z);
    const bend = Math.abs(wrapAngle(yaw - h.yaw));
    const speed = bend > 0.7 || left < 25 ? h.spec.walk : h.spec.gallop;
    // held up: plan again from here, and give up after a few tries
    a.slow = h.speed < 0.6 ? a.slow + dt : 0;
    if (a.slow > 2.5) {
      a.slow = 0;
      a.replans++;
      this.route = a.replans > 3 ? null : this.planRoute(h, this.dest);
      a.i = 1;
      if (!this.route) {
        this.autoRide = null;
        this.toast(hudMsg(h.kind === "gajah" ? "play.toast.gajahAutoStuck" : "play.toast.autoStuck"));
        return null;
      }
    }
    return { yaw, speed };
  },
};

export type MapSystem = typeof map;
