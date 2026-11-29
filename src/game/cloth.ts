// Dressing the folk from one cast figure (scripts/blender/cast.py, docs/CAST.md).
//
// A cast figure is one skinned mesh with one material over a 2048 atlas cut in quarters: skin, baju and seluar,
// samping, headcloth. Blender writes each quarter's average cloth colour into the material (glTF extras, linear RGB),
// so a person can wear the same clothes in other colours: each quarter's texel is scaled from its average to the new
// colour, which keeps the weave, folds and the songket's figures. One shader for all of them.
import * as THREE from "three";

export interface Dress {
  /** multiplied into the skin */
  skin: number;
  baju: number;
  samping: number;
  kepala: number;
}

/** what the commoners of 1511 wore: indigo, brown, madder red, undyed white, dull greens; never royal yellow */
const SKIN = [0xffffff, 0xf0dcc8, 0xe2c8b0, 0xfff0e0, 0xd8bca0];
const BAJU = [0x1e2a4a, 0x4a3a2a, 0xd8d0bc, 0x2a2a30, 0x5a4632, 0x34465a, 0x6a2a22, 0x3a4a34];
const SAMPING = [0x6a2a22, 0x2d3f7a, 0x3f5a32, 0x7a5a2a, 0x4a2a4a, 0x8a4a2a, 0x2a4a4a, 0x5a2020];
const KEPALA = [0x3a2a20, 0x6a2a22, 0xcfc6b0, 0x2a2a3a, 0x4a3a20];

const pick = <T>(a: T[], i: number, step: number) => a[(i * step + 3) % a.length];

/** a person's clothes, the same for the same i */
export function dressFor(i: number): Dress {
  return { skin: pick(SKIN, i, 3), baju: pick(BAJU, i, 5), samping: pick(SAMPING, i, 7), kepala: pick(KEPALA, i, 11) };
}

/** the quarters' average colours Blender measured, or null for a material that isn't a cast figure's */
function averages(m: THREE.Material): Record<string, number[]> | null {
  const avg = (m.userData as { avg?: Record<string, number[]> }).avg;
  return avg && avg.baju && avg.samping && avg.kepala ? avg : null;
}

/** true for a cast figure's atlas material */
export const isCast = (m: THREE.Material) => !!averages(m);

const lin = (hex: number) => new THREE.Color(hex); // three.js colours are linear already (ColorManagement)

/** a copy of the figure's material that wears d */
export function dressed(m: THREE.Material, d: Dress): THREE.Material {
  const avg = averages(m);
  if (!avg) return m;
  const c = m.clone() as THREE.MeshStandardMaterial;
  const ratio = (hex: number, a: number[]) => {
    const t = lin(hex);
    return new THREE.Vector3(t.r / Math.max(a[0], 1e-3), t.g / Math.max(a[1], 1e-3), t.b / Math.max(a[2], 1e-3));
  };
  const s = lin(d.skin);
  const u = {
    uSkin: { value: new THREE.Vector3(s.r, s.g, s.b) },
    uBaju: { value: ratio(d.baju, avg.baju) },
    uSamping: { value: ratio(d.samping, avg.samping) },
    uKepala: { value: ratio(d.kepala, avg.kepala) },
  };
  c.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSkin, uBaju, uSamping, uKepala;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
#ifdef USE_MAP
  // the atlas quarters (glTF v runs down): skin top-left, baju top-right, samping bottom-left, headcloth bottom-right
  vec2 qd = step(vec2(0.5), vMapUv);
  vec3 k = qd.y < 0.5 ? (qd.x < 0.5 ? uSkin : uBaju) : (qd.x < 0.5 ? uSamping : uKepala);
  diffuseColor.rgb = min(diffuseColor.rgb * k, vec3(1.0));
#endif`,
      );
  };
  c.customProgramCacheKey = () => "cast-dress";
  return c;
}
