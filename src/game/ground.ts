// How the ground is drawn: the eight painted surfaces (groundPaint.ts) laid by the terrain's weights
// (terrain_splat.png from scripts/blender/terrain.py), blended by their heights so stones and leaves poke through at
// the edges, with ragged borders, broad changes of tone, wet shores, and puddles and a dark sheen after rain.
// The district maps' flat floors use the same surfaces, with weights made from their layout (groundFloor.ts).
import * as THREE from "three";
import { LAYERS, TILE, paintGround, type Painted } from "./groundPaint";
import type { Seabed } from "./water";

export interface Splat {
  /** pixels a side */
  n: number;
  /** n x n x 4 bytes each, row 0 = north: sand, mud, grass, jungle / path, padi, rock, town */
  a: Uint8Array;
  b: Uint8Array;
}

/** The weights from terrain_splat.png's pixels: three n x n RGB blocks one above another (RGBA bytes here). */
export function unpackSplat(rgba: Uint8Array | Uint8ClampedArray, n: number): Splat {
  const a = new Uint8Array(n * n * 4);
  const b = new Uint8Array(n * n * 4);
  const block = n * n * 4;
  for (let i = 0; i < n * n; i++) {
    const p = i * 4;
    const sand = rgba[p];
    const mud = rgba[p + 1];
    const jungle = rgba[p + 2];
    const path = rgba[block + p];
    const padi = rgba[block + p + 1];
    const rock = rgba[block + p + 2];
    const town = rgba[2 * block + p];
    a[p] = sand;
    a[p + 1] = mud;
    a[p + 2] = Math.max(0, 255 - sand - mud - jungle - path - padi - rock - town);
    a[p + 3] = jungle;
    b[p] = path;
    b[p + 1] = padi;
    b[p + 2] = rock;
    b[p + 3] = town;
  }
  return { n, a, b };
}

/** The eight weights (0..1, in LAYERS' order) at a point of the weight map, u east and v south in 0..1, into out. */
export function weightsAt(s: Splat, u: number, v: number, out: number[]): number[] {
  const x = Math.max(0, Math.min(s.n - 1.001, u * (s.n - 1)));
  const y = Math.max(0, Math.min(s.n - 1.001, v * (s.n - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const i = (y0 * s.n + x0) * 4;
  const j = i + s.n * 4;
  for (let k = 0; k < 8; k++) {
    const d = k < 4 ? s.a : s.b;
    const c = k & 3;
    out[k] = ((d[i + c] * (1 - fx) + d[i + 4 + c] * fx) * (1 - fy) + (d[j + c] * (1 - fx) + d[j + 4 + c] * fx) * fy) / 255;
  }
  return out;
}

/** Fetch and unpack the weight map (browser only). */
export async function loadSplat(url: string): Promise<Splat> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const img = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const n = img.width;
  const cv = document.createElement("canvas");
  cv.width = n;
  cv.height = img.height;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  img.close();
  return unpackSplat(g.getImageData(0, 0, n, n * 3).data, n);
}

interface Surfaces {
  painted: Painted;
  colour: THREE.DataArrayTexture;
  normal: THREE.DataArrayTexture;
  noise: THREE.DataTexture;
}

const cache = new Map<number, Surfaces>();

/** Tiling noise: four unrelated channels, 8 cells a repeat with finer octaves over them. */
function noiseTexture(): THREE.DataTexture {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  let s = 4021;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let ch = 0; ch < 4; ch++) {
    const out = new Float32Array(n * n);
    let amp = 1;
    let total = 0;
    for (let cells = 8; cells <= 64; cells *= 2) {
      const g = Array.from({ length: cells * cells }, rnd);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const cx = (x / n) * cells;
          const cy = (y / n) * cells;
          const x0 = Math.floor(cx);
          const y0 = Math.floor(cy);
          const fx = (cx - x0) * (cx - x0) * (3 - 2 * (cx - x0));
          const fy = (cy - y0) * (cy - y0) * (3 - 2 * (cy - y0));
          const at = (a: number, b: number) => g[(b % cells) * cells + (a % cells)];
          out[y * n + x] += amp * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
        }
      total += amp;
      amp *= 0.55;
    }
    // stretched about the middle, so thresholds on it reach both ends
    for (let i = 0; i < n * n; i++) data[i * 4 + ch] = Math.max(0, Math.min(255, Math.round((0.5 + (out[i] / total - 0.5) * 1.8) * 255)));
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function array(data: Uint8Array, size: number, srgb: boolean): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(data as Uint8Array<ArrayBuffer>, size, size, LAYERS.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** The painted surfaces, made once for each size and kept (painting them takes a moment). */
export function surfaces(size: number): Surfaces {
  let s = cache.get(size);
  if (!s) {
    const painted = paintGround(size);
    s = { painted, colour: array(painted.colour, size, true), normal: array(painted.normal, size, false), noise: noiseTexture() };
    cache.set(size, s);
  }
  return s;
}

export interface GroundUniforms {
  /** 0 dry .. 1 soaked */
  uWet: { value: number };
  /** what the puddles mirror */
  uSky: { value: THREE.Color };
  uTime: { value: number };
}

export interface GroundOptions {
  /** pixels a side of each painted surface */
  size: number;
  /** the weight map, covering a square of `span` metres centred on the world's origin */
  splat: { map: Splat; span: number };
  /** how far, as a share of the open map's, the borders wander off true (narrow trails want less) */
  ragged?: number;
  /** the sea's level is y = 0, so ground near it is wet (not on a flat floor, which lies there) */
  shore?: boolean;
  /** the open map's water over this ground (water.ts, High only): the seabed is tinted, bent and lit by it */
  seabed?: Seabed | null;
}

export interface Ground {
  material: THREE.MeshLambertMaterial;
  uniforms: GroundUniforms;
  dispose(): void;
}

const weightTexture = (data: Uint8Array, n: number) => {
  const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

/**
 * A material for a ground mesh. Surfaces are laid by the mesh's world position, so any mesh shape will do, and the
 * weight map is read by the same, so it does not matter how a chunk is cut.
 */
export function makeGround({ size, splat, ragged = 1, shore = true, seabed = null }: GroundOptions): Ground {
  const s = surfaces(size);
  const uniforms: GroundUniforms = { uWet: { value: 0 }, uSky: { value: new THREE.Color(0x9fb4c2) }, uTime: { value: 0 } };
  const maps = [weightTexture(splat.map.a, splat.map.n), weightTexture(splat.map.b, splat.map.n)];
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const tiles = LAYERS.map((l) => (1 / TILE[l]).toFixed(5)).join(", ");
  const n = splat.map.n;
  const span = splat.span;
  const weights = `
  // the map's north-west corner is at world (+span/2, +span/2): world x runs west, z north
  vec2 q = 0.5 - (p + warp) / ${span.toFixed(1)};
  q = (q * ${(n - 1).toFixed(1)} + 0.5) / ${n.toFixed(1)};
  vec4 A = texture(uSplatA, q), B = texture(uSplatB, q);`;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uColour: { value: s.colour }, uNormals: { value: s.normal }, uNoise: { value: s.noise }, uSplatA: { value: maps[0] }, uSplatB: { value: maps[1] } }, seabed?.uniforms ?? {});
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;\nvarying vec3 vSlope;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvSlope = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uColour;
uniform sampler2DArray uNormals;
uniform sampler2D uNoise;
uniform sampler2D uSplatA;
uniform sampler2D uSplatB;
uniform float uWet;
uniform vec3 uSky;
uniform float uTime;
varying vec3 vGround;
varying vec3 vSlope;
${seabed?.head ?? ""}`,
      )
      .replace(
        "#include <map_fragment>",
        `
float away = length(vViewPosition);
${
  seabed
    ? `// under the water the seabed is seen through the waves, which bend it this way and that
float sbDepth = seabedDepth(vGround);
vec2 p = vGround.xz + seabedBend(vGround.xz, sbDepth, away);`
    : "vec2 p = vGround.xz;"
}
// ragged borders: the weights are read a few metres off true, one way and another
vec2 warp = ((texture(uNoise, p * 0.019).rg - 0.5) * 5.5 + (texture(uNoise, p * 0.093).ba - 0.5) * 1.7) * ${ragged.toFixed(3)};
${weights}
float w[8];
w[0] = A.r; w[1] = A.g; w[2] = A.b; w[3] = A.a; w[4] = B.r; w[5] = B.g; w[6] = B.b; w[7] = B.a;
float flatness = clamp(vSlope.y, 0.0, 1.0);
// bare rock wherever it is too steep for anything to lie
float steep = smoothstep(0.80, 0.62, flatness);
for (int i = 0; i < 8; i++) w[i] *= 1.0 - steep;
w[6] += steep;
// worn and bare spots in the grass
float bare = smoothstep(0.62, 0.92, texture(uNoise, p * 0.031 + 0.53).g) * w[2] * 0.6;
w[2] -= bare;
w[7] += bare;
const float tile[8] = float[8](${tiles});
vec2 gx = dFdx(p), gy = dFdy(p);
vec2 cliff = vec2(abs(vSlope.x) > abs(vSlope.z) ? vGround.z : vGround.x, vGround.y * 1.3);
vec2 cx = dFdx(cliff), cy = dFdy(cliff);
// a second, larger and turned laying of each surface, patched in so no repeat shows
float swap = smoothstep(0.42, 0.58, texture(uNoise, p * 0.057).g);
mat2 turn = mat2(0.7986, 0.6018, -0.6018, 0.7986) * 0.61;
vec4 col[8];
vec2 nrm[8];
float score[8];
float top = 0.0;
for (int i = 0; i < 8; i++) {
  score[i] = 0.0;
  if (w[i] < 0.012) continue;
  float k = tile[i];
  // rock on a face is laid up it, not smeared down it from above
  bool face = i == 6 && flatness < 0.76;
  vec2 at = face ? cliff : p, ax = face ? cx : gx, ay = face ? cy : gy;
  vec3 uv = vec3(at * k, float(i));
  vec3 uv2 = vec3(turn * at * k + 0.37, float(i));
  vec4 c1 = textureGrad(uColour, uv, ax * k, ay * k);
  vec4 c2 = textureGrad(uColour, uv2, turn * ax * k, turn * ay * k);
  vec2 n1 = textureGrad(uNormals, uv, ax * k, ay * k).xy * 2.0 - 1.0;
  vec2 n2 = textureGrad(uNormals, uv2, turn * ax * k, turn * ay * k).xy * 2.0 - 1.0;
  col[i] = mix(c1, c2, swap);
  nrm[i] = mix(n1, n2 * mat2(0.7986, 0.6018, -0.6018, 0.7986), swap);
  score[i] = w[i] * 1.5 + col[i].a * 0.55 * min(1.0, w[i] * 4.0);
  top = max(top, score[i]);
}
vec3 colour = vec3(0.0);
vec2 tilt = vec2(0.0);
float height = 0.0, sum = 0.0;
float share[8];
for (int i = 0; i < 8; i++) {
  share[i] = score[i] > 0.0 ? max(score[i] - (top - 0.22), 0.0) : 0.0;
  if (share[i] <= 0.0) continue;
  colour += col[i].rgb * share[i];
  tilt += nrm[i] * share[i];
  height += col[i].a * share[i];
  sum += share[i];
}
colour /= sum;
tilt /= sum;
height /= sum;
for (int i = 0; i < 8; i++) share[i] /= sum;
// broad changes of tone: darker and lighter stretches, and the grass running yellow and lush
float broad = texture(uNoise, p * 0.0049).r;
float middle = texture(uNoise, p * 0.027).b;
colour *= 0.80 + 0.26 * broad + 0.16 * middle;
float dry = smoothstep(0.52, 0.78, texture(uNoise, p * 0.0087 + 0.31).a);
colour = mix(colour, colour * vec3(1.34, 1.08, 0.72), dry * share[2]);
float lush = smoothstep(0.55, 0.8, texture(uNoise, p * 0.013 + 0.77).g);
colour = mix(colour, colour * vec3(0.78, 0.98, 0.82), lush * (share[2] + share[3]));
// from afar the forest floor is lost under its undergrowth
float far = smoothstep(18.0, 90.0, away);
colour = mix(colour, vec3(0.036, 0.062, 0.017) * (0.6 + 0.9 * middle), far * share[3] * 0.8);
// and young rice closes over its water
colour = mix(colour, vec3(0.105, 0.150, 0.030) * (0.75 + 0.5 * middle), smoothstep(14.0, 75.0, away) * share[5] * 0.85);
// the tide line and the river's edge stay damp; under the water it is darker still
float shore = ${shore ? "smoothstep(0.75, 0.12, vGround.y + (middle - 0.5) * 0.35)" : "0.0"};
// rain soaks in, then stands in the hollows of the trodden places
float soak = max(uWet, shore * 0.85);
float hollow = texture(uNoise, p * 0.071 + 0.13).r * 0.7 + height * 0.45;
float stands = share[4] + share[7] + share[1] * 1.2 + share[5] * 1.4 + share[0] * 0.15;
float puddle = smoothstep(0.55, 0.47, hollow + (1.0 - uWet) * 0.34) * smoothstep(0.965, 0.995, flatness) * clamp(stands, 0.0, 1.0) * smoothstep(0.05, 0.3, uWet);
// flooded rice always stands a little in water
puddle = max(puddle, share[5] * smoothstep(0.34, 0.24, height) * 0.65);
// far off, single pools cannot be told apart and would read as one lake
puddle *= 1.0 - 0.75 * smoothstep(14.0, 65.0, away);
colour *= 1.0 - soak * (0.42 - 0.2 * share[6]);
colour = mix(colour, colour * 0.55 + vec3(0.012, 0.009, 0.005), puddle);
tilt *= (1.0 - puddle) * (1.0 - smoothstep(45.0, 220.0, away) * 0.75);
diffuseColor.rgb *= colour;
`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
{
  // the surfaces' tilt is in world x and z; rain rings stir the puddles
  vec2 ring = (texture(uNoise, p * 0.9 + uTime * vec2(0.31, 0.23)).rg + texture(uNoise, p * 1.3 - uTime * vec2(0.19, 0.37)).ba - 1.0) * 0.12 * puddle * uWet;
  vec2 d = tilt * 0.95 + ring;
  normal = normalize(normal + (viewMatrix * vec4(d.x, 0.0, d.y, 0.0)).xyz);
}`,
      )
      .replace(
        "#include <opaque_fragment>",
        `{
  // standing water and wet mud mirror the sky, more the flatter you look at them
  vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float graze = pow(1.0 - clamp(dot(normalize(vViewPosition), up), 0.0, 1.0), 3.0);
  outgoingLight = mix(outgoingLight, uSky, puddle * (0.12 + 0.58 * graze) + soak * graze * 0.035);
}${seabed ? "\n// the water over the seabed takes the red first: sand under the shallows turns turquoise\noutgoingLight = seabedTint(outgoingLight, vGround, sbDepth);" : ""}
#include <opaque_fragment>`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>${seabed ? "\n// the light the waves focus onto the seabed: only where the sun reaches (its shadow is in the direct light)\nreflectedLight.directDiffuse *= 1.0 + seabedCaustic(p, sbDepth, away, uNoise);" : ""}`,
      );
  };
  // the weights are this material's own; the painted surfaces are shared and kept
  material.addEventListener("dispose", () => maps.forEach((t) => t.dispose()));
  material.customProgramCacheKey = () => `ground ${n} ${span} ${ragged} ${shore} ${seabed ? "seabed" : ""}`;
  return { material, uniforms, dispose: () => material.dispose() };
}
