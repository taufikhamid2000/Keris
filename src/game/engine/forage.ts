// Hunting and fishing.
import * as THREE from "three";
import { t as tr } from "../i18n";
import { bagRoom, takeLoot } from "../trade";
import { PREY, type Animal } from "../fauna";
import { dist2D, wrapAngle, yawTo } from "../logic";
import { hudMsg } from "../hudMsg";
import { FISH, CARCASS, makeFishingLine, makeCarcass, type Carcass } from "./shared";
import type { Game } from "./index";

export const forage = {
  // ---------------------------------------------------------------- hunting

  /** a huntable animal close in front of the player (for a blow) */
  preyAhead(this: Game, reach: number): Animal | null {
    if (!this.fauna || this.mounted || this.swim) return null;
    const p = this.p;
    let best: Animal | null = null;
    for (const a of this.fauna.animals) {
      if (!PREY[a.kind] || Math.abs(a.y - p.y) > 1.2) continue;
      const d = dist2D(a, p);
      if (d > reach || Math.abs(wrapAngle(yawTo(p, a) - p.yaw)) > 1.1) continue;
      if (!best || d < dist2D(best, p)) best = a;
    }
    return best;
  },

  /** the first huntable animal along a throw or a dart (closer than tMax) */
  preyOnRay(this: Game, o: THREE.Vector3, dir: THREE.Vector3, tMax: number): { a: Animal; t: number } | null {
    if (!this.fauna) return null;
    let best: { a: Animal; t: number } | null = null;
    for (const a of this.fauna.animals) {
      if (!PREY[a.kind]) continue;
      const c = new THREE.Vector3(a.x, a.y + 0.25, a.z).sub(o);
      const t = c.dot(dir);
      if (t < 0 || t > tMax || (best && t > best.t)) continue;
      if (c.addScaledVector(dir, -t).length() < 0.55) best = { a, t };
    }
    return best;
  },

  /** a hunted animal falls where it stood, to be taken */
  huntKill(this: Game, a: Animal): void {
    const item = PREY[a.kind];
    if (!item || !this.fauna?.kill(a)) return;
    const mesh = makeCarcass(item);
    mesh.position.set(a.x, a.y, a.z);
    mesh.rotation.y = a.yaw;
    this.scene.add(mesh);
    this.carcasses.push({ x: a.x, y: a.y, z: a.z, item, mesh });
    if (this.carcasses.length > CARCASS.max) this.carcasses.shift()!.mesh.removeFromParent();
    this.toast(hudMsg(`play.toast.hunt.${item}`));
  },

  nearCarcass(this: Game): Carcass | null {
    const p = this.p;
    return this.carcasses.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < CARCASS.reach && Math.abs(c.y - p.y) < 1.2) ?? null;
  },

  takeCarcass(this: Game, c: Carcass): void {
    if (bagRoom(this.wallet) <= 0) {
      this.toast(hudMsg("play.toast.bagFull"));
      return;
    }
    const at = new THREE.Vector3(c.x, c.y, c.z);
    this.startGesture("pick", "r", at, at);
    this.setW(takeLoot(this.wallet, { pitis: 0, items: [c.item] }));
    this.takeAway(c.mesh, true);
    this.carcasses = this.carcasses.filter((o) => o !== c);
    this.toast(hudMsg("play.toast.took", { what: tr(this.lang, `item.${c.item}`) }));
  },

  // ---------------------------------------------------------------- fishing

  /** where a line would land from here: water cast metres ahead (or beside the sampan), or null */
  castSpot(this: Game): THREE.Vector3 | null {
    const w = this.world;
    if (!w || !this.wallet.arms.includes("kail")) return null;
    const p = this.p;
    if (this.mounted && !this.boat) return null;
    if (this.boat ? Math.abs(this.boat.speed) > 0.6 : !p.grounded || this.swim || this.carrying || this.climb || p.moving) return null;
    if (this.hostileNear(10) || this.chat) return null;
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    for (let d = FISH.cast[0]; d <= FISH.cast[1]; d += 0.5) {
      const x = p.x + fx * d;
      const z = p.z + fz * d;
      const wl = w.swimmable(x, z) ? w.waterLevel(x, z) : null;
      if (wl !== null && wl < p.y + 0.5) return new THREE.Vector3(x, wl, z);
    }
    return null;
  },

  /** G: cast the line; with a line out, strike (on a bite) or reel in */
  fishKey(this: Game): void {
    const f = this.fishing;
    if (f) {
      if (f.bite > 0) this.landFish();
      else {
        this.toast(hudMsg("play.toast.fish.early"));
        this.stopFishing();
      }
      return;
    }
    if (!this.wallet.arms.includes("kail")) {
      if (this.world && this.nearWaterAhead()) this.toast(hudMsg("play.toast.fish.noKail"));
      return;
    }
    const at = this.castSpot();
    if (!at) return;
    const rig = makeFishingLine();
    this.scene.add(rig);
    this.p.yaw = this.camYaw;
    this.fishing = { at, t: 0, next: FISH.wait + Math.random() * FISH.waitRand, bite: 0, rig };
    this.toast(hudMsg("play.toast.fish.cast"));
  },

  nearWaterAhead(this: Game): boolean {
    const w = this.world;
    if (!w) return false;
    const p = this.p;
    for (let d = 2; d <= 6; d += 1) if (w.swimmable(p.x + Math.sin(this.camYaw) * d, p.z + Math.cos(this.camYaw) * d)) return true;
    return false;
  },

  landFish(this: Game): void {
    const big = Math.random() < (this.boat ? FISH.bigBoat : FISH.big);
    const item = big ? "ikan_besar" : "ikan_segar";
    this.stopFishing();
    if (bagRoom(this.wallet) <= 0) {
      this.toast(hudMsg("play.toast.bagFull"));
      return;
    }
    this.setW(takeLoot(this.wallet, { pitis: 0, items: [item] }));
    this.toast(hudMsg(big ? "play.toast.fish.big" : "play.toast.fish.caught"));
  },

  stopFishing(this: Game): void {
    this.fishing?.rig.removeFromParent();
    this.fishing = null;
  },

  /** the line out: a bite comes, holds, and gets away; moving, a fight or the sampan going on ends it */
  stepFishing(this: Game, dt: number): void {
    const f = this.fishing;
    if (!f) return;
    const p = this.p;
    const moved = this.boat ? Math.abs(this.boat.speed) > 0.6 : p.moving || !p.grounded || this.swim || this.carrying;
    if (moved || this.hostileNear(10) || this.mounted !== !!this.boat || dist2D(p, f.at) > FISH.cast[1] + 2) {
      this.stopFishing();
      return;
    }
    f.t += dt;
    if (f.bite > 0) {
      f.bite -= dt;
      if (f.bite <= 0) {
        this.toast(hudMsg("play.toast.fish.away"));
        f.next = f.t + FISH.again + Math.random() * FISH.waitRand;
      }
    } else if (f.t >= f.next) {
      f.bite = FISH.bite;
      this.toast(hudMsg("play.toast.fish.bite"));
    }
    // the float bobs, and dips on a bite; the line runs from the rod's tip to it
    const fl = f.rig.getObjectByName("pelampung")!;
    const dip = f.bite > 0 ? -0.08 - 0.05 * Math.sin(f.t * 30) : 0.02 * Math.sin(f.t * 2.2);
    fl.position.set(f.at.x, f.at.y + dip, f.at.z);
    const tip = new THREE.Vector3(p.x + Math.sin(p.yaw) * 1.1 - Math.cos(p.yaw) * 0.25, p.y + 2.0, p.z + Math.cos(p.yaw) * 1.1 + Math.sin(p.yaw) * 0.25);
    const line = f.rig.getObjectByName("tali") as THREE.Line;
    const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
    pos.setXYZ(0, tip.x, tip.y, tip.z);
    pos.setXYZ(1, f.at.x, f.at.y + dip + 0.05, f.at.z);
    pos.needsUpdate = true;
    line.geometry.computeBoundingSphere();
    const rod = f.rig.getObjectByName("joran")!;
    const hand = new THREE.Vector3(p.x - Math.cos(p.yaw) * 0.3 + Math.sin(p.yaw) * 0.3, p.y + 1.05, p.z + Math.sin(p.yaw) * 0.3 + Math.cos(p.yaw) * 0.3);
    rod.position.copy(hand).lerp(tip, 0.5);
    rod.lookAt(tip);
    rod.rotateX(Math.PI / 2);
  },
};

export type ForageSystem = typeof forage;
