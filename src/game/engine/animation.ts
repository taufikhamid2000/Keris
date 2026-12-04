// Character models, their animations, and keeping meshes in step with the game.
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { saddled } from "../riding";
import { holdOf, makeHalberd, wield } from "../halberd";
import { KUNCI, stance as silatStance } from "../kunci";
import { Rig, type Anim } from "../models";
import { dist2D } from "../logic";
import { FAR_DRAW, HORSE, HORSE_WARY, TORCH_AT, ARMS_ASTRIDE, type Guard, dropRiderView } from "./shared";
import type { Game } from "./index";

export const animation = {
  /** Swap the procedural figures for the loaded models (player and every guard that has none yet). */
  attachRigs(this: Game): void {
    const pt = this.rigs.pendekar;
    if (pt && !this.playerRig) {
      this.playerRig = new Rig(pt, cloneSkinned);
      this.player.figure.forEach((o) => (o.visible = false));
      this.player.group.add(this.playerRig.object);
      this.playerRig.play("idle", 0);
    }
    const st = this.rigs.berkuda;
    if (st && !this.saddleRig) {
      this.saddleRig = new Rig(st, cloneSkinned);
      this.saddle = saddled(this.saddleRig, this.player.group, HORSE.saddleY);
      this.saddleRig.object.visible = false;
    }
    for (const g of this.guards) this.attachGuardRig(g);
    this.crowdView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan });
    this.homeView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan, cina: this.rigs.cina, gujerat: this.rigs.gujerat, ulama: this.rigs.ulama, penghulu: this.rigs.penghulu });
    // riders already on the road are made again with the model
    for (const v of this.riderViews.values()) dropRiderView(v);
    this.riderViews.clear();
    this.jemaahView?.setTemplate(this.rigs.pendekar ?? null, { ulama: this.rigs.ulama });
    this.silatView?.setTemplate(this.rigs.pendekar ?? null);
  },

  attachGuardRig(this: Game, g: Guard): void {
    const t = g.isTarget ? this.rigs.target : this.rigs.guard;
    if (!t || g.rig) return;
    g.rig = new Rig(t, cloneSkinned);
    g.figure.forEach((o) => (o.visible = false));
    g.group.add(g.rig.object);
    g.rig.play("idle", 0);
    // the man marked for death is no sentry: he carries none
    if (!g.isTarget) {
      g.halberd = makeHalberd();
      g.group.add(g.halberd);
    }
  },

  /** Pick each character's animation from what it is doing, and advance the mixers. */
  animateRigs(this: Game, dt: number): void {
    const night = this.torchNight;
    for (const h of this.horses) {
      const disturbed = h === this.called?.h || dist2D(h, this.p) < HORSE_WARY;
      h.rig?.update(dt, h.speed, h.spec.walk, h.spec.gallop, { ridden: h === this.horse, disturbed, night });
    }
    const p = this.p;
    const pr = this.playerRig;
    if (pr) {
      this.stabT = Math.max(0, this.stabT - dt);
      this.hurtAnimT = Math.max(0, this.hurtAnimT - dt);
      let a: Anim;
      if (this.boat || this.horse || this.rest) a = "sit";
      else if (this.swim) a = p.moving || this.swim.under ? "swim" : "swimIdle";
      else if (this.kuncian) a = "kunci";
      else if (this.roll) a = "roll";
      else if (this.hurtAnimT > 0 && pr.has("hit")) a = "hit";
      else if (this.stabT > 0 && pr.has("stab")) a = this.swing?.heavy ? "heavy" : "stab";
      else if (this.charge !== null) a = "block";
      else if (this.parryT > 0) a = "tangkis";
      else if (this.leap || this.climb || (!p.grounded && pr.has("jump"))) a = "jump";
      else if (this.carrying) a = "carry";
      else if (this.phase !== "title" && this.crouched) a = p.moving ? "crouchWalk" : "crouchIdle";
      else a = p.moving ? (p.running ? "run" : "walk") : (this.phase === "playing" && silatStance(false, false, !!this.hostileNear(KUNCI.stance))) || "idle";
      pr.play(a, 0.12, a === this.playerKick);
      this.playerKick = null;
      pr.update(dt);
      const astrideNow = !!this.saddleRig && this.horse?.kind === "kuda";
      pr.object.visible = !astrideNow;
      if (this.saddleRig) this.saddleRig.object.visible = astrideNow;
      if (astrideNow) {
        // the right hand leaves the reins for a drawn blade or a torch
        this.saddle!.update(dt, this.horse!.rig ?? null, this.drawnT > 0 || this.heldTorch.visible);
        // the blades on the body come down with the seat and go with the back
        this.saddle!.carry(this.armsView.group, ARMS_ASTRIDE);
      } else {
        this.armsView.group.position.set(0, 0, 0);
        this.armsView.group.quaternion.identity();
      }
      if (astrideNow) this.heldTorch.position.copy(this.saddle!.fist).y += 0.12;
      else this.heldTorch.position.copy(TORCH_AT);
    }
    for (const g of this.guards) {
      const speed = dt > 0 ? Math.hypot(g.x - g.px, g.z - g.pz) / dt : 0;
      g.px = g.x;
      g.pz = g.z;
      if (!g.rig || !g.group.visible) continue;
      const a: Anim = g.dead
        ? "death"
        : this.kuncian?.g === g
          ? "kena"
          : g.stagger > 0 || g.flinch > 0
          ? "hit"
          : g.atk !== null
            ? "stab"
            : g.stun > 0
              ? "idle"
              : speed > 4
                ? "run"
                : speed > 0.3
                  ? "walk"
                  : "idle";
      g.rig.play(a, 0.12, a === g.animKick);
      g.animKick = null;
      // the arm goes back to the clip's own before it plays on (the mixer leaves alone what hasn't changed)
      for (const w of g.armWas ?? []) w.bone.quaternion.copy(w.q);
      g.rig.update(dt);
      if (g.halberd) {
        const figure = g.rig.object;
        g.armWas = ["upperarm_r", "lowerarm_r"].flatMap((n) => {
          const bone = figure.getObjectByName(n);
          return bone ? [{ bone, q: bone.quaternion.clone() }] : [];
        });
        wield(g.halberd, figure, g.group, holdOf({ ...g, alert: g.brain.state === "alert", locked: this.kuncian?.g === g }));
      }
    }
  },

  // ------------------------------------------------------------------ render

  syncMeshes(this: Game): void {
    const p = this.p;
    this.player.group.position.set(p.x, p.y, p.z);
    this.player.group.rotation.y = p.yaw;
    for (const h of this.horses) {
      h.group.position.set(h.x, h.y, h.z);
      h.group.rotation.y = h.yaw;
    }
    for (const b of this.boats) {
      // a gentle rock on the current
      b.group.position.set(b.x, Math.sin(this.time * 1.4 + b.home.x) * 0.03, b.z);
      b.group.rotation.set(0, b.yaw, Math.sin(this.time * 1.1 + b.home.z) * 0.035);
    }
    const far = this.world ? FAR_DRAW : Infinity;
    for (const g of this.guards) {
      g.group.visible = g.carried || dist2D(g, p) < far;
      const tip = g.dead && !g.rig?.has("death");
      g.group.position.set(g.x, g.y + (tip && !g.carried ? 0.25 * g.fall : 0), g.z);
      g.group.rotation.y = g.yaw;
      g.group.rotation.x = tip ? -g.fall * (Math.PI / 2) : 0;
    }
  },
};

export type AnimationSystem = typeof animation;
