// Swimming, tides and mud.
import { HEAD_H, PLAYER_R, STEP_H, pushOut } from "../body";
import { clamp, wrapAngle } from "../logic";
import { inArea, isWet } from "../nav";
import { inFlood, isTidal, onMudflat, seaMudY, tideAt, tidePhase, type TideMap } from "../tide";
import { seaSurface } from "../tideScene";
import { slideAlongBank } from "../shore";
import { hudMsg } from "../hudMsg";
import { SWIM, terrainAt, groundHeight } from "./shared";
import type { Game } from "./index";

export const water = {
  enterWater(this: Game): void {
    const p = this.p;
    this.swim = { under: false, breath: SWIM.breath * this.mods.breath, gasp: 0 };
    this.playCue?.("splash");
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    p.vy = 0;
    p.grounded = true;
    this.toast(hudMsg("play.toast.swim"));
  },

  /** Swim: camera-relative like walking, slower; crouch dives while breath lasts. Reaching dry land climbs out. */
  swimMove(this: Game, dt: number, fwd: number, str: number, len: number): void {
    const s = this.swim!;
    const p = this.p;
    const wy = this.waterY(p.x, p.z);
    s.gasp = Math.max(0, s.gasp - dt);
    const wantDive = this.keys.has("ControlLeft") || this.keys.has("ControlRight") || this.crouchToggle;
    // under a jetty, bridge or hull a diver stays down until clear (or out of breath)
    const roofed = s.under && this.solid.over(p.x - PLAYER_R, p.z - PLAYER_R, p.x + PLAYER_R, p.z + PLAYER_R).some((b) => b.minY > p.y && b.minY < wy + SWIM.surfaceY + HEAD_H && p.x > b.minX - PLAYER_R && p.x < b.maxX + PLAYER_R && p.z > b.minZ - PLAYER_R && p.z < b.maxZ + PLAYER_R);
    s.under = (wantDive || roofed) && s.gasp === 0 && s.breath > 0;
    if (s.under) {
      s.breath = Math.max(0, s.breath - dt);
      if (s.breath === 0) {
        s.under = false;
        s.gasp = SWIM.gasp;
        this.crouchToggle = false;
        this.toast(hudMsg("play.toast.breathOut"));
      }
    } else s.breath = Math.min(SWIM.breath * this.mods.breath, s.breath + dt * SWIM.refill);
    // diving is silent; a fast crawl at the surface splashes like running
    p.running = !s.under && p.running;
    const speed = s.under ? SWIM.dive : p.running ? SWIM.fast : SWIM.speed;
    const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
    const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
    p.moving = len > 0;
    if (p.moving) {
      this.moveDir = { x: mx, z: mz };
      p.yaw += clamp(wrapAngle(Math.atan2(mx, mz) - p.yaw), -8 * dt, 8 * dt);
      const q = { x: p.x + mx * speed * dt, z: p.z + mz * speed * dt };
      // jetties, decks and hulls stop a swimmer at the surface (Space climbs aboard); a diver passes under decks
      pushOut(q, PLAYER_R, this.solid, p.y);
      if (!this.tideWet(q.x, q.z)) {
        // ashore (a bank, or up onto a jetty) unless something tall is in the way; surface first when diving
        const g = groundHeight(q.x, q.z, wy, this.solid);
        if (!s.under && g <= wy + STEP_H) {
          Object.assign(p, { x: q.x, z: q.z, y: g, vy: 0, grounded: true });
          this.swim = null;
          this.applyBounds();
          return;
        }
        const slide = slideAlongBank(p, q, (x, z) => {
          if (!this.tideWet(x, z)) return false;
          const test = { x, z };
          pushOut(test, PLAYER_R, this.solid, p.y);
          return test.x === x && test.z === z;
        });
        if (slide) Object.assign(p, slide);
        else p.moving = false;
      } else {
        p.x = q.x;
        p.z = q.z;
      }
    }
    this.applyBounds();
    // in the sea a swimmer rides up with the tide (never lower than at mean water)
    let ty = wy + (s.under ? SWIM.diveY : SWIM.surfaceY) + (this.inSea(p.x, p.z) ? Math.max(0, seaSurface(this.level.tide) + 0.3) : 0);
    // a shallow river bed stops a diver (open map)
    if (this.world) ty = Math.max(ty, terrainAt(p.x, p.z));
    p.y += clamp(ty - p.y, -SWIM.sink * dt, SWIM.sink * dt);
    p.vy = 0;
    p.grounded = true;
  },

  /** in the sea: past the shoreline */
  inSea(this: Game, _x: number, z: number): boolean {
    return z < this.level.bounds.jettyZ - 0.1;
  },

  /** water under this spot (rivers, pools, the sea), decks and boats or not */
  waterAt(this: Game, x: number, z: number): boolean {
    if (this.world) return this.world.swimmable(x, z);
    return this.level.bounds.water.some((a) => inArea(a, x, z, 0.1)) || this.inSea(x, z);
  },

  /** a step here lands in the water: water below, and no jetty, deck or hull underfoot */
  intoWater(this: Game, x: number, z: number): boolean {
    return this.tideWet(x, z) && groundHeight(x, z, this.p.y, this.solid) < this.waterY(x, z) + 0.05;
  },

  /** height of the water surface here: y = 0 on the district maps, the river or sea level on the open map */
  waterY(this: Game, x: number, z: number): number {
    return this.world ? (this.world.waterLevel(x, z) ?? 0) : 0;
  },

  // ---- pasang surut (tide.ts). Only the player feels the mud and the flood: guards keep to the nav grid and waterAt.
  tideTick(this: Game): void {
    this.tide = tideAt(this.run.time, tidePhase(this.def.id));
    const st = this.tide.state;
    if (st === this.tideSaid) return;
    const first = this.tideSaid === null;
    this.tideSaid = st;
    if (first || this.toastT > 0 || (st !== "surut" && st !== "pasang")) return;
    this.toast(hudMsg(st === "surut" ? "play.toast.surut" : "play.toast.pasang"));
  },

  tideMap(this: Game): TideMap {
    const b = this.level.bounds;
    return { shoreZ: this.def.shoreZ, minX: b.minX, maxX: b.maxX, rivers: b.water.filter((a) => isTidal({ w: a.maxX - a.minX })) };
  },

  onMud(this: Game, x: number, z: number): boolean {
    return onMudflat(this.tideMap(), this.tide.k, x, z);
  },

  /** water for the player: the map's water and the tide's flood, less the bared mud */
  tideWet(this: Game, x: number, z: number): boolean {
    return (this.waterAt(x, z) || inFlood(this.tideMap(), this.tide.k, x, z)) && !this.onMud(x, z);
  },

  /** on the shore mud the ground slopes down under the sea (off decks and hulls, which stand above it) */
  mudGround(this: Game, x: number, z: number, g: number): number {
    return g < 0.05 && z < this.def.shoreZ && this.onMud(x, z) ? seaMudY(this.def.shoreZ - z) + 0.02 : g;
  },

  /** over a river and off every bridge or jetty */
  wet(this: Game, x: number, z: number): boolean {
    // the open map: deep water with no deck over it (the bridge, a jetty)
    if (this.world) return this.world.swimmable(x, z) && groundHeight(x, z, this.p.y + 1, this.solid) < this.waterY(x, z) + 0.05;
    return isWet(this.level.bounds, x, z, 0.1, 0.1);
  },
};

export type WaterSystem = typeof water;
