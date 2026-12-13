// Optional character models. Drop files into public/models/<role>/ (or upload them to the storage bucket) and the
// game uses them; with none it keeps the built-in procedural figures, so nothing is required to run.
// Formats: GLB / glTF (e.g. the CC0 Quaternius packs) and FBX (e.g. Mixamo). See docs/models.md.
import * as THREE from "three";

export type Role = "pendekar" | "berkuda" | "perempuan" | "cina" | "gujerat" | "ulama" | "penghulu" | "penunggang" | "pandai" | "guard" | "target";
/** Animation slots the engine asks for. Missing ones fall back (see FALLBACK). */
export type Anim = "idle" | "walk" | "run" | "crouchIdle" | "crouchWalk" | "stab" | "death" | "jump" | "carry" | "roll" | "hit" | "block" | "heavy" | "sit" | "swim" | "swimIdle" | "qiyam" | "rukuk" | "sujud" | "tahiyat" | "bersila" | "kuda" | "tangkis" | "tumbuk" | "kunci" | "kena" | "explain" | "wonder" | "pound" | "sweep" | "weave" | "salam" | "tawar" | "light" | "tempa" | "embus";
export const ANIMS: Anim[] = ["idle", "walk", "run", "crouchIdle", "crouchWalk", "stab", "death", "jump", "carry", "roll", "hit", "block", "heavy", "sit", "swim", "swimIdle", "qiyam", "rukuk", "sujud", "tahiyat", "bersila", "kuda", "tangkis", "tumbuk", "kunci", "kena", "explain", "wonder", "pound", "sweep", "weave", "salam", "tawar", "light", "tempa", "embus"];

/** one file per slot (any model extension), which wins over a clip picked from an animation library */
export const ANIM_FILES: Record<Anim, string> = {
  idle: "idle",
  walk: "walk",
  run: "run",
  crouchIdle: "crouch-idle",
  crouchWalk: "crouch-walk",
  stab: "stab",
  death: "death",
  jump: "jump",
  carry: "carry",
  roll: "roll",
  hit: "hit",
  block: "block",
  heavy: "heavy",
  sit: "sit",
  swim: "swim",
  swimIdle: "swim-idle",
  qiyam: "qiyam",
  rukuk: "rukuk",
  sujud: "sujud",
  tahiyat: "tahiyat",
  bersila: "bersila",
  kuda: "kuda",
  tangkis: "tangkis",
  tumbuk: "tumbuk",
  kunci: "kunci",
  kena: "kena",
  explain: "explain",
  wonder: "wonder",
  pound: "pound",
  sweep: "sweep",
  weave: "weave",
  salam: "salam",
  tawar: "tawar",
  light: "light",
  tempa: "tempa",
  embus: "embus",
};
const MODEL_EXT = /\.(glb|gltf|fbx)$/i;
/** played once and held on the last frame, instead of looping */
const ONE_SHOT: Anim[] = ["stab", "death", "jump", "roll", "hit", "heavy"];
const FALLBACK: Partial<Record<Anim, Anim>> = { run: "walk", crouchIdle: "idle", crouchWalk: "walk", carry: "walk", roll: "jump", block: "idle", heavy: "stab", sit: "crouchIdle", swim: "walk", swimIdle: "idle", qiyam: "idle", rukuk: "idle", sujud: "sit", tahiyat: "sit", bersila: "sit", kuda: "idle", tangkis: "block", tumbuk: "stab", kunci: "block", kena: "hit", explain: "idle", wonder: "idle", pound: "idle", sweep: "idle", weave: "bersila", salam: "idle", tawar: "explain", light: "idle", tempa: "sit", embus: "pound" };
/** the target uses the guard files when it has none of its own */
const ROLE_FALLBACK: Partial<Record<Role, Role>> = { target: "guard", penunggang: "penghulu" };
/** characters are scaled to this height (metres), whatever size the file was exported at */
/** to the top of the model: the pendekar's includes his tengkolok (the body under it is 1.8), the townswoman's her selendang */
const HEIGHT: Record<Role, number> = { pendekar: 1.89, berkuda: 1.89, perempuan: 1.66, cina: 1.84, gujerat: 1.89, ulama: 1.87, penghulu: 1.95, penunggang: 1.95, pandai: 1.89, guard: 1.93, target: 1.8 };
/** colour multiplied into a role's materials (none now: the guards are their own figure, the Portuguese soldier) */
const TINT: Partial<Record<Role, number>> = {};

export interface RigTemplate {
  role: Role;
  object: THREE.Object3D;
  clips: Partial<Record<Anim, THREE.AnimationClip>>;
}

/** where the files are served from: NEXT_PUBLIC_MODELS_URL (a storage bucket, set at build time), else public/models */
export const MODELS_URL = (process.env.NEXT_PUBLIC_MODELS_URL || "/models").replace(/\/+$/, "");

/**
 * manifest.json lists the files in each folder (written by `npm run models:manifest` and `models:upload`), so the
 * game makes one request to learn what exists instead of probing every name.
 */
export interface Manifest {
  folders: Record<string, string[]>;
}

/**
 * Pick a library clip for each slot by name. Rules run in order and the first clip that matches wins. Clip names
 * differ between packs, so a clips.json ({ "walk": "Walk_Loop", ... }) in the folder overrides any of these.
 */
const RULES: Record<Anim, ((n: string) => boolean)[]> = {
  idle: [(n) => /^idle(_loop)?$/.test(n), (n) => /idle/.test(n) && !/crouch|sit|swim|gun|pistol|rifle/.test(n)],
  walk: [(n) => /^walk(_loop|_fwd|_forward)?$/.test(n), (n) => /walk/.test(n) && !/crouch|back|left|right|carry|gun|pistol|rifle|zombie/.test(n)],
  run: [(n) => /^(run|jog)(_loop|_fwd|_forward)?$/.test(n), (n) => /jog|run|sprint/.test(n) && !/back|left|right|gun|pistol|rifle|zombie/.test(n)],
  crouchIdle: [(n) => /crouch/.test(n) && /idle/.test(n)],
  crouchWalk: [(n) => /crouch/.test(n) && /walk|fwd|forward|move/.test(n) && !/back|left|right/.test(n), (n) => /sneak/.test(n)],
  stab: [
    (n) => /stab/.test(n),
    (n) => /(sword|dagger|knife).*(attack|slash|swing)|(attack|slash|swing).*(sword|dagger|knife)/.test(n),
    (n) => /punch/.test(n),
    (n) => /attack|slash/.test(n),
  ],
  death: [(n) => /death|die|dying|dead/.test(n)],
  jump: [(n) => /^jump(_start)?$/.test(n), (n) => /jump/.test(n) && !/land/.test(n)],
  carry: [(n) => /carry/.test(n)],
  roll: [(n) => /^roll/.test(n), (n) => /roll|dodge/.test(n)],
  hit: [(n) => /^hit(_chest)?$/.test(n), (n) => /hit|hurt|impact/.test(n) && !/head/.test(n), (n) => /hit|hurt/.test(n)],
  // no parry clip in the Quaternius pack: a held sword stance stands in
  block: [(n) => /block|parry/.test(n), (n) => /(sword|fight|combat).*idle/.test(n)],
  sit: [(n) => /^sit(ting)?_idle/.test(n), (n) => /sit/.test(n) && /idle|loop/.test(n) && !/talk|enter|exit/.test(n)],
  swim: [(n) => /swim/.test(n) && /fwd|forward/.test(n), (n) => /swim/.test(n) && !/idle/.test(n)],
  swimIdle: [(n) => /swim/.test(n) && /idle|tread/.test(n)],
  // our own held poses (shared/poses.glb, scripts/blender/poses.py)
  qiyam: [(n) => /^pray_qiyam/.test(n)],
  rukuk: [(n) => /^pray_rukuk/.test(n)],
  sujud: [(n) => /^pray_sujud/.test(n)],
  tahiyat: [(n) => /^pray_tahiyat/.test(n)],
  bersila: [(n) => /^bersila/.test(n)],
  kuda: [(n) => /^silat_kuda/.test(n)],
  tangkis: [(n) => /^silat_tangkis/.test(n)],
  tumbuk: [(n) => /^silat_tumbuk/.test(n)],
  kunci: [(n) => /^silat_kunci/.test(n)],
  kena: [(n) => /^silat_kena/.test(n)],
  explain: [(n) => /^talk_explain/.test(n)],
  wonder: [(n) => /^talk_wonder/.test(n)],
  pound: [(n) => /^work_pound/.test(n)],
  sweep: [(n) => /^work_sweep/.test(n)],
  weave: [(n) => /^work_weave/.test(n)],
  salam: [(n) => /^greet_salam/.test(n)],
  tawar: [(n) => /^talk_tawar/.test(n)],
  light: [(n) => /^work_light/.test(n)],
  // at the forge: the smith at his anvil, his helper at the bellows
  tempa: [(n) => /^work_tempa/.test(n)],
  embus: [(n) => /^work_embus/.test(n)],
  heavy: [(n) => /heavy|power|slam|smash/.test(n) && /attack|strike|swing|slash/.test(n), (n) => /punch_cross|cross/.test(n), (n) => /heavy|power|slam/.test(n)],
};
export function matchClips(names: string[], overrides: Partial<Record<Anim, string>> = {}): Partial<Record<Anim, string>> {
  const out: Partial<Record<Anim, string>> = {};
  for (const a of ANIMS) {
    const o = overrides[a];
    if (o && names.includes(o)) {
      out[a] = o;
      continue;
    }
    for (const rule of RULES[a]) {
      const hit = names.find((n) => rule(n.toLowerCase()));
      if (hit) {
        out[a] = hit;
        break;
      }
    }
  }
  return out;
}

/**
 * Clips that move the character forward (Mixamo without "In Place", some library clips) fight the engine, which
 * moves the character itself: pin the root bone over its first-frame spot on the ground plane, keeping its height.
 * Which local axis is "height" depends on the rig (Mixamo hips: y; Quaternius pelvis under a Z-up root: z), so it
 * is the axis holding the biggest first-frame value: the hips start about a metre up and near zero sideways. Pinning
 * the wrong one left a death clip's body lying flat at standing hip height, floating.
 */
function stripRootMotion(clip: THREE.AnimationClip) {
  for (const t of clip.tracks) {
    if (!/(hips|pelvis|root)\.position$/i.test(t.name)) continue;
    const v = t.values;
    let up = 1;
    for (const a of [0, 2]) if (Math.abs(v[a]) > Math.abs(v[up])) up = a;
    const pinned = [0, 1, 2].filter((a) => a !== up);
    const first = pinned.map((a) => v[a]);
    for (let i = 0; i < v.length; i += 3) pinned.forEach((a, k) => (v[i + a] = first[k]));
  }
}

/** who keeps their own bone places and soft hands: the townswoman (her own proportions, cast.py), the merchants and the ulama */
const OWN_FRAME: Partial<Record<Role, boolean>> = { perempuan: true, cina: true, gujerat: true, ulama: true };

/** how much of a clip's finger curl her hands keep: the library's hands are mostly fists */
const CURL = 0.35;

/**
 * A clip as a body with its own proportions plays it: only the pelvis and root keep their places (every other bone
 * keeps the body's own), and the fingers curl only part of the way from the body's rest, so her hands stay soft.
 */
export function ownProportions(clip: THREE.AnimationClip, body: THREE.Object3D) {
  clip.tracks = clip.tracks.filter((t) => /(hips|pelvis|root)\./i.test(t.name) || !/\.(position|scale)$/.test(t.name));
  const q = new THREE.Quaternion();
  for (const t of clip.tracks) {
    const finger = /^((?:thumb|index|middle|ring|pinky)_\d\w*)\.quaternion$/i.exec(t.name);
    const bone = finger && body.getObjectByName(finger[1]);
    if (!bone) continue;
    const v = Float32Array.from(t.values);
    for (let i = 0; i < v.length; i += 4) q.copy(bone.quaternion).slerp(new THREE.Quaternion().fromArray(v, i), CURL).toArray(v, i);
    t.values = v;
  }
}

interface Loaded {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
}
type GltfLoaderLike = { loadAsync(url: string): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> };
type FbxLoaderLike = { loadAsync(url: string): Promise<THREE.Group> };
let gltfLoader: Promise<GltfLoaderLike> | null = null;
let fbxLoader: Promise<FbxLoaderLike> | null = null;
/** Load a GLB/glTF or FBX file; the loaders are only downloaded when a model exists. */
async function loadFile(url: string): Promise<Loaded> {
  if (/\.fbx$/i.test(url)) {
    fbxLoader ??= import("three/examples/jsm/loaders/FBXLoader.js").then((m) => new m.FBXLoader());
    const o = await (await fbxLoader).loadAsync(url);
    return { scene: o, animations: o.animations };
  }
  gltfLoader ??= Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]).then(([m, d]) => {
    const l = new m.GLTFLoader();
    l.setMeshoptDecoder(d.MeshoptDecoder); // the optimized .glb files use EXT_meshopt_compression
    return l;
  });
  const g = await (await gltfLoader).loadAsync(url);
  return { scene: g.scene, animations: g.animations };
}

const slotOf = (file: string) => ANIMS.find((a) => file.replace(MODEL_EXT, "").toLowerCase() === ANIM_FILES[a]);
const isLibrary = (file: string) => /^animations?\./i.test(file);

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: "no-cache" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

// Coalesce overlapping prop and character requests, but allow a later reload to see updates.
let pendingManifest: Promise<Manifest | null> | undefined;
function readManifest() {
  return pendingManifest ??= fetchJson<Manifest>(MODELS_URL + "/manifest.json").finally(() => {
    pendingManifest = undefined;
  });
}

/** Load one role's character and clips, or null when its folder has no character file. */
async function loadRole(role: Role, m: Manifest, library: (url: string) => Promise<THREE.AnimationClip[]>): Promise<RigTemplate | null> {
  const files = m.folders[role] ?? [];
  const shared = m.folders.shared ?? [];
  const dir = `${MODELS_URL}/${role}/`;
  // the character: character.<ext>, else the one model file that is neither a slot clip nor an animation library
  const models = files.filter((f) => MODEL_EXT.test(f));
  const charFile = models.find((f) => /^character\./i.test(f)) ?? models.find((f) => !slotOf(f) && !isLibrary(f));
  if (!charFile) return null;
  const char = await loadFile(dir + charFile);
  const object = char.scene;
  object.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      // skinned meshes are culled by their bind-pose bounds, which can pop them out of view mid-animation
      mesh.frustumCulled = false;
      const tint = TINT[role];
      if (tint !== undefined)
        for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          const c = (mat as THREE.MeshStandardMaterial).color;
          if (c && !/eye/i.test(mat.name)) c.multiply(new THREE.Color(tint));
        }
    }
  });
  // normalise height and stand the feet on y=0
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const h = box.max.y - box.min.y;
  if (h > 0) object.scale.multiplyScalar(HEIGHT[role] / h);
  object.updateMatrixWorld(true);
  object.position.y -= new THREE.Box3().setFromObject(object).min.y;

  const clips: RigTemplate["clips"] = {};
  // 1. an animation library (animations.glb ...) in the folder, else in shared/, matched by clip name
  const libFile = files.find((f) => isLibrary(f) && MODEL_EXT.test(f));
  const sharedLib = shared.find((f) => isLibrary(f) && MODEL_EXT.test(f));
  const libUrl = libFile ? dir + libFile : sharedLib ? `${MODELS_URL}/shared/${sharedLib}` : null;
  const lib = [...char.animations];
  if (libUrl) {
    try {
      lib.push(...await library(libUrl));
    } catch (e) {
      console.warn(`[models] could not load ${libUrl}`, e);
    }
  }
  // our own poses, beside whichever library there is
  const poses = shared.find((f) => /^poses./i.test(f) && MODEL_EXT.test(f));
  if (poses) {
    try {
      lib.push(...await library(`${MODELS_URL}/shared/${poses}`));
    } catch (e) {
      console.warn("[models] could not load the poses", e);
    }
  }
  if (lib.length) {
    type Overrides = Partial<Record<Anim, string>>;
    const overrides =
      (files.includes("clips.json") ? await fetchJson<Overrides>(dir + "clips.json") : null) ??
      (shared.includes("clips.json") ? await fetchJson<Overrides>(`${MODELS_URL}/shared/clips.json`) : null) ??
      {};
    const picked = matchClips(
      lib.map((c) => c.name),
      overrides,
    );
    for (const a of ANIMS) {
      const c = lib.find((x) => x.name === picked[a]);
      if (c) clips[a] = c.clone();
    }
    console.info(`[models] ${role}: ` + ANIMS.map((a) => `${a}=${picked[a] ?? "-"}`).join(" "));
  }
  // 2. one file per slot wins over the library
  await Promise.all(
    models
      .filter((f) => slotOf(f))
      .map(async (f) => {
        try {
          const c = (await loadFile(dir + f)).animations[0];
          if (c) clips[slotOf(f)!] = c;
        } catch (e) {
          console.warn(`[models] could not load ${dir + f}`, e);
        }
      }),
  );
  for (const [a, c] of Object.entries(clips) as [Anim, THREE.AnimationClip][]) {
    c.name = a;
    stripRootMotion(c);
    if (OWN_FRAME[role]) ownProportions(c, object);
  }
  return { role, object, clips };
}

/** Load every role in parallel. Roles without files are left out; the target borrows the guard's. */
export async function loadRigs(onRole: (done: number, total: number) => void = () => {}): Promise<Partial<Record<Role, RigTemplate>>> {
  const out: Partial<Record<Role, RigTemplate>> = {};
  const m = await readManifest();
  if (!m?.folders) return out;
  const roles: Role[] = ["pendekar", "berkuda", "perempuan", "cina", "gujerat", "ulama", "penghulu", "penunggang", "pandai", "guard", "target"];
  let done = 0;
  // Decode shared libraries once per batch. loadRole clones clips before fitting them to each body.
  const clips = new Map<string, Promise<THREE.AnimationClip[]>>();
  const library = (url: string) => {
    let pending = clips.get(url);
    if (!pending) {
      pending = loadFile(url).then(file => file.animations);
      clips.set(url, pending);
    }
    return pending;
  };
  const loaded = await Promise.all(
    roles.map((r) =>
      loadRole(r, m, library)
        .catch((e) => (console.warn(`[models] ${r} failed`, e), null))
        .finally(() => onRole(++done, roles.length)),
    ),
  );
  roles.forEach((r, i) => {
    const t = loaded[i];
    if (t) out[r] = t;
  });
  for (const r of roles) {
    const fb = ROLE_FALLBACK[r];
    if (!out[r] && fb && out[fb]) out[r] = out[fb];
  }
  return out;
}

/** One animated character instance: a skeleton-safe clone of a template plus its mixer. */
export class Rig {
  readonly object: THREE.Object3D;
  private mixer: THREE.AnimationMixer;
  private readonly clips: RigTemplate["clips"];
  private actions: Partial<Record<Anim, THREE.AnimationAction>> = {};
  private current: Anim | null = null;

  constructor(t: RigTemplate, clone: (o: THREE.Object3D) => THREE.Object3D) {
    this.object = clone(t.object);
    this.mixer = new THREE.AnimationMixer(this.object);
    this.clips = t.clips;
  }

  has(a: Anim) {
    return !!this.clips[a];
  }

  /** The clip that would play for `a` after fallbacks, or null. */
  private resolve(a: Anim): Anim | null {
    let k: Anim | undefined = a;
    while (k && !this.clips[k]) k = FALLBACK[k];
    return k ?? null;
  }

  /** Cross-fade to `a` (or its fallback). Calling it again with the same slot does nothing; `restart` replays a one-shot. */
  play(a: Anim, fade = 0.2, restart = false) {
    const k = this.resolve(a);
    if (!k || (k === this.current && !restart)) return;
    // A passer-by may only ever walk. Bind tracks on first use, not for every possible pose.
    let next = this.actions[k];
    if (!next) {
      next = this.mixer.clipAction(this.clips[k]!);
      if (ONE_SHOT.includes(k)) {
        next.setLoop(THREE.LoopOnce, 1);
        next.clampWhenFinished = true;
      }
      this.actions[k] = next;
    }
    const prev = this.current ? this.actions[this.current] : null;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (prev && prev !== next) prev.fadeOut(fade);
    this.current = k;
  }

  /** The slot playing now (after fallbacks). */
  get playing() {
    return this.current;
  }

  update(dt: number) {
    this.mixer.update(dt);
  }

  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.object);
  }
}

/**
 * A static prop from props/<name>.(glb|gltf|fbx), scaled so its longest side is `length` metres, centred on x/z with
 * its lowest point at y = 0, and turned so the long side runs along z. Null when the file is missing.
 */
export async function loadProp(name: string, length: number, by: "length" | "height" = "length"): Promise<THREE.Object3D | null> {
  return (await loadCreature(name, length, by))?.object ?? null;
}

/** A prop with its animation clips (e.g. the horse), fitted like loadProp. Null when the file is missing. */
export async function loadCreature(name: string, length: number, by: "length" | "height" = "length"): Promise<{ object: THREE.Object3D; clips: THREE.AnimationClip[] } | null> {
  const m = await readManifest();
  const file = m?.folders.props?.find((f) => MODEL_EXT.test(f) && f.replace(MODEL_EXT, "").toLowerCase() === name);
  if (!file) return null;
  const loaded = await loadFile(`${MODELS_URL}/props/${file}`);
  return { object: fitModel(loaded.scene, length, by), clips: loaded.animations };
}

/** A skinned prop from props/ just as it was built (our own horse): not refitted, so its bones stay where they are. */
export async function loadBuilt(name: string): Promise<THREE.Object3D | null> {
  const m = await readManifest();
  const file = m?.folders.props?.find((f) => MODEL_EXT.test(f) && f.replace(MODEL_EXT, "").toLowerCase() === name);
  return file ? (await loadFile(`${MODELS_URL}/props/${file}`)).scene : null;
}

/** Scale so the long side (along z) or the height is `length`; plants keep their own facing. */
function fitModel(obj: THREE.Object3D, length: number, by: "length" | "height"): THREE.Object3D {
  const wrap = new THREE.Group();
  wrap.add(obj);
  let box = new THREE.Box3().setFromObject(obj);
  let size = box.getSize(new THREE.Vector3());
  if (by === "length" && size.x > size.z) {
    obj.rotation.y = Math.PI / 2;
    obj.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(obj);
    size = box.getSize(new THREE.Vector3());
  }
  const s = length / Math.max(by === "height" ? size.y : size.z, 1e-6);
  wrap.scale.setScalar(s);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(-c.x, -box.min.y, -c.z).add(obj.position);
  obj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = o.receiveShadow = true;
      // skinned meshes are culled by their bind pose, which can pop out of view while animating
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.frustumCulled = false;
    }
  });
  return wrap;
}
