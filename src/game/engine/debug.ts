// Hooks used while testing.
import { PLAYER_R, pushOut } from "../body";
import { canAirAssassinate, dist2D, forceAlert, newBrain, yawTo, type GuardState, type Vec2 } from "../logic";
import { type Quality } from "../touch";
import { pathLen } from "../nav";
import { type Phase, type LoseReason } from "./types";
import { GUARD_ATK, GUARD_HP, groundHeight } from "./shared";
import type { Game } from "./index";

export const debug = {
  /** Small read-only snapshot used by the automated browser check. */
  debug(this: Game): { phase: Phase; introT: number | null; player: { x: number; y: number; z: number; }; lose: LoseReason; guards: { x: number; y: number; z: number; climbing: boolean; state: GuardState; dead: boolean; target: boolean; hp: number; atk: number | null; stagger: number; }[]; hp: number; rolling: boolean; parrying: boolean; charging: number | null; windup: number; leaping: boolean; boat: boolean; horse: boolean; horses: { x: number; z: number; yaw: number; }[]; boats: { x: number; z: number; yaw: number; }[]; objective: "main" | "escape"; exit: { x: number; z: number; }; drawCalls: number; quality: Quality; fx: { ao: boolean; bloom: boolean; ink: boolean } | null; camYaw: number; camPitch: number; crouched: boolean; eagle: boolean; knives: number; pixelRatio: number; level: string; } {
    return {
      phase: this.phase,
      introT: this.intro?.t ?? null,
      player: { x: this.p.x, y: this.p.y, z: this.p.z },
      lose: this.loseReason,
      guards: this.guards.map((g) => ({ x: g.x, y: g.y, z: g.z, climbing: !!g.climb, state: g.brain.state, dead: g.dead, target: g.isTarget, hp: g.hp, atk: g.atk, stagger: g.stagger })),
      hp: this.hp,
      rolling: !!this.roll,
      parrying: this.parryT > 0,
      charging: this.charge,
      /** seconds from a guard starting his strike to it landing */
      windup: GUARD_ATK.windup,
      leaping: !!this.leap,
      boat: !!this.boat,
      horse: !!this.horse,
      horses: this.horses.map((h) => ({ x: h.x, z: h.z, yaw: h.yaw })),
      boats: this.boats.map((b) => ({ x: b.x, z: b.z, yaw: b.yaw })),
      objective: this.objective,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      // the world's own draws: the High look's passes are not counted, so the number means what it did before it
      drawCalls: this.post ? this.post.sceneCalls : this.renderer.info.render.calls,
      quality: this.quality,
      /** the High look's touches that are on (postfx.ts), or null without it */
      fx: this.post ? { ao: this.post.ao, bloom: this.post.bloom, ink: this.post.ink } : null,
      camYaw: this.camYaw,
      camPitch: this.camPitch,
      crouched: this.crouched,
      eagle: this.eagle,
      knives: this.knives,
      pixelRatio: this.renderer.getPixelRatio(),
      level: this.levelDef.id,
    };
  },

  /** Test hook: can the mission be walked on the ground, start to target and target to exit? */
  debugRoute(this: Game): { toTarget: boolean; toExit: boolean } {
    const L = this.level;
    const o = this.def.objective;
    const t = o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget);
    if (!t) return { toTarget: false, toExit: false };
    const at = (p: Vec2 & { y?: number }) => ({ x: p.x, y: p.y ?? 0, z: p.z });
    return {
      toTarget: !!this.nav.findPath(at(L.start), at(t))?.found,
      toExit: !!this.nav.findPath(at(t), at(L.exit))?.found,
    };
  },

  /** Test hook: a rooftop spot a guard can path to by climbing (used by the automated browser check). */
  debugRoofSpot(this: Game): { x: number; y: number; z: number } | null {
    const g0 = this.guards[0];
    let best: { x: number; y: number; z: number } | null = null;
    let bestLen = 0;
    for (let l = 1; l < this.nav.layers; l++)
      for (let iz = 0; iz < this.nav.h; iz += 6)
        for (let ix = 0; ix < this.nav.w; ix += 6) {
          if (!this.nav.isWalkable(l, ix, iz)) continue;
          const goal = { x: this.nav.cx(ix), y: this.nav.heights[l], z: this.nav.cz(iz) };
          const path = this.nav.findPath({ x: g0.x, y: 0, z: g0.z }, goal);
          if (!path?.found || !path.points.some((q) => q.via)) continue;
          const len = pathLen(path.points);
          if (len > bestLen && len < 60) {
            bestLen = len;
            best = goal;
          }
        }
    return best;
  },

  /** Test hook: stand the player at a roof edge with a calm guard below, facing away. Returns the guard's index or -1. */
  debugAirSetup(this: Game): number {
    const L = this.level;
    const gi = this.guards.findIndex((o, i) => i > 0 && !o.dead && !o.isTarget);
    if (gi < 0) return -1;
    const g = this.guards[gi];
    for (const b of L.colliders) {
      if (b.maxY < 2.5 || b.maxY > 6 || b.maxX - b.minX < 2 || b.maxZ - b.minZ < 2) continue;
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const spots = [
        [cx, b.minZ + 0.4, cx, b.minZ - 1.4],
        [cx, b.maxZ - 0.4, cx, b.maxZ + 1.4],
        [b.minX + 0.4, cz, b.minX - 1.4, cz],
        [b.maxX - 0.4, cz, b.maxX + 1.4, cz],
      ];
      for (const [px, pz, gx, gz] of spots) {
        // the guard's spot must be open ground with nothing overhead, the player's on top of this box
        if (L.colliders.some((o) => gx > o.minX - 0.5 && gx < o.maxX + 0.5 && gz > o.minZ - 0.5 && gz < o.maxZ + 0.5 && o.minY < b.maxY + 2)) continue;
        if (groundHeight(px, pz, b.maxY, L.colliders) !== b.maxY) continue;
        const pp = { x: px, y: b.maxY, z: pz };
        if (!canAirAssassinate(pp, { x: gx, y: 0, z: gz }, L.colliders)) continue;
        Object.assign(this.p, pp, { vy: 0, grounded: true });
        Object.assign(g, { x: gx, y: 0, z: gz, vy: 0, yaw: yawTo(pp, { x: gx, z: gz }), brain: newBrain(), meter: 0, wait: 30, climb: null });
        g.agent.reset();
        return gi;
      }
    }
    return -1;
  },

  /** Test hook: put the player at a spot and alert every guard to it. */
  debugAlertAt(this: Game, x: number, y: number, z: number): void {
    this.p.x = x;
    this.p.y = y;
    this.p.z = z;
    this.p.vy = 0;
    for (const g of this.guards) {
      if (g.dead) continue;
      g.brain = forceAlert();
      g.meter = 1;
      g.lastKnown = { x, z };
      g.lastKnownY = y;
    }
  },

  /**
   * Test hook: a one-on-one fight. Puts the player 1.6 m from the first live, non-target guard standing on open ground
   * with no other guard within 5 m, faces them at each other and freezes every other guard. With alert he is already
   * fighting; without, he is calm and has to see the player first. Returns his index, or -1 if no guard fits.
   */
  debugDuel(this: Game, alert = true): number {
    const C = this.level.colliders;
    for (let i = 0; i < this.guards.length; i++) {
      const g = this.guards[i];
      if (g.dead || g.isTarget || g.climb || g.y > 0.05) continue;
      if (this.guards.some((o) => o !== g && !o.dead && dist2D(o, g) < 5)) continue;
      for (let k = 0; k < 8; k++) {
        const a = g.yaw + (k * Math.PI) / 4;
        const q = { x: g.x + Math.sin(a) * 1.6, z: g.z + Math.cos(a) * 1.6 };
        const q0 = { ...q };
        pushOut(q, PLAYER_R, C, 0);
        if (Math.hypot(q.x - q0.x, q.z - q0.z) > 0.01 || groundHeight(q.x, q.z, 0, C) > 0.05) continue;
        for (const o of this.guards) if (o !== g && !o.dead) o.stun = 1e6;
        const p = this.p;
        Object.assign(p, { x: q.x, y: 0, z: q.z, vy: 0, grounded: true, moving: false });
        p.yaw = yawTo(p, g);
        g.yaw = yawTo(g, p);
        Object.assign(g, { atk: null, atkCd: 0, hp: GUARD_HP, stagger: 0, flinch: 0, lastFlinch: -9, wait: 99 });
        if (alert) {
          g.brain = forceAlert();
          g.meter = 1;
          g.lastKnown = { x: p.x, z: p.z };
          g.lastKnownY = 0;
        }
        Object.assign(this, { hp: this.maxHp, hurtT: 99, kuncian: null, roll: null, rollCd: 0, swing: null, parryT: 0, parryCd: 0 });
        return i;
      }
    }
    return -1;
  },

  /** Test hook: run the simulation ahead by `seconds` in fixed 1/30 s steps without rendering. Stops early if the phase changes. */
  /** Test hook: stand the player at a spot (on the ground or whatever is under it). */
  debugPlace(this: Game, x: number, z: number): void {
    this.boat = null;
    this.horse = null;
    Object.assign(this.p, { x, z, y: groundHeight(x, z, 1.0, this.level.colliders), vy: 0, grounded: true });
  },

  /** Test hook: point the camera (and so "forward") along a yaw. */
  debugCamYaw(this: Game, yaw: number): void {
    this.camYaw = yaw;
  },

  debugAdvance(this: Game, seconds: number): void {
    const step = 1 / 30;
    for (let t = 0; t < seconds && this.phase === "playing"; t += step) {
      this.time += step;
      this.update(step);
    }
  },
};

export type DebugSystem = typeof debug;
