// The shapes of the two big animals, built from curves and blobs: the elephant (gajah) and the crocodile (buaya). The
// small ones are in fauna.ts; these have more to them, so they have a file of their own.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function part(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute("uv");
  const n = out.getAttribute("position").count;
  const c = new Float32Array(n * 3);
  const col = new THREE.Color(color);
  for (let i = 0; i < n; i++) col.toArray(c, i * 3);
  out.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return out;
}
export const blob = (sx: number, sy: number, sz: number, x: number, y: number, z: number, color: number, rx = 0) => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  g.scale(sx, sy, sz);
  g.rotateX(rx);
  g.translate(x, y, z);
  return part(g, color);
};
export const legGeo = (r: number, len: number, color: number) => part(new THREE.CylinderGeometry(r, r * 0.8, len, 5, 1).translate(0, -len / 2, 0), color);
export const cone = (r: number, h: number, x: number, y: number, z: number, color: number, rx = 0, rz = 0) =>
  part(new THREE.ConeGeometry(r, h, 5).rotateX(rx).rotateZ(rz).translate(x, y, z), color);

export interface Model {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  /** where the head hangs from (it dips to graze) */
  neck: THREE.Vector3;
  leg: THREE.BufferGeometry;
  legs: [number, number, number][];
  /** how far a grazing head dips (radians) */
  dip: number;
  /** a tail that swishes, from its root, and the left ear (the right is its mirror) from its root on the head */
  tail?: { geo: THREE.BufferGeometry; at: [number, number, number] };
  ear?: { geo: THREE.BufferGeometry; at: [number, number, number] };
}

/** a tube along a curve through `pts`, its radius from `radii` along it (each, width by height, scaled by wide and tall), closed at both ends */
export function tube(pts: [number, number, number][], radii: number[], color: number, sides = 6, wide = 1, tall = 1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const rings = (pts.length - 1) * 4 + 1;
  const pos: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    const c = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = new THREE.Vector3().crossVectors(tan, Math.abs(tan.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    const lift = new THREE.Vector3().crossVectors(side, tan).normalize();
    const f = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(f));
    const r = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      pos.push(c.x + (side.x * Math.cos(a) * wide + lift.x * Math.sin(a) * tall) * r, c.y + (side.y * Math.cos(a) * wide + lift.y * Math.sin(a) * tall) * r, c.z + (side.z * Math.cos(a) * wide + lift.z * Math.sin(a) * tall) * r);
    }
  }
  for (let i = 0; i < rings - 1; i++)
    for (let s = 0; s < sides; s++) {
      const a = i * sides + s;
      const b = i * sides + ((s + 1) % sides);
      idx.push(a, a + sides, b, b, a + sides, b + sides);
    }
  for (const [ring, flip] of [[0, true], [rings - 1, false]] as const) {
    const c = pos.length / 3;
    const base = ring * sides;
    const ctr = curve.getPoint(ring / (rings - 1));
    pos.push(ctr.x, ctr.y, ctr.z);
    for (let s = 0; s < sides; s++) idx.push(c, base + (flip ? (s + 1) % sides : s), base + (flip ? s : (s + 1) % sides));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return part(g, color);
}

const GREY = 0x6e6866;
const GREY_DARK = 0x5a5452;
const GREY_LIGHT = 0x7c7472;
const IVORY = 0xeee6d4;
const NAIL = 0xd8cfb8;

/** a foot-and-leg pillar of an elephant, hung from its top: a column that widens a little at the knee, a round foot and toenails */
function elephantLeg(len: number): THREE.BufferGeometry {
  return mergeGeometries([
    part(new THREE.CylinderGeometry(0.3, 0.27, len - 0.1, 8, 1).translate(0, -(len - 0.1) / 2, 0), 0x625c5a),
    part(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 8, 1).translate(0, -len + 0.06, 0), GREY_DARK),
    ...[-1, 0, 1].map((i) => part(new THREE.BoxGeometry(0.08, 0.07, 0.07).translate(i * 0.1, -len + 0.08, 0.3 - Math.abs(i) * 0.03), NAIL)),
  ]);
}

/** a ~2.9 m elephant: barrel, arched back, domed head with a curved trunk and tusks; the Sultan's wear a cloth and a howdah. Faces +z. */
export function elephant(royal: boolean): Model {
  const parts = [
    blob(0.92, 0.92, 1.5, 0, 1.95, 0, GREY),
    blob(0.88, 0.95, 0.72, 0, 2.05, 0.82, GREY),
    blob(0.86, 0.95, 0.72, 0, 2.02, -0.88, GREY),
    blob(0.55, 0.28, 1.0, 0, 2.66, -0.05, GREY),
    blob(0.7, 0.5, 1.15, 0, 1.4, 0, GREY_LIGHT),
  ];
  if (royal)
    parts.push(
      part(new THREE.BoxGeometry(1.9, 0.08, 1.7).translate(0, 2.92, 0.05), 0x9a1c18),
      part(new THREE.BoxGeometry(2.0, 0.5, 0.05).translate(0, 2.65, 0.9), 0xd8a838),
      part(new THREE.BoxGeometry(1.2, 0.55, 1.1).translate(0, 3.25, 0), 0x6a3a1c),
      part(new THREE.ConeGeometry(0.85, 0.6, 4).rotateY(Math.PI / 4).translate(0, 3.85, 0), 0xc89a3a),
    );
  const tusk = (s: number) => tube([[s * 0.3, -0.35, 0.78], [s * 0.38, -0.65, 1.05], [s * 0.36, -0.82, 1.5], [s * 0.3, -0.7, 1.92]], [0.08, 0.065, 0.04, 0.012], IVORY, 5);
  return {
    body: mergeGeometries(parts),
    head: mergeGeometries([
      blob(0.62, 0.66, 0.58, 0, 0.12, 0.3, GREY),
      // the domed forehead, cheeks and small eyes
      blob(0.5, 0.3, 0.4, 0, 0.5, 0.36, GREY),
      blob(0.5, 0.42, 0.45, 0, -0.18, 0.52, GREY_LIGHT),
      blob(0.05, 0.05, 0.05, -0.53, 0.18, 0.66, 0x1c1816),
      blob(0.05, 0.05, 0.05, 0.53, 0.18, 0.66, 0x1c1816),
      // the trunk: thick at the root, ringed by its curve, curling forward at the tip
      blob(0.26, 0.3, 0.26, 0, -0.1, 0.82, GREY),
      tube([[0, -0.1, 0.78], [0, -0.55, 0.98], [0, -1.1, 1.05], [0, -1.55, 1.0], [0, -1.82, 0.84]], [0.26, 0.21, 0.15, 0.11, 0.07], GREY, 7),
      tusk(-1),
      tusk(1),
    ]),
    tail: { geo: mergeGeometries([tube([[0, 0, 0], [0, -0.45, -0.08], [0, -0.9, -0.05], [0, -1.18, 0]], [0.07, 0.05, 0.035, 0.03], GREY_DARK, 5), blob(0.07, 0.16, 0.07, 0, -1.3, 0, 0x2e2a28)]), at: [0, 2.15, -1.55] },
    // an ear is a broad plate hung from the head, flaring out behind, its edge nearest the head the root
    ear: { geo: part(new THREE.IcosahedronGeometry(1, 1).scale(0.04, 0.62, 0.52).translate(-0.1, -0.4, -0.3).rotateY(0.5), 0x7a7270), at: [-0.55, 0.3, 0.1] },
    neck: new THREE.Vector3(0, 2.25, 1.35),
    leg: elephantLeg(1.35),
    legs: [
      [-0.55, 1.35, 0.85],
      [0.55, 1.35, 0.85],
      [-0.55, 1.35, -0.85],
      [0.55, 1.35, -0.85],
    ],
    dip: 0.35,
  };
}

/** a crocodile, flat to the water: about 4.6 m, snout to tail tip. Faces +z; the eyes stand just clear of the water. */
export function buayaModel(): THREE.BufferGeometry {
  const O = 0x3e4a2e;
  const L = 0x4a5636;
  const SCUTE = 0x2a3320;
  const BELLY = 0xb4aa7c;
  const TOOTH = 0xeae6d2;
  const parts: THREE.BufferGeometry[] = [
    blob(0.4, 0.17, 0.85, 0, 0.12, -0.05, O),
    blob(0.34, 0.1, 0.75, 0, 0.04, -0.05, BELLY),
    // head: the skull, the long upper jaw ending in a bulb with the nostrils, the paler lower jaw beneath
    blob(0.27, 0.13, 0.42, 0, 0.15, 0.95, L),
    blob(0.18, 0.07, 0.55, 0, 0.14, 1.45, L),
    blob(0.14, 0.07, 0.13, 0, 0.17, 1.92, L),
    blob(0.15, 0.045, 0.55, 0, 0.07, 1.42, BELLY),
    blob(0.025, 0.02, 0.025, -0.05, 0.22, 2.0, 0x1a1c14),
    blob(0.025, 0.02, 0.025, 0.05, 0.22, 2.0, 0x1a1c14),
    // the eyes: raised on the brow, yellow with a slit
    blob(0.075, 0.06, 0.08, -0.16, 0.27, 0.92, 0xc8b040),
    blob(0.075, 0.06, 0.08, 0.16, 0.27, 0.92, 0xc8b040),
    blob(0.012, 0.045, 0.02, -0.16, 0.29, 0.97, 0x1a1c14),
    blob(0.012, 0.045, 0.02, 0.16, 0.29, 0.97, 0x1a1c14),
    // the tail: deep and narrow, snaking, thinning to a point
    tube([[0, 0.12, -0.7], [0.12, 0.1, -1.3], [-0.1, 0.08, -2.0], [0.05, 0.06, -2.7]], [0.3, 0.2, 0.1, 0.02], O, 8, 0.8, 1.2),
  ];
  // teeth along both jaws, the upper ones down and the lower ones up, and a double row of scutes down the back
  for (let k = 0; k < 7; k++)
    for (const s of [-1, 1]) {
      parts.push(cone(0.014, 0.06, s * 0.17, 0.08, 1.12 + k * 0.12, TOOTH, Math.PI));
      parts.push(cone(0.012, 0.05, s * 0.14, 0.1, 1.18 + k * 0.12, TOOTH));
    }
  for (let k = 0; k < 11; k++)
    for (const s of [-1, 1]) parts.push(part(new THREE.ConeGeometry(0.06, 0.1 - k * 0.003, 4).translate(s * 0.1, 0.3 - (k > 7 ? 0.05 : 0), 0.65 - k * 0.22), SCUTE));
  // four splayed legs with feet and claws
  for (const [x, z] of [[0.5, 0.7], [0.5, -0.6]] as const)
    for (const s of [-1, 1]) {
      // the limb out from the shoulder, bent down at the elbow to a broad foot with three claws
      parts.push(tube([[s * 0.36, 0.12, z], [s * (x + 0.14), 0.13, z + 0.02], [s * (x + 0.3), 0.05, z + 0.1]], [0.13, 0.1, 0.07], O, 6));
      parts.push(blob(0.13, 0.035, 0.18, s * (x + 0.32), 0.03, z + 0.2, O));
      for (const j of [-1, 0, 1]) parts.push(cone(0.012, 0.06, s * (x + 0.32) + j * 0.06, 0.03, z + 0.4, TOOTH, Math.PI / 2));
    }
  return mergeGeometries(parts);
}

/** a leg hung from its top: a thigh that tapers through the knee to a slim shank, and a dark hoof */
function hoofLeg(len: number, r: number, color: number, hoof: number): THREE.BufferGeometry {
  return mergeGeometries([
    tube([[0, 0, 0], [0, -len * 0.42, 0.012], [0, -len * 0.9, 0]], [r, r * 0.55, r * 0.42], color, 6),
    part(new THREE.CylinderGeometry(r * 0.45, r * 0.55, len * 0.1, 6).translate(0, -len * 0.95, 0.004), hoof),
  ]);
}

/** a water buffalo: deep barrel, a hump of shoulder, a short thick neck, and the broad crescent of its horns */
export function kerbau(): Model {
  const C = 0x3a3634;
  const LIGHT = 0x4a4442;
  const HORN = 0x8a8070;
  const horn = (s: number) => tube([[s * 0.12, 0.12, 0.12], [s * 0.42, 0.16, 0.02], [s * 0.62, 0.2, -0.22], [s * 0.56, 0.32, -0.44]], [0.065, 0.05, 0.035, 0.008], HORN, 6);
  return {
    body: mergeGeometries([
      blob(0.48, 0.5, 0.9, 0, 1.02, -0.05, C),
      blob(0.46, 0.54, 0.42, 0, 1.1, 0.52, C),
      blob(0.44, 0.47, 0.38, 0, 1.05, -0.7, C),
      blob(0.4, 0.3, 0.7, 0, 0.78, 0, LIGHT),
      tube([[0, 1.12, 0.7], [0, 1.18, 0.95]], [0.32, 0.25], C, 8),
    ]),
    tail: { geo: mergeGeometries([tube([[0, 0, 0], [0, -0.35, -0.05], [0, -0.65, -0.02]], [0.04, 0.025, 0.02], 0x2a2624, 5), blob(0.04, 0.09, 0.04, 0, -0.72, 0, 0x1a1816)]), at: [0, 1.15, -1.02] },
    ear: { geo: blob(0.15, 0.03, 0.07, -0.13, 0, 0, 0x2e2a28), at: [-0.18, 0.02, 0.1] },
    head: mergeGeometries([
      blob(0.2, 0.2, 0.28, 0, 0, 0.18, 0x3e3a38),
      blob(0.16, 0.13, 0.15, 0, -0.13, 0.45, 0x5a5250),
      blob(0.03, 0.025, 0.02, -0.06, -0.12, 0.6, 0x161412),
      blob(0.03, 0.025, 0.02, 0.06, -0.12, 0.6, 0x161412),
      blob(0.03, 0.03, 0.03, -0.17, 0.05, 0.3, 0x161412),
      blob(0.03, 0.03, 0.03, 0.17, 0.05, 0.3, 0x161412),
      blob(0.18, 0.07, 0.1, 0, 0.15, 0.1, 0x2e2a28),
      horn(-1),
      horn(1),
    ]),
    neck: new THREE.Vector3(0, 1.2, 0.95),
    leg: hoofLeg(0.78, 0.11, 0x2e2a28, 0x161412),
    legs: [
      [-0.3, 0.78, 0.6],
      [0.3, 0.78, 0.6],
      [-0.3, 0.78, -0.62],
      [0.3, 0.78, -0.62],
    ],
    dip: 0.75,
  };
}

/** a kampung goat (kambing katjang): brown with a pale belly and a dark face stripe, swept-back horns, a little beard */
export function kambing(): Model {
  const C = 0xa8845a;
  const PALE = 0xe4d6bc;
  const DARK = 0x4a3626;
  const horn = (s: number) => tube([[s * 0.03, 0.08, 0.02], [s * 0.045, 0.15, -0.04], [s * 0.07, 0.17, -0.13]], [0.018, 0.012, 0.004], 0x3a3028, 5);
  return {
    body: mergeGeometries([
      blob(0.16, 0.18, 0.34, 0, 0.62, 0, C),
      blob(0.15, 0.19, 0.16, 0, 0.62, 0.22, C),
      blob(0.15, 0.17, 0.15, 0, 0.66, -0.25, C),
      blob(0.12, 0.08, 0.26, 0, 0.5, 0, PALE),
      blob(0.03, 0.02, 0.32, 0, 0.8, -0.02, DARK),
      tube([[0, 0.68, 0.24], [0, 0.78, 0.36]], [0.09, 0.065], C, 6),
    ]),
    tail: { geo: cone(0.03, 0.1, 0, 0.04, -0.01, DARK, -0.6), at: [0, 0.74, -0.38] },
    ear: { geo: blob(0.065, 0.018, 0.03, -0.055, -0.01, 0, C), at: [-0.06, 0.06, 0.04] },
    head: mergeGeometries([
      blob(0.07, 0.075, 0.09, 0, 0.02, 0.04, C),
      blob(0.045, 0.045, 0.08, 0, -0.03, 0.13, C),
      blob(0.02, 0.05, 0.09, 0, 0.03, 0.09, DARK),
      blob(0.014, 0.014, 0.014, -0.055, 0.04, 0.08, 0x161412),
      blob(0.014, 0.014, 0.014, 0.055, 0.04, 0.08, 0x161412),
      cone(0.02, 0.07, 0, -0.1, 0.15, DARK, Math.PI),
      horn(-1),
      horn(1),
    ]),
    neck: new THREE.Vector3(0, 0.78, 0.36),
    leg: hoofLeg(0.45, 0.036, C, 0x2a2018),
    legs: [
      [-0.09, 0.45, 0.23],
      [0.09, 0.45, 0.23],
      [-0.09, 0.45, -0.25],
      [0.09, 0.45, -0.25],
    ],
    dip: 0.9,
  };
}

/** a long-tailed macaque: hunched, a flat pink face under a brow, pale sideburns and a long tail held in an arc */
export function kera(): Model {
  const FUR = 0x7a6a58;
  const PALE = 0xa89a80;
  const FACE = 0xc89a88;
  return {
    body: mergeGeometries([blob(0.12, 0.13, 0.18, 0, 0.38, -0.03, FUR), blob(0.11, 0.13, 0.1, 0, 0.41, 0.1, FUR), blob(0.08, 0.06, 0.12, 0, 0.3, 0.02, PALE)]),
    tail: { geo: tube([[0, 0, 0], [0, 0.02, -0.15], [0, -0.05, -0.32], [0, -0.17, -0.45], [0, -0.28, -0.5]], [0.022, 0.018, 0.015, 0.012, 0.008], 0x6a5a48, 5), at: [0, 0.42, -0.2] },
    ear: { geo: blob(0.025, 0.032, 0.012, -0.02, 0, 0, FACE), at: [-0.075, 0.05, 0.03] },
    head: mergeGeometries([
      blob(0.08, 0.08, 0.08, 0, 0.03, 0.02, FUR),
      blob(0.055, 0.06, 0.03, 0, 0.01, 0.08, FACE),
      blob(0.036, 0.03, 0.035, 0, -0.025, 0.1, 0xb88a78),
      blob(0.06, 0.015, 0.025, 0, 0.055, 0.085, FUR),
      blob(0.03, 0.04, 0.03, -0.07, 0.0, 0.05, PALE),
      blob(0.03, 0.04, 0.03, 0.07, 0.0, 0.05, PALE),
      blob(0.011, 0.011, 0.008, -0.022, 0.03, 0.105, 0x1a1210),
      blob(0.011, 0.011, 0.008, 0.022, 0.03, 0.105, 0x1a1210),
    ]),
    neck: new THREE.Vector3(0, 0.5, 0.15),
    leg: mergeGeometries([tube([[0, 0, 0], [0, -0.13, 0.015], [0, -0.24, 0]], [0.032, 0.024, 0.02], FUR, 5), blob(0.025, 0.012, 0.04, 0, -0.255, 0.015, 0x4a3a30)]),
    legs: [
      [-0.08, 0.27, 0.12],
      [0.08, 0.27, 0.12],
      [-0.08, 0.27, -0.13],
      [0.08, 0.27, -0.13],
    ],
    dip: 0.6,
  };
}

/** a mouse deer: tiny and high in the rump, a white-striped throat, a pointed snout, big dark eyes, legs like pencils */
export function kancil(): Model {
  const C = 0x8a5a32;
  const PALE = 0xe8dcc8;
  return {
    body: mergeGeometries([
      blob(0.085, 0.095, 0.17, 0, 0.3, 0, C),
      blob(0.09, 0.105, 0.09, 0, 0.32, -0.11, C),
      blob(0.05, 0.05, 0.08, 0, 0.25, 0.09, PALE),
      tube([[0, 0.32, 0.12], [0, 0.37, 0.17]], [0.04, 0.03], C, 6),
      blob(0.012, 0.035, 0.03, 0, 0.32, 0.15, PALE),
    ]),
    head: mergeGeometries([
      blob(0.04, 0.042, 0.05, 0, 0.01, 0.02, 0x7a4a2a),
      tube([[0, 0.0, 0.04], [0, -0.01, 0.1], [0, -0.02, 0.135]], [0.03, 0.02, 0.01], 0x7a4a2a, 6),
      blob(0.008, 0.007, 0.007, 0, -0.018, 0.14, 0x141010),
      blob(0.012, 0.012, 0.01, -0.03, 0.02, 0.045, 0x141010),
      blob(0.012, 0.012, 0.01, 0.03, 0.02, 0.045, 0x141010),
    ]),
    tail: { geo: blob(0.02, 0.03, 0.02, 0, 0.01, -0.01, PALE), at: [0, 0.37, -0.2] },
    ear: { geo: blob(0.01, 0.024, 0.017, -0.004, 0.022, 0, 0x5a3a22), at: [-0.03, 0.035, 0.0] },
    neck: new THREE.Vector3(0, 0.38, 0.17),
    leg: hoofLeg(0.22, 0.016, 0x6a4022, 0x1a1210),
    legs: [
      [-0.045, 0.22, 0.11],
      [0.045, 0.22, 0.11],
      [-0.05, 0.24, -0.12],
      [0.05, 0.24, -0.12],
    ],
    dip: 0.8,
  };
}

/** a kampung hen: a round body with darker wings, a full breast, a red comb and wattle, a fan of tail feathers, scaly yellow feet */
export function ayam(): Model {
  const C = 0x8a4a22;
  const WING = 0x5e3218;
  const RED = 0xc0281c;
  const feather = (x: number, up: number, color: number) => tube([[0, 0, 0], [x * 0.5, 0.07 * up, -0.05], [x, 0.11 * up, -0.12]], [0.025, 0.02, 0.006], color, 4, 0.5, 1);
  return {
    body: mergeGeometries([
      blob(0.1, 0.1, 0.14, 0, 0.22, -0.01, C),
      blob(0.08, 0.09, 0.08, 0, 0.21, 0.07, 0xa05a2a),
      blob(0.03, 0.065, 0.11, -0.08, 0.23, -0.02, WING),
      blob(0.03, 0.065, 0.11, 0.08, 0.23, -0.02, WING),
      tube([[0, 0.25, 0.08], [0, 0.29, 0.12]], [0.045, 0.035], 0x9a5a2a, 6),
    ]),
    tail: { geo: mergeGeometries([feather(-0.03, 1, 0x2a3a2a), feather(0, 1.2, 0x1e2a1e), feather(0.03, 1, 0x2a3a2a), feather(0, 0.7, WING)]), at: [0, 0.26, -0.12] },
    head: mergeGeometries([
      blob(0.042, 0.048, 0.048, 0, 0.04, 0.02, 0x9a5a2a),
      cone(0.012, 0.035, -0.0, 0.1, 0.0, RED),
      cone(0.014, 0.04, 0, 0.1, 0.025, RED),
      cone(0.012, 0.035, 0, 0.095, 0.05, RED),
      blob(0.012, 0.022, 0.012, 0, -0.005, 0.06, RED),
      cone(0.013, 0.04, 0, 0.035, 0.08, 0xd8a838, Math.PI / 2),
      blob(0.007, 0.007, 0.007, -0.03, 0.05, 0.045, 0x141010),
      blob(0.007, 0.007, 0.007, 0.03, 0.05, 0.045, 0x141010),
    ]),
    neck: new THREE.Vector3(0, 0.29, 0.12),
    leg: mergeGeometries([
      part(new THREE.CylinderGeometry(0.012, 0.01, 0.11, 5).translate(0, -0.055, 0), 0xc8a040),
      ...[-0.5, 0, 0.5].map((a) => part(new THREE.BoxGeometry(0.008, 0.006, 0.05).translate(0, -0.107, 0.022).rotateY(a), 0xc8a040)),
    ]),
    legs: [
      [-0.04, 0.12, 0],
      [0.04, 0.12, 0],
    ],
    dip: 1.2,
  };
}
