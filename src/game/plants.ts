// The map's plants made leafy. Each keeps the shape the Blender script gave it (scripts/blender/hutan.py, dusun.py):
// trunks, limbs and fruit stay as modelled, now with bark; every faceted leaf ball becomes a cloud of leaf sprigs, and
// every flat frond a bent, cut-out one running the same way. One material draws them all, swaying in the wind.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ATLAS, CELLS, paintAtlas, paintBark, type CellName } from "./plantPaint";

/** plants whose "daun" meshes are single fronds, and what each frond is painted as */
const FRONDS: Record<string, CellName> = { palm_tall: "coconut", palm_lean: "coconut", palm_young: "coconut", paku_pakis: "fern", nipah: "nipah", banana_clump: "banana", banana_single: "banana" };
/** plants whose leaves are balls, and the sprig that fills them */
const CROWNS: Record<string, CellName> = {
  pokok_hutan: "forest",
  pokok_bukit: "forest",
  pokok_tualang: "forest",
  keramat_pokok: "forest",
  pokok_mempelam: "mango",
  pokok_rambutan: "rambutan",
  pokok_durian: "durian",
  buluh: "bamboo",
  bakau: "bakau",
  bush_small: "bush",
  bush_wide: "bush",
  bush_flower: "bush",
};

export const isPlant = (name: string) => name in FRONDS || name in CROWNS;

/** what a vertex is, for the shader */
export const PLAIN = 0;
export const BARK = 1;
export const LEAF = 2;
export const CULM = 3;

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

/** a run of triangles being built: everything the plant material reads */
export class Leaves {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private kind: number[] = [];

  vert(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: THREE.Color) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.col.push(c.r, c.g, c.b);
    this.kind.push(LEAF);
  }

  /** a point (s across, t down, 0..1) of an atlas cell, kept a little inside it */
  private static at(cell: CellName, s: number, t: number): [number, number] {
    const [cx, cy, span] = CELLS[cell];
    const pad = 2 / ATLAS;
    return [cx / 4 + pad + s * (span / 4 - 2 * pad), cy / 4 + pad + t * (1 / 4 - 2 * pad)];
  }

  /** a square sprig of `size` metres at `at`, spanned by two unit vectors, lit as if facing `n` */
  card(cell: CellName, at: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, size: number, n: THREE.Vector3, tint: THREE.Color) {
    const h = size / 2;
    const corner = (s: number, t: number) => {
      const p = at.clone().addScaledVector(a, (s - 0.5) * size).addScaledVector(b, (t - 0.5) * size);
      // dished: the corners fall away, so a card seen edge-on is not a line
      p.addScaledVector(n, -h * 0.3 * ((s - 0.5) ** 2 + (t - 0.5) ** 2) * 4);
      return p;
    };
    const quad = [
      [0, 0],
      [1, 0],
      [0.5, 0.5],
      [0, 1],
      [1, 1],
    ].map(([s, t]) => ({ p: corner(s, t), uv: Leaves.at(cell, s, t) }));
    quad[2].p.addScaledVector(n, h * 0.22);
    for (const [i, j, k] of [
      [0, 1, 2],
      [1, 4, 2],
      [4, 3, 2],
      [3, 0, 2],
    ])
      for (const q of [quad[i], quad[j], quad[k]]) this.vert(q.p, n, q.uv[0], q.uv[1], tint);
  }

  /** a frond along a spine of points, `wide` across, folded along its midrib; `across` is its flat direction */
  frond(cell: CellName, spine: THREE.Vector3[], across: THREE.Vector3, wide: number, tint: THREE.Color) {
    const up = new THREE.Vector3(0, 1, 0);
    const rows = spine.map((p, i) => {
      const along = spine[Math.min(i + 1, spine.length - 1)].clone().sub(spine[Math.max(i - 1, 0)]).normalize();
      const side = across.clone().addScaledVector(along, -across.dot(along)).normalize();
      const face = new THREE.Vector3().crossVectors(side, along).normalize();
      if (face.y < 0) face.negate();
      const n = face.add(up).normalize();
      const s = i / (spine.length - 1);
      return [-1, 0, 1].map((k) => ({
        // the midrib rides above the two edges
        p: p.clone().addScaledVector(side, (k * wide) / 2).addScaledVector(face, k ? 0 : wide * 0.1),
        n,
        uv: Leaves.at(cell, s, 0.5 + k * 0.5),
      }));
    });
    for (let i = 1; i < rows.length; i++)
      for (let k = 0; k < 2; k++) {
        const a = rows[i - 1][k];
        const b = rows[i - 1][k + 1];
        const c = rows[i][k];
        const d = rows[i][k + 1];
        for (const q of [a, b, c, b, d, c]) this.vert(q.p, q.n, q.uv[0], q.uv[1], tint);
      }
  }

  get empty() {
    return !this.pos.length;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("kind", new THREE.Float32BufferAttribute(this.kind, 1));
    return g;
  }
}

export interface Ball {
  at: THREE.Vector3;
  /** half-sizes */
  r: THREE.Vector3;
  /** lighter, yellower leaves */
  young: boolean;
}

/**
 * Fill leaf balls with sprigs: `per` to a ball, scattered through its outer shell, each turned its own way but lit as
 * part of the whole crown, darker underneath and within.
 */
export function crown(out: Leaves, cell: CellName, balls: Ball[], per: number, size: number, seed: number) {
  const rnd = seeded(seed);
  const whole = new THREE.Box3();
  for (const b of balls) whole.expandByPoint(b.at);
  const middle = whole.getCenter(new THREE.Vector3());
  const up = new THREE.Vector3(0, 1, 0);
  for (const ball of balls) {
    const wide = Math.max(ball.r.x, ball.r.z) * 2;
    for (let i = 0; i < per; i++) {
      // spread evenly over the ball (a golden spiral), then jittered in and out
      const y = 1 - (2 * (i + 0.5)) / per;
      const a = i * 2.39996 + rnd() * 0.9;
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      const dir = new THREE.Vector3(Math.cos(a) * flat, y, Math.sin(a) * flat);
      const reach = 0.55 + rnd() * 0.42;
      const at = new THREE.Vector3(dir.x * ball.r.x, dir.y * ball.r.y, dir.z * ball.r.z).multiplyScalar(reach).add(ball.at);
      const n = dir.clone().addScaledVector(at.clone().sub(middle).normalize(), 0.6).addScaledVector(up, 0.75).normalize();
      const face = dir.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() * 0.9, rnd() - 0.5).multiplyScalar(1.5)).normalize();
      const u = new THREE.Vector3().crossVectors(face, Math.abs(face.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
      const v = new THREE.Vector3().crossVectors(face, u);
      const roll = rnd() * Math.PI * 2;
      const u2 = u.clone().multiplyScalar(Math.cos(roll)).addScaledVector(v, Math.sin(roll));
      const v2 = v.clone().multiplyScalar(Math.cos(roll)).addScaledVector(u, -Math.sin(roll));
      const shade = (0.7 + 0.3 * (dir.y * 0.5 + 0.5)) * (0.78 + 0.28 * reach) * (0.9 + rnd() * 0.2);
      const tint = ball.young ? new THREE.Color(1.3 * shade, 1.24 * shade, 0.9 * shade) : new THREE.Color(0.94 * shade, 0.98 * shade, 0.96 * shade);
      out.card(cell, at, u2, v2, Math.min(size, wide * 0.95) * (0.8 + rnd() * 0.4), n, tint);
    }
  }
}

const SPINE = 8;

/**
 * The line a flat frond runs along, read off its vertices: from the end by the plant's heart (`heart`) to the far end,
 * through the middle of each stretch, with the direction it spreads and how wide.
 */
export function spineOf(pts: THREE.Vector3[], heart: THREE.Vector3 | null): { spine: THREE.Vector3[]; across: THREE.Vector3; wide: number } {
  const mean = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length);
  /** the direction vectors spread most along (power iteration) */
  const spread = (vs: THREE.Vector3[], start: THREE.Vector3) => {
    const d = start.clone().normalize();
    for (let i = 0; i < 24; i++) {
      const next = new THREE.Vector3();
      for (const v of vs) next.addScaledVector(v, v.dot(d));
      if (next.lengthSq() < 1e-12) break;
      d.copy(next.normalize());
    }
    return d;
  };
  const rel = pts.map((p) => p.clone().sub(mean));
  const axis = spread(rel, new THREE.Vector3(0.6, 0.5, 0.62));
  const t = rel.map((v) => v.dot(axis));
  const lo = Math.min(...t);
  const hi = Math.max(...t);
  const end = (v: number) => mean.clone().addScaledVector(axis, v);
  // fronds rising from the ground start at their low end
  const flip = heart ? end(hi).distanceTo(heart) < end(lo).distanceTo(heart) : end(hi).y < end(lo).y;
  const along = t.map((v) => (flip ? hi - v : v - lo) / (hi - lo || 1));
  const bins = Array.from({ length: SPINE }, () => ({ p: new THREE.Vector3(), n: 0 }));
  pts.forEach((p, i) => {
    const b = bins[Math.round(along[i] * (SPINE - 1))];
    b.p.add(p);
    b.n++;
  });
  const filled = bins.map((b, i) => (b.n ? { i, p: b.p.divideScalar(b.n) } : null)).filter((b) => b !== null);
  const spine = bins.map((_, i) => {
    const after = filled.find((f) => f.i >= i) ?? filled[filled.length - 1];
    const before = [...filled].reverse().find((f) => f.i <= i) ?? filled[0];
    return before.p.clone().lerp(after.p, after.i === before.i ? 0 : (i - before.i) / (after.i - before.i));
  });
  const off = pts.map((p, i) => {
    const s = along[i] * (SPINE - 1);
    const k = Math.min(SPINE - 2, Math.floor(s));
    return p.clone().sub(spine[k].clone().lerp(spine[k + 1], s - k));
  });
  const a = flip ? axis.clone().negate() : axis;
  for (const v of off) v.addScaledVector(a, -v.dot(a));
  let across = spread(off, new THREE.Vector3(-a.z, 0.01, a.x));
  if (across.lengthSq() < 0.5) across = new THREE.Vector3(-a.z, 0, a.x).normalize();
  const reach = off.map((v) => Math.abs(v.dot(across))).sort((x, y) => x - y);
  return { spine, across, wide: 2 * (reach[Math.floor(reach.length * 0.96)] || 0.2) };
}

/**
 * A hanging root where the model has a straight rod: a thin, wandering strand from its top, reaching the ground or
 * (when `short`) stopping somewhere above it.
 */
function strand(box: THREE.Box3, rnd: () => number, short: boolean): THREE.BufferGeometry {
  const c = box.getCenter(new THREE.Vector3());
  const top = box.max.y;
  const end = short && rnd() < 0.75 ? THREE.MathUtils.lerp(top, box.min.y, 0.25 + rnd() * 0.5) : box.min.y;
  const wander = () => (rnd() - 0.5) * 0.34;
  const points = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    // pinned at the top, and at the bottom if it has taken root
    const loose = i === 0 || (i === 6 && end === box.min.y) ? 0 : 1;
    return new THREE.Vector3(c.x + wander() * loose, THREE.MathUtils.lerp(top, end, t), c.z + wander() * loose);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 14, 0.014 + rnd() * 0.022, 3);
}

/** a bunch of small hairy fruit where the model has one smooth knob */
function bunch(box: THREE.Box3, rnd: () => number): THREE.BufferGeometry[] {
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).x * 0.5;
  return Array.from({ length: 5 }, () => {
    // eight faces a fruit: there are hundreds on a tree
    const g = new THREE.OctahedronGeometry(0.075 + rnd() * 0.025);
    g.rotateX(rnd() * 3).rotateY(rnd() * 3);
    g.translate(c.x + (rnd() - 0.5) * r * 1.3, c.y + (rnd() - 0.5) * r * 1.4, c.z + (rnd() - 0.5) * r * 1.3);
    return g;
  });
}

/** one solid mesh of the model, ready to merge with the leaves */
function solid(g: THREE.BufferGeometry, colour: THREE.Color, kind: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(out.attributes)) if (k !== "position" && k !== "normal") out.deleteAttribute(k);
  if (!out.attributes.normal) out.computeVertexNormals();
  const n = out.attributes.position.count;
  const col = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const [cx, cy] = CELLS.plain;
  for (let i = 0; i < n; i++) {
    col.set([colour.r, colour.g, colour.b], i * 3);
    uv.set([(cx + 0.5) / 4, (cy + 0.5) / 4], i * 2);
  }
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setAttribute("kind", new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
  return out;
}

export interface Plant {
  near: THREE.BufferGeometry;
  /** fewer, larger sprigs, for far off */
  far: THREE.BufferGeometry;
}

/** The leafy plant made from a loaded model, in the model's own frame. */
export function makePlant(name: string, scene: THREE.Object3D): Plant | null {
  scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  /** drawn only close to, and only far off */
  const fine: THREE.BufferGeometry[] = [];
  const coarse: THREE.BufferGeometry[] = [];
  const balls: Ball[] = [];
  const fronds: { pts: THREE.Vector3[]; material: string }[] = [];
  const seed = [...name].reduce((s, c) => s * 31 + c.charCodeAt(0), 7);
  const rnd = seeded(seed);
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
    const material = m?.name ?? "";
    const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const leafy = /^(daun|rimbun)/.test(mesh.name) && !/^buah|^kuning/.test(material);
    if (leafy && name in FRONDS) {
      const p = g.attributes.position;
      fronds.push({ pts: Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i)), material });
      g.dispose();
    } else if (leafy) {
      g.computeBoundingBox();
      const box = g.boundingBox!;
      balls.push({ at: box.getCenter(new THREE.Vector3()), r: box.getSize(new THREE.Vector3()).multiplyScalar(0.55), young: /muda/.test(material) });
      g.dispose();
    } else if (mesh.name.startsWith("akar_gantung")) {
      g.computeBoundingBox();
      // the keramat's roots have all taken hold, as they block the way
      parts.push(solid(strand(g.boundingBox!, rnd, name !== "keramat_pokok"), new THREE.Color(0x7a644a), PLAIN));
      g.dispose();
    } else if (material === "buah_rambutan") {
      g.computeBoundingBox();
      const box = g.boundingBox!;
      for (const fruit of bunch(box, rnd)) fine.push(solid(fruit, new THREE.Color().setHSL(0.005 + rnd() * 0.05, 0.75, 0.37 + rnd() * 0.12, THREE.SRGBColorSpace), PLAIN));
      const one = new THREE.OctahedronGeometry(box.getSize(new THREE.Vector3()).x * 0.38).translate(...box.getCenter(new THREE.Vector3()).toArray());
      coarse.push(solid(one, new THREE.Color(0x9c3228), PLAIN));
      g.dispose();
    } else {
      const bark = /^(kulit|batang)/.test(material) && !/^(pelepah|kelapa)/.test(mesh.name);
      parts.push(solid(g, m?.color ?? new THREE.Color(0.5, 0.5, 0.5), material.startsWith("buluh") ? CULM : bark ? BARK : PLAIN));
    }
  });

  const leaves = (detail: "near" | "far"): THREE.BufferGeometry | null => {
    const out = new Leaves();
    if (balls.length) {
      const cell = CROWNS[name] ?? "forest";
      const wide = balls.reduce((s, b) => s + Math.max(b.r.x, b.r.z) * 2, 0) / balls.length;
      // small bushes take few sprigs; a great crown's balls take many
      const per = Math.max(5, Math.min(18, Math.round(wide * 3.6)));
      const size = Math.max(0.42, wide * 0.52);
      if (detail === "near") crown(out, cell, balls, per, size, seed);
      else crown(out, cell, balls, Math.max(3, Math.round(per * 0.34)), size * 1.6, seed + 1);
    }
    if (fronds.length) {
      const rooted = name === "nipah";
      const heart = rooted ? null : fronds.reduce((s, f) => s.add(f.pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(f.pts.length)), new THREE.Vector3()).divideScalar(fronds.length);
      // the stalk end of a frond hangs from the top of the crown, not its middle
      if (heart) heart.y += 0.5;
      fronds.forEach((f, i) => {
        if (detail === "far" && i % 4 === 3) return;
        const { spine, across, wide } = spineOf(f.pts, heart);
        const k = 0.9 + ((i * 37) % 11) / 50;
        const dry = f.material.startsWith("pelepah");
        const tint = dry ? new THREE.Color(2.1 * k, 1.15 * k, 0.62 * k) : /muda/.test(f.material) ? new THREE.Color(1.2 * k, 1.18 * k, 0.9 * k) : new THREE.Color(0.95 * k, k, 0.95 * k);
        const thin = detail === "far" ? spine.filter((_, j) => j % 2 === 0 || j === spine.length - 1) : spine;
        const cell = FRONDS[name];
        const broad = wide * (cell === "banana" ? 1.08 : cell === "coconut" ? 1.3 : cell === "fern" ? 1.0 : 1.18) * (detail === "far" ? 1.15 : 1);
        out.frond(cell, thin, across, broad, tint);
        // a tree fern's head is far fuller than its model: a second, younger whorl between the first
        if (cell === "fern" && heart && detail === "near") {
          const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.31);
          const pivot = new THREE.Vector3(spine[0].x, 0, spine[0].z);
          const swung = (p: THREE.Vector3) => p.clone().sub(pivot).applyQuaternion(turn).add(pivot);
          out.frond(cell, spine.map((p, j) => swung(p).add(new THREE.Vector3(0, (j / (spine.length - 1)) * 0.45, 0))), across.clone().applyQuaternion(turn), broad * 0.85, tint.clone().multiplyScalar(1.15));
        }
      });
    }
    return out.empty ? null : out.build();
  };

  const join = (extra: THREE.BufferGeometry[], leaf: THREE.BufferGeometry | null) => {
    const list = leaf ? [...parts, ...extra, leaf] : [...parts, ...extra];
    return list.length ? mergeGeometries(list) : null;
  };
  const a = leaves("near");
  const b = leaves("far");
  const near = join(fine, a);
  const far = join(coarse, b);
  a?.dispose();
  b?.dispose();
  for (const p of [...parts, ...fine, ...coarse]) p.dispose();
  return near && far ? { near, far } : null;
}

// ---------------------------------------------------------------- the material

/** the wind's clock, shared by every plant: seconds */
export const wind = { value: 0 };

let textures: { atlas: THREE.DataTexture; bark: THREE.DataTexture } | null = null;

/** the leaf atlas, for what else grows (cover.ts) */
export const plantAtlas = () => paint().atlas;

/** the painted atlas and bark, made once and kept */
function paint() {
  if (textures) return textures;
  const levels = paintAtlas();
  const atlas = new THREE.DataTexture(levels[0].data as Uint8Array<ArrayBuffer>, levels[0].width, levels[0].height);
  atlas.mipmaps = levels as unknown as ImageData[];
  atlas.generateMipmaps = false;
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.anisotropy = 4;
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.needsUpdate = true;
  const bark = new THREE.DataTexture(paintBark() as Uint8Array<ArrayBuffer>, 128, 256);
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
  bark.magFilter = THREE.LinearFilter;
  bark.minFilter = THREE.LinearMipmapLinearFilter;
  bark.generateMipmaps = true;
  bark.colorSpace = THREE.SRGBColorSpace;
  bark.needsUpdate = true;
  return (textures = { atlas, bark });
}

export function plantMaterial(): THREE.MeshLambertMaterial {
  const { atlas, bark } = paint();
  const material = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5 });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: wind, uBark: { value: bark } });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kind;\nuniform float uTime;\nvarying float vKind;\nvarying vec3 vOwn;\nvarying vec3 vOwnN;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vKind = kind;
vOwn = position;
vOwnN = normal;
{
#ifdef USE_INSTANCING
  mat4 place = modelMatrix * instanceMatrix;
#else
  mat4 place = modelMatrix;
#endif
  vec3 root = place[3].xyz;
  // the whole plant leans with the gusts, more the higher up; the leaves flutter on top of that
  float high = clamp(position.y / 14.0, 0.0, 1.6);
  float gust = 0.6 + 0.4 * sin(uTime * 0.47 + root.x * 0.031 + root.z * 0.023);
  vec2 lean = vec2(sin(uTime * 1.15 + root.x * 0.21 + root.z * 0.17), sin(uTime * 0.93 + root.x * 0.13 - root.z * 0.19)) * gust * high * high * 0.17;
  float leaf = step(1.5, kind) * step(kind, 2.5);
  vec3 stir = vec3(sin(uTime * 3.1 + position.z * 2.3 + root.x), sin(uTime * 3.7 + position.x * 2.9 + root.z), sin(uTime * 2.7 + position.y * 2.1)) * 0.035 * leaf * gust * min(1.0, position.y);
  transformed += vec3(lean.x, 0.0, lean.y) + stir;
}`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uBark;\nvarying float vKind;\nvarying vec3 vOwn;\nvarying vec3 vOwnN;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
if (vKind > 0.5 && vKind < 1.5) {
  // bark, laid from two sides so it runs up every trunk and limb
  vec3 w = abs(vOwnN);
  float side = smoothstep(0.35, 0.65, w.x / (w.x + w.z + 0.001));
  vec3 b = mix(texture2D(uBark, vec2(vOwn.x * 0.9, vOwn.y * 0.34)).rgb, texture2D(uBark, vec2(vOwn.z * 0.9, vOwn.y * 0.34 + 0.5)).rgb, side);
  diffuseColor.rgb *= b * 2.1;
} else if (vKind > 2.5) {
  // bamboo: smooth green culms ringed at every joint
  float joint = fract(vOwn.y / 0.46);
  diffuseColor.rgb *= 0.86 + 0.28 * joint;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.36, 0.2), step(0.93, joint));
}`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
// a leaf is lit the same from behind: the light comes through it
if (vKind > 1.5 && vKind < 2.5) normal = normalize(vNormal);`,
      );
  };
  material.customProgramCacheKey = () => "plants";
  return material;
}

let kept: THREE.MeshLambertMaterial | null = null;
/** the one the district maps share (never disposed) */
export const sharedPlants = () => (kept ??= plantMaterial());

/** A district map's coconut palm, `height` metres to the crown. */
export function districtPalm(height = 7.4): THREE.BufferGeometry {
  const rnd = seeded(2207);
  const bend = (t: number) => new THREE.Vector3(0.7 * t * t, height * t, 0);
  const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(bend)), 12, 0.22, 7);
  const out = new Leaves();
  const top = bend(1);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + rnd() * 0.4;
    // young fronds stand, old ones hang
    const age = (i * 5) % 13 / 13;
    const len = 3.0 + rnd() * 0.8;
    const spine = Array.from({ length: 7 }, (_, j) => {
      const t = j / 6;
      return new THREE.Vector3(Math.cos(a) * len * t * (0.55 + 0.45 * age), (1.7 - 1.5 * age) * t * len * 0.55 - (0.5 + age) * t * t * len * 0.55, Math.sin(a) * len * t * (0.55 + 0.45 * age)).add(top);
    });
    const k = 0.9 + rnd() * 0.25;
    out.frond("coconut", spine, new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), 1.35, new THREE.Color(k * (1 + 0.3 * age), k, k * (1 - 0.25 * age)));
  }
  const nuts = [0, 1, 2, 3].map((i) => new THREE.IcosahedronGeometry(0.17, 0).translate(top.x + Math.cos(i * 1.7) * 0.24, top.y - 0.22, Math.sin(i * 1.7) * 0.24));
  const parts = [solid(trunk, new THREE.Color(0x7d6a52), BARK), ...nuts.map((n) => solid(n, new THREE.Color(0x6f8a36), PLAIN)), out.build()];
  const g = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return g;
}

/** A thick bush to hide in: leaf balls heaped about its middle. */
export function districtBush(): THREE.BufferGeometry {
  const out = new Leaves();
  const ball = (x: number, y: number, z: number, r: number, young = false): Ball => ({ at: new THREE.Vector3(x, y, z), r: new THREE.Vector3(r, r * 0.85, r), young });
  crown(out, "bush", [ball(0, 0.85, 0, 1.0), ball(0.75, 0.55, 0.3, 0.75, true), ball(-0.6, 0.6, 0.5, 0.8), ball(-0.25, 0.55, -0.7, 0.75, true), ball(0.5, 0.5, -0.5, 0.65)], 17, 0.85, 31);
  return out.build();
}

/** a geometry of the district kit as bark or plain, for the plant material */
export const plantPart = (g: THREE.BufferGeometry, colour: THREE.Color, bark = false) => solid(g, colour, bark ? BARK : PLAIN);
