// Parts of a building that move: a flag flutters, a sail breathes, a lamp or a hung cloth sways. The models name their
// parts (panji, layar, pelita_gantung, kain...) and the table below says how each one moves, so any model with such a
// part moves it with no code of its own. The motion runs in the vertex shader off the shared wind clock, so every
// placement of an asset costs one draw call and no work on the CPU.
import * as THREE from "three";
import { wind } from "./plants";

/** how a part moves; the number is what the shader is told */
export type Move = "flutter" | "hang" | "billow";
const KIND: Record<Move, number> = { flutter: 1, hang: 2, billow: 3 };

export interface Motion {
  move: Move;
  /** flutter, billow: how far the part moves, as a share of its width, capped at `cap` metres. hang: swing in radians */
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

/** where the poles and masts stand (a flutter hangs off the one nearest), in the model's frame */
export function polesOf(scene: THREE.Object3D): THREE.Vector3[] {
  scene.updateMatrixWorld(true);
  const out: THREE.Vector3[] = [];
  scene.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh || !/^tiang/.test(o.name)) return;
    out.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
  });
  return out;
}

const hash = (a: number, b: number) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/**
 * Tell a part's vertices how they move: where each stands in the part (u along its width from where it hangs on, v down
 * from the top), which way is out of its plane, and how much it gives. `g` is already in the model's frame.
 */
export function tagMotion(g: THREE.BufferGeometry, motion: Motion, poles: THREE.Vector3[]) {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const size = b.getSize(new THREE.Vector3());
  const mid = b.getCenter(new THREE.Vector3());
  // the part's width runs along x or z, whichever is longer; out of its plane is the other
  const alongX = size.x >= size.z;
  const width = Math.max(alongX ? size.x : size.z, 1e-3);
  const lo = alongX ? b.min.x : b.min.z;
  const hi = alongX ? b.max.x : b.max.z;
  // a flutter hangs on at the end nearest a pole, and streams from the other
  let from = lo;
  let sign = 1;
  const near = poles.reduce<THREE.Vector3 | null>((n, p) => (!n || p.distanceTo(mid) < n.distanceTo(mid) ? p : n), null);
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
  const amp = motion.move === "hang" ? motion.amp : Math.min(motion.cap ?? Infinity, motion.amp * width);
  for (let i = 0; i < n; i++) {
    const c = alongX ? pos.getX(i) : pos.getZ(i);
    const u = motion.move === "flutter" ? Math.min(1, Math.max(0, ((c - from) * sign) / width)) : Math.min(1, Math.max(0, (c - lo) / width));
    const v = Math.min(1, Math.max(0, (b.max.y - pos.getY(i)) / height));
    move.set([KIND[motion.move], amp, motion.speed, phase], i * 4);
    local.set([u, v, width, height], i * 4);
    axis.set(alongX ? [0, 0, 1] : [1, 0, 0], i * 3);
  }
  g.setAttribute("aMove", new THREE.BufferAttribute(move, 4));
  g.setAttribute("aLocal", new THREE.BufferAttribute(local, 4));
  g.setAttribute("aAxis", new THREE.BufferAttribute(axis, 3));
}

let kept: THREE.MeshLambertMaterial | null = null;

/** The one material for every moving part: vertex-coloured like the still ones, and moved by the wind's clock. */
export function motionMaterial(): THREE.MeshLambertMaterial {
  if (kept) return kept;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aMove;\nattribute vec4 aLocal;\nattribute vec3 aAxis;\nuniform float uTime;")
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
  } else {
    // billow: the sail fills and eases, most in the middle
    d = aAxis * amp * sin(3.14159 * u) * sin(3.14159 * v) * (0.7 + 0.3 * sin(t)) * gust;
  }
  transformed += d;
}`,
      );
  };
  material.customProgramCacheKey = () => "motion";
  kept = material;
  return material;
}
