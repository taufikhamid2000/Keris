// Jumping, climbing and the edges of the map.
import * as THREE from "three";
import { CROUCH_H, PLAYER_R, STEP_H, floorUnder, pushOut } from "../body";
import { clamp, raycastBoxes, type Box } from "../logic";
import { sampleClimb } from "../nav";
import { BLOWN_CLIMB, COST, spend } from "../stamina";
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
    if (this.climb || this.leap || this.roll || this.mounted) return;
    if (this.tryClimb()) return;
    if (this.p.grounded) {
      this.p.vy = 7.2;
      this.p.grounded = false;
    }
  },

  /** Vault / climb onto a ledge in front of the player (up to ~3.7 m). */
  tryClimb(this: Game, maxRise = 3.7): boolean {
    // a roll runs its course first (loop.ts asks every frame Space is held)
    if (this.roll) return false;
    const t = this.findClimb(maxRise);
    if (!t) return false;
    const p = this.p;
    const h = t.y - p.y;
    // the ledge's edge, for the hands: the first thing met just under its top
    const len = Math.hypot(t.x - p.x, t.z - p.z);
    const lip = len > 0 ? raycastBoxes({ x: p.x, y: t.y - 0.15, z: p.z }, { x: (t.x - p.x) / len, y: 0, z: (t.z - p.z) / len }, this.solid, len) : null;
    this.climb = {
      t: 0,
      dur: (0.35 + h * 0.13) * (spend(this.tenaga, COST.climb * h) ? 1 : BLOWN_CLIMB),
      from: new THREE.Vector3(p.x, p.y, p.z),
      to: new THREE.Vector3(t.x, t.y, t.z),
      lip: lip ?? len / 2,
    };
    p.vy = 0;
    this.playCue?.("climb");
    return true;
  },

  /** The ledge the player faces and could climb (rise above the feet at most maxRise): where they would land. */
  findClimb(this: Game, maxRise: number): { x: number; y: number; z: number } | null {
    if (this.climb) return null;
    const p = this.p;
    const dx = Math.sin(p.yaw);
    const dz = Math.cos(p.yaw);
    for (const reach of [0.5, 0.85]) {
      const px = p.x + dx * (PLAYER_R + reach);
      const pz = p.z + dz * (PLAYER_R + reach);
      const ledges: Box[] = [];
      for (const b of this.solid.over(px - 0.05, pz - 0.05, px + 0.05, pz + 0.05)) {
        if (b.ramp || b.maxY <= p.y + STEP_H || b.maxY > p.y + maxRise) continue;
        // standing under a raised floor: do not climb up through it
        if (b.minY > p.y && p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ) continue;
        if (px < b.minX - 0.05 || px > b.maxX + 0.05 || pz < b.minZ - 0.05 || pz > b.maxZ + 0.05) continue;
        ledges.push(b);
      }
      // the lowest with room on it
      ledges.sort((a, b) => a.maxY - b.maxY);
      for (const b of ledges) {
        // half a metre in from the edge, or closer to it when that spot is taken
        const t = this.landingOn(b, dx, dz, 0.5) ?? this.landingOn(b, dx, dz, 0.1);
        if (t) return t;
      }
    }
    return null;
  },

  /**
   * Where the player facing (dx, dz) lands on top of ledge b, `inset` in from its edges (the middle of a top too
   * narrow for that), or null if the body does not fit there or on the way.
   */
  landingOn(this: Game, b: Box, dx: number, dz: number, inset: number): { x: number; y: number; z: number } | null {
    const p = this.p;
    const y = b.maxY;
    const inX = Math.min(inset, (b.maxX - b.minX) / 2);
    const inZ = Math.min(inset, (b.maxZ - b.minZ) / 2);
    const t = {
      x: clamp(p.x + dx * (PLAYER_R + 0.95), b.minX + inX, b.maxX - inX),
      z: clamp(p.z + dz * (PLAYER_R + 0.95), b.minZ + inZ, b.maxZ - inZ),
    };
    // moved clear of any wall beside it, as walking would be, and then still on the ledge with nothing in the body
    pushOut(t, PLAYER_R, this.solid, y, CROUCH_H);
    const floor = floorUnder(t.x, t.z, y, this.solid, -Infinity);
    if (floor < y - 0.1) return null;
    for (const feet of [y, Math.max(y, floor)]) {
      const q = { x: t.x, z: t.z };
      pushOut(q, PLAYER_R, this.solid, feet, CROUCH_H);
      if (Math.hypot(q.x - t.x, q.z - t.z) > 0.01) return null;
    }
    // the way there: nothing over the player's feet to rise through, and no wall between them and the landing
    if (this.solid.over(p.x, p.z, p.x, p.z).some((c) => !c.ramp && c.minY > p.y && c.minY < y && p.x >= c.minX && p.x <= c.maxX && p.z >= c.minZ && p.z <= c.maxZ)) return null;
    const len = Math.hypot(t.x - p.x, t.z - p.z);
    const from = { x: p.x, y: y + STEP_H, z: p.z };
    if (len > 0 && raycastBoxes(from, { x: (t.x - p.x) / len, y: 0, z: (t.z - p.z) / len }, this.solid, len) !== null) return null;
    return { x: t.x, y, z: t.z };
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
