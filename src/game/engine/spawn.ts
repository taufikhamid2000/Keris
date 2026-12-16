// Putting a level's people and things in their starting places.
import * as THREE from "three";
import { type GuardDef } from "../levels";
import { newBrain, yawTo } from "../logic";
import { PathAgent } from "../nav";
import { newLanding } from "../mantle";
import { newStamina } from "../stamina";
import { putOutFire } from "../campfire";
import { TORCH, TOOL, VIS, GUARD_HP, type Guard, groundHeight, makeGuardFigure, makeConeGeo } from "./shared";
import type { Game } from "./index";

export const spawn = {
  // ------------------------------------------------------------------ setup

  makeGuard(this: Game, waypoints: GuardDef["waypoints"], isTarget: boolean, id: number): Guard {
    const fig = makeGuardFigure(isTarget);
    const silhouette = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.45, 1.1, 4, 8),
      new THREE.MeshBasicMaterial({
        color: isTarget ? 0xffd24a : 0xff5a4a,
        transparent: true,
        opacity: 0.85,
        depthFunc: THREE.GreaterDepth,
        depthWrite: false,
      }),
    );
    silhouette.position.y = 1.0;
    silhouette.visible = false;
    silhouette.renderOrder = 5;
    fig.group.add(silhouette);

    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }),
    );
    marker.position.y = 2.7;
    marker.renderOrder = 999;
    marker.visible = false;
    fig.group.add(marker);

    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const cone = new THREE.Mesh(makeConeGeo(VIS.range, VIS.halfAngle), coneMat);
    cone.position.y = 0.06;
    cone.visible = false;
    fig.group.add(cone);

    if (isTarget) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 40, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.18, depthWrite: false }),
      );
      beam.position.y = 20;
      fig.group.add(beam);
      beam.name = "beam";
    }

    this.scene.add(fig.group);
    const guard: Guard = {
      id,
      isTarget,
      group: fig.group,
      body: fig.body,
      figure: fig.figure,
      rig: null,
      px: waypoints[0].x,
      pz: waypoints[0].z,
      silhouette,
      marker,
      cone,
      coneMat,
      x: waypoints[0].x,
      z: waypoints[0].z,
      yaw: 0,
      brain: newBrain(),
      meter: 0,
      waypoints,
      wp: 1 % waypoints.length,
      wait: 0,
      stun: 0,
      dead: false,
      fall: 0,
      y: waypoints[0].y ?? 0,
      vy: 0,
      climb: null,
      lastKnownY: 0,
      bodyMeter: 0,
      hp: GUARD_HP,
      atk: null,
      atkCd: 0,
      stagger: 0,
      flinch: 0,
      lastFlinch: -9,
      animKick: null,
      bodyTarget: null,
      carried: false,
      discovered: false,
      lastKnown: null,
      investigate: null,
      investigateY: 0,
      agent: new PathAgent(this.nav),
      noiseFlag: false,
      seesPlayer: false,
    };
    this.attachGuardRig(guard);
    return guard;
  },

  resetWorld(this: Game, spawn?: { x: number; z: number; rotY: number }): void {
    const s = spawn ?? this.level.start;
    const yaw = spawn ? spawn.rotY : (3 * Math.PI) / 4;
    this.p = { x: s.x, y: spawn ? groundHeight(s.x, s.z, 1.0, this.level.colliders) : 0, z: s.z, vy: 0, grounded: true, yaw, moving: false, running: false };
    this.camYaw = yaw;
    this.camPitch = 0.35;
    this.tenaga = newStamina();
    this.climb = null;
    this.leap = null;
    this.landing = newLanding();
    this.eagle = false;
    this.ghaib.reset();
    this.knives = this.maxKnives;
    this.knifeCd = 0;
    this.stones = TOOL.stones;
    this.pepper = TOOL.pepper;
    this.darts = 0;
    this.dartsFilled = false;
    this.torches = TORCH.carry;
    for (const b of this.burning) b.mesh.removeFromParent();
    this.burning = [];
    this.clearFlights();
    this.stopFishing();
    putOutFire(this.scene);
    for (const c of this.carcasses) c.mesh.removeFromParent();
    this.carcasses = [];
    this.fillDarts();
    this.wheel = null;
    this.hp = this.maxHp;
    this.hurtT = 99;
    this.hurtAnimT = 0;
    this.roll = null;
    this.kuncian = null;
    this.rollCd = 0;
    this.parryT = 0;
    this.parryCd = 0;
    this.swing = null;
    this.charge = null;
    this.stabT = 0;
    this.objective = "main";
    this.taken = false;
    this.detected = false;
    if (this.loot) this.loot.visible = true;
    if (this.charm) this.charm.group.visible = !this.charmFound;
    this.charmPopT = null;
    this.charm?.group.scale.setScalar(1);
    this.feel.reset();
    this.camLookY = null;
    this.hidden = false;
    this.carrying = null;
    this.boat = null;
    for (const b of this.boats) Object.assign(b, { ...b.home, speed: 0 });
    this.horse = null;
    this.swim = null;
    for (const h of this.horses) Object.assign(h, { ...h.home, y: 0, speed: 0 });
    this.crouchToggle = false;
    this.rest = null;
    this.lowCeiling = false;
    this.toastText = "";
    this.pantun.reset();
    (this.level.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0;
    for (const g of this.guards) {
      g.x = g.waypoints[0].x;
      g.z = g.waypoints[0].z;
      g.y = g.waypoints[0].y ?? 0;
      g.wp = 1 % g.waypoints.length;
      g.yaw = yawTo(g, g.waypoints[g.wp]);
      g.brain = newBrain();
      g.meter = 0;
      g.stun = 0;
      g.pop = undefined;
      g.hp = GUARD_HP;
      g.atk = null;
      g.atkCd = 0;
      g.stagger = 0;
      g.flinch = 0;
      g.lastFlinch = -9;
      g.dead = false;
      g.fall = 0;
      g.wait = 0;
      g.lastKnown = null;
      g.lastKnownY = 0;
      g.investigateY = 0;
      g.agent.reset();
      g.y = 0;
      g.vy = 0;
      g.climb = null;
      g.bodyMeter = 0;
      g.bodyTarget = null;
      g.carried = false;
      g.discovered = false;
      g.investigate = null;
      g.noiseFlag = false;
      g.group.rotation.x = 0;
      g.group.visible = true;
    }
    this.syncMeshes();
  },
};

export type SpawnSystem = typeof spawn;
