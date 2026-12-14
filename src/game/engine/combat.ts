// Fighting: rolling, parrying, striking and being struck.
import { canQueueFollowUp, clearContact } from "../engagement";
import { PLAYER_R, pushOut } from "../body";
import { dist2D, forceAlert, wrapAngle, yawTo } from "../logic";
import { KICK, type Kick } from "../feel";
import { hudMsg } from "../hudMsg";
import { COST, spend } from "../stamina";
import { REGEN_STEP, ROLL, PARRY, GUARD_ATK, STAGGER, FLINCH, POISE, type Guard } from "./shared";
import type { Game } from "./index";

export const combat = {
  // ------------------------------------------------------------------ fighting

  hostileNear(this: Game, r: number): Guard | null {
    const p = this.p;
    let best: Guard | null = null;
    for (const g of this.guards) {
      if (g.dead || g.stun > 0 || g.brain.state !== "alert" || Math.abs(p.y - g.y) > 1.3) continue;
      const d = dist2D(g, p);
      if (d < r && (!best || d < dist2D(best, p))) best = g;
    }
    return best;
  },

  /** X: roll in the move direction (or forward). The first part of it cannot be hit. */
  tryRoll(this: Game): void {
    const p = this.p;
    if (this.roll || this.rollCd > 0 || this.climb || this.leap || this.carrying || this.mounted || !p.grounded) return;
    if (!spend(this.tenaga, COST.roll)) {
      this.toast(hudMsg("play.toast.winded"));
      return;
    }
    const d = p.moving ? this.moveDir : { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
    const n = Math.hypot(d.x, d.z) || 1;
    this.roll = { t: 0, dx: d.x / n, dz: d.z / n };
    this.swing = null;
    this.charge = null;
    this.parryT = 0;
    this.crouchToggle = false;
    this.playerKick = "roll";
    this.playCue?.("roll");
  },

  /** R / right click: a short parry window. A strike that lands inside it staggers the guard. */
  tryParry(this: Game): void {
    if (this.parryCd > 0 || this.roll || this.climb || this.leap || this.carrying || this.swim) return;
    this.parryT = PARRY.win * this.mods.parryWin * this.wpn.parry;
    this.parryCd = this.parryT + PARRY.cd;
    this.swing = null;
    this.charge = null;
    this.playerKick = "block";
    const g = this.hostileNear(4);
    if (g) this.p.yaw = yawTo(this.p, g);
  },

  /** E / left click with no takedown on offer, an alert guard close: start readying a strike. Letting go swings it. */
  startCharge(this: Game): void {
    const s = this.swing;
    if (s && !canQueueFollowUp(s.t, s.heavy ? this.wpn.heavyDur : this.wpn.dur, s.hit)) return;
    if (this.charge !== null || this.roll || this.climb || this.leap || this.carrying || this.mounted || !this.p.grounded) return;
    if (this.inSanctuary()) return;
    if (!this.hostileNear(this.wpn.reach + 0.6)) return;
    this.charge = 0;
  },

  /** While readying: count the hold, and on release swing light (a tap) or heavy (held long enough). */
  stepCharge(this: Game, dt: number): void {
    if (this.charge === null || this.swing) return;
    if (this.keys.has("KeyE") || this.keys.has("Mouse0")) {
      this.charge += dt;
      const g = this.hostileNear(this.wpn.reach + 0.6);
      if (g) this.p.yaw = yawTo(this.p, g);
      return;
    }
    const heavy = this.charge >= this.wpn.hold;
    this.charge = null;
    this.trySwing(heavy);
  },

  /** An open keris strike at an alert guard in front: light, or heavy after a held press (while he has the stamina for it). */
  trySwing(this: Game, held: boolean): void {
    const p = this.p;
    if (this.swing || this.roll || this.climb || this.leap || this.carrying || this.mounted || this.kuncian || !p.grounded || this.inSanctuary()) return;
    const g = this.hostileNear(this.wpn.reach + 0.6);
    if (!g) return;
    const heavy = held && spend(this.tenaga, COST.heavy);
    if (held && !heavy) this.toast(hudMsg("play.toast.winded"));
    p.yaw = yawTo(p, g);
    this.swing = { t: 0, hit: false, heavy };
    this.stabT = heavy ? this.wpn.heavyDur : this.wpn.dur;
    this.playerKick = heavy ? "heavy" : "stab";
  },

  stepCombat(this: Game, dt: number): void {
    const p = this.p;
    this.parryT = Math.max(0, this.parryT - dt);
    this.parryCd = Math.max(0, this.parryCd - dt);
    this.hurtT += dt;
    if (this.hurtT > this.mods.regenDelay) this.hp = Math.min(this.maxHp, this.hp + dt / REGEN_STEP);
    this.stepCharge(dt);
    const s = this.swing;
    if (!s) return;
    s.t += dt;
    const w = this.wpn;
    if (!s.hit && s.t >= (s.heavy ? w.heavyHitAt : w.hitAt)) {
      s.hit = true;
      let g: Guard | null = null;
      for (const o of this.guards) {
        if (o.dead || Math.abs(p.y - o.y) > 1.3) continue;
        const d = dist2D(o, p);
        if (d > w.reach || Math.abs(wrapAngle(yawTo(p, o) - p.yaw)) > w.arc) continue;
        if ((!g || d < dist2D(g, p)) && clearContact(p, o, this.solid)) g = o;
      }
      if (g) this.strikeGuard(g, s.heavy);
      else {
        const a = this.preyAhead(w.reach);
        if (a) this.huntKill(a);
      }
    }
    if (s.t >= (s.heavy ? w.heavyDur : w.dur)) {
      this.swing = null;
      this.stepCharge(0);
    }
  },

  strikeGuard(this: Game, g: Guard, heavy = false): void {
    if (g.stagger > 0 || g.stun > 0) {
      this.killGuard(g, "counter");
      return;
    }
    const w = this.wpn;
    g.hp -= heavy ? w.heavyDamage : w.damage;
    this.playCue?.(heavy ? "heavyHit" : "lightHit");
    this.feel.kick(heavy ? KICK.heavy : KICK.strike);
    if (g.hp <= 0) {
      this.killGuard(g, "cut");
      return;
    }
    // a guard struck while unaware turns and fights
    if (g.brain.state !== "alert") {
      g.brain = forceAlert();
      g.meter = 1;
      this.run.alerts++;
      this.playCue?.("alarm");
      if (this.def.undetected) this.detected = true;
    }
    g.lastKnown = { x: this.p.x, z: this.p.z };
    g.lastKnownY = this.p.y;
    if (heavy) {
      // a heavy blow breaks his guard whatever his poise
      g.stagger = w.stagger;
      g.parried = false;
      g.atk = null;
      g.atkCd = Math.max(g.atkCd, w.stagger + 0.4);
      if (w.shove > 0) {
        // the tombak's heavy thrust throws him back
        const d = dist2D(g, this.p) || 1;
        const nx = g.x + ((g.x - this.p.x) / d) * w.shove;
        const nz = g.z + ((g.z - this.p.z) / d) * w.shove;
        if (!this.wet(nx, nz)) {
          g.x = nx;
          g.z = nz;
          pushOut(g, PLAYER_R, this.solid, g.y);
        }
      }
      g.animKick = "hit";
      this.toast(hudMsg("play.toast.guardBroken"));
    } else if (this.time - g.lastFlinch > POISE) {
      g.flinch = FLINCH;
      g.lastFlinch = this.time;
      g.atk = null;
      g.animKick = "hit";
    }
    for (const o of this.guards) if (!o.dead && o !== g && dist2D(o, g) < w.hear) this.hear(o, g);
  },

  /** An alert guard within reach fights instead of chasing. Returns false when he is out of reach. */
  fight(this: Game, g: Guard, dt: number): boolean {
    const p = this.p;
    if (g.atk !== null) {
      // he tracks the player early in the swing and commits late, so a sideways roll gets clear
      this.turnToward(g, yawTo(g, p), g.atk < GUARD_ATK.windup * 0.6 ? 8 : 1.5, dt);
      const before = g.atk;
      g.atk += dt;
      if (before < GUARD_ATK.windup && g.atk >= GUARD_ATK.windup) this.guardStrikes(g);
      if (g.atk !== null && g.atk >= GUARD_ATK.windup + GUARD_ATK.recover) {
        g.atk = null;
        g.atkCd = GUARD_ATK.cdMin + Math.random() * GUARD_ATK.cdRand;
      }
      return true;
    }
    if (dist2D(g, p) > GUARD_ATK.reach || Math.abs(p.y - g.y) > 1.2 || this.climb || this.leap) return false;
    this.turnToward(g, yawTo(g, p), 9, dt);
    if (!clearContact(g, p, this.solid)) return false;
    const swinging = this.guards.filter((o) => o.atk !== null).length;
    if (g.atkCd <= 0 && swinging < GUARD_ATK.maxAtOnce && this.time - this.lastGuardSwing > 0.45) {
      g.atk = 0;
      g.animKick = "stab";
      this.lastGuardSwing = this.time;
    }
    return true;
  },

  guardStrikes(this: Game, g: Guard): void {
    const p = this.p;
    const facing = Math.abs(wrapAngle(yawTo(g, p) - g.yaw)) < 0.9;
    if (dist2D(g, p) > GUARD_ATK.reach + 0.5 || Math.abs(p.y - g.y) > 1.3 || !facing) return;
    if (!clearContact(g, p, this.solid)) return;
    // the one held in a lock shields from the rest
    if (this.kuncian) return;
    if (this.roll && this.roll.t < ROLL.iframes) {
      this.toast(hudMsg("play.toast.dodged"));
      return;
    }
    if (this.parryT > 0) {
      g.atk = null;
      g.stagger = STAGGER;
      g.parried = true;
      g.atkCd = STAGGER + 0.6;
      g.animKick = "hit";
      this.parryT = 0;
      this.parryCd = 0;
      this.feel.kick(KICK.parry);
      this.playCue?.("parry");
      this.toast(hudMsg("play.toast.parried"));
      this.chron.add({ k: "parry" });
      return;
    }
    this.hp = Math.max(0, this.hp - 1);
    this.playCue?.("hurt");
    this.feel.kick(KICK.hurt);
    this.hurtT = 0;
    this.hurtAnimT = 0.4;
    this.playerKick = "hit";
    this.swing = null;
    this.charge = null;
    // knocked back a step
    const d = dist2D(g, p) || 1;
    const kx = p.x + ((p.x - g.x) / d) * 0.5;
    const kz = p.z + ((p.z - g.z) / d) * 0.5;
    if (!this.wet(kx, kz)) {
      p.x = kx;
      p.z = kz;
      pushOut(p, PLAYER_R, this.solid, p.y);
    }
    if (this.hp > 0) this.toast(hudMsg(this.hp < 1.5 ? "play.toast.hurtBadly" : "play.toast.hurt"));
  },

  killGuard(this: Game, guard: Guard, how: "air" | "counter" | "silent" | "cut", kick: Kick = KICK.takedown): void {
    if (how !== "cut") this.playCue?.("takedown");
    this.stabT = 0.7;
    this.feel.kick(kick);
    guard.dead = true;
    guard.meter = 0;
    guard.climb = null;
    guard.agent.reset();
    this.ghaib.onKill(guard.id, guard.isTarget && this.def.objective.kind === "kill");
    // a takedown made from inside a haystack or bush drags the body into the cover
    const cover = this.level.hides.find((h) => this.hidden && dist2D(this.p, h) < h.r);
    if (cover) {
      guard.x = cover.x + (guard.x - cover.x) * 0.2;
      guard.z = cover.z + (guard.z - cover.z) * 0.2;
    }
    this.p.yaw = yawTo(this.p, guard);
    this.chron.kill(how, guard.isTarget, !!cover);
    for (const o of this.guards) if (!o.dead && o !== guard && dist2D(o, guard) < 5) this.hear(o, guard);
    const screamed = !cover && this.witness(guard);
    if (guard.isTarget && this.def.objective.kind === "kill") this.completeObjective();
    else if (screamed) this.toast(hudMsg("play.toast.folkScream"));
    else this.toast(hudMsg(cover ? `play.toast.kill.${how}.cover` : `play.toast.kill.${how}`));
    if (!guard.isTarget) this.dalang.cue("kill");
  },
};

export type CombatSystem = typeof combat;
