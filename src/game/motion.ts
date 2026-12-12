// Parts of a building that move: a flag flutters, a sail breathes, a lamp or a hung cloth sways, window shutters close
// at night and the windows light up, a forge's coals glow. The models name their
// parts (panji, layar, pelita_gantung, kain...) and the table below says how each one moves, so any model with such a
// part moves it with no code of its own. The motion runs in the vertex shader off the shared wind clock, so every
// placement of an asset costs one draw call and no work on the CPU.
import * as THREE from "three";
import { wind } from "./plants";
import { LAMP } from "./homes";
import { GLOW, WINDOW_GLSL } from "./glow";

/** how a part moves; the number is what the shader is told */
export type Move = "flutter" | "hang" | "billow" | "swing" | "glow" | "ember";
const KIND: Record<Move, number> = { flutter: 1, hang: 2, billow: 3, swing: 4, glow: 5, ember: 6 };

/** 0 day .. 1 full night, set by the engine each frame: shutters close and windows light by it */
export const night = { value: 0 };
/** the day's fraction (0 midnight), set by the engine each frame: each house's lamp lights at its own hour of it */
export const dayAt = { value: 0.5 };

export interface Motion {
  move: Move;
  /** flutter, billow: how far the part moves, as a share of its width, capped at `cap` metres. hang: swing in radians.
   *  swing: how far it closes at night, 1 being right across. glow, ember: how brightly it lights */
  amp: number;
  cap?: number;
  /** how fast, 1 being a lazy breath */
  speed: number;
}

/** model part name (without Blender's ".001") -> how it moves. Add a line and every model with that part moves. */
export const MOTIONS: Record<string, Motion> = {
  // a pennant off its pole: the free edge streams, more the further out it is
  panji: { move: "flutter", amp: 0.35, cap: 0.5, speed: 3.2 },
  // a sail fills and eases
  layar: { move: "billow", amp: 0.025, cap: 0.6, speed: 0.8 },
  // hung from the top: a lamp swings, cloth swings and ripples
  pelita_gantung: { move: "hang", amp: 0.1, speed: 1.1 },
  kain: { move: "hang", amp: 0.14, speed: 1.6 },
  kain_gantung: { move: "hang", amp: 0.14, speed: 1.6 },
  kain_sarung: { move: "hang", amp: 0.12, speed: 1.4 },
  // open shutters beside a window: each is hinged on the window's edge and closes across it at night
  daun_tingkap: { move: "swing", amp: 1, speed: 1 },
  // dark window panes: warm and flickering at night (more of them lit in some houses than others)
  tingkap: { move: "glow", amp: 0.9, speed: 2.4 },
  // a forge's bed of coals: alight all day, breathing as the bellows blow, banked low after dark (pandai.py)
  bara: { move: "ember", amp: 0.95, speed: 3.1 },
};

/** the part a mesh is, by its own or an ancestor's name: "panji.003" is panji */
export function motionOf(name: string): Motion | null {
  return MOTIONS[name.replace(/\.\d+$/, "")] ?? null;
}

export function motionOfMesh(mesh: THREE.Object3D): Motion | null {
  for (let o: THREE.Object3D | null = mesh; o; o = o.parent) {
    const m = motionOf(o.name);
    if (m) return m;
  }
  return null;
}

/** What a part needs to know of the model it is in (all in the model's frame). */
export interface Setting {
  /** where the poles and masts stand: a flutter hangs off the one nearest */
  poles: THREE.Vector3[];
  /** the middles of the shutters: each hinges on the side toward the next */
  leaves: THREE.Vector3[];
  /** the middle of the whole model: out is away from it */
  centre: THREE.Vector3;
}

export function settingOf(scene: THREE.Object3D): Setting {
  scene.updateMatrixWorld(true);
  const poles: THREE.Vector3[] = [];
  const leaves: THREE.Vector3[] = [];
  scene.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    if (/^tiang/.test(o.name)) poles.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
    else if (motionOfMesh(o)?.move === "swing") leaves.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
  });
  return { poles, leaves, centre: new THREE.Box3().setFromObject(scene).getCenter(new THREE.Vector3()) };
}

const hash = (a: number, b: number) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/**
 * Tell a part's vertices how they move: where each stands in the part (u along its width from where it hangs on, v down
 * from the top), which way is out of its plane, and how much it gives. `g` is already in the model's frame.
 */
export function tagMotion(g: THREE.BufferGeometry, motion: Motion, set: Setting) {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const size = b.getSize(new THREE.Vector3());
  const mid = b.getCenter(new THREE.Vector3());
  // the part's width runs along x or z, whichever is longer; out of its plane is the other
  const alongX = size.x >= size.z;
  const width = Math.max(alongX ? size.x : size.z, 1e-3);
  const lo = alongX ? b.min.x : b.min.z;
  const hi = alongX ? b.max.x : b.max.z;
  // a flutter hangs on at the end nearest a pole, and streams from the other; a shutter hinges on the end toward its pair
  let from = lo;
  let sign = 1;
  const others = motion.move === "swing" ? set.leaves.filter((p) => p.distanceTo(mid) > 0.05 && p.distanceTo(mid) < 2.5 && Math.abs(p.y - mid.y) < 0.3) : set.poles;
  const near = others.reduce<THREE.Vector3 | null>((n, p) => (!n || p.distanceTo(mid) < n.distanceTo(mid) ? p : n), null);
  if (near && (alongX ? near.x : near.z) > (lo + hi) / 2) {
    from = hi;
    sign = -1;
  }
  const height = Math.max(size.y, 1e-3);
  const pos = g.attributes.position;
  const n = pos.count;
  const move = new Float32Array(n * 4);
  const local = new Float32Array(n * 4);
  const axis = new Float32Array(n * 3);
  const phase = hash(mid.x, mid.z) * Math.PI * 2;
  const amp = motion.move === "hang" || motion.move === "swing" || motion.move === "glow" || motion.move === "ember" ? motion.amp : Math.min(motion.cap ?? Infinity, motion.amp * width);
  for (let i = 0; i < n; i++) {
    const c = alongX ? pos.getX(i) : pos.getZ(i);
    const u = motion.move === "flutter" || motion.move === "swing" ? Math.min(1, Math.max(0, ((c - from) * sign) / width)) : Math.min(1, Math.max(0, (c - lo) / width));
    const v = Math.min(1, Math.max(0, (b.max.y - pos.getY(i)) / height));
    move.set([KIND[motion.move], amp, motion.speed, phase], i * 4);
    local.set([u, v, width, height], i * 4);
    // out of the part's plane; for a shutter, the way that is away from the house
    const thin = alongX ? mid.z - set.centre.z : mid.x - set.centre.x;
    const out = motion.move === "swing" && thin < 0 ? -1 : 1;
    axis.set(alongX ? [0, 0, out] : [out, 0, 0], i * 3);
    // a shutter also needs which way along its width it reaches from the hinge: the sign of its width
    if (motion.move === "swing") local.set([u, v, width * sign, height], i * 4);
  }
  g.setAttribute("aMove", new THREE.BufferAttribute(move, 4));
  g.setAttribute("aLocal", new THREE.BufferAttribute(local, 4));
  g.setAttribute("aAxis", new THREE.BufferAttribute(axis, 3));
}

/** homes.ts's hash01 and lampGlow in the shader: a window is as lit as its household's lamp */
const LAMP_GLSL = `
float homeHash(vec2 xz, float salt) {
  uint a = uint(int(floor(xz.x * 10.0 + 0.5)));
  uint b = uint(int(floor(xz.y * 10.0 + 0.5)) + int(salt * 7919.0));
  uint h = ((a ^ 0x9e3779b1u) * 0x85ebca6bu) ^ (b * 0xc2b2ae35u);
  h ^= h >> 15u;
  h *= 0x27d4eb2du;
  h ^= h >> 13u;
  return float(h) / 4294967296.0;
}
float lampGlow(vec2 xz) {
  float soft = ${LAMP.soft.toFixed(5)};
  if (uDay >= 0.5) return clamp((uDay - (${LAMP.from.toFixed(5)} + ${LAMP.span.toFixed(5)} * homeHash(xz, 31.0))) / soft, 0.0, 1.0);
  return 1.0 - clamp((uDay - (${LAMP.out.toFixed(5)} + ${LAMP.outSpan.toFixed(5)} * homeHash(xz, 32.0))) / soft, 0.0, 1.0);
}
`;

let kept: THREE.MeshLambertMaterial | null = null;

/** The one material for every moving part: vertex-coloured like the still ones, and moved by the wind's clock. */
export function motionMaterial(): THREE.MeshLambertMaterial {
  if (kept) return kept;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.uniforms.uNight = night;
    sh.uniforms.uDay = dayAt;
    sh.uniforms.uGlow = GLOW;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;\nuniform float uGlow;")
      .replace("#include <opaque_fragment>", `outgoingLight = mix(outgoingLight, ${WINDOW_GLSL}, vGlow);\n#include <opaque_fragment>`);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aMove;\nattribute vec4 aLocal;\nattribute vec3 aAxis;\nuniform float uTime;\nuniform float uNight;\nuniform float uDay;\nvarying float vGlow;\n" + LAMP_GLSL)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
{
#ifdef USE_INSTANCING
  mat4 place = modelMatrix * instanceMatrix;
#else
  mat4 place = modelMatrix;
#endif
  vec3 root = place[3].xyz;
  // each placement and part runs a little out of step, and the wind comes and goes
  float t = uTime * aMove.z + aMove.w + root.x * 0.37 + root.z * 0.29;
  float gust = 0.65 + 0.35 * sin(uTime * 0.47 + root.x * 0.031 + root.z * 0.023);
  float u = aLocal.x;
  float v = aLocal.y;
  float amp = aMove.y;
  vec3 d = vec3(0.0);
  if (aMove.x < 1.5) {
    // flutter: the free edge streams out of the plane, with a ripple running along and down it
    d = aAxis * amp * pow(u, 1.2) * (0.4 + 0.6 * sin(t - u * 3.2 - v * 2.1)) * gust;
  } else if (aMove.x < 2.5) {
    // hang: swings from the top, further down the more, with a slow ripple in the cloth
    float down = v * aLocal.w;
    d = vec3(sin(t * 0.9) * amp * down, 0.0, sin(t * 0.7 + 1.3) * amp * down) * gust + aAxis * amp * 0.3 * v * sin(t * 1.9 - v * 3.0) * gust;
  } else if (aMove.x < 3.5) {
    // billow: the sail fills and eases, most in the middle
    d = aAxis * amp * sin(3.14159 * u) * sin(3.14159 * v) * (0.7 + 0.3 * sin(t)) * gust;
  } else if (aMove.x < 4.5) {
    // swing: the shutter turns on its hinge, open by day and across the window at night (each at its own hour, and a few
    // left open); a breeze rocks it a little while it stands open
    float r = u * abs(aLocal.z);
    float own = fract(aMove.w * 7.3);
    float shut = smoothstep(0.0, 1.0, clamp((uNight - 0.35 - own * 0.3) * 6.0, 0.0, 1.0)) * step(0.12, own) * amp;
    float turn = shut * 3.14159 + (1.0 - shut) * 0.07 * gust * sin(t * 0.8) * (0.5 + own);
    float s = sign(aLocal.z);
    vec3 e = abs(aAxis.z) > 0.5 ? vec3(s, 0.0, 0.0) : vec3(0.0, 0.0, s);
    d = e * (r * cos(turn) - r) + aAxis * (r * sin(turn));
  }
  // glow: a lit window, warm and unsteady, in some of them and not others
  vGlow = aMove.x > 4.5 ? lampGlow(root.xz) * step(0.3, fract(aMove.w * 5.1)) * amp * (0.8 + 0.2 * sin(uTime * aMove.z + aMove.w * 9.0) * sin(uTime * 1.7 + aMove.w)) : 0.0;
  // ember: coals alight day and night, rising and falling with the bellows, banked low in the dark
  if (aMove.x > 5.5) vGlow = amp * (0.78 + 0.22 * sin(uTime * aMove.z + aMove.w) * sin(uTime * 2.3 + aMove.w * 3.0)) * (1.0 - 0.55 * uNight);
  transformed += d;
}`,
      );
  };
  material.customProgramCacheKey = () => "motion";
  kept = material;
  return material;
}

/** How a whole model rides the water: a swell lifts it and rolls it. Radians and metres at the peak; bigger hulls ride gentler. */
export interface Rock {
  roll: number;
  pitch: number;
  heave: number;
  /** 1 is a swell every six seconds or so */
  speed: number;
}

/** model -> how it rocks where it lies. Add a hull and it rides. */
export const ROCKING: Record<string, Rock> = {
  jong: { roll: 0.012, pitch: 0.008, heave: 0.08, speed: 0.8 },
  jong_berlabuh: { roll: 0.014, pitch: 0.008, heave: 0.08, speed: 0.8 },
  junk: { roll: 0.016, pitch: 0.01, heave: 0.07, speed: 0.9 },
  junk_furled: { roll: 0.016, pitch: 0.01, heave: 0.07, speed: 0.9 },
  junk_small: { roll: 0.022, pitch: 0.014, heave: 0.06, speed: 1 },
  kapal_gujerat: { roll: 0.012, pitch: 0.008, heave: 0.07, speed: 0.8 },
  kapal_gujerat_berlabuh: { roll: 0.014, pitch: 0.008, heave: 0.07, speed: 0.8 },
  perahu: { roll: 0.04, pitch: 0.02, heave: 0.05, speed: 1.1 },
  perahu_furled: { roll: 0.04, pitch: 0.02, heave: 0.05, speed: 1.1 },
  sampan: { roll: 0.045, pitch: 0.025, heave: 0.04, speed: 1.2 },
  sampan_cargo: { roll: 0.035, pitch: 0.02, heave: 0.04, speed: 1.1 },
};

/** the lean and lift of a hull at `time`; `seed` keeps neighbours out of step */
export function rockAt(r: Rock, time: number, seed: number): { roll: number; pitch: number; heave: number } {
  const t = time * r.speed + seed * 6.28;
  // two swells at once, so it never repeats too evenly
  const a = Math.sin(t) * 0.7 + Math.sin(t * 0.53 + 1.7) * 0.3;
  const b = Math.sin(t * 0.81 + 0.6) * 0.7 + Math.sin(t * 1.37) * 0.3;
  return { roll: a * r.roll, pitch: b * r.pitch, heave: (a * 0.5 + b * 0.5) * r.heave };
}
