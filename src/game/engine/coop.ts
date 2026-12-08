// Two players: what the Kapitan sees and can do.
import * as THREE from "three";
import { dist2D, type GuardState } from "../logic";
import { KAPITAN, round1, type GuardTuple, type KapitanWorld } from "../kapitan";
import { hudMsg } from "../hudMsg";
import { groundHeight, std, add } from "./shared";
import { glowing } from "../glow";
import type { Game } from "./index";

export const coop = {
  /** The Kapitan's view: guards, pelita, and the pendekar only where a guard sees or last saw him. */
  kapitanSnapshot(this: Game): KapitanWorld {
    const live = this.phase === "playing" || this.phase === "paused";
    const seen = live && this.guards.some((g) => !g.dead && g.stun <= 0 && g.seesPlayer);
    if (seen) this.kap.seen = { x: this.p.x, z: this.p.z, t: this.run.time };
    const k = this.kap.seen;
    const o = this.def.objective;
    const tgt = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    const st: Record<GuardState, number> = { patrol: 0, suspicious: 1, search: 2, alert: 3 };
    return {
      epoch: this.kap.epoch,
      level: this.def.id,
      phase: this.phase,
      t: round1(this.run.time),
      guards: this.guards.map((g): GuardTuple => [
        g.id,
        round1(g.x),
        round1(g.z),
        Math.round(g.yaw * 100) / 100,
        st[g.brain.state],
        (g.dead ? 1 : 0) | (g.isTarget ? 2 : 0) | (g.stun > 0 ? 4 : 0) | (this.kap.orders.has(g) ? 8 : 0),
      ]),
      lanterns: this.kap.lanterns.map((l): [number, number] => [round1(l.x), round1(l.z)]),
      pendekar: k ? { x: round1(k.x), z: round1(k.z), seen, age: round1(this.run.time - k.t) } : null,
      objective: tgt ? { x: round1(tgt.x), z: round1(tgt.z) } : null,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      escape: this.objective === "escape",
    };
  },

  kapInside(this: Game, x: number, z: number): boolean {
    const b = this.def.bounds;
    return Number.isFinite(x) && Number.isFinite(z) && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
  },

  /** Light a pelita at (x, z): guards spot the pendekar faster inside its glow. */
  addLantern(this: Game, x: number, z: number): boolean {
    if (this.phase !== "playing" || !this.kapInside(x, z) || this.kap.lanterns.length >= KAPITAN.lanterns) return false;
    if (this.kap.lanterns.some((l) => Math.hypot(l.x - x, l.z - z) < KAPITAN.lanternGap)) return false;
    const obj = new THREE.Group();
    add(obj, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), std(0x3a2616)), 0, 1.1);
    add(obj, new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), glowing(new THREE.MeshBasicMaterial({ color: 0xffb347 }))), 0, 2.35);
    add(obj, new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.25, depthWrite: false })), 0, 2.35);
    const pool = add(
      obj,
      new THREE.Mesh(
        new THREE.CircleGeometry(KAPITAN.lanternR, 28),
        new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }),
      ),
      0,
      0.06,
    );
    pool.rotation.x = -Math.PI / 2;
    obj.position.set(x, groundHeight(x, z, 99, this.level.colliders), z);
    this.scene.add(obj);
    this.kap.lanterns.push({ x, z, obj });
    if (dist2D(this.p, { x, z }) < 30) this.toast(hudMsg("play.toast.pelita"));
    return true;
  },

  /** Send guard `id` to look at (x, z), as if he heard something there. */
  sendGuard(this: Game, id: number, x: number, z: number): boolean {
    const g = this.guards.find((o) => o.id === id);
    if (this.phase !== "playing" || !g || g.dead || g.carried || g.stun > 0 || g.brain.state === "alert" || !this.kapInside(x, z)) return false;
    // heard from the next frame on (stepKapitan)
    this.kap.orders.set(g, { x, z, until: this.run.time + KAPITAN.orderTime, hold: false });
    return true;
  },

  /** The kentung: every free guard turns suspicious for a while, toward where the pendekar was last seen if that is near him. Returns how many heard it. */
  soundAlarm(this: Game): number {
    if (this.phase !== "playing") return 0;
    const at = this.kap.seen;
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || g.carried || g.stun > 0 || g.brain.state === "alert") continue;
      const pt = at && dist2D(g, at) < 40 ? { x: at.x, z: at.z } : { x: g.x, z: g.z };
      this.kap.orders.set(g, { ...pt, until: this.run.time + KAPITAN.alarmHold, hold: true });
      n++;
    }
    if (n) this.toast(hudMsg("play.toast.kentung"));
    return n;
  },

  /** Runs after footsteps and thrown tools are heard: a real noise this frame (noiseFlag) wins over the Kapitan's order. */
  stepKapitan(this: Game): void {
    for (const [g, o] of this.kap.orders) {
      if (g.dead || g.stun > 0 || g.noiseFlag || g.brain.state === "alert" || this.run.time > o.until || (!o.hold && dist2D(g, o) < 2)) this.kap.orders.delete(g);
      else this.hear(g, { x: o.x, z: o.z, y: 0 });
    }
  },

  /** detection multiplier: inside a pelita's glow the pendekar is spotted faster */
  kapitanLight(this: Game): 1 | 1.8 {
    return this.kap.lanterns.some((l) => Math.hypot(l.x - this.p.x, l.z - this.p.z) < KAPITAN.lanternR) ? KAPITAN.lanternBoost : 1;
  },

  /** Put out the pelita and forget orders; a new attempt (newEpoch) gives the Kapitan his powers back. */
  clearKapitan(this: Game, newEpoch: boolean): void {
    for (const l of this.kap.lanterns) {
      this.scene.remove(l.obj);
      l.obj.traverse((m) => {
        const mesh = m as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose?.();
      });
    }
    this.kap.lanterns = [];
    this.kap.orders.clear();
    this.kap.seen = null;
    if (newEpoch) this.kap.epoch++;
  },
};

export type CoopSystem = typeof coop;
