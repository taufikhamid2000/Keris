// The tools of people at their work (the clips pound, sweep, weave, tempa and embus): the pestle and its mortar, a broom,
// the cloth on the lap, the smith's hammer and tongs with the iron glowing on the anvil (and the sparks off each blow),
// the bellows' piston rods. The clips move the hands; the tool is laid by where the hands are, so it stays in them
// whatever the figure's size or dress, and needs no fitting to a bone.
import * as THREE from "three";
import type { Anim } from "./models";
import type { Rig } from "./models";
import { glowing } from "./glow";

const WOOD = new THREE.MeshLambertMaterial({ color: 0x8a6a3e });
const DARK = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
const STRAW = new THREE.MeshLambertMaterial({ color: 0xc8a850 });
const FLAME = glowing(new THREE.MeshBasicMaterial({ color: 0xffb04a }));
const CLOTH = new THREE.MeshLambertMaterial({ color: 0xa04a2a, side: THREE.DoubleSide });
const IRON = new THREE.MeshLambertMaterial({ color: 0x2c2824 });
const HOT = glowing(new THREE.MeshBasicMaterial({ color: 0xff6a1e }));
const SPARK = glowing(new THREE.MeshBasicMaterial({ color: 0xffc35a }));

/** the anvil before the smith's seat (scripts/blender/pandai.py: ANVIL is 0.6 m ahead of SEAT, its top ANVIL_TOP up) */
export const ANVIL = { ahead: 0.6, top: 0.42 };
/** work done at one place (the anvil, the bellows): whoever is at it keeps at it when spoken to, without turning round */
export const STATIONED: ReadonlySet<Anim> = new Set<Anim>(["tempa", "embus"]);
/** sparks off one blow, and how many can be in the air at once */
const SPARKS = { blow: 7, pool: 14 };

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
// a metre up +y from the hand, scaled to length: the hammer's handle, a jaw of the tongs
const upGeo = lazy(() => new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0));
const jawGeo = lazy(() => new THREE.CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0));
const hammerGeo = lazy(() => new THREE.BoxGeometry(0.045, 0.045, 0.11));
const ironGeo = lazy(() => new THREE.BoxGeometry(0.022, 0.022, 0.17));
const sparkGeo = lazy(() => new THREE.BoxGeometry(0.012, 0.012, 0.012));
// a piston rod hanging from the fist into its log, and the crossbar gripped at its top
const rodGeo = lazy(() => new THREE.CylinderGeometry(0.016, 0.016, 0.8, 5).translate(0, -0.4, 0));
const gripGeo = lazy(() => new THREE.CylinderGeometry(0.02, 0.02, 0.13, 6).rotateZ(Math.PI / 2));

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
  // the hammer in the right fist, the tongs in the left holding the iron at heat on the anvil, sparks waiting
  tempa: () => {
    const g = new THREE.Group();
    const hammer = new THREE.Group();
    hammer.name = "tukul";
    const handle = new THREE.Mesh(upGeo(), WOOD);
    handle.name = "ulu";
    const head = new THREE.Mesh(hammerGeo(), IRON);
    head.name = "kepala";
    hammer.add(handle, head);
    const tongs = new THREE.Group();
    tongs.name = "sepit";
    for (const k of [-1, 1]) {
      const jaw = new THREE.Mesh(jawGeo(), IRON);
      jaw.position.x = k * 0.012;
      tongs.add(jaw);
    }
    const iron = new THREE.Mesh(ironGeo(), HOT);
    iron.name = "besi_panas";
    const sparks = new THREE.Group();
    sparks.name = "percik";
    for (let i = 0; i < SPARKS.pool; i++) {
      const m = new THREE.Mesh(sparkGeo(), SPARK);
      m.visible = false;
      sparks.add(m);
    }
    g.add(hammer, tongs, iron, sparks);
    return g;
  },
  // a piston rod in each fist
  embus: () => {
    const g = new THREE.Group();
    for (const n of ["omboh_kiri", "omboh_kanan"]) {
      const rod = new THREE.Group();
      rod.name = n;
      rod.add(new THREE.Mesh(rodGeo(), WOOD), new THREE.Mesh(gripGeo(), DARK));
      g.add(rod);
    }
    return g;
  },
};

interface Spark {
  mesh: THREE.Object3D;
  v: THREE.Vector3;
  life: number;
}
interface Held {
  pose: Anim;
  obj: THREE.Group;
  /** the smith's: how high the hammer fist was a moment ago, whether it was coming down, the clock, the sparks */
  was?: number;
  falling?: boolean;
  t?: number;
  sparks?: Spark[];
}

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const G = new THREE.Vector3();
const D = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const IRON_AT = new THREE.Vector3();
const FWD = new THREE.Vector3();
const SIDE = new THREE.Vector3();
const AIM = new THREE.Vector3();
const COCK = new THREE.Vector3();
const AX = new THREE.Vector3();
const AZ = new THREE.Vector3();
const BASIS = new THREE.Matrix4();
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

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
    } else if (pose === "tempa") this.smith(h, group, A, B);
    else if (pose === "embus") {
      // each rod hangs from its fist straight down into its log, the crossbar across the fist
      const yaw = Math.atan2(fx, fz);
      for (const [name, at] of [["omboh_kiri", A], ["omboh_kanan", B]] as const) {
        const rod = h.obj.getObjectByName(name)!;
        rod.position.set(at.x, at.y + 0.02, at.z);
        rod.rotation.set(0, yaw, 0);
      }
    }
  }

  /** The smith at his anvil: the iron on it, the tongs from his left fist to it, the hammer swung in his right, and sparks off each blow. */
  private smith(h: Held, group: THREE.Object3D, l: THREE.Vector3, r: THREE.Vector3) {
    group.updateWorldMatrix(true, false);
    const at = group.localToWorld(IRON_AT.set(0, ANVIL.top + 0.012, ANVIL.ahead));
    // which way he faces (the figure's +z), and his left (+x)
    const fwd = FWD.set(0, 0, 1).transformDirection(group.matrixWorld).setY(0).normalize();
    const side = SIDE.crossVectors(UP, fwd).normalize();
    const iron = h.obj.getObjectByName("besi_panas")!;
    iron.position.copy(at);
    iron.quaternion.setFromUnitVectors(Z, fwd);
    // the tongs: from a little behind the left fist (their handles) to the iron
    const tongs = h.obj.getObjectByName("sepit")!;
    AIM.subVectors(at, l);
    const reach = AIM.length();
    AIM.normalize();
    tongs.position.copy(l).addScaledVector(AIM, -0.12);
    tongs.quaternion.setFromUnitVectors(UP, AIM);
    tongs.scale.set(1, reach + 0.12, 1);
    // the hammer: aimed at the iron as the fist comes down to it, cocked up and back over the shoulder as it rises; at
    // the bottom the handle is just long enough that the head meets the iron
    const k = clamp01((r.y - at.y - 0.15) / 0.4);
    AIM.subVectors(at, r);
    const dist = AIM.length();
    AIM.normalize();
    COCK.copy(UP).multiplyScalar(0.85).addScaledVector(fwd, -0.5).normalize();
    const dir = AIM.lerp(COCK, k).normalize();
    const len = THREE.MathUtils.lerp(Math.min(0.34, Math.max(0.2, dist)), 0.3, k);
    const hammer = h.obj.getObjectByName("tukul")!;
    hammer.position.copy(r);
    // its frame: the handle up +y, the head's length along +z in the swing, x along his shoulders
    AZ.crossVectors(side, dir).normalize();
    AX.crossVectors(dir, AZ).normalize();
    BASIS.makeBasis(AX, dir, AZ);
    hammer.quaternion.setFromRotationMatrix(BASIS);
    hammer.getObjectByName("ulu")!.scale.y = len;
    hammer.getObjectByName("kepala")!.position.y = len;
    // a blow: the fist was coming down and now rises again, low over the anvil
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0, now - (h.t ?? now)));
    h.t = now;
    const was = h.was ?? r.y;
    if (r.y < was - 0.002) h.falling = true;
    else if (h.falling && r.y > was + 0.002) {
      h.falling = false;
      if (k < 0.35) this.sparks(h, at);
    }
    h.was = r.y;
    this.fly(h, dt);
  }

  /** a spray of sparks up and out off the iron */
  private sparks(h: Held, at: THREE.Vector3) {
    const list = (h.sparks ??= h.obj.getObjectByName("percik")!.children.map((mesh) => ({ mesh, v: new THREE.Vector3(), life: 0 })));
    let n = 0;
    for (const s of list) {
      if (n >= SPARKS.blow) break;
      if (s.life > 0) continue;
      const a = Math.random() * Math.PI * 2;
      const out = 0.6 + Math.random() * 1.6;
      s.v.set(Math.cos(a) * out, 1 + Math.random() * 1.8, Math.sin(a) * out);
      s.life = 0.25 + Math.random() * 0.3;
      s.mesh.position.set(at.x + (Math.random() - 0.5) * 0.06, at.y + 0.02, at.z + (Math.random() - 0.5) * 0.06);
      s.mesh.scale.setScalar(1);
      s.mesh.visible = true;
      n++;
    }
  }

  /** the sparks in the air fall, shrink and go out */
  private fly(h: Held, dt: number) {
    for (const s of h.sparks ?? []) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.v.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.v, dt);
      s.mesh.scale.setScalar(Math.max(0.25, Math.min(1, s.life / 0.15)));
      if (s.life <= 0) s.mesh.visible = false;
    }
  }

  drop(key: object) {
    const h = this.held.get(key);
    if (!h) return;
    h.obj.removeFromParent();
    this.held.delete(key);
  }
}
