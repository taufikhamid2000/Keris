// A figure sat astride a horse: the library has no riding clip, so the sitting pose's legs are turned out and down
// round the barrel. Posed once (a rider's body doesn't animate; the horse under it does).
import * as THREE from "three";
import type { Rig } from "./models";

/** where the pelvis sits, in the horse's frame (feet of the horse at 0, facing +z) */
export const SEAT = new THREE.Vector3(0, 1.54, -0.04);
/** the thighs: turned out from straight ahead, and the knees dropped (radians) */
export const SPLAY = 0.72;
export const DROP = 0.42;

/** turn a bone by r, given in the figure's frame (x its left, y up, z ahead) */
function turn(figure: THREE.Object3D, bone: THREE.Object3D, r: THREE.Quaternion) {
  const f = figure.getWorldQuaternion(new THREE.Quaternion());
  const p = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
  const world = f.clone().multiply(r).multiply(f.invert());
  bone.quaternion.premultiply(p.clone().invert().multiply(world).multiply(p));
}

const about = (x: number, y: number, z: number, a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), a);

/** spread a seated figure's legs astride (left is +x) */
export function spread(figure: THREE.Object3D) {
  for (const [side, sign] of [["l", 1], ["r", -1]] as const) {
    const thigh = figure.getObjectByName("thigh_" + side);
    if (!thigh) continue;
    turn(figure, thigh, about(0, 1, 0, sign * SPLAY).multiply(about(1, 0, 0, DROP)));
    // the feet point ahead again, mostly
    const foot = figure.getObjectByName("foot_" + side);
    if (foot) turn(figure, foot, about(0, 1, 0, -sign * SPLAY * 0.7));
  }
}

/** sit the rig in the saddle: `mount` is its parent, and `seat` where the pelvis goes in its frame (the horse's, as given) */
export function astride(rig: Rig, mount: THREE.Object3D, seat: THREE.Vector3 = SEAT) {
  mount.add(rig.object);
  rig.play("sit", 0);
  rig.update(0.5);
  spread(rig.object);
  mount.updateWorldMatrix(true, true);
  const pelvis = rig.object.getObjectByName("pelvis");
  if (pelvis) rig.object.position.add(seat.clone().sub(mount.worldToLocal(pelvis.getWorldPosition(new THREE.Vector3()))));
}
