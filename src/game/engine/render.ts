// Drawing a frame: camera and scene.
import * as THREE from "three";
import { cullFoliage } from "../level";
import { wind } from "../plants";
import { night, dayAt } from "../motion";
import { dayFraction, skyAt } from "../daycycle";
import { HAZE, hazeAt, writeHaze } from "../haze";
import { STATIONED } from "../workProps";
import { clamp, dist2D, raycastBoxes, wrapAngle } from "../logic";
import { QUALITY } from "../touch";
import { FEEL, charmPop, markerPopScale } from "../feel";
import { floodShare } from "../tide";
import { applyTide, seaSurface } from "../tideScene";
import { acesInverse } from "../tone";
import { GLOW } from "../glow";
import { FX } from "../postfx";
import { TOOL, MANGROVE, FOG_DUSK, FOG_EAGLE, FOG_MIST, MIST, FOG_GLOOM, WORLD_FOG, SWIM, AUTO_CAM, AUTO_CAM_MOUNTED, LIGHT, GUARD_ATK, HORSE, STATE_COLOR, terrainAt, CAM_LOOK, CAM_OFF, CAM_WANT } from "./shared";
import { CAM_FOV, TALK_CAM, aimDrop, ease, pastPeople, pickPlace, talkPlaces } from "../talkCam";
import type { Person } from "../folk";
import type { Game } from "./index";

const HEAD = new THREE.Vector3();
const AIM = new THREE.Vector3();

export const render = {
  /** where the face of the one spoken to is: their figure's own head, else about a grown person's height */
  faceOf(this: Game, q: Person, out: THREE.Vector3): void {
    if ([this.streetView, this.companyView, this.boatView, this.homeView, this.crowdView].some((v) => v?.head(q, out))) out.y += 0.08;
    else out.set(q.x, q.y + 1.55 * (q.size ?? 1), q.z);
  },

  /** While the player talks to someone the camera comes in over their shoulder onto that one's face, and goes back after. */
  faceCam(this: Game, dt: number, look: THREE.Vector3): void {
    const who = this.chat?.who ?? null;
    let v = this.talkView;
    if (v && v.who !== who) v.who.saying = undefined;
    if (who && v?.who !== who) {
      const face = new THREE.Vector3();
      this.faceOf(who, face);
      const p = this.p;
      const others = [...(this.crowd?.people ?? []), ...(this.homes?.people ?? []), ...(this.company?.people ?? []), ...(this.street?.people ?? []), ...this.guards].filter((q) => !!q && q !== who) as { x: number; z: number }[];
      const at = pickPlace(talkPlaces({ x: p.x, y: p.y + 1.55, z: p.z }, face, this.camPos, who.pose && STATIONED.has(who.pose) ? who.yaw : undefined), face, (to, len) => {
        const way = { x: (to.x - face.x) / len, y: (to.y - face.y) / len, z: (to.z - face.z) / len };
        const wall = raycastBoxes(face, way, this.solid, len + TALK_CAM.wall);
        return Math.min(wall === null ? len : wall, pastPeople(face, to, len, others));
      });
      if (at) at.y = Math.max(at.y, terrainAt(at.x, at.z) + 0.4);
      v = this.talkView = { who, k: v?.k ?? 0, at: at && new THREE.Vector3(at.x, at.y, at.z), face };
    }
    if (!v) return;
    // gone somewhere else from the talk (a mission): nothing to come back from
    if (!who && v.at && dist2D(v.at, this.p) > 8) return this.dropFaceCam();
    const step = this.feel.reduce ? 1 : dt / TALK_CAM.ease;
    v.k = clamp(v.k + (who ? step : -step), 0, 1);
    if (!who && v.k <= 0) return this.dropFaceCam();
    if (!v.at) return;
    const cam = this.camera;
    if (who) {
      this.faceOf(who, HEAD);
      v.face.lerp(HEAD, 1 - Math.pow(0.05, dt));
    }
    const s = ease(v.k);
    const fov = cam.aspect < 1 ? TALK_CAM.fovTall : TALK_CAM.fov;
    AIM.copy(v.face);
    AIM.y -= aimDrop(v.at.distanceTo(v.face), fov);
    cam.position.lerp(v.at, s);
    cam.fov = CAM_FOV + (fov - CAM_FOV) * s;
    cam.updateProjectionMatrix();
    cam.lookAt(AIM.lerpVectors(look, AIM, s));
    // too near to see anything but the back of the player's own head
    if (Math.hypot(cam.position.x - this.p.x, cam.position.z - this.p.z) < 0.45) this.player.group.visible = false;
  },

  dropFaceCam(this: Game): void {
    if (this.talkView) this.talkView.who.saying = undefined;
    this.talkView = null;
    this.camera.fov = CAM_FOV;
    this.camera.updateProjectionMatrix();
  },

  render(this: Game, dt: number): void {
    const p = this.p;
    const ferry = this.phase === "intro" && !!this.boat;
    this.stepSky(ferry ? 0 : dt);
    this.followLights(dt);
    wind.value = this.time % 3600;
    night.value = this.skyLook?.dark ?? 0;
    dayAt.value = dayFraction(this.dayT);
    applyTide(this.level.tide, this.tide.k);
    this.syncMeshes();
    this.navDbg?.updatePaths(this.guards);

    const crouch = this.phase !== "title" && this.crouched;
    const bob = p.moving && p.grounded ? Math.sin(this.time * (p.running ? 13 : 8)) * 0.04 : 0;
    this.animateRigs(dt);
    this.voice();
    const still = !!this.chat;
    if (this.crowd && this.crowdView) this.crowdView.sync(this.crowd.people, dt, p, still);
    if (this.homes && this.homeView) this.homeView.sync(this.homes.people, dt, p, still);
    if (this.court && this.courtView) this.courtView.sync(this.court.people, dt, p, still);
    this.syncStreet(dt);
    this.syncKenalan(dt);
    this.boatView?.sync(this.boatPeople, dt, p);
    if (this.homes && this.doorView) this.doorView.sync(this.homes.doors);
    const w = this.world;
    if (w && this.fauna && this.faunaView) {
      const cam = this.camera.position;
      this.faunaView.sync(this.fauna.animals, this.time, cam, this.skyLook?.dark ?? 0, terrainAt, () => w.placesNear(cam.x, cam.z, 70, MANGROVE), this.fauna.crocs);
    }
    // the built-in figure squashes and bobs; a model has crouch and walk clips instead
    const rigged = !!this.playerRig;
    this.player.group.scale.y = crouch && !rigged ? 0.72 : 1;
    this.player.body.rotation.z = p.running ? 0.12 : 0;
    this.player.group.position.y = p.y + (rigged ? 0 : bob);
    this.player.group.visible = ferry || (this.phase !== "title" && this.phase !== "intro");
    this.stepHand(dt);
    // a ring on the water marks the swimmer (faint while diving, so you can still see where you are)
    if (this.swim && !this.ripple) {
      this.ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.7, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0.45, depthWrite: false }),
      );
      this.scene.add(this.ripple);
    }
    if (this.ripple) {
      this.ripple.visible = !!this.swim && this.player.group.visible;
      if (this.swim) {
        this.ripple.position.set(p.x, this.inSea(p.x, p.z) ? seaSurface(this.level.tide) + SWIM.seaY + 0.3 : this.waterY(p.x, p.z) + 0.09 + 0.05 * floodShare(this.tide.k), p.z);
        this.ripple.scale.setScalar(1 + 0.12 * Math.sin(this.time * 4));
        (this.ripple.material as THREE.MeshBasicMaterial).opacity = this.swim.under ? 0.15 : 0.45;
      }
    }

    for (const g of this.guards) {
      const showState = g.brain.state !== "patrol" && !g.dead;
      const showAll = this.eagle && !g.dead;
      g.silhouette.visible = showAll;
      g.cone.visible = showAll;
      g.marker.visible = showAll || showState;
      g.marker.rotation.y += dt * 2.5;
      const winding = g.atk !== null && g.atk < GUARD_ATK.windup;
      let mScale = winding ? 1.8 : 1 + Math.sin(this.time * 6) * 0.12 * (g.brain.state === "alert" ? 1.5 : 0.5);
      if (g.pop) {
        g.pop.t += dt;
        // noticing swells the marker past full size; losing you shrinks it away
        if (g.pop.t >= FEEL.markerPop) g.pop = undefined;
        else if (!winding) mScale *= markerPopScale(g.pop.t, g.pop.gain);
        if (g.pop && !g.pop.gain) g.marker.visible = !g.dead;
      }
      g.marker.scale.setScalar(mScale);
      const col = winding ? 0xffffff : g.stagger > 0 ? 0xffd24a : g.brain.state === "patrol" && g.isTarget ? 0xffd24a : STATE_COLOR[g.brain.state];
      (g.marker.material as THREE.MeshBasicMaterial).color.setHex(col);
      g.coneMat.color.setHex(col);
      const beam = g.group.getObjectByName("beam");
      if (beam) beam.visible = !g.dead;
    }

    // camera
    if (this.phase === "playing" || this.phase === "paused" || this.phase === "won" || this.phase === "lost") {
      // scratch vectors, reused every frame (CAM_LOOK, CAM_OFF, CAM_WANT below the class)
      // crouching and standing ease the view height instead of snapping it
      const lookH = crouch ? 1.1 : 1.55;
      this.camLookY = this.camLookY === null ? lookH : this.camLookY + (lookH - this.camLookY) * (1 - Math.pow(0.001, dt));
      const look = CAM_LOOK.set(p.x, p.y + this.camLookY, p.z);
      // swimming (and diving), keep the view on the water surface
      if (this.swim) look.y = Math.max(look.y, this.waterY(p.x, p.z) + 0.5);
      // auto-recenter: after a moment without look input, drift the camera behind the way he is moving.
      // Never while standing, rolling, climbing, fighting, in Mata Helang, or walking back toward the camera.
      this.lookIdle += dt;
      const mount = this.horse ?? this.boat;
      const A = mount ? AUTO_CAM_MOUNTED : AUTO_CAM;
      const going = mount ? Math.abs(mount.speed) > 0.3 : p.moving;
      if (this.autoCam && this.phase === "playing" && going && !this.roll && !this.climb && !this.swing && this.charge === null && !this.eagle && this.lookIdle > A.delay) {
        // a mount: where it is facing (backing up, the camera stays put); on foot: the way he walks
        const heading = mount ? mount.yaw : Math.atan2(this.moveDir.x, this.moveDir.z);
        const diff = wrapAngle(heading - this.camYaw);
        if (Math.abs(diff) < A.maxAngle && (!mount || mount.speed > 0)) {
          const ramp = Math.min(1, (this.lookIdle - A.delay) / A.ramp);
          this.camYaw += clamp(diff * A.rate * dt, -A.maxSpeed * dt, A.maxSpeed * dt) * ramp;
        }
      }
      const rx = -Math.cos(this.camYaw) * 0.45;
      const rz = Math.sin(this.camYaw) * 0.45;
      look.x += rx;
      look.z += rz;
      const dist = 5.4;
      const cp = Math.cos(this.camPitch);
      const off = CAM_OFF.set(-Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), -Math.cos(this.camYaw) * cp);
      const hit = raycastBoxes(look, off, this.solid, dist);
      const d = hit === null ? dist : Math.max(1.0, hit - 0.35);
      const want = CAM_WANT.copy(look).addScaledVector(off, d);
      want.y = Math.max(want.y, terrainAt(want.x, want.z) + 0.4);
      if (this.camPos.lengthSq() === 0) this.camPos.copy(want);
      this.camPos.lerp(want, 1 - Math.pow(0.0005, dt));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(look);
      this.faceCam(dt, look);
      // shake, roll and landing dip ride on top of the camera, never on the player (feel.ts)
      if (this.phase === "playing") {
        const f = this.feel.offset();
        if (f.x || f.y || f.roll || f.dip) {
          this.camera.translateX(f.x);
          this.camera.translateY(f.y + f.dip);
          this.camera.rotateZ(f.roll);
        }
      }
    }
    else if (this.talkView) this.dropFaceCam();
    this.sky.position.copy(this.camera.position);
    this.world?.stepMapArt();
    this.world?.update(this.camera.position, (this.scene.fog as THREE.Fog).far, (this.scene.fog as THREE.Fog).color, {
      wet: this.weather.soak,
      // the grass parts for him, on foot or in the saddle
      walker: this.phase === "title" || this.phase === "intro" || this.swim || this.boat ? null : { x: p.x, y: this.mounted ? p.y - HORSE.saddleY : p.y, z: p.z },
    });
    // the open sea takes the map's water once the terrain is in: depth-coloured, rippling, foam at the beaches (water.ts)
    const ww = this.world?.water;
    const sea = this.level.tide.sea;
    if (ww && sea.material !== ww.material) {
      (sea.material as THREE.Material).dispose();
      sea.material = ww.material;
    }

    // Mata Helang look: darker, bluish world so guards and cones stand out
    const e = this.eagle;
    const L = this.skyLook;
    const fog = this.scene.fog as THREE.Fog;
    if (L && !e) {
      // the open map's hour and weather
      this.renderer.toneMappingExposure = L.exposure;
      this.hemi.color.copy(L.hemiSky);
      this.hemi.groundColor.copy(L.hemiGround);
      this.hemi.intensity = L.hemiI;
      this.ambient.color.copy(L.amb);
      this.ambient.intensity = L.ambI;
      this.sun.color.copy(L.sun);
      this.sun.intensity = L.sunI;
      fog.color.copy(L.fog);
    } else {
      this.renderer.toneMappingExposure = e ? 0.85 : 1.2;
      this.hemi.intensity = e ? LIGHT.eagleHemi : LIGHT.hemi;
      this.ambient.intensity = e ? LIGHT.eagleAmbient : LIGHT.ambient;
      this.sun.intensity = e ? LIGHT.eagleSun : LIGHT.sun;
      fog.color.setHex(e ? FOG_EAGLE : FOG_DUSK);
    }
    // mountain mist: thickens north of the level's mistZ, and more so up the ledges
    const Q = QUALITY[this.quality];
    const mz = this.def.mistZ;
    const mist = mz === undefined ? 0 : clamp((this.p.z - mz) / MIST.ramp, 0, 1) * (0.7 + 0.3 * clamp(this.p.y / 12, 0, 1));
    const reach = this.world ? WORLD_FOG : 1;
    fog.near = Q.fogNear * reach * (1 - MIST.near * mist) * (L?.fogMul ?? 1);
    fog.far = Q.fogFar * reach * (1 - MIST.far * mist) * (L?.fogMul ?? 1);
    if (!e && mist > 0) fog.color.lerp(FOG_MIST, mist * 0.75);
    // gloom (a cave, a night level): dim the sun and sky fill, shorten the fog and darken it
    const gloom = this.def.gloom ?? 0;
    if (gloom > 0) {
      this.hemi.intensity *= 1 - 0.55 * gloom;
      this.ambient.intensity *= 1 - 0.4 * gloom;
      this.sun.intensity *= 1 - 0.6 * gloom;
      fog.near *= 1 - 0.5 * gloom;
      fog.far *= 1 - 0.45 * gloom;
      if (!e) fog.color.lerp(FOG_GLOOM, gloom);
    }
    // the haze (haze.ts): the open map's hour, or the district maps' fixed dusk. Mata Helang and the shadow play keep
    // three's plain fog in their own colour; the mountain mist and a gloomy level thin the haze toward the fog's colour.
    const haze = hazeAt(L ?? DISTRICT_DUSK, L ? dayFraction(this.dayT) : DISTRICT_DUSK_F, { skyBlend: !!L, graded: !!this.post });
    const plain = !!e || !!this.wayangLook?.active;
    const hazeAmount = plain ? 0 : (1 - 0.8 * mist) * (1 - gloom);
    // wayang kulit: the lit kelir's colour and depth, and the player's shadow thrown from the nearest blencong
    this.wayangLook?.frame(dt, fog, p, this.def.wayang, this.shade, this.player.group.visible && !this.swim);
    this.ghaib.render(dt, this.time, e, p, fog);
    // trees and rocks stop at the fog; ferns (small, and many) much sooner
    const fo = this.level.foliage;
    const cam = this.camera.position;
    cullFoliage(fo.treeGroup, cam, fog.far + 8);
    cullFoliage(fo.rockGroup, cam, fog.far);
    cullFoliage(fo.fernGroup, cam, Math.min(fog.far, 45));
    // the falls flow
    if (this.level.flow) this.level.flow.offset.y = (this.time * 0.9) % 1;

    // the hidden tangkal turns and bobs; once taken it swells, rises and fades out
    if (this.charm?.group.visible) {
      this.charm.group.rotation.y += dt * (this.charmPopT === null ? 1.6 : 7);
      this.charm.group.position.y = 1.7 + Math.sin(this.time * 2) * 0.08;
      if (this.charmPopT !== null) {
        this.charmPopT += dt;
        const pop = charmPop(this.charmPopT);
        this.charm.group.scale.setScalar(pop.scale);
        this.charm.group.position.y += pop.lift;
        if (this.charmPopT >= FEEL.charmPop) {
          this.charmPopT = null;
          this.charm.group.visible = false;
          this.charm.group.scale.setScalar(1);
        }
      }
    }
    // exit beam pulse
    const eb = this.level.exitBeam.material as THREE.MeshBasicMaterial;
    if (eb.opacity > 0) eb.opacity = 0.3 + Math.sin(this.time * 3) * 0.08;

    // pepper cloud: swells, then thins out
    if (this.puff) {
      const f = this.puff;
      f.t += dt;
      f.mesh.visible = f.t < 1.4;
      f.mesh.scale.setScalar(0.4 + Math.min(1, f.t / 0.35) * (TOOL.pepperR - 0.4));
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * Math.max(0, 1 - f.t / 1.4);
    }
    // knives, stones, obor and darts on their way (after the arms are posed, so each leaves the hand where it is)
    this.stepFlights(dt);
    this.stepTaking(dt);

    // the dome's clouds drift on, and with the High look it writes its colours through the tone map's inverse at this exposure
    const skyU = (this.sky.material as THREE.ShaderMaterial).uniforms;
    const ex = this.renderer.toneMappingExposure;
    skyU.uTime.value = this.time % 20000;
    skyU.uExposure.value = ex;
    skyU.uGlow.value = haze.glow;
    writeHaze(plain ? null : haze, hazeAmount, this.post ? ex : null, plain ? 0 : this.quality === "high" ? HAZE.facet : HAZE.facetLow);
    if (!this.post) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    // the shadow play is drawn flat, its colours as they are (and its blencong flames no brighter)
    const flat = !!this.wayangLook?.active;
    GLOW.value = this.post.bloom && !flat ? FX.glow : 1;
    // Three mixes fog in after its own tone map, so far hills faded into the sky's horizon. The High look tones the whole
    // picture at the end, so for the draw the fog takes whatever that map turns into the old colour, then gets it back.
    FOG_RAW.copy(fog.color);
    if (!flat) {
      const [r, g, b] = acesInverse([fog.color.r, fog.color.g, fog.color.b]);
      fog.color.setRGB(r / ex, g / ex, b / ex);
    }
    this.post.render(this.scene, this.camera, { exposure: ex, eagle: !!this.eagle, flat, fog: flat ? null : { near: fog.near, far: fog.far, amount: hazeAmount } });
    fog.color.copy(FOG_RAW);
  },
};

/** the district maps' fixed dusk, for their haze */
const DISTRICT_DUSK_F = 0.745;
const DISTRICT_DUSK = skyAt(DISTRICT_DUSK_F);

/** the frame's fog colour, kept while the High look draws with its stand-in */
const FOG_RAW = new THREE.Color();

export type RenderSystem = typeof render;
