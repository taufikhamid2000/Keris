// Boats: sampans to paddle (on the district maps and the open map), called to the bank, steered to the marker, and
// the boatmen who paddle the open map's rivers.
import * as THREE from "three";
import { PLAYER_R, pushOut } from "../body";
import { Boatmen, BOATMEN } from "../boatmen";
import { CrowdView, seeded, type Person } from "../folk";
import { clamp, dist2D, wrapAngle, type Box, type Vec2 } from "../logic";
import { inArea } from "../nav";
import { slideAlongBank } from "../shore";
import { hudMsg } from "../hudMsg";
import { BRIDGE } from "../melaka";
import { RouteGrid } from "../route";
import { dayFraction } from "../daycycle";
import { ferryAt, ferryDirection, FERRY_SECONDS, type Stop } from "../travel";
import { dayPart } from "../homes";
import type { World } from "../world";
import { BOAT, BOAT_LAY, CALL_BOAT, type Boat, type BoatKind, type Horse, groundHeight, makeBoatHull } from "./shared";
import { BOAT_SHOP } from "../trade";
import type { Game } from "./index";

/** bow, middle and stern are this far apart (m), and the hull this wide each side (m) */
const HULL_LEN = 2;
const HULL_HALF = 0.7;
/** boatmen and their passengers are told apart from the townsfolk's houses by this offset in Person.house */
const BOAT_HOUSE = 100000;
/** the water-planner's cell (m): fine enough for the river */
const WATER_CELL = 6;

export const boats = {
  // ------------------------------------------------------------------ boats

  /** Take the level's sampans, and work out which decks they cannot pass under. */
  takeBoats(this: Game): void {
    this.boats = this.level.boats.map((b) => ({ ...b, speed: 0, home: { x: b.x, z: b.z, yaw: b.yaw } }));
    this.boat = null;
    for (const b of this.boats) this.dressBoat(b);
    const { water, decks } = this.level.bounds;
    const spans = (d: (typeof decks)[number]) =>
      water.some((w) => (d.minZ <= w.minZ && d.maxZ >= w.maxZ) || (d.minX <= w.minX && d.maxX >= w.maxX));
    this.boatBlockers = decks.filter((d) => !spans(d));
  },

  /** Bow, middle and stern on open water, clear of the banks, jetties and the map edge. */
  boatFits(this: Game, x: number, z: number, yaw: number): boolean {
    if (this.world) return this.worldFits(x, z, yaw, true);
    const b = this.level.bounds;
    for (const t of [-HULL_LEN, 0, HULL_LEN]) {
      const px = x + Math.sin(yaw) * t;
      const pz = z + Math.cos(yaw) * t;
      if (px < b.minX + 0.8 || px > b.maxX - 0.8) return false;
      if (!b.water.some((w) => inArea(w, px, pz, -0.7))) return false;
      if (this.boatBlockers.some((d) => inArea(d, px, pz, 0.8))) return false;
    }
    return true;
  },

  /**
   * The open map: a sampan floats where bow, middle and stern, and the water a hull's width either side of them, are
   * deep enough to swim; with `solid`, also clear of jetties, hulls and bridge piers standing in the water (a bridge
   * deck up out of reach is passed under).
   */
  worldFits(this: Game, x: number, z: number, yaw: number, solid: boolean): boolean {
    const w = this.world;
    if (!w) return false;
    const rx = Math.cos(yaw) * HULL_HALF;
    const rz = -Math.sin(yaw) * HULL_HALF;
    for (const t of [-HULL_LEN, 0, HULL_LEN]) {
      const px = x + Math.sin(yaw) * t;
      const pz = z + Math.cos(yaw) * t;
      if (!w.swimmable(px, pz) || !w.swimmable(px + rx, pz + rz) || !w.swimmable(px - rx, pz - rz)) return false;
      if (solid && this.waterBoxes().some((c) => px > c.minX - 0.8 && px < c.maxX + 0.8 && pz > c.minZ - 0.8 && pz < c.maxZ + 0.8)) return false;
    }
    return true;
  },

  /** The solid things standing in the water round the player (kept a second): what a sampan has to go round. */
  waterBoxes(this: Game): Box[] {
    const w = this.world;
    const c = this.boatBoxes;
    if (c && this.time - c.at < 1) return c.list;
    const list: Box[] = [];
    if (w)
      for (const b of this.level.colliders) {
        if (b.ramp) continue;
        const wl = w.waterLevel((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
        if (wl !== null && b.minY < wl + 1.2 && b.maxY > wl - 0.3) list.push(b);
      }
    this.boatBoxes = { at: this.time, list };
    return list;
  },

  /** the sampan moves on by its own speed and heading, round what is in the way; a hard stop slows it */
  glide(this: Game, b: Boat, dt: number): void {
    const nx = b.x + Math.sin(b.yaw) * b.speed * dt;
    const nz = b.z + Math.cos(b.yaw) * b.speed * dt;
    if (this.boatFits(nx, nz, b.yaw)) {
      b.x = nx;
      b.z = nz;
    } else {
      const slide = slideAlongBank(b, { x: nx, z: nz }, (x, z) => this.boatFits(x, z, b.yaw));
      if (slide) Object.assign(b, slide);
      else b.speed *= 0.3;
    }
  },

  /** The stick or WASD points where to go (camera-relative, like walking); the sampan turns toward it and paddles on. */
  paddle(this: Game, dt: number, fwd: number, str: number, len: number, sprint: boolean): void {
    const b = this.boat!;
    const p = this.p;
    if (len > 0 && this.autoRide) this.autoRide = null;
    const auto = this.autoRide ? this.autoSteerBoat(b, dt) : null;
    if (auto) {
      const diff = wrapAngle(auto.yaw - b.yaw);
      b.yaw += clamp(diff, -BOAT.turn * dt, BOAT.turn * dt);
      b.speed += clamp(auto.speed * Math.max(0.15, Math.cos(diff)) - b.speed, -BOAT.accel * dt, BOAT.accel * dt);
    } else if (len > 0) {
      const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
      const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
      const diff = wrapAngle(Math.atan2(mx, mz) - b.yaw);
      b.yaw += clamp(diff, -BOAT.turn * dt, BOAT.turn * dt);
      // slow while turning hard, so a sharp turn pivots instead of sweeping wide
      const want = (sprint ? BOAT.fast : BOAT.speed) * Math.max(0.15, Math.cos(diff));
      b.speed += clamp(want - b.speed, -BOAT.accel * dt, BOAT.accel * dt);
    } else b.speed += clamp(-b.speed, -BOAT.drag * dt, BOAT.drag * dt);
    this.glide(b, dt);
    Object.assign(p, { x: b.x, y: this.waterY(b.x, b.z) + BOAT.seatY, z: b.z, vy: 0, grounded: true, yaw: b.yaw, moving: Math.abs(b.speed) > 0.3 });
  },

  nearBoat(this: Game): Boat | null {
    const p = this.p;
    if (this.carrying || !p.grounded) return null;
    let best: Boat | null = null;
    // on the district maps the water is y = 0; on the open map, a bank or a deck is within a step or two of it
    for (const b of this.boats) if (dist2D(b, p) < BOAT.board && p.y - this.waterY(b.x, b.z) < 1.2 + (this.world ? 0.8 : 0) && (!best || dist2D(b, p) < dist2D(best, p))) best = b;
    return best;
  },

  board(this: Game, b: Boat): void {
    this.swim = null;
    this.boat = b;
    this.myBoat = b;
    this.lastMount = "boat";
    this.boatCalled = null;
    b.speed = 0;
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    this.toast(hudMsg("play.toast.sampanIn"));
    if (this.world && this.dest) this.route = this.planRoute(this.p, this.dest);
  },

  /** A dry spot beside the boat to step out onto (bank or deck), or null when the boat is out in the stream. */
  shoreSpot(this: Game): { x: number; y: number; z: number } | null {
    const b = this.boat;
    if (!b) return null;
    return this.world ? this.stepOffSpot(b, this.waterY(b.x, b.z), 0, BOAT_LAY.bank / 3) : this.stepOffSpot(b, 0);
  },

  /**
   * A clear dry spot beside something the player sits on (a sampan, a horse), near ground level `groundY` and no more
   * than `rise` m above it.
   */
  stepOffSpot(this: Game, b: { x: number; z: number; yaw: number }, groundY: number, wide = 0, rise = 0.45): { x: number; y: number; z: number } | null {
    const C = this.solid;
    const B = this.level.bounds;
    const fx = Math.sin(b.yaw);
    const fz = Math.cos(b.yaw);
    const cands: [number, number][] = [];
    for (const d of [1.4, 2.0, 2.6]) for (const t of [0, -1, 1]) for (const s of [-1, 1]) cands.push([s * (d + wide), t]);
    for (const t of [3, -3]) cands.push([0, t * (1 + wide)]);
    for (const [side, along] of cands) {
      const x = b.x + fz * side + fx * along;
      const z = b.z - fx * side + fz * along;
      if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ || this.wet(x, z)) continue;
      const y = groundHeight(x, z, groundY + 0.55 + rise, C);
      if (y > groundY + rise) continue;
      const q = { x, z };
      pushOut(q, PLAYER_R, C, y);
      if (Math.hypot(q.x - x, q.z - z) > 0.01) continue;
      return { x, y, z };
    }
    return null;
  },

  goAshore(this: Game): void {
    const s = this.shoreSpot();
    if (!s) {
      this.toast(hudMsg("play.toast.sampanFar"));
      return;
    }
    const b = this.boat!;
    b.speed = 0;
    this.boat = null;
    this.autoRide = null;
    Object.assign(this.p, { ...s, vy: 0, grounded: true, moving: false });
    if (this.world && this.dest) this.route = this.planRoute(this.p, this.dest);
  },

  dressBoat(this: Game, b: Boat): void {
    // the loaded model is the plain sampan; the fisherman's, the ferry and the prahu are built (makeBoatHull)
    if (!this.boatModel || (b.kind && b.kind !== "sampan")) return;
    b.group.clear();
    const c = this.boatModel.clone();
    c.position.y = BOAT.modelY;
    b.group.add(c);
  },

  // ------------------------------------------------------------------ the open map's sampans

  /**
   * Moor the open map's sampans: spots on the water a few metres off a bank, parallel to it, nearest the start first
   * (with some chance in it), spaced out. Laid once the terrain is in.
   */
  worldBoats(this: Game, w: World): void {
    const rand = seeded(this.def.seed + 11);
    const S = this.def.start;
    const found: { x: number; z: number; yaw: number; score: number }[] = [];
    const R = BOAT_LAY.reach;
    for (let dx = -R; dx <= R; dx += BOAT_LAY.step)
      for (let dz = -R; dz <= R; dz += BOAT_LAY.step) {
        const x = S.x + dx;
        const z = S.z + dz;
        if (!w.swimmable(x, z) || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 30) continue;
        // a dry bank a few metres off, some way round: the sampan lies along it
        let a = -1;
        for (let k = 0; k < 8 && a < 0; k++) if (w.waterLevel(x + Math.sin((k * Math.PI) / 4) * BOAT_LAY.bank, z + Math.cos((k * Math.PI) / 4) * BOAT_LAY.bank) === null) a = (k * Math.PI) / 4;
        if (a < 0) continue;
        const yaw = a + Math.PI / 2;
        if (!this.worldFits(x, z, yaw, false)) continue;
        found.push({ x, z, yaw, score: Math.hypot(dx, dz) + rand() * 500 });
      }
    found.sort((p, q) => p.score - q.score);
    const chosen: typeof found = [];
    for (const f of found) {
      if (chosen.length >= BOAT_LAY.count) break;
      if (chosen.every((c) => Math.hypot(c.x - f.x, c.z - f.z) > BOAT_LAY.apart)) chosen.push(f);
    }
    // moored: mostly plain sampans and fishermen's, some ferries, a merchant's prahu now and then
    const mix: BoatKind[] = ["sampan", "sampan", "nelayan", "nelayan", "tambang", "saudagar"];
    chosen.forEach((c, i) => {
      const kind = mix[Math.floor(rand() * mix.length)];
      const group = new THREE.Group();
      group.add(makeBoatHull(kind, i * 31 + 5));
      this.level.root.add(group);
      const b: Boat = { group, world: true, kind, x: c.x, z: c.z, yaw: c.yaw, speed: 0, home: { x: c.x, z: c.z, yaw: c.yaw } };
      this.boats.push(b);
      this.dressBoat(b);
    });
  },

  // ------------------------------------------------------------------ calling the sampan (H)

  /** your sampan is there to be called (the open map, on foot, not already beside you) */
  canCallBoat(this: Game): boolean {
    const b = this.myBoat;
    return !!b && !!this.world && !this.horse && !this.boat && !this.swim && !this.boatCalled && dist2D(b, this.p) > BOAT.board + 1.5;
  },

  /** H: whistle for whichever you rode last (the horse, or the sampan), the other if that one is not there to call */
  callMount(this: Game): void {
    const boat = this.canCallBoat();
    if (boat && (!this.canCall() || this.lastMount === "boat")) this.callBoat();
    else this.callHorse();
  },

  /**
   * The nearest water the sampan can lie on, to the player (within CALL_BOAT.reach), then the sampan comes to it: from
   * where it is, or, when it is far, from a spot of water set down out of the way.
   */
  callBoat(this: Game): void {
    const b = this.myBoat;
    const w = this.world;
    const p = this.p;
    if (!b || !w || this.boat || this.horse || this.swim) return;
    const to = this.pickupSpot();
    if (!to) {
      this.toast(hudMsg("play.toast.boatNoWater"));
      return;
    }
    if (dist2D(b, p) > CALL_BOAT.far) {
      // out of sight: set down on the water CALL_BOAT.lead m off the pick-up spot, if there is room
      let at: { x: number; z: number } | null = null;
      for (let d = CALL_BOAT.lead; d > 8 && !at; d -= 8)
        for (let k = 0; k < 12 && !at; k++) {
          const a = k * 0.5236;
          const x = to.x + Math.sin(a) * d;
          const z = to.z + Math.cos(a) * d;
          if (this.worldFits(x, z, Math.atan2(to.x - x, to.z - z), true)) at = { x, z };
        }
      at = at ?? { x: to.x, z: to.z };
      b.x = at.x;
      b.z = at.z;
      b.yaw = Math.atan2(to.x - at.x, to.z - at.z);
    }
    b.speed = 0;
    this.boatCalled = { b, to, t: 0, still: 0, re: 0 };
    this.toast(hudMsg("play.toast.boatCall"));
  },

  /** the spot of water nearest the player a sampan can lie on, and its heading, or null */
  pickupSpot(this: Game): { x: number; z: number; yaw: number } | null {
    const p = this.p;
    for (let d = 2; d <= CALL_BOAT.reach; d += 2)
      for (let k = 0; k < 16; k++) {
        const a = k * (Math.PI / 8) + d * 0.3;
        const x = p.x + Math.sin(a) * d;
        const z = p.z + Math.cos(a) * d;
        // along the bank: the way that keeps all of it on water, nearest the player's own heading
        for (const yaw of [p.yaw, p.yaw + Math.PI / 2, p.yaw - Math.PI / 2, p.yaw + Math.PI]) if (this.worldFits(x, z, yaw, true)) return { x, z, yaw };
      }
    return null;
  },

  /** The called sampan paddles to the spot beside the player and stops; stuck or slow, it is simply there. */
  stepBoatCalled(this: Game, dt: number): void {
    const c = this.boatCalled;
    if (!c) return;
    const b = c.b;
    const p = this.p;
    if (!this.world || this.boat || this.horse) {
      this.boatCalled = null;
      return;
    }
    c.t += dt;
    // the player has moved on: the spot is picked again
    c.re += dt;
    if (c.re > CALL_BOAT.retarget && dist2D(c.to, p) > 6) {
      c.re = 0;
      const to = this.pickupSpot();
      if (to) c.to = to;
    }
    const d = dist2D(b, c.to);
    if (d <= CALL_BOAT.stop) {
      b.speed = 0;
      this.boatCalled = null;
      this.toast(hudMsg("play.toast.boatCame"));
      return;
    }
    const want = Math.atan2(c.to.x - b.x, c.to.z - b.z);
    const diff = wrapAngle(want - b.yaw);
    b.yaw += clamp(diff, -BOAT.turn * 1.5 * dt, BOAT.turn * 1.5 * dt);
    const target = Math.min(BOAT.fast, d * 0.6 + 0.8) * Math.max(0.15, Math.cos(diff));
    b.speed += clamp(target - b.speed, -BOAT.accel * dt, BOAT.accel * dt);
    const was = { x: b.x, z: b.z };
    this.glide(b, dt);
    c.still = Math.hypot(b.x - was.x, b.z - was.z) < b.speed * dt * 0.3 + 0.001 ? c.still + dt : 0;
    if (c.still > CALL_BOAT.stuck || c.t > CALL_BOAT.give) {
      // a bank or a bend in the way: it finds its own way round, out of sight, and is simply there
      Object.assign(b, { x: c.to.x, z: c.to.z, yaw: c.to.yaw, speed: 0 });
      this.boatCalled = null;
      this.toast(hudMsg("play.toast.boatCame"));
    }
  },

  // ------------------------------------------------------------------ steering to the marker (G)

  /** A water route (the open map): cells of deep water, not under a hull or jetty, but under the town bridge. */
  planWaterRoute(this: Game, from: Vec2, to: Vec2): Vec2[] | null {
    const w = this.world;
    if (!w) return null;
    if (!this.waterGrid || (!this.waterFull && w.loaded)) {
      this.waterFull = w.loaded;
      const half = 4000;
      const fp = w.footprint(WATER_CELL, half);
      const n = Math.ceil((2 * half) / WATER_CELL);
      const S = 2.4;
      this.waterGrid = new RouteGrid(
        {
          passable: (x, z) => {
            if (!w.swimmable(x, z) || !w.swimmable(x + S, z) || !w.swimmable(x - S, z) || !w.swimmable(x, z + S) || !w.swimmable(x, z - S)) return false;
            const i = Math.floor((x + half) / WATER_CELL);
            const j = Math.floor((z + half) / WATER_CELL);
            // a building, hull or jetty is in the way, unless it is the town bridge (a sampan goes under it)
            return !fp[j * n + i] || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 24;
          },
        },
        [],
        WATER_CELL,
        half,
      );
    }
    return this.waterGrid.plan(from, to);
  },

  /** The sampan steers itself along the water route: keeps to the straights fast, eases round bends, stops at the end. */
  autoSteerBoat(this: Game, b: Boat, dt: number): { yaw: number; speed: number } | null {
    const r = this.route;
    const a = this.autoRide!;
    if (!r || !this.dest) {
      this.autoRide = null;
      return null;
    }
    while (a.i < r.length - 1 && Math.hypot(r[a.i].x - b.x, r[a.i].z - b.z) < 6) a.i++;
    const to = r[a.i];
    const left = Math.hypot(this.dest.x - b.x, this.dest.z - b.z);
    if (a.i >= r.length - 1 && Math.hypot(to.x - b.x, to.z - b.z) < 4) {
      this.autoRide = null;
      this.toast(hudMsg(left < 15 ? "play.toast.autoArrived" : "play.toast.autoPaddleNear"));
      return null;
    }
    const yaw = Math.atan2(to.x - b.x, to.z - b.z);
    const bend = Math.abs(wrapAngle(yaw - b.yaw));
    const speed = bend > 0.6 || left < 20 ? BOAT.speed : BOAT.fast;
    a.slow = b.speed < 0.5 ? a.slow + dt : 0;
    if (a.slow > 2.5) {
      a.slow = 0;
      a.replans++;
      this.route = a.replans > 3 ? null : this.planWaterRoute(b, this.dest);
      a.i = 1;
      if (!this.route) {
        this.autoRide = null;
        this.toast(hudMsg("play.toast.autoPaddleStuck"));
        return null;
      }
    }
    return { yaw, speed };
  },

  // ------------------------------------------------------------------ boatmen

  /** The open map's boatmen: kept round the player on open water, at their own sampans. */
  peopleTheWater(this: Game): void {
    this.boatmen = new Boatmen((x, z, yaw) => this.worldFits(x, z, yaw, true), seeded(this.def.seed + 13));
    this.boatView = new CrowdView(this.rigs.pendekar ?? null, 41, { woman: this.rigs.perempuan });
    this.scene.add(this.boatView.root);
  },

  /** The boatmen on the water: kept round the player, giving way to any sampan or swimmer ahead. */
  stepBoatmen(this: Game, dt: number): void {
    const bm = this.boatmen;
    if (!bm) return;
    const p = this.p;
    const night = dayPart(dayFraction(this.dayT)) === "night";
    const block: Vec2[] = [];
    if (this.boat || this.swim) block.push(p);
    for (const b of this.boats) if (b !== this.boat && Math.abs(b.x - p.x) < 220 && Math.abs(b.z - p.z) < 220) block.push(b);
    bm.update(dt, p, night ? BOATMEN.night : BOATMEN.max, block);
    const live = new Set(bm.list.map((m) => m.id));
    for (const [id, g] of this.boatmenGroups)
      if (!live.has(id)) {
        g.removeFromParent();
        this.boatmenGroups.delete(id);
      }
    // each boatman at his oar, and the ferry's passenger beside him; the one being talked to lies still
    const people: Person[] = [];
    const talking = this.chat?.who;
    const seat = (m: (typeof bm.list)[number], along: number, key: number, asset?: string): Person => {
      const q = this.boatPool.get(key) ?? { road: 0, s: 0, dir: 1, side: 0, speed: 0, x: 0, y: 0, z: 0, yaw: 0, idle: 0, fear: 0, from: null, cower: false, pace: 0, pose: "sit" as const };
      this.boatPool.set(key, q);
      q.x = m.x + Math.sin(m.yaw) * along;
      q.z = m.z + Math.cos(m.yaw) * along;
      q.y = this.waterY(m.x, m.z) + BOAT.seatY;
      q.yaw = m.yaw;
      q.house = BOAT_HOUSE + key;
      q.asset = asset;
      if (talking === q) m.hold = 1.5;
      return q;
    };
    for (const m of bm.list) {
      let g = this.boatmenGroups.get(m.id);
      if (!g) {
        g = new THREE.Group();
        g.add(makeBoatHull(m.kind, m.id));
        this.level.root.add(g);
        this.boatmenGroups.set(m.id, g);
      }
      const wy = this.waterY(m.x, m.z);
      g.position.set(m.x, wy + Math.sin(this.time * 1.4 + m.id) * 0.03, m.z);
      g.rotation.set(0, m.yaw, Math.sin(this.time * 1.1 + m.id * 2) * 0.035);
      people.push(seat(m, m.kind === "saudagar" ? 0.4 : -0.5, m.id * 2, BOAT_SHOP[m.kind]));
      if (m.kind === "tambang") people.push(seat(m, 0.7, m.id * 2 + 1));
    }
    this.boatPeople = people;
  },
};

export type BoatsSystem = typeof boats;

// The passenger ride uses the same hull, seating and boatman figures as the river traffic.
export class FerryRide implements Boat {
  readonly kind = "tambang";
  readonly group = makeBoatHull(this.kind, 41);
  readonly home: Boat["home"];
  readonly man: Person = { road: 0, s: 0, dir: 1, side: 0, speed: 0, x: 0, y: 0, z: 0, yaw: 0, idle: 0, fear: 0, from: null, cower: false, pace: 0, pose: "sit" };
  private readonly oar = new THREE.Group();
  private readonly wake: THREE.Mesh;
  x = 0;
  z = 0;
  yaw = 0;
  speed = 0;
  t = 0;

  constructor(
    readonly stop: Stop, readonly landing: Vec2, readonly horse: Horse | null,
    readonly fare: number, readonly hours: number, readonly dir = ferryDirection(stop.at),
  ) {
    this.home = ferryAt(0, dir);
    const wood = new THREE.MeshStandardMaterial({ color: 0x885630, roughness: 0.88 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 5), wood);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.16), wood.clone());
    shaft.position.y = -0.35;
    blade.position.y = -1.18;
    this.oar.add(shaft, blade);
    this.oar.position.set(0.34, 0.91, -1.12);
    this.oar.rotation.z = 0.46;
    this.group.add(this.oar);

    // Two narrow ribbons of foam trailing the sides. One draw, no particle pool.
    const foam = new THREE.BufferGeometry();
    const vertices = [];
    for (const s of [-1, 1]) {
      vertices.push(0.57 * s, 0, 0.9, 0.7 * s, 0, -0.6, 0.8 * s, 0, -0.6,
        0.7 * s, 0, -0.6, 0.8 * s, 0, -0.6, 1.35 * s, 0, -3.6);
    }
    foam.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    this.wake = new THREE.Mesh(foam, new THREE.MeshBasicMaterial({ color: 0xe3f4e9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    this.wake.position.y = 0.06;
    this.group.add(this.wake);
  }

  pose(game: Game): number {
    const a = ferryAt(this.t, this.dir);
    this.x = a.x;
    this.z = a.z;
    this.yaw = a.yaw;
    const y = game.waterY(a.x, a.z) + Math.sin(this.t * 2) * 0.025;
    const stroke = this.t * 4.2;
    this.group.position.set(a.x, y, a.z);
    this.group.rotation.set(0, a.yaw, 0.018 * Math.sin(stroke));
    this.oar.rotation.x = 0.6 * Math.sin(stroke);
    this.oar.position.y = 1.03 - 0.18 * Math.cos(stroke);
    this.wake.scale.z = 0.5 + 0.65 * this.t / FERRY_SECONDS;
    const fx = Math.sin(a.yaw);
    const fz = Math.cos(a.yaw);
    const p = game.p;
    p.x = a.x + 0.7 * fx;
    p.z = a.z + 0.7 * fz;
    p.y = this.man.y = y + BOAT.seatY;
    p.yaw = this.man.yaw = a.yaw;
    this.man.x = a.x - 1.35 * fx;
    this.man.z = a.z - 1.35 * fz;
    game.camera.position.set(a.eyeX, y + a.eyeY, a.eyeZ);
    game.camera.lookAt(p.x, y + 0.7, p.z);
    return a.fade;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  }
}
