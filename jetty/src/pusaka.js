import * as THREE from "three";
import { keris } from "./blade.js";
import { facing } from "./hands.js";
import { box, dot } from "./istana.js";
import { GB, mat4 } from "./kit.js";
import { ground } from "./land.js";
import { patch } from "./shading.js";
import { say } from "./words.js";
const { abs, hypot, PI } = Math;
export const REST = { x: -13.75, z: -40.58, y: ground(-14.2, -43) + 1.25 };

export async function loadPusaka({ S, world }) {
  const group = new THREE.Group(), gb = new GB(), wood = [0.2, 0.115, 0.06], cloth = [0.85, 0.52, 0.07];
  box(gb, 0, 0.33, 0, 0.84, 0.04, 0.36, wood);
  for (const x of [-0.37, 0.37]) for (const z of [-0.13, 0.13]) box(gb, x, 0.155, z, 0.045, 0.31, 0.045, wood);
  box(gb, 0, 0.355, 0, 0.6, 0.008, 0.366, cloth);
  box(gb, 0, 0.27, -0.183, 0.6, 0.17, 0.006, cloth);
  for (const x of [-0.13, 0.12]) {
    box(gb, x, 0.4, 0, 0.022, 0.085, 0.07, wood);
    for (const z of [-0.026, 0.026]) box(gb, x, 0.455, z, 0.022, 0.05, 0.014, wood);
  }
  const white = dot(255, 255, 255), full = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const mat = patch(Object.assign(S.kit.mats.thatch.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 });
  const table = new THREE.InstancedMesh(gb.build(), mat, 1), blade = keris().group;
  table.setMatrixAt(0, mat4([REST.x, REST.y, REST.z]));
  table.setColorAt(0, new THREE.Color(1, 1, 1));
  table.receiveShadow = true;
  blade.position.set(REST.x - 0.17, REST.y + 0.458, REST.z);
  blade.rotation.set(0, 0, PI / 2);
  group.add(table, blade);
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  world.boxes.push({ x: REST.x, z: REST.z, hx: 0.42, hz: 0.18, a: 0, y0: REST.y, y1: REST.y + 0.35 });
  return {
    groups: [group],
    see: [group],
    update(hero, cam) {
      group.visible = hypot(cam.position.x - REST.x, cam.position.z - REST.z) < 22;
      if (!hero.home || hero.mode || hero.action || abs(hero.feet - REST.y) > 0.4) return;
      const { d, on } = facing(hero, REST.x, REST.z);
      if (d < 1.1 && on > 0.5) hero.offer = { text: say("Take up the keris and wake in 2026"), label: "Take the keris", first: true, tip: true, go: () => hero.home() };
    }
  };
}
