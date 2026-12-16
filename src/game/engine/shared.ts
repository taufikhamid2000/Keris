// Tunables, the shapes of guards, horses and boats, and small builders shared by the systems.
import * as THREE from "three";
import { instanced } from "../level";
import { type GuardDef, type Placed } from "../levels";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { buildHorse, type HorseRig } from "../horse";
import { saddled, type Saddled } from "../riding";
import { dressed, dressHeadman, isCast } from "../cloth";
import { floorUnder } from "../body";
import type { Boxes } from "../boxIndex";
import type { Stamina } from "../stamina";
import { Rig, type Anim, type RigTemplate } from "../models";
import { World } from "../world";
import { type Brain, type GuardState, type Vec2 } from "../logic";
import { PathAgent, type ClimbLink } from "../nav";
import { glowing } from "../glow";

/** most handfuls of lada the belt holds (bought ones top it up past the TOOL.pepper an attempt starts with) */
export const PEPPER_MAX = 5;

/**
 * Obor (torches), on the open map at night. carry: torches each time out, max: the most on the belt; burn: seconds a
 * thrown one burns; hear: guards this near where it lands go to look; lit: within this of a burning torch (held,
 * thrown or a guard's) the player is seen as by day; see: a guard sees this far by his own torch's light;
 * lights: the point lights kept for them (made once, like the lamps).
 */
/** an obor burning on the ground (thrown, or a fallen patrol's): where, seconds of flame left, its mesh */
export interface Burning {
  x: number;
  y: number;
  z: number;
  t: number;
  mesh: THREE.Object3D;
}
export const TORCH = { carry: 2, max: 4, burn: 30, hear: 16, lit: 6, see: 9, lights: { high: 4, low: 2 }, range: 13, glow: 6, night: 0.45, thrown: 4, reach: 1.5 };

/**
 * Fishing (G, or T with no one to talk to): with a kail, from the bank, a jetty or a stopped sampan. The float lands
 * cast metres out; a bite comes after wait..wait+waitRand s and holds for bite s (strike then); big: the chance of
 * a big fish (more from the sampan); after a miss the next bite is again..again+waitRand s off.
 */
export const FISH = { cast: [2, 7] as const, wait: 4, waitRand: 10, bite: 1.3, big: 0.2, bigBoat: 0.35, again: 3 };

/** a hunted animal's body: taken (E) within reach */
export const CARCASS = { reach: 1.8, max: 6 };

/** townsfolk talking within this of the player are overheard (m) */
export const FOLK_HEAR = 7;

/** the map marker clears itself once the player is this close (m) */
export const DEST_ARRIVE = 12;

/** a living guard this close (m) brings up the fighting buttons on touch */
export const GUARDS_NEAR = 24;

/** stones and pepper per attempt, pepper reach and blind time, stone hearing range, game speed while the wheel is open */
export const TOOL = { stones: 8, pepper: 2, pepperR: 4.5, pepperBlind: 3.5, stoneHear: 14, slow: 0.25 };

/** Map reveal: ground within FOG.r metres of the player is marked explored, in FOG.cell-metre squares. */
export const FOG = { cell: 4, r: 18 };

/** pins the pause map keeps on the open map */
export const PINS = 12;

export const VIS = { range: 16, halfAngle: 0.6 };

/** on the open map, a patrolling guard this far from the player only walks his beat: no senses, no nav, no colliders */
export const FAR_AI = 90;

/** and is not drawn past this */
export const FAR_DRAW = 300;

/** the open map's walking grid: this many metres square round the player, built again once they are NAV_MOVE from its middle */
export const NAV_SPAN = 96;

export const NAV_MOVE = 20;

/** townsfolk kept round the player in town, thinning to FOLK_FEW out in the country (FOLK_TOWN metres from the middle) */
export const FOLK_MANY = 26;

export const FOLK_FEW = 6;

/** the Pasar by day */
export const FOLK_MARKET = 40;

/** out in the country, a village brings it up to this many (0.8 a house within 120 m) */
export const FOLK_VILLAGE = 18;

export const FOLK_TOWN = { x: -270, z: -140, r: 1800, fade: 1700 };

/** the open map's lamps at night: this many point lights, moved to the houses nearest the player */
export const WORLD_LAMPS = { high: 8, low: 3, reach: 70, glow: 9, range: 14 };

/** where the fireflies gather */
export const MANGROVE = new Set(["bakau", "nipah"]);

/** a house with a lamp lit in it: near one at night the guards see as well as by day */
export const LIT = new Set(["rumah_bujang", "rumah_serambi", "rumah_dapur", "rumah_besar", "teratak", "rumah_nelayan", "rumah_ulama", "kedai_cina", "kedai_kecil", "kedai_deret", "gerai", "gerai_ikan", "gerai_beras", "gerai_sirih", "gerai_rempah", "surau_serambi", "surau_kecil", "surau_sungai", "masjid", "rumah_bendahara"]);

export const FOG_DUSK = 0xc98259;

export const FOG_EAGLE = 0x4a5878;

/** the mountain mist on Gunung Ledang: pale, and closer the further north and higher you go */
export const FOG_MIST = new THREE.Color(0xb7b9b4);

export const MIST = { ramp: 22, near: 0.65, far: 0.6 };

/** the fog colour a gloomy level (a cave) fades to */
export const FOG_GLOOM = new THREE.Color(0x14110e);

/** boulder models are fitted to this height (each spot scales it) and recoloured to the mountain's grey stone */
export const ROCK = { h: 1, color: 0x8a877d };

/**
 * Swimming in rivers and pools. y is the player's feet: at the surface only the head and shoulders show above the
 * water (the ground plane hides the rest); diving takes the player fully under, unseen, for as long as breath lasts.
 */
/** the open map sees this many times further than a district map (fog and the camera's far plane) */
export const WORLD_FOG = 5;

export const SWIM = { speed: 2.2, fast: 3.4, dive: 1.9, surfaceY: -1.0, diveY: -2.3, sink: 4, breath: 8, refill: 2, gasp: 1.5, maxEntryY: 1.5, seaReach: 72, seaY: -0.25, climbRise: 5.2 };

// dusk fill levels; Mata Helang drops them for contrast
/** camera auto-recenter: wait (s), fade-in (s), follow rate (1/s), top speed (rad/s), and beyond this angle (rad) he is walking at the camera, so leave it */
export const AUTO_CAM = { delay: 1.5, ramp: 1, rate: 1.6, maxSpeed: 1.4, maxAngle: 2.4 };

/** on a horse or in a boat the camera settles behind sooner and swings faster, and follows the mount's heading */
export const AUTO_CAM_MOUNTED = { delay: 0.6, ramp: 0.6, rate: 2.4, maxSpeed: 2.2, maxAngle: Math.PI };

export const LIGHT = { hemi: 1.7, ambient: 0.55, sun: 2.4, eagleHemi: 0.85, eagleAmbient: 0.2, eagleSun: 1.5 };

// ---- combat: stealth stays the better option, but being seen is a fight you can win, not an instant loss
export const MAX_HP = 3;

/** seconds per point of health coming back (it starts after SkillMods.regenDelay seconds without a hit) */
export const REGEN_STEP = 3;

/** the first iframes seconds of a roll cannot be hit */
export const ROLL = { dur: 0.55, iframes: 0.4, speed: 7.5, cd: 0.3 };

/** a parry is live for win seconds, then cannot be repeated for cd (a successful parry resets it) */
export const PARRY = { win: 0.3, cd: 0.45 };

/** guard strike: winds up (the tell), lands, recovers; then waits cdMin..cdMin+cdRand before the next */
export const GUARD_ATK = { reach: 2.1, windup: 0.65, recover: 0.5, cdMin: 1.1, cdRand: 0.8, maxAtOnce: 2 };

export const GUARD_HP = 3;

/** a parried guard reels this long, open to a killing blow */
export const STAGGER = 1.8;

/** a hit interrupts the guard's swing, but only once per poise seconds, so mashing does not lock him */
export const FLINCH = 0.35;

export const POISE = 1.5;

/** sampan handling: cruise and Shift speeds (m/s), acceleration, drift-to-stop rate, turn rate (rad/s), reach to board */
export const BOAT = { speed: 3.2, fast: 5, accel: 2.5, drag: 1.5, turn: 1.4, board: 2.6, seatY: 0.15, modelLength: 4, modelY: -0.35 };

/**
 * The open map's sampans: how many are moored (BOAT_LAY), how a called one comes (CALL_BOAT). It looks for water
 * within `reach` m of the player; one farther off than `far` is set down `lead` m out first; it stops `stop` m from
 * the spot, gives up after `give` s, and counts as stuck after `stuck` s of hardly moving. `bank` is how far above the
 * water a bank can be and still be stepped onto from a sampan.
 */
export const BOAT_LAY = { count: 8, reach: 1400, step: 14, apart: 80, bank: 5 };
export const CALL_BOAT = { reach: 70, far: 140, lead: 40, stop: 1.2, give: 45, stuck: 3, bank: 1.4, retarget: 1.0 };

/** jungle tree model height (m) before each tree's own scale */
export const JUNGLE_TREE_H = 11;

/** horse handling: walk and gallop speeds (m/s), acceleration, braking, turn rate (rad/s), reach to mount, saddle height, body radius */
export const HORSE = { walk: 3.6, gallop: 9, accel: 5, drag: 6, turn: 2.6, mount: 2.4, saddleY: 0.7, r: 0.6, modelLength: 2.4 };

export type MountSpec = typeof HORSE;

/** a tame elephant: slow, heavy to turn, the howdah high up; at a hurry it bowls guards over (TRAMPLE) */
/** nearer than this (metres) a standing horse stays up and pricks its ears */
export const HORSE_WARY = 5;

/** where the torch is carried afoot, and how far the slung arms drop with the seat on horseback */
export const TORCH_AT = new THREE.Vector3(-0.34, 1.05, 0.32);

export const ARMS_ASTRIDE = new THREE.Vector3(0, -0.1, 0);

export const GAJAH_RIDE: MountSpec = { walk: 2.0, gallop: 4.8, accel: 1.6, drag: 2.4, turn: 1.0, mount: 3.6, saddleY: 2.95, r: 1.5, modelLength: 4.2 };

/** an elephant moving faster than speed knocks a guard within reach in front of it down for stun seconds */
export const TRAMPLE = { speed: 1.5, reach: 2.4, stun: 4, shove: 2.5 };

/**
 * Calling your horse (H, d-pad down, Panggil kuda): further than `far` it is brought round out of sight to `lead` m
 * behind the player first; it gallops in and walks the last `slow` m, stopping `stop` m off. Guards within
 * `hear` m hear the whistle. Stuck for `stuck` s (or out longer than `give` s) it is set down beside the player.
 * The button shows once it is `show` m away.
 */
export const CALL = { far: 70, lead: 35, slow: 10, stop: 3, hear: 15, stuck: 2.5, give: 40, show: 20 };

export interface Horse {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  home: { x: number; z: number; yaw: number };
  rig: HorseRig | null;
  /** a horse, or a tame elephant */
  kind: "kuda" | "gajah";
  spec: MountSpec;
  /** a horse's stamina, from the first time it is ridden (an elephant only hurries) */
  tenaga?: Stamina;
}

export interface Boat {
  group: THREE.Group;
  /** laid on the open map (not one of the level's own) */
  world?: boolean;
  /** which kind of boat (makeBoatHull); the level's own are all the plain sampan */
  kind?: BoatKind;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  home: { x: number; z: number; yaw: number };
}

// strikes, light and heavy (hold E / left click, then let go), are each blade's own: weapons.ts
export const START_KNIVES = 6;

export interface Guard {
  id: number;
  /** seconds before this guard speaks again */
  talkCd?: number;
  isTarget: boolean;
  group: THREE.Group;
  body: THREE.Mesh;
  silhouette: THREE.Mesh;
  /** the procedural figure's parts, hidden when a Mixamo model replaces them */
  figure: THREE.Object3D[];
  rig: Rig | null;
  /** the soldier's halberd, once he has his model, and his right arm's turns as the clip left them (halberd.ts) */
  halberd?: THREE.Group;
  armWas?: { bone: THREE.Object3D; q: THREE.Quaternion }[];
  /** position at the last render, to pick walk or run from the speed */
  px: number;
  pz: number;
  marker: THREE.Mesh;
  cone: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  yaw: number;
  brain: Brain;
  meter: number;
  waypoints: GuardDef["waypoints"];
  wp: number;
  wait: number;
  stun: number;
  dead: boolean;
  fall: number;
  y: number;
  vy: number;
  /** off: what the link's heights are measured from (the open map's grid is in heights above the ground) */
  climb: { t: number; dur: number; link: ClimbLink; off?: number } | null;
  agent: PathAgent;
  investigateY: number;
  lastKnownY: number;
  bodyMeter: number;
  hp: number;
  /** seconds into a strike, or null */
  atk: number | null;
  atkCd: number;
  stagger: number;
  /** reeling from a parry: open to the kuncian */
  parried?: boolean;
  flinch: number;
  lastFlinch: number;
  /** a one-shot clip to restart on the next animation frame */
  animKick: Anim | null;
  /** marker pop after a state change (feel.ts): seconds in, and whether he noticed (true) or gave up */
  pop?: { t: number; gain: boolean };
  bodyTarget: Guard | null;
  /** a patrol's torch, carried at night on the open map (null: he carries none) */
  torch?: THREE.Object3D | null;
  carried: boolean;
  discovered: boolean;
  lastKnown: Vec2 | null;
  investigate: Vec2 | null;
  noiseFlag: boolean;
  seesPlayer: boolean;
}

export const STATE_COLOR: Record<GuardState, number> = {
  patrol: 0xffffff,
  suspicious: 0xffd54a,
  alert: 0xff3b30,
  search: 0xff9a3c,
};

/** the open-world map (world.ts) while one is loaded: the ground under everything is its terrain, not y = 0 */
let TERRAIN: World | null = null;

export function setTerrain(w: World | null) {
  TERRAIN = w;
}

export const terrainAt = (x: number, z: number) => (TERRAIN?.ready ? TERRAIN.ground(x, z) : 0);

export function groundHeight(x: number, z: number, feetY: number, boxes: Boxes) {
  return floorUnder(x, z, feetY, boxes, terrainAt(x, z));
}

export function std(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });
}

export function add<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

export function shadowMesh(geo: THREE.BufferGeometry, m: THREE.Material) {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = true;
  return o;
}

export function makePendekar() {
  const g = new THREE.Group();
  const body = add(g, shadowMesh(new THREE.CylinderGeometry(0.3, 0.42, 1.25, 8), std(0x23284a)), 0, 0.85);
  add(g, shadowMesh(new THREE.CylinderGeometry(0.43, 0.43, 0.14, 8), std(0x9a2b22)), 0, 0.95);
  add(g, shadowMesh(new THREE.SphereGeometry(0.2, 10, 8), std(0xc89a72)), 0, 1.65);
  const tanjak = add(g, shadowMesh(new THREE.ConeGeometry(0.24, 0.32, 6), std(0x7a1f1a)), 0, 1.92);
  tanjak.rotation.z = 0.15;
  add(g, shadowMesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 5), std(0xd9a93a)), 0.34, 0.9).rotation.z = 0.5;
  return { group: g, body, figure: [...g.children] };
}

/**
 * The blades as held: each along its own +y from the grip at the origin (the tombak held a third of the way up its
 * shaft, so most of it and the head reach out ahead).
 */
export function makeHandBlades() {
  const group = new THREE.Group();
  const iron = std(0xb8bec4, { metalness: 0.7, roughness: 0.35 });
  const wood = std(0x5a3a1e);
  const gold = std(0xd9a93a, { metalness: 0.5, roughness: 0.4 });
  const keris = new THREE.Group();
  add(keris, shadowMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.12, 6), wood), 0, -0.02);
  add(keris, shadowMesh(new THREE.BoxGeometry(0.09, 0.025, 0.03), gold), 0, 0.05);
  // the wavy blade: luk in short tilted pieces
  for (let i = 0; i < 6; i++) {
    const seg = add(keris, shadowMesh(new THREE.BoxGeometry(0.035 - i * 0.003, 0.058, 0.006), iron), Math.sin(i * 1.6) * 0.008, 0.09 + i * 0.052);
    seg.rotation.z = Math.cos(i * 1.6) * 0.22;
  }
  const tombak = new THREE.Group();
  add(tombak, shadowMesh(new THREE.CylinderGeometry(0.022, 0.026, 2.2, 6), wood), 0, 0.35);
  add(tombak, shadowMesh(new THREE.ConeGeometry(0.045, 0.32, 4), iron), 0, 1.61);
  add(tombak, shadowMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6), gold), 0, 1.43);
  const parang = new THREE.Group();
  add(parang, shadowMesh(new THREE.CylinderGeometry(0.028, 0.03, 0.16, 6), wood), 0, -0.02);
  const blade = add(parang, shadowMesh(new THREE.BoxGeometry(0.08, 0.46, 0.01), iron), 0.02, 0.29);
  blade.rotation.z = -0.06;
  add(parang, shadowMesh(new THREE.BoxGeometry(0.1, 0.12, 0.012), iron), 0.03, 0.5);
  group.add(keris, tombak, parang);
  group.visible = false;
  return { group, keris, tombak, parang };
}

/** a rod, its line and a float, for a line in the water (placed each frame by stepFishing) */
export function makeFishingLine(): THREE.Group {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 1.6, 5), std(0x8a6a32));
  rod.name = "joran";
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe8e0d0, transparent: true, opacity: 0.7 }));
  line.name = "tali";
  line.frustumCulled = false;
  const fl = new THREE.Group();
  fl.name = "pelampung";
  add(fl, new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0xc0392b)), 0, 0.03);
  add(fl, new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), std(0xeeeeee)), 0, -0.02);
  g.add(rod, line, fl);
  return g;
}

/** a hunted animal lying on its side */
/** a hunted animal lying where it fell */
export interface Carcass {
  x: number;
  y: number;
  z: number;
  item: "kancil" | "ayam";
  mesh: THREE.Object3D;
}

export function makeCarcass(item: "kancil" | "ayam"): THREE.Group {
  const g = new THREE.Group();
  if (item === "kancil") {
    add(g, shadowMesh(new THREE.SphereGeometry(1, 8, 6).scale(0.14, 0.12, 0.26), std(0x8a5a32)), 0, 0.12);
    add(g, shadowMesh(new THREE.SphereGeometry(1, 8, 6).scale(0.06, 0.06, 0.09), std(0x7a4a2a)), 0, 0.1, 0.3);
    for (const z of [-0.15, 0.15]) add(g, shadowMesh(new THREE.CylinderGeometry(0.015, 0.012, 0.26, 4), std(0x5a3a22)), 0.16, 0.08, z).rotation.z = Math.PI / 2;
  } else {
    add(g, shadowMesh(new THREE.SphereGeometry(1, 8, 6).scale(0.12, 0.1, 0.16), std(0x9a5a2a)), 0, 0.1);
    add(g, shadowMesh(new THREE.ConeGeometry(0.03, 0.06, 4), std(0xc0281c)), 0, 0.12, 0.18);
  }
  return g;
}

/** an obor: a bamboo stick, the resin bound at its head, a flame (named "api") that flickers */
export function makeTorch(k: number): THREE.Group {
  const g = new THREE.Group();
  add(g, shadowMesh(new THREE.CylinderGeometry(0.022 * k, 0.028 * k, 0.75 * k, 6), std(0x8a6a32)), 0, 0);
  add(g, shadowMesh(new THREE.CylinderGeometry(0.045 * k, 0.04 * k, 0.14 * k, 6), std(0x3a2612)), 0, 0.4 * k);
  const fire = new THREE.Group();
  fire.name = "api";
  const flame = glowing(new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.9, depthWrite: false }));
  const core = glowing(new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.95, depthWrite: false }));
  add(fire, new THREE.Mesh(new THREE.ConeGeometry(0.09 * k, 0.3 * k, 7), flame), 0, 0.15 * k);
  add(fire, new THREE.Mesh(new THREE.ConeGeometry(0.045 * k, 0.17 * k, 6), core), 0, 0.1 * k);
  fire.position.y = 0.47 * k;
  g.add(fire);
  return g;
}

/** a rider on the road: a horse and an orang besar in the saddle, dressed by `look`; a block figure until his model is there */
export const RIDER_BAJU = [0x2d3f7a, 0x7a2a2a, 0x3f5a32, 0x8a6a2a, 0xe8e0d0, 0x5a2d5a];

export const RIDER_TENGKOLOK = [0x9a2b22, 0xd9a93a, 0x2a2a2a, 0xe8e0d0];

export function makeRiderView(look: number, t?: RigTemplate): { group: THREE.Group; rig: HorseRig; man: Rig | null; seat: Saddled | null } {
  const group = new THREE.Group();
  const rig = buildHorse();
  group.add(rig.object);
  if (t) {
    const seated = new Rig(t, cloneSkinned);
    const dress = dressHeadman(look);
    seated.object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const one = (m: THREE.Material) => (isCast(m) ? dressed(m, dress) : m);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material);
    });
    return { group, rig, man: seated, seat: saddled(seated, group) };
  }
  const man = new THREE.Group();
  const baju = std(RIDER_BAJU[look % RIDER_BAJU.length]);
  add(man, shadowMesh(new THREE.CylinderGeometry(0.24, 0.3, 0.7, 8), baju), 0, 0.42);
  add(man, shadowMesh(new THREE.SphereGeometry(0.17, 10, 8), std(0xc89a72)), 0, 0.95);
  add(man, shadowMesh(new THREE.CylinderGeometry(0.19, 0.17, 0.12, 8), std(RIDER_TENGKOLOK[(look >> 3) % RIDER_TENGKOLOK.length])), 0, 1.1);
  // legs astride
  for (const sx of [-1, 1]) {
    const leg = add(man, shadowMesh(new THREE.CylinderGeometry(0.07, 0.06, 0.7, 6), std(0x2a2620)), sx * 0.3, -0.05, 0.08);
    leg.rotation.z = sx * 0.35;
  }
  man.position.y = HORSE.saddleY + 0.75;
  group.add(man);
  return { group, rig, man: null, seat: null };
}

/** The open map's boats: the plain sampan (the model's, when it is in), a fisherman's, a ferry, a merchant's prahu */
export type BoatKind = "sampan" | "nelayan" | "tambang" | "saudagar";
export const BOAT_KINDS: readonly BoatKind[] = ["sampan", "nelayan", "tambang", "saudagar"];

const HULL_WOOD = [0x4e3420, 0x5d4128, 0x6a4a2c, 0x3f4a52, 0x7a3b2e, 0x2f4a3a];
const ATAP = 0xb99a5b;
/** a small repeatable random from a seed (so one boat is the same every time it is drawn) */
const seedRand = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * A boat of this kind, built from boxes and rounded shells (no model needed); `seed` picks the hull's colour and
 * small differences. Faces +z, sits on the water at y = 0. Sizes: a fisherman's is the smallest, a merchant's prahu
 * the longest and broadest, with a mat sail, a mast and cargo.
 */
export function makeBoatHull(kind: BoatKind, seed = 0): THREE.Group {
  const r = seedRand(seed + 1);
  const g = new THREE.Group();
  const wood = HULL_WOOD[Math.floor(r() * HULL_WOOD.length)];
  const L = kind === "nelayan" ? 1.7 : kind === "saudagar" ? 2.9 : kind === "tambang" ? 2.4 : 2.2;
  const W = kind === "saudagar" ? 0.85 : kind === "nelayan" ? 0.52 : 0.62;
  // the shell is seen from inside too (from above you look into it), with a floor of boards so it holds no water
  const hull = shadowMesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(wood, { side: THREE.DoubleSide }));
  hull.scale.set(W, 0.42, L);
  add(g, hull, 0, 0.42, 0);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 14), std(0x6e5237, { side: THREE.DoubleSide }));
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(W * 0.9, L * 0.9, 1);
  add(g, floor, 0, 0.26, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 4, 18), std(0x3d2a1a));
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(W, L, 1);
  add(g, rim, 0, 0.42, 0);
  // the bow and the stern turn up
  for (const e of [-1, 1]) {
    const tip = shadowMesh(new THREE.ConeGeometry(0.1, kind === "saudagar" ? 0.7 : 0.45, 5), std(wood));
    tip.rotation.x = e * -0.5;
    add(g, tip, 0, 0.62, e * (L - 0.05));
  }
  for (const z of kind === "saudagar" ? [-1.2, 0, 1.2] : [-0.8, 0.9]) add(g, shadowMesh(new THREE.BoxGeometry(W * 1.8, 0.06, 0.22), std(0x6e5237)), 0, 0.36, z);
  const mat = () => std(ATAP, { side: THREE.DoubleSide });
  const arch = (len: number, z: number, width: number) => {
    // a half-pipe of woven atap, open below
    const a = shadowMesh(new THREE.CylinderGeometry(width, width, len, 10, 1, true, Math.PI / 2, Math.PI), mat());
    a.rotation.x = Math.PI / 2;
    add(g, a, 0, 0.56, z);
  };
  if (kind === "sampan") {
    const paddle = shadowMesh(new THREE.BoxGeometry(0.06, 0.04, 1.9), std(0x6e5237));
    paddle.rotation.y = 0.5;
    add(g, paddle, 0.3, 0.46, 0.2);
  } else if (kind === "nelayan") {
    // a heap of net, a basket, a pole across, a few fish
    add(g, shadowMesh(new THREE.SphereGeometry(0.28, 8, 5), std(0x8a8a6a)), 0.12, 0.4, 0.75).scale.set(1.2, 0.5, 1.2);
    add(g, shadowMesh(new THREE.CylinderGeometry(0.17, 0.13, 0.22, 8), std(0x9a7a45)), -0.15, 0.5, -0.65);
    const pole = shadowMesh(new THREE.CylinderGeometry(0.015, 0.02, 2.4, 5), std(0x6e5237));
    pole.rotation.set(1.2, 0.1, 0.2);
    add(g, pole, 0.1, 0.9, 0.3);
    for (let i = 0; i < 3; i++) add(g, shadowMesh(new THREE.SphereGeometry(0.09, 6, 4), std(0xb9c4cc)), -0.12 + i * 0.1, 0.58, -0.62).scale.set(0.5, 0.4, 1.3);
  } else if (kind === "tambang") {
    arch(L * 1.0, -0.1, W * 1.05);
    add(g, shadowMesh(new THREE.BoxGeometry(W * 1.6, 0.05, 0.3), std(0x6e5237)), 0, 0.5, 0.6);
  } else {
    // a merchant's prahu: sacks and jars in the hold, a half deck of atap aft, a mast and a mat sail
    for (let i = 0; i < 5; i++) {
      const sack = shadowMesh(new THREE.SphereGeometry(0.22, 7, 5), std([0xcdb98a, 0xa8895a, 0xd9cfa8][i % 3]));
      sack.scale.set(1, 0.7, 1.2);
      add(g, sack, -0.3 + (i % 3) * 0.3, 0.55 + Math.floor(i / 3) * 0.2, 0.2 + (i % 2) * 0.5);
    }
    for (let i = 0; i < 3; i++) add(g, shadowMesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 8), std(0x8b5a3c)), 0.35 - i * 0.12, 0.55, 1.1 + i * 0.1);
    arch(1.3, -1.5, W * 0.95);
    const mast = shadowMesh(new THREE.CylinderGeometry(0.04, 0.05, 3.4, 6), std(0x5a3a1e));
    add(g, mast, 0, 2.2, 0.6);
    const sail = shadowMesh(new THREE.PlaneGeometry(1.7, 1.9, 3, 3), mat());
    sail.rotation.y = Math.PI / 2;
    add(g, sail, 0.05, 2.5, 0.6);
    add(g, shadowMesh(new THREE.BoxGeometry(0.06, 0.06, 1.8), std(0x5a3a1e)), 0.06, 3.45, 0.6).rotation.y = Math.PI / 2;
  }
  return g;
}

/** A bare sampan hull (the open map's boats, until the model is in) */
export const makeSampanHull = (seed = 0): THREE.Group => makeBoatHull("sampan", seed);

export function dropRiderView(v: ReturnType<typeof makeRiderView>) {
  v.group.removeFromParent();
  v.rig.dispose?.();
  v.man?.dispose();
}

/** The blades carried on the body: the tombak slung across the back, the parang at the hip, the sumpit on the back.
 * Kept on the player's group (not a bone), so they ride with any rig. The figure faces +z. */
export function makeArmsView() {
  const group = new THREE.Group();
  const wood = std(0x5a3a1e);
  const iron = std(0x9aa0a6, { metalness: 0.6, roughness: 0.4 });
  const tombak = new THREE.Group();
  add(tombak, shadowMesh(new THREE.CylinderGeometry(0.022, 0.026, 2.2, 6), wood));
  add(tombak, shadowMesh(new THREE.ConeGeometry(0.045, 0.32, 4), iron), 0, 1.26);
  add(tombak, shadowMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6), std(0xd9a93a)), 0, 1.08);
  tombak.position.set(0, 1.15, -0.26);
  tombak.rotation.z = 0.75;
  const parang = new THREE.Group();
  add(parang, shadowMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), wood), 0, 0.12);
  const blade = add(parang, shadowMesh(new THREE.BoxGeometry(0.075, 0.46, 0.012), iron), 0.015, -0.2);
  blade.rotation.z = 0.06;
  add(parang, shadowMesh(new THREE.BoxGeometry(0.1, 0.5, 0.03), std(0x3a2612)), 0.015, -0.21); // the sarung
  parang.position.set(0.36, 0.86, -0.05);
  parang.rotation.set(0, 0, -0.35);
  const sumpit = add(group, shadowMesh(new THREE.CylinderGeometry(0.016, 0.02, 1.8, 6), std(0x6b5a32)));
  sumpit.position.set(0.05, 1.1, -0.24);
  sumpit.rotation.z = -0.55;
  group.add(tombak, parang);
  tombak.visible = parang.visible = sumpit.visible = false;
  return { group, tombak, parang, sumpit };
}

export function makeGuardFigure(isTarget: boolean) {
  const g = new THREE.Group();
  const coat = isTarget ? 0x3a1f4d : 0x5a1d1d;
  const body = add(g, shadowMesh(new THREE.CylinderGeometry(0.34, 0.42, 1.3, 8), std(coat)), 0, 0.85);
  add(g, shadowMesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 8), std(isTarget ? 0xd9a93a : 0x1b1b1b)), 0, 0.95);
  add(g, shadowMesh(new THREE.SphereGeometry(0.2, 10, 8), std(0xe0b898)), 0, 1.68);
  add(g, shadowMesh(new THREE.TorusGeometry(0.2, 0.05, 6, 10), std(0xe8e4d8)), 0, 1.5).rotation.x = Math.PI / 2;
  // steel cap with brim
  add(g, shadowMesh(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), std(0x9aa0a6, { metalness: 0.6, roughness: 0.4 })), 0, 1.74);
  add(g, shadowMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 12), std(0x9aa0a6, { metalness: 0.6 })), 0, 1.76);
  if (isTarget) add(g, shadowMesh(new THREE.ConeGeometry(0.06, 0.5, 5), std(0xc0392b)), 0, 2.12);
  // long firearm held across the body
  const gun = add(g, shadowMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 5), std(0x2a2118)), 0.38, 1.1);
  gun.rotation.x = Math.PI / 2;
  gun.rotation.z = 0.1;
  return { group: g, body, figure: [...g.children] };
}

export function makeConeGeo(range: number, half: number) {
  const pos: number[] = [0, 0, 0];
  const n = 20;
  for (let i = 0; i <= n; i++) {
    const a = -half + (i / n) * half * 2;
    pos.push(Math.sin(a) * range, 0, Math.cos(a) * range);
  }
  const idx: number[] = [];
  for (let i = 1; i <= n; i++) idx.push(0, i, i + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

export const CAM_LOOK = new THREE.Vector3();

export const CAM_OFF = new THREE.Vector3();

export const CAM_WANT = new THREE.Vector3();

/** Every mesh of a loaded model as one InstancedMesh, at each of the spots. */
export function instanceModel(model: THREE.Object3D, list: Placed[], shadow: boolean): THREE.Group {
  const g = new THREE.Group();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    // alpha-blended leaves are drawn back to front with no depth test benefit: hundreds of overlapping leaf cards
    // cost far more than cut-out ones, which write depth and hide what is behind them
    const cutout = (x: THREE.Material) => {
      if (!x.transparent) return x;
      const c = x.clone();
      c.transparent = false;
      c.alphaTest = 0.5;
      c.depthWrite = true;
      return c;
    };
    g.add(instanced(geo, Array.isArray(m.material) ? m.material.map(cutout) : cutout(m.material), list, shadow));
  });
  return g;
}
