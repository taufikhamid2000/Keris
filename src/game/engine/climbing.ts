// Jumping, climbing and the edges of the map.
import * as THREE from "three";
import { PLAYER_R, STEP_H } from "../body";
import { clamp, type Box } from "../logic";
import { sampleClimb } from "../nav";
import { SWIM, type Guard } from "./shared";
import type { Game } from "./index";

export const climbing = {
  applyBounds(this: Game, from?: { x: number; z: number }): void {
    const b = this.level.bounds;
    const p = this.p;
    p.x = clamp(p.x, b.minX, b.maxX);
    // the sea is open past the jetty, out to the anchored ship (swimming, or walking a deck out there)
    p.z = clamp(p.z, b.minZ - SWIM.seaReach, b.maxZ);
    if (!from || !this.intoWater(p.x, p.z)) return;
    // stepping into water without swimming (carrying a body): keep whichever axis stays dry, so the player slides
    // along the bank, the bridge rail or the jetty's edge
    if (!this.intoWater(from.x, p.z)) p.x = from.x;
    else if (!this.intoWater(p.x, from.z)) p.z = from.z;
    else {
      p.x = from.x;
      p.z = from.z;
    }
  },

  tryJumpOrClimb(this: Game): void {
    if (this.swim) {
      // from the water: up onto a jetty, deck, prahu or the ship's side
      if (!this.climb && !this.swim.under && this.tryClimb(this.swimReach)) this.swim = null;
      return;
    }
    if (this.climb || this.leap || this.mounted) return;
    if (this.tryClimb()) return;
    if (this.p.grounded) {
      this.p.vy = 7.2;
      this.p.grounded = false;
    }
  },

  /** Vault / climb onto a ledge in front of the player (up to ~3.7 m). */
  tryClimb(this: Game, maxRise = 3.7): boolean {
    const t = this.findClimb(maxRise);
    if (!t) return false;
    const p = this.p;
    const h = t.y - p.y;
    this.climb = {
      t: 0,
      dur: 0.35 + h * 0.13,
      from: new THREE.Vector3(p.x, p.y, p.z),
      to: new THREE.Vector3(t.x, t.y, t.z),
    };
    p.vy = 0;
    return true;
  },

  /** The ledge the player faces and could climb (rise above the feet at most maxRise): where they would land. */
  findClimb(this: Game, maxRise: number): { x: number; y: number; z: number } | null {
    if (this.climb) return null;
    const p = this.p;
    const dx = Math.sin(p.yaw);
    const dz = Math.cos(p.yaw);
    let best: Box | null = null;
    for (const reach of [0.5, 0.85]) {
      const px = p.x + dx * (PLAYER_R + reach);
      const pz = p.z + dz * (PLAYER_R + reach);
      for (const b of this.solid.over(px - 0.05, pz - 0.05, px + 0.05, pz + 0.05)) {
        if (b.ramp || b.maxY <= p.y + STEP_H || b.maxY > p.y + maxRise) continue;
        // standing under a raised floor: do not climb up through it
        if (b.minY > p.y && p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ) continue;
        if (px < b.minX - 0.05 || px > b.maxX + 0.05 || pz < b.minZ - 0.05 || pz > b.maxZ + 0.05) continue;
        if (!best || b.maxY < best.maxY) best = b;
      }
      if (best) break;
    }
    if (!best) return null;
    const tx = clamp(p.x + dx * (PLAYER_R + 0.95), best.minX + 0.5, best.maxX - 0.5);
    const tz = clamp(p.z + dz * (PLAYER_R + 0.95), best.minZ + 0.5, best.maxZ - 0.5);
    return { x: tx, y: best.maxY, z: tz };
  },

  advanceClimb(this: Game, g: Guard, dt: number): void {
    const c = g.climb;
    if (!c) return;
    c.t += dt;
    const q = sampleClimb(c.link.keys, c.t);
    g.x = q.x;
    g.y = q.y + (c.off ?? 0);
    g.z = q.z;
    if (c.t >= c.dur) {
      g.climb = null;
      g.agent.finishClimb();
    }
  },
};

export type ClimbingSystem = typeof climbing;
