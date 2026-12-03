// The horse: our own skinned model (props/kuda.glb, built by scripts/blender/horse.py), with a block horse standing in
// until it has loaded or when it is missing. Both face +z, feet on y = 0, about 2.4 long nose to tail, saddle ~1.43 high
// (the rider is placed by HORSE.saddleY and riding.ts). Standing, it has its own habits (horseLife.ts).
// Neck, head, tail and the legs are moved by a simple gait:
// legs by speed (walk is diagonal pairs, gallop bounds), body bob and pitch, head nod, plus an idle breath and tail sway.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { horseLife, type HorseCare } from "./horseLife";
import { loadBuilt } from "./models";

export interface HorseRig {
  object: THREE.Group;
  /** advance the gait; `walkSpeed` and `gallopSpeed` are the horse's own speed limits (m/s) */
  update(dt: number, speed: number, walkSpeed: number, gallopSpeed: number, care?: HorseCare): void;
  /** how far down it is lying, 0..1: it goes nowhere until it is up */
  down?(): number;
  /** how its back is moving under a rider */
  back?(): HorseBack;
  /** draw the reins to a rider's two hands (left first), in the horse's frame; with none, they are looped over the horn */
  rein?(hands: readonly THREE.Vector3[] | null): void;
  /** free what is this horse's own (the reins), when it is gone for good */
  dispose?(): void;
}

export interface HorseBack {
  /** carries a point on the standing horse's back to where that point is now, in the horse's frame */
  matrix: THREE.Matrix4;
  /** where the legs are in the stride, and how much of a walk and of a gallop it is, 0..1 */
  t: number;
  move: number;
  gal: number;
}

const COAT = new THREE.Color(0x6b4423);
const DARK = new THREE.Color(0x2b1d12);
const CLOTH = new THREE.Color(0x8c1c13);
let mat: THREE.MeshStandardMaterial | null = null;

function part(g: THREE.BufferGeometry, color: THREE.Color): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute("uv");
  const n = out.getAttribute("position").count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) color.toArray(c, i * 3);
  out.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return out;
}
const blob = (sx: number, sy: number, sz: number, x: number, y: number, z: number, color = COAT, rx = 0) => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  g.scale(sx, sy, sz);
  g.rotateX(rx);
  g.translate(x, y, z);
  return part(g, color);
};
/** a tapered limb hanging down from the origin */
const limb = (rTop: number, rBot: number, len: number, color: THREE.Color) => {
  const g = new THREE.CylinderGeometry(rTop, rBot, len, 6, 1);
  g.translate(0, -len / 2, 0);
  return part(g, color);
};

let template: THREE.Object3D | null = null;

/** Fetch the model once; true when horses built from now on will be it. */
export async function loadHorse(): Promise<boolean> {
  template ??= await loadBuilt("kuda");
  return !!template;
}

export function buildHorse(): HorseRig {
  return template ? skinnedHorse(template) : blockHorse();
}

/** where the legs are in their stride, shared by both horses */
function stride() {
  let t = 0;
  let idle = 0;
  return (dt: number, speed: number, walkSpeed: number, gallopSpeed: number) => {
    const s = Math.abs(speed);
    const going = s > 0.3;
    const move = going ? Math.min(1, s / walkSpeed) : 0;
    const gal = THREE.MathUtils.clamp((s - walkSpeed) / Math.max(gallopSpeed - walkSpeed, 1e-3), 0, 1);
    idle += dt;
    t += going ? dt * Math.PI * 2 * (0.9 * move + 1.4 * gal) : 0;
    return { t, idle, move, gal };
  };
}

/** how far the body sinks lying down, and the heights and spans it pitches about */
export const LIE = { drop: 0.7, pivot: 1.1, fore: 0.43, hind: 0.44 };

const ease = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** one clone of the model, its bones swung about the horse's own axes */
export function skinnedHorse(from: THREE.Object3D, life = horseLife(), start = Math.random() * 20): HorseRig {
  const object = new THREE.Group();
  const model = cloneSkinned(from);
  object.add(model);
  model.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      // bent far from its rest (lying, grazing), the rest-pose bounds would cull it wrongly
      o.frustumCulled = false;
    }
  });
  object.updateWorldMatrix(true, true);
  const X = new THREE.Vector3(1, 0, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const q = new THREE.Quaternion();
  /**
   * A bone turned from its rest about the horse's own axes: `pitch` about x (positive swings a leg back, lowers the neck),
   * `roll` about z (positive takes a hanging thing to the horse's left), `yaw` about the upright.
   */
  const joint = (name: string) => {
    const bone = model.getObjectByName(name);
    if (!bone) return () => {};
    const rest = bone.quaternion.clone();
    const inv = bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
    const [x, y, z] = [X, Y, Z].map((v) => v.clone().applyQuaternion(inv));
    return (pitch: number, roll = 0, yaw = 0) => {
      bone.quaternion.setFromAxisAngle(y, yaw).multiply(q.setFromAxisAngle(x, pitch)).multiply(q.setFromAxisAngle(z, roll)).multiply(rest);
    };
  };
  const neck = joint("neck");
  const neck2 = joint("neck2");
  const head = joint("head");
  const tail = joint("tail");
  const ears = [joint("ear_l"), joint("ear_r")];
  const legs = (["fl", "fr", "bl", "br"] as const).map((n) => {
    const front = n[0] === "f";
    const side = n[1] === "l" ? 1 : -1;
    // walk: diagonal pairs; gallop: fronts together, backs together, a beat behind
    return { n, front, side, phase: (n[1] === "r") === front ? 0 : Math.PI, up: joint("leg_" + n), low: joint("low_" + n), foot: joint("foot_" + n) };
  });
  const reins = reinsOf(object, model);
  const step = stride();
  const back: HorseBack = { matrix: new THREE.Matrix4(), t: 0, move: 0, gal: 0 };
  const one = new THREE.Vector3(1, 1, 1);
  const pivot = new THREE.Vector3(0, LIE.pivot, 0);
  const tipped = new THREE.Vector3();
  // each horse at its own point in everything that repeats
  let clock = start;
  return {
    object,
    down: () => Math.max(life.mood.downF, life.mood.downH),
    back: () => back,
    rein: reins.draw,
    dispose: reins.dispose,
    update(dt, speed, walkSpeed, gallopSpeed, care) {
      const { t, idle, move, gal } = step(dt, speed, walkSpeed, gallopSpeed);
      const m = life.step(dt, Math.abs(speed) > 0.3, gal, care);
      clock += dt;
      const downF = ease(m.downF);
      const downH = ease(m.downH);
      const down = (downF + downH) / 2;
      const breath = Math.sin(idle * 1.6);
      const pant = Math.sin(clock * 7.5) * m.tired;
      const graze = ease(m.graze);
      const rest = ease(m.rest);
      const scrape = Math.sin(clock * 8) * m.paw;

      // the body: the stride's bob, and sinking fore then hind when it lies (tipping about its middle)
      const tip = Math.atan((LIE.drop * (downF - downH)) / (LIE.fore + LIE.hind)) + Math.sin(t) * 0.04 * gal + graze * 0.11;
      tipped.copy(pivot).applyAxisAngle(X, tip);
      model.rotation.x = tip;
      model.rotation.z = -0.025 * rest + 0.07 * down;
      model.position.copy(pivot).sub(tipped);
      model.position.y += Math.abs(Math.sin(t)) * 0.04 * (move + gal) + breath * 0.004 - LIE.drop * down;
      // blowing: the flanks go in and out
      model.scale.x = 1 + 0.022 * pant + 0.004 * breath;

      const amp = 0.34 * move + 0.24 * gal;
      for (const l of legs) {
        const ph = t + (l.front ? 0 : 0.35 * gal) + l.phase * (1 - gal);
        // the leg folds while it comes forward through the air: the knee back, the hock the other way
        const lift = Math.max(0, -Math.cos(ph)) * (move + 0.7 * gal);
        let up = Math.sin(ph) * amp - (l.front ? 0.12 * lift : 0);
        let low = l.front ? 1.05 * lift : -0.45 * lift;
        let foot = 0.7 * lift;
        // the legs stay upright under a tipped body
        up -= tip;
        if (l.front) up += l.side * 0.15 * graze * (l.side > 0 ? -1 : -0.8);
        if (l.n === "fr") {
          up -= (0.26 + 0.2 * Math.sin(clock * 8)) * m.paw;
          low += (0.75 - 0.55 * Math.cos(clock * 8)) * m.paw;
          foot += 0.4 * m.paw;
        }
        if (l.n === "bl") {
          up -= 0.2 * rest;
          low += 0.16 * rest;
          foot += 0.75 * rest;
        }
        // folded under it: the forelegs knees first with the cannons back, the hind cannons forward beside the belly
        const d = l.front ? downF : downH;
        up = mix(up, (l.front ? -1.05 : 0.62) - tip, d);
        low = mix(low, l.front ? 2.62 : -2.07, d);
        foot = mix(foot, l.front ? 0.25 : 0, d);
        l.up(up, l.front ? 0 : l.side * 0.3 * d);
        l.low(low);
        l.foot(foot);
      }

      const nod = Math.sin(t * 2) * 0.05 * move + breath * 0.015;
      const shaking = Math.sin(clock * 19) * m.shake;
      const nibble = Math.sin(clock * 5.5) * graze;
      // the neck bends along both its joints, the lower one the more
      const bow = 0.3 * gal + nod + Math.sin(t) * 0.08 * gal + 2.22 * graze + 0.62 * m.tired + 0.06 * pant + 0.3 * m.paw - 0.12 * m.alert + 0.12 * down;
      const turned = 0.13 * shaking + Math.sin(clock * 0.9) * 0.14 * graze + Math.sin(clock * 0.37) * 0.1 * down;
      neck(bow * NECK.low, 0, turned * 0.5);
      neck2(bow * (1 - NECK.low), 0, turned * 0.5);
      head(-0.14 * gal + nod * 0.5 - 1.15 * graze + 0.07 * nibble - 0.12 * m.tired + 0.05 * scrape + 0.2 * down, 0.34 * shaking, 0.1 * shaking);
      const lash = Math.sin(clock * 9) * m.swish;
      tail(
        0.06 * move + 0.65 * gal + Math.sin(t * 2) * 0.05 * move + 0.28 * m.swish * (1 - down) + 0.75 * downH,
        Math.sin(idle * 1.1) * 0.1 * (1 - m.tired) + Math.sin(t) * 0.1 * move + 0.75 * lash,
      );
      // ears: pricked when someone is near, slack when blown or dozing, flat in a gallop, and each flicking as it pleases
      ears.forEach((ear, i) => {
        const side = i ? -1 : 1;
        const flicked = i ? m.earR : m.earL;
        const slack = Math.max(m.tired, rest, down * 0.6);
        ear(-0.6 * gal + 0.18 * m.alert - 0.35 * slack - 0.75 * flicked, -side * (0.55 * slack + 0.3 * Math.abs(shaking)), side * 0.5 * flicked);
      });
      back.matrix.compose(model.position, model.quaternion, one);
      Object.assign(back, { t, move, gal });
      reins.draw(null);
    },
  };
}

/** the neck's share of its bend taken at the shoulders (the rest halfway up) */
const NECK = { low: 0.6 };

const REIN = { segments: 18, sides: 5, radius: 0.0075 };
let strap: THREE.MeshStandardMaterial | null = null;

/** The two reins, redrawn from the bit along the side of the neck to the rider's hands, or over the saddle horn. */
function reinsOf(object: THREE.Group, model: THREE.Object3D): { draw(hands: readonly THREE.Vector3[] | null): void; dispose(): void } {
  const sides = (["l", "r"] as const).map((s) => ({ way: ["bit_", "cheek_", "guide_", "lie_"].map((n) => model.getObjectByName(n + s)) }));
  const horn = model.getObjectByName("horn");
  if (!horn || sides.some((s) => s.way.some((o) => !o))) return { draw: () => {}, dispose: () => {} };
  strap ??= new THREE.MeshStandardMaterial({ color: 0x241309, roughness: 0.6 });
  const { segments: N, sides: K, radius } = REIN;
  const lines = sides.map(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * K * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((N + 1) * K * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < N; i++)
      for (let k = 0; k < K; k++) {
        const a = i * K + k;
        const b = i * K + ((k + 1) % K);
        index.push(a, b, a + K, b, b + K, a + K);
      }
    g.setIndex(index);
    const mesh = new THREE.Mesh(g, strap!);
    mesh.name = "rein";
    mesh.frustumCulled = false;
    object.add(mesh);
    return mesh;
  });
  const [bit, cheek, guide, slack, end, at, ahead, u, v] = Array.from({ length: 9 }, () => new THREE.Vector3());
  // through each point in turn, so it lies along the side of the neck however the neck is bent
  const curve = new THREE.CatmullRomCurve3([bit, cheek, guide, slack, end], false, "centripetal");
  const where = (o: THREE.Object3D, out: THREE.Vector3) => object.worldToLocal(o.getWorldPosition(out));
  const draw = (hands: readonly THREE.Vector3[] | null) => {
    object.updateWorldMatrix(true, true);
    sides.forEach((s, side) => {
      [bit, cheek, guide, slack].forEach((p, i) => where(s.way[i]!, p));
      if (hands) {
        // back along the neck, then in to the hand with a little slack
        end.copy(hands[side]);
        slack.copy(guide).lerp(end, 0.55);
        slack.x += (side ? -1 : 1) * 0.025;
        slack.y -= 0.025;
      } else where(horn, end); // loose, they lie over the withers to the horn
      const g = lines[side].geometry;
      const pos = g.getAttribute("position") as THREE.BufferAttribute;
      const nor = g.getAttribute("normal") as THREE.BufferAttribute;
      for (let i = 0; i <= N; i++) {
        curve.getPoint(i / N, at);
        curve.getTangent(i / N, ahead);
        u.set(1, 0, 0).addScaledVector(ahead, -ahead.x).normalize();
        v.crossVectors(ahead, u);
        for (let k = 0; k < K; k++) {
          const a = (k / K) * Math.PI * 2;
          const x = u.x * Math.cos(a) + v.x * Math.sin(a);
          const y = u.y * Math.cos(a) + v.y * Math.sin(a);
          const z = u.z * Math.cos(a) + v.z * Math.sin(a);
          nor.setXYZ(i * K + k, x, y, z);
          pos.setXYZ(i * K + k, at.x + x * radius, at.y + y * radius, at.z + z * radius);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    });
  };
  draw(null);
  return { draw, dispose: () => lines.forEach((l) => l.geometry.dispose()) };
}

function blockHorse(): HorseRig {
  mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
  const mesh = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, mat!);
    m.castShadow = true;
    return m;
  };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // barrel, chest, rump and a saddle cloth
  body.add(
    mesh(
      mergeGeometries([
        blob(0.3, 0.32, 0.62, 0, 1.12, 0),
        blob(0.28, 0.3, 0.3, 0, 1.1, 0.5),
        blob(0.3, 0.3, 0.32, 0, 1.13, -0.5),
        part(new THREE.BoxGeometry(0.6, 0.06, 0.55).translate(0, 1.43, 0.05), CLOTH),
      ])!,
    ),
  );

  // neck and head pivot at the withers
  const neck = new THREE.Group();
  neck.position.set(0, 1.28, 0.6);
  body.add(neck);
  neck.add(
    mesh(
      mergeGeometries([
        blob(0.15, 0.4, 0.17, 0, 0.3, 0.12, COAT, -0.55),
        blob(0.13, 0.15, 0.3, 0, 0.66, 0.4, COAT, -0.2),
        blob(0.11, 0.12, 0.17, 0, 0.58, 0.64, DARK),
        blob(0.035, 0.07, 0.03, 0.08, 0.84, 0.28, COAT),
        blob(0.035, 0.07, 0.03, -0.08, 0.84, 0.28, COAT),
        part(new THREE.BoxGeometry(0.05, 0.5, 0.12).translate(0, 0.38, -0.02).rotateX(-0.55), DARK), // mane
      ])!,
    ),
  );

  const tail = new THREE.Group();
  tail.position.set(0, 1.3, -0.78);
  body.add(tail);
  tail.add(mesh(limb(0.05, 0.02, 0.7, DARK)));
  tail.rotation.x = 0.45;

  // legs: pivot at the hip, a knee/hock pivot halfway down
  type Leg = { hip: THREE.Group; knee: THREE.Group; phase: number; front: boolean };
  const legs: Leg[] = [];
  for (const [x, z, front] of [[-0.17, 0.5, true], [0.17, 0.5, true], [-0.17, -0.5, false], [0.17, -0.5, false]] as const) {
    const hip = new THREE.Group();
    hip.position.set(x, 1.0, z);
    hip.add(mesh(limb(0.09, 0.055, 0.5, COAT)));
    const knee = new THREE.Group();
    knee.position.y = -0.5;
    knee.add(mesh(mergeGeometries([limb(0.055, 0.04, 0.46, COAT), part(new THREE.BoxGeometry(0.1, 0.06, 0.13).translate(0, -0.47, 0.02), DARK)])!));
    hip.add(knee);
    body.add(hip);
    // walk: diagonal pairs; gallop: fronts together, backs together, a beat behind
    legs.push({ hip, knee, phase: (x < 0) === front ? 0 : Math.PI, front });
  }

  let t = 0;
  let idleT = 0;
  return {
    object: root,
    update(dt, speed, walkSpeed, gallopSpeed) {
      const s = Math.abs(speed);
      idleT += dt;
      const move = Math.min(1, s / walkSpeed);
      const gal = THREE.MathUtils.clamp((s - walkSpeed) / Math.max(gallopSpeed - walkSpeed, 1e-3), 0, 1);
      t += dt * Math.PI * 2 * (0.9 * move + 1.4 * gal) * (s > 0.3 ? 1 : 0);
      const amp = s > 0.3 ? 0.4 * move + 0.45 * gal : 0;
      for (const l of legs) {
        const ph = t + (l.front ? 0 : 0.35 * gal) + l.phase * (1 - gal);
        l.hip.rotation.x = Math.sin(ph) * amp;
        // fold the lower leg as it swings forward
        l.knee.rotation.x = Math.max(0, Math.cos(ph)) * amp * 1.3;
      }
      const breath = Math.sin(idleT * 1.6);
      body.position.y = Math.abs(Math.sin(t)) * 0.04 * (move + gal) + breath * 0.004;
      body.rotation.x = Math.sin(t) * 0.04 * gal;
      neck.rotation.x = 0.1 + Math.sin(t * 2) * 0.07 * (move + gal * 0.6) + breath * 0.02;
      tail.rotation.x = 0.45 + gal * 0.3;
      tail.rotation.z = Math.sin(idleT * 1.1) * 0.12 + Math.sin(t) * 0.12 * move;
    },
  };
}
