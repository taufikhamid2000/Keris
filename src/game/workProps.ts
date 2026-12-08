// The tools of people at their work (the clips pound, sweep and weave): the pestle and its mortar, a broom, the cloth on
// the lap. The clips move the hands; the tool is laid by where the hands are, so it stays in them whatever the figure's
// size or dress, and needs no fitting to a bone.
import * as THREE from "three";
import type { Anim } from "./models";
import type { Rig } from "./models";
import { glowing } from "./glow";

const WOOD = new THREE.MeshLambertMaterial({ color: 0x8a6a3e });
const DARK = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
const STRAW = new THREE.MeshLambertMaterial({ color: 0xc8a850 });
const FLAME = glowing(new THREE.MeshBasicMaterial({ color: 0xffb04a }));
const CLOTH = new THREE.MeshLambertMaterial({ color: 0xa04a2a, side: THREE.DoubleSide });

const lazy = <T>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};
const pestleGeo = lazy(() => new THREE.CylinderGeometry(0.035, 0.035, 1.3, 7));
const mortarGeo = lazy(() => new THREE.CylinderGeometry(0.26, 0.2, 0.34, 9));
const handleGeo = lazy(() => new THREE.CylinderGeometry(0.014, 0.014, 1.0, 5).translate(0, -0.5, 0));
const tuftGeo = lazy(() => new THREE.ConeGeometry(0.09, 0.4, 7).translate(0, -1.2, 0));
const tiperGeo = lazy(() => new THREE.CylinderGeometry(0.008, 0.008, 0.32, 5));
const flameGeo = lazy(() => new THREE.SphereGeometry(0.035, 6, 5).scale(1, 1.6, 1));
const clothGeo = lazy(() => new THREE.BoxGeometry(0.46, 0.015, 0.4));

/** the clips with a tool, and what each is made of */
const TOOLS: Partial<Record<Anim, () => THREE.Group>> = {
  pound: () => {
    const g = new THREE.Group();
    const pestle = new THREE.Mesh(pestleGeo(), WOOD);
    pestle.name = "alu";
    const mortar = new THREE.Mesh(mortarGeo(), DARK);
    mortar.name = "lesung";
    g.add(pestle, mortar);
    return g;
  },
  sweep: () => {
    const g = new THREE.Group();
    const broom = new THREE.Group();
    broom.name = "penyapu";
    broom.add(new THREE.Mesh(handleGeo(), WOOD), new THREE.Mesh(tuftGeo(), STRAW));
    g.add(broom);
    return g;
  },
  // a taper with a small flame at its tip, held in the raised hand
  light: () => {
    const g = new THREE.Group();
    const taper = new THREE.Group();
    taper.name = "pelita";
    const stick = new THREE.Mesh(tiperGeo(), WOOD);
    stick.position.y = 0.1;
    const flame = new THREE.Mesh(flameGeo(), FLAME);
    flame.position.y = 0.3;
    taper.add(stick, flame);
    g.add(taper);
    return g;
  },
  weave: () => {
    const g = new THREE.Group();
    const cloth = new THREE.Mesh(clothGeo(), CLOTH);
    cloth.name = "kain";
    g.add(cloth);
    return g;
  },
};

interface Held {
  pose: Anim;
  obj: THREE.Group;
}

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const G = new THREE.Vector3();
const D = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

export const hasTool = (pose: Anim | undefined) => !!pose && pose in TOOLS;

export class WorkProps {
  private held = new Map<object, Held>();

  constructor(private root: THREE.Object3D) {}

  /** Lay the tool for `pose` in the hands of the figure (`key` is whatever stands for it), or take the old one away. */
  update(key: object, group: THREE.Object3D, rig: Rig | null, pose: Anim | undefined, shown: boolean) {
    const cur = this.held.get(key);
    const make = pose && shown ? TOOLS[pose] : undefined;
    if (!make || !rig) {
      this.drop(key);
      return;
    }
    let h = cur;
    if (!h || h.pose !== pose) {
      this.drop(key);
      h = { pose: pose!, obj: make() };
      this.root.add(h.obj);
      this.held.set(key, h);
    }
    const l = rig.object.getObjectByName("hand_l");
    const r = rig.object.getObjectByName("hand_r");
    if (!l || !r) return;
    l.getWorldPosition(A);
    r.getWorldPosition(B);
    group.getWorldPosition(G);
    const top = A.y > B.y ? A : B;
    const low = A.y > B.y ? B : A;
    const mx = (A.x + B.x) / 2;
    const mz = (A.z + B.z) / 2;
    // which way the figure faces, from where its hands are
    const fx = mx - G.x;
    const fz = mz - G.z;
    const fl = Math.hypot(fx, fz) || 1;
    if (pose === "pound") {
      const pestle = h.obj.getObjectByName("alu")!;
      const bottom = low.y - 0.4;
      const tip = top.y + 0.5;
      pestle.position.set(mx, (bottom + tip) / 2, mz);
      pestle.scale.y = (tip - bottom) / 1.3;
      h.obj.getObjectByName("lesung")!.position.set(mx, G.y + 0.17, mz);
    } else if (pose === "sweep") {
      const broom = h.obj.getObjectByName("penyapu")!;
      // from the upper hand down to the ground a little ahead
      D.set(G.x + (fx / fl) * 0.1 + (mx - G.x) * 1.3 - top.x, G.y - top.y, G.z + (fz / fl) * 0.1 + (mz - G.z) * 1.3 - top.z).normalize();
      broom.position.copy(top).addScaledVector(D, -0.1);
      broom.quaternion.setFromUnitVectors(DOWN, D);
    } else if (pose === "light") {
      // upright in the higher hand, its flame a little above the fist
      const taper = h.obj.getObjectByName("pelita")!;
      taper.position.set(top.x, top.y - 0.06, top.z);
    } else if (pose === "weave") {
      const cloth = h.obj.getObjectByName("kain")!;
      cloth.position.set(mx, (A.y + B.y) / 2 - 0.03, mz);
      cloth.rotation.y = Math.atan2(fx, fz);
    }
  }

  drop(key: object) {
    const h = this.held.get(key);
    if (!h) return;
    h.obj.removeFromParent();
    this.held.delete(key);
  }
}
