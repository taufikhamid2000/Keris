// Animals, and who saw what was done to them.
import * as THREE from "three";
import { PLAYER_R, pushOut } from "../body";
import { World } from "../world";
import { HOMES } from "../homes";
import { FAUNA, KINDS } from "../fauna";
import { dist2D, yawTo, type Vec2 } from "../logic";
import { KICK } from "../feel";
import { hudMsg } from "../hudMsg";
import { HORSE, GAJAH_RIDE, type Horse, terrainAt, groundHeight } from "./shared";
import type { Game } from "./index";

export const wildlife = {
  /** E held at a barred door, no fight on: start breaking its palang. */
  startForce(this: Game): boolean {
    const d = this.homes?.barredNear(this.p);
    if (!d || this.carrying || !this.p.grounded || this.hostileNear(this.wpn.reach + 0.6)) return false;
    this.forcing = { door: d, t: 0, beat: 0, at: { x: this.p.x, z: this.p.z } };
    return true;
  },

  /** Each heave is loud (the guards near hear it); held long enough the palang snaps and the door is open for good. */
  stepForce(this: Game, dt: number): void {
    const fz = this.forcing;
    if (!fz) return;
    const p = this.p;
    if (!(this.keys.has("KeyE") || this.keys.has("Mouse0")) || Math.hypot(p.x - fz.at.x, p.z - fz.at.z) > 0.8 || !fz.door.barred) {
      this.forcing = null;
      return;
    }
    fz.t += dt;
    fz.beat -= dt;
    p.yaw = yawTo(p, fz.door.mid);
    if (fz.beat <= 0) {
      fz.beat = HOMES.forceBeat;
      for (const g of this.guards) if (!g.dead && dist2D(g, p) < HOMES.forceHear) this.hear(g, p);
    }
    if (fz.t >= HOMES.force) {
      this.homes?.force(fz.door);
      this.forcing = null;
      this.toast(hudMsg("play.toast.forced"));
    }
  },

  /**
   * Horses for the open map: one by the start, and at the Istana's and the Bendahara's gates, each on the nearest
   * clear, dry, level spot to where it is meant to stand.
   */
  worldHorses(this: Game, w: World): void {
    if (this.def.world !== "melaka") return;
    const ist = w.placesNear(-406.7, -366.7, 30, new Set(["istana"]))[0];
    const ben = w.placesNear(-646.7, -100, 60, new Set(["rumah_bendahara", "rumah_bendahara_1511"]))[0];
    const want: (Vec2 & { kind?: "gajah" })[] = [{ x: this.level.start.x + 9, z: this.level.start.z + 5 }];
    if (ist) want.push({ x: ist.x + 40, z: ist.z + 22 }, { x: ist.x - 38, z: ist.z + 26, kind: "gajah" }); // the Sultan's riding elephant, saddled by the Istana
    if (ben) want.push({ x: ben.x + 18, z: ben.z - 14 }, { x: ben.x + 21, z: ben.z - 11 });
    for (const at of want) {
      const big = at.kind === "gajah";
      const spot = this.clearSpot(w, at, 40, big ? 3.5 : 2, big ? 2.5 : 1.5);
      if (!spot) continue;
      const group = new THREE.Group();
      this.level.root.add(group);
      const yaw = Math.atan2(at.x - spot.x, at.z - spot.z) || 0.6;
      const h: Horse = { group, x: spot.x, y: terrainAt(spot.x, spot.z), z: spot.z, yaw, speed: 0, home: { x: spot.x, z: spot.z, yaw }, rig: null, kind: big ? "gajah" : "kuda", spec: big ? GAJAH_RIDE : HORSE };
      this.dressHorse(h);
      this.horses.push(h);
      if (!this.myHorse && !big) this.myHorse = h;
    }
  },

  /** An animal's bite or charge: like a guard's blow, a heart lost and a knock back, unless the player rolls. */
  animalHit(this: Game, by: "buaya" | "gajah", from: Vec2): void {
    if (this.roll || this.hurtT < 0.6) return;
    const p = this.p;
    this.hp = Math.max(0, this.hp - 1);
    this.playCue?.("hurt");
    this.feel.kick(KICK.hurt);
    this.hurtT = 0;
    this.hurtAnimT = 0.4;
    this.playerKick = "hit";
    this.rest = null;
    const d = dist2D(from, p) || 1;
    const k = by === "gajah" ? 2.5 : 0.8;
    const kx = p.x + ((p.x - from.x) / d) * k;
    const kz = p.z + ((p.z - from.z) / d) * k;
    if (by === "buaya" || !this.wet(kx, kz)) {
      p.x = kx;
      p.z = kz;
      pushOut(p, PLAYER_R, this.solid, p.y);
    }
    this.toast(hudMsg(by === "buaya" ? "play.toast.buaya" : "play.toast.gajah"));
  },

  /** The animals: hens scattered by a running player squawk, and the guards near them come to look. */
  stepFauna(this: Game, dt: number): void {
    if (!this.fauna) return;
    const p = this.p;
    // idle horses stand on the open map's ground (they were laid before it loaded, or stepped off by a rider)
    for (const h of this.horses) if (h !== this.horse && h !== this.called?.h) h.y = groundHeight(h.x, h.z, terrainAt(h.x, h.z) + 0.5, this.solid);
    this.squawkT = Math.max(0, this.squawkT - dt);
    const ev = this.fauna.update(dt, p, p.running && p.moving, !!this.swim);
    for (const hit of ev.hits) this.animalHit(hit.by, hit);
    // elephants and buffalo are solid: the player is pushed off them
    if (!this.horse)
      for (const a of this.fauna.animals) {
        const r = KINDS[a.kind].solid;
        if (!r) continue;
        const dx = p.x - a.x;
        const dz = p.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < r + PLAYER_R && d > 1e-3) {
          p.x = a.x + (dx / d) * (r + PLAYER_R);
          p.z = a.z + (dz / d) * (r + PLAYER_R);
        }
      }
    for (const at of ev.squawks) {
      let heard = false;
      for (const g of this.guards)
        if (!g.dead && dist2D(g, at) < FAUNA.squawkRange) {
          this.hear(g, p);
          heard = true;
        }
      if (heard && this.squawkT <= 0) {
        this.squawkT = 20;
        this.toast(hudMsg("play.toast.squawk"));
      }
    }
  },

  /** A killing seen by the townsfolk: they run, and the guards near any of them hear the scream. */
  witness(this: Game, at: Vec2): boolean {
    const seen = this.crowd?.scare(at, 22) ?? [];
    if (!seen.length) return false;
    let heard = false;
    for (const g of this.guards)
      if (!g.dead && seen.some((q) => dist2D(g, q) < 40)) {
        this.hear(g, at);
        heard = true;
      }
    return heard;
  },
};

export type WildlifeSystem = typeof wildlife;
