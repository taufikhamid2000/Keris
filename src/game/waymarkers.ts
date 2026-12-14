import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { WorldWalk } from "./worldWalks";

/** Timber wayposts with painted signs, batched per walk without extra lights or colliders. */
export function waymarkers(walks: readonly WorldWalk[]): THREE.Group {
  const root = new THREE.Group();
  // World's root turns the imported terrain half a turn. These coordinates already use the game's axes.
  root.rotation.y = Math.PI;
  for (const walk of walks) {
    const pieces: THREE.BufferGeometry[] = [];
    const paint = new THREE.Color(walk.color).multiplyScalar(0.72);
    const wood = new THREE.Color(0x694b38);
    const dark = new THREE.Color(0x352823);
    for (const [j, stop] of walk.stops.entries()) {
      const other = walk.stops[j > 0 ? j - 1 : 1];
      const yaw = Math.atan2(other.x - stop.x, other.z - stop.z);
      const piece = (w: number, h: number, d: number, y: number, color: THREE.Color) => {
        const geo = new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(stop.x, stop.y + y, stop.z);
        const colors = new Float32Array(geo.attributes.position.count * 3);
        for (let k = 0; k < colors.length; k += 3) color.toArray(colors, k);
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        pieces.push(geo);
      };
      piece(0.15, 1.6, 0.15, 0.8, wood);
      piece(0.74, 0.34, 0.12, 1.42, paint);
      piece(0.22, 0.22, 0.22, 1.69, dark);
    }
    const geometry = mergeGeometries(pieces);
    for (const geo of pieces) geo.dispose();
    if (geometry) root.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  }
  return root;
}
