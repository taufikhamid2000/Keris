// One small, unlit effect per active fire. No point light, shadow map, particle system or texture.
import * as THREE from "three";
import { GRILL, type Fish } from "./food";

function makeFire() {
  const root = new THREE.Group();
  function part(geometry: THREE.BufferGeometry, color: number, y: number) {
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
    m.position.y = y;
    root.add(m);
    return m;
  }
  const ash = part(new THREE.CylinderGeometry(0.34, 0.38, 0.06, 9), 0x3b3028, 0.03);
  ash.rotation.y = 0.3;
  for (const sign of [-1, 1]) {
    const log = part(new THREE.CylinderGeometry(0.065, 0.075, 0.7, 6), 0x73402c, 0.11);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = 0.62 * sign;
  }
  const flame = part(new THREE.ConeGeometry(0.19, 0.36, 6), 0xf26b24, 0.25);
  const heart = part(new THREE.ConeGeometry(0.11, 0.24, 5), 0xffcd74, 0.2);
  heart.position.z = -0.11;
  const spit = part(new THREE.CylinderGeometry(0.015, 0.015, 0.93, 5), 0x975c32, 0.46);
  spit.rotation.z = Math.PI / 2;
  for (const sign of [-1, 1]) part(new THREE.CylinderGeometry(0.018, 0.025, 0.5, 4), 0x654127, 0.25).position.x = sign * 0.39;
  const body = part(new THREE.OctahedronGeometry(0.12, 1), 0xb5caca, 0.46);
  body.scale.set(1.9, 0.72, 0.5);
  const tail = part(new THREE.ConeGeometry(0.08, 0.12, 3), 0xa2aaa4, 0.46);
  tail.rotation.z = -Math.PI / 2;
  tail.position.x = -0.23;
  const raw = body.material.color.clone();
  const cooked = new THREE.Color(0xb76129);
  return {
    root,
    step(t: number) {
      flame.scale.y = 0.8 + Math.sin(t * 17) * 0.16;
      heart.scale.y = 1 + Math.sin(t * 22) * 0.2;
      body.rotation.x = Math.PI * Math.min(1, Math.max(0, (t / GRILL.seconds - 0.45) * 8));
      body.material.color.lerpColors(raw, cooked, Math.min(1, t / GRILL.seconds));
      tail.material.color.copy(body.material.color);
    },
  };
}

export function disposeRig(root: THREE.Group) {
  root.removeFromParent();
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
}

// The fire belongs to one sitting. Another rest, even in the same spot, never resumes it.
const fires = new WeakMap<THREE.Scene, ReturnType<typeof makeFire> & {
  rest: { t: number }; fish: Fish; rice: boolean; x: number; z: number;
}>();
export const campfire = (scene: THREE.Scene) => fires.get(scene);

export function lightFire(scene: THREE.Scene, rest: { t: number }, fish: Fish, rice: boolean, p: { x: number; z: number }, at: THREE.Vector3, yaw: number) {
  const fire = makeFire();
  fire.root.position.copy(at);
  fire.root.rotation.y = yaw;
  scene.add(fire.root);
  fires.set(scene, { ...fire, rest, fish, rice, x: p.x, z: p.z });
}

export function putOutFire(scene: THREE.Scene) {
  const fire = fires.get(scene);
  if (fire) disposeRig(fire.root);
  fires.delete(scene);
}
