// Townsfolk, riders and households on the open map.
import * as THREE from "three";
import { RIDERS, Riders, type Rider } from "../riders";
import { World } from "../world";
import { Crowd, CrowdView, LANE, lanesIn, seeded, type Person } from "../folk";
import { Jemaah, type Town } from "../jemaah";
import { Court, ISTANA } from "../court";
import { HALL_NAMES } from "../prayer";
import { DoorView, HOMES, HOUSE_NAMES, Homes, dayPart } from "../homes";
import { roadLinks, roads } from "../roads";
import { PASAR, PASAR_R } from "../pasar";
import { melakaGuards } from "../melaka";
import { dayFraction } from "../daycycle";
import { Fauna, FaunaView } from "../fauna";
import { clamp, dist2D, forceAlert, yawTo, type Vec2 } from "../logic";
import { hudMsg } from "../hudMsg";
import { guardVolume } from "../cueMix";
import { FOLK_MANY, FOLK_FEW, FOLK_MARKET, FOLK_VILLAGE, FOLK_TOWN, HORSE, type Horse, terrainAt, makeTorch, makeRiderView, dropRiderView } from "./shared";
import type { Game } from "./index";

/** what the folk who walk somewhere on purpose (to prayer, to silat) are told of the open map */
export function townOf(w: World): Town {
  return {
    halls: (x, z, r) => w.housesNear(x, z, r, HALL_NAMES),
    houses: (x, z, r) => w.housesNear(x, z, r, HOUSE_NAMES),
    solid: (x, z, r, out) => w.solidSteps(x, z, r, out),
    ground: terrainAt,
    dry: (x, z) => w.waterLevel(x, z) === null,
    get ready() {
      return w.loaded;
    },
  };
}

export const townsfolk = {
  /** Put the townsfolk on the roads and, on Jelajah Melaka, the Portuguese patrols on their beats. */
  peopleTheWorld(this: Game, w: World): void {
    this.worldPeople = true;
    const dry = (x: number, z: number) => w.waterLevel(x, z) === null;
    const rs = roads(dry);
    // riders keep to the main roads (the crowd's list gains the lanes between the houses later)
    if (this.def.world === "melaka") this.riders = new Riders(rs.slice(), seeded(this.def.seed + 3));
    if (this.def.world === "melaka")
      for (const d of melakaGuards(rs, dry)) {
        const g = this.makeGuard(d.waypoints, false, this.guards.length);
        g.y = w.ground(g.x, g.z);
        if (this.guards.length % 2 === 0) {
          g.torch = makeTorch(1);
          g.torch.position.set(0.36, 1.2, 0.28); // in the left hand: the right has the halberd
          g.torch.rotation.x = 0.3;
          g.torch.visible = false;
          g.group.add(g.torch);
        }
        g.yaw = yawTo(g, d.waypoints[1 % d.waypoints.length]);
        this.guards.push(g);
      }
    this.fauna = new Fauna(
      {
        places: (x, z, r, names) => w.placesNear(x, z, r, names),
        clear: (x, z, r) => w.clear(x, z, r),
        dry: (x, z) => w.waterLevel(x, z) === null,
        ground: terrainAt,
        swim: (x, z) => w.swimmable(x, z),
        water: (x, z) => w.waterLevel(x, z) ?? 0,
      },
      seeded(this.def.seed + 7),
    );
    this.faunaView = new FaunaView();
    this.scene.add(this.faunaView.root);
    this.crowd = new Crowd(this.def.world === "melaka" ? [...rs, ...roadLinks(dry)] : rs, seeded(this.def.seed));
    // at the prayer hours some of the crowd walk to the masjid or a surau, and others come out of the houses to join them
    this.jemaah = new Jemaah(this.crowd, townOf(w), seeded(this.def.seed + 13));
    // (the imam among them is the ulama)
    this.crowdView = new CrowdView(this.rigs.pendekar ?? null, 0, { woman: this.rigs.perempuan, ulama: this.rigs.ulama });
    this.scene.add(this.crowdView.root);
    this.homes = new Homes();
    this.homeView = new CrowdView(this.rigs.pendekar ?? null, 11, { woman: this.rigs.perempuan, cina: this.rigs.cina, gujerat: this.rigs.gujerat, ulama: this.rigs.ulama, penghulu: this.rigs.penghulu, pandai: this.rigs.pandai });
    this.scene.add(this.homeView.root);
    this.doorView = new DoorView();
    this.scene.add(this.doorView.root);
    // the Sultan's court in the balairung and his household behind it (fewer of them on Low)
    this.court = new Court(this.quality === "low");
    this.courtView = new CrowdView(this.rigs.pendekar ?? null, 23, { woman: this.rigs.perempuan, penghulu: this.rigs.penghulu });
    this.scene.add(this.courtView.root);
    this.peopleTheWater();
  },

  /** Walk the townsfolk; while a fight goes on near the player, the folk round it scatter. */
  stepCrowd(this: Game, dt: number): void {
    const c = this.crowd;
    if (!c) return;
    const p = this.p;
    const w = this.world;
    // lanes between the houses round the player, once every asset is in (so none runs through a house still loading)
    if (w?.loaded) {
      const lw = { clear: (x: number, z: number, r: number) => w.clear(x, z, r), dry: (x: number, z: number) => w.waterLevel(x, z) === null, ground: terrainAt };
      const cx = Math.floor(p.x / LANE.cell);
      const cz = Math.floor(p.z / LANE.cell);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const key = (cx + i + 1000) * 4000 + (cz + j + 1000);
          if (this.laneCells.has(key)) continue;
          this.laneCells.add(key);
          const mx = (cx + i + 0.5) * LANE.cell;
          const mz = (cz + j + 0.5) * LANE.cell;
          const town = Math.hypot(mx - FOLK_TOWN.x, mz - FOLK_TOWN.z) < FOLK_TOWN.r + FOLK_TOWN.fade / 2;
          if (town || Math.hypot(mx - PASAR.x, mz - PASAR.z) < LANE.cell || w.placesNear(mx, mz, LANE.cell * 0.6, HOUSE_NAMES).length >= 3) c.addRoads(lanesIn(cx + i, cz + j, lw, seeded(key)));
        }
    }
    const d = Math.hypot(p.x - FOLK_TOWN.x, p.z - FOLK_TOWN.z);
    const k = clamp((d - FOLK_TOWN.r) / FOLK_TOWN.fade, 0, 1);
    this.village.t -= dt;
    if (w && this.village.t <= 0) {
      this.village.t = 1;
      this.village.n = w.placesNear(p.x, p.z, 120, HOUSE_NAMES).length;
    }
    const town = Math.round(FOLK_MANY + (FOLK_FEW - FOLK_MANY) * k);
    // the Pasar by day: a market crowd
    const market = this.def.world === "melaka" && dayPart(dayFraction(this.dayT)) === "day" && Math.hypot(p.x - PASAR.x, p.z - PASAR.z) < PASAR_R ? FOLK_MARKET : 0;
    const want = Math.max(town, market, Math.min(FOLK_VILLAGE, FOLK_FEW + Math.round(this.village.n * 0.8)));
    // (at prayer the streets thin of themselves: the folk walk off to the halls, jemaah.ts)
    c.update(dt, p, want, terrainAt);
    this.scareT -= dt;
    if (this.scareT <= 0) {
      this.scareT = 0.5;
      if (this.guards.some((g) => !g.dead && g.brain.state === "alert" && dist2D(g, p) < 30)) c.scare(p, 14);
    }
    this.stepRiders(dt);
    this.stepBoatmen(dt);
    this.stepStreet(dt);
  },

  /** The riders on the roads: kept round the player, giving way to whoever is on the road ahead. */
  stepRiders(this: Game, dt: number): void {
    const rd = this.riders;
    if (!rd) return;
    const p = this.p;
    const night = dayPart(dayFraction(this.dayT)) === "night";
    const block: Vec2[] = this.mounted ? [] : [p];
    if (this.horse) block.push(this.horse);
    for (const q of this.crowd?.live ?? []) if (Math.abs(q.x - p.x) < 200 && Math.abs(q.z - p.z) < 200) block.push(q);
    for (const g of this.guards) if (!g.dead && dist2D(g, p) < 200) block.push(g);
    rd.update(dt, p, night ? RIDERS.night : RIDERS.max, block);
    const live = new Set(rd.list.map((r) => r.id));
    for (const [id, v] of this.riderViews)
      if (!live.has(id)) {
        dropRiderView(v);
        this.riderViews.delete(id);
      }
    for (const r of rd.list) {
      let v = this.riderViews.get(r.id);
      if (!v) {
        v = makeRiderView(r.look, this.rigs.penunggang);
        this.level.root.add(v.group);
        this.riderViews.set(r.id, v);
      }
      v.group.position.set(r.x, terrainAt(r.x, r.z), r.z);
      v.group.rotation.y = r.yaw;
      v.rig.update(dt, r.speed, HORSE.walk, HORSE.gallop, { ridden: true });
      v.seat?.update(dt, v.rig);
    }
  },

  /** a rider slow enough, near enough, to pull down from the saddle */
  nearRider(this: Game): Rider | null {
    const p = this.p;
    if (!this.riders || this.mounted || this.carrying || !p.grounded || this.swim) return null;
    let best: Rider | null = null;
    for (const r of this.riders.list) if (r.speed < RIDERS.slow && dist2D(r, p) < RIDERS.reach && (!best || dist2D(r, p) < dist2D(best, p))) best = r;
    return best;
  },

  /**
   * E by a stopped rider: pull them down and take the horse. They run off shouting: the folk near scatter and the
   * guards within earshot come; one close by sees it for what it is.
   */
  pullRider(this: Game, r: Rider): void {
    const rd = this.riders;
    if (!rd) return;
    rd.remove(r);
    const v = this.riderViews.get(r.id);
    if (v) dropRiderView(v);
    this.riderViews.delete(r.id);
    const group = new THREE.Group();
    this.level.root.add(group);
    const y = terrainAt(r.x, r.z);
    const h: Horse = { group, x: r.x, y, z: r.z, yaw: r.yaw, speed: 0, home: { x: r.x, z: r.z, yaw: r.yaw }, rig: null, kind: "kuda", spec: HORSE };
    this.dressHorse(h);
    this.horses.push(h);
    this.mountHorse(h);
    const p = this.p;
    this.crowd?.scare(p, RIDERS.scare);
    for (const g of this.guards) {
      if (g.dead || g.stun > 0) continue;
      const d = dist2D(g, p);
      if (d < 12 && g.brain.state !== "alert") {
        g.brain = forceAlert();
        g.meter = 1;
        this.run.alerts++;
        this.playCue?.("alarm", guardVolume(d));
        g.lastKnown = { x: p.x, z: p.z };
      } else if (d < RIDERS.hear) this.hear(g, p);
    }
    this.toast(hudMsg("play.toast.horseTaken"));
  },

  /** The houses round the player: their doors, the families in them, and a palang being forced. */
  stepHomes(this: Game, dt: number): void {
    const w = this.world;
    const hm = this.homes;
    if (!w || !hm) return;
    const p = this.p;
    if (!this.homesAt || Math.hypot(p.x - this.homesAt.x, p.z - this.homesAt.z) > 3 || this.homesAt.v !== w.version) {
      this.homesAt = { x: p.x, z: p.z, v: w.version };
      if (hm.setHouses(w.housesNear(p.x, p.z, HOMES.near, HOUSE_NAMES))) this.worldAt = null; // gather the colliders again, doors and all
    }
    this.stepKenalan();
    const others: Vec2[] = [];
    // (those walking somewhere on purpose, home from the masjid or out to it, are let in and out at their own doors)
    const kin: Person[] = [];
    for (const g of this.guards) if (!g.dead && dist2D(g, p) < HOMES.near + 5) others.push(g);
    for (const q of this.crowd?.live ?? [])
      if (Math.hypot(q.x - p.x, q.z - p.z) < HOMES.near + 5) {
        others.push(q);
        if (q.busy) kin.push(q);
      }
    const ev = hm.update(dt, dayFraction(this.dayT), p, this.crouched, others, kin);
    if (ev.shout) {
      this.toast(hudMsg("play.toast.homeShout"));
      this.crowd?.scare(ev.shout, 16);
      for (const g of this.guards) if (!g.dead && dist2D(g, ev.shout) < 40) this.hear(g, p);
    }
    this.stepForce(dt);
    this.stepCourt(dt);
  },

  /** The Istana's people: there by the hour, changed over only out of the player's sight (court.ts). */
  stepCourt(this: Game, dt: number): void {
    const w = this.world;
    const c = this.court;
    if (!w || !c) return;
    this.istanaT -= dt;
    if (!this.istanaAt && this.istanaT <= 0) {
      this.istanaT = 1;
      this.istanaAt = w.housesNear(ISTANA.x, ISTANA.z, 80, new Set([ISTANA.asset]))[0] ?? null;
    }
    c.update(this.istanaAt, dayFraction(this.dayT), this.p);
  },
};

export type TownsfolkSystem = typeof townsfolk;
