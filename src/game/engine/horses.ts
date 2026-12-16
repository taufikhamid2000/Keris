// Horses and the elephant: riding and calling them.
import * as THREE from "three";
import { steerHorse } from "../riding";
import { buildHorse } from "../horse";
import { PLAYER_R, pushOut } from "../body";
import { World } from "../world";
import { gajahRig } from "../fauna";
import { clamp, dist2D, forceAlert, wrapAngle, type Vec2 } from "../logic";
import { KICK } from "../feel";
import { hudMsg } from "../hudMsg";
import { guardVolume } from "../cueMix";
import { hoofStep } from "../moveSounds";
import { TENAGA, newStamina, stepStamina } from "../stamina";
import { HORSE, TRAMPLE, CALL, type Horse, terrainAt, groundHeight } from "./shared";
import type { Game } from "./index";

export const horses = {
  takeHorses(this: Game): void {
    this.horse = null;
    this.horses = (this.def.horses ?? []).map((d) => {
      const group = new THREE.Group();
      this.level.root.add(group);
      const h: Horse = { group, x: d.x, y: 0, z: d.z, yaw: d.rotY, speed: 0, home: { x: d.x, z: d.z, yaw: d.rotY }, rig: null, kind: "kuda", spec: HORSE };
      this.dressHorse(h);
      return h;
    });
  },

  dressHorse(this: Game, h: Horse): void {
    h.rig?.dispose?.();
    h.group.clear();
    h.rig = h.kind === "gajah" ? gajahRig() : buildHorse();
    h.group.add(h.rig.object);
  },

  /** Like walking, the stick or WASD points where to go; the horse turns toward it, walks, gallops with Shift, or sprints on its stamina. */
  ride(this: Game, dt: number, fwd: number, str: number, len: number, sprint: boolean): void {
    const h = this.horse!;
    const M = h.spec;
    const p = this.p;
    const C = this.solid;
    const B = this.level.bounds;
    if (len > 0 && this.autoRide) this.autoRide = null;
    const auto = this.autoRide ? this.autoSteer(h, dt) : null;
    // the rider's own hand only: a horse finding its own way keeps its wind
    const burst = h.kind === "kuda" && stepStamina((h.tenaga ??= newStamina()), TENAGA.kuda, sprint, sprint && len > 0 && !auto, dt);
    if (auto) {
      const diff = wrapAngle(auto.yaw - h.yaw);
      h.yaw += clamp(diff, -M.turn * dt, M.turn * dt);
      const want = auto.speed * Math.max(0.25, Math.cos(diff));
      h.speed += clamp(want - h.speed, -M.drag * dt, M.accel * dt);
    } else if (h.kind === "kuda") {
      const aim = len > 0 ? this.camYaw - Math.atan2(str, fwd) : null;
      Object.assign(h, steerHorse(h.yaw, h.speed, aim, sprint, burst ? { ...M, gallop: TENAGA.kuda.speed } : M, dt));
    } else if (len > 0) {
      const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
      const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
      const diff = wrapAngle(Math.atan2(mx, mz) - h.yaw);
      h.yaw += clamp(diff, -M.turn * dt, M.turn * dt);
      const want = (sprint ? M.gallop : M.walk) * Math.max(0.2, Math.cos(diff));
      h.speed += clamp(want - h.speed, -M.drag * dt, M.accel * dt);
    } else h.speed += clamp(-h.speed, -M.drag * dt, M.drag * dt);
    const step = h.speed * dt;
    const q = { x: h.x + Math.sin(h.yaw) * step, z: h.z + Math.cos(h.yaw) * step };
    pushOut(q, M.r, C, h.y);
    q.x = clamp(q.x, B.minX, B.maxX);
    q.z = clamp(q.z, B.minZ, B.maxZ);
    if (q.z < B.jettyZ) q.x = clamp(q.x, -B.jettyHalf, B.jettyHalf);
    if (this.wet(q.x, q.z)) {
      // no swimming: slide along the bank
      if (!this.wet(h.x, q.z)) q.x = h.x;
      else if (!this.wet(q.x, h.z)) q.z = h.z;
      else {
        q.x = h.x;
        q.z = h.z;
      }
    }
    // pulling up against a wall
    if (step > 0.01 && Math.hypot(q.x - h.x, q.z - h.z) < step * 0.3) h.speed *= 0.8;
    this.hooves(h, Math.hypot(q.x - h.x, q.z - h.z));
    h.x = q.x;
    h.z = q.z;
    h.y = groundHeight(h.x, h.z, h.y, C);
    Object.assign(p, { x: h.x, y: h.y + M.saddleY, z: h.z, vy: 0, grounded: true, yaw: h.yaw, moving: Math.abs(h.speed) > 0.3 });
    if (h.kind === "gajah") this.trample(h);
  },

  /** A horse's hooves over the ground it has just covered (an elephant goes softly). */
  hooves(this: Game, h: Horse, moved: number, volume = 1): void {
    if (h.kind !== "kuda") return;
    const gallop = h.speed > h.spec.walk + 1;
    const { phase, beat } = hoofStep(this.hoofPhase, moved, gallop);
    this.hoofPhase = phase;
    if (beat) this.playCue?.("hoof", volume * (h.speed > h.spec.gallop + 0.5 ? 1 : gallop ? 0.85 : 0.55));
  },

  /** An elephant in a hurry bowls over the guards in its way: down and dazed, and alert after. */
  trample(this: Game, h: Horse): void {
    if (h.speed < TRAMPLE.speed) return;
    const fx = Math.sin(h.yaw);
    const fz = Math.cos(h.yaw);
    for (const g of this.guards) {
      if (g.dead || g.stun > 0 || Math.abs(g.y - h.y) > 1.5) continue;
      const dx = g.x - h.x;
      const dz = g.z - h.z;
      const along = dx * fx + dz * fz;
      if (along < 0 || along > h.spec.r + TRAMPLE.reach || Math.abs(dx * fz - dz * fx) > h.spec.r + 0.4) continue;
      const side = dx * fz - dz * fx >= 0 ? 1 : -1;
      const nx = g.x + fz * side * TRAMPLE.shove;
      const nz = g.z - fx * side * TRAMPLE.shove;
      if (!this.wet(nx, nz)) {
        g.x = nx;
        g.z = nz;
        pushOut(g, PLAYER_R, this.solid, g.y);
      }
      g.stun = TRAMPLE.stun;
      this.ghaib.onStun(g.id);
      g.atk = null;
      g.animKick = "hit";
      if (g.brain.state !== "alert") {
        g.brain = forceAlert();
        g.meter = 1;
        this.run.alerts++;
        this.playCue?.("alarm");
      }
      g.lastKnown = { x: this.p.x, z: this.p.z };
      this.feel.kick(KICK.strike);
      this.toast(hudMsg("play.toast.trample"));
    }
  },

  /** your horse is there to be called (the open map, on foot, it is not already beside you) */
  canCall(this: Game): boolean {
    const h = this.myHorse;
    return !!h && !!this.world && !this.horse && !this.boat && !this.swim && !this.called && dist2D(h, this.p) > CALL.show;
  },

  /** H: whistle. A horse far off is brought round out of sight first; then it comes at a gallop. */
  callHorse(this: Game): void {
    const h = this.myHorse;
    const w = this.world;
    const p = this.p;
    if (!h || !w || this.horse || this.boat || this.swim) return;
    for (const g of this.guards) if (!g.dead && dist2D(g, p) < CALL.hear) this.hear(g, p);
    if (dist2D(h, p) <= CALL.stop + 1) return;
    if (dist2D(h, p) > CALL.far) {
      // round behind the player (away from where the camera looks), on clear, dry, level ground
      const bx = p.x - Math.sin(this.camYaw) * CALL.lead;
      const bz = p.z - Math.cos(this.camYaw) * CALL.lead;
      const at = this.clearSpot(w, { x: bx, z: bz }, 30) ?? this.clearSpot(w, p, 12);
      if (!at) {
        this.toast(hudMsg("play.toast.horseNoWay"));
        return;
      }
      h.x = at.x;
      h.z = at.z;
      h.y = terrainAt(at.x, at.z);
    }
    h.speed = 0;
    this.called = { h, t: 0, still: 0 };
    this.toast(hudMsg("play.toast.horseCall"));
  },

  /** the nearest clear (room m round), dry, level (over step m) spot to `at` within r: where a horse is laid or set down */
  clearSpot(this: Game, w: World, at: Vec2, r: number, room = 2, step = 1.5): Vec2 | null {
    for (let d = 0; d < r; d += 2)
      for (let k = 0; k < 12; k++) {
        const x = at.x + Math.sin(k * 0.5236) * d;
        const z = at.z + Math.cos(k * 0.5236) * d;
        const g = terrainAt(x, z);
        if (w.waterLevel(x, z) === null && w.clear(x, z, room) && Math.abs(terrainAt(x + step, z) - g) < 0.5 && Math.abs(terrainAt(x, z + step) - g) < 0.5) return { x, z };
      }
    return null;
  },

  /** The called horse comes: a gallop, a walk for the last stretch, and a stop beside the player, facing them. */
  stepCalled(this: Game, dt: number): void {
    const c = this.called;
    if (!c) return;
    const h = c.h;
    const p = this.p;
    const w = this.world;
    if (!w || this.horse) {
      this.called = null;
      return;
    }
    // a horse that was lying gets to its feet first
    if ((h.rig?.down?.() ?? 0) > 0.05) {
      h.speed = 0;
      return;
    }
    c.t += dt;
    const d = dist2D(h, p);
    if (d <= CALL.stop + (h.kind === "gajah" ? 1.5 : 0)) {
      h.speed = 0;
      this.called = null;
      this.toast(hudMsg("play.toast.horseCame"));
      return;
    }
    const want = Math.atan2(p.x - h.x, p.z - h.z);
    const diff = wrapAngle(want - h.yaw);
    h.yaw += clamp(diff, -h.spec.turn * 1.5 * dt, h.spec.turn * 1.5 * dt);
    const target = (d > CALL.slow ? h.spec.gallop : h.spec.walk) * Math.max(0.2, Math.cos(diff));
    h.speed += clamp(target - h.speed, -h.spec.drag * dt, h.spec.accel * dt);
    const step = h.speed * dt;
    const q = { x: h.x + Math.sin(h.yaw) * step, z: h.z + Math.cos(h.yaw) * step };
    pushOut(q, h.spec.r, this.solid, h.y);
    if (this.wet(q.x, q.z)) {
      q.x = h.x;
      q.z = h.z;
    }
    const moved = Math.hypot(q.x - h.x, q.z - h.z);
    c.still = moved < step * 0.3 ? c.still + dt : 0;
    this.hooves(h, moved, guardVolume(d));
    h.x = q.x;
    h.z = q.z;
    h.y = groundHeight(h.x, h.z, terrainAt(h.x, h.z) + 0.5, this.solid);
    if (c.still > CALL.stuck || c.t > CALL.give) {
      // A wall or the river in the way: look for room out of sight near the player.
      const at = this.clearSpot(w, { x: p.x - Math.sin(this.camYaw) * 5, z: p.z - Math.cos(this.camYaw) * 5 }, 10);
      if (at) {
        h.x = at.x;
        h.z = at.z;
        h.y = terrainAt(at.x, at.z);
        h.yaw = Math.atan2(p.x - h.x, p.z - h.z);
      }
      h.speed = 0;
      this.called = null;
      this.toast(hudMsg(at ? "play.toast.horseCame" : "play.toast.horseNoWay"));
    }
  },

  nearHorse(this: Game): Horse | null {
    const p = this.p;
    if (this.carrying || this.mounted || !p.grounded) return null;
    let best: Horse | null = null;
    for (const h of this.horses) if (Math.abs(h.y - p.y) < 0.8 && dist2D(h, p) < h.spec.mount && (!best || dist2D(h, p) < dist2D(best, p))) best = h;
    return best;
  },

  mountHorse(this: Game, h: Horse): void {
    this.horse = h;
    // a horse ridden becomes the one H whistles for; the Sultan's elephant is only borrowed, and never comes to a whistle
    if (h.kind === "kuda") {
      this.myHorse = h;
      this.lastMount = "horse";
    }
    this.called = null;
    h.speed = 0;
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    this.toast(hudMsg(h.kind === "gajah" ? "play.toast.gajahOn" : "play.toast.horseOn"));
  },

  horseSpot(this: Game): { x: number; y: number; z: number; } | null {
    return this.horse ? this.stepOffSpot(this.horse, this.horse.y, this.horse.kind === "gajah" ? 1.0 : 0) : null;
  },

  dismount(this: Game): void {
    const s = this.horseSpot();
    if (!s) {
      this.toast(hudMsg("play.toast.horseNoRoom"));
      return;
    }
    this.horse!.speed = 0;
    this.horse = null;
    this.autoRide = null;
    Object.assign(this.p, { ...s, vy: 0, grounded: true, moving: false });
  },
};

export type HorsesSystem = typeof horses;
