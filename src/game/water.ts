// The open map's water: one material for the sea and the rivers (world.ts), drawn from the terrain's own data.
//
// A depth texture made from the height and river-level grids tells each pixel how deep the water under it is and
// whether it is river or sea. From that: clear turquoise over the shallows going to slate-blue offshore, a muddy
// green-brown in the Sungai Melaka, foam lapping wherever the water thins out at a bank or beach, wind ripples that
// move (wave normals from a few drifting sines and value noise, calmer on the river), and the sky reflected at a
// grazing look (fresnel), on a MeshStandardMaterial so the sun, the shadows and the haze stay the scene's own.
//
// The look of clear shallows is shared with the ground under them (ground.ts, High only), which takes `seabed`: the
// sand there is tinted by the water over it (red goes first, so it turns turquoise), wobbles as the waves bend the
// view of it, and carries the dancing light the waves focus onto it (caustics). The surface on top is then only
// lightly coloured, so the seabed shows through.
// Sky and sun glints are mixed in where the haze is (haze.ts), in its colours, so they follow each hour's palette.
// On High the water also reads last frame's depth from the High look (postfx.ts, `WATER_FX`) to lay foam wherever it
// touches something: stilts, hulls, rocks and the bank. Low keeps depth colour, shore foam and glints, and fewer waves.
// All of it is written here from the standard techniques; no code is taken from any kit.
import * as THREE from "three";

/** depths are stored as 0..1 over this many metres */
export const WATER_DEPTH = 25;

export type WaterQuality = "low" | "high";

/** The look's numbers, shared with the ground under the water. */
export const WATER = {
  /** surface colour over the shallows and offshore (linear), and how fast it goes from one to the other per metre */
  shallow: [0.15, 0.58, 0.55] as const,
  deep: [0.045, 0.11, 0.18] as const,
  murk: 0.16,
  /** the river's own: muddy green-brown, and faster to thicken */
  riverShallow: [0.34, 0.38, 0.22] as const,
  riverDeep: [0.1, 0.16, 0.09] as const,
  riverMurk: 0.7,
  /** how much of the seabed the surface hides at the water's edge, on High (seabed tinted) and on Low (not) */
  clear: 0.2,
  clearLow: 0.45,
  /** light lost per metre of water on its way down and back up (red first: the turquoise), on the seabed */
  absorb: [0.42, 0.085, 0.07] as const,
  /** caustics: how bright, how fast they fade with depth (per m), and gone past this distance (m) */
  caustic: 1.5,
  causticFade: 0.4,
  causticFar: 70,
  /** how far the waves bend the view of the seabed (m of shift per m of depth and unit of slope), at most this deep */
  bend: 0.06,
  bendDepth: 2.5,
  /** contact foam: how wide the band is where the water touches something (m), gone past this distance (m) */
  contact: 0.45,
  contactFar: 80,
  /** sun glints: how bright, and how tight the sparkle and the broad sun road are */
  glint: 3.2,
  sparkle: 700,
  road: 48,
};

const rgb = (c: readonly number[]) => `vec3(${c.map((v) => v.toFixed(3)).join(", ")})`;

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

/** The water's share of the light reaching the seabed and coming back up `d` m of water (Beer-Lambert), per channel. */
export function seabedLight(d: number, path = 2): [number, number, number] {
  return WATER.absorb.map((a) => Math.exp(-a * Math.max(0, d) * path)) as [number, number, number];
}

/**
 * Last frame's depth from the High look (postfx.ts), for foam where the water touches things. The High look fills it
 * after each frame it draws (shareWaterDepth); the water takes it the next frame only if it is fresh.
 */
export const WATER_FX = {
  depth: { value: null as THREE.Texture | null },
  viewProj: { value: new THREE.Matrix4() },
  nearFar: { value: new THREE.Vector2(0.1, 400) },
  on: { value: 0 },
  fresh: false,
};

/** Called by the High look once it has drawn the world: its depth and the camera that drew it. */
export function shareWaterDepth(depth: THREE.Texture | null | undefined, camera: THREE.PerspectiveCamera): void {
  WATER_FX.depth.value = depth ?? null;
  WATER_FX.viewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  WATER_FX.nearFar.value.set(camera.near, camera.far);
  WATER_FX.fresh = !!depth;
}

/** Once a frame, before drawing: use last frame's depth only if the High look drew it. */
export function takeWaterDepth(): void {
  WATER_FX.on.value = WATER_FX.fresh ? 1 : 0;
  if (!WATER_FX.fresh) WATER_FX.depth.value = null;
  WATER_FX.fresh = false;
}

/**
 * The waves, as GLSL: two long swells across the strait and drifting octaves of chop (the finer one on High only).
 * wWaves is the height, wSlope its slope (the swells worked out exactly, the chop by differences).
 */
export function wavesGLSL(high: boolean): string {
  return `
float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec2 wSlope(vec2 p, float t) {
  const vec2 a = vec2(0.23, 0.11);
  const vec2 b = vec2(-0.13, 0.29);
  vec2 g = a * cos(dot(p, a) + t * 1.15) * 0.45 + b * cos(dot(p, b) + t * 1.5) * 0.3;
  vec2 q = p * 0.55 + vec2(t * 0.22, t * 0.1);
  float n0 = wNoise(q);
  g += vec2(wNoise(q + vec2(0.165, 0.0)) - n0, wNoise(q + vec2(0.0, 0.165)) - n0) * 2.0;
${
  high
    ? `  vec2 r = p * 1.9 - vec2(t * 0.35, -t * 0.2);
  float m0 = wNoise(r);
  g += vec2(wNoise(r + vec2(0.57, 0.0)) - m0, wNoise(r + vec2(0.0, 0.57)) - m0) * 0.733;`
    : ""
}
  return g;
}`;
}

/** the grid's uniforms and the GLSL that reads them, shared by the water and the seabed */
const GRID_GLSL = `
uniform sampler2D wDepth;
uniform float wTime;
uniform float wHalf;
uniform float wSpan;
uniform float wTexel;
vec4 wGrid(vec2 xz) { return texture2D(wDepth, vec2((wHalf - xz.x) / wSpan + wTexel, (wHalf - xz.y) / wSpan + wTexel)); }`;

/**
 * What the ground under the water needs (ground.ts): the uniforms to add and the GLSL for its head. Its functions:
 * seabedDepth(world pos) m of water over the ground there (0 on dry land); seabedBend(xz, depth, distance) how far the
 * waves shift the view of the seabed; seabedCaustic(xz, depth, distance, noise) the dancing light, a share to add to
 * the sun's; seabedTint(colour, world pos, depth) the light the water column takes.
 */
export interface Seabed {
  uniforms: Record<string, THREE.IUniform>;
  head: string;
}

const SEABED_GLSL = `
float seabedDepth(vec3 g) {
  vec4 d = wGrid(g.xz);
  // the sea's surface sits a little under y 0 (the tide); a river's depth is the grid's
  return max(mix(-g.y - 0.03, d.r * ${WATER_DEPTH.toFixed(1)}, d.g), 0.0);
}
vec2 seabedBend(vec2 p, float d, float away) {
  if (d <= 0.0) return vec2(0.0);
  return wSlope(p, wTime) * ${WATER.bend.toFixed(3)} * min(d, ${WATER.bendDepth.toFixed(2)}) * smoothstep(0.0, 0.6, d) * (1.0 - smoothstep(40.0, 120.0, away));
}
float seabedCaustic(vec2 p, float d, float away, sampler2D noise) {
  if (d <= 0.02 || away > ${WATER.causticFar.toFixed(1)}) return 0.0;
  // two drifting layers of soft cells; where they cross, a bright thread: the net of light the waves focus
  float a = texture(noise, p * 0.23 + vec2(wTime * 0.031, wTime * 0.017)).r;
  float b = texture(noise, mat2(0.80, 0.60, -0.60, 0.80) * p * 0.29 - vec2(wTime * 0.023, -wTime * 0.029)).g;
  float c = pow(clamp(1.0 - abs(a - b) * 5.0, 0.0, 1.0), 4.0);
  return c * ${WATER.caustic.toFixed(2)} * smoothstep(0.0, 0.25, d) * exp(-d * ${WATER.causticFade.toFixed(3)}) * (1.0 - smoothstep(${(WATER.causticFar * 0.4).toFixed(1)}, ${WATER.causticFar.toFixed(1)}, away));
}
vec3 seabedTint(vec3 c, vec3 g, float d) {
  if (d <= 0.0) return c;
  // down to the seabed and back up toward the eye, bent at the surface so a grazing look is not endless
  float up = abs(normalize(cameraPosition - g).y);
  float bent = sqrt(1.0 - (1.0 - up * up) / 1.77);
  float path = d * (1.0 + 1.0 / max(bent, 0.3));
  return c * exp(-${rgb(WATER.absorb)} * path);
}`;

export interface Water {
  material: THREE.MeshStandardMaterial;
  /** for the ground under the water (ground.ts): High only, else null */
  seabed: Seabed | null;
  /** advance the waves and match the sky (the scene's fog colour, used where the haze is off) */
  update(seconds: number, sky: THREE.Color): void;
  dispose(): void;
}

/**
 * The material. `n` is the grid's side; grid point (c, r) sits at game x = half - c * step, z = half - r * step (row 0
 * north, column 0 west, as world.ts reads it).
 */
export function makeWater(data: Uint8Array, n: number, half: number, quality: WaterQuality = "high"): Water {
  const high = quality === "high";
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const grid = {
    wDepth: { value: tex },
    wTime: { value: 0 },
    // grid point c at u = (c + 0.5) / n: u = (half - x) / span + 0.5 / n
    wHalf: { value: half },
    wSpan: { value: ((2 * half) / (n - 1)) * n },
    wTexel: { value: 0.5 / n },
  };
  const uniforms = {
    ...grid,
    wSky: { value: new THREE.Color(0xd8a07a) },
    wFxDepth: WATER_FX.depth,
    wFxViewProj: WATER_FX.viewProj,
    wFxNearFar: WATER_FX.nearFar,
    wFxOn: WATER_FX.on,
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, transparent: true, depthWrite: false });
  if (high) material.defines = { W_HIGH: "" };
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
uniform vec3 wSky;
${GRID_GLSL}
${wavesGLSL(high)}
#ifdef W_HIGH
uniform sampler2D wFxDepth;
uniform mat4 wFxViewProj;
uniform vec2 wFxNearFar;
uniform float wFxOn;
#endif
vec3 wNw = vec3(0.0, 1.0, 0.0);
float wFoam = 0.0;
float wSunSeen = 1.0;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec4 wD = wGrid(vWorld.xz);
float wDeep = wD.r * ${WATER_DEPTH.toFixed(1)};
float wRiver = wD.g;
float wAway = length(vViewPosition);
vec3 wShallow = mix(${rgb(WATER.shallow)}, ${rgb(WATER.riverShallow)}, wRiver);
vec3 wFar = mix(${rgb(WATER.deep)}, ${rgb(WATER.riverDeep)}, wRiver);
float wK = 1.0 - exp(-wDeep * mix(${WATER.murk.toFixed(3)}, ${WATER.riverMurk.toFixed(3)}, wRiver));
diffuseColor.rgb = mix(wShallow, wFar, wK);
// foam: a broken band that laps in and out wherever the water is under a metre deep
float wN = wNoise(vWorld.xz * 0.7 + vec2(wTime * 0.3, -wTime * 0.2));
float wEdge = 1.0 - smoothstep(0.0, 1.0, wDeep + 0.3 * sin(wTime * 1.2 + wN * 6.0));
wFoam = wEdge * smoothstep(0.3, 0.7, wN + wEdge * 0.35) * (1.0 - 0.5 * wRiver);
#ifdef W_HIGH
// and wherever it touches something (a stilt, a hull, a rock, the bank): last frame's depth, seen from where the
// camera was then, says how much water lies between the surface here and whatever stands behind it
if (wFxOn > 0.5 && wAway < ${WATER.contactFar.toFixed(1)}) {
  vec4 wC = wFxViewProj * vec4(vWorld, 1.0);
  vec2 wS = wC.xy / wC.w * 0.5 + 0.5;
  if (wC.w > 0.0 && wS.x > 0.002 && wS.x < 0.998 && wS.y > 0.002 && wS.y < 0.998) {
    float wZ = texture2D(wFxDepth, wS).x;
    wZ = (wFxNearFar.x * wFxNearFar.y) / (wFxNearFar.y - wZ * (wFxNearFar.y - wFxNearFar.x));
    float wGap = (wZ - wC.w) * wAway / max(vViewPosition.z, 1e-3);
    float wReach = ${WATER.contact.toFixed(3)} * (0.6 + 0.8 * wN);
    float wTouch = smoothstep(-0.05, 0.0, wGap) * (1.0 - smoothstep(0.0, wReach, wGap)) * (1.0 - smoothstep(${(WATER.contactFar * 0.5).toFixed(1)}, ${WATER.contactFar.toFixed(1)}, wAway));
    float wLap = smoothstep(0.25, 0.65, wN + wTouch * 0.55 + 0.15 * sin(wTime * 2.1 + wN * 9.0));
    wFoam = max(wFoam, wTouch * wLap);
  }
}
#endif
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.92), wFoam * 0.85);
// the shallows show the sand and mud under them${high ? " (tinted by the water there: ground.ts)" : ""}
diffuseColor.a = clamp(${(high ? WATER.clear : WATER.clearLow).toFixed(3)} + ${(1 - (high ? WATER.clear : WATER.clearLow)).toFixed(3)} * wK + wFoam, 0.0, 1.0) * opacity;`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
{
  vec2 wG = wSlope(vWorld.xz, wTime);
  // fades out with distance so far water does not shimmer, calmer on the river and in the shallows
  float wAmp = 0.16 * mix(1.0, 0.45, wRiver) * smoothstep(0.0, 1.5, wDeep + 0.3) * (1.0 - smoothstep(60.0, 400.0, wAway));
  wNw = normalize(vec3(-wG.x * wAmp, 1.0, -wG.y * wAmp));
  normal = normalize((viewMatrix * vec4(wNw, 0.0)).xyz);
}`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  // how much of the sun reaches here (its shadow): the glints keep out of the shade of houses and hulls
  vec3 wFull = BRDF_Lambert(material.diffuseColor) * directionalLights[0].color * max(dot(normal, directionalLights[0].direction), 0.0);
  wSunSeen = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(wFull, vec3(1.0)), 1e-5), 0.0, 1.0);
}
#endif`,
      )
      .replace(
        "#include <fog_fragment>",
        `{
  // the sky mirrored at a grazing look, and the sun's glints, mixed in where the haze is and in its colours
  vec3 wV = normalize(vWorld - cameraPosition);
  vec3 wR = reflect(wV, wNw);
  wR.y = abs(wR.y);
  float wFr = clamp(0.04 + 0.96 * pow(1.0 - clamp(dot(wNw, -wV), 0.0, 1.0), 5.0), 0.0, 0.9) * (1.0 - wFoam);
  vec3 wSkyC = wSky;
  vec3 wGlintC = vec3(0.0);
#ifdef USE_FOG
  float wSunward = pow(max(dot(wR, hazeSun.xyz), 0.0), 2.0) * hazeSun.w;
  wSkyC = mix(fogColor, mix(hazeFar.rgb, hazeSunFar.rgb, wSunward), hazeShape.w);
  // gold toward a low sun, the horizon's own colour by day
  float wSunR = max(dot(wR, hazeSun.xyz), 0.0);
  float wGlint = (pow(wSunR, ${WATER.sparkle.toFixed(1)}) + 0.12 * pow(wSunR, ${WATER.road.toFixed(1)})) * smoothstep(-0.02, 0.1, hazeSun.y) * wSunSeen * (1.0 - wFoam);
  wGlintC = mix(hazeSunFar.rgb, hazeSunFar.rgb * vec3(1.25, 1.0, 0.62), 0.5 + 0.5 * hazeSun.w) * wGlint * ${WATER.glint.toFixed(2)};
#endif
  // the reflection lies over what is seen through: the surface hides more of the seabed as it reflects more
  float wA = gl_FragColor.a;
  float wOut = 1.0 - (1.0 - wA) * (1.0 - wFr);
  gl_FragColor.rgb = (gl_FragColor.rgb * wA * (1.0 - wFr) + wSkyC * wFr) / max(wOut, 1e-3) + wGlintC / max(wOut, 0.25);
  gl_FragColor.a = min(1.0, wOut + dot(wGlintC, vec3(0.1)));
}
#include <fog_fragment>`,
      );
  };
  material.customProgramCacheKey = () => `keris-water ${quality}`;
  const seabed: Seabed | null = high ? { uniforms: grid, head: `${GRID_GLSL}\n${wavesGLSL(true)}\n${SEABED_GLSL}` } : null;
  return {
    material,
    seabed,
    update(seconds, sky) {
      // the ground's own clock runs to the hour: the seabed's ripples and the surface's keep in step on it
      grid.wTime.value = seconds % 3600;
      uniforms.wSky.value.copy(sky);
      takeWaterDepth();
    },
    dispose() {
      tex.dispose();
      material.dispose();
    },
  };
}
