// Procedural jungle trees for the district maps, replacing props/tree_a.glb and tree_b.glb (originals kept in
// assets-src/). Each tree is a tapered trunk with a few branch stubs under a crown of leaf sprigs, one geometry on the
// plant material (plants.ts). Proportions were sampled from the old models: tree_a is a broad crown on a thick trunk
// (about 4.4 wide, 4.7 tall, 7 total), tree_b a narrower crown on a slimmer trunk (about 3.7 wide, 4.4 tall, 6.8 total).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Leaves, crown, plantPart, sharedPlants, type Ball } from "./plants";

/** small seeded RNG so a given variant always grows the same tree */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Archetype {
  trunkH: number;
  trunkR: number;
  crownY: number;
  crownRX: number;
  crownRY: number;
  blobs: number;
  blobR: [number, number];
  branches: number;
  total: number;
}
const ARCH: Record<"a" | "b", Archetype> = {
  a: { trunkH: 5.6, trunkR: 0.55, crownY: 4.7, crownRX: 2.1, crownRY: 2.3, blobs: 9, blobR: [1.0, 1.5], branches: 4, total: 7.0 },
  b: { trunkH: 5.0, trunkR: 0.38, crownY: 4.55, crownRX: 1.75, crownRY: 2.1, blobs: 7, blobR: [0.9, 1.3], branches: 3, total: 6.8 },
};

const BARK = new THREE.Color(0x8b5843);

function buildTree(kind: "a" | "b", seed: number): THREE.Group {
  const A = ARCH[kind];
  const r = rng(seed * 7919 + (kind === "a" ? 11 : 97));

  // trunk: a tapered, slightly flared cylinder with a lean, plus branch stubs reaching up into the crown
  const lean = (r() - 0.5) * 0.25;
  const trunkParts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(A.trunkR * 0.55, A.trunkR * 1.2, A.trunkH, 6, 1);
  trunk.translate(0, A.trunkH / 2, 0);
  trunk.applyMatrix4(new THREE.Matrix4().makeShear(lean, 0, 0, 0, 0, 0)); // x += lean * y
  trunkParts.push(trunk);
  for (let i = 0; i < A.branches; i++) {
    const ang = (i / A.branches) * Math.PI * 2 + r() * 1.2;
    const len = 1.2 + r() * 1.0;
    const y0 = A.trunkH * (0.45 + r() * 0.3);
    const b = new THREE.CylinderGeometry(A.trunkR * 0.18, A.trunkR * 0.32, len, 5, 1);
    b.translate(0, len / 2, 0);
    const tilt = 0.7 + r() * 0.4;
    b.applyMatrix4(
      new THREE.Matrix4()
        .makeTranslation(lean * y0, y0, 0)
        .multiply(new THREE.Matrix4().makeRotationY(ang))
        .multiply(new THREE.Matrix4().makeRotationZ(-tilt)),
    );
    trunkParts.push(b);
  }

  // foliage: balls of leaf sprigs scattered through an ellipsoid; the first sits on top so the crown has a peak
  const balls: Ball[] = [];
  for (let i = 0; i < A.blobs; i++) {
    const top = i === 0;
    const rad = A.blobR[0] + r() * (A.blobR[1] - A.blobR[0]);
    const u = r() * Math.PI * 2;
    const rr = top ? 0 : Math.sqrt(r()) * 0.85;
    const y = top ? A.crownRY * 0.55 : (r() * 2 - 1) * A.crownRY * 0.7;
    balls.push({ at: new THREE.Vector3(Math.cos(u) * rr * A.crownRX + lean * A.crownY, A.crownY + y, Math.sin(u) * rr * A.crownRX), r: new THREE.Vector3(rad, rad * 0.85, rad), young: y > 0.4 && r() < 0.6 });
  }
  const leaves = new Leaves();
  crown(leaves, "forest", balls, 14, 1.35, seed * 31 + (kind === "a" ? 1 : 2));

  const parts = [...trunkParts.map((p) => plantPart(p, BARK, true)), leaves.build()];
  const mesh = new THREE.Mesh(mergeGeometries(parts)!, sharedPlants());
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

/** Normalise like loadProp(..., "height"): `height` tall, centred on x/z, feet at y = 0. */
function fit(tree: THREE.Group, height: number): THREE.Object3D {
  const box = new THREE.Box3().setFromObject(tree);
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  tree.position.set(-c.x, -box.min.y, -c.z);
  const wrap = new THREE.Group();
  wrap.add(tree);
  wrap.scale.setScalar(height / Math.max(size.y, 1e-6));
  return wrap;
}

/** Tree models (alternating tree_a-like and tree_b-like, `variants` seeds each), `height` metres tall. */
export function buildJungleTrees(height: number, variants = 3): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  for (let v = 0; v < variants; v++) for (const kind of ["a", "b"] as const) out.push(fit(buildTree(kind, v + 1), height));
  return out;
}

/**
 * Procedural fern replacing props/fern.glb: a rosette of arching fronds cut from the leaf atlas, fitted by height like
 * loadProp(..., "height"), about 3.4 times as wide as it is tall, as the old model was.
 */
export function buildFern(height: number, seed = 1): THREE.Object3D {
  const r = rng(seed * 104729);
  const out = new Leaves();
  const fronds = 11;
  for (let f = 0; f < fronds; f++) {
    const ang = (f / fronds) * Math.PI * 2 + (r() - 0.5) * 0.5;
    const len = 3.6 + r() * 1.0;
    const rise = 1.6 + r() * 0.8;
    const spine = Array.from({ length: 8 }, (_, i) => {
      const t = i / 7;
      return new THREE.Vector3(Math.cos(ang) * (0.15 + len * t), 0.05 + rise * Math.sin(t * Math.PI * 0.72), Math.sin(ang) * (0.15 + len * t));
    });
    const k = 0.85 + r() * 0.3;
    out.frond("fern", spine, new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang)), 1.7 + r() * 0.5, new THREE.Color(k * 1.05, k, k * 0.85));
  }
  const mesh = new THREE.Mesh(out.build(), sharedPlants());
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  return fit(g, height);
}
