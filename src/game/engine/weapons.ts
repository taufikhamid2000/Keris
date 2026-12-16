// The wallet, the weapon in hand and the clothes worn.
import * as THREE from "three";
import { wear } from "../cloth";
import { OUTFITS, type OutfitId } from "../outfit";
import type { Wallet } from "../trade";
import { cleanFishingWallet } from "../food";
import { DARTS, nextWeapon, type WeaponId } from "../weapons";
import { hudMsg } from "../hudMsg";
import type { Game } from "./index";

export const weapons = {
  // ---------------------------------------------------------------- talking, trading, the peti, a rummage

  /** The wallet from the save (and after it is reset). */
  setWallet(this: Game, w: Wallet): void {
    this.wallet = cleanFishingWallet(w);
    this.fillDarts();
    this.showArms();
    this.showClothes();
    this.hudTimer = 0;
  },

  setW(this: Game, w: Wallet): void {
    this.wallet = w;
    this.cb.onWallet?.(w);
    this.fillDarts();
    this.showArms();
    this.showClothes();
    this.hudTimer = 0;
  },

  /** a sumpit owned: a quiver of darts, once each time out */
  fillDarts(this: Game): void {
    if (this.dartsFilled || !this.wallet.arms.includes("sumpit")) return;
    this.dartsFilled = true;
    this.darts = Math.max(this.darts, DARTS);
  },

  showArms(this: Game): void {
    const v = this.armsView;
    const drawn = this.drawnT > 0;
    v.tombak.visible = this.wallet.wield === "tombak" && !drawn;
    v.parang.visible = this.wallet.wield === "parang" && !drawn;
    v.sumpit.visible = this.wallet.arms.includes("sumpit") && this.wallet.wield !== "tombak";
  },

  /**
   * The blade in hand: drawn while a fight is near, a strike readied or swung, a parry up or a palang forced; put
   * away a little after. It is set at the right hand (the rig's bone, or where the plain figure's hand is) and aimed
   * by what the player is doing: raised while readying, swept down through a cut, thrust out with the tombak, held
   * across for a parry.
   */
  stepHand(this: Game, dt: number): void {
    const fighting = !!this.swing || this.charge !== null || this.parryT > 0 || !!this.forcing || (!this.mounted && !this.swim && !!this.hostileNear(8));
    const was = this.drawnT > 0;
    this.drawnT = fighting ? 1.2 : Math.max(0, this.drawnT - dt);
    const drawn = this.drawnT > 0 && this.player.group.visible && !this.carrying && !this.swim && !this.climb;
    if (drawn !== was) this.showArms();
    const H = this.hand;
    // the right hand is busy throwing, at the sumpit or picking something up: the blade is put by for it
    H.group.visible = drawn && this.gest?.side !== "r";
    if (!H.group.visible) return;
    const id = this.wallet.wield;
    H.keris.visible = id === "keris";
    H.tombak.visible = id === "tombak";
    H.parang.visible = id === "parang";
    // the hand's place: the rig's right-hand bone, else the plain figure's side
    const rig = this.saddleRig?.object.visible ? this.saddleRig : this.playerRig;
    if (rig !== this.handBoneOf) {
      this.handBoneOf = rig;
      this.handBone = null;
      rig?.object.traverse((o) => {
        if (!this.handBone && /(righthand|^handr)$/i.test(o.name.replace(/[^a-z]/gi, ""))) this.handBone = o;
      });
    }
    const at = new THREE.Vector3();
    if (this.handBone) this.handBone.getWorldPosition(at);
    else this.player.group.localToWorld(at.set(-0.32, 1.0, 0.3));
    // the aim: pitch 0 points the blade up, PI/2 straight ahead
    const w = this.wpn;
    let pitch = 0.75;
    let push = 0;
    let roll = 0;
    const sw = this.swing;
    if (sw) {
      const dur = sw.heavy ? w.heavyDur : w.dur;
      const hitAt = sw.heavy ? w.heavyHitAt : w.hitAt;
      const k = sw.t < hitAt ? sw.t / hitAt : 1 - (sw.t - hitAt) / Math.max(0.01, dur - hitAt);
      if (id === "tombak") {
        // a thrust: level, out and back
        pitch = Math.PI / 2;
        push = Math.max(0, k) * (sw.heavy ? 0.8 : 0.55);
      } else {
        // a cut: from raised behind down through the front
        const from = sw.heavy ? -0.9 : -0.3;
        const to = Math.PI / 2 + 0.5;
        pitch = sw.t < hitAt ? from + (to - from) * k : to - (to - 0.75) * (1 - k);
      }
    } else if (this.charge !== null) {
      // readying a heavy blow: drawn back, and further the longer it is held
      const k = Math.min(1, this.charge / w.hold);
      pitch = id === "tombak" ? Math.PI / 2 - 0.2 : 0.4 - 1.3 * k;
      push = id === "tombak" ? -0.35 * k : 0;
    } else if (this.parryT > 0) {
      pitch = 0.2;
      roll = Math.PI / 2 - 0.2;
    }
    const yaw = this.p.yaw;
    H.group.position.set(at.x + Math.sin(yaw) * push, at.y, at.z + Math.cos(yaw) * push);
    H.group.rotation.set(pitch, yaw, roll, "YXZ");
  },

  /** The clothes worn, on the player's figure and the one in the saddle (once each is loaded). */
  showClothes(this: Game): void {
    const id = this.wallet.wear;
    for (const rig of [this.playerRig, this.saddleRig]) {
      if (!rig || (rig.object.userData.wears ?? "pendekar") === id) continue;
      rig.object.userData.wears = id;
      wear(rig.object, OUTFITS[id]);
    }
  },

  /** Change into this set (the pause menu's gear tab). */
  wearOutfit(this: Game, id: OutfitId): void {
    if (id === this.wallet.wear || (id !== "pendekar" && !this.wallet.clothes.includes(id))) return;
    this.setW({ ...this.wallet, wear: id });
  },

  /** B / right stick click: the next blade owned. Not mid-strike. */
  switchWeapon(this: Game): void {
    if (this.swing || this.charge !== null) return;
    this.wieldWeapon(nextWeapon(this.wallet.arms, this.wallet.wield));
  },

  /** Take this blade in hand (the pause menu's gear tab, or B). */
  wieldWeapon(this: Game, id: WeaponId): void {
    if (id !== "keris" && !this.wallet.arms.includes(id)) return;
    if (id === this.wallet.wield) return;
    this.setW({ ...this.wallet, wield: id });
    this.toast(hudMsg("play.toast.weapon." + id));
  },
};

export type WeaponsSystem = typeof weapons;
