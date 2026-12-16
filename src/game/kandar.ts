// Kandar: a porter's shoulder pole of bamboo with a basket hung at each end, built in code (no model to upload).
// One merged mesh, coloured by its vertices, shared by every porter; one draw call each.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** where it sits on a figure facing +z: on the right shoulder (-x), the pole running front to back */
export const KANDAR = { x: -0.17, y: 1.43, pole: 1.7, drop: 0.5, bob: 0.025, sway: 0.05 };

const BAMBOO = 0xb89a5a;
const ROPE = 0x6e5a3a;
const RATTAN = 0x8a6a3e;
/** the loads: unhusked rice in sacks of matting, dried fish, coconuts, cloth bales */
const LOADS = [0xc8b48a, 0x9a8462, 0x6a5a3a, 0x7a4a3a];

function coloured(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const geo = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.deleteAttribute("uv");
  return geo;
}

/** the pole and its two loads, `v` picking what is carried; origin on the shoulder */
export function kandarGeometry(v: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const pole = new THREE.CylinderGeometry(0.025, 0.025, KANDAR.pole, 5, 1);
  pole.rotateX(Math.PI / 2);
  parts.push(coloured(pole, BAMBOO));
  const load = LOADS[((v % LOADS.length) + LOADS.length) % LOADS.length];
  for (const end of [-1, 1]) {
    const z = end * (KANDAR.pole / 2 - 0.08);
    for (const side of [-1, 1]) {
      const rope = new THREE.CylinderGeometry(0.006, 0.006, KANDAR.drop, 3, 1);
      rope.translate(side * 0.12, -KANDAR.drop / 2, z);
      parts.push(coloured(rope, ROPE));
    }
    const basket = new THREE.CylinderGeometry(0.2, 0.16, 0.3, 7, 1, true);
    basket.translate(0, -KANDAR.drop - 0.1, z);
    parts.push(coloured(basket, RATTAN));
    const base = new THREE.CircleGeometry(0.16, 7);
    base.rotateX(Math.PI / 2);
    base.translate(0, -KANDAR.drop - 0.25, z);
    parts.push(coloured(base, RATTAN));
    const heap = new THREE.SphereGeometry(0.19, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    heap.scale(1, 0.6, 1);
    heap.translate(0, -KANDAR.drop + 0.05, z);
    parts.push(coloured(heap, load));
  }
  const out = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  out.computeVertexNormals();
  return out;
}

/** The porters' poles: geometries and one material, made once and shared. */
export class Kandars {
  private geos: THREE.BufferGeometry[] = [];
  private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });

  /** a pole and load for figure i */
  make(i: number): THREE.Mesh {
    const v = i % LOADS.length;
    this.geos[v] ??= kandarGeometry(v);
    const m = new THREE.Mesh(this.geos[v], this.mat);
    m.position.set(KANDAR.x, KANDAR.y, 0);
    m.castShadow = true;
    m.name = "kandar";
    return m;
  }

  /** set it on the shoulder, bobbing with the step while walking (`t` seconds, `walking` 0..1) */
  static pose(m: THREE.Mesh, t: number, walking: number) {
    m.position.y = KANDAR.y + Math.abs(Math.sin(t * 5.2)) * KANDAR.bob * walking;
    m.rotation.x = Math.sin(t * 2.6) * KANDAR.sway * walking;
  }

  dispose() {
    for (const g of this.geos) g?.dispose();
    this.mat.dispose();
  }
}
