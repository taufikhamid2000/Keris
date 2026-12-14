// Objectives, loot, amulets, journal places and how a run is judged.
import * as THREE from "three";
import { missionText } from "../levels";
import { dist2D } from "../logic";
import { amuletForLevel, amuletSpot } from "../amulets";
import { placesAt } from "../kitab";
import { hudMsg } from "../hudMsg";
import { std, add, shadowMesh } from "./shared";
import type { Game } from "./index";

export const objectives = {
  applyTargetCheckpoint(this: Game): void {
    const o = this.def.objective;
    if (o.kind === "steal") {
      this.taken = true;
      if (this.loot) this.loot.visible = false;
      this.p.x = o.at.x;
      this.p.z = o.at.z;
      this.p.y = o.at.y;
    } else {
      const t = this.guards.find((g) => g.isTarget);
      if (!t) return;
      t.dead = true;
      this.p.x = t.x;
      this.p.z = t.z;
    }
    this.objective = "escape";
    (this.level.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0.35;
    this.syncMeshes();
  },

  /** The level's objective is done: open the escape, save the checkpoint. */
  completeObjective(this: Game): void {
    this.objective = "escape";
    (this.level.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0.35;
    this.toast(missionText(this.lang, this.def, "targetDown") ?? this.level.text.targetDown);
    this.chron.add({ k: "objective" });
    this.dalang.cue("checkpoint");
    this.cb.onCheckpoint?.("target");
  },

  /** A small chest with a gold band and a faint glow, for steal objectives; part of the level root so it is disposed with it. */
  buildLoot(this: Game): THREE.Group | null {
    const o = this.def.objective;
    if (o.kind !== "steal") return null;
    const g = new THREE.Group();
    add(g, shadowMesh(new THREE.BoxGeometry(0.8, 0.45, 0.5), std(0x5a3a1e)), 0, 0.23);
    add(g, shadowMesh(new THREE.BoxGeometry(0.82, 0.08, 0.52), std(0xd9a93a, { metalness: 0.6, roughness: 0.4 })), 0, 0.32);
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.18, depthWrite: false })), 0, 0.3);
    g.position.set(o.at.x, o.at.y, o.at.z);
    this.level.root.add(g);
    return g;
  },

  /** The mission's tangkal: a small gold pendant turning above its haystack or bush, with a faint glow; part of the level root. */
  buildCharm(this: Game): { group: THREE.Group<THREE.Object3DEventMap>; x: number; z: number; id: string; name: string; } | null {
    const a = amuletForLevel(this.def.id);
    const at = a && amuletSpot(this.def);
    if (!a || !at) return null;
    const g = new THREE.Group();
    const gold = std(0xe0b040, { metalness: 0.7, roughness: 0.35, emissive: 0x6a4a10 });
    add(g, new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), gold), 0, 0.22);
    add(g, new THREE.Mesh(new THREE.OctahedronGeometry(0.11), gold));
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22, depthWrite: false })));
    g.position.set(at.x, 1.7, at.z);
    g.visible = !this.charmFound;
    this.level.root.add(g);
    return { group: g, x: at.x, z: at.z, id: a.id, name: a.name };
  },

  /** Whether the player already owns this mission's tangkal (then it is not on the map). */
  setAmuletFound(this: Game, found: boolean): void {
    this.charmFound = found;
    if (this.charmPopT !== null && !found) this.charmPopT = null;
    // a pickup pop still playing hides the charm itself when it ends
    if (this.charm && this.charmPopT === null) this.charm.group.visible = !found;
  },

  nearCharm(this: Game): boolean {
    const c = this.charm;
    return !!c && !this.charmFound && c.group.visible && dist2D(this.p, c) < 1.7 && this.p.y < 1.2;
  },

  /** steal objectives: the player is close enough to take the item */
  nearLoot(this: Game): boolean {
    const o = this.def.objective;
    return o.kind === "steal" && !this.taken && dist2D(this.p, o.at) < 1.4 && Math.abs(this.p.y - o.at.y) < 1.2;
  },

  /** A few times a second: any Kitab place the player is standing in for the first time gets a page. */
  checkKitab(this: Game, dt: number): void {
    this.kitabT -= dt;
    if (this.kitabT > 0) return;
    this.kitabT = 0.4;
    for (const pl of placesAt(this.p.x, this.p.y, this.p.z, this.def.id)) {
      if (this.kitab.has(pl.id)) continue;
      this.kitab.add(pl.id);
      this.toast(hudMsg("play.toast.kitab", { title: hudMsg(`kitab.place.${pl.id}.title`) }));
      this.cb.onKitab?.(pl.id);
    }
  },

  /** The win screen's wording: the mission's own, or on a wayang mission the dalang's ending for how it was played. */
  winText(this: Game): { title: string; body: string } {
    return (
      this.dalang.ending(this.run.alerts, this.lang) ?? {
        title: missionText(this.lang, this.def, "winTitle") ?? this.def.win.title,
        body: missionText(this.lang, this.def, "winBody") ?? this.def.win.body,
      }
    );
  },

  /** The puteri's tally of the current attempt (read when it is won). */
  ghaibTally(this: Game): import("../ghaib").Tally {
    return this.ghaib.tally(this.run.alerts);
  },
};

export type ObjectivesSystem = typeof objectives;
