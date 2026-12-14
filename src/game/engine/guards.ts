// Guards: hearing, thinking, patrolling and chasing.
import { missionText } from "../levels";
import { pushOut } from "../body";
import { bodyReaction, canSee, canSeeBody, isBodyHidden, stepBodyMeter, clamp, detectionRate, dist2D, forceAlert, resumePatrol, stepBrain, stepMeter, wrapAngle, yawTo, type Stance, type Vec2 } from "../logic";
import { KICK } from "../feel";
import { guardVolume } from "../cueMix";
import { shadowVision } from "../wayang";
import { climbDuration } from "../nav";
import { hudMsg } from "../hudMsg";
import { TORCH, VIS, FAR_AI, NAV_SPAN, SWIM, type Guard, terrainAt, groundHeight } from "./shared";
import type { Game } from "./index";

export const guards = {
  /**
   * The guards' map reaches out to sea so the ship's crew can patrol its deck; the open sea itself (past the jetty's
   * end) is water, so no one walks on it.
   */
  navBounds(this: Game): { minZ: number; water: import("../level").Area[]; minX: number; maxX: number; maxZ: number; jettyZ: number; jettyHalf: number; decks: import("../level").Area[]; keepOut?: import("../level").Area[]; } {
    const b = this.level.bounds;
    // the open map lays its own grid round the player (worldNavTick); this small one round the start is a stand-in
    if (this.def.world) {
      const s = this.level.start;
      return { ...b, minX: s.x - 20, maxX: s.x + 20, minZ: s.z - 20, maxZ: s.z + 20, water: [] };
    }
    const minZ = b.minZ - SWIM.seaReach;
    return { ...b, minZ, water: [...b.water, { minX: b.minX - 1, maxX: b.maxX + 1, minZ: minZ - 1, maxZ: b.minZ }] };
  },

  // ------------------------------------------------------------------ guards

  hear(this: Game, g: Guard, src: Vec2 & { y?: number }): void {
    if (g.brain.state === "alert") return;
    g.noiseFlag = true;
    g.investigate = { x: src.x, z: src.z };
    g.investigateY = src.y ?? 0;
  },

  updateGuard(this: Game, g: Guard, dt: number, stance: Stance): void {
    if (g.dead) {
      g.fall = Math.min(1, g.fall + dt * 3);
      if (g.carried) {
        g.x = this.p.x;
        g.z = this.p.z;
        g.y = this.p.y + 0.9;
      }
      return;
    }
    const p = this.p;
    if (this.world && g.brain.state === "patrol" && !g.climb && g.stun <= 0 && dist2D(g, p) > FAR_AI) {
      this.farPatrol(g, dt);
      return;
    }

    // gravity: guards that walk off a roof drop to the ground
    if (!g.climb) {
      const gh = groundHeight(g.x, g.z, g.y, this.guardBoxes);
      if (g.y > gh + 0.01) {
        g.vy -= 20 * dt;
        g.y = Math.max(gh, g.y + g.vy * dt);
      } else {
        if (g.vy < -3) g.agent.reset(); // dropped off a roof: the old path is on the wrong layer
        g.y = gh;
        g.vy = 0;
      }
    }

    g.atkCd = Math.max(0, g.atkCd - dt);
    if (g.stagger > 0 || g.flinch > 0) {
      g.stagger = Math.max(0, g.stagger - dt);
      g.flinch = Math.max(0, g.flinch - dt);
      if (g.stagger <= 0) g.parried = false;
      return;
    }
    if (g.stun > 0) {
      g.seesPlayer = false;
      g.atk = null;
      g.stun -= dt;
      g.meter = Math.max(0, g.meter - dt * 0.3);
      if (g.stun <= 0) {
        g.brain = { state: "suspicious", timer: 0 };
        if (!g.noiseFlag) {
          g.investigate = g.lastKnown;
          g.investigateY = g.lastKnownY;
        }
      }
      return;
    }

    // ---- senses
    const alertNow = g.brain.state === "alert";
    const eye = { x: g.x, y: g.y + 1.7, z: g.z };
    const chest = { x: p.x, y: p.y + (stance.crouched ? 0.6 : 1.1), z: p.z };
    // wayang: a shadow on the screen is seen from further and sooner (VIS itself when there is none)
    const vis0 = shadowVision(VIS, this.shade);
    // a guard's own torch: he sees by its light as by day
    const byTorch = !!g.torch?.visible && dist2D(g, p) < TORCH.see;
    const vis = this.sightMul < 1 && !byTorch ? { ...vis0, range: vis0.range * this.sightMul } : vis0;
    const seen = canSee(eye, g.yaw, chest, vis, this.occluding, this.hidden);
    g.seesPlayer = seen;
    if (seen) {
      g.lastKnown = { x: p.x, z: p.z };
      g.lastKnownY = p.y;
      g.meter = alertNow ? 1 : stepMeter(g.meter, true, detectionRate(dist2D(g, p), vis.range, stance) * vis.rate * this.mods.detect * this.clothesMul(byTorch) * this.pantun.detectMul(g) * this.kapitanLight(), dt);
    } else {
      g.meter = stepMeter(g.meter, false, 0, dt, alertNow || g.brain.state === "search" ? 0.1 : 0.25);
    }

    // ---- bodies: a guard whose cone catches a downed guard investigates, then raises the alarm
    const prev = g.brain.state;
    const found = alertNow ? false : this.noticeBodies(g, eye, dt);

    // ---- brain
    g.brain = stepBrain(g.brain, { meter: g.meter, seesPlayer: seen, heardNoise: g.noiseFlag }, dt);
    const noisePoint = g.noiseFlag ? g.investigate : null;
    g.noiseFlag = false;
    const now = g.brain.state;
    if (now !== "alert") g.atk = null;
    if (now !== prev) {
      if (now === "alert" || now === "suspicious") this.playCue?.(now === "alert" ? "alarm" : "notice", guardVolume(dist2D(g, p)));
      // the marker pops when he notices (suspicious or alert) and shrinks away when he gives up
      if (now === "suspicious" || now === "alert" || now === "patrol") g.pop = { t: 0, gain: now !== "patrol" };
      if (now === "alert") this.feel.kick(KICK.spotted);
      if (now === "alert") this.say(g, found ? "body" : "alert");
      else if (now === "suspicious") this.say(g, "suspicious");
      else if (now === "search") this.say(g, "search");
      else if (now === "patrol") this.say(g, "giveup");
      if (now === "alert") {
        this.run.alerts++;
        this.chron.add({ k: "spotted", body: found, target: g.isTarget });
        this.dalang.cue(found ? "body" : "spotted");
        if (this.def.undetected) this.detected = true;
        g.meter = 1;
        if (!g.lastKnown) {
          g.lastKnown = { x: p.x, z: p.z };
          g.lastKnownY = p.y;
        }
        this.toast(found ? hudMsg("play.toast.bodyFound") : g.isTarget ? (missionText(this.lang, this.def, "targetSpotted") ?? hudMsg("play.toast.spotted")) : hudMsg("play.toast.spotted"));
        for (const o of this.guards) {
          if (o !== g && !o.dead && o.stun <= 0 && o.brain.state !== "alert" && dist2D(o, g) < 14) {
            o.brain = forceAlert();
            o.meter = 1;
            o.lastKnown = g.lastKnown;
            o.lastKnownY = g.lastKnownY;
          }
        }
      } else if (now === "patrol") {
        g.meter = 0;
        g.investigate = null;
        g.lastKnown = null;
        g.wp = resumePatrol(g, g.waypoints, g.wp);
        g.wait = 0;
      } else if (now === "suspicious") {
        g.investigate = noisePoint ?? g.lastKnown ?? g.investigate;
        if (!noisePoint && g.lastKnown) g.investigateY = g.lastKnownY;
      }
    }

    // ---- movement per state
    if (g.climb) {
      this.advanceClimb(g, dt);
      return;
    }
    switch (g.brain.state) {
      case "patrol": {
        const w = g.waypoints[g.wp];
        if (g.wait > 0) {
          g.wait -= dt;
          g.yaw += Math.sin(this.time * 1.3 + g.id) * dt * 0.8;
        } else if (this.navMove(g, w, w.y ?? 0, 1.7, dt, 4) < 0.5) {
          g.wp = (g.wp + 1) % g.waypoints.length;
          g.wait = 1.2;
        }
        break;
      }
      case "suspicious": {
        if (seen) {
          g.investigate = g.lastKnown;
          g.investigateY = g.lastKnownY;
          this.turnToward(g, yawTo(g, p), 6, dt);
        } else {
          const pt = g.investigate ?? g.lastKnown;
          if (pt && dist2D(g, pt) > 2) this.navMove(g, pt, g.investigate ? g.investigateY : g.lastKnownY, 1.3, dt, 5);
          else g.yaw += Math.sin(this.time * 2 + g.id) * dt * 1.5;
        }
        break;
      }
      case "alert": {
        if (this.fight(g, dt)) break;
        const pt = g.lastKnown ?? { x: p.x, z: p.z };
        const ptY = g.lastKnown ? g.lastKnownY : p.y;
        if (dist2D(g, pt) > 1.0 || ptY > g.y + 0.6) this.chase(g, pt, ptY, 4.0, dt, 9);
        else this.turnToward(g, yawTo(g, p), 9, dt);
        break;
      }
      case "search": {
        const pt = g.lastKnown;
        if (pt && (dist2D(g, pt) > 1.2 || g.lastKnownY > g.y + 0.6)) this.chase(g, pt, g.lastKnownY, 2.4, dt, 6);
        else g.yaw += 1.4 * dt;
        break;
      }
    }
  },

  /** A guard far from the player on the open map: round his waypoints on the terrain, seeing and hearing nothing. */
  farPatrol(this: Game, g: Guard, dt: number): void {
    g.seesPlayer = false;
    g.atk = null;
    const w = g.waypoints[g.wp];
    if (g.wait > 0) g.wait -= dt;
    else if (this.moveToward(g, w, 1.7, dt, 4) < 0.5) {
      g.wp = (g.wp + 1) % g.waypoints.length;
      g.wait = 1.2;
    }
    g.y = terrainAt(g.x, g.z);
    g.vy = 0;
  },

  /** Pursue a point (possibly on a roof) along the nav graph, climbing links where the path says so. */
  chase(this: Game, g: Guard, pt: Vec2, ptY: number, speed: number, dt: number, turn: number): number {
    return this.navMove(g, pt, ptY, speed, dt, turn);
  },

  /**
   * Walk toward a world point using A* over the nav grid. Falls back to straight-line
   * movement if navigation has nothing to offer. Returns the remaining distance.
   */
  navMove(this: Game, g: Guard, pt: Vec2, ptY: number, speed: number, dt: number, turn: number): number {
    // the open map: the grid round the player (worldNavTick), in heights above navBase; outside it, straight at
    // the point, sliding round walls
    if (this.world) {
      const n = this.worldNav;
      const h = NAV_SPAN / 2 - 1;
      if (!n || Math.abs(g.x - n.x) > h || Math.abs(g.z - n.z) > h) return this.moveToward(g, pt, speed, dt, turn);
      const c = g.agent.update({ x: g.x, y: g.y - this.navBase(g.x, g.z), z: g.z }, { x: pt.x, y: ptY - this.navBase(pt.x, pt.z), z: pt.z }, dt);
      if (c.kind === "walk") {
        this.moveToward(g, c.to, speed, dt, turn);
        return dist2D(g, pt);
      }
      if (c.kind === "climb") {
        const k = c.link.keys[0];
        g.climb = { t: 0, dur: climbDuration(c.link.keys), link: c.link, off: this.navBase(k.x, k.z) };
        g.vy = 0;
        if (c.link.up) g.yaw = c.link.faceYaw;
        return dist2D(g, pt);
      }
      // the grid cannot reach it (up a house's stairs, through a narrow door): the last few metres straight
      if (c.kind === "arrived") return !c.reachable && dist2D(g, pt) < 6 ? this.moveToward(g, pt, speed, dt, turn) : Math.min(dist2D(g, pt), 0.4);
      if (c.kind === "wait") return dist2D(g, pt);
      return this.moveToward(g, pt, speed, dt, turn);
    }
    const cmd = g.agent.update({ x: g.x, y: g.y, z: g.z }, { x: pt.x, y: ptY, z: pt.z }, dt);
    const d = dist2D(g, pt);
    switch (cmd.kind) {
      case "walk":
        this.moveToward(g, cmd.to, speed, dt, turn);
        return d;
      case "climb":
        g.climb = { t: 0, dur: climbDuration(cmd.link.keys), link: cmd.link };
        g.vy = 0;
        if (cmd.link.up) g.yaw = cmd.link.faceYaw;
        return d;
      case "wait":
        return d;
      case "arrived":
        return Math.min(d, 0.4);
      case "fallback":
        return this.moveToward(g, pt, speed, dt, turn);
    }
  },

  /** What the open map's walking grid measures heights from here: the water's surface over deep water, else the ground. */
  navBase(this: Game, x: number, z: number): number {
    const w = this.world;
    if (!w) return 0;
    return w.swimmable(x, z) ? (w.waterLevel(x, z) ?? 0) : terrainAt(x, z);
  },

  /** Look for undiscovered bodies in the cone. Returns true on the frame the guard discovers one. */
  noticeBodies(this: Game, g: Guard, eye: { x: number; y: number; z: number }, dt: number): boolean {
    let seen: Guard | null = null;
    let sd = Infinity;
    for (const b of this.guards) {
      if (!b.dead || b.carried || b.discovered) continue;
      const hidden = isBodyHidden(b, this.level.hides);
      if (!canSeeBody(eye, g.yaw, b, VIS, this.occluding, hidden, b.y)) continue;
      const d = dist2D(g, b);
      if (d < sd) {
        sd = d;
        seen = b;
      }
    }
    g.bodyMeter = stepBodyMeter(g.bodyMeter, !!seen, sd, dt, !!seen && seen !== g.bodyTarget);
    if (seen || !g.bodyMeter) g.bodyTarget = seen;
    // Keep fading progress for the same person, but never update a location out of sight.
    if (!seen) return false;
    const t = seen;
    const r = bodyReaction(g.bodyMeter);
    if (r === "discovered") {
      t.discovered = true;
      g.bodyMeter = 0;
      g.bodyTarget = null;
      g.brain = forceAlert();
      g.lastKnown = { x: t.x, z: t.z };
      g.lastKnownY = t.y;
      return true;
    }
    if (r === "suspicious") {
      g.noiseFlag = true;
      g.investigate = { x: t.x, z: t.z };
      g.investigateY = t.y;
    }
    return false;
  },

  turnToward(this: Game, g: Guard, target: number, rate: number, dt: number): void {
    g.yaw += clamp(wrapAngle(target - g.yaw), -rate * dt, rate * dt);
  },

  /** Turn then walk toward `pt`; returns the remaining distance. */
  moveToward(this: Game, g: Guard, pt: Vec2, speed: number, dt: number, turnRate: number): number {
    const want = yawTo(g, pt);
    this.turnToward(g, want, turnRate, dt);
    const d = dist2D(g, pt);
    if (Math.abs(wrapAngle(want - g.yaw)) < 0.9) {
      const step = Math.min(speed * dt, d);
      const ox = g.x;
      const oz = g.z;
      g.x += Math.sin(g.yaw) * step;
      g.z += Math.cos(g.yaw) * step;
      pushOut(g, 0.45, this.guardBoxes, g.y);
      // guards never wade or swim: a step off a deck, a jetty or a bank into the water is refused
      if (this.waterAt(g.x, g.z) && groundHeight(g.x, g.z, g.y, this.guardBoxes) < this.waterY(g.x, g.z) + 0.05) {
        g.x = ox;
        g.z = oz;
      }
    }
    return d;
  },
};

export type GuardsSystem = typeof guards;
