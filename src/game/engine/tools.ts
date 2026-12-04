// Thrown and aimed things: knives, stones, torches, darts and pepper.
import * as THREE from "three";
import { dist2D, raycastBoxes } from "../logic";
import { KICK } from "../feel";
import { toolName, type ToolId } from "../tools";
import { DART } from "../weapons";
import { hudMsg } from "../hudMsg";
import { TORCH, TOOL, type Guard, makeTorch } from "./shared";
import type { Game } from "./index";

export const tools = {
  pickTool(this: Game, id: ToolId): void {
    if (id !== this.tool) this.toast(toolName(this.lang, id));
    this.tool = id;
    this.hudTimer = 0;
  },

  /** A level's sanctuary (a place of worship): no blade, stone or pepper is used inside it. */
  inSanctuary(this: Game): boolean {
    const r = this.def.sanctuary;
    return !!r && Math.abs(this.p.x - r.x) < r.w / 2 && Math.abs(this.p.z - r.z) < r.d / 2;
  },

  useTool(this: Game): void {
    if (this.inSanctuary()) {
      this.toast(hudMsg("play.toast.sanctuary"));
      return;
    }
    if (this.tool === "knife") this.tryThrow();
    else if (this.tool === "stone") this.throwStone();
    else if (this.tool === "sumpit") this.shootDart();
    else if (this.tool === "obor") this.throwTorch();
    else this.throwPepper();
  },

  /** Camera aim point: the first wall or roof along the view, else the ground, at most 40 m out. */
  aimPoint(this: Game): THREE.Vector3 {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const o = this.camera.position;
    let t = 40;
    const wall = raycastBoxes({ x: o.x, y: o.y, z: o.z }, dir, this.level.colliders, t);
    if (wall !== null) t = wall;
    if (dir.y < -0.01) t = Math.min(t, o.y / -dir.y);
    return o.clone().addScaledVector(dir, t);
  },

  throwStone(this: Game): void {
    if (this.stones <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.stones--;
    this.knifeCd = 0.6;
    const hit = this.aimPoint();
    this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z), to: hit };
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, hit) >= TOOL.stoneHear) continue;
      this.hear(g, { x: hit.x, z: hit.z, y: hit.y });
      n++;
    }
    this.chron.add({ k: "tool", tool: "stone", hit: n });
    this.toast(hudMsg(n ? "play.toast.stoneHit" : "play.toast.stone"));
  },

  /** An obor thrown where the camera looks: it burns there a while, lighting the ground, and the guards near come to look. */
  throwTorch(this: Game): void {
    if (this.torches <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.torches--;
    this.knifeCd = 0.8;
    const hit = this.aimPoint();
    this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z), to: hit };
    const mesh = makeTorch(1);
    mesh.rotation.z = Math.PI / 2 - 0.25;
    mesh.position.set(hit.x, hit.y + 0.06, hit.z);
    this.scene.add(mesh);
    this.burning.push({ x: hit.x, y: hit.y, z: hit.z, t: TORCH.burn, mesh });
    if (this.burning.length > TORCH.thrown) this.burning.shift()!.mesh.removeFromParent();
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, hit) >= TORCH.hear) continue;
      this.hear(g, { x: hit.x, z: hit.z, y: hit.y });
      n++;
    }
    this.chron.add({ k: "tool", tool: "obor", hit: n });
    this.toast(hudMsg(n ? "play.toast.torchSeen" : "play.toast.torch"));
  },

  /** The sumpit: a silent dart along the view. The guard it finds sleeps; a miss makes no sound. */
  shootDart(this: Game): void {
    if (this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    if (!this.wallet.arms.includes("sumpit")) {
      this.toast(hudMsg("play.toast.noSumpit"));
      return;
    }
    if (this.darts <= 0) return;
    this.darts--;
    this.knifeCd = 0.9;
    const { o, dir, tMax, guard: hitGuard, t: tg } = this.aimRay(DART.range, 0.6);
    const prey = hitGuard ? null : this.preyOnRay(o, dir, tMax);
    if (prey) {
      this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.5, this.p.z), to: new THREE.Vector3(prey.a.x, prey.a.y + 0.2, prey.a.z) };
      this.huntKill(prey.a);
      return;
    }
    const hit = o.clone().addScaledVector(dir, hitGuard ? tg : tMax);
    this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.5, this.p.z), to: hit };
    this.chron.add({ k: "tool", tool: "sumpit", hit: hitGuard ? 1 : 0 });
    if (!hitGuard) {
      this.toast(hudMsg("play.toast.dartMiss"));
      return;
    }
    hitGuard.stun = Math.max(hitGuard.stun, DART.sleep);
    this.ghaib.onStun(hitGuard.id);
    hitGuard.atk = null;
    hitGuard.meter = 0;
    this.feel.kick(KICK.knifeStun);
    this.toast(hudMsg("play.toast.dart"));
  },

  throwPepper(this: Game): void {
    if (this.pepper <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.pepper--;
    this.knifeCd = 0.8;
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, this.p) > TOOL.pepperR || Math.abs(g.y - this.p.y) > 2) continue;
      g.stun = Math.max(g.stun, TOOL.pepperBlind);
      this.ghaib.onStun(g.id);
      this.say(g, "blind");
      g.atk = null;
      g.meter = 0;
      n++;
    }
    if (!this.puff) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xc8823a, transparent: true, opacity: 0.5, depthWrite: false }));
      this.scene.add(m);
      this.puff = { t: 0, mesh: m };
    }
    this.puff.t = 0;
    this.puff.mesh.position.set(this.p.x, this.p.y + 1.2, this.p.z);
    this.chron.add({ k: "tool", tool: "pepper", hit: n });
    this.toast(n ? hudMsg(n === 1 ? "play.toast.pepper.one" : "play.toast.pepper.many", { n }) : hudMsg("play.toast.pepper.none"));
  },

  /** Along the view to the first wall within range: the nearest living guard within r of the line on the way, and how far. */
  aimRay(this: Game, range: number, r: number): { o: THREE.Vector3; dir: THREE.Vector3; tMax: number; guard: Guard | null; t: number } {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const o = this.camera.position;
    let tMax = range;
    const wall = raycastBoxes({ x: o.x, y: o.y, z: o.z }, dir, this.level.colliders, tMax);
    if (wall !== null) tMax = wall;
    let guard: Guard | null = null;
    let tg = tMax;
    for (const g of this.guards) {
      if (g.dead) continue;
      const c = new THREE.Vector3(g.x, g.group.position.y + 1.1, g.z).sub(o);
      const t = c.dot(dir);
      if (t < 0 || t > tg) continue;
      if (c.addScaledVector(dir, -t).length() < r) {
        guard = g;
        tg = t;
      }
    }
    return { o, dir, tMax, guard, t: tg };
  },

  tryThrow(this: Game): void {
    if (this.knives <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.knives--;
    this.knifeCd = 0.8;
    const { o, dir, tMax, guard: hitGuard, t: tg } = this.aimRay(40, 0.8);
    const prey = hitGuard ? null : this.preyOnRay(o, dir, tMax);
    if (prey) {
      this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z), to: new THREE.Vector3(prey.a.x, prey.a.y + 0.2, prey.a.z) };
      this.huntKill(prey.a);
      return;
    }
    const t = hitGuard ? tg : tMax;
    const hit = o.clone().addScaledVector(dir, t);
    const chest = new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z);
    this.knifeFly = { t: 0, from: chest, to: hit };
    this.chron.add({ k: "tool", tool: "knife", hit: hitGuard ? 1 : 0 });
    if (hitGuard) {
      hitGuard.stun = this.mods.knifeStun;
      this.ghaib.onStun(hitGuard.id);
      this.say(hitGuard, "stunned");
      hitGuard.atk = null;
      hitGuard.meter = 0;
      this.feel.kick(KICK.knifeStun);
      this.toast(hudMsg("play.toast.stunned"));
    } else {
      // clatter: guards near the landing point go and look
      for (const g of this.guards) if (!g.dead && dist2D(g, hit) < 11) this.hear(g, { x: hit.x, z: hit.z });
      this.toast(hudMsg("play.toast.distraction"));
    }
  },
};

export type ToolsSystem = typeof tools;
