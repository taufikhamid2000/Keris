// Ramai di pasar: the Pasar's street life round its stalls, built in code (no model to upload).
//
// Sellers on mats (tikar) with their goods in baskets and heaps, cloth awnings on four poles, and a few cooking
// hearths with a pot and their smoke. Laid out once from the ground round the market's middle (clear, dry, level,
// off every walk), from a random stream of its own, so it is the same every visit and never moves the map's own
// placements. Everything still is merged into two meshes (what stays and the goods, put away after market hours);
// the smoke is one set of points. Three draw calls in all.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vec2 } from "./logic";

export type StallKind = "tikar" | "payung" | "dapur";

export interface StallSpot {
  kind: StallKind;
  x: number;
  z: number;
  yaw: number;
}

/** how many of each round the Pasar, by quality tier; between `inner` and `outer` metres from its middle */
export const PASAR_LIFE = {
  low: { tikar: 8, payung: 4, dapur: 2 },
  high: { tikar: 16, payung: 8, dapur: 4 },
  inner: 14,
  outer: 72,
  tries: 400,
  /** the room each takes (radius), and the most the ground may fall across it */
  room: { tikar: 1.3, payung: 1.8, dapur: 1.1 } as Record<StallKind, number>,
  slope: 0.35,
  /** smoke: puffs a hearth, how high they rise (m) and in how long (s) */
  puffs: 10,
  rise: 6,
  life: 7,
};

export interface PasarGround {
  /** nothing solid within r, dry, and no walk within r */
  free(x: number, z: number, r: number): boolean;
  ground(x: number, z: number): number;
}

/** Lay the market's street life out round `mid`: tries random spots till each kind has its count. */
export function layStalls(mid: Vec2, want: Record<StallKind, number>, g: PasarGround, rand: () => number): StallSpot[] {
  const out: StallSpot[] = [];
  const left = { ...want };
  const order: StallKind[] = ["payung", "dapur", "tikar"];
  for (let t = 0; t < PASAR_LIFE.tries && order.some((k) => left[k] > 0); t++) {
    const kind = order.find((k) => left[k] > 0)!;
    const a = rand() * Math.PI * 2;
    const r = PASAR_LIFE.inner + Math.sqrt(rand()) * (PASAR_LIFE.outer - PASAR_LIFE.inner);
    const x = mid.x + Math.sin(a) * r;
    const z = mid.z + Math.cos(a) * r;
    const room = PASAR_LIFE.room[kind];
    if (!g.free(x, z, room)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < room + PASAR_LIFE.room[o.kind])) continue;
    const h = g.ground(x, z);
    let level = true;
    for (let k = 0; k < 4 && level; k++) level = Math.abs(g.ground(x + Math.sin(k * 1.571) * room, z + Math.cos(k * 1.571) * room) - h) < PASAR_LIFE.slope;
    if (!level) continue;
    // facing the market's middle, where the buyers come from
    out.push({ kind, x, z, yaw: Math.atan2(mid.x - x, mid.z - z) });
    left[kind]--;
  }
  return out;
}

// ---------------------------------------------------------------- the meshes

/** muted cloth for the awnings (never yellow: the Sultan's colour), pandan matting, goods */
const CLOTH = [0x3a4a6a, 0x7a3a2a, 0xd8ccb0, 0x5a4a3a, 0x4a5a3a];
const MAT = 0xa89060;
const WOOD = 0x6a4e30;
const RATTAN = 0x8a6a3e;
const GOODS = [0x8a3a2a, 0x5a7a2a, 0xc0a060, 0x7a5a3a, 0x9a6a4a, 0xb04a2a, 0x3a5a2a];
const STONE = 0x6a665e;
const POT = 0x2e2a26;

function paint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const geo = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.deleteAttribute("uv");
  if (geo !== g) g.dispose();
  return geo;
}

/** a part made at the origin, turned and set at a spot standing on ground y */
function put(g: THREE.BufferGeometry, s: StallSpot, y: number): THREE.BufferGeometry {
  g.rotateY(s.yaw);
  g.translate(s.x, y, s.z);
  return g;
}

function goods(s: StallSpot, y: number, rand: () => number, out: THREE.BufferGeometry[]) {
  const mat = new THREE.BoxGeometry(1.8, 0.03, 1.1);
  mat.translate(0, 0.015, 0);
  out.push(put(paint(mat, MAT), s, y));
  const n = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const bx = -0.6 + (i / Math.max(1, n - 1)) * 1.2;
    const bz = (rand() - 0.5) * 0.4;
    const basket = new THREE.CylinderGeometry(0.2, 0.15, 0.18, 7, 1, false);
    basket.translate(bx, 0.12, bz);
    out.push(put(paint(basket, RATTAN), s, y));
    const heap = new THREE.SphereGeometry(0.18, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2);
    heap.scale(1, 0.55, 1);
    heap.translate(bx, 0.2, bz);
    out.push(put(paint(heap, GOODS[Math.floor(rand() * GOODS.length)]), s, y));
  }
}

function awning(s: StallSpot, y: number, rand: () => number, out: THREE.BufferGeometry[]) {
  const w = 1.4;
  const d = 1.1;
  for (const [px, pz, h] of [[-w, -d, 2.2], [w, -d, 2.2], [-w, d, 1.8], [w, d, 1.8]]) {
    const post = new THREE.CylinderGeometry(0.04, 0.05, h, 5);
    post.translate(px, h / 2, pz);
    out.push(put(paint(post, WOOD), s, y));
  }
  // the cloth, sloping from the front (toward the buyers) down to the back
  const cloth = new THREE.PlaneGeometry(w * 2 + 0.3, d * 2 + 0.4);
  cloth.rotateX(-Math.PI / 2 - Math.atan2(0.4, d * 2));
  cloth.translate(0, 2.0, 0);
  out.push(put(paint(cloth, CLOTH[Math.floor(rand() * CLOTH.length)]), s, y));
}

function hearth(s: StallSpot, y: number, out: THREE.BufferGeometry[]) {
  for (let k = 0; k < 3; k++) {
    const st = new THREE.DodecahedronGeometry(0.13, 0);
    st.scale(1, 0.8, 1);
    st.translate(Math.sin((k * Math.PI * 2) / 3) * 0.22, 0.08, Math.cos((k * Math.PI * 2) / 3) * 0.22);
    out.push(put(paint(st, STONE), s, y));
  }
  const pot = new THREE.SphereGeometry(0.24, 8, 5);
  pot.scale(1, 0.8, 1);
  pot.translate(0, 0.32, 0);
  out.push(put(paint(pot, POT), s, y));
  const wood = new THREE.CylinderGeometry(0.03, 0.03, 0.7, 4);
  wood.rotateZ(Math.PI / 2);
  wood.translate(0.3, 0.04, 0);
  out.push(put(paint(wood, WOOD), s, y));
}

const smokeVert = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uRise;
uniform float uLife;
uniform float uScale;
uniform float uOn;
varying float vA;
void main() {
  float k = fract(uTime / uLife + aSeed);
  vec3 p = position;
  p.y += k * uRise;
  p.x += sin(aSeed * 40.0 + uTime * 0.6) * k * 1.2 + k * k * 1.5;
  p.z += cos(aSeed * 31.0 + uTime * 0.5) * k * 0.8;
  vA = (1.0 - k) * smoothstep(0.0, 0.12, k) * 0.5 * uOn;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uScale * (0.6 + k * 2.4) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const smokeFrag = /* glsl */ `
varying float vA;
uniform vec3 uColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.1, length(c)) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}`;

/** The Pasar's street life: built once from its spots, goods put away and smoke out after market hours. */
export class PasarLifeView {
  readonly root = new THREE.Group();
  private goods: THREE.Mesh | null = null;
  private smoke: THREE.Points | null = null;
  private uniforms = {
    uTime: { value: 0 },
    uRise: { value: PASAR_LIFE.rise },
    uLife: { value: PASAR_LIFE.life },
    uScale: { value: 900 },
    uOn: { value: 1 },
    uColor: { value: new THREE.Color(0xb8b4ac) },
  };

  constructor(spots: StallSpot[], ground: (x: number, z: number) => number, rand: () => number) {
    this.root.name = "pasarLife";
    const still: THREE.BufferGeometry[] = [];
    const wares: THREE.BufferGeometry[] = [];
    const puffs: number[] = [];
    const seeds: number[] = [];
    for (const s of spots) {
      const y = ground(s.x, s.z);
      if (s.kind === "tikar") goods(s, y, rand, wares);
      else if (s.kind === "payung") {
        awning(s, y, rand, still);
        goods(s, y, rand, wares);
      } else {
        hearth(s, y, still);
        for (let k = 0; k < PASAR_LIFE.puffs; k++) {
          puffs.push(s.x, y + 0.5, s.z);
          seeds.push(k / PASAR_LIFE.puffs + rand() * 0.05);
        }
      }
    }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
    const mesh = (parts: THREE.BufferGeometry[]) => {
      if (!parts.length) return null;
      const g = mergeGeometries(parts, false)!;
      for (const p of parts) p.dispose();
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
      return m;
    };
    mesh(still);
    this.goods = mesh(wares);
    if (puffs.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(puffs, 3));
      g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
      // (the puffs drift up and downwind of their hearths: room for that in the bounds)
      const b = new THREE.Sphere();
      b.setFromPoints(Array.from({ length: puffs.length / 3 }, (_, k) => new THREE.Vector3(puffs[k * 3], puffs[k * 3 + 1], puffs[k * 3 + 2])));
      b.radius += PASAR_LIFE.rise + 3;
      g.boundingSphere = b;
      const m = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: smokeVert, fragmentShader: smokeFrag, transparent: true, depthWrite: false });
      this.smoke = new THREE.Points(g, m);
      this.smoke.frustumCulled = true;
      this.root.add(this.smoke);
    }
  }

  /** `time` seconds; `open` 0..1 how full the market is (crowdLife.marketShare); `seen` whether it is near enough to draw */
  update(time: number, open: number, seen: boolean) {
    this.root.visible = seen;
    this.uniforms.uTime.value = time % 3600;
    this.uniforms.uOn.value = open > 0 ? 1 : 0;
    if (this.goods) this.goods.visible = open > 0;
    if (this.smoke) this.smoke.visible = open > 0;
  }

  dispose() {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | undefined;
      mat?.dispose();
    });
    this.root.removeFromParent();
  }
}
