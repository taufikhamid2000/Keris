// Time of day, weather, resting and lights.
import * as THREE from "three";
import { DAY, REST, clock, dayFraction, skyAt, wakeFrom } from "../daycycle";
import { dist2D } from "../logic";
import { lampGlow } from "../homes";
import { hudMsg } from "../hudMsg";
import { WORLD_LAMPS, LIT, terrainAt } from "./shared";
import type { Game } from "./index";

export const sky = {
  /**
   * The open map's clock and weather: advance them, work out the look (daycycle.ts), paint the sky dome with it,
   * move the rain, set the guards' sight and hearing, and say when night falls, day breaks or a shower comes.
   */
  stepSky(this: Game, dt: number): void {
    if (!this.world) return;
    this.dayT += dt;
    this.weather.step(dt);
    const wx = this.weather;
    const f = dayFraction(this.dayT);
    const L = skyAt(f, wx.cloud, wx.rain);
    this.skyLook = L;
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    const srgb = (c: THREE.Color, v: THREE.Vector3) => {
      const o = c.clone().convertLinearToSRGB();
      v.set(o.r, o.g, o.b);
    };
    srgb(L.hor, u.uHor.value);
    srgb(L.far, u.uFar.value);
    srgb(L.mid, u.uMid.value);
    srgb(L.top, u.uTop.value);
    srgb(L.sun, u.uSun.value);
    u.uSunDir.value.copy(L.sunDir);
    u.uMoonDir.value.copy(L.dir.y > 0 && L.sunDir.y < 0.06 ? L.dir : new THREE.Vector3(0, -1, 0));
    u.uNight.value = L.stars;
    u.uCloud.value = wx.cloud;
    this.rain?.update(this.time, this.camera.position, wx.rain, L.fog);
    // near a lit house at night the guards see as well as by day
    const p = this.p;
    const lit = this.worldLamps.some((l) => l.intensity > 1 && Math.hypot(l.position.x - p.x, l.position.z - p.z) < 7) || this.inTorchLight();
    this.inLight = lit;
    this.sightMul = lit ? Math.max(L.sight, 0.95 - 0.25 * wx.rain) : L.sight;
    this.hearMul = L.hearing;
    if (this.phase !== "playing") return;
    const night = L.dark > 0.5;
    if (this.nightSaid !== null && night !== this.nightSaid) this.toast(hudMsg(night ? "play.toast.nightfall" : "play.toast.daybreak", { time: clock(f) }));
    this.nightSaid = night;
    const wet = wx.rain > 0.3;
    if (wet !== this.rainSaid) this.toast(hudMsg(wet ? "play.toast.rain" : "play.toast.rainEnd"));
    this.rainSaid = wet;
  },

  /** Under a house's roof on the open map: something solid 1.6 to 7 m over the player's head. */
  underRoof(this: Game): boolean {
    const p = this.p;
    // ducked in the open space under a stilt house is not indoors
    return !this.lowCeiling && this.solid.over(p.x, p.z, p.x, p.z).some((b) => b.minY > p.y + 1.6 && b.minY < p.y + 7 && p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ);
  },

  /** What keeps Z from sitting the player down here: "busy" (not on the open map, not on their own feet), "unsafe" (a guard near or hunting), or null. */
  restBar(this: Game): "busy" | "unsafe" | null {
    if (!this.world) return "busy";
    const p = this.p;
    if (this.swim || this.boat || this.horse || this.climb || this.leap || this.roll || this.carrying || !p.grounded) return "busy";
    if (this.guards.some((g) => !g.dead && (dist2D(g, p) < REST.safe || (g.brain.state !== "patrol" && dist2D(g, p) < REST.wary)))) return "unsafe";
    return null;
  },

  /**
   * Z on the open map: sit and rest (time runs REST.rate times as fast), or under a roof sleep to the next dawn or
   * dusk. Only when no guard is near (REST.safe m) or hunting within REST.wary m; Z again, or any move, stands up.
   */
  tryRest(this: Game): void {
    if (this.rest) {
      if (!this.rest.sleep) this.rest = null;
      return;
    }
    const bar = this.restBar();
    if (bar === "unsafe") this.toast(hudMsg("play.toast.restUnsafe"));
    if (bar) return;
    const sleep = this.underRoof();
    this.rest = { sleep, t: 0, slept: false, heal: 0 };
    this.crouchToggle = false;
    this.toast(hudMsg(sleep ? "play.toast.sleep" : "play.toast.rest"));
  },

  stepRest(this: Game, dt: number): void {
    const r = this.rest;
    if (!r) return;
    const p = this.p;
    r.t += dt;
    if (r.sleep) {
      // fade out, the hours pass, fade back in at the waking hour, rested
      if (r.t >= 0.8 && !r.slept) {
        r.slept = true;
        const w = wakeFrom(dayFraction(this.dayT));
        this.dayT += w.seconds;
        this.weather.skip(w.seconds);
        this.hp = this.maxHp;
        this.toast(hudMsg("play.toast.woke", { time: clock(w.to) }));
      }
      if (r.t >= 2.4) this.rest = null;
      return;
    }
    // sitting out: a guard coming to look, a hit or a move ends it
    if (p.moving || this.hurtT < 0.2 || this.guards.some((g) => !g.dead && g.brain.state !== "patrol" && dist2D(g, p) < REST.wary)) {
      this.rest = null;
      return;
    }
    const fast = dt * (REST.rate - 1);
    this.dayT += fast;
    this.weather.skip(fast);
    r.heal += dt * REST.rate;
    const per = (DAY.length / 24) * REST.healHours;
    if (r.heal >= per) {
      r.heal -= per;
      if (this.hp < this.maxHp) this.hp++;
    }
  },

  /** the black a sleeper's eyes close into and open from */
  sleepFade(this: Game): number {
    const r = this.rest;
    if (!r?.sleep) return 0;
    return r.t < 0.8 ? r.t / 0.8 : r.t < 1.6 ? 1 : Math.max(0, 1 - (r.t - 1.6) / 0.8);
  },

  /** the district maps' fixed dusk sky */
  resetSky(this: Game): void {
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    u.uHor.value.set(0.98, 0.56, 0.32);
    u.uMid.value.set(0.62, 0.32, 0.4);
    u.uTop.value.set(0.12, 0.12, 0.3);
    u.uSun.value.set(0, 0, 0);
    u.uNight.value = 0;
    u.uCloud.value = 0;
    this.hemi.color.setHex(0xffd2a6);
    this.hemi.groundColor.setHex(0x6a5878);
    this.ambient.color.setHex(0x9a86a8);
    this.sun.color.setHex(0xffa860);
  },

  /** Centre the sun's shadow box on what the camera sees, and move the lamp lights to the lanterns nearest it. */
  followLights(this: Game, dt: number): void {
    const inPlay = this.phase !== "title" && this.phase !== "intro";
    const c = inPlay ? this.p : this.camera.position;
    // snapped to whole metres so the shadow map does not shimmer as the player walks
    const fx = Math.round(c.x);
    const fz = Math.round(c.z);
    const look = this.skyLook;
    if (look) {
      const fy = Math.round(terrainAt(fx, fz));
      this.sun.target.position.set(fx, fy, fz);
      this.sun.position.set(fx + look.dir.x * 60, fy + look.dir.y * 60, fz + look.dir.z * 60);
    } else {
      this.sun.position.set(fx - 40, 24, fz + 30);
      this.sun.target.position.set(fx, 0, fz);
    }
    this.lampTimer -= dt;
    if (this.lampTimer > 0) return;
    this.lampTimer = 0.5;
    if (look && this.world) {
      // lamps lit in the houses nearest the player as night comes on
      const near = this.world.placesNear(c.x, c.z, WORLD_LAMPS.reach, LIT);
      const f = dayFraction(this.dayT);
      this.worldLamps.forEach((l, i) => {
        const h = near[i];
        l.intensity = h ? lampGlow(f, h.x, h.z) * WORLD_LAMPS.glow : 0;
        if (h) l.position.set(h.x, h.y + 2.4, h.z);
      });
    }
    const lights = this.level.lampLights;
    const near = [...this.level.lamps].sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
    lights.forEach((l, i) => near[i] && l.position.set(near[i].x, 3.0, near[i].z));
  },
};

export type SkySystem = typeof sky;
