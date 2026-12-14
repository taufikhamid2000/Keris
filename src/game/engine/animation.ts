// Character models, their animations, and keeping meshes in step with the game.
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { saddled } from "../riding";
import { holdOf, makeHalberd, wield } from "../halberd";
import { KUNCI, stance as silatStance } from "../kunci";
import { Rig, type Anim } from "../models";
import { clamp, dist2D } from "../logic";
import { GESTURE, Poser, gestureWeight } from "../gesture";
import { landingDrop, mantlePose, stepLanding } from "../mantle";
import { SUMPIT_LEN } from "./tools";
import { FAR_DRAW, HORSE, HORSE_WARY, TORCH_AT, ARMS_ASTRIDE, type Guard, dropRiderView } from "./shared";
import type { Game } from "./index";

/** the obor in the left fist (upright, leaning forward and out), and as it was carried before (the saddle, the plain figure) */
const TORCH_TILT = new THREE.Euler(0.25, 0, -0.12);
const TORCH_TILT_SADDLE = new THREE.Euler(0.35, 0, 0);
/** how far above the fist the middle of the stick is (m) */
const TORCH_GRIP = 0.1;
const UP = new THREE.Vector3(0, 1, 0);
const _grip = new THREE.Vector3();
const _arm = new THREE.Vector3();
const _feet = new THREE.Vector3();
const _groupQ = new THREE.Quaternion();
const _swing = new THREE.Quaternion();

export const animation = {
  /** Swap the procedural figures for the loaded models (player and every guard that has none yet). */
  attachRigs(this: Game): void {
    const pt = this.rigs.pendekar;
    if (pt && !this.playerRig) {
      this.playerRig = new Rig(pt, cloneSkinned);
      this.player.figure.forEach((o) => (o.visible = false));
      this.player.group.add(this.playerRig.object);
      this.playerRig.play("idle", 0);
      const poser = new Poser(this.playerRig.object);
      this.poser = poser.able ? poser : null;
    }
    const st = this.rigs.berkuda;
    if (st && !this.saddleRig) {
      this.saddleRig = new Rig(st, cloneSkinned);
      this.saddle = saddled(this.saddleRig, this.player.group, HORSE.saddleY);
      this.saddleRig.object.visible = false;
    }
    this.showClothes();
    for (const g of this.guards) this.attachGuardRig(g);
    this.crowdView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan, ulama: this.rigs.ulama });
    this.homeView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan, cina: this.rigs.cina, gujerat: this.rigs.gujerat, ulama: this.rigs.ulama, penghulu: this.rigs.penghulu, pandai: this.rigs.pandai });
    this.courtView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan, penghulu: this.rigs.penghulu });
    this.streetView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan });
    this.companyView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan, pandai: this.rigs.pandai });
    // riders already on the road are made again with the model
    for (const v of this.riderViews.values()) dropRiderView(v);
    this.riderViews.clear();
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
      // past a gallop the legs go faster with the ground
      h.rig?.update(dt * Math.max(1, h.speed / h.spec.gallop), h.speed, h.spec.walk, h.spec.gallop, { ridden: h === this.horse, disturbed, night });
    }
    const p = this.p;
    // a throw or a pickup runs its time out with or without a model to show it
    const gest = this.gest;
    if (gest) {
      gest.t += dt;
      if (gest.t >= GESTURE[gest.kind].dur) this.gest = null;
    }
    const climb = this.climb;
    stepLanding(this.landing, { at: p, climb: climb && climb.t / climb.dur, grounded: p.grounded, vy: p.vy, free: !this.swim && !this.leap && !this.roll && !this.kuncian && !this.mounted && !this.rest }, dt);
    const pr = this.playerRig;
    if (pr) {
      this.stabT = Math.max(0, this.stabT - dt);
      this.hurtAnimT = Math.max(0, this.hurtAnimT - dt);
      this.greetT = this.chat ? Math.max(0, this.greetT - dt) : 0;
      let a: Anim;
      if (this.boat || this.horse || this.rest) a = "sit";
      else if (this.swim) a = p.moving || this.swim.under ? "swim" : "swimIdle";
      else if (this.greetT > 0) a = "salam";
      else if (this.kuncian) a = "kunci";
      else if (this.roll) a = "roll";
      else if (this.hurtAnimT > 0 && pr.has("hit")) a = "hit";
      else if (this.stabT > 0 && pr.has("stab")) a = this.swing?.heavy ? "heavy" : "stab";
      else if (this.charge !== null) a = "block";
      else if (this.parryT > 0) a = "tangkis";
      else if (climb && this.poser) a = this.crouched ? "crouchIdle" : "idle"; // the climb itself is laid over it (Poser.mantle)
      else if (this.leap || climb || (!p.grounded && pr.has("jump"))) a = "jump";
      else if (this.carrying) a = "carry";
      else if (this.phase !== "title" && this.crouched) a = p.moving ? "crouchWalk" : "crouchIdle";
      else a = p.moving ? (p.running ? "run" : "walk") : (this.phase === "playing" && silatStance(false, false, !!this.hostileNear(KUNCI.stance))) || "idle";
      pr.play(a, 0.12, a === this.playerKick);
      this.playerKick = null;
      // what the hands did over the clip last frame comes off before the mixer runs (gesture.ts)
      this.poser?.restore();
      // there is no clip for a sprint: the run, quicker
      pr.update(a === "run" && this.tenaga.sprint ? dt * 1.3 : dt);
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
      // the hands' own work over the clip: the obor held up, a throw, the sumpit at the mouth, a pickup. Not while
      // rolling, locked, climbing, leaping, resting or swimming: those clips have the arms
      const free = !astrideNow && !this.roll && !this.kuncian && !this.climb && !this.leap && !this.rest && !this.swim && this.phase !== "title";
      this.torchW = clamp(this.torchW + (free && this.heldTorch.visible ? dt : -dt) * 5, 0, 1);
      const poser = astrideNow ? null : this.poser;
      if (poser && climb) poser.mantle(climb, _feet.set(p.x, p.y, p.z), p.yaw, mantlePose(climb.t / climb.dur, climb.t, climb.to.y - climb.from.y, climb.to.y - p.y));
      // a run carries on through it, and a crouch is low already
      else if (free) poser?.land(p.yaw, landingDrop(this.landing) * (this.crouched ? 0.3 : p.moving ? 0.7 : 1));
      poser?.apply({ yaw: p.yaw, torch: this.torchW, gest: free ? this.gest : null, feetY: p.y });
      this.holdTorch(astrideNow, free);
      this.holdSumpit(!!poser && free);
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

  /**
   * The obor in the hand: in the saddle at the rein hand's fist; on foot in the left fist, upright and leaning a little
   * forward and out, swung along the forearm while it is thrown; with the plain figure at its side.
   */
  holdTorch(this: Game, astride: boolean, free: boolean): void {
    const t = this.heldTorch;
    if (astride) {
      t.position.copy(this.saddle!.fist).y += 0.12;
      t.quaternion.setFromEuler(TORCH_TILT_SADDLE);
      return;
    }
    const poser = this.poser;
    if (!poser || !poser.grip("l", _grip)) {
      t.position.copy(TORCH_AT);
      t.quaternion.setFromEuler(TORCH_TILT_SADDLE);
      return;
    }
    const g = this.gest;
    const group = this.player.group;
    group.getWorldQuaternion(_groupQ).invert();
    t.quaternion.setFromEuler(TORCH_TILT);
    if (free && g?.kind === "throw" && g.side === "l" && poser.forearm("l", _arm)) {
      // thrown: it goes with the forearm, like a club
      _swing.setFromUnitVectors(UP, _arm.applyQuaternion(_groupQ));
      t.quaternion.slerp(_swing, gestureWeight(g));
    }
    // the fist holds it a little below the middle of the stick
    t.position.copy(group.worldToLocal(_grip)).add(_arm.set(0, TORCH_GRIP, 0).applyQuaternion(t.quaternion));
  },

  /** The sumpit up at the mouth along the aim while a dart is blown, else on the back where it is carried. */
  holdSumpit(this: Game, posed: boolean): void {
    const v = this.armsView;
    const g = this.gest;
    const up = posed && g?.kind === "blow" && !!this.poser?.piped && gestureWeight(g) > 0.35 && this.wallet.arms.includes("sumpit");
    if (up) {
      this.sumpitRest ??= { p: v.sumpit.position.clone(), q: v.sumpit.quaternion.clone() };
      const poser = this.poser!;
      v.group.updateWorldMatrix(true, false);
      _grip.copy(poser.mouth).addScaledVector(poser.pipeDir, SUMPIT_LEN / 2 - 0.02);
      v.sumpit.position.copy(v.group.worldToLocal(_grip));
      v.group.getWorldQuaternion(_groupQ).invert();
      v.sumpit.quaternion.setFromUnitVectors(UP, _arm.copy(poser.pipeDir).applyQuaternion(_groupQ));
      v.sumpit.visible = true;
    } else if (this.sumpitRest) {
      v.sumpit.position.copy(this.sumpitRest.p);
      v.sumpit.quaternion.copy(this.sumpitRest.q);
      this.sumpitRest = null;
      this.showArms();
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
