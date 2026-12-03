// The Portuguese guards' halberd, and how it is carried. The library has no polearm clips, so the weapon is a thing of
// its own set in the right hand each frame: upright on patrol and sloped forward once roused (the right arm held bent
// under it), level through a strike (the sword clip drives the arm), and lying by him once he is down.
import * as THREE from "three";

/** metres of shaft below the grip and above it (the head's point reaches TOP) */
export const BUTT = 1.18;
export const TOP = 1.12;

export type Hold = "carry" | "ready" | "thrust" | "reel" | "down" | "gone";

export function holdOf(g: { dead: boolean; carried: boolean; stun: number; stagger: number; flinch: number; atk: number | null; alert: boolean; locked: boolean }): Hold {
  if (g.carried) return "gone";
  if (g.dead || g.stun > 0 || g.locked) return "down";
  if (g.stagger > 0 || g.flinch > 0) return "reel";
  if (g.atk !== null) return "thrust";
  return g.alert ? "ready" : "carry";
}

/** how far from upright the shaft leans, head forward (radians) */
export const LEAN: Record<Exclude<Hold, "down" | "gone">, number> = { carry: 0.06, ready: 0.62, thrust: 1.5, reel: 0.35 };
/** and how far the grip slides toward the butt, so a levelled shaft doesn't run back through him */
const SLIDE: Partial<Record<Hold, number>> = { thrust: 0.45, ready: 0.12 };

/** which way the right arm's two bones point while it holds the shaft up (figure's frame: x left, y up, z ahead) */
export const ARM = { upperarm_r: new THREE.Vector3(-0.2, -1, 0.04), lowerarm_r: new THREE.Vector3(0.04, 0.02, 1) };
const NEXT = { upperarm_r: "lowerarm_r", lowerarm_r: "hand_r" } as const;

/** hold the right arm bent under the shaft */
export function holdArm(figure: THREE.Object3D) {
  for (const name of ["upperarm_r", "lowerarm_r"] as const) {
    const bone = figure.getObjectByName(name);
    const child = figure.getObjectByName(NEXT[name]);
    if (!bone || !child) return;
    figure.updateWorldMatrix(true, true);
    const f = figure.getWorldQuaternion(new THREE.Quaternion());
    const now = child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
    const want = ARM[name].clone().normalize().applyQuaternion(f);
    const world = new THREE.Quaternion().setFromUnitVectors(now, want);
    const p = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.premultiply(p.clone().invert().multiply(world).multiply(p));
  }
}

let parts: { geo: THREE.BufferGeometry; mat: THREE.Material; y: number }[] | null = null;
function build() {
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: 0xb4bac0, metalness: 0.75, roughness: 0.35, flatShading: true });
  const flat = (pts: [number, number][]) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    // drawn in (ahead, up), a few millimetres thick, and turned to lie in the fore-and-aft plane
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006).rotateY(-Math.PI / 2);
  };
  const head = TOP - 0.36;
  return [
    { geo: new THREE.CylinderGeometry(0.019, 0.022, BUTT + head, 7), mat: wood, y: (head - BUTT) / 2 },
    // the socket, the axe blade ahead, the hook behind, and the long point
    { geo: new THREE.CylinderGeometry(0.027, 0.027, 0.2, 7), mat: iron, y: head - 0.04 },
    { geo: flat([[0.02, -0.05], [0.12, -0.12], [0.17, -0.02], [0.17, 0.08], [0.12, 0.17], [0.02, 0.1]]), mat: iron, y: head },
    { geo: flat([[-0.02, 0.0], [-0.09, 0.015], [-0.14, -0.045], [-0.09, 0.075], [-0.02, 0.075]]), mat: iron, y: head },
    { geo: new THREE.ConeGeometry(0.03, 0.32, 4), mat: iron, y: head + 0.2 },
    { geo: new THREE.ConeGeometry(0.026, 0.09, 6).rotateX(Math.PI), mat: iron, y: -BUTT - 0.02 },
  ];
}

/** a halberd standing along +y, its grip at the origin, the blade toward +z */
export function makeHalberd(): THREE.Group {
  parts ??= build();
  const g = new THREE.Group();
  g.name = "halberd";
  const shaft = new THREE.Group();
  for (const p of parts) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.position.y = p.y;
    m.castShadow = true;
    shaft.add(m);
  }
  g.add(shaft);
  return g;
}

/**
 * Set the halberd for this frame, after the figure's animation: `holder` is its parent and the figure's (the guard's
 * group, facing +z).
 */
export function wield(halberd: THREE.Group, figure: THREE.Object3D, holder: THREE.Object3D, hold: Hold) {
  halberd.visible = hold !== "gone";
  if (hold === "gone") return;
  const shaft = halberd.children[0];
  if (hold === "down") {
    // flat on the ground at his right side
    halberd.position.set(-0.75, 0.04, 0.1);
    halberd.rotation.set(Math.PI / 2, 0, Math.PI / 2, "YXZ");
    shaft.position.y = 0;
    return;
  }
  if (hold === "carry" || hold === "ready") holdArm(figure);
  holder.updateWorldMatrix(true, true);
  const hand = figure.getObjectByName("hand_r");
  const knuckle = figure.getObjectByName("middle_01_r");
  if (!hand) return;
  const at = hand.getWorldPosition(new THREE.Vector3());
  if (knuckle) at.lerp(knuckle.getWorldPosition(new THREE.Vector3()), 0.6);
  halberd.position.copy(holder.worldToLocal(at));
  halberd.rotation.set(LEAN[hold], 0, 0);
  shaft.position.y = SLIDE[hold] ?? 0;
}
