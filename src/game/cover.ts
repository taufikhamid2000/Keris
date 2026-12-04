// What grows and lies on the open map's ground near the player: grass tufts and tall lalang, broad-leaved weeds,
// ferns, little flowers, fallen leaves, pebbles, stones and rice. Small instanced shapes laid by the terrain's weights
// in 8 m cells round the camera (the same every time you come back), swaying in the wind, parting where you walk,
// and shrinking away at the edge of their reach so nothing pops.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYERS, type Layer } from "./groundPaint";
import { CELLS } from "./plantPaint";
import { Leaves, plantAtlas } from "./plants";

const CELL = 8;

export interface CoverSource {
  /** goes up when what stands on the map changes */
  version: number;
  /** the ground's weights at game (x, z), in LAYERS' order, into out */
  weights(x: number, z: number, out: number[]): number[];
  height(x: number, z: number): number;
  /** water stands over the ground there */
  wet(x: number, z: number): boolean;
  /** the patches nothing grows in that touch the game-coordinate box, each answering whether a point is inside it */
  blocked(x0: number, z0: number, x1: number, z1: number): ((x: number, z: number) => boolean)[];
}

type RGB = readonly [number, number, number];

/** a little seeded generator */
const seeded = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

class Shape {
  private pos: number[] = [];
  private col: number[] = [];
  private nor: number[] = [];
  private c = new THREE.Color();
  /** sprigs and fronds cut from the leaf atlas */
  readonly leaves = new Leaves();

  tri(p: number[], q: number[], r: number[], a: RGB, b: RGB = a, d: RGB = a) {
    this.pos.push(...p, ...q, ...r);
    for (const k of [a, b, d]) {
      this.c.setRGB(k[0] / 255, k[1] / 255, k[2] / 255, THREE.SRGBColorSpace);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
    this.nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }

  /** a blade from (x, z), `h` tall, `w` wide, arching `out` metres the way `a` points */
  blade(x: number, z: number, a: number, h: number, w: number, out: number, root: RGB, tip: RGB) {
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const sx = (-dz * w) / 2;
    const sz = (dx * w) / 2;
    const mid: RGB = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2, (root[2] + tip[2]) / 2];
    const mx = x + dx * out * 0.35;
    const mz = z + dz * out * 0.35;
    const b0 = [x - sx, -0.02, z - sz];
    const b1 = [x + sx, -0.02, z + sz];
    const m0 = [mx - sx * 0.7, h * 0.66, mz - sz * 0.7];
    const m1 = [mx + sx * 0.7, h * 0.66, mz + sz * 0.7];
    this.tri(b0, b1, m1, root, root, mid);
    this.tri(b0, m1, m0, root, mid, mid);
    this.tri(m0, m1, [x + dx * out, h, z + dz * out], mid, mid, tip);
  }

  /** a leaf from (x, y, z) running `len` the way `a` points, rising `up` to its middle and drooping to its tip */
  leaf(x: number, y: number, z: number, a: number, len: number, w: number, up: number, drop: number, base: RGB, tip: RGB) {
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const mx = x + dx * len * 0.5;
    const mz = z + dz * len * 0.5;
    const s = [x, y, z];
    const l = [mx + dz * (w / 2), y + up, mz - dx * (w / 2)];
    const r = [mx - dz * (w / 2), y + up, mz + dx * (w / 2)];
    const e = [x + dx * len, y + up - drop, z + dz * len];
    this.tri(s, l, r, base, tip, tip);
    this.tri(l, e, r, tip, tip, tip);
  }

  /** a rough lump half sunk: a squashed, jittered octahedron, lighter on top */
  lump(x: number, z: number, rx: number, h: number, rz: number, rnd: () => number, col: RGB) {
    const j = () => 0.7 + rnd() * 0.6;
    const ring = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return [x + Math.cos(a) * rx * j(), h * 0.25 * j(), z + Math.sin(a) * rz * j()];
    });
    const top = [x + (rnd() - 0.5) * rx * 0.5, h, z + (rnd() - 0.5) * rz * 0.5];
    const shade = (k: number): RGB => [col[0] * k, col[1] * k, col[2] * k];
    for (let i = 0; i < 6; i++) {
      const p = ring[i];
      const q = ring[(i + 1) % 6];
      const k = 0.78 + rnd() * 0.3;
      this.tri(p, top, q, shade(k * 0.85), shade(k * 1.18), shade(k * 0.85));
      this.tri([p[0], -h * 0.2, p[2]], p, q, shade(0.5), shade(k * 0.8), shade(k * 0.8));
      this.tri([p[0], -h * 0.2, p[2]], q, [q[0], -h * 0.2, q[2]], shade(0.5), shade(k * 0.8), shade(0.5));
    }
  }

  build(smoothUp: boolean): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    if (!smoothUp) g.computeVertexNormals();
    // plain colour reads the atlas's white cell
    const [cx, cy] = CELLS.plain;
    const n = this.pos.length / 3;
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) uv.set([(cx + 0.5) / 4, (cy + 0.5) / 4], i * 2);
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if (this.leaves.empty) return g;
    const cut = this.leaves.build();
    cut.deleteAttribute("kind");
    if (!n) return cut;
    const both = mergeGeometries([g, cut])!;
    g.dispose();
    cut.dispose();
    return both;
  }
}

export const KINDS = ["tuft", "lalang", "weed", "fern", "flower", "litter", "pebble", "stone", "padi"] as const;
export type Kind = (typeof KINDS)[number];

/** how many of each lie on a square metre of each ground */
export const DENSITY: Record<Kind, Partial<Record<Layer, number>>> = {
  tuft: { grass: 2.5, jungle: 0.22, path: 0.04, town: 0.07, mud: 0.07, sand: 0.025 },
  lalang: { grass: 0.15, jungle: 0.1, mud: 0.03 },
  weed: { grass: 0.1, jungle: 0.42, mud: 0.03, town: 0.012 },
  fern: { jungle: 0.26 },
  flower: { grass: 0.07 },
  litter: { jungle: 0.5, grass: 0.025, town: 0.045, path: 0.035 },
  pebble: { path: 0.34, rock: 0.55, town: 0.15, sand: 0.12, mud: 0.05, grass: 0.012 },
  stone: { rock: 0.12, path: 0.008, jungle: 0.012, sand: 0.004 },
  padi: { padi: 2.1 },
};
/** kinds that grow in stands, with bare ground between: how wide a stand is, in metres */
const CLUMP: Partial<Record<Kind, number>> = { lalang: 7, flower: 5, fern: 6 };
/** kinds that bend in the wind and part for the walker */
const SOFT: ReadonlySet<Kind> = new Set<Kind>(["tuft", "lalang", "weed", "fern", "flower", "padi"]);
/** how many shapes of each are made, so neighbours differ */
const VARIANTS = 2;

function shape(kind: Kind, v: number): THREE.BufferGeometry {
  const s = new Shape();
  const r = seeded(97 + KINDS.indexOf(kind) * 31 + v * 7);
  const span = (a: number, b: number) => a + (b - a) * r();
  const turn = () => r() * Math.PI * 2;
  switch (kind) {
    case "tuft":
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + span(-0.5, 0.5);
        s.blade(Math.cos(a) * span(0, 0.12), Math.sin(a) * span(0, 0.12), a, span(0.11, v ? 0.31 : 0.23), span(0.028, 0.046), span(0.04, 0.17), [58, 82, 28], r() < 0.14 ? [184, 170, 100] : [136, 174, 70]);
      }
      break;
    case "lalang":
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + span(-0.4, 0.4);
        s.blade(Math.cos(a) * span(0, 0.18), Math.sin(a) * span(0, 0.18), a, span(0.3, v ? 0.82 : 0.6), span(0.03, 0.05), span(0.08, 0.36), [58, 78, 28], r() < 0.22 ? [180, 168, 100] : [122, 160, 62]);
      }
      if (v) for (let i = 0; i < 4; i++) s.blade(span(-0.08, 0.08), span(-0.08, 0.08), turn(), span(0.8, 1.02), 0.016, span(0.05, 0.2), [104, 118, 58], [206, 198, 164]);
      break;
    case "weed":
      // a low clump of broad leaves: a few sprigs leaning out from the root
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + span(-0.4, 0.4);
        const size = span(0.2, v ? 0.4 : 0.28);
        const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
        const n = out.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 1, 0)).normalize();
        const across = new THREE.Vector3(-out.z, 0, out.x);
        const k = span(0.85, 1.2);
        s.leaves.card(v ? "forest" : "bush", out.clone().multiplyScalar(size * 0.32).setY(span(0.04, 0.14)), across, new THREE.Vector3().crossVectors(n, across), size, n, new THREE.Color(k, k, k * 0.9));
      }
      break;
    case "fern":
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + span(-0.3, 0.3);
        const len = span(0.5, v ? 1.05 : 0.75);
        const rise = span(0.25, 0.55);
        const spine = Array.from({ length: 5 }, (_, j) => {
          const t = j / 4;
          return new THREE.Vector3(Math.cos(a) * len * t, rise * Math.sin(t * 2.2), Math.sin(a) * len * t);
        });
        const k = span(0.85, 1.15);
        s.leaves.frond("fern", spine, new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), len * 0.42, new THREE.Color(k, k, k * 0.92));
      }
      break;
    case "flower":
      for (let i = 0; i < 5; i++) {
        const x = span(-0.16, 0.16);
        const z = span(-0.16, 0.16);
        const h = span(0.12, 0.28);
        s.blade(x, z, turn(), h, 0.012, 0.03, [66, 92, 32], [112, 146, 62]);
        const a = turn();
        const px = x + 0.03 * Math.cos(a);
        const petal: RGB = v ? [236, 232, 220] : [238, 196, 70];
        for (let k = 0; k < 4; k++) s.leaf(px, h, z + 0.03 * Math.sin(a), (k / 4) * Math.PI * 2, 0.032, 0.022, 0.008, 0.006, [206, 150, 40], petal);
      }
      for (let i = 0; i < 5; i++) s.blade(span(-0.15, 0.15), span(-0.15, 0.15), turn(), span(0.07, 0.14), 0.022, 0.06, [60, 82, 30], [128, 166, 68]);
      break;
    case "litter": {
      const leaves: RGB[] = [[150, 108, 56], [120, 86, 46], [166, 132, 68], [112, 104, 48]];
      for (let i = 0; i < 6; i++) {
        const c = leaves[Math.floor(r() * leaves.length)];
        s.leaf(span(-0.3, 0.3), span(0.008, 0.03), span(-0.3, 0.3), turn(), span(0.1, 0.21), span(0.05, 0.09), span(-0.004, 0.03), span(-0.02, 0.015), c, [c[0] * 1.14, c[1] * 1.14, c[2] * 1.14]);
      }
      if (v) {
        const a = turn();
        s.tri([-0.25 * Math.cos(a), 0.02, -0.25 * Math.sin(a)], [0.25 * Math.cos(a), 0.035, 0.25 * Math.sin(a)], [0.02, 0.025, 0.022], [84, 62, 42]);
      }
      break;
    }
    case "pebble":
      for (let i = 0; i < (v ? 6 : 3); i++) s.lump(span(-0.25, 0.25), span(-0.25, 0.25), span(0.02, 0.065), span(0.015, 0.045), span(0.02, 0.06), r, [158, 144, 126]);
      break;
    case "stone":
      s.lump(0, 0, span(0.18, 0.34), span(0.12, 0.26), span(0.15, 0.28), r, [152, 144, 126]);
      for (let i = 0; i < 3; i++) s.lump(span(-0.45, 0.45), span(-0.45, 0.45), span(0.05, 0.11), span(0.04, 0.08), span(0.05, 0.1), r, [162, 152, 134]);
      if (v) for (let i = 0; i < 6; i++) s.blade(span(-0.3, 0.3), span(0.2, 0.3), turn(), span(0.1, 0.22), 0.022, 0.08, [62, 84, 30], [136, 172, 72]);
      break;
    case "padi":
      for (let i = 0; i < 10; i++) {
        const a = turn();
        s.blade(span(-0.04, 0.04), span(-0.04, 0.04), a, span(0.24, v ? 0.52 : 0.42), span(0.012, 0.02), span(0.04, 0.17), [82, 116, 36], v ? [204, 204, 90] : [150, 192, 70]);
      }
      break;
  }
  return s.build(kind !== "pebble" && kind !== "stone");
}

interface Item {
  kind: number;
  m: Float32Array; // 16
  c: [number, number, number];
}

/** smooth value noise over the map, 0..1, `wide` metres a lattice step */
export function patch(x: number, z: number, wide: number, seed: number): number {
  const at = (i: number, j: number) => {
    const h = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const cx = x / wide;
  const cz = z / wide;
  const i = Math.floor(cx);
  const j = Math.floor(cz);
  const fx = (cx - i) * (cx - i) * (3 - 2 * (cx - i));
  const fz = (cz - j) * (cz - j) * (3 - 2 * (cz - j));
  return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fz) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fz;
}

/** What lies in one cell, the same every time: pure, from the source's answers. */
export function layCell(src: CoverSource, ci: number, cj: number, spacing: number, share: number): { kind: Kind; x: number; y: number; z: number; yaw: number; size: number; tint: [number, number, number] }[] {
  const rnd = seeded(Math.imul(ci, 73856093) ^ Math.imul(cj, 19349663) ^ 1511);
  const x0 = ci * CELL;
  const z0 = cj * CELL;
  const out: ReturnType<typeof layCell> = [];
  const taken = src.blocked(x0, z0, x0 + CELL, z0 + CELL);
  const n = Math.round(CELL / spacing);
  const step = CELL / n;
  const area = step * step;
  const w: number[] = new Array(LAYERS.length).fill(0);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + rnd()) * step;
      const z = z0 + (j + rnd()) * step;
      const draw = rnd();
      const yaw = rnd() * Math.PI * 2;
      const grow = rnd();
      const shade = rnd();
      // borders as ragged as the painted ground's
      src.weights(x + (patch(x, z, 3, 5) - 0.5) * 4, z + (patch(x, z, 3, 9) - 0.5) * 4, w);
      let sum = 0;
      let kind: Kind | null = null;
      for (const k of KINDS) {
        const d = DENSITY[k];
        let per = 0;
        for (let l = 0; l < LAYERS.length; l++) if (w[l] > 0.05) per += w[l] * (d[LAYERS[l]] ?? 0);
        if (!per) continue;
        const wide = CLUMP[k];
        if (wide) {
          const p = patch(x, z, wide, KINDS.indexOf(k));
          per *= p > 0.6 ? 3.2 : 0.12;
        }
        sum += per * area * share;
        if (draw < sum) {
          kind = k;
          break;
        }
      }
      if (!kind) continue;
      if (taken.some((inside) => inside(x, z))) continue;
      const y = src.height(x, z);
      const stony = kind === "pebble" || kind === "stone";
      if (src.wet(x, z) || (y < 0.35 && !stony)) continue;
      // nothing stands on a cliff face
      if (Math.abs(src.height(x + 0.8, z) - y) > 0.75 || Math.abs(src.height(x, z + 0.8) - y) > 0.75) continue;
      // lighter and darker, yellower where the broad patches run dry
      const dry = Math.max(0, patch(x, z, 23, 41) - 0.5) * 2;
      const k = 0.8 + shade * 0.38;
      let tint: [number, number, number] = stony ? [k, k, k] : [k * (1 + 0.4 * dry), k * (1 + 0.1 * dry), k * (1 - 0.25 * dry)];
      // shells and bleached stones on the sand, red ones on the laterite
      if (stony && w[0] > 0.5) tint = [k * 1.5, k * 1.45, k * 1.3];
      else if (stony && w[4] > 0.5) tint = [k * 1.08, k * 0.86, k * 0.74];
      // thick grass grows taller, trodden ground keeps it short
      const trodden = w[4] + w[7];
      out.push({ kind, x, y, z, yaw, size: (0.7 + grow * 0.65) * (stony ? 1 : 1 - 0.4 * trodden), tint });
    }
  return out;
}

export interface CoverOptions {
  /** metres from the camera that anything is laid */
  radius: number;
  /** metres between the places something may lie */
  spacing: number;
  /** share of the full densities */
  share: number;
}

export const COVER: Record<"low" | "high", CoverOptions> = {
  low: { radius: 24, spacing: 0.67, share: 0.55 },
  high: { radius: 42, spacing: 0.5, share: 1 },
};

export class GroundCover {
  /** goes inside the world's root, whose frame is the game's turned half round */
  readonly group = new THREE.Group();
  private uniforms = { uTime: { value: 0 }, uWalker: { value: new THREE.Vector3(0, -999, 0) }, uCentre: { value: new THREE.Vector2() }, uReach: { value: 1 } };
  private soft: THREE.MeshLambertMaterial;
  private hard: THREE.MeshLambertMaterial;
  private geos: THREE.BufferGeometry[] = [];
  private meshes: (THREE.InstancedMesh | null)[] = [];
  private cells = new Map<string, Item[]>();
  private at = "";
  private seen = -1;
  private wait = 0;
  private last = 0;

  constructor(
    private src: CoverSource,
    private opts: CoverOptions,
  ) {
    this.uniforms.uReach.value = opts.radius;
    this.soft = this.material(true);
    this.hard = this.material(false);
    for (const k of KINDS) for (let v = 0; v < VARIANTS; v++) this.geos.push(shape(k, v));
    this.meshes = this.geos.map(() => null);
  }

  private material(soft: boolean) {
    const m = new THREE.MeshLambertMaterial({ map: plantAtlas(), alphaTest: 0.5, vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform vec3 uWalker;\nuniform vec2 uCentre;\nuniform float uReach;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
{
  mat4 place = modelMatrix * instanceMatrix;
  vec3 root = place[3].xyz;
  // shrinking into the ground toward the edge of reach
  float keep = 1.0 - smoothstep(uReach * 0.68, uReach, distance(root.xz, uCentre));
  ${
    soft
      ? `float tall = max(transformed.y, 0.0);
  float gust = sin(uTime * 0.6 + root.x * 0.05 + root.z * 0.04) * 0.5 + 0.7;
  vec2 lean = vec2(sin(uTime * 2.1 + root.x * 0.7 + root.z * 0.5), sin(uTime * 1.7 + root.x * 0.4 - root.z * 0.6)) * 0.11 * gust * tall;
  vec2 from = root.xz - uWalker.xz;
  float near = (1.0 - smoothstep(0.25, 1.05, length(from))) * step(abs(root.y - uWalker.y), 1.4);
  lean += normalize(from + 0.001) * near * tall * 1.1;
  // the lean is in the world; undo the instance's turn and size
  vec3 local = vec3(lean.x, 0.0, lean.y) * mat3(place) / dot(place[0].xyz, place[0].xyz);
  transformed.xz += local.xz;
  transformed.y *= 1.0 - 0.55 * near;`
      : ""
  }
  transformed *= keep;
}`,
        );
      // blades are lit as the ground under them is, whichever side is seen
      if (soft) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);");
    };
    m.customProgramCacheKey = () => (soft ? "cover-soft" : "cover-hard");
    return m;
  }

  /** once a frame: the camera and walker in game coordinates */
  update(seconds: number, cam: { x: number; z: number }, walker: { x: number; y: number; z: number } | null) {
    const dt = Math.min(0.1, Math.max(0, seconds - this.last));
    this.last = seconds;
    this.uniforms.uTime.value = seconds % 3600;
    // the shader works in world space, which for the open map is the game's own
    this.uniforms.uCentre.value.set(cam.x, cam.z);
    if (walker) this.uniforms.uWalker.value.set(walker.x, walker.y, walker.z);
    else this.uniforms.uWalker.value.y = -999;
    this.wait -= dt;
    if (this.src.version !== this.seen && this.wait <= 0) {
      // buildings have come in: lay everything again
      this.seen = this.src.version;
      this.wait = 1.5;
      this.cells.clear();
      this.at = "";
    }
    const key = `${Math.round(cam.x / (CELL / 2))},${Math.round(cam.z / (CELL / 2))}`;
    if (key === this.at) return;
    this.at = key;
    this.lay(cam);
  }

  private lay(cam: { x: number; z: number }) {
    const R = this.opts.radius + CELL * 0.7;
    const keep = new Set<string>();
    const counts = this.geos.map(() => 0);
    const used: Item[][] = [];
    for (let cj = Math.floor((cam.z - R) / CELL); cj <= Math.floor((cam.z + R) / CELL); cj++)
      for (let ci = Math.floor((cam.x - R) / CELL); ci <= Math.floor((cam.x + R) / CELL); ci++) {
        if (Math.hypot((ci + 0.5) * CELL - cam.x, (cj + 0.5) * CELL - cam.z) > R) continue;
        const k = `${ci},${cj}`;
        keep.add(k);
        let items = this.cells.get(k);
        if (!items) {
          items = this.make(ci, cj);
          this.cells.set(k, items);
        }
        used.push(items);
        for (const it of items) counts[it.kind]++;
      }
    for (const k of this.cells.keys()) if (!keep.has(k)) this.cells.delete(k);
    counts.forEach((n, i) => {
      let mesh = this.meshes[i];
      if (!mesh || mesh.instanceMatrix.count < n) {
        if (!n) return;
        if (mesh) {
          mesh.removeFromParent();
          mesh.dispose();
        }
        const kind = KINDS[Math.floor(i / VARIANTS)];
        mesh = new THREE.InstancedMesh(this.geos[i], SOFT.has(kind) || kind === "litter" ? this.soft : this.hard, Math.ceil(n * 1.3) + 16);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3), 3);
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.meshes[i] = mesh;
        this.group.add(mesh);
      }
      mesh.count = 0;
    });
    for (const items of used)
      for (const it of items) {
        const mesh = this.meshes[it.kind]!;
        const n = mesh.count++;
        mesh.instanceMatrix.array.set(it.m, n * 16);
        mesh.instanceColor!.array.set(it.c, n * 3);
      }
    for (const mesh of this.meshes)
      if (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
  }

  private make(ci: number, cj: number): Item[] {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    return layCell(this.src, ci, cj, this.opts.spacing, this.opts.share).map((it) => {
      // the root is turned half round: game (x, z) is local (-x, -z)
      m.compose(p.set(-it.x, it.y, -it.z), q.setFromAxisAngle(up, it.yaw), s.setScalar(it.size));
      return { kind: KINDS.indexOf(it.kind) * VARIANTS + (Math.floor(it.yaw * 97) % VARIANTS), m: new Float32Array(m.elements), c: it.tint };
    });
  }

  /** how many things are laid just now */
  get count() {
    return this.meshes.reduce((n, m) => n + (m?.count ?? 0), 0);
  }

  dispose() {
    for (const m of this.meshes) m?.dispose();
    for (const g of this.geos) g.dispose();
    this.soft.dispose();
    this.hard.dispose();
    this.group.removeFromParent();
  }
}
