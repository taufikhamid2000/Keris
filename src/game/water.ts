// The open map's water: one material for the sea and the rivers (world.ts), drawn from the terrain's own data.
//
// A depth texture made from the height and river-level grids tells each pixel how deep the water under it is and
// whether it is river or sea. From that: clear turquoise over the shallows going to deep blue offshore, a muddy
// green-brown in the Sungai Melaka, foam lapping wherever the water thins out at a bank or beach, wind ripples that
// move (wave normals from a few drifting sines and value noise, calmer on the river), and the sky reflected at a
// grazing look (fresnel), on a MeshStandardMaterial so the sun's glint, the shadows and the fog stay the scene's own.
import * as THREE from "three";

/** depths are stored as 0..1 over this many metres */
export const WATER_DEPTH = 25;
/** the scene's sky the water mirrors: the fog colour, a little lighter */
const SKY_LIFT = 1.12;

/**
 * Depth (R, over WATER_DEPTH m) and river (G: 1 on a river, 0 at sea) per terrain grid point. H: heights; W: river
 * water levels, below `dry` where there is none (the sea is at 0 over ground below it).
 */
export function waterData(H: Float32Array, W: Float32Array, dry: number): Uint8Array {
  const out = new Uint8Array(H.length * 4);
  for (let i = 0; i < H.length; i++) {
    const river = W[i] > dry && W[i] > 0.05;
    const top = W[i] > dry ? Math.max(W[i], 0) : 0;
    const d = Math.max(0, top - H[i]);
    out[i * 4] = Math.min(255, Math.round((d / WATER_DEPTH) * 255));
    out[i * 4 + 1] = river ? 255 : 0;
    out[i * 4 + 3] = 255;
  }
  return out;
}

export interface Water {
  material: THREE.MeshStandardMaterial;
  /** advance the waves and match the sky (the scene's fog colour) */
  update(seconds: number, sky: THREE.Color): void;
  dispose(): void;
}

/**
 * The material. `n` is the grid's side; grid point (c, r) sits at game x = half - c * step, z = half - r * step (row 0
 * north, column 0 west, as world.ts reads it).
 */
export function makeWater(data: Uint8Array, n: number, half: number): Water {
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const uniforms = {
    wDepth: { value: tex },
    wTime: { value: 0 },
    wSky: { value: new THREE.Color(0xd8a07a) },
    // grid point c at u = (c + 0.5) / n: u = (half - x) / span + 0.5 / n
    wHalf: { value: half },
    wSpan: { value: ((2 * half) / (n - 1)) * n },
    wTexel: { value: 0.5 / n },
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, transparent: true, depthWrite: false });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorld;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vWorld;
uniform sampler2D wDepth;
uniform float wTime;
uniform vec3 wSky;
uniform float wHalf;
uniform float wSpan;
uniform float wTexel;
float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// wind ripples: two long swells across the strait and two drifting octaves of chop
float wWaves(vec2 p, float t) {
  float h = sin(dot(p, vec2(0.23, 0.11)) + t * 1.15) * 0.45;
  h += sin(dot(p, vec2(-0.13, 0.29)) + t * 1.5) * 0.3;
  h += wNoise(p * 0.55 + vec2(t * 0.22, t * 0.1)) * 0.6;
  h += wNoise(p * 1.9 - vec2(t * 0.35, -t * 0.2)) * 0.22;
  return h;
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec2 wUv = vec2((wHalf - vWorld.x) / wSpan + wTexel, (wHalf - vWorld.z) / wSpan + wTexel);
vec4 wD = texture2D(wDepth, wUv);
float wDeep = wD.r * ${WATER_DEPTH.toFixed(1)};
float wRiver = wD.g;
vec3 wShallow = mix(vec3(0.20, 0.56, 0.52), vec3(0.34, 0.38, 0.22), wRiver);
vec3 wFar = mix(vec3(0.02, 0.13, 0.22), vec3(0.10, 0.16, 0.09), wRiver);
float wK = 1.0 - exp(-wDeep * mix(0.2, 0.7, wRiver));
diffuseColor.rgb = mix(wShallow, wFar, wK);
// foam: a broken band that laps in and out wherever the water is under a metre deep
float wN = wNoise(vWorld.xz * 0.7 + vec2(wTime * 0.3, -wTime * 0.2));
float wEdge = 1.0 - smoothstep(0.0, 1.0, wDeep + 0.3 * sin(wTime * 1.2 + wN * 6.0));
float wFoam = wEdge * smoothstep(0.3, 0.7, wN + wEdge * 0.35) * (1.0 - 0.5 * wRiver);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.92), wFoam * 0.85);
// the shallows show the sand and mud under them
diffuseColor.a = clamp(0.5 + 0.5 * wK + wFoam, 0.0, 1.0) * opacity;`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
{
  vec2 wP = vWorld.xz;
  float wE = 0.3;
  float wH0 = wWaves(wP, wTime);
  vec2 wG = vec2(wWaves(wP + vec2(wE, 0.0), wTime) - wH0, wWaves(wP + vec2(0.0, wE), wTime) - wH0) / wE;
  // fades out with distance so far water does not shimmer, calmer on the river and in the shallows
  float wAmp = 0.16 * mix(1.0, 0.45, wRiver) * smoothstep(0.0, 1.5, wDeep + 0.3) * (1.0 - smoothstep(60.0, 400.0, length(vViewPosition)));
  vec3 wNw = normalize(vec3(-wG.x * wAmp, 1.0, -wG.y * wAmp));
  normal = normalize((viewMatrix * vec4(wNw, 0.0)).xyz);
}`,
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
{
  float wFr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, wSky, clamp(0.06 + 0.8 * wFr, 0.0, 0.85) * (1.0 - wFoam));
}`,
      );
  };
  material.customProgramCacheKey = () => "keris-water";
  return {
    material,
    update(seconds, sky) {
      uniforms.wTime.value = seconds;
      uniforms.wSky.value.copy(sky).multiplyScalar(SKY_LIFT);
    },
    dispose() {
      tex.dispose();
      material.dispose();
    },
  };
}
