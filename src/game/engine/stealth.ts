// Takedowns, silat locks and carrying bodies.
import * as THREE from "three";
import { clearContact } from "../engagement";
import { KUNCI, lockSpot } from "../kunci";
import { PLAYER_R, STEP_H, pushOut } from "../body";
import { canAirAssassinate, hasLineOfSight, isBodyHidden, clamp, dist2D, isBehind, leapDuration, yawTo } from "../logic";
import { KICK } from "../feel";
import { hudMsg } from "../hudMsg";
import { DUSK, noticeMul } from "../outfit";
import { type Guard, groundHeight } from "./shared";
import type { Game } from "./index";

export const stealth = {
  /** How much sooner or later the clothes worn give him away, in the light he stands in (byTorch: the guard's own torch is on him). */
  clothesMul(this: Game, byTorch: boolean): number {
    // a shadow on the wayang's screen has no colour
    if (this.def.wayang) return 1;
    const dark = this.world ? (byTorch || this.inLight ? 0 : (this.skyLook?.dark ?? 0)) : DUSK + (1 - DUSK) * (this.def.gloom ?? 0);
    return noticeMul(this.wallet.wear, dark);
  },

  // ------------------------------------------------------------------ actions

  /** Who E would kill: a guard within reach from behind, or failing that one below the player to leap onto. */
  takedownTarget(this: Game): { guard: Guard | null; near: boolean; air: boolean } {
    if (this.roll) return { guard: null, near: false, air: false };
    const p = this.p;
    let best: Guard | null = null;
    let near = false;
    for (const g of this.guards) {
      if (g.dead) continue;
      const d = dist2D(g, p);
      if (d > 2.0 || Math.abs(p.y - g.y) > 1.8 || !clearContact(p, g, this.solid)) continue;
      near = true;
      const ok = g.stun > 0 || g.stagger > 0 || (g.brain.state !== "alert" && isBehind(g, g.yaw, p));
      if (ok && (!best || d < dist2D(best, p))) best = g;
    }
    if (best || !p.grounded || this.carrying) return { guard: best, near, air: false };
    // nobody looks up: from above, facing does not matter, only that he has not spotted the player
    for (const g of this.guards) {
      if (g.dead || g.climb || (g.brain.state === "alert" && g.stun <= 0)) continue;
      if (!canAirAssassinate(p, g, this.solid, this.mods.airDrop)) continue;
      if (!best || dist2D(g, p) < dist2D(best, p)) best = g;
    }
    return { guard: best, near, air: !!best };
  },

  tryTakedown(this: Game): void {
    if (this.boat) {
      this.goAshore();
      return;
    }
    if (this.horse) {
      this.dismount();
      return;
    }
    if (this.swim) {
      // from the water the only thing to do is climb into a sampan
      const b = this.nearBoat();
      if (b) this.board(b);
      return;
    }
    if (this.roll || this.climb || this.leap || this.carrying) return;
    if (this.nearCharm() && this.charm) {
      const at = this.charm.group.getWorldPosition(new THREE.Vector3());
      this.startGesture("pick", "r", at, at);
      this.charmFound = true;
      this.charmPopT = 0; // the mesh pops and then hides itself (render)
      this.feel.kick(KICK.charm);
      this.toast(hudMsg("play.toast.charm", { name: this.charm.name }));
      this.cb.onAmulet?.(this.charm.id);
      this.chron.add({ k: "charm", name: this.charm.name });
      return;
    }
    if (this.nearLoot()) {
      if (this.loot) {
        const at = this.loot.getWorldPosition(new THREE.Vector3());
        this.startGesture("pick", "r", at, at);
        this.takeAway(this.loot, false);
      }
      this.taken = true;
      this.completeObjective();
      return;
    }
    const { guard, air } = this.inSanctuary() ? { guard: null, air: false } : this.takedownTarget();
    if (!guard) {
      if (this.pantun.tryOpen(this.p)) {
        this.hudTimer = 0;
        return;
      }
      const rider = this.nearRider();
      if (rider) {
        this.pullRider(rider);
        return;
      }
      const body = this.nearCarcass();
      if (body) {
        this.takeCarcass(body);
        return;
      }
      const obor = this.nearTorch();
      if (obor) {
        this.takeTorch(obor);
        return;
      }
      const prey = this.preyAhead(this.wpn.reach + 0.4);
      if (prey && !this.swing) {
        this.p.yaw = yawTo(this.p, prey);
        this.swing = { t: 0, hit: false, heavy: false };
        this.stabT = this.wpn.dur;
        this.playerKick = "stab";
        return;
      }
      const b = this.nearBoat();
      const h = b ? null : this.nearHorse();
      if (b) this.board(b);
      else if (h) this.mountHorse(h);
      else if (this.homes?.atOwn(this.p)) this.openStore();
      else if (this.homes?.lootable(this.p) && !this.hostileNear(8)) this.rummage();
      else if (!this.startForce()) this.startCharge();
      return;
    }
    if (air) {
      const p = this.p;
      this.leap = { t: 0, dur: leapDuration(p.y - guard.y), from: new THREE.Vector3(p.x, p.y, p.z), guard };
      p.vy = 0;
      return;
    }
    if (guard.parried && guard.stagger > 0 && this.p.grounded && Math.abs(guard.y - this.p.y) < 0.5) {
      this.startLock(guard);
      return;
    }
    this.killGuard(guard, guard.stagger > 0 ? "counter" : "silent");
  },

  /** E on a guard still reeling from a parry: his arm is taken and locked, and then he is finished (kunci.ts) */
  startLock(this: Game, g: Guard): void {
    const p = this.p;
    const to = lockSpot(p, g);
    const free = { x: to.x, z: to.z };
    pushOut(free, PLAYER_R, this.solid, g.y);
    // no room for him there (a wall, the water): the lock is made where they stand
    const fits = !this.wet(to.x, to.z) && dist2D(free, to) < 0.1 && dist2D(g, to) < KUNCI.pull;
    this.kuncian = { g, t: 0, from: { x: g.x, z: g.z }, to: fits ? to : { x: g.x, z: g.z } };
    this.swing = null;
    this.charge = null;
    this.parryT = 0;
    this.stabT = 0;
    this.crouchToggle = false;
    this.feel.kick(KICK.parry);
  },

  stepLock(this: Game, dt: number): void {
    const l = this.kuncian!;
    const { g } = l;
    const p = this.p;
    if (g.dead) {
      this.kuncian = null;
      return;
    }
    l.t += dt;
    const k = clamp(l.t / KUNCI.settle, 0, 1);
    g.x = l.from.x + (l.to.x - l.from.x) * k;
    g.z = l.from.z + (l.to.z - l.from.z) * k;
    p.yaw = yawTo(p, g);
    g.yaw = yawTo(g, p);
    g.atk = null;
    g.stagger = Math.max(g.stagger, 0.5);
    if (l.t >= KUNCI.dur) {
      this.kuncian = null;
      this.killGuard(g, "counter");
    }
  },

  /** F: pick up the nearest body, or drop the one being carried (hidden if dropped inside cover). */
  tryCarry(this: Game): void {
    if (this.roll || this.climb || this.leap || this.mounted) return;
    if (this.carrying) {
      const b = this.carrying;
      this.carrying = null;
      b.carried = false;
      Object.assign(b, this.layDown());
      if (isBodyHidden(b, this.level.hides)) this.chron.add({ k: "hideBody" });
      this.feel.kick(KICK.drop);
      this.toast(hudMsg(isBodyHidden(b, this.level.hides) ? "play.toast.bodyHidden" : "play.toast.bodyDropped"));
      return;
    }
    const b = this.nearestBody();
    if (!b) return;
    this.carrying = b;
    b.carried = true;
    this.feel.kick(KICK.carry); // the weight of the body settles on the shoulders
    this.toast(hudMsg("play.toast.carrying"));
  },

  /** Where a body comes down off the shoulder: on what is a step ahead, or at the player's feet if a wall or water is there. */
  layDown(this: Game): { x: number; y: number; z: number } {
    const p = this.p;
    const ahead = { x: p.x + Math.sin(p.yaw) * 0.6, y: p.y, z: p.z + Math.cos(p.yaw) * 0.6 };
    // nothing between at the chest, nor just over what can be stepped onto
    const low = p.y + STEP_H + 0.05;
    const open = clearContact(p, ahead, this.solid) && hasLineOfSight({ ...p, y: low }, { ...ahead, y: low }, this.solid) && !this.wet(ahead.x, ahead.z);
    const { x, z } = open ? ahead : p;
    return { x, y: groundHeight(x, z, p.y, this.solid), z };
  },

  nearestBody(this: Game): Guard | null {
    const p = this.p;
    let best: Guard | null = null;
    for (const g of this.guards) {
      if (!g.dead || g.carried) continue;
      const d = dist2D(g, p);
      if (d >= 2.0 || Math.abs(p.y - g.y) >= 1.8 || (best && d >= dist2D(best, p))) continue;
      if (clearContact(p, g, this.solid)) best = g;
    }
    return best;
  },
};

export type StealthSystem = typeof stealth;
