// Dressing the folk from one cast figure (scripts/blender/cast.py, docs/CAST.md).
//
// A cast figure is one skinned mesh with one material over a 2048 atlas cut in quarters: skin, baju and seluar,
// samping, headcloth. Blender writes each quarter's plain cloth colour into the material (glTF extras, linear RGB),
// so a person can wear the same clothes in other colours: a texel's brightness against the plain cloth shades the new
// colour, which keeps the weave and folds, and the much brighter gold figures become pale thread (gold was for the
// court). One shader for all of them.
import * as THREE from "three";

export interface Dress {
  /** multiplied into the skin */
  skin: number;
  baju: number;
  samping: number;
  kepala: number;
  /** what the bright figures become (default: pale thread; gold was for the court) */
  gold?: number;
}

/** what the commoners of 1511 wore: indigo, brown, madder red, undyed white, dull greens; never royal yellow */
const SKIN = [0xffffff, 0xf0dcc8, 0xe2c8b0, 0xfff0e0, 0xd8bca0];
const BAJU = [0x1e2a4a, 0x4a3a2a, 0xd8d0bc, 0x2a2a30, 0x5a4632, 0x34465a, 0x6a2a22, 0x3a4a34];
const SAMPING = [0x5a2420, 0x26325a, 0x34452c, 0x5a4226, 0x40263c, 0x6a3a26, 0x264040, 0x4a1c1c];
const KEPALA = [0x3a2a20, 0x6a2a22, 0xcfc6b0, 0x2a2a3a, 0x4a3a20];

const pick = <T>(a: T[], i: number, step: number) => a[(i * step + 3) % a.length];

/** a person's clothes, the same for the same i */
export function dressFor(i: number): Dress {
  return { skin: pick(SKIN, i, 3), baju: pick(BAJU, i, 5), samping: pick(SAMPING, i, 7), kepala: pick(KEPALA, i, 11) };
}

/**
 * the smiths at their forges (the pandai figure, bare to the waist: the baju's quarter holds his belt): a cotton kain,
 * undyed or in a cheap dye, a dyed cloth rolled round the waist, a headcloth
 */
const KAIN_KAPAS = [0xcfc6b0, 0x34465a, 0x5a4632, 0xb8ab90, 0x3a3a34];
const BELT = [0x6a2a22, 0x26325a, 0x2a2a30, 0x5a4226, 0x4a1c1c];

export function dressSmith(i: number): Dress {
  return { skin: pick(SKIN, i, 3), baju: pick(BELT, i, 2), samping: pick(KAIN_KAPAS, i, 3), kepala: pick(KEPALA, i, 2) };
}

/** the merchants of Ming China: robes in dark blues, greys, browns and green, a coloured sash, a black cap */
const ROBE = [0x1e2f52, 0x3c4046, 0x4a3828, 0x24423a, 0x51303a, 0x2c2c34];
const SASH = [0x5a2420, 0x2a2a2e, 0x6a5430, 0x2c3c34];

export function dressMerchant(i: number): Dress {
  return { skin: 0xffffff, baju: pick(ROBE, i, 5), samping: pick(SASH, i, 3), kepala: 0x17171a };
}

/** the Gujaratis: pale cotton, a dyed sash, shawl and shoes, a bright turban (never royal yellow) */
const JAMA = [0xdcd4c0, 0xe6e0d2, 0xcabea6, 0xd6d6d0];
const SHAWL = [0x6a201c, 0x26325a, 0x2c4a3a, 0x6a3a26, 0x4a1c3a];
const TURBAN = [0x8a201a, 0xe0d8c4, 0x26325a, 0x34502c, 0x9a461c];

export function dressGujarati(i: number): Dress {
  return { skin: 0xffffff, baju: pick(JAMA, i, 3), samping: pick(SHAWL, i, 3), kepala: pick(TURBAN, i, 2) };
}

/** the ulama: a white jubah and serban; only the shoulder cloth's dye differs (never royal yellow) */
const RIDA = [0x2c4a34, 0x4a3a2a, 0x2a3252, 0x4a2a24];

export function dressUlama(i: number): Dress {
  return { skin: 0xffffff, baju: 0xd6d2c8, samping: pick(RIDA, i, 1), kepala: 0xdedad0 };
}

/** the orang besar: dark rich coats and songket whose gold stays gold (never royal yellow for the cloth itself) */
const COAT = [0x4b1b22, 0x173628, 0x232c54, 0x361d40, 0x262624];
const SONGKET = [0x1e1a3e, 0x4a1a1c, 0x14302c, 0x2e1830];

export function dressHeadman(i: number): Dress {
  return { skin: 0xffffff, baju: pick(COAT, i, 2), samping: pick(SONGKET, i, 3), kepala: pick(SONGKET, i, 3), gold: 0xd9ac52 };
}

// ---------------------------------------------------------------- the Istana's people

/** the Sultan: royal yellow, which no one else wears, with gold songket */
export function dressSultan(): Dress {
  return { skin: 0xffffff, baju: 0xd9a514, samping: 0xb8860e, kepala: 0xe2b322, gold: 0xf4d27a };
}

/** the consort: yellow too, a deep red songket and a pale selendang over the head */
export function dressPermaisuri(): Dress {
  return { skin: 0xfff0e0, baju: 0xd3a01a, samping: 0x6a1420, kepala: 0xe8dcb4, gold: 0xf0c860 };
}

/** the dayang, the ladies of the court: soft dyes over songket, gold thread (never yellow) */
const DAYANG = [0x6a2a4a, 0x2a4a6a, 0x5a3a6a, 0x2a5a4a, 0x7a3a2a];

export function dressDayang(i: number): Dress {
  return { skin: pick(SKIN, i, 3), baju: pick(DAYANG, i, 2), samping: pick(SONGKET, i, 3), kepala: 0xe2d6bc, gold: 0xd9ac52 };
}

/** the hulubalang, the palace's warriors: black, with red at the waist and in the tengkolok */
const BENGKUNG = [0x7a1c1c, 0x6a1418, 0x5a1a14];

export function dressHulubalang(i: number): Dress {
  return { skin: pick(SKIN, i, 3), baju: 0x18181c, samping: pick(BENGKUNG, i, 1), kepala: 0x8a1e1a, gold: 0xb89048 };
}

/** a courtier of the balairung: a dark coat over songket, gold thread */
export function dressCourtier(i: number): Dress {
  return { skin: pick(SKIN, i, 3), baju: pick(COAT, i, 3), samping: pick(SONGKET, i, 1), kepala: pick(KEPALA, i, 2), gold: 0xc9a050 };
}

/** the quarters' plain colours Blender measured, or null for a material that isn't a cast figure's */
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
  const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // the cloth's colour, and 1 / the brightness it was painted at
  const cloth = (hex: number, a: number[]) => {
    const t = lin(hex);
    return new THREE.Vector4(t.r, t.g, t.b, 1 / Math.max(lum(a[0], a[1], a[2]), 1e-3));
  };
  const s = lin(d.skin);
  const gold = d.gold === undefined ? null : lin(d.gold);
  const u = {
    uSkin: { value: new THREE.Vector3(s.r, s.g, s.b) },
    uBaju: { value: cloth(d.baju, avg.baju) },
    uSamping: { value: cloth(d.samping, avg.samping) },
    uKepala: { value: cloth(d.kepala, avg.kepala) },
    // the figures' colour, and how much of it (the rest is the cloth's own)
    uThread: { value: gold ? new THREE.Vector4(gold.r, gold.g, gold.b, 1) : new THREE.Vector4(0.42, 0.36, 0.26, 0.45) },
    // glTF v up to which the samping quarter keeps its own colours (a noble's keris and buckle); 0.5: none
    uKeep: { value: avg.keep?.[0] ?? 0.5 },
  };
  c.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSkin;\nuniform vec4 uBaju, uSamping, uKepala, uThread;\nuniform float uKeep;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
#ifdef USE_MAP
  // the atlas quarters (glTF v runs down): skin top-left, baju top-right, samping bottom-left, headcloth bottom-right
  if (vMapUv.x < 0.5 && vMapUv.y < 0.5) {
    diffuseColor.rgb *= uSkin;
  } else if (!(vMapUv.x < 0.5 && vMapUv.y > 0.5 && vMapUv.y < uKeep)) {
    vec4 k = vMapUv.y < 0.5 ? uBaju : (vMapUv.x < 0.5 ? uSamping : uKepala);
    float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * k.w;
    vec3 thread = mix(k.rgb, uThread.rgb, uThread.a);
    diffuseColor.rgb = mix(k.rgb * min(l, 1.6), thread, smoothstep(2.5, 6.0, l));
  }
#endif`,
      );
  };
  c.customProgramCacheKey = () => "cast-dress";
  return c;
}

/** Dress one figure in d, or in its own clothes again (null). The figure's own material is kept, and never changed: others share it. */
export function wear(figure: THREE.Object3D, d: Dress | null): void {
  figure.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const own = (mesh.userData.own as THREE.Material | undefined) ?? mesh.material;
    if (!isCast(own)) return;
    if (mesh.material !== own) mesh.material.dispose();
    mesh.userData.own = own;
    mesh.material = d ? dressed(own, d) : own;
  });
}
