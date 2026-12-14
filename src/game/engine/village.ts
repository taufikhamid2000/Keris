// Village life: prayer, silat practice and torches.
import * as THREE from "three";
import { variants } from "../tx";
import { GESTURE } from "../gesture";
import { t as tr } from "../i18n";
import { HALL_NAMES, PRAYER, SILAT, dayNumber, isFriday, prayerAt, silatOn, silatSoon } from "../prayer";
import { seeded } from "../folk";
import { Gelanggang } from "../gelanggang";
import { DAY, dayFraction } from "../daycycle";
import { dist2D } from "../logic";
import { hudMsg } from "../hudMsg";
import { TORCH } from "./shared";
import { townOf } from "./townsfolk";
import type { Game } from "./index";

const FLAME_AT = new THREE.Vector3();

export const village = {
  // ---------------------------------------------------------------- the prayers and the gelanggang (prayer.ts)

  /**
   * The prayer hours: the beduk and the azan as one begins (within earshot of a hall); then the folk walk to the halls
   * round the player, sit in the rows until the iqamah and pray together behind the imam, and go home after
   * (jemaah.ts).
   */
  stepPrayer(this: Game, dt: number): void {
    const w = this.world;
    if (!w || this.def.world !== "melaka" || !this.jemaah) return;
    const p = this.p;
    const f = dayFraction(this.dayT);
    const day = dayNumber(this.dayT, DAY.length, DAY.start);
    const pr = prayerAt(f, isFriday(day));
    this.praying = !!pr;
    const key = pr ? `${day}:${pr.id}` : "";
    if (pr && key !== this.prayerKey && pr.since < PRAYER.gather * 0.15 && w.housesNear(p.x, p.z, PRAYER.hear, HALL_NAMES).length) {
      this.toast(hudMsg(`play.toast.prayer.${pr.id}`));
      if (this.talk.t <= 0) this.talk = { text: tr(this.lang, "prayer.azan"), t: 5, pri: 1 };
    }
    this.prayerKey = key;
    const now = pr && { key, id: pr.id, t: pr.since * DAY.length, gather: PRAYER.gather * DAY.length, last: PRAYER.last * DAY.length };
    this.jemaah.step(dt, p, now, this.homes?.own ?? -1, this.chat?.who ?? null);
  },

  /**
   * Silat in the gelanggang by the balairung, mornings and after Asar: the pesilat walk there beforehand, three pairs
   * go through the moves in turn with the guru before them calling them, and at the end (the afternoon's at the
   * Maghrib azan) they salam and walk off to the lanes (gelanggang.ts).
   */
  stepSilat(this: Game, dt: number): void {
    const w = this.world;
    if (!w || this.def.world !== "melaka" || !w.loaded || !this.crowd) return;
    const p = this.p;
    if (!this.gelanggang) {
      const b = w.placesNear(-406.7, -366.7, 700, new Set(["balairung"]))[0];
      if (!b) return;
      const spot = this.clearSpot(w, { x: b.x + 18, z: b.z + 12 }, 36, 6, 3);
      if (!spot) return;
      this.gelanggang = new Gelanggang(this.crowd, townOf(w), { ...spot, yaw: Math.atan2(b.x - spot.x, b.z - spot.z) }, seeded(this.def.seed + 17));
    }
    const g = this.gelanggang;
    const f = dayFraction(this.dayT);
    g.step(dt, p, silatOn(f) && !this.praying ? "on" : silatSoon(f) ? "soon" : null, this.chat?.who ?? null);
    // the guru calls the moves to the pairs at it
    this.guruT -= dt;
    if (g.guru && this.guruT <= 0 && this.talk.t <= 0 && dist2D(p, g.guru) < SILAT.hear) {
      this.guruT = 6 + Math.random() * 4;
      const lines = variants(this.lang, "silat.guru");
      if (lines.length) {
        this.talk = { text: lines[Math.floor(Math.random() * lines.length)], t: 3, pri: 0 };
        g.call();
      }
    }
  },

  /** the player in a torch's light (their own, a thrown one, a guard's): seen as by day */
  inTorchLight(this: Game): boolean {
    const p = this.p;
    if (this.heldTorch.visible) return true;
    if (this.burning.some((b) => b.mesh.visible && Math.hypot(b.x - p.x, b.z - p.z) < TORCH.lit)) return true;
    return this.guards.some((g) => !!g.torch?.visible && dist2D(g, p) < TORCH.lit);
  },

  /** Torches lit by night: the player's in hand (the obor picked), the thrown ones burning down, the patrols'. */
  stepTorches(this: Game, dt: number): void {
    const night = this.torchNight;
    // thrown with the left hand, the one in it goes (the last one too) as the throw lets go, and the next is lit after
    const g = this.gest;
    const inHand = g?.kind === "throw" && g.side === "l" ? g.t < GESTURE.throw.release : this.torches > 0;
    const lit = night && this.tool === "obor" && inHand && !this.swim && !this.boat && this.phase === "playing";
    if (lit && !this.heldTorch.visible) this.playCue?.("flame", 0.7);
    this.heldTorch.visible = lit;
    for (const g of this.guards) {
      if (!g.torch) continue;
      if (g.dead) this.dropGuardTorch(g);
      else g.torch.visible = night && g.stun <= 0;
    }
    for (const b of this.burning) b.t -= dt;
    for (const b of this.burning.filter((o) => o.t <= 0)) b.mesh.removeFromParent();
    this.burning = this.burning.filter((o) => o.t > 0);
    if (!this.torchLights.length) return;
    // the lights to the nearest flames
    const p = this.p;
    const src: { x: number; y: number; z: number; d: number }[] = [];
    // the held flame lights from where it is in the hand
    if (this.heldTorch.visible) {
      const at = (this.heldTorch.getObjectByName("api") ?? this.heldTorch).getWorldPosition(FLAME_AT);
      src.push({ x: at.x, y: at.y + 0.1, z: at.z, d: 0 });
    }
    for (const b of this.burning) if (b.mesh.visible) src.push({ x: b.x, y: b.y + 0.4, z: b.z, d: Math.hypot(b.x - p.x, b.z - p.z) });
    for (const g of this.guards) if (g.torch?.visible) src.push({ x: g.x, y: g.y + 1.8, z: g.z, d: dist2D(g, p) });
    src.sort((a, b) => a.d - b.d);
    this.torchLights.forEach((l, i) => {
      const s0 = src[i];
      if (!s0 || s0.d > 70) {
        l.intensity = 0;
        return;
      }
      l.position.set(s0.x, s0.y, s0.z);
      l.intensity = TORCH.glow * (0.85 + 0.15 * Math.sin(this.time * 17 + i * 2.3) * Math.sin(this.time * 7.1 + i));
    });
    const flick = 1 + 0.12 * Math.sin(this.time * 19);
    for (const o of [this.heldTorch, ...this.burning.map((b) => b.mesh)]) {
      const fl = o.getObjectByName("api");
      if (fl) fl.scale.setScalar(flick);
    }
  },
};

export type VillageSystem = typeof village;
