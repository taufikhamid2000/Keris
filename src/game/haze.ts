// Kabus: the haze and the facets, one patch to three's own shader pieces, so every lit or fogged material in the game
// takes it without a change of its own (ideas after styles #570 and #601 of petergpt/cpp-3d-styles, MIT; rebuilt here,
// no code taken).
//  - haze: the fog thickens by distance along an exponential curve rather than a straight ramp, more so low down (the
//    strait and the valleys fill with it), warm in the middle distance and toward the sun, cool and pale far off and
//    away from it, so the far hills dissolve into the sky dome's own horizon (which blends the same two colours);
//  - facets: each flat face of a lit mesh is a touch lighter and warmer or darker and cooler than its neighbours, with a
//    slow mottle across large areas, worked out from the mesh's own rest shape, so it never changes from frame to frame;
//  - light: the sun's share of a lit face is warmed and the sky's share cooled, a cheap warm-light / cool-shade split
//    that needs no post-processing (Low quality keeps it).
// The engine fills the shared values once a frame (writeHaze). The scene's THREE.Fog keeps its near, far and colour:
// they still say how far the fog reaches (culling, the High look's bloom) and, with the haze turned off (`amount` 0:
// Mata Helang, the shadow play), the fog is three's linear one in that one colour, exactly as before.
import * as THREE from "three";
import { acesInverse } from "./tone";
import type { SkyLook } from "./daycycle";

export const HAZE = {
  /** the curve starts this share of the fog's near distance out, so the near ground stays clear */
  start: 0.8,
  /** how steeply it thickens (per fog-reach), and the power that keeps the first stretch clear */
  steep: 2.2,
  power: 1.4,
  /** metres over sea level (y 0) for the low-lying haze to thin to about a third */
  falloff: 18,
  /** how much more the haze thickens down at sea level, by day; at sunrise; at night */
  ground: 0.45,
  sunrise: 0.95,
  night: 0.2,
  /** facets: how far a face's colour strays, on High and on Low */
  facet: 0.08,
  facetLow: 0.06,
  /** light: what the sun's share and the sky's share of a lit face are multiplied by, by day and at night */
  lit: [1.07, 1.0, 0.9] as const,
  shade: [0.88, 0.95, 1.1] as const,
  litNight: [1.05, 1.0, 0.94] as const,
  shadeNight: [0.92, 0.96, 1.08] as const,
};

type V4 = { x: number; y: number; z: number; w: number };
const v4 = (x = 0, y = 0, z = 0, w = 0): V4 => ({ x, y, z, w });

/**
 * The shared values. Plain objects, not THREE vectors, so three's uniform cloning hands every material the same one
 * by reference: one write a frame reaches them all.
 */
export const HAZE_U = {
  /** xyz toward the sun, w how strongly the sun side warms */
  sun: v4(0, 1, 0, 0),
  /** rgb the far haze toward the sun (the sky's horizon there) */
  sunFar: v4(),
  /** rgb the far haze away from the sun */
  far: v4(),
  /** x curve start, y 1/falloff, z extra low-lying density, w amount (0: three's own fog) */
  shape: v4(HAZE.start, 1 / HAZE.falloff, 0, 0),
  /** rgb the sun's share of a lit face, w facet strength */
  lit: v4(1, 1, 1, 0),
  /** rgb the sky's share of a lit face */
  shade: v4(1, 1, 1, 0),
};

/** The fog's share at distance d (shared with the High look's bloom): three's linear fog with `amount` 0. */
export const HAZE_CURVE_GLSL = `
float hazeCurve(float d, float near, float far, float amount, float dens) {
  float lin = smoothstep(near, far, d);
  float s = near * ${HAZE.start.toFixed(3)};
  float x = max(d - s, 0.0) / max(far - s, 1.0);
  float e = max(1.0 - exp(-${HAZE.steep.toFixed(3)} * dens * pow(x, ${HAZE.power.toFixed(3)})), smoothstep(0.82, 1.0, x));
  return clamp(mix(lin, e, amount), 0.0, 1.0);
}`;

const PARS_VERTEX = `
#ifdef USE_FOG
  varying vec3 vHazeV;
  varying vec3 vFacetP;
#endif`;

// the way from the camera in world space (view space turned back by the view matrix's rotation); the rest position,
// nudged per instance, for the facets
const VERTEX = `
#ifdef USE_FOG
  vHazeV = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;
  vFacetP = position;
  #ifdef USE_INSTANCING
    vFacetP += vec3(float(gl_InstanceID) * 7.31, float(gl_InstanceID) * 3.17, 0.0);
  #endif
#endif`;

const PARS_FRAGMENT = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  uniform vec4 hazeSun;
  uniform vec4 hazeSunFar;
  uniform vec4 hazeFar;
  uniform vec4 hazeShape;
  uniform vec4 hazeLit;
  uniform vec4 hazeShade;
  varying vec3 vHazeV;
  varying vec3 vFacetP;
  ${HAZE_CURVE_GLSL}
  // a face's own small shift in colour: its rest-shape normal (the same over the whole face, symmetric in sign) and a
  // slow mottle over its rest position
  vec3 facetTint() {
    vec3 n = normalize(cross(dFdx(vFacetP), dFdy(vFacetP)));
    float face = sin(dot(n, vec3(17.3, 31.7, 23.1))) * sin(dot(n, vec3(29.1, 13.9, 41.3)));
    vec3 p = vFacetP;
    float mottle = sin(p.x * 0.21 + p.y * 0.13 + 1.7 * sin(p.z * 0.13)) * sin(p.z * 0.17 + 1.3 * sin(p.x * 0.11));
    float v = 0.7 * face + 0.4 * mottle;
    return 1.0 + hazeLit.w * v * vec3(1.0, 0.82, 0.6);
  }
#endif`;

const FRAGMENT = `
#ifdef USE_FOG
  float hazeD = length(vHazeV);
  float hazeH = max(cameraPosition.y + vHazeV.y, 0.0);
  float hazeF = hazeCurve(hazeD, fogNear, fogFar, hazeShape.w, 1.0 + hazeShape.z * exp(-hazeH * hazeShape.y));
  float sunward = pow(max(dot(vHazeV / max(hazeD, 1e-3), hazeSun.xyz), 0.0), 2.0) * hazeSun.w;
  vec3 hazeFarC = mix(hazeFar.rgb, hazeSunFar.rgb, sunward);
  vec3 hazeC = mix(fogColor, mix(fogColor, hazeFarC, smoothstep(0.2, 0.85, hazeF)), hazeShape.w);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeC, hazeF);
#endif`;

const LIT = "defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON )";

let installed = false;

/** Put the haze into three's shader pieces and every built-in material's uniforms. Once, before the first frame. */
export function installHaze(): void {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  C.fog_pars_vertex = PARS_VERTEX;
  C.fog_vertex = VERTEX;
  C.fog_pars_fragment = PARS_FRAGMENT;
  C.fog_fragment = FRAGMENT;
  C.color_fragment += `\n#if defined( USE_FOG ) && ( ${LIT} )\n  diffuseColor.rgb *= facetTint();\n#endif`;
  C.lights_fragment_end += `\n#if defined( USE_FOG ) && ( ${LIT} )\n  reflectedLight.directDiffuse *= hazeLit.rgb;\n  reflectedLight.indirectDiffuse *= hazeShade.rgb;\n#endif`;
  const add = (u: Record<string, THREE.IUniform>) => {
    u.hazeSun = { value: HAZE_U.sun };
    u.hazeSunFar = { value: HAZE_U.sunFar };
    u.hazeFar = { value: HAZE_U.far };
    u.hazeShape = { value: HAZE_U.shape };
    u.hazeLit = { value: HAZE_U.lit };
    u.hazeShade = { value: HAZE_U.shade };
  };
  add(THREE.UniformsLib.fog as Record<string, THREE.IUniform>);
  for (const s of Object.values(THREE.ShaderLib)) if ("fogColor" in s.uniforms) add(s.uniforms);
}

/** The haze's colours and strengths for an hour. */
export interface HazeLook {
  /** the far haze toward the sun, and away from it */
  sunFar: THREE.Color;
  far: THREE.Color;
  sun: THREE.Vector3;
  /** how strongly the sun side warms (0 at night) */
  glow: number;
  /** extra density down at sea level */
  ground: number;
  lit: [number, number, number];
  shade: [number, number, number];
}

const bell = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));
const mixV = (a: readonly number[], b: readonly number[], t: number, k: number) =>
  [0, 1, 2].map((i) => 1 + (a[i] + (b[i] - a[i]) * t - 1) * k) as [number, number, number];

/**
 * The haze at day fraction f under the look L. `skyBlend`: the sky dome blends its horizon the same way (the open map);
 * without it (the district maps' fixed dusk) the far haze is the dome's one horizon colour. `graded`: the High look's
 * grade adds its own warm and cool, so the light's split is halved.
 */
export function hazeAt(L: SkyLook, f: number, o: { skyBlend: boolean; graded: boolean }): HazeLook {
  const x = ((f % 1) + 1) % 1;
  const day = 1 - L.dark;
  const lowSun = THREE.MathUtils.clamp(1.15 - L.sunDir.y * 1.3, 0.15, 1);
  return {
    sunFar: L.hor.clone(),
    far: o.skyBlend ? L.far.clone() : L.hor.clone(),
    sun: L.sunDir.clone(),
    glow: o.skyBlend ? lowSun * day * THREE.MathUtils.clamp(L.sunDir.y * 6 + 0.6, 0, 1) : 0,
    ground: HAZE.ground * day + HAZE.night * L.dark + HAZE.sunrise * bell(x, 0.268, 0.035),
    lit: mixV(HAZE.lit, HAZE.litNight, L.dark, o.graded ? 0.5 : 1),
    shade: mixV(HAZE.shade, HAZE.shadeNight, L.dark, o.graded ? 0.5 : 1),
  };
}

const TMP = new THREE.Color();

function putColor(out: V4, c: THREE.Color, post: number | null) {
  if (post === null) {
    // straight to the screen three mixes the fog in screen colours, after its tone map
    c.getRGB(TMP, THREE.SRGBColorSpace);
    out.x = TMP.r;
    out.y = TMP.g;
    out.z = TMP.b;
  } else {
    // the High look tones the picture at the end, so the haze goes in through that map's inverse (as the fog does)
    const [r, g, b] = acesInverse([c.r, c.g, c.b]);
    out.x = r / post;
    out.y = g / post;
    out.z = b / post;
  }
}

/**
 * Fill the shared values for this frame. `amount` 0..1 (0: three's own linear fog in its one colour); `post`: the
 * High look's exposure when it draws this frame, else null; `facet`: how far a face's colour strays.
 */
export function writeHaze(h: HazeLook | null, amount: number, post: number | null, facet: number): void {
  const U = HAZE_U;
  U.shape.w = h ? amount : 0;
  U.lit.w = facet;
  if (!h) {
    U.lit.x = U.lit.y = U.lit.z = 1;
    U.shade.x = U.shade.y = U.shade.z = 1;
    return;
  }
  putColor(U.sunFar, h.sunFar, post);
  putColor(U.far, h.far, post);
  U.sun.x = h.sun.x;
  U.sun.y = h.sun.y;
  U.sun.z = h.sun.z;
  U.sun.w = h.glow;
  U.shape.z = h.ground;
  [U.lit.x, U.lit.y, U.lit.z] = h.lit;
  [U.shade.x, U.shade.y, U.shade.z] = h.shade;
}
