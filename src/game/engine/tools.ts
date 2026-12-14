// Thrown and aimed things: knives, stones, torches, darts and pepper. Each is thrown with the arm (gesture.ts) and seen
// on its way: a knife or a dart straight to the mark, a stone or a burning obor in an arc, turning over. It leaves the
// hand when the throw lets go and lands where the aim fell; what it does there is settled when it is thrown.
import * as THREE from "three";
import { clamp, dist2D, raycastBoxes } from "../logic";
import { STEP_H } from "../body";
import { KICK } from "../feel";
import { toolName, type ToolId } from "../tools";
import { DART } from "../weapons";
import { hudMsg } from "../hudMsg";
import { GESTURE, type GestureKind, type Side } from "../gesture";
import { thrownVolume } from "../moveSounds";
import { TORCH, TOOL, type Burning, type Guard, groundHeight, makeTorch, terrainAt } from "./shared";
import type { Game } from "./index";

export type FlightKind = "knife" | "stone" | "obor" | "dart";

export interface Flight {
  kind: FlightKind;
  mesh: THREE.Object3D;
  /** it has left the hand; until then `wait` counts down to the throw's letting go */
  out: boolean;
  wait: number;
  /** seconds in the air, of `dur` */
  t: number;
  dur: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  fallTo: THREE.Vector3 | null;
  falling: boolean;
  /** the hand it leaves (null: the sumpit's far end) */
  side: Side | null;
  /** what happens as it lands (a thrown obor starts burning where it fell) */
  land: (() => void) | null;
  /** it found a man or a beast, not the ground */
  struck: boolean;
}

/** how fast each flies (m/s), how high it arcs (a share of the way, at most `top` m), and how fast it turns over (rad/s) */
const FLY: Record<FlightKind, { speed: number; arc: number; top: number; spin: number }> = {
  knife: { speed: 32, arc: 0.02, top: 0.5, spin: 0 },
  stone: { speed: 20, arc: 0.1, top: 2.5, spin: 14 },
  obor: { speed: 15, arc: 0.14, top: 3, spin: 9 },
  dart: { speed: 60, arc: 0, top: 0, spin: 0 },
};

/** the sumpit's length (makeArmsView): the dart leaves its far end */
export const SUMPIT_LEN = 1.8;

let looks: { iron: THREE.Material; wood: THREE.Material; stone: THREE.Material; kapok: THREE.Material; blade: THREE.BufferGeometry; hilt: THREE.BufferGeometry; rock: THREE.BufferGeometry; shaft: THREE.BufferGeometry; tuft: THREE.BufferGeometry } | null = null;

/** A thrown thing as it flies, pointing along +z (the knife and the dart) or standing along +y (the obor). */
function thrownMesh(kind: FlightKind): THREE.Object3D {
  if (kind === "obor") return makeTorch(0.9);
  looks ??= {
    iron: new THREE.MeshStandardMaterial({ color: 0xc4cad0, metalness: 0.7, roughness: 0.35 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.8 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.95, flatShading: true }),
    kapok: new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 1 }),
    blade: new THREE.BoxGeometry(0.016, 0.004, 0.17).translate(0, 0, 0.07),
    hilt: new THREE.BoxGeometry(0.022, 0.022, 0.08).translate(0, 0, -0.055),
    rock: new THREE.DodecahedronGeometry(0.05, 0),
    shaft: new THREE.CylinderGeometry(0.003, 0.003, 0.16, 4).rotateX(Math.PI / 2),
    tuft: new THREE.ConeGeometry(0.014, 0.03, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.085),
  };
  const L = looks;
  const g = new THREE.Group();
  if (kind === "knife") g.add(new THREE.Mesh(L.blade, L.iron), new THREE.Mesh(L.hilt, L.wood));
  else if (kind === "stone") g.add(new THREE.Mesh(L.rock, L.stone));
  else g.add(new THREE.Mesh(L.shaft, L.wood), new THREE.Mesh(L.tuft, L.kapok));
  return g;
}

const _way = new THREE.Vector3();
const _ahead = new THREE.Vector3();

export const tools = {
  /**
   * Begin a gesture with the hands (gesture.ts) toward a point, or along the view when there is none. Standing, the
   * player turns to it (loop.ts).
   */
  startGesture(this: Game, kind: GestureKind, side: Side, toward: THREE.Vector3 | null, at: THREE.Vector3 | null = null): void {
    const p = this.p;
    let yaw: number;
    let pitch = 0;
    if (toward && Math.hypot(toward.x - p.x, toward.z - p.z) > 0.05) {
      yaw = Math.atan2(toward.x - p.x, toward.z - p.z);
      pitch = Math.atan2(toward.y - (p.y + 1.6), Math.hypot(toward.x - p.x, toward.z - p.z));
    } else {
      this.camera.getWorldDirection(_way);
      yaw = Math.atan2(_way.x, _way.z);
      pitch = Math.asin(clamp(_way.y, -1, 1));
    }
    this.gest = { kind, t: 0, side, yaw, pitch: clamp(pitch, -0.9, 0.9), at: at ? at.clone() : null };
  },

  /** where a throw leaves from: the hand (the model's), the sumpit's far end, the fist in the saddle, else the chest */
  launchPoint(this: Game, side: Side | null, out: THREE.Vector3): THREE.Vector3 {
    const p = this.p;
    if (this.saddleRig?.object.visible && this.saddle) return this.player.group.localToWorld(out.copy(this.saddle.fist));
    if (this.poser && this.playerRig?.object.visible) {
      if (side === null && this.poser.piped) return out.copy(this.poser.mouth).addScaledVector(this.poser.pipeDir, SUMPIT_LEN);
      if (this.poser.grip(side ?? "r", out)) return out;
    }
    return out.set(p.x, p.y + 1.3, p.z);
  },

  /** Something thrown or shot, seen on its way to `to` from the hand, once the throw lets go. */
  fly(this: Game, kind: FlightKind, side: Side | null, to: THREE.Vector3, land: (() => void) | null = null, fallTo: THREE.Vector3 | null = null, struck = false): void {
    const mesh = thrownMesh(kind);
    mesh.visible = false;
    this.scene.add(mesh);
    const g = this.gest;
    // no model to throw it: it goes at once, from the chest
    const wait = g && this.poser && this.playerRig?.object.visible ? Math.max(0, GESTURE[g.kind].release - g.t) : 0;
    this.flights.push({ kind, mesh, out: false, wait, t: 0, dur: 0.2, from: new THREE.Vector3(), to: to.clone(), side, land, fallTo, falling: false, struck });
  },

  stepFlights(this: Game, dt: number): void {
    if (!this.flights.length) return;
    for (const f of this.flights) {
      if (!f.out) {
        f.wait -= dt;
        if (f.wait > 0) continue;
        f.out = true;
        this.launchPoint(f.side, f.from);
        f.dur = Math.max(0.08, f.from.distanceTo(f.to) / FLY[f.kind].speed);
        f.mesh.visible = true;
      }
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const fl = FLY[f.kind];
      const arc = f.falling ? 0 : Math.min(fl.top, fl.arc * f.from.distanceTo(f.to));
      f.mesh.position.lerpVectors(f.from, f.to, f.falling ? k * k : k);
      f.mesh.position.y += arc * 4 * k * (1 - k);
      // the way it is going now (the arc's slope included)
      _way.subVectors(f.to, f.from).divideScalar(f.dur);
      _way.y += (arc * 4 * (1 - 2 * k)) / f.dur;
      if (f.kind === "knife" || f.kind === "dart") f.mesh.lookAt(_ahead.copy(f.mesh.position).add(_way));
      else f.mesh.rotation.set(fl.spin * f.t, Math.atan2(_way.x, _way.z), 0, "YXZ");
      if (k >= 1) {
        if (f.fallTo) {
          f.from.copy(f.to);
          f.to.copy(f.fallTo);
          f.fallTo = null;
          f.falling = true;
          f.dur = Math.sqrt(2 * (f.from.y - f.to.y) / 20);
          f.t = 0;
          continue;
        }
        f.mesh.removeFromParent();
        this.landSound(f);
        f.land?.();
        f.land = null;
      }
    }
    this.flights = this.flights.filter((f) => f.mesh.parent);
  },

  /** What is heard as a thrown thing comes down: on a man, in the water, or on the ground. A dart makes no sound. */
  landSound(this: Game, f: Flight): void {
    if (!this.playCue || f.kind === "dart") return;
    const { x, y, z } = f.to;
    const far = thrownVolume(Math.hypot(x - this.p.x, y - this.p.y, z - this.p.z));
    if (f.struck) this.playCue("lightHit", far);
    else if (f.kind === "obor") this.playCue("flame", far);
    else this.playCue(this.waterAt(x, z) && y < this.waterY(x, z) + 0.15 ? "splash" : f.kind, far);
  },

  /** Clear what is in the air and what is being picked up (a new attempt, a gate). */
  clearFlights(this: Game): void {
    for (const f of this.flights) f.mesh.removeFromParent();
    this.flights = [];
    this.taking = [];
    this.gest = null;
  },

  /** What is picked up stays where it lies until the hand gets down to it (the pickup's grasp), then goes. */
  takeAway(this: Game, mesh: THREE.Object3D, remove: boolean): void {
    const g = this.gest;
    const t = g?.kind === "pick" && this.poser && this.playerRig?.object.visible ? Math.max(0, GESTURE.pick.release - g.t) : 0;
    if (t > 0) this.taking.push({ mesh, t, remove });
    else if (remove) mesh.removeFromParent();
    else mesh.visible = false;
  },

  stepTaking(this: Game, dt: number): void {
    if (!this.taking.length) return;
    for (const k of this.taking) {
      k.t -= dt;
      if (k.t > 0) continue;
      if (k.remove) k.mesh.removeFromParent();
      else k.mesh.visible = false;
    }
    this.taking = this.taking.filter((k) => k.t > 0);
  },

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

  /** How far along a ray it goes `deep` metres into the ground or the water, at most `max`. */
  groundAlong(this: Game, o: THREE.Vector3, dir: THREE.Vector3, max: number, deep = 0): number {
    const above = (t: number) => {
      const x = o.x + dir.x * t;
      const z = o.z + dir.z * t;
      return o.y + dir.y * t + deep > Math.max(terrainAt(x, z), this.world?.waterLevel(x, z) ?? -Infinity);
    };
    let a = 0;
    while (a < max) {
      let b = Math.min(max, a + 0.5);
      if (above(a) && !above(b)) {
        for (let i = 0; i < 8; i++) {
          const m = (a + b) / 2;
          if (above(m)) a = m;
          else b = m;
        }
        return b;
      }
      a = b;
    }
    return max;
  },

  /** Camera aim point: the first wall or roof along the view, else the ground, at most 40 m out. */
  aimPoint(this: Game): THREE.Vector3 {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const o = this.camera.position;
    let t = 40;
    const wall = raycastBoxes({ x: o.x, y: o.y, z: o.z }, dir, this.solid, t);
    if (wall !== null) t = wall;
    t = this.groundAlong(o, dir, t);
    return o.clone().addScaledVector(dir, t);
  },

  throwStone(this: Game): void {
    if (this.stones <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.stones--;
    this.knifeCd = 0.6;
    const hit = this.aimPoint();
    this.startGesture("throw", "r", hit);
    this.fly("stone", "r", hit);
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, hit) >= TOOL.stoneHear) continue;
      this.hear(g, { x: hit.x, z: hit.z, y: hit.y });
      n++;
    }
    this.chron.add({ k: "tool", tool: "stone", hit: n });
    this.toast(hudMsg(n ? "play.toast.stoneHit" : "play.toast.stone"));
  },

  /**
   * An obor thrown where the camera looks, with the left hand that holds it: it burns there a while once it lands,
   * lighting the ground, and the guards near come to look.
   */
  throwTorch(this: Game): void {
    if (this.torches <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.torches--;
    this.knifeCd = 0.8;
    const hit = this.aimPoint();
    const { x, z } = hit;
    // A wall or the end of the aiming ray may be above the first surface that can hold the torch.
    const y = Math.max(groundHeight(x, z, hit.y - STEP_H + 0.01, this.solid), this.world?.waterLevel(x, z) ?? -Infinity);
    const rest = new THREE.Vector3(x, y, z);
    this.startGesture("throw", "l", hit);
    this.fly("obor", "l", hit, () => {
      const mesh = makeTorch(1);
      mesh.rotation.z = Math.PI / 2 - 0.25;
      mesh.position.set(x, y + 0.06, z);
      this.scene.add(mesh);
      this.burning.push({ x, y, z, t: TORCH.burn, mesh });
      if (this.burning.length > TORCH.thrown) this.burning.shift()!.mesh.removeFromParent();
    }, hit.y - y > 0.03 ? rest : null);
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, rest) >= TORCH.hear) continue;
      this.hear(g, rest);
      n++;
    }
    this.chron.add({ k: "tool", tool: "obor", hit: n });
    this.toast(hudMsg(n ? "play.toast.torchSeen" : "play.toast.torch"));
  },

  /** an obor burning on the ground within reach (one thrown, or a fallen patrol's), once it has landed */
  nearTorch(this: Game): Burning | null {
    const p = this.p;
    let best: Burning | null = null;
    let bd: number = TORCH.reach;
    for (const b of this.burning) {
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (b.mesh.visible && d < bd && Math.abs(b.y - p.y) < 1.2) {
        bd = d;
        best = b;
      }
    }
    return best;
  },

  /** E by a burning obor: take it up again, into the hand that holds the obor (it goes back on the belt by day). */
  takeTorch(this: Game, b: Burning): void {
    if (this.torches >= TORCH.max) {
      this.toast(hudMsg("play.toast.torchFull"));
      return;
    }
    const at = new THREE.Vector3(b.x, b.y + 0.05, b.z);
    this.startGesture("pick", "r", at, at);
    this.takeAway(b.mesh, true);
    this.burning = this.burning.filter((o) => o !== b);
    this.torches++;
    if (this.tool !== "obor") this.pickTool("obor");
    this.toast(hudMsg("play.toast.torchTaken"));
  },

  /** A patrol who falls by night lets his obor go: it lies burning where it fell, to be taken up. */
  dropGuardTorch(this: Game, g: Guard): void {
    const t = g.torch;
    if (!t) return;
    g.torch = null;
    t.removeFromParent();
    if (!this.torchNight) return;
    const x = g.x + Math.cos(g.yaw) * 0.5;
    const z = g.z - Math.sin(g.yaw) * 0.5;
    const mesh = makeTorch(1);
    mesh.rotation.set(0, g.yaw, Math.PI / 2 - 0.25);
    mesh.position.set(x, g.y + 0.06, z);
    this.scene.add(mesh);
    this.burning.push({ x, y: g.y, z, t: TORCH.burn, mesh });
    if (this.burning.length > TORCH.thrown) this.burning.shift()!.mesh.removeFromParent();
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
    const { o, dir, tMax, reach, guard: hitGuard, t: tg } = this.aimRay(DART.range, 0.6);
    const prey = hitGuard ? null : this.preyOnRay(o, dir, reach);
    if (prey) {
      const at = new THREE.Vector3(prey.a.x, prey.a.y + 0.2, prey.a.z);
      this.startGesture("blow", "r", at);
      this.fly("dart", null, at);
      this.huntKill(prey.a);
      return;
    }
    const hit = o.clone().addScaledVector(dir, hitGuard ? tg : tMax);
    this.startGesture("blow", "r", hit);
    this.fly("dart", null, hit);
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
    this.startGesture("fling", "r", null);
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

  /**
   * Along the view to the first wall or the ground within range (tMax): the nearest living guard within r of the line on
   * the way, and how far. Bodies low on the ground or in the water are looked for a little past it, as far as `reach`.
   */
  aimRay(this: Game, range: number, r: number): { o: THREE.Vector3; dir: THREE.Vector3; tMax: number; reach: number; guard: Guard | null; t: number } {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const o = this.camera.position;
    let tMax = range;
    const wall = raycastBoxes({ x: o.x, y: o.y, z: o.z }, dir, this.solid, tMax);
    if (wall !== null) tMax = wall;
    const reach = this.groundAlong(o, dir, tMax, r);
    tMax = this.groundAlong(o, dir, tMax);
    let guard: Guard | null = null;
    let tg = reach;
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
    return { o, dir, tMax, reach, guard, t: tg };
  },

  tryThrow(this: Game): void {
    if (this.knives <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.knives--;
    this.knifeCd = 0.8;
    const { o, dir, tMax, reach, guard: hitGuard, t: tg } = this.aimRay(40, 0.8);
    const prey = hitGuard ? null : this.preyOnRay(o, dir, reach);
    if (prey) {
      const at = new THREE.Vector3(prey.a.x, prey.a.y + 0.2, prey.a.z);
      this.startGesture("throw", "r", at);
      this.fly("knife", "r", at, null, null, true);
      this.huntKill(prey.a);
      return;
    }
    const t = hitGuard ? tg : tMax;
    const hit = o.clone().addScaledVector(dir, t);
    this.startGesture("throw", "r", hit);
    this.fly("knife", "r", hit, null, null, !!hitGuard);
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
      for (const g of this.guards) if (!g.dead && dist2D(g, hit) < 11) this.hear(g, { x: hit.x, z: hit.z, y: hit.y });
      this.toast(hudMsg("play.toast.distraction"));
    }
  },
};

export type ToolsSystem = typeof tools;
