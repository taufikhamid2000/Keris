// Village life: prayer, silat practice and torches.
import * as THREE from "three";
import { variants } from "../tx";
import { GESTURE } from "../gesture";
import { t as tr } from "../i18n";
import { toWorld } from "../homes";
import { HALLS, HALL_NAMES, PRAYER, SILAT, dayNumber, isFriday, prayerAt, prayerPose, rows, share, silatOn, silatPose } from "../prayer";
import type { Person } from "../folk";
import { DAY, dayFraction } from "../daycycle";
import { dist2D } from "../logic";
import { hudMsg } from "../hudMsg";
import { TORCH, terrainAt } from "./shared";
import type { Game } from "./index";

const FLAME_AT = new THREE.Vector3();

export const village = {
  // ---------------------------------------------------------------- the prayers and the gelanggang (prayer.ts)

  /** a still figure: someone at prayer or at silat */
  figure(this: Game, x: number, y: number, z: number, yaw: number): Person {
    return { road: 0, s: 0, dir: 1, side: 0, speed: 0, x, y, z, yaw, idle: 0, fear: 0, from: null, cower: false, pace: 0, pose: "idle" };
  },

  /**
   * The prayer hours: the beduk and the azan as one begins (within earshot of a hall), the halls round the player
   * filled in rows behind the imam, standing and sitting through the rakaat together, and the streets thinned.
   */
  stepPrayer(this: Game, dt: number): void {
    const w = this.world;
    if (!w || this.def.world !== "melaka") return;
    const p = this.p;
    const f = dayFraction(this.dayT);
    const day = dayNumber(this.dayT, DAY.length, DAY.start);
    const pr = prayerAt(f, isFriday(day));
    this.praying = !!pr;
    if (!pr) {
      if (this.jemaah.length) this.jemaah = [];
      this.prayerKey = this.prayerHalls = "";
      return;
    }
    const key = `${day}:${pr.id}`;
    if (key !== this.prayerKey) {
      this.prayerKey = key;
      this.prayerT = pr.k * PRAYER.last * DAY.length;
      if (pr.k < 0.1 && w.housesNear(p.x, p.z, PRAYER.hear, HALL_NAMES).length) {
        this.toast(hudMsg(`play.toast.prayer.${pr.id}`));
        if (this.talk.t <= 0) this.talk = { text: tr(this.lang, "prayer.azan"), t: 5, pri: 1 };
      }
    }
    this.prayerT += dt;
    const halls = w.housesNear(p.x, p.z, PRAYER.near, HALL_NAMES).filter((h) => share(h.asset, pr.id) > 0).slice(0, PRAYER.halls);
    const hk = halls.map((h) => h.i).join(",");
    if (hk !== this.prayerHalls) {
      this.prayerHalls = hk;
      this.jemaah = [];
      this.imams.clear();
      for (const h of halls) {
        const hall = HALLS[h.asset];
        const n = Math.min(PRAYER.most - this.jemaah.length, Math.round(hall.max * share(h.asset, pr.id)));
        const a = toWorld(h, 0, 0, 0);
        const b = toWorld(h, 0, 1, 0);
        const yaw = Math.atan2(b.x - a.x, b.z - a.z);
        for (const at of rows(h.asset, n)) {
          const q = toWorld(h, at.bx, at.by, hall.floor);
          const one = this.figure(q.x, q.y, q.z, yaw);
          if (at.imam) {
            this.imams.add(one);
            one.ulama = true;
          }
          this.jemaah.push(one);
        }
      }
    }
    for (const q of this.jemaah) q.pose = prayerPose(this.prayerT, this.imams.has(q));
  },

  /**
   * Silat in the gelanggang by the balairung, mornings and after Asar: three pairs going through the moves in turn,
   * the guru before them calling them. Only drawn when the player is near enough to see.
   */
  stepSilat(this: Game, dt: number): void {
    const w = this.world;
    if (!w || this.def.world !== "melaka" || !w.loaded) return;
    const p = this.p;
    if (!silatOn(dayFraction(this.dayT)) || this.praying) {
      if (this.silat.length) this.silat = [];
      return;
    }
    if (!this.silatAt) {
      const b = w.placesNear(-406.7, -366.7, 700, new Set(["balairung"]))[0];
      if (!b) return;
      const spot = this.clearSpot(w, { x: b.x + 18, z: b.z + 12 }, 36, 6, 3);
      if (!spot) return;
      this.silatAt = { ...spot, yaw: Math.atan2(b.x - spot.x, b.z - spot.z) };
    }
    const at = this.silatAt;
    if (dist2D(p, at) > SILAT.see) {
      if (this.silat.length) this.silat = [];
      return;
    }
    const fx = Math.sin(at.yaw);
    const fz = Math.cos(at.yaw);
    if (!this.silat.length) {
      // the guru at the head, facing the pairs; each pair faces across the gelanggang
      this.silat.push(this.figure(at.x + fx * 3, terrainAt(at.x + fx * 3, at.z + fz * 3), at.z + fz * 3, at.yaw + Math.PI));
      for (let i = 0; i < SILAT.pairs; i++) {
        const cx = at.x - fx * i * SILAT.gap;
        const cz = at.z - fz * i * SILAT.gap;
        for (const sd of [-1, 1]) {
          const x = cx + fz * sd * (SILAT.apart / 2);
          const z = cz - fx * sd * (SILAT.apart / 2);
          this.silat.push(this.figure(x, terrainAt(x, z), z, Math.atan2(cx - x, cz - z)));
        }
      }
    }
    this.silatT += dt;
    const beat = Math.floor(this.silatT / SILAT.beat);
    for (let i = 0; i < SILAT.pairs; i++) {
      const [a, b] = silatPose(beat, i);
      this.silat[1 + i * 2].pose = a;
      this.silat[2 + i * 2].pose = b;
    }
    this.guruT -= dt;
    if (this.guruT <= 0 && this.talk.t <= 0 && dist2D(p, at) < SILAT.hear) {
      this.guruT = 6 + Math.random() * 4;
      const lines = variants(this.lang, "silat.guru");
      if (lines.length) this.talk = { text: lines[Math.floor(Math.random() * lines.length)], t: 3, pri: 0 };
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
    this.heldTorch.visible = night && this.tool === "obor" && inHand && !this.swim && !this.boat && this.phase === "playing";
    for (const g of this.guards) if (g.torch) g.torch.visible = night && !g.dead && g.stun <= 0;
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
