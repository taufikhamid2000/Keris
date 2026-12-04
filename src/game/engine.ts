import * as THREE from "three";
import { variants } from "./tx";
import { RIDERS, Riders, type Rider } from "./riders";
import { buildLevel, cullFoliage, disposeLevel, instanced, type Level } from "./level";
import { HARBOUR, LEVELS, missionText, type GuardDef, type LevelDef, type Placed } from "./levels";
import { exitAt, exitsOf, gateLabel, type ExitDef } from "./worldgraph";
import { DEFAULT_LANG, t as tr, type Lang } from "./i18n";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { buildHorse, loadHorse, type HorseRig } from "./horse";
import { saddled, type Saddled } from "./riding";
import { holdOf, makeHalberd, wield } from "./halberd";
import { KUNCI, lockSpot, stance as silatStance } from "./kunci";
import { dressed, dressHeadman, isCast } from "./cloth";
import { buildFern, buildJungleTrees } from "./trees";
import { wind } from "./plants";
import { CROUCH_H, HEAD_H, PLAYER_R, STEP_H, floorUnder, lowOverhead, pushOut } from "./body";
import { loadView, sameLoad, type LoadView } from "./loadProgress";
import { loadProp, loadRigs, MODELS_URL, Rig, type Anim, type RigTemplate, type Role } from "./models";
import { World } from "./world";
import { Crowd, CrowdView, LANE, lanesIn, seeded } from "./folk";
import { DoorView, HOMES, HOUSE_NAMES, Homes, dayPart, toWorld, type LiveDoor } from "./homes";
import { HALLS, HALL_NAMES, PRAYER, SILAT, dayNumber, isFriday, prayerAt, prayerPose, rows, share, silatOn, silatPose } from "./prayer";
import { ITEMS, SHOPS, bagRoom, buy, buyPrice, cleanWallet, compass, defaultWallet, eat, lootOf, sell, sellPrice, stash, takeLoot, load, STORE_CAP, type ItemId, type Store, type Wallet } from "./trade";
import type { Person } from "./folk";
import { roads } from "./roads";
import { PASAR, PASAR_R, pasarPlacements } from "./pasar";
import { BRIDGE, bridgeHeads, melakaGuards } from "./melaka";
import { ROUTE, RouteGrid } from "./route";
import { DAY, REST, Weather, clock, dayFraction, skyAt, wakeFrom, type SkyLook } from "./daycycle";
import { RainView } from "./rain";
import { FAUNA, Fauna, FaunaView, KINDS, PREY, gajahRig, type Animal } from "./fauna";
import {
  BODY,
  bodyReaction,
  canAirAssassinate,
  canSee,
  canSeeBody,
  isBodyHidden,
  stepBodyMeter,
  clamp,
  detectionRate,
  dist2D,
  forceAlert,
  isBehind,
  leapDuration,
  leapHeight,
  newBrain,
  noiseRadius,
  raycastBoxes,
  stepBrain,
  stepMeter,
  wrapAngle,
  yawTo,
  type Box,
  type Brain,
  type GuardState,
  type Vec2,
} from "./logic";
import { NavDebug } from "./navDebug";
import { GhaibLayer } from "./ghaibLayer";
import { advanceIntro, cameraAt, captionAt, fadeAt, isSkipKey, skipIntro, startIntro, type IntroState } from "./intro";
import type { Checkpoint } from "./save";
import { QUALITY, pixelRatioFor, type Quality } from "./touch";
import { harbourDrift, hillOrbit } from "./menuCamera";
import { BASE_MODS, type SkillMods } from "./skills";
import { amuletForLevel, amuletSpot } from "./amulets";
import { packFog, unpackFog } from "./fog";
import { FEEL, Feel, KICK, type Kick, charmPop, landDip, landTrauma, markerPopScale } from "./feel";
import { placesAt } from "./kitab";
import { BARK_PRIORITY, BARK_RANGE, barkLines, type BarkKind } from "./barks";
import { TOOLS, toolName, type ToolId } from "./tools";
import { STOPS, TRAVEL, fare, hoursFor, reached, stopById } from "./travel";
import { DART, DARTS, DARTS_MAX, WEAPONS, nextWeapon, type WeaponId } from "./weapons";
import { Chronicle, type ChronicleData } from "./chronicle";
import { Dalang, shadowOnScreen, shadowVision } from "./wayang";
import { WayangLook } from "./wayangLook";
import { Held, ctxFromHud, padCircle, padCross, padExtra, type Mode, type UseKind } from "./context";
import { DEADZONE, padCapture, padSlot, padStyle, translateKey, PAD_VIEW, type KeyBinds, type PadBinds, type PadStyle } from "./controls";
import { PAD_CIRCLE, PAD_CONFIRM, PAD_CROSS, PAD_DOWN, PAD_KEYS, PAD_TOOL, PAD_WHEEL_HOLD, PAD_LOOK_RATE, PAD_RUN, PAD_START, PAD_TAB_NEXT, PAD_TAB_PREV, PAD_UP, diffButtons, pickPad, readPad } from "./gamepad";
import { KAPITAN, round1, type GuardTuple, type KapitanWorld } from "./kapitan";
import { PathAgent, buildNav, climbDuration, inArea, isWet, pathLen, sampleClimb, type ClimbLink, type NavGrid } from "./nav";
import { PantunGates } from "./pantunGates";
import type { PantunHud } from "./pantun";
import { TIDE, floodShare, inFlood, isTidal, onMudflat, seaMudY, tideAt, tidePhase, type TideMap, type TideReading, type TideState } from "./tide";
import { applyTide, seaSurface } from "./tideScene";
import { hudMsg } from "./hudMsg";

/** The chronicle keeps its own English wording for kills; the HUD toast is a dictionary key per kind. */

export type Phase = "title" | "intro" | "playing" | "paused" | "won" | "lost";
/** slain: cut down in a fight; detected: any alarm, on a mission that must stay unseen */
export type LoseReason = "slain" | "detected" | null;

/** most handfuls of lada the belt holds (bought ones top it up past the TOOL.pepper an attempt starts with) */
const PEPPER_MAX = 5;

/**
 * Obor (torches), on the open map at night. carry: torches each time out, max: the most on the belt; burn: seconds a
 * thrown one burns; hear: guards this near where it lands go to look; lit: within this of a burning torch (held,
 * thrown or a guard's) the player is seen as by day; see: a guard sees this far by his own torch's light;
 * lights: the point lights kept for them (made once, like the lamps).
 */
const TORCH = { carry: 2, max: 4, burn: 30, hear: 16, lit: 6, see: 9, lights: { high: 4, low: 2 }, range: 13, glow: 6, night: 0.45, thrown: 4 };

/**
 * Fishing (G, or T with no one to talk to): with a kail, from the bank, a jetty or a stopped sampan. The float lands
 * cast metres out; a bite comes after wait..wait+waitRand s and holds for bite s (strike then); big: the chance of
 * a big fish (more from the sampan); after a miss the next bite is again..again+waitRand s off.
 */
const FISH = { cast: [2, 7] as const, wait: 4, waitRand: 10, bite: 1.3, big: 0.2, bigBoat: 0.35, again: 3 };
/** a hunted animal's body: taken (E) within reach */
const CARCASS = { reach: 1.8, max: 6 };

/** townsfolk talking within this of the player are overheard (m) */
const FOLK_HEAR = 7;

/** the map marker clears itself once the player is this close (m) */
const DEST_ARRIVE = 12;

/** a living guard this close (m) brings up the fighting buttons on touch */
const GUARDS_NEAR = 24;

/** stones and pepper per attempt, pepper reach and blind time, stone hearing range, game speed while the wheel is open */
const TOOL = { stones: 8, pepper: 2, pepperR: 4.5, pepperBlind: 3.5, stoneHear: 14, slow: 0.25 };

/** what can be said to someone (hold T / d-pad up / Cakap) */
export type ChatOpt = "greet" | "taunt" | "way" | "news" | "trade" | "bye";
export interface ChatHud {
  /** who is being spoken to, and what they said last (HUD messages, shown one after another) */
  who: string;
  line: string[];
  opts: ChatOpt[];
  sel: number;
  panel:
    | null
    | { kind: "trade"; shop: string; greeted: boolean; pitis: number; sells: { id: ItemId; price: number; ok: boolean }[]; buys: { id: ItemId; price: number; n: number }[] }
    | { kind: "store"; store: Store; pitis: number; petiPitis: number; bag: Partial<Record<ItemId, number>>; held: Partial<Record<ItemId, number>>; bagLoad: number; heldLoad: number; heldCap: number };
}

export interface HudState {
  meter: number;
  /** talking to someone, trading, or at the peti at home: the world holds still */
  chat?: ChatHud | null;
  /** coins in the purse */
  pitis?: number;
  /** the open map is still coming in, or could not be fetched: the player is held until there is enough to walk on */
  worldLoad?: "loading" | "failed" | null;
  /** the tool in hand, how many of each are left, and the wheel (open: the highlighted tool) */
  tool: ToolId;
  ammo: Record<ToolId, number>;
  wheel: ToolId | null;
  /** the blade in hand (weapons.ts) */
  weapon: WeaponId;
  /** swimming: breath left, 0..1 (null on land) */
  breath: number | null;
  alert: GuardState | "calm";
  objective: string;
  northDeg: number;
  objDeg: number | null;
  eagle: boolean;
  /** semangat left for Mata Helang, 0..1 (ghaib.ts) */
  semangat?: number;
  crouched: boolean;
  hidden: boolean;
  knives: number;
  prompt: string;
  carrying: boolean;
  /** a body is within reach to carry */
  canCarry?: boolean;
  /** on foot, riding, in a sampan or swimming: which touch buttons make sense */
  mode?: Mode;
  /** a living guard is within GUARDS_NEAR m: the fighting buttons come up on touch */
  guardsNear?: boolean;
  /** what the situation offers right now (sleep, mount, board, take...): one touch button each */
  use?: UseKind[];
  toast: string;
  /** a guard's line the player overheard, shown as a subtitle ("" when quiet) */
  talk: string;
  /** player health, 0..maxHp (fractional while it regenerates) */
  hp: number;
  maxHp: number;
  /** an alert guard is close: show the health bar */
  combat: boolean;
  /** a guard is winding up a strike at the player: parry or roll now */
  incoming: boolean;
  /** wayang missions: the dalang's narration ("" when quiet), and how far the player's shadow is on the screen, 0..1 */
  narration?: string;
  shadow?: number;
  /** pantun passwords (pantunGates.ts): the answer dialogue, an overheard line, disguise seconds left */
  pantun?: PantunHud;
  /** pasang surut: the tide now (tide.ts) */
  tide?: TideReading;
  /** gate crossing: black overlay alpha, 0..1 (absent when no gate is being used) */
  fade?: number;
}

export interface RunStats {
  /** seconds of play in this attempt (pauses excluded) */
  time: number;
  /** guards that went fully alert */
  alerts: number;
  /** the attempt began at the mission start rather than a later checkpoint */
  fromStart: boolean;
}

export interface GameCallbacks {
  onHud: (h: HudState) => void;
  /** how far the open map and the people have loaded (null on maps without them), whenever it changes, in any phase */
  onLoad?: (v: LoadView | null) => void;
  onPhase: (p: Phase, reason: LoseReason) => void;
  /** a checkpoint was reached: at mission start, or when the target goes down */
  onCheckpoint?: (cp: Checkpoint) => void;
  /** intro cutscene view (caption, caption opacity, black fade), sent when it visibly changes */
  onIntro?: (v: IntroView) => void;
  /** the intro finished or was skipped; the caller must now call start() or showTitle() */
  onIntroEnd?: (skipped: boolean) => void;
  /** gamepad A or Start pressed on a menu screen (title, paused, won, lost) */
  onPadConfirm?: () => void;
  /** the controller was just used (a button, or a stick well off centre) */
  onPadUse?: (style: PadStyle) => void;
  /** B / Circle on a menu screen */
  onPadBack?: () => void;
  /** any gamepad button pressed on a menu screen; return true to consume it (the "press any button" splash) */
  onPadAny?: () => boolean;
  /** d-pad up (-1) or down (+1) on a menu screen */
  onPadNav?: (dir: -1 | 1) => void;
  /** LB / RB or d-pad left / right on a menu screen: previous (-1) or next (+1) tab */
  onPadTab?: (dir: -1 | 1) => void;
  /** the player picked up this mission's tangkal (amulet id) */
  onAmulet?: (id: string) => void;
  /** the explored map changed (sent when play stops: pause, win, loss), packed for the save */
  onExplored?: (level: string, packed: string) => void;
  /** the player reached a Kitab place for the first time (id from kitab.ts) */
  onKitab?: (id: string) => void;
  /** a pantun password was overheard or answered rightly (id from pantun.ts) */
  onPantun?: (id: string) => void;
  /** a gate carried the player to another map (already swapped, fresh attempt begun); react can update its level state */
  onTravel?: (def: LevelDef) => void;
  /** the purse, the bag or the peti at home changed (trade.ts), for the save */
  onWallet?: (w: Wallet) => void;
  /** a travel stop reached (travel.ts) */
  onStop?: (id: string) => void;
}

/** Where things stand, for the pause menu's map and gear tabs (read when the game pauses). */
export interface MapState {
  player: { x: number; z: number; yaw: number };
  /** the open map: the marker the player set, and the way there (route.ts) */
  dest?: { x: number; z: number } | null;
  route?: { x: number; z: number }[] | null;
  /** the open map: plain pins the player dropped (no route), its flat picture (World.mapImage), and the hour */
  pins?: { x: number; z: number }[];
  /** the player's own rumah (the peti is inside) */
  home?: { x: number; z: number } | null;
  /** free roam: no exit to draw */
  noExit?: boolean;
  /** the open map: stops reached, to travel to (travel.ts), and why travel is barred now (null: it is not) */
  travel?: { id: string; name: string; x: number; z: number; fare: number; hours: number; ok: boolean }[];
  travelBlock?: string | null;
  /** the blade in hand and the sumpit's darts */
  weapon?: WeaponId;
  darts?: number;
  mapImage?: string | null;
  day?: { f: number; clock: string; rain: boolean };
  /** the target or the item while the objective is open, null once it is done */
  objective: { x: number; z: number } | null;
  exit: { x: number; z: number };
  /** walkable gates to neighbouring maps (worldgraph.ts) */
  exits: { id: string; x: number; z: number; label: string; to: string }[];
  escape: boolean;
  guards: number;
  guardsDown: number;
  time: number;
  alerts: number;
  knives: number;
  maxKnives: number;
  stones: number;
  pepper: number;
  hp: number;
  maxHp: number;
  /** explored ground: a grid of FOG.cell-metre squares over the level bounds, 1 = seen this attempt */
  fog: { minX: number; minZ: number; cell: number; cols: number; rows: number; seen: Uint8Array };
}

/** Map reveal: ground within FOG.r metres of the player is marked explored, in FOG.cell-metre squares. */
const FOG = { cell: 4, r: 18 };
/** pins the pause map keeps on the open map */
const PINS = 12;

export interface IntroView {
  text: string;
  /** 0..1 */
  opacity: number;
  /** black overlay alpha, 0..1 */
  fade: number;
}

const VIS = { range: 16, halfAngle: 0.6 };
/** on the open map, a patrolling guard this far from the player only walks his beat: no senses, no nav, no colliders */
const FAR_AI = 90;
/** and is not drawn past this */
const FAR_DRAW = 300;
/** the open map's walking grid: this many metres square round the player, built again once they are NAV_MOVE from its middle */
const NAV_SPAN = 96;
const NAV_MOVE = 20;
/** townsfolk kept round the player in town, thinning to FOLK_FEW out in the country (FOLK_TOWN metres from the middle) */
const FOLK_MANY = 26;
const FOLK_FEW = 6;
/** the Pasar by day */
const FOLK_MARKET = 40;
/** out in the country, a village brings it up to this many (0.8 a house within 120 m) */
const FOLK_VILLAGE = 18;
const FOLK_TOWN = { x: -270, z: -140, r: 1800, fade: 1700 };
/** the open map's lamps at night: this many point lights, moved to the houses nearest the player */
const WORLD_LAMPS = { high: 8, low: 3, reach: 70, glow: 9, range: 14 };
/** where the fireflies gather */
const MANGROVE = new Set(["bakau", "nipah"]);
/** a house with a lamp lit in it: near one at night the guards see as well as by day */
const LIT = new Set(["rumah_bujang", "rumah_serambi", "teratak", "rumah_nelayan", "rumah_ulama", "kedai_cina", "kedai_kecil", "kedai_deret", "gerai", "gerai_ikan", "gerai_beras", "gerai_sirih", "gerai_rempah", "surau_serambi", "surau_kecil", "surau_sungai", "masjid", "rumah_bendahara"]);
const FOG_DUSK = 0xc98259;
const FOG_EAGLE = 0x4a5878;
/** the mountain mist on Gunung Ledang: pale, and closer the further north and higher you go */
const FOG_MIST = new THREE.Color(0xb7b9b4);
const MIST = { ramp: 22, near: 0.65, far: 0.6 };
/** the fog colour a gloomy level (a cave) fades to */
const FOG_GLOOM = new THREE.Color(0x14110e);
/** boulder models are fitted to this height (each spot scales it) and recoloured to the mountain's grey stone */
const ROCK = { h: 1, color: 0x8a877d };
/**
 * Swimming in rivers and pools. y is the player's feet: at the surface only the head and shoulders show above the
 * water (the ground plane hides the rest); diving takes the player fully under, unseen, for as long as breath lasts.
 */
/** the open map sees this many times further than a district map (fog and the camera's far plane) */
const WORLD_FOG = 5;
const SWIM = { speed: 2.2, fast: 3.4, dive: 1.9, surfaceY: -1.0, diveY: -2.3, sink: 4, breath: 8, refill: 2, gasp: 1.5, maxEntryY: 1.5, seaReach: 72, seaY: -0.25, climbRise: 5.2 };
// dusk fill levels; Mata Helang drops them for contrast
/** camera auto-recenter: wait (s), fade-in (s), follow rate (1/s), top speed (rad/s), and beyond this angle (rad) he is walking at the camera, so leave it */
const AUTO_CAM = { delay: 1.5, ramp: 1, rate: 1.6, maxSpeed: 1.4, maxAngle: 2.4 };
/** on a horse or in a boat the camera settles behind sooner and swings faster, and follows the mount's heading */
const AUTO_CAM_MOUNTED = { delay: 0.6, ramp: 0.6, rate: 2.4, maxSpeed: 2.2, maxAngle: Math.PI };
const LIGHT = { hemi: 1.7, ambient: 0.55, sun: 2.4, eagleHemi: 0.85, eagleAmbient: 0.2, eagleSun: 1.5 };
// ---- combat: stealth stays the better option, but being seen is a fight you can win, not an instant loss
const MAX_HP = 3;
/** seconds per point of health coming back (it starts after SkillMods.regenDelay seconds without a hit) */
const REGEN_STEP = 3;
/** the first iframes seconds of a roll cannot be hit */
const ROLL = { dur: 0.55, iframes: 0.4, speed: 7.5, cd: 0.3 };
/** a parry is live for win seconds, then cannot be repeated for cd (a successful parry resets it) */
const PARRY = { win: 0.3, cd: 0.45 };
/** guard strike: winds up (the tell), lands, recovers; then waits cdMin..cdMin+cdRand before the next */
const GUARD_ATK = { reach: 2.1, windup: 0.65, recover: 0.5, cdMin: 1.1, cdRand: 0.8, maxAtOnce: 2 };
const GUARD_HP = 3;
/** a parried guard reels this long, open to a killing blow */
const STAGGER = 1.8;
/** a hit interrupts the guard's swing, but only once per poise seconds, so mashing does not lock him */
const FLINCH = 0.35;
const POISE = 1.5;
/** sampan handling: cruise and Shift speeds (m/s), acceleration, drift-to-stop rate, turn rate (rad/s), reach to board */
const BOAT = { speed: 3.2, fast: 5, accel: 2.5, drag: 1.5, turn: 1.4, board: 2.6, seatY: 0.15, modelLength: 4, modelY: -0.35 };

/** jungle tree model height (m) before each tree's own scale */
const JUNGLE_TREE_H = 11;
/** horse handling: walk and gallop speeds (m/s), acceleration, braking, turn rate (rad/s), reach to mount, saddle height, body radius */
const HORSE = { walk: 3.6, gallop: 9, accel: 5, drag: 6, turn: 2.6, mount: 2.4, saddleY: 0.7, r: 0.6, modelLength: 2.4 };
type MountSpec = typeof HORSE;
/** a tame elephant: slow, heavy to turn, the howdah high up; at a hurry it bowls guards over (TRAMPLE) */
/** nearer than this (metres) a standing horse stays up and pricks its ears */
const HORSE_WARY = 5;
/** where the torch is carried afoot, and how far the slung arms drop with the seat on horseback */
const TORCH_AT = new THREE.Vector3(-0.34, 1.05, 0.32);
const ARMS_ASTRIDE = new THREE.Vector3(0, -0.1, 0);
const GAJAH_RIDE: MountSpec = { walk: 2.0, gallop: 4.8, accel: 1.6, drag: 2.4, turn: 1.0, mount: 3.6, saddleY: 2.95, r: 1.5, modelLength: 4.2 };
/** an elephant moving faster than speed knocks a guard within reach in front of it down for stun seconds */
const TRAMPLE = { speed: 1.5, reach: 2.4, stun: 4, shove: 2.5 };
/**
 * Calling your horse (H, d-pad down, Panggil kuda): further than `far` it is brought round out of sight to `lead` m
 * behind the player first; it gallops in and walks the last `slow` m, stopping `stop` m off. Guards within
 * `hear` m hear the whistle. Stuck for `stuck` s (or out longer than `give` s) it is set down beside the player.
 * The button shows once it is `show` m away.
 */
const CALL = { far: 70, lead: 35, slow: 10, stop: 3, hear: 15, stuck: 2.5, give: 40, show: 20 };

interface Horse {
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
}

interface Boat {
  group: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  home: { x: number; z: number; yaw: number };
}
// strikes, light and heavy (hold E / left click, then let go), are each blade's own: weapons.ts
const START_KNIVES = 6;

interface Guard {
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

const STATE_COLOR: Record<GuardState, number> = {
  patrol: 0xffffff,
  suspicious: 0xffd54a,
  alert: 0xff3b30,
  search: 0xff9a3c,
};

/** the open-world map (world.ts) while one is loaded: the ground under everything is its terrain, not y = 0 */
let TERRAIN: World | null = null;
const terrainAt = (x: number, z: number) => (TERRAIN?.ready ? TERRAIN.ground(x, z) : 0);

function groundHeight(x: number, z: number, feetY: number, boxes: Box[]) {
  return floorUnder(x, z, feetY, boxes, terrainAt(x, z));
}

function std(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });
}

function add<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

function shadowMesh(geo: THREE.BufferGeometry, m: THREE.Material) {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = true;
  return o;
}

function makePendekar() {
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
function makeHandBlades() {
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
function makeFishingLine(): THREE.Group {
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
function makeCarcass(item: "kancil" | "ayam"): THREE.Group {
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
function makeTorch(k: number): THREE.Group {
  const g = new THREE.Group();
  add(g, shadowMesh(new THREE.CylinderGeometry(0.022 * k, 0.028 * k, 0.75 * k, 6), std(0x8a6a32)), 0, 0);
  add(g, shadowMesh(new THREE.CylinderGeometry(0.045 * k, 0.04 * k, 0.14 * k, 6), std(0x3a2612)), 0, 0.4 * k);
  const fire = new THREE.Group();
  fire.name = "api";
  const flame = new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.9, depthWrite: false });
  const core = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.95, depthWrite: false });
  add(fire, new THREE.Mesh(new THREE.ConeGeometry(0.09 * k, 0.3 * k, 7), flame), 0, 0.15 * k);
  add(fire, new THREE.Mesh(new THREE.ConeGeometry(0.045 * k, 0.17 * k, 6), core), 0, 0.1 * k);
  fire.position.y = 0.47 * k;
  g.add(fire);
  return g;
}

/** a rider on the road: a horse and an orang besar in the saddle, dressed by `look`; a block figure until his model is there */
const RIDER_BAJU = [0x2d3f7a, 0x7a2a2a, 0x3f5a32, 0x8a6a2a, 0xe8e0d0, 0x5a2d5a];
const RIDER_TENGKOLOK = [0x9a2b22, 0xd9a93a, 0x2a2a2a, 0xe8e0d0];
function makeRiderView(look: number, t?: RigTemplate): { group: THREE.Group; rig: HorseRig; man: Rig | null; seat: Saddled | null } {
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

function dropRiderView(v: ReturnType<typeof makeRiderView>) {
  v.group.removeFromParent();
  v.rig.dispose?.();
  v.man?.dispose();
}

/** The blades carried on the body: the tombak slung across the back, the parang at the hip, the sumpit on the back.
 * Kept on the player's group (not a bone), so they ride with any rig. The figure faces +z. */
function makeArmsView() {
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

function makeGuardFigure(isTarget: boolean) {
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

function makeConeGeo(range: number, half: number) {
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

export class Game {
  phase: Phase = "title";
  private loseReason: LoseReason = null;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private level: Level;
  private nav: NavGrid;
  private navDbg: NavDebug | null = null;
  private sky: THREE.Mesh;
  private player = makePendekar();
  /** Mixamo models, once loaded (empty when public/models has none) */
  private rigs: Partial<Record<Role, RigTemplate>> = {};
  private playerRig: Rig | null = null;
  /** the player dressed for the saddle, sat astride once: shown in place of the other on horseback */
  private saddleRig: Rig | null = null;
  private saddle: Saddled | null = null;
  /** seconds left of the stab animation after a takedown */
  private stabT = 0;
  private disposed = false;
  /** the open-world map, on a level with `world` set */
  private world: World | null = null;
  /** where the world's colliders were last gathered round the player, and the world's asset count then */
  private worldAt: { x: number; z: number; v: number } | null = null;
  private worldPlaced = false;
  /** the open map's townsfolk and patrols are out (they wait for the terrain, to know where the water is) */
  private worldPeople = false;
  private crowd: Crowd | null = null;
  /** riders on the main roads (riders.ts), and their horses and figures */
  private riders: Riders | null = null;
  private riderViews = new Map<number, ReturnType<typeof makeRiderView>>();
  private crowdView: CrowdView | null = null;
  private scareT = 0;
  /** the families in the kampung houses round the player and their doors (homes.ts) */
  private homes: Homes | null = null;
  private homeView: CrowdView | null = null;
  /** at prayer in the halls round the player (prayer.ts): the people, which of them lead, and which halls they fill */
  private jemaah: Person[] = [];
  private imams = new Set<Person>();
  private jemaahView: CrowdView | null = null;
  private prayerKey = "";
  private prayerHalls = "";
  private prayerT = 0;
  /** the streets go quiet while the folk are at prayer */
  private praying = false;
  /** the gelanggang by the balairung, the pesilat and their guru, and the guru's next call */
  private silatAt: { x: number; z: number; yaw: number } | null = null;
  private silat: Person[] = [];
  private silatView: CrowdView | null = null;
  private silatT = 0;
  private guruT = 0;
  private doorView: DoorView | null = null;
  private homesAt: { x: number; z: number; v: number } | null = null;
  /** breaking a palang with the keris (held E) */
  private forcing: { door: LiveDoor; t: number; beat: number; at: Vec2 } | null = null;
  /** money, the bag and the peti at home (from the save) */
  private wallet: Wallet = defaultWallet();
  /** the conversation (or the trade, or the peti) open now */
  private chat: { who: Person | null; kind: "folk" | "shop" | "ulama" | "peti"; shop: string | null; house: number; opts: ChatOpt[]; sel: number; line: string[]; panel: "trade" | "store" | null; store?: Store } | null = null;
  /** shops greeted (a little off) and taunted (will not trade), by house, for this visit */
  private greetedShops = new Set<number>();
  private tauntedShops = new Set<number>();
  private chatN = 0;
  /** where the player's own rumah stands, once found */
  private ownHome: Vec2 | null = null;
  /** kampung houses within 120 m (counted once a second): a village brings out more people */
  private village = { n: 0, t: 0 };
  /** the open map's animals (fauna.ts) */
  private fauna: Fauna | null = null;
  private faunaView: FaunaView | null = null;
  private squawkT = 0;
  /** the open map's horses are out (once every asset is in, so they stand clear of the houses) */
  private horsesLaid = false;
  /** the open map's route planner (built the first time a marker is set), the marker, the way there, and the ride */
  private routeGrid: RouteGrid | null = null;
  /** the planner was built after every asset had loaded (before that, it is built again next time) */
  private routeFull = false;
  private dest: Vec2 | null = null;
  private pins: Vec2[] = [];
  private route: Vec2[] | null = null;
  private autoRide: { i: number; slow: number; replans: number } | null = null;
  private destBeam: THREE.Mesh | null = null;
  /** town cells (LANE.cell squares) whose lanes have been laid */
  private laneCells = new Set<number>();
  /** the open map's walking grid round the player (ground only), where it was built and when */
  private worldNav: { grid: NavGrid; x: number; z: number; v: number; t: number; boxes: Box[] } | null = null;
  private guards: Guard[] = [];
  private keys = new Set<string>();
  private raf = 0;
  private last = 0;
  private hudTimer = 0;
  private time = 0;

  // player state
  private p = { x: 0, y: 0, z: 0, vy: 0, grounded: true, yaw: 0, moving: false, running: false };
  private crouchToggle = false;
  /** in the water: diving or at the surface, breath left, and a short gasp after running out (no diving) */
  private swim: { under: boolean; breath: number; gasp: number } | null = null;
  private ripple: THREE.Mesh | null = null;
  /** a floor overhead is too low to stand under (stilt houses) */
  private lowCeiling = false;
  /** pasang surut: the tide this frame, and the state last announced */
  private tide: TideReading = tideAt(0, 0.75);
  private tideSaid: TideState | null = null;
  private camYaw = (3 * Math.PI) / 4;
  private camPitch = 0.35;
  private camPos = new THREE.Vector3();
  private climb: { t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  /** air assassination in flight: the player tracks the guard and kills him on landing */
  private leap: { t: number; dur: number; from: THREE.Vector3; guard: Guard } | null = null;
  private eagle = false;
  /** alam ghaib: semangat meter, bunian paths and the puteri's tally (ghaibLayer.ts) */
  private ghaib = new GhaibLayer(this.scene);
  /** what the learned Ilmu skills change (setSkills) */
  private mods: SkillMods = BASE_MODS;
  private knives = START_KNIVES;
  private knifeCd = 0;
  private tool: ToolId = "knife";
  private stones = TOOL.stones;
  private pepper = TOOL.pepper;
  /** sumpit darts on the belt; filled once each time out when a sumpit is owned */
  private darts = 0;
  /** torches on the belt, those thrown and burning, the player's own in hand, and the lights for them */
  private torches = TORCH.carry;
  private burning: { x: number; y: number; z: number; t: number; mesh: THREE.Object3D }[] = [];
  private heldTorch = makeTorch(0.9);
  private torchLights: THREE.PointLight[] = [];
  /** a line in the water: the float, when the next bite comes (s), and a bite on now (s left to strike) */
  private fishing: { at: THREE.Vector3; t: number; next: number; bite: number; rig: THREE.Group } | null = null;
  /** hunted animals lying where they fell, to take */
  private carcasses: { x: number; y: number; z: number; item: "kancil" | "ayam"; mesh: THREE.Object3D }[] = [];
  /** travel stops reached, and when next to look for new ones */
  private stops: string[] = [];
  private stopT = 0;
  private dartsFilled = false;
  /** the blades carried on the body (shown per the blade in hand) */
  private armsView = makeArmsView();
  /** the blade drawn in the right hand while fighting (placed at the hand each frame, aimed by the strike) */
  private hand = makeHandBlades();
  private handBone: THREE.Object3D | null = null;
  private handBoneOf: Rig | null = null;
  /** seconds the blade stays drawn after the last fighting */
  private drawnT = 0;
  /** tool wheel held open: the stick / mouse offset that picks a slot, and the slot it points at */
  private wheel: { x: number; y: number; sel: ToolId } | null = null;
  /** pepper cloud: seconds since thrown */
  private puff: { t: number; mesh: THREE.Mesh } | null = null;
  private hp = MAX_HP;
  private hurtT = 99;
  private hurtAnimT = 0;
  private roll: { t: number; dx: number; dz: number } | null = null;
  /** a kuncian being made: the guard held, how long so far, and where he is drawn from and to */
  private kuncian: { g: Guard; t: number; from: Vec2; to: Vec2 } | null = null;
  private rollCd = 0;
  private parryT = 0;
  private parryCd = 0;
  private swing: { t: number; hit: boolean; heavy: boolean } | null = null;
  /** seconds E / left click has been held toward a strike, or null when not readying one */
  private charge: number | null = null;
  private lastGuardSwing = -9;
  private moveDir = { x: 0, z: 1 };
  private playerKick: Anim | null = null;
  private lampTimer = 0;
  /** the open map's hour and weather (daycycle.ts): seconds since it was laid, the showers, and this frame's look */
  private dayT = 0;
  private weather = new Weather();
  private skyLook: SkyLook | null = null;
  private rain: RainView | null = null;
  private worldLamps: THREE.PointLight[] = [];
  /** the guards' sight and hearing this frame, as shares of a clear day's (dark and rain cut them) */
  private sightMul = 1;
  private hearMul = 1;
  private nightSaid: boolean | null = null;
  private rainSaid = false;
  private sunDisc!: THREE.Mesh;
  /** resting (Z): sitting out with time running fast, or asleep under a roof (t: seconds since lying down) */
  private rest: { sleep: boolean; t: number; slept: boolean; heal: number } | null = null;
  private boats: Boat[] = [];
  /** the sampan the player sits in, or null on foot */
  private boat: Boat | null = null;
  private boatModel: THREE.Object3D | null = null;
  private plantModels: { trees: THREE.Object3D[]; fern: THREE.Object3D | null } | null = null;
  private rockModels: THREE.Object3D[] = [];
  private horses: Horse[] = [];
  /** the horse last ridden (at first the one by the start): the one that comes when called */
  private myHorse: Horse | null = null;
  private called: { h: Horse; t: number; still: number } | null = null;
  /** the horse the player rides, or null */
  private horse: Horse | null = null;
  /** jetties and other decks a boat cannot pass (bridges and planks span the river and it slips under them) */
  private boatBlockers: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  /** main: the level's objective (kill or steal) is still to do */
  private objective: "main" | "escape" = "main";
  /** steal objectives: the item's mesh, and whether it has been taken */
  private loot: THREE.Group | null = null;
  private taken = false;
  /** this mission's hidden tangkal: its mesh and spot, and whether the player already has it (setAmuletFound) */
  private charm: { group: THREE.Group; x: number; z: number; id: string; name: string } | null = null;
  /** explored squares for the pause map; cleared on a fresh attempt, kept across a checkpoint retry */
  private fog: { cols: number; rows: number; seen: Uint8Array; at: number } = { cols: 0, rows: 0, seen: new Uint8Array(0), at: -1 };
  /** the saved explored map for this level (packed), laid under each fresh attempt */
  private fogSaved: string | null = null;
  private fogDirty = false;
  /** gate travel: seconds stood in a gate, the gate, a swap queued for the end of the frame, arrival grace, fade-in after the swap */
  private gateDwell = 0;
  private gateNow: ExitDef | null = null;
  private lang: Lang = DEFAULT_LANG;
  private pendingTravel: ExitDef | null = null;
  private gateCd = 0;
  private gateFade = 0;
  /** Kitab places already written (from the save), so each is announced once */
  private kitab = new Set<string>();
  private kitabT = 0;
  /** gate sentries and their pantun passwords */
  private pantun = new PantunGates({ toast: (t) => this.toast(t), learn: (id) => this.cb.onPantun?.(id) });
  /** the overheard subtitle, its time left and priority; idle chatter waits idleT between lines */
  private talk = { text: "", t: 0, pri: -1 };
  private idleT = 6;
  private lastLine = "";
  /** a townsfolk talk being overheard: the pair, its lines and which is spoken now */
  private overheard: { a: Person; b: Person; lines: string[]; i: number } | null = null;
  private lastTalk = -1;
  private charmFound = false;
  /** set when an alarm is raised on an undetected mission; the mission ends after this frame's guards */
  private detected = false;
  private hidden = false;
  private carrying: Guard | null = null;
  private hemi!: THREE.HemisphereLight;
  private ambient!: THREE.AmbientLight;
  private sun!: THREE.DirectionalLight;
  private toastText = "";
  private toastT = 0;
  private lockedOnce = false;
  /** touch mode never takes pointer lock: while it is held, setPointerCapture in the touch controls throws */
  private touch = false;
  private intro: IntroState | null = null;
  private introKey = "";
  private knifeMesh: THREE.Mesh;
  private knifeFly: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  private disposers: (() => void)[] = [];
  private touchMove = { x: 0, y: 0, run: false };
  private padMove = { x: 0, y: 0, run: false };
  private padPrev: boolean[] = [];
  /** key code each held pad button resolved to at press, so release matches */
  private padHeld = new Held();
  /** R1: when it went down, and whether it has become a tool-wheel hold */
  private padTool: { t: number; wheel: boolean } | null = null;
  private lookSens = 1;
  private invertY = false;
  private invertX = false;
  private padSens = 1;
  private deadzone = DEADZONE;
  private keyBinds: KeyBinds = {};
  private padBinds: PadBinds = {};
  /** ease the camera back behind the player while moving without touching the look controls */
  private autoCam = true;
  /** seconds since the last look input (mouse, touch drag or right stick) */
  private lookIdle = 0;
  /** camera shake, hit-stop and dip (feel.ts) */
  private feel = new Feel();
  /** seconds into the charm pickup pop, or null */
  private charmPopT: number | null = null;
  /** eased camera look height, so crouching does not snap the view */
  private camLookY: number | null = null;
  private run: RunStats = { time: 0, alerts: 0, fromStart: true };
  /** what happened this attempt, for the hikayat told at the end (chronicle.ts) */
  private chron = new Chronicle();
  readonly quality: Quality;
  private def: LevelDef;
  /** wayang kulit missions: the shadow-play look, the narrator, and the player's shadow on the screen this frame (0..1) */
  private wayangLook: WayangLook | null = null;
  private dalang = new Dalang();
  private shade = 0;
  /** the mission being played */
  get levelDef(): LevelDef {
    return this.def;
  }

  constructor(
    private container: HTMLElement,
    private cb: GameCallbacks,
    opts: { quality?: Quality; touch?: boolean; level?: LevelDef } = {},
  ) {
    this.touch = !!opts.touch;
    this.def = opts.level ?? HARBOUR;
    this.quality = opts.quality ?? "high";
    const Q = QUALITY[this.quality];
    this.renderer = new THREE.WebGLRenderer({ antialias: Q.antialias, powerPreference: "high-performance" });
    // asking after every new shader's errors makes the page wait for each one to compile
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.setPixelRatio(pixelRatioFor(this.quality, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    // PCFSoftShadowMap was removed in r182 (three falls back to PCF with a warning), so ask for PCF directly
    this.renderer.shadowMap.type = Q.basicShadows ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = "block";

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
    this.scene.fog = new THREE.Fog(FOG_DUSK, Q.fogNear, Q.fogFar);

    // sky dome
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(300, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        // colours are written as they are (sRGB): the dome is neither lit nor tone-mapped
        uniforms: {
          uHor: { value: new THREE.Vector3(0.98, 0.56, 0.32) },
          uMid: { value: new THREE.Vector3(0.62, 0.32, 0.4) },
          uTop: { value: new THREE.Vector3(0.12, 0.12, 0.3) },
          uSunDir: { value: new THREE.Vector3(0, -1, 0) },
          uSun: { value: new THREE.Vector3(0, 0, 0) },
          uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
          uNight: { value: 0 },
          uCloud: { value: 0 },
        },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: `
uniform vec3 uHor; uniform vec3 uMid; uniform vec3 uTop; uniform vec3 uSunDir; uniform vec3 uSun; uniform vec3 uMoonDir;
uniform float uNight; uniform float uCloud;
varying vec3 vP;
float h31(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 d = normalize(vP);
  float h = d.y;
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
  c = mix(c, uTop, smoothstep(0.18, 0.75, h));
  float s = max(dot(d, uSunDir), 0.0);
  c += uSun * (pow(s, 900.0) * 5.0 + pow(s, 10.0) * 0.3) * (1.0 - 0.85 * uCloud) * smoothstep(-0.1, 0.02, uSunDir.y);
  float m = max(dot(d, uMoonDir), 0.0);
  c += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99955, 0.9997, m) * 0.9 + pow(m, 40.0) * 0.08) * uNight * (1.0 - 0.8 * uCloud);
  float st = step(0.9972, h31(floor(d * 260.0))) * smoothstep(0.03, 0.3, h);
  c += vec3(st) * uNight * (1.0 - uCloud) * 0.85;
  gl_FragColor = vec4(c, 1.0);
}`,
      }),
    );
    this.scene.add(this.sky);

    // lights: warm low sun + cool fill
    this.hemi = new THREE.HemisphereLight(0xffd2a6, 0x6a5878, LIGHT.hemi);
    this.scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0x9a86a8, LIGHT.ambient);
    this.scene.add(this.ambient);
    const sun = new THREE.DirectionalLight(0xffa860, LIGHT.sun);
    this.sun = sun;
    sun.position.set(-40, 24, 30);
    this.scene.add(sun.target);
    sun.castShadow = true;
    sun.shadow.mapSize.set(Q.shadowMapSize, Q.shadowMapSize);
    const sc = sun.shadow.camera;
    sc.left = -48;
    sc.right = 48;
    sc.top = 48;
    sc.bottom = -48;
    sc.near = 1;
    sc.far = 140;
    sun.shadow.bias = -0.0006;
    this.scene.add(sun);
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }));
    sunDisc.position.set(-180, 26, 140);
    this.scene.add(sunDisc);
    this.sunDisc = sunDisc;

    this.level = buildLevel(this.levelDef, { lampLights: Q.lampLights });
    this.attachWorld();
    this.loot = this.buildLoot();
    this.charm = this.buildCharm();
    this.pantun.build(this.level.root);
    this.takeBoats();
    this.takeHorses();
    this.nav = buildNav(this.level.colliders, this.navBounds());
    this.scene.add(this.level.root);
    this.scene.add(this.player.group);
    this.player.group.add(this.armsView.group);
    this.scene.add(this.hand.group);
    this.heldTorch.position.copy(TORCH_AT);
    this.heldTorch.rotation.x = 0.35;
    this.heldTorch.visible = false;
    this.player.group.add(this.heldTorch);
    this.showArms();
    loadRigs((done, total) => (this.rigsIn = [done, total]))
      .finally(() => (this.rigsDone = true))
      .then((r) => {
        if (this.disposed) return;
        this.rigs = r;
        this.attachRigs();
      })
      .catch((e) => console.warn("[models] loading failed, keeping the built-in figures", e));
    loadHorse()
      .finally(() => (this.horseDone = true))
      .then((ok) => {
        if (this.disposed || !ok) return;
        for (const h of this.horses) if (h.kind === "kuda") this.dressHorse(h);
        // riders already on the road are made again on the new horse
        for (const v of this.riderViews.values()) dropRiderView(v);
        this.riderViews.clear();
      })
      .catch((e) => console.warn("[models] no horse model, keeping the block horse", e));
    // the Quaternius CC0 boat (props/sampan.glb) replaces the built-in sampan mesh when it is there
    loadProp("sampan", BOAT.modelLength)
      .then((m) => {
        if (this.disposed || !m) return;
        this.boatModel = m;
        for (const b of this.boats) this.dressBoat(b);
      })
      .catch((e) => console.warn("[models] boat failed, keeping the built-in sampan", e));
    // procedural jungle trees (trees.ts) and the Quaternius CC0 fern (props/fern), instanced over the level's spots
    Promise.resolve()
      .then(() => {
        if (this.disposed) return;
        this.plantModels = { trees: buildJungleTrees(JUNGLE_TREE_H), fern: buildFern(1) };
        this.dressFoliage();
      })
      .catch((e) => console.warn("[models] plants failed, keeping the built-in trees", e));
    // Quaternius CC0 boulders (props/rock_a, rock_b) for Gunung Ledang, tinted to grey granite
    Promise.all([loadProp("rock_a", ROCK.h, "height"), loadProp("rock_b", ROCK.h, "height")])
      .then((ms) => {
        if (this.disposed) return;
        this.rockModels = ms.filter((m): m is THREE.Object3D => !!m);
        for (const m of this.rockModels)
          m.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            const tint = (x: THREE.Material) => {
              const c = x.clone() as THREE.MeshStandardMaterial;
              if (c.color) c.color.setHex(ROCK.color);
              c.map = null;
              return c;
            };
            mesh.material = Array.isArray(mesh.material) ? mesh.material.map(tint) : tint(mesh.material);
          });
        this.dressFoliage();
      })
      .catch((e) => console.warn("[models] rocks failed, keeping the built-in boulders", e));

    this.knifeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 5), new THREE.MeshBasicMaterial({ color: 0xe6e6e6 }));
    this.knifeMesh.visible = false;
    this.scene.add(this.knifeMesh);
    // dev-only nav overlay (F3); never built in production
    if (process.env.NODE_ENV !== "production") {
      this.navDbg = new NavDebug(this.nav);
      this.scene.add(this.navDbg.group);
    }

    this.level.guards.forEach((def, i) => this.guards.push(this.makeGuard(def.waypoints, !!def.isTarget, i)));
    this.wayangLook = new WayangLook(this.scene, this.renderer, this.sky, this.quality === "low");
    this.wayangLook.setActive(!!this.def.wayang);

    this.resetWorld();
    this.bindEvents();
    this.onResize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------------ setup

  private makeGuard(waypoints: GuardDef["waypoints"], isTarget: boolean, id: number): Guard {
    const fig = makeGuardFigure(isTarget);
    const silhouette = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.45, 1.1, 4, 8),
      new THREE.MeshBasicMaterial({
        color: isTarget ? 0xffd24a : 0xff5a4a,
        transparent: true,
        opacity: 0.85,
        depthFunc: THREE.GreaterDepth,
        depthWrite: false,
      }),
    );
    silhouette.position.y = 1.0;
    silhouette.visible = false;
    silhouette.renderOrder = 5;
    fig.group.add(silhouette);

    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }),
    );
    marker.position.y = 2.7;
    marker.renderOrder = 999;
    marker.visible = false;
    fig.group.add(marker);

    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const cone = new THREE.Mesh(makeConeGeo(VIS.range, VIS.halfAngle), coneMat);
    cone.position.y = 0.06;
    cone.visible = false;
    fig.group.add(cone);

    if (isTarget) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 40, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.18, depthWrite: false }),
      );
      beam.position.y = 20;
      fig.group.add(beam);
      beam.name = "beam";
    }

    this.scene.add(fig.group);
    const guard: Guard = {
      id,
      isTarget,
      group: fig.group,
      body: fig.body,
      figure: fig.figure,
      rig: null,
      px: waypoints[0].x,
      pz: waypoints[0].z,
      silhouette,
      marker,
      cone,
      coneMat,
      x: waypoints[0].x,
      z: waypoints[0].z,
      yaw: 0,
      brain: newBrain(),
      meter: 0,
      waypoints,
      wp: 1 % waypoints.length,
      wait: 0,
      stun: 0,
      dead: false,
      fall: 0,
      y: waypoints[0].y ?? 0,
      vy: 0,
      climb: null,
      lastKnownY: 0,
      bodyMeter: 0,
      hp: GUARD_HP,
      atk: null,
      atkCd: 0,
      stagger: 0,
      flinch: 0,
      lastFlinch: -9,
      animKick: null,
      bodyTarget: null,
      carried: false,
      discovered: false,
      lastKnown: null,
      investigate: null,
      investigateY: 0,
      agent: new PathAgent(this.nav),
      noiseFlag: false,
      seesPlayer: false,
    };
    this.attachGuardRig(guard);
    return guard;
  }

  private resetWorld(spawn?: { x: number; z: number; rotY: number }) {
    const s = spawn ?? this.level.start;
    const yaw = spawn ? spawn.rotY : (3 * Math.PI) / 4;
    this.p = { x: s.x, y: spawn ? groundHeight(s.x, s.z, 1.0, this.level.colliders) : 0, z: s.z, vy: 0, grounded: true, yaw, moving: false, running: false };
    this.camYaw = yaw;
    this.camPitch = 0.35;
    this.climb = null;
    this.leap = null;
    this.eagle = false;
    this.ghaib.reset();
    this.knives = this.maxKnives;
    this.knifeCd = 0;
    this.stones = TOOL.stones;
    this.pepper = TOOL.pepper;
    this.darts = 0;
    this.dartsFilled = false;
    this.torches = TORCH.carry;
    for (const b of this.burning) b.mesh.removeFromParent();
    this.burning = [];
    this.stopFishing();
    for (const c of this.carcasses) c.mesh.removeFromParent();
    this.carcasses = [];
    this.fillDarts();
    this.wheel = null;
    this.hp = this.maxHp;
    this.hurtT = 99;
    this.hurtAnimT = 0;
    this.roll = null;
    this.kuncian = null;
    this.rollCd = 0;
    this.parryT = 0;
    this.parryCd = 0;
    this.swing = null;
    this.charge = null;
    this.stabT = 0;
    this.objective = "main";
    this.taken = false;
    this.detected = false;
    if (this.loot) this.loot.visible = true;
    if (this.charm) this.charm.group.visible = !this.charmFound;
    this.charmPopT = null;
    this.charm?.group.scale.setScalar(1);
    this.feel.reset();
    this.camLookY = null;
    this.hidden = false;
    this.carrying = null;
    this.boat = null;
    for (const b of this.boats) Object.assign(b, { ...b.home, speed: 0 });
    this.horse = null;
    this.swim = null;
    for (const h of this.horses) Object.assign(h, { ...h.home, y: 0, speed: 0 });
    this.crouchToggle = false;
    this.rest = null;
    this.lowCeiling = false;
    this.toastText = "";
    this.pantun.reset();
    (this.level.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0;
    for (const g of this.guards) {
      g.x = g.waypoints[0].x;
      g.z = g.waypoints[0].z;
      g.y = g.waypoints[0].y ?? 0;
      g.wp = 1 % g.waypoints.length;
      g.yaw = yawTo(g, g.waypoints[g.wp]);
      g.brain = newBrain();
      g.meter = 0;
      g.stun = 0;
      g.pop = undefined;
      g.hp = GUARD_HP;
      g.atk = null;
      g.atkCd = 0;
      g.stagger = 0;
      g.flinch = 0;
      g.lastFlinch = -9;
      g.dead = false;
      g.fall = 0;
      g.wait = 0;
      g.lastKnown = null;
      g.lastKnownY = 0;
      g.investigateY = 0;
      g.agent.reset();
      g.y = 0;
      g.vy = 0;
      g.climb = null;
      g.bodyMeter = 0;
      g.bodyTarget = null;
      g.carried = false;
      g.discovered = false;
      g.investigate = null;
      g.noiseFlag = false;
      g.group.rotation.x = 0;
      g.group.visible = true;
    }
    this.syncMeshes();
  }

  private bindEvents() {
    const el = this.renderer.domElement;
    const on = <K extends keyof WindowEventMap>(t: K, fn: (e: WindowEventMap[K]) => void, target: Window = window) => {
      target.addEventListener(t, fn as EventListener);
      this.disposers.push(() => target.removeEventListener(t, fn as EventListener));
    };
    on("resize", () => this.onResize());
    on("keydown", (e) => {
      if (e.code === "F3" && this.navDbg) {
        e.preventDefault();
        this.navDbg.toggle();
        return;
      }
      if (this.phase === "intro") {
        if (isSkipKey(e.code)) {
          e.preventDefault();
          this.skipIntro();
        }
        return;
      }
      if (this.phase !== "playing") return;
      const code = translateKey(this.keyBinds, e.code);
      if ([e.code, code].some((c) => c && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(c))) e.preventDefault();
      if (e.repeat || !code) return;
      this.pressKey(code);
    });
    on("keyup", (e) => {
      const code = translateKey(this.keyBinds, e.code);
      if (code) this.releaseKey(code);
    });
    // mouse look needs the pointer captured; after an intro that ended on its own there was no click to do it
    el.addEventListener("click", () => {
      if (this.phase === "playing" && document.pointerLockElement !== el) this.lock();
    });
    on("mousedown", (e) => {
      if (this.phase !== "playing" || document.pointerLockElement !== el) return;
      if (e.button === 0) this.pressKey("Mouse0");
      if (e.button === 2) this.pressKey("Mouse2");
    });
    on("mouseup", (e) => this.keys.delete(`Mouse${e.button}`));
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    on("blur", () => {
      this.keys.clear();
      this.wheel = null;
    });
    on("mousemove", (e) => {
      if (this.phase === "playing" && document.pointerLockElement === el) this.look(e.movementX, e.movementY);
    });
    const lockChange = () => {
      if (document.pointerLockElement === el) this.lockedOnce = true;
      else if (this.lockedOnce && this.phase === "playing") this.pause();
    };
    document.addEventListener("pointerlockchange", lockChange);
    this.disposers.push(() => document.removeEventListener("pointerlockchange", lockChange));
    const vis = () => {
      if (document.hidden && this.phase === "playing") this.pause();
    };
    document.addEventListener("visibilitychange", vis);
    this.disposers.push(() => document.removeEventListener("visibilitychange", vis));
  }

  private onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ public API

  /** Play the intro cutscene. The caller reacts to onIntroEnd with start() or showTitle(). */
  playIntro(reduced = false) {
    this.resetWorld();
    this.intro = startIntro(reduced);
    this.introKey = "";
    this.setPhase("intro");
    this.stepIntro(0);
  }
  /** Skip (or finish) the intro now. Safe to call at any time and more than once. */
  skipIntro() {
    if (this.phase !== "intro" || !this.intro) return;
    this.intro = skipIntro(this.intro);
    this.finishIntro();
  }
  /** Back to the title screen (after a replayed intro). */
  showTitle() {
    this.intro = null;
    this.resetWorld();
    this.setPhase("title");
  }
  /** Test hook: jump the cutscene to time t. */
  debugIntroSeek(t: number) {
    if (this.phase === "intro" && this.intro) this.intro = { ...this.intro, t };
  }
  private finishIntro() {
    const s = this.intro;
    if (!s || !s.done) return;
    this.intro = null;
    this.cb.onIntroEnd?.(s.skipped);
  }
  private stepIntro(dt: number) {
    if (!this.intro) return;
    this.intro = advanceIntro(this.intro, dt);
    const { t, reduced } = this.intro;
    const c = cameraAt(t, reduced);
    this.camera.position.set(...c.pos);
    this.camera.lookAt(...c.look);
    const cap = captionAt(t, reduced, this.lang);
    const view: IntroView = { text: cap?.text ?? "", opacity: cap ? cap.opacity : 0, fade: fadeAt(t, reduced) };
    const key = `${view.text}|${view.opacity.toFixed(2)}|${view.fade.toFixed(2)}`;
    if (key !== this.introKey) {
      this.introKey = key;
      this.cb.onIntro?.(view);
    }
    if (this.intro.done) this.finishIntro();
  }

  /** Begin the mission, from the beginning or from the "target down" checkpoint. Guard and alert state is never restored. */
  start(from: Checkpoint = "start") {
    this.resetWorld();
    this.clearKapitan(true);
    this.run = { time: 0, alerts: 0, fromStart: from === "start" };
    this.tideSaid = null;
    if (from === "start" || this.fog.seen.length === 0) this.clearFog();
    if (from === "target") this.applyTargetCheckpoint();
    this.chron.begin(this.def.id, from, this.guards.length);
    this.dalang.begin(!!this.def.wayang, from === "target");
    this.shade = 0;
    this.cb.onCheckpoint?.(from);
    this.setPhase("playing");
    this.lock();
  }
  private applyTargetCheckpoint() {
    const o = this.def.objective;
    if (o.kind === "steal") {
      this.taken = true;
      if (this.loot) this.loot.visible = false;
      this.p.x = o.at.x;
      this.p.z = o.at.z;
      this.p.y = o.at.y;
    } else {
      const t = this.guards.find((g) => g.isTarget);
      if (!t) return;
      t.dead = true;
      this.p.x = t.x;
      this.p.z = t.z;
    }
    this.objective = "escape";
    (this.level.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0.35;
    this.syncMeshes();
  }
  /** The level's objective is done: open the escape, save the checkpoint. */
  private completeObjective() {
    this.objective = "escape";
    (this.level.exitBeam.material as THREE.MeshBasicMaterial).opacity = 0.35;
    this.toast(missionText(this.lang, this.def, "targetDown") ?? this.level.text.targetDown);
    this.chron.add({ k: "objective" });
    this.dalang.cue("checkpoint");
    this.cb.onCheckpoint?.("target");
  }
  /** A small chest with a gold band and a faint glow, for steal objectives; part of the level root so it is disposed with it. */
  private buildLoot(): THREE.Group | null {
    const o = this.def.objective;
    if (o.kind !== "steal") return null;
    const g = new THREE.Group();
    add(g, shadowMesh(new THREE.BoxGeometry(0.8, 0.45, 0.5), std(0x5a3a1e)), 0, 0.23);
    add(g, shadowMesh(new THREE.BoxGeometry(0.82, 0.08, 0.52), std(0xd9a93a, { metalness: 0.6, roughness: 0.4 })), 0, 0.32);
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.18, depthWrite: false })), 0, 0.3);
    g.position.set(o.at.x, o.at.y, o.at.z);
    this.level.root.add(g);
    return g;
  }
  /** The mission's tangkal: a small gold pendant turning above its haystack or bush, with a faint glow; part of the level root. */
  private buildCharm() {
    const a = amuletForLevel(this.def.id);
    const at = a && amuletSpot(this.def);
    if (!a || !at) return null;
    const g = new THREE.Group();
    const gold = std(0xe0b040, { metalness: 0.7, roughness: 0.35, emissive: 0x6a4a10 });
    add(g, new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), gold), 0, 0.22);
    add(g, new THREE.Mesh(new THREE.OctahedronGeometry(0.11), gold));
    add(g, new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22, depthWrite: false })));
    g.position.set(at.x, 1.7, at.z);
    g.visible = !this.charmFound;
    this.level.root.add(g);
    return { group: g, x: at.x, z: at.z, id: a.id, name: a.name };
  }
  /** Whether the player already owns this mission's tangkal (then it is not on the map). */
  setAmuletFound(found: boolean) {
    this.charmFound = found;
    if (this.charmPopT !== null && !found) this.charmPopT = null;
    // a pickup pop still playing hides the charm itself when it ends
    if (this.charm && this.charmPopT === null) this.charm.group.visible = !found;
  }
  private nearCharm() {
    const c = this.charm;
    return !!c && !this.charmFound && c.group.visible && dist2D(this.p, c) < 1.7 && this.p.y < 1.2;
  }
  /** steal objectives: the player is close enough to take the item */
  private nearLoot() {
    const o = this.def.objective;
    return o.kind === "steal" && !this.taken && dist2D(this.p, o.at) < 1.4 && Math.abs(this.p.y - o.at.y) < 1.2;
  }
  private clearFog() {
    // no map reveal on the open map (its grid would be millions of squares)
    if (this.def.world) {
      this.fog = { cols: 0, rows: 0, seen: new Uint8Array(0), at: -1 };
      return;
    }
    const b = this.def.bounds;
    const cols = Math.ceil((b.maxX - b.minX) / FOG.cell);
    const rows = Math.ceil((b.maxZ - b.minZ) / FOG.cell);
    this.fog = { cols, rows, seen: (this.fogSaved && unpackFog(this.fogSaved, cols * rows)) || new Uint8Array(cols * rows), at: -1 };
  }
  /** A guard says a line of this kind, if the player is near enough to hear and nothing louder is being said. */
  private say(g: Guard, kind: BarkKind) {
    if ((g.talkCd ?? 0) > 0 && kind !== "alert") return;
    if (dist2D(g, this.p) > BARK_RANGE[kind]) return;
    const pri = BARK_PRIORITY[kind];
    if (this.talk.t > 0 && pri < this.talk.pri) return;
    const pool = barkLines(this.def.id, kind, this.lang).filter((l) => l !== this.lastLine);
    const line = pool[Math.floor(Math.random() * pool.length)];
    if (!line) return;
    this.lastLine = line;
    this.talk = { text: line, t: 2.2 + line.length * 0.035, pri };
    g.talkCd = kind === "idle" ? 12 : 4;
  }
  /**
   * Townsfolk talking in pairs: near enough (FOLK_HEAR m) the player overhears them, line by line, each speaking in
   * turn. A guard's bark talks over them.
   */
  private overhear() {
    const o = this.overheard;
    if (o) {
      const gone = o.a.with !== o.b || dist2D(o.a, this.p) > FOLK_HEAR + 4;
      if (gone || (this.talk.t <= 0 && o.i >= o.lines.length)) {
        o.a.speaking = o.b.speaking = false;
        this.overheard = null;
        return;
      }
      if (this.talk.t > 0) return;
      const line = o.lines[o.i];
      const sp = o.i % 2 === 0;
      o.a.speaking = sp;
      o.b.speaking = !sp;
      o.i++;
      this.talk = { text: line, t: 1.8 + line.length * 0.045, pri: 0 };
      // they keep talking while there is more to say
      o.a.idle = o.b.idle = Math.max(o.a.idle, 2.5);
      return;
    }
    if (this.talk.t > 0 || !this.crowd) return;
    const pair = this.crowd.talking.find(([a, b]) => Math.min(dist2D(a, this.p), dist2D(b, this.p)) < FOLK_HEAR);
    if (!pair) return;
    const all = variants(this.lang, "folk.talk");
    if (!all.length) return;
    let k = Math.floor(Math.random() * all.length);
    if (k === this.lastTalk) k = (k + 1) % all.length;
    this.lastTalk = k;
    this.overheard = { a: pair[0], b: pair[1], lines: all[k].split(" | "), i: 0 };
  }

  /** Patrolling guards near the player grumble now and then. */
  private chatter(dt: number) {
    this.talk.t = Math.max(0, this.talk.t - dt);
    this.overhear();
    for (const g of this.guards) if (g.talkCd) g.talkCd = Math.max(0, g.talkCd - dt);
    this.idleT -= dt;
    if (this.idleT > 0 || this.talk.t > 0) return;
    this.idleT = 9 + Math.random() * 9;
    let best: Guard | null = null;
    for (const g of this.guards) {
      if (g.dead || g.stun > 0 || g.brain.state !== "patrol" || g.seesPlayer) continue;
      if (!best || dist2D(g, this.p) < dist2D(best, this.p)) best = g;
    }
    if (best) this.say(best, "idle");
  }
  setKitab(ids: readonly string[]) {
    for (const id of ids) this.kitab.add(id);
  }
  /** The language of level text, barks, captions and gate labels (kept in sync from GameClient with save.settings.lang). */
  setLang(lang: Lang) {
    this.lang = lang;
    this.hudTimer = 0;
  }
  /** Pantun already overheard (from the save): their right answers are marked at the gates. */
  setPantun(ids: readonly string[]) {
    this.pantun.setKnown(ids);
  }
  /** Answer the open pantun dialogue with option i (touch or a mouse click on the panel). */
  pantunPick(i: number) {
    if (this.phase === "playing") this.pantun.pick(i, this.p, this.guards);
  }
  /** A few times a second: any Kitab place the player is standing in for the first time gets a page. */
  private checkKitab(dt: number) {
    this.kitabT -= dt;
    if (this.kitabT > 0) return;
    this.kitabT = 0.4;
    for (const pl of placesAt(this.p.x, this.p.y, this.p.z, this.def.id)) {
      if (this.kitab.has(pl.id)) continue;
      this.kitab.add(pl.id);
      this.toast(hudMsg("play.toast.kitab", { title: pl.title }));
      this.cb.onKitab?.(pl.id);
    }
  }
  /** Linear story: gates into maps the story has not reached stay shut. Set by the UI from the save. */
  gateOpen: (levelId: string) => boolean = () => true;
  private gateLockedAt: string | null = null;
  /** The save's explored map for the current level; used from the next fresh attempt, and merged in now. */
  setExplored(packed: string | null) {
    this.fogSaved = packed;
    const { cols, rows, seen } = this.fog;
    const old = packed && cols ? unpackFog(packed, cols * rows) : null;
    if (old) for (let i = 0; i < seen.length; i++) seen[i] |= old[i];
  }
  /** Mark the squares around the player as explored (only when they step into a new square). */
  private reveal() {
    const b = this.def.bounds;
    const { cols, rows, seen } = this.fog;
    if (!cols) return;
    const cx = Math.floor((this.p.x - b.minX) / FOG.cell);
    const cz = Math.floor((this.p.z - b.minZ) / FOG.cell);
    const at = cz * cols + cx;
    if (at === this.fog.at) return;
    this.fog.at = at;
    const n = Math.ceil(FOG.r / FOG.cell);
    for (let z = Math.max(0, cz - n); z <= Math.min(rows - 1, cz + n); z++)
      for (let x = Math.max(0, cx - n); x <= Math.min(cols - 1, cx + n); x++) {
        const dx = (x + 0.5) * FOG.cell + b.minX - this.p.x;
        const dz = (z + 0.5) * FOG.cell + b.minZ - this.p.z;
        if (dx * dx + dz * dz <= FOG.r * FOG.r && !seen[z * cols + x]) {
          seen[z * cols + x] = 1;
          this.fogDirty = true;
        }
      }
  }
  /** Player, objective and run numbers for the pause menu. */
  mapState(): MapState {
    const o = this.def.objective;
    const tgt = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    return {
      player: { x: this.p.x, z: this.p.z, yaw: this.p.yaw },
      objective: tgt ? { x: tgt.x, z: tgt.z } : null,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      exits: exitsOf(this.def.id).map((e) => ({ id: e.id, x: e.at.x, z: e.at.z, label: gateLabel(this.lang, e), to: e.to })),
      escape: this.objective === "escape",
      noExit: this.def.objective.kind === "free",
      guards: this.guards.length,
      guardsDown: this.guards.filter((g) => g.dead).length,
      time: this.run.time,
      alerts: this.run.alerts,
      knives: this.knives,
      maxKnives: this.maxKnives,
      stones: this.stones,
      pepper: this.pepper,
      hp: this.hp,
      maxHp: this.maxHp,
      fog: { minX: this.def.bounds.minX, minZ: this.def.bounds.minZ, cell: FOG.cell, cols: this.fog.cols, rows: this.fog.rows, seen: this.fog.seen.slice() },
      dest: this.dest,
      route: this.route,
      weapon: this.wallet.wield,
      darts: this.darts,
      travel: this.world ? this.travelList() : undefined,
      travelBlock: this.world ? this.travelBlock() : null,
      home: this.ownHome,
      pins: this.pins.slice(),
      mapImage: this.world?.mapImage() ?? null,
      day: this.world ? { f: dayFraction(this.dayT), clock: clock(dayFraction(this.dayT)), rain: this.weather.rain > 0.2 } : undefined,
    };
  }

  /** The open map's close-up for the pause map zoomed in (World.mapDetail). */
  mapDetail(sx0: number, sy0: number, sx1: number, sy1: number, w: number, h: number, done: (url: string | null) => void) {
    if (!this.world) return done(null);
    this.world.mapDetail(sx0, sy0, sx1, sy1, w, h, done);
  }

  /** the travel stops reached (from the save) */
  setStops(ids: readonly string[]) {
    this.stops = [...ids];
  }
  private stepStops(dt: number) {
    if (!this.world) return;
    this.stopT -= dt;
    if (this.stopT > 0) return;
    this.stopT = 1;
    for (const id of reached(this.p, this.stops)) {
      this.stops.push(id);
      this.cb.onStop?.(id);
      const st = stopById(id)!;
      this.toast(hudMsg("play.toast.stopKnown", { name: st.name[this.lang === "en" ? 1 : 0] }));
    }
  }
  private travelList() {
    const w = this.wallet;
    return STOPS.filter((st) => this.stops.includes(st.id)).map((st) => {
      const fr = fare(this.p, st.at);
      return { id: st.id, name: st.name[this.lang === "en" ? 1 : 0], x: st.at.x, z: st.at.z, fare: fr, hours: hoursFor(this.p, st.at), ok: w.pitis >= fr && Math.hypot(st.at.x - this.p.x, st.at.z - this.p.z) > TRAVEL.near };
    });
  }
  /** why no one will carry the player now (a message key), or null */
  private travelBlock(): string | null {
    if (this.guards.some((g) => !g.dead && (g.brain.state === "alert" || g.brain.state === "search"))) return "map.travel.hunted";
    if (this.swim) return "map.travel.swim";
    if (this.carrying) return "map.travel.carrying";
    if (this.boat) return "map.travel.boat";
    if (this.chat || this.climb || this.leap) return "map.travel.busy";
    return null;
  }
  /**
   * From the pause map: hire a perahu tambang or a cart to a stop reached before. The fare is paid, the hours pass,
   * and the player is set down on clear ground by it, their horse (ridden or near) brought along.
   */
  fastTravel(id: string): boolean {
    const st = stopById(id);
    const w = this.world;
    if (!st || !w || !this.stops.includes(id) || this.travelBlock()) return false;
    const fr = fare(this.p, st.at);
    if (this.wallet.pitis < fr) return false;
    const at = this.clearSpot(w, st.at, 40);
    if (!at) return false;
    const hours = hoursFor(this.p, st.at);
    const rode = this.horse;
    const h = rode ?? (this.myHorse && dist2D(this.myHorse, this.p) < 30 ? this.myHorse : null);
    if (rode) {
      rode.speed = 0;
      this.horse = null;
      this.autoRide = null;
    }
    this.called = null;
    this.setW({ ...this.wallet, pitis: this.wallet.pitis - fr });
    const y = terrainAt(at.x, at.z);
    Object.assign(this.p, { x: at.x, y, z: at.z, vy: 0, grounded: true, moving: false, running: false });
    this.p.yaw = Math.atan2(st.at.x - at.x, st.at.z - at.z) || this.p.yaw;
    this.camYaw = this.p.yaw;
    if (h) {
      const hs = this.clearSpot(w, { x: at.x + Math.cos(this.p.yaw) * 3, z: at.z - Math.sin(this.p.yaw) * 3 }, 10);
      if (hs) Object.assign(h, { x: hs.x, z: hs.z, y: terrainAt(hs.x, hs.z), speed: 0, yaw: this.p.yaw });
    }
    this.dayT += (hours / 24) * DAY.length;
    if (this.dest && dist2D(this.p, this.dest) < 60) this.setDestination(null);
    else if (this.dest) this.route = this.planRoute(this.p, this.dest);
    this.stopT = 0;
    this.toast(hudMsg("play.toast.travelled", { name: st.name[this.lang === "en" ? 1 : 0], h: Math.max(1, Math.round(hours)), n: fr }));
    return true;
  }

  /** The open map: drop a pin at (x, z), or lift the one within `r` metres of it. At most PINS of them. */
  togglePin(x: number, z: number, r: number) {
    const i = this.pins.findIndex((p) => Math.hypot(p.x - x, p.z - z) < r);
    if (i >= 0) this.pins.splice(i, 1);
    else {
      this.pins.push({ x, z });
      if (this.pins.length > PINS) this.pins.shift();
    }
  }

  /**
   * The open map's marker (from the pause map): plan the way there from the player, along the roads where it pays,
   * and stand a beam of light on it. Null clears it.
   */
  setDestination(x: number | null, z = 0): boolean {
    this.autoRide = null;
    const w = this.world;
    if (x === null || !w?.ready) {
      this.dest = null;
      this.route = null;
      if (this.destBeam) this.destBeam.visible = false;
      return x === null;
    }
    this.dest = { x, z };
    this.route = this.planRoute(this.p, this.dest);
    if (!this.destBeam) {
      this.destBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 120, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.35, depthWrite: false, fog: false }),
      );
      this.scene.add(this.destBeam);
    }
    this.destBeam.visible = true;
    this.destBeam.position.set(x, terrainAt(x, z) + 60, z);
    return !!this.route;
  }

  private planRoute(from: Vec2, to: Vec2): Vec2[] | null {
    const w = this.world;
    if (!w) return null;
    if (!this.routeGrid || (!this.routeFull && w.loaded)) {
      this.routeFull = w.loaded;
      const fp = w.footprint(ROUTE.cell, ROUTE.half);
      const n = Math.ceil((2 * ROUTE.half) / ROUTE.cell);
      const heads = bridgeHeads(BRIDGE, (a, c) => w.waterLevel(a, c) === null);
      const onBridge = (x: number, z: number) => {
        if (!heads) return false;
        const [a, b] = heads;
        const ex = b.x - a.x;
        const ez = b.z - a.z;
        const k = clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1), 0, 1);
        return Math.hypot(a.x + ex * k - x, a.z + ez * k - z) < 5;
      };
      const S = ROUTE.cell / 2;
      this.routeGrid = new RouteGrid(
        {
          passable: (x, z) => {
            const i = Math.floor((x + ROUTE.half) / ROUTE.cell);
            const j = Math.floor((z + ROUTE.half) / ROUTE.cell);
            if (fp[j * n + i]) return onBridge(x, z);
            if (w.waterLevel(x, z) !== null) return onBridge(x, z);
            const g = terrainAt(x, z);
            // not up a cliff: the ground rises less than 3.5 m across the cell any way
            return Math.max(Math.abs(terrainAt(x + S, z) - g), Math.abs(terrainAt(x - S, z) - g), Math.abs(terrainAt(x, z + S) - g), Math.abs(terrainAt(x, z - S) - g)) < 1.75;
          },
        },
        roads((a, c) => w.waterLevel(a, c) === null),
      );
    }
    return this.routeGrid.plan(from, to);
  }

  /** G on a horse: ride the route to the marker, or stop. */
  private toggleAutoRide() {
    if (!this.horse) {
      if (this.dest) this.toast(hudMsg("play.toast.autoNeedHorse"));
      return;
    }
    if (this.autoRide) {
      this.autoRide = null;
      return;
    }
    if (!this.dest) {
      this.toast(hudMsg("play.toast.autoNoMark"));
      return;
    }
    this.route = this.planRoute(this.p, this.dest);
    if (!this.route) {
      this.toast(hudMsg("play.toast.autoNoWay"));
      return;
    }
    this.autoRide = { i: 1, slow: 0, replans: 0 };
    this.lookIdle = 99;
    this.toast(hudMsg("play.toast.autoOn"));
  }

  /**
   * The horse rides itself along the route: it looks a few points ahead, gallops on the straight and walks the bends,
   * and plans again from where it is if it is held up (a cart, a wall); it stops at the marker.
   */
  private autoSteer(h: Horse, dt: number): { yaw: number; speed: number } | null {
    const r = this.route;
    const a = this.autoRide!;
    if (!r || !this.dest) {
      this.autoRide = null;
      return null;
    }
    while (a.i < r.length - 1 && Math.hypot(r[a.i].x - h.x, r[a.i].z - h.z) < 7) a.i++;
    const to = r[a.i];
    const left = Math.hypot(this.dest.x - h.x, this.dest.z - h.z);
    if (a.i >= r.length - 1 && Math.hypot(to.x - h.x, to.z - h.z) < 4) {
      this.autoRide = null;
      this.toast(hudMsg(left < 15 ? "play.toast.autoArrived" : "play.toast.autoNear"));
      return null;
    }
    const yaw = Math.atan2(to.x - h.x, to.z - h.z);
    const bend = Math.abs(wrapAngle(yaw - h.yaw));
    const speed = bend > 0.7 || left < 25 ? h.spec.walk : h.spec.gallop;
    // held up: plan again from here, and give up after a few tries
    a.slow = h.speed < 0.6 ? a.slow + dt : 0;
    if (a.slow > 2.5) {
      a.slow = 0;
      a.replans++;
      this.route = a.replans > 3 ? null : this.planRoute(h, this.dest);
      a.i = 1;
      if (!this.route) {
        this.autoRide = null;
        this.toast(hudMsg("play.toast.autoStuck"));
        return null;
      }
    }
    return { yaw, speed };
  }
  // ------------------------------------------------------------------ Dua pemain: the Kapitan's hand
  // A friend plays the Kapitan from a phone (kapitanHost.ts). This game is authoritative: the host
  // checks limits, cooldowns and the rate limit (kapitan.ts); these methods only check the world.
  private kap = {
    epoch: 0,
    lanterns: [] as { x: number; z: number; obj: THREE.Group }[],
    /** guards sent somewhere keep "hearing" the spot until they reach it (hold: until the time runs out) */
    orders: new Map<Guard, { x: number; z: number; until: number; hold: boolean }>(),
    /** where a guard last saw the pendekar, in play time */
    seen: null as { x: number; z: number; t: number } | null,
  };
  /** The Kapitan's view: guards, pelita, and the pendekar only where a guard sees or last saw him. */
  kapitanSnapshot(): KapitanWorld {
    const live = this.phase === "playing" || this.phase === "paused";
    const seen = live && this.guards.some((g) => !g.dead && g.stun <= 0 && g.seesPlayer);
    if (seen) this.kap.seen = { x: this.p.x, z: this.p.z, t: this.run.time };
    const k = this.kap.seen;
    const o = this.def.objective;
    const tgt = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    const st: Record<GuardState, number> = { patrol: 0, suspicious: 1, search: 2, alert: 3 };
    return {
      epoch: this.kap.epoch,
      level: this.def.id,
      phase: this.phase,
      t: round1(this.run.time),
      guards: this.guards.map((g): GuardTuple => [
        g.id,
        round1(g.x),
        round1(g.z),
        Math.round(g.yaw * 100) / 100,
        st[g.brain.state],
        (g.dead ? 1 : 0) | (g.isTarget ? 2 : 0) | (g.stun > 0 ? 4 : 0) | (this.kap.orders.has(g) ? 8 : 0),
      ]),
      lanterns: this.kap.lanterns.map((l): [number, number] => [round1(l.x), round1(l.z)]),
      pendekar: k ? { x: round1(k.x), z: round1(k.z), seen, age: round1(this.run.time - k.t) } : null,
      objective: tgt ? { x: round1(tgt.x), z: round1(tgt.z) } : null,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      escape: this.objective === "escape",
    };
  }
  private kapInside(x: number, z: number) {
    const b = this.def.bounds;
    return Number.isFinite(x) && Number.isFinite(z) && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
  }
  /** Light a pelita at (x, z): guards spot the pendekar faster inside its glow. */
  addLantern(x: number, z: number): boolean {
    if (this.phase !== "playing" || !this.kapInside(x, z) || this.kap.lanterns.length >= KAPITAN.lanterns) return false;
    if (this.kap.lanterns.some((l) => Math.hypot(l.x - x, l.z - z) < KAPITAN.lanternGap)) return false;
    const obj = new THREE.Group();
    add(obj, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), std(0x3a2616)), 0, 1.1);
    add(obj, new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), new THREE.MeshBasicMaterial({ color: 0xffb347 })), 0, 2.35);
    add(obj, new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.25, depthWrite: false })), 0, 2.35);
    const pool = add(
      obj,
      new THREE.Mesh(
        new THREE.CircleGeometry(KAPITAN.lanternR, 28),
        new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }),
      ),
      0,
      0.06,
    );
    pool.rotation.x = -Math.PI / 2;
    obj.position.set(x, groundHeight(x, z, 99, this.level.colliders), z);
    this.scene.add(obj);
    this.kap.lanterns.push({ x, z, obj });
    if (dist2D(this.p, { x, z }) < 30) this.toast(hudMsg("play.toast.pelita"));
    return true;
  }
  /** Send guard `id` to look at (x, z), as if he heard something there. */
  sendGuard(id: number, x: number, z: number): boolean {
    const g = this.guards.find((o) => o.id === id);
    if (this.phase !== "playing" || !g || g.dead || g.carried || g.stun > 0 || g.brain.state === "alert" || !this.kapInside(x, z)) return false;
    // heard from the next frame on (stepKapitan)
    this.kap.orders.set(g, { x, z, until: this.run.time + KAPITAN.orderTime, hold: false });
    return true;
  }
  /** The kentung: every free guard turns suspicious for a while, toward where the pendekar was last seen if that is near him. Returns how many heard it. */
  soundAlarm(): number {
    if (this.phase !== "playing") return 0;
    const at = this.kap.seen;
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || g.carried || g.stun > 0 || g.brain.state === "alert") continue;
      const pt = at && dist2D(g, at) < 40 ? { x: at.x, z: at.z } : { x: g.x, z: g.z };
      this.kap.orders.set(g, { ...pt, until: this.run.time + KAPITAN.alarmHold, hold: true });
      n++;
    }
    if (n) this.toast(hudMsg("play.toast.kentung"));
    return n;
  }
  /** Runs after footsteps and thrown tools are heard: a real noise this frame (noiseFlag) wins over the Kapitan's order. */
  private stepKapitan() {
    for (const [g, o] of this.kap.orders) {
      if (g.dead || g.stun > 0 || g.noiseFlag || g.brain.state === "alert" || this.run.time > o.until || (!o.hold && dist2D(g, o) < 2)) this.kap.orders.delete(g);
      else this.hear(g, { x: o.x, z: o.z, y: 0 });
    }
  }
  /** detection multiplier: inside a pelita's glow the pendekar is spotted faster */
  private kapitanLight() {
    return this.kap.lanterns.some((l) => Math.hypot(l.x - this.p.x, l.z - this.p.z) < KAPITAN.lanternR) ? KAPITAN.lanternBoost : 1;
  }
  /** Put out the pelita and forget orders; a new attempt (newEpoch) gives the Kapitan his powers back. */
  private clearKapitan(newEpoch: boolean) {
    for (const l of this.kap.lanterns) {
      this.scene.remove(l.obj);
      l.obj.traverse((m) => {
        const mesh = m as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose?.();
      });
    }
    this.kap.lanterns = [];
    this.kap.orders.clear();
    this.kap.seen = null;
    if (newEpoch) this.kap.epoch++;
  }
  private get maxHp() {
    return MAX_HP + this.mods.maxHp;
  }
  private get maxKnives() {
    return START_KNIVES + this.mods.knives;
  }
  /** Learned Ilmu skills; mid-mission, extra health and knives are handed over at once. */
  setSkills(m: SkillMods) {
    const hp = m.maxHp - this.mods.maxHp;
    const kn = m.knives - this.mods.knives;
    this.mods = m;
    this.hp = clamp(this.hp + Math.max(0, hp), 0, this.maxHp);
    this.knives = clamp(this.knives + Math.max(0, kn), 0, this.maxKnives);
  }
  /** Play stats for the current attempt (read when it ends). */
  stats(): RunStats {
    return { ...this.run };
  }
  /** The event log of the current attempt, as plain data (hikayat.ts tells it). */
  chronicle(): ChronicleData {
    return this.chron.snapshot();
  }
  /** The win screen's wording: the mission's own, or on a wayang mission the dalang's ending for how it was played. */
  winText(): { title: string; body: string } {
    return (
      this.dalang.ending(this.run.alerts) ?? {
        title: missionText(this.lang, this.def, "winTitle") ?? this.def.win.title,
        body: missionText(this.lang, this.def, "winBody") ?? this.def.win.body,
      }
    );
  }
  /** The puteri's tally of the current attempt (read when it is won). */
  ghaibTally() {
    return this.ghaib.tally(this.run.alerts);
  }
  /** The save's cumulative restu: the bunian paths shine brighter or flicker, and semangat drains slower when blessed. */
  setRestu(restu: number) {
    this.ghaib.setRestu(restu);
  }
  /** Mouse and touch look settings: sensitivity multiplier and inverted vertical look. */
  setLookSettings(sens: number, invertY: boolean, autoCam = true) {
    this.lookSens = Number.isFinite(sens) && sens > 0 ? sens : 1;
    this.invertY = invertY;
    this.autoCam = autoCam;
  }
  /** the player's own bindings, inverted horizontal look, and the controller's look speed and dead zone */
  setControls(c: { keys: KeyBinds; pad: PadBinds; invertX: boolean; padSens: number; deadzone: number }) {
    this.keyBinds = c.keys;
    this.padBinds = c.pad;
    this.invertX = c.invertX;
    this.padSens = c.padSens;
    this.deadzone = c.deadzone;
    this.keys.clear();
  }
  /** "Kurangkan gegaran": no camera shake or dip (also on when the system asks for reduced motion) */
  setReduceShake(on: boolean) {
    this.feel.reduce = on;
  }
  resume() {
    if (this.phase === "paused") {
      this.setPhase("playing");
      this.lock();
    }
  }
  pause() {
    if (this.phase === "playing") {
      this.keys.clear();
      this.wheel = null;
      this.setTouchMove(0, 0, false);
      this.setPhase("paused");
    }
  }
  private lock() {
    if (this.touch) return;
    try {
      const r = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch {
      /* pointer lock unavailable (e.g. headless); keyboard still works */
    }
  }
  /** Key press as the keyboard handler sees it. Touch buttons call this with the same codes (KeyE, KeyQ, KeyF, KeyV, KeyC, KeyR, KeyX, Space). */
  pressKey(code: string) {
    if (this.phase !== "playing") return;
    if (this.pantun.choosing) {
      this.pantun.key(code, this.p, this.guards);
      this.hudTimer = 0;
      return;
    }
    if (this.chat) {
      this.chatKey(code);
      this.hudTimer = 0;
      return;
    }
    this.keys.add(code);
    if (code === "KeyT") this.tryTalk();
    // any other key stands a resting player up (a sleeper sleeps on)
    if (this.rest && !this.rest.sleep && code !== "KeyZ") this.rest = null;
    if (code === "KeyZ") this.tryRest();
    // both hands are full while a lock is on
    if (this.kuncian && ["KeyE", "Mouse0", "KeyR", "Mouse2", "KeyX", "KeyF", "KeyG", "KeyH", "KeyQ", "Space"].includes(code)) return;
    if (code === "KeyG") {
      if (this.horse) this.toggleAutoRide();
      else this.fishKey();
    }
    if (code === "KeyH") this.callHorse();
    if (code === "KeyB") this.switchWeapon();
    if (code === "KeyE" || code === "Mouse0") this.tryTakedown();
    if (code === "KeyR" || code === "Mouse2") this.tryParry();
    if (code === "KeyX") this.tryRoll();
    if (code === "KeyQ") this.useTool();
    if (code === "Tab") this.wheel = { x: 0, y: 0, sel: this.tool };
    if (code === "Digit1" || code === "Digit2" || code === "Digit3" || code === "Digit4" || code === "Digit5") this.pickTool(TOOLS[Number(code.slice(5)) - 1].id);
    if (code === "ToolPrev" || code === "ToolNext") {
      const i = TOOLS.findIndex((t) => t.id === this.tool);
      this.pickTool(TOOLS[(i + (code === "ToolNext" ? 1 : TOOLS.length - 1)) % TOOLS.length].id);
    }
    if (code === "KeyF") this.tryCarry();
    if (code === "KeyV") this.eagle = !this.eagle;
    if (code === "KeyC") this.crouchToggle = !this.crouchToggle;
    if (code === "Space") this.tryJumpOrClimb();
  }
  releaseKey(code: string) {
    this.keys.delete(code);
    if (code === "Tab" && this.wheel) {
      const sel = this.wheel.sel;
      this.wheel = null;
      this.pickTool(sel);
    }
  }
  private pickTool(id: ToolId) {
    if (id !== this.tool) this.toast(toolName(this.lang, id));
    this.tool = id;
    this.hudTimer = 0;
  }
  /** A level's sanctuary (a place of worship): no blade, stone or pepper is used inside it. */
  private inSanctuary() {
    const r = this.def.sanctuary;
    return !!r && Math.abs(this.p.x - r.x) < r.w / 2 && Math.abs(this.p.z - r.z) < r.d / 2;
  }
  private useTool() {
    if (this.inSanctuary()) {
      this.toast(hudMsg("play.toast.sanctuary"));
      return;
    }
    if (this.tool === "knife") this.tryThrow();
    else if (this.tool === "stone") this.throwStone();
    else if (this.tool === "sumpit") this.shootDart();
    else if (this.tool === "obor") this.throwTorch();
    else this.throwPepper();
  }
  /** Camera aim point: the first wall or roof along the view, else the ground, at most 40 m out. */
  private aimPoint(): THREE.Vector3 {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const o = this.camera.position;
    let t = 40;
    const wall = raycastBoxes({ x: o.x, y: o.y, z: o.z }, dir, this.level.colliders, t);
    if (wall !== null) t = wall;
    if (dir.y < -0.01) t = Math.min(t, o.y / -dir.y);
    return o.clone().addScaledVector(dir, t);
  }
  private throwStone() {
    if (this.stones <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.stones--;
    this.knifeCd = 0.6;
    const hit = this.aimPoint();
    this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z), to: hit };
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, hit) >= TOOL.stoneHear) continue;
      this.hear(g, { x: hit.x, z: hit.z, y: hit.y });
      n++;
    }
    this.chron.add({ k: "tool", tool: "stone", hit: n });
    this.toast(hudMsg(n ? "play.toast.stoneHit" : "play.toast.stone"));
  }
  /** An obor thrown where the camera looks: it burns there a while, lighting the ground, and the guards near come to look. */
  private throwTorch() {
    if (this.torches <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.torches--;
    this.knifeCd = 0.8;
    const hit = this.aimPoint();
    this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z), to: hit };
    const mesh = makeTorch(1);
    mesh.rotation.z = Math.PI / 2 - 0.25;
    mesh.position.set(hit.x, hit.y + 0.06, hit.z);
    this.scene.add(mesh);
    this.burning.push({ x: hit.x, y: hit.y, z: hit.z, t: TORCH.burn, mesh });
    if (this.burning.length > TORCH.thrown) this.burning.shift()!.mesh.removeFromParent();
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, hit) >= TORCH.hear) continue;
      this.hear(g, { x: hit.x, z: hit.z, y: hit.y });
      n++;
    }
    this.chron.add({ k: "tool", tool: "obor", hit: n });
    this.toast(hudMsg(n ? "play.toast.torchSeen" : "play.toast.torch"));
  }

  // ---------------------------------------------------------------- hunting

  /** a huntable animal close in front of the player (for a blow) */
  private preyAhead(reach: number): Animal | null {
    if (!this.fauna || this.mounted || this.swim) return null;
    const p = this.p;
    let best: Animal | null = null;
    for (const a of this.fauna.animals) {
      if (!PREY[a.kind] || Math.abs(a.y - p.y) > 1.2) continue;
      const d = dist2D(a, p);
      if (d > reach || Math.abs(wrapAngle(yawTo(p, a) - p.yaw)) > 1.1) continue;
      if (!best || d < dist2D(best, p)) best = a;
    }
    return best;
  }
  /** the first huntable animal along a throw or a dart (closer than tMax) */
  private preyOnRay(o: THREE.Vector3, dir: THREE.Vector3, tMax: number): { a: Animal; t: number } | null {
    if (!this.fauna) return null;
    let best: { a: Animal; t: number } | null = null;
    for (const a of this.fauna.animals) {
      if (!PREY[a.kind]) continue;
      const c = new THREE.Vector3(a.x, a.y + 0.25, a.z).sub(o);
      const t = c.dot(dir);
      if (t < 0 || t > tMax || (best && t > best.t)) continue;
      if (c.addScaledVector(dir, -t).length() < 0.55) best = { a, t };
    }
    return best;
  }
  /** a hunted animal falls where it stood, to be taken */
  private huntKill(a: Animal) {
    const item = PREY[a.kind];
    if (!item || !this.fauna?.kill(a)) return;
    const mesh = makeCarcass(item);
    mesh.position.set(a.x, a.y, a.z);
    mesh.rotation.y = a.yaw;
    this.scene.add(mesh);
    this.carcasses.push({ x: a.x, y: a.y, z: a.z, item, mesh });
    if (this.carcasses.length > CARCASS.max) this.carcasses.shift()!.mesh.removeFromParent();
    this.toast(hudMsg(`play.toast.hunt.${item}`));
  }
  private nearCarcass() {
    const p = this.p;
    return this.carcasses.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < CARCASS.reach && Math.abs(c.y - p.y) < 1.2) ?? null;
  }
  private takeCarcass(c: (typeof this.carcasses)[number]) {
    if (bagRoom(this.wallet) <= 0) {
      this.toast(hudMsg("play.toast.bagFull"));
      return;
    }
    this.setW(takeLoot(this.wallet, { pitis: 0, items: [c.item] }));
    c.mesh.removeFromParent();
    this.carcasses = this.carcasses.filter((o) => o !== c);
    this.toast(hudMsg("play.toast.took", { what: tr(this.lang, `item.${c.item}`) }));
  }

  // ---------------------------------------------------------------- fishing

  /** where a line would land from here: water cast metres ahead (or beside the sampan), or null */
  private castSpot(): THREE.Vector3 | null {
    const w = this.world;
    if (!w || !this.wallet.arms.includes("kail")) return null;
    const p = this.p;
    if (this.mounted && !this.boat) return null;
    if (this.boat ? Math.abs(this.boat.speed) > 0.6 : !p.grounded || this.swim || this.carrying || this.climb || p.moving) return null;
    if (this.hostileNear(10) || this.chat) return null;
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    for (let d = FISH.cast[0]; d <= FISH.cast[1]; d += 0.5) {
      const x = p.x + fx * d;
      const z = p.z + fz * d;
      const wl = w.swimmable(x, z) ? w.waterLevel(x, z) : null;
      if (wl !== null && wl < p.y + 0.5) return new THREE.Vector3(x, wl, z);
    }
    return null;
  }
  /** G: cast the line; with a line out, strike (on a bite) or reel in */
  private fishKey() {
    const f = this.fishing;
    if (f) {
      if (f.bite > 0) this.landFish();
      else {
        this.toast(hudMsg("play.toast.fish.early"));
        this.stopFishing();
      }
      return;
    }
    if (!this.wallet.arms.includes("kail")) {
      if (this.world && this.nearWaterAhead()) this.toast(hudMsg("play.toast.fish.noKail"));
      return;
    }
    const at = this.castSpot();
    if (!at) return;
    const rig = makeFishingLine();
    this.scene.add(rig);
    this.p.yaw = this.camYaw;
    this.fishing = { at, t: 0, next: FISH.wait + Math.random() * FISH.waitRand, bite: 0, rig };
    this.toast(hudMsg("play.toast.fish.cast"));
  }
  private nearWaterAhead() {
    const w = this.world;
    if (!w) return false;
    const p = this.p;
    for (let d = 2; d <= 6; d += 1) if (w.swimmable(p.x + Math.sin(this.camYaw) * d, p.z + Math.cos(this.camYaw) * d)) return true;
    return false;
  }
  private landFish() {
    const big = Math.random() < (this.boat ? FISH.bigBoat : FISH.big);
    const item = big ? "ikan_besar" : "ikan_segar";
    this.stopFishing();
    if (bagRoom(this.wallet) <= 0) {
      this.toast(hudMsg("play.toast.bagFull"));
      return;
    }
    this.setW(takeLoot(this.wallet, { pitis: 0, items: [item] }));
    this.toast(hudMsg(big ? "play.toast.fish.big" : "play.toast.fish.caught"));
  }
  private stopFishing() {
    this.fishing?.rig.removeFromParent();
    this.fishing = null;
  }
  /** the line out: a bite comes, holds, and gets away; moving, a fight or the sampan going on ends it */
  private stepFishing(dt: number) {
    const f = this.fishing;
    if (!f) return;
    const p = this.p;
    const moved = this.boat ? Math.abs(this.boat.speed) > 0.6 : p.moving || !p.grounded || this.swim || this.carrying;
    if (moved || this.hostileNear(10) || this.mounted !== !!this.boat || dist2D(p, f.at) > FISH.cast[1] + 2) {
      this.stopFishing();
      return;
    }
    f.t += dt;
    if (f.bite > 0) {
      f.bite -= dt;
      if (f.bite <= 0) {
        this.toast(hudMsg("play.toast.fish.away"));
        f.next = f.t + FISH.again + Math.random() * FISH.waitRand;
      }
    } else if (f.t >= f.next) {
      f.bite = FISH.bite;
      this.toast(hudMsg("play.toast.fish.bite"));
    }
    // the float bobs, and dips on a bite; the line runs from the rod's tip to it
    const fl = f.rig.getObjectByName("pelampung")!;
    const dip = f.bite > 0 ? -0.08 - 0.05 * Math.sin(f.t * 30) : 0.02 * Math.sin(f.t * 2.2);
    fl.position.set(f.at.x, f.at.y + dip, f.at.z);
    const tip = new THREE.Vector3(p.x + Math.sin(p.yaw) * 1.1 - Math.cos(p.yaw) * 0.25, p.y + 2.0, p.z + Math.cos(p.yaw) * 1.1 + Math.sin(p.yaw) * 0.25);
    const line = f.rig.getObjectByName("tali") as THREE.Line;
    const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
    pos.setXYZ(0, tip.x, tip.y, tip.z);
    pos.setXYZ(1, f.at.x, f.at.y + dip + 0.05, f.at.z);
    pos.needsUpdate = true;
    line.geometry.computeBoundingSphere();
    const rod = f.rig.getObjectByName("joran")!;
    const hand = new THREE.Vector3(p.x - Math.cos(p.yaw) * 0.3 + Math.sin(p.yaw) * 0.3, p.y + 1.05, p.z + Math.sin(p.yaw) * 0.3 + Math.cos(p.yaw) * 0.3);
    rod.position.copy(hand).lerp(tip, 0.5);
    rod.lookAt(tip);
    rod.rotateX(Math.PI / 2);
  }

  // ---------------------------------------------------------------- the prayers and the gelanggang (prayer.ts)

  /** a still figure: someone at prayer or at silat */
  private figure(x: number, y: number, z: number, yaw: number): Person {
    return { road: 0, s: 0, dir: 1, side: 0, speed: 0, x, y, z, yaw, idle: 0, fear: 0, from: null, cower: false, pace: 0, pose: "idle" };
  }

  /**
   * The prayer hours: the beduk and the azan as one begins (within earshot of a hall), the halls round the player
   * filled in rows behind the imam, standing and sitting through the rakaat together, and the streets thinned.
   */
  private stepPrayer(dt: number) {
    const w = this.world;
    if (!w || this.def.world !== "melaka") return;
    const p = this.p;
    const f = dayFraction(this.dayT);
    const day = dayNumber(this.dayT, DAY.length, DAY.start);
    const pr = prayerAt(f, isFriday(day));
    this.praying = !!pr;
    if (!pr) {
      if (this.jemaah.length) this.jemaah = [];
      this.prayerKey = this.prayerHalls = "";
      return;
    }
    const key = `${day}:${pr.id}`;
    if (key !== this.prayerKey) {
      this.prayerKey = key;
      this.prayerT = pr.k * PRAYER.last * DAY.length;
      if (pr.k < 0.1 && w.housesNear(p.x, p.z, PRAYER.hear, HALL_NAMES).length) {
        this.toast(hudMsg(`play.toast.prayer.${pr.id}`));
        if (this.talk.t <= 0) this.talk = { text: tr(this.lang, "prayer.azan"), t: 5, pri: 1 };
      }
    }
    this.prayerT += dt;
    const halls = w.housesNear(p.x, p.z, PRAYER.near, HALL_NAMES).filter((h) => share(h.asset, pr.id) > 0).slice(0, PRAYER.halls);
    const hk = halls.map((h) => h.i).join(",");
    if (hk !== this.prayerHalls) {
      this.prayerHalls = hk;
      this.jemaah = [];
      this.imams.clear();
      for (const h of halls) {
        const hall = HALLS[h.asset];
        const n = Math.min(PRAYER.most - this.jemaah.length, Math.round(hall.max * share(h.asset, pr.id)));
        const a = toWorld(h, 0, 0, 0);
        const b = toWorld(h, 0, 1, 0);
        const yaw = Math.atan2(b.x - a.x, b.z - a.z);
        for (const at of rows(h.asset, n)) {
          const q = toWorld(h, at.bx, at.by, hall.floor);
          const one = this.figure(q.x, q.y, q.z, yaw);
          if (at.imam) {
            this.imams.add(one);
            one.ulama = true;
          }
          this.jemaah.push(one);
        }
      }
    }
    for (const q of this.jemaah) q.pose = prayerPose(this.prayerT, this.imams.has(q));
  }

  /**
   * Silat in the gelanggang by the balairung, mornings and after Asar: three pairs going through the moves in turn,
   * the guru before them calling them. Only drawn when the player is near enough to see.
   */
  private stepSilat(dt: number) {
    const w = this.world;
    if (!w || this.def.world !== "melaka" || !w.loaded) return;
    const p = this.p;
    if (!silatOn(dayFraction(this.dayT)) || this.praying) {
      if (this.silat.length) this.silat = [];
      return;
    }
    if (!this.silatAt) {
      const b = w.placesNear(-406.7, -366.7, 700, new Set(["balairung"]))[0];
      if (!b) return;
      const spot = this.clearSpot(w, { x: b.x + 18, z: b.z + 12 }, 36, 6, 3);
      if (!spot) return;
      this.silatAt = { ...spot, yaw: Math.atan2(b.x - spot.x, b.z - spot.z) };
    }
    const at = this.silatAt;
    if (dist2D(p, at) > SILAT.see) {
      if (this.silat.length) this.silat = [];
      return;
    }
    const fx = Math.sin(at.yaw);
    const fz = Math.cos(at.yaw);
    if (!this.silat.length) {
      // the guru at the head, facing the pairs; each pair faces across the gelanggang
      this.silat.push(this.figure(at.x + fx * 3, terrainAt(at.x + fx * 3, at.z + fz * 3), at.z + fz * 3, at.yaw + Math.PI));
      for (let i = 0; i < SILAT.pairs; i++) {
        const cx = at.x - fx * i * SILAT.gap;
        const cz = at.z - fz * i * SILAT.gap;
        for (const sd of [-1, 1]) {
          const x = cx + fz * sd * (SILAT.apart / 2);
          const z = cz - fx * sd * (SILAT.apart / 2);
          this.silat.push(this.figure(x, terrainAt(x, z), z, Math.atan2(cx - x, cz - z)));
        }
      }
    }
    this.silatT += dt;
    const beat = Math.floor(this.silatT / SILAT.beat);
    for (let i = 0; i < SILAT.pairs; i++) {
      const [a, b] = silatPose(beat, i);
      this.silat[1 + i * 2].pose = a;
      this.silat[2 + i * 2].pose = b;
    }
    this.guruT -= dt;
    if (this.guruT <= 0 && this.talk.t <= 0 && dist2D(p, at) < SILAT.hear) {
      this.guruT = 6 + Math.random() * 4;
      const lines = variants(this.lang, "silat.guru");
      if (lines.length) this.talk = { text: lines[Math.floor(Math.random() * lines.length)], t: 3, pri: 0 };
    }
  }

  /** night on the open map: torches are lit */
  private get torchNight() {
    return !!this.world && (this.skyLook?.dark ?? 0) > TORCH.night;
  }
  /** the player in a torch's light (their own, a thrown one, a guard's): seen as by day */
  private inTorchLight(): boolean {
    const p = this.p;
    if (this.heldTorch.visible) return true;
    if (this.burning.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < TORCH.lit)) return true;
    return this.guards.some((g) => !!g.torch?.visible && dist2D(g, p) < TORCH.lit);
  }
  /** Torches lit by night: the player's in hand (the obor picked), the thrown ones burning down, the patrols'. */
  private stepTorches(dt: number) {
    const night = this.torchNight;
    this.heldTorch.visible = night && this.tool === "obor" && this.torches > 0 && !this.swim && !this.boat && this.phase === "playing";
    for (const g of this.guards) if (g.torch) g.torch.visible = night && !g.dead && g.stun <= 0;
    for (const b of this.burning) b.t -= dt;
    for (const b of this.burning.filter((o) => o.t <= 0)) b.mesh.removeFromParent();
    this.burning = this.burning.filter((o) => o.t > 0);
    if (!this.torchLights.length) return;
    // the lights to the nearest flames
    const p = this.p;
    const src: { x: number; y: number; z: number; d: number }[] = [];
    if (this.heldTorch.visible) src.push({ x: p.x, y: p.y + 1.7, z: p.z, d: 0 });
    for (const b of this.burning) src.push({ x: b.x, y: b.y + 0.4, z: b.z, d: Math.hypot(b.x - p.x, b.z - p.z) });
    for (const g of this.guards) if (g.torch?.visible) src.push({ x: g.x, y: g.y + 1.8, z: g.z, d: dist2D(g, p) });
    src.sort((a, b) => a.d - b.d);
    this.torchLights.forEach((l, i) => {
      const s0 = src[i];
      if (!s0 || s0.d > 70) {
        l.intensity = 0;
        return;
      }
      l.position.set(s0.x, s0.y, s0.z);
      l.intensity = TORCH.glow * (0.85 + 0.15 * Math.sin(this.time * 17 + i * 2.3) * Math.sin(this.time * 7.1 + i));
    });
    const flick = 1 + 0.12 * Math.sin(this.time * 19);
    for (const o of [this.heldTorch, ...this.burning.map((b) => b.mesh)]) {
      const fl = o.getObjectByName("api");
      if (fl) fl.scale.setScalar(flick);
    }
  }

  /** The sumpit: a silent dart along the view. The guard it finds sleeps; a miss makes no sound. */
  private shootDart() {
    if (this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    if (!this.wallet.arms.includes("sumpit")) {
      this.toast(hudMsg("play.toast.noSumpit"));
      return;
    }
    if (this.darts <= 0) return;
    this.darts--;
    this.knifeCd = 0.9;
    const { o, dir, tMax, guard: hitGuard, t: tg } = this.aimRay(DART.range, 0.6);
    const prey = hitGuard ? null : this.preyOnRay(o, dir, tMax);
    if (prey) {
      this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.5, this.p.z), to: new THREE.Vector3(prey.a.x, prey.a.y + 0.2, prey.a.z) };
      this.huntKill(prey.a);
      return;
    }
    const hit = o.clone().addScaledVector(dir, hitGuard ? tg : tMax);
    this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.5, this.p.z), to: hit };
    this.chron.add({ k: "tool", tool: "sumpit", hit: hitGuard ? 1 : 0 });
    if (!hitGuard) {
      this.toast(hudMsg("play.toast.dartMiss"));
      return;
    }
    hitGuard.stun = Math.max(hitGuard.stun, DART.sleep);
    this.ghaib.onStun(hitGuard.id);
    hitGuard.atk = null;
    hitGuard.meter = 0;
    this.feel.kick(KICK.knifeStun);
    this.toast(hudMsg("play.toast.dart"));
  }
  private throwPepper() {
    if (this.pepper <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.pepper--;
    this.knifeCd = 0.8;
    let n = 0;
    for (const g of this.guards) {
      if (g.dead || dist2D(g, this.p) > TOOL.pepperR || Math.abs(g.y - this.p.y) > 2) continue;
      g.stun = Math.max(g.stun, TOOL.pepperBlind);
      this.ghaib.onStun(g.id);
      this.say(g, "blind");
      g.atk = null;
      g.meter = 0;
      n++;
    }
    if (!this.puff) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xc8823a, transparent: true, opacity: 0.5, depthWrite: false }));
      this.scene.add(m);
      this.puff = { t: 0, mesh: m };
    }
    this.puff.t = 0;
    this.puff.mesh.position.set(this.p.x, this.p.y + 1.2, this.p.z);
    this.chron.add({ k: "tool", tool: "pepper", hit: n });
    this.toast(n ? hudMsg(n === 1 ? "play.toast.pepper.one" : "play.toast.pepper.many", { n }) : hudMsg("play.toast.pepper.none"));
  }
  /** Analog movement from the touch joystick: x strafe, y forward, both -1..1 already deadzoned. */
  setTouchMove(x: number, y: number, run: boolean) {
    this.touchMove.x = x;
    this.touchMove.y = y;
    this.touchMove.run = run;
  }
  look(dx: number, dy: number) {
    if (this.chat) return;
    if (this.pantun.choosing) {
      this.pantun.look(dy);
      return;
    }
    if (this.wheel) {
      // the wheel takes the mouse / right stick: point at a slot (up: knife, then clockwise)
      const w = this.wheel;
      w.x += dx;
      w.y += dy;
      const m = Math.hypot(w.x, w.y);
      if (m > 120) {
        w.x *= 120 / m;
        w.y *= 120 / m;
      }
      if (m > 30) {
        const a = (Math.atan2(w.x, -w.y) + Math.PI * 2) % (Math.PI * 2);
        const sel = TOOLS[Math.round(a / ((Math.PI * 2) / TOOLS.length)) % TOOLS.length].id;
        if (sel !== w.sel) {
          w.sel = sel;
          this.hudTimer = 0;
        }
      }
      return;
    }
    const k = 0.0022 * this.lookSens;
    if (dx || dy) this.lookIdle = 0;
    this.camYaw -= dx * k * (this.invertX ? -1 : 1);
    this.camPitch = clamp(this.camPitch + dy * k * (this.invertY ? -1 : 1), -0.25, 1.2);
  }
  /** Small read-only snapshot used by the automated browser check. */
  debug() {
    return {
      phase: this.phase,
      introT: this.intro?.t ?? null,
      player: { x: this.p.x, y: this.p.y, z: this.p.z },
      lose: this.loseReason,
      guards: this.guards.map((g) => ({ x: g.x, y: g.y, z: g.z, climbing: !!g.climb, state: g.brain.state, dead: g.dead, target: g.isTarget, hp: g.hp, atk: g.atk, stagger: g.stagger })),
      hp: this.hp,
      rolling: !!this.roll,
      parrying: this.parryT > 0,
      charging: this.charge,
      /** seconds from a guard starting his strike to it landing */
      windup: GUARD_ATK.windup,
      leaping: !!this.leap,
      boat: !!this.boat,
      horse: !!this.horse,
      horses: this.horses.map((h) => ({ x: h.x, z: h.z, yaw: h.yaw })),
      boats: this.boats.map((b) => ({ x: b.x, z: b.z, yaw: b.yaw })),
      objective: this.objective,
      exit: { x: this.level.exit.x, z: this.level.exit.z },
      drawCalls: this.renderer.info.render.calls,
      quality: this.quality,
      camYaw: this.camYaw,
      camPitch: this.camPitch,
      crouched: this.crouched,
      eagle: this.eagle,
      knives: this.knives,
      pixelRatio: this.renderer.getPixelRatio(),
      level: this.levelDef.id,
    };
  }
  /** Test hook: can the mission be walked on the ground, start to target and target to exit? */
  debugRoute(): { toTarget: boolean; toExit: boolean } {
    const L = this.level;
    const o = this.def.objective;
    const t = o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget);
    if (!t) return { toTarget: false, toExit: false };
    const at = (p: Vec2 & { y?: number }) => ({ x: p.x, y: p.y ?? 0, z: p.z });
    return {
      toTarget: !!this.nav.findPath(at(L.start), at(t))?.found,
      toExit: !!this.nav.findPath(at(t), at(L.exit))?.found,
    };
  }
  /** Test hook: a rooftop spot a guard can path to by climbing (used by the automated browser check). */
  debugRoofSpot(): { x: number; y: number; z: number } | null {
    const g0 = this.guards[0];
    let best: { x: number; y: number; z: number } | null = null;
    let bestLen = 0;
    for (let l = 1; l < this.nav.layers; l++)
      for (let iz = 0; iz < this.nav.h; iz += 6)
        for (let ix = 0; ix < this.nav.w; ix += 6) {
          if (!this.nav.isWalkable(l, ix, iz)) continue;
          const goal = { x: this.nav.cx(ix), y: this.nav.heights[l], z: this.nav.cz(iz) };
          const path = this.nav.findPath({ x: g0.x, y: 0, z: g0.z }, goal);
          if (!path?.found || !path.points.some((q) => q.via)) continue;
          const len = pathLen(path.points);
          if (len > bestLen && len < 60) {
            bestLen = len;
            best = goal;
          }
        }
    return best;
  }
  /** Test hook: stand the player at a roof edge with a calm guard below, facing away. Returns the guard's index or -1. */
  debugAirSetup(): number {
    const L = this.level;
    const gi = this.guards.findIndex((o, i) => i > 0 && !o.dead && !o.isTarget);
    if (gi < 0) return -1;
    const g = this.guards[gi];
    for (const b of L.colliders) {
      if (b.maxY < 2.5 || b.maxY > 6 || b.maxX - b.minX < 2 || b.maxZ - b.minZ < 2) continue;
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const spots = [
        [cx, b.minZ + 0.4, cx, b.minZ - 1.4],
        [cx, b.maxZ - 0.4, cx, b.maxZ + 1.4],
        [b.minX + 0.4, cz, b.minX - 1.4, cz],
        [b.maxX - 0.4, cz, b.maxX + 1.4, cz],
      ];
      for (const [px, pz, gx, gz] of spots) {
        // the guard's spot must be open ground with nothing overhead, the player's on top of this box
        if (L.colliders.some((o) => gx > o.minX - 0.5 && gx < o.maxX + 0.5 && gz > o.minZ - 0.5 && gz < o.maxZ + 0.5 && o.minY < b.maxY + 2)) continue;
        if (groundHeight(px, pz, b.maxY, L.colliders) !== b.maxY) continue;
        const pp = { x: px, y: b.maxY, z: pz };
        if (!canAirAssassinate(pp, { x: gx, y: 0, z: gz }, L.colliders)) continue;
        Object.assign(this.p, pp, { vy: 0, grounded: true });
        Object.assign(g, { x: gx, y: 0, z: gz, vy: 0, yaw: yawTo(pp, { x: gx, z: gz }), brain: newBrain(), meter: 0, wait: 30, climb: null });
        g.agent.reset();
        return gi;
      }
    }
    return -1;
  }
  /** Test hook: put the player at a spot and alert every guard to it. */
  debugAlertAt(x: number, y: number, z: number) {
    this.p.x = x;
    this.p.y = y;
    this.p.z = z;
    this.p.vy = 0;
    for (const g of this.guards) {
      if (g.dead) continue;
      g.brain = forceAlert();
      g.meter = 1;
      g.lastKnown = { x, z };
      g.lastKnownY = y;
    }
  }
  /**
   * Test hook: a one-on-one fight. Puts the player 1.6 m from the first live, non-target guard standing on open ground
   * with no other guard within 5 m, faces them at each other and freezes every other guard. With alert he is already
   * fighting; without, he is calm and has to see the player first. Returns his index, or -1 if no guard fits.
   */
  debugDuel(alert = true): number {
    const C = this.level.colliders;
    for (let i = 0; i < this.guards.length; i++) {
      const g = this.guards[i];
      if (g.dead || g.isTarget || g.climb || g.y > 0.05) continue;
      if (this.guards.some((o) => o !== g && !o.dead && dist2D(o, g) < 5)) continue;
      for (let k = 0; k < 8; k++) {
        const a = g.yaw + (k * Math.PI) / 4;
        const q = { x: g.x + Math.sin(a) * 1.6, z: g.z + Math.cos(a) * 1.6 };
        const q0 = { ...q };
        pushOut(q, PLAYER_R, C, 0);
        if (Math.hypot(q.x - q0.x, q.z - q0.z) > 0.01 || groundHeight(q.x, q.z, 0, C) > 0.05) continue;
        for (const o of this.guards) if (o !== g && !o.dead) o.stun = 1e6;
        const p = this.p;
        Object.assign(p, { x: q.x, y: 0, z: q.z, vy: 0, grounded: true, moving: false });
        p.yaw = yawTo(p, g);
        g.yaw = yawTo(g, p);
        Object.assign(g, { atk: null, atkCd: 0, hp: GUARD_HP, stagger: 0, flinch: 0, lastFlinch: -9, wait: 99 });
        if (alert) {
          g.brain = forceAlert();
          g.meter = 1;
          g.lastKnown = { x: p.x, z: p.z };
          g.lastKnownY = 0;
        }
        Object.assign(this, { hp: this.maxHp, hurtT: 99, kuncian: null, roll: null, rollCd: 0, swing: null, parryT: 0, parryCd: 0 });
        return i;
      }
    }
    return -1;
  }
  /** Test hook: run the simulation ahead by `seconds` in fixed 1/30 s steps without rendering. Stops early if the phase changes. */
  /** Test hook: stand the player at a spot (on the ground or whatever is under it). */
  debugPlace(x: number, z: number) {
    this.boat = null;
    this.horse = null;
    Object.assign(this.p, { x, z, y: groundHeight(x, z, 1.0, this.level.colliders), vy: 0, grounded: true });
  }
  /** Test hook: point the camera (and so "forward") along a yaw. */
  debugCamYaw(yaw: number) {
    this.camYaw = yaw;
  }
  debugAdvance(seconds: number) {
    const step = 1 / 30;
    for (let t = 0; t < seconds && this.phase === "playing"; t += step) {
      this.time += step;
      this.update(step);
    }
  }
  /** Switch missions on the title screen: rebuild the map, nav grid and guards in place, no reload. */
  setLevel(def: LevelDef) {
    if (def === this.def || (this.phase !== "title" && this.phase !== "won" && this.phase !== "lost")) return;
    this.swapLevel(def);
  }
  /** Gate travel: queue the swap; update() ends first, the swap runs at the end of the frame. */
  travel(toId: string, arrive: { x: number; z: number; rotY: number }) {
    const e = exitsOf(this.def.id).find((x) => x.to === toId && x.arrive.x === arrive.x && x.arrive.z === arrive.z);
    this.pendingTravel = e ?? { id: "", at: { x: 0, z: 0, w: 0, d: 0 }, to: toId, arrive, label: "" };
  }
  private doTravel(e: ExitDef) {
    const def = LEVELS.find((l) => l.id === e.to);
    if (!def || this.phase !== "playing") return;
    if (this.fogDirty && this.fog.cols) {
      this.fogDirty = false;
      this.cb.onExplored?.(this.def.id, packFog(this.fog.seen));
    }
    this.swapLevel(def, e.arrive);
    this.clearFog();
    this.clearKapitan(true);
    this.run = { time: 0, alerts: 0, fromStart: true };
    this.tideSaid = null;
    this.chron.begin(def.id, "start", this.guards.length);
    this.dalang.begin(!!def.wayang, false);
    this.shade = 0;
    this.gateDwell = 0;
    this.gateNow = null;
    this.gateCd = 1.5;
    this.gateFade = 1;
    this.cb.onTravel?.(def);
    this.cb.onCheckpoint?.("start");
  }
  private swapLevel(def: LevelDef, spawn?: { x: number; z: number; rotY: number }) {
    this.scene.remove(this.level.root);
    // geometries and the level's own materials go; materials from the shared cache are kept
    this.detachWorld();
    disposeLevel(this.level);
    for (const g of this.guards) {
      g.rig?.dispose();
      this.scene.remove(g.group);
    }
    this.guards = [];
    this.clearKapitan(true);
    this.def = def;
    this.fog = { cols: 0, rows: 0, seen: new Uint8Array(0), at: -1 };
    this.fogSaved = null;
    this.fogDirty = false;
    this.level = buildLevel(def, { lampLights: QUALITY[this.quality].lampLights });
    this.attachWorld();
    this.lampTimer = 0;
    this.loot = this.buildLoot();
    this.charm = this.buildCharm();
    this.charmPopT = null;
    this.pantun.build(this.level.root);
    this.takeBoats();
    this.takeHorses();
    this.dressFoliage();
    this.nav = buildNav(this.level.colliders, this.navBounds());
    this.scene.add(this.level.root);
    if (this.navDbg) {
      this.scene.remove(this.navDbg.group);
      this.navDbg = new NavDebug(this.nav);
      this.scene.add(this.navDbg.group);
    }
    this.level.guards.forEach((gd, i) => this.guards.push(this.makeGuard(gd.waypoints, !!gd.isTarget, i)));
    this.wayangLook?.setActive(!!def.wayang);
    this.resetWorld(spawn);
  }
  /** Swap the procedural figures for the loaded models (player and every guard that has none yet). */
  private attachRigs() {
    const pt = this.rigs.pendekar;
    if (pt && !this.playerRig) {
      this.playerRig = new Rig(pt, cloneSkinned);
      this.player.figure.forEach((o) => (o.visible = false));
      this.player.group.add(this.playerRig.object);
      this.playerRig.play("idle", 0);
    }
    const st = this.rigs.berkuda;
    if (st && !this.saddleRig) {
      this.saddleRig = new Rig(st, cloneSkinned);
      this.saddle = saddled(this.saddleRig, this.player.group, HORSE.saddleY);
      this.saddleRig.object.visible = false;
    }
    for (const g of this.guards) this.attachGuardRig(g);
    this.crowdView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan });
    this.homeView?.setTemplate(this.rigs.pendekar ?? null, { woman: this.rigs.perempuan, cina: this.rigs.cina, gujerat: this.rigs.gujerat, ulama: this.rigs.ulama, penghulu: this.rigs.penghulu });
    // riders already on the road are made again with the model
    for (const v of this.riderViews.values()) dropRiderView(v);
    this.riderViews.clear();
    this.jemaahView?.setTemplate(this.rigs.pendekar ?? null, { ulama: this.rigs.ulama });
    this.silatView?.setTemplate(this.rigs.pendekar ?? null);
  }
  private attachGuardRig(g: Guard) {
    const t = g.isTarget ? this.rigs.target : this.rigs.guard;
    if (!t || g.rig) return;
    g.rig = new Rig(t, cloneSkinned);
    g.figure.forEach((o) => (o.visible = false));
    g.group.add(g.rig.object);
    g.rig.play("idle", 0);
    // the man marked for death is no sentry: he carries none
    if (!g.isTarget) {
      g.halberd = makeHalberd();
      g.group.add(g.halberd);
    }
  }
  /** Pick each character's animation from what it is doing, and advance the mixers. */
  private animateRigs(dt: number) {
    const night = this.torchNight;
    for (const h of this.horses) {
      const disturbed = h === this.called?.h || dist2D(h, this.p) < HORSE_WARY;
      h.rig?.update(dt, h.speed, h.spec.walk, h.spec.gallop, { ridden: h === this.horse, disturbed, night });
    }
    const p = this.p;
    const pr = this.playerRig;
    if (pr) {
      this.stabT = Math.max(0, this.stabT - dt);
      this.hurtAnimT = Math.max(0, this.hurtAnimT - dt);
      let a: Anim;
      if (this.boat || this.horse || this.rest) a = "sit";
      else if (this.swim) a = p.moving || this.swim.under ? "swim" : "swimIdle";
      else if (this.kuncian) a = "kunci";
      else if (this.roll) a = "roll";
      else if (this.hurtAnimT > 0 && pr.has("hit")) a = "hit";
      else if (this.stabT > 0 && pr.has("stab")) a = this.swing?.heavy ? "heavy" : "stab";
      else if (this.charge !== null) a = "block";
      else if (this.parryT > 0) a = "tangkis";
      else if (this.leap || this.climb || (!p.grounded && pr.has("jump"))) a = "jump";
      else if (this.carrying) a = "carry";
      else if (this.phase !== "title" && this.crouched) a = p.moving ? "crouchWalk" : "crouchIdle";
      else a = p.moving ? (p.running ? "run" : "walk") : (this.phase === "playing" && silatStance(false, false, !!this.hostileNear(KUNCI.stance))) || "idle";
      pr.play(a, 0.12, a === this.playerKick);
      this.playerKick = null;
      pr.update(dt);
      const astrideNow = !!this.saddleRig && this.horse?.kind === "kuda";
      pr.object.visible = !astrideNow;
      if (this.saddleRig) this.saddleRig.object.visible = astrideNow;
      if (astrideNow) {
        // the right hand leaves the reins for a drawn blade or a torch
        this.saddle!.update(dt, this.horse!.rig ?? null, this.drawnT > 0 || this.heldTorch.visible);
        // the blades on the body come down with the seat and go with the back
        this.saddle!.carry(this.armsView.group, ARMS_ASTRIDE);
      } else {
        this.armsView.group.position.set(0, 0, 0);
        this.armsView.group.quaternion.identity();
      }
      if (astrideNow) this.heldTorch.position.copy(this.saddle!.fist).y += 0.12;
      else this.heldTorch.position.copy(TORCH_AT);
    }
    for (const g of this.guards) {
      const speed = dt > 0 ? Math.hypot(g.x - g.px, g.z - g.pz) / dt : 0;
      g.px = g.x;
      g.pz = g.z;
      if (!g.rig || !g.group.visible) continue;
      const a: Anim = g.dead
        ? "death"
        : this.kuncian?.g === g
          ? "kena"
          : g.stagger > 0 || g.flinch > 0
          ? "hit"
          : g.atk !== null
            ? "stab"
            : g.stun > 0
              ? "idle"
              : speed > 4
                ? "run"
                : speed > 0.3
                  ? "walk"
                  : "idle";
      g.rig.play(a, 0.12, a === g.animKick);
      g.animKick = null;
      // the arm goes back to the clip's own before it plays on (the mixer leaves alone what hasn't changed)
      for (const w of g.armWas ?? []) w.bone.quaternion.copy(w.q);
      g.rig.update(dt);
      if (g.halberd) {
        const figure = g.rig.object;
        g.armWas = ["upperarm_r", "lowerarm_r"].flatMap((n) => {
          const bone = figure.getObjectByName(n);
          return bone ? [{ bone, q: bone.quaternion.clone() }] : [];
        });
        wield(g.halberd, figure, g.group, holdOf({ ...g, alert: g.brain.state === "alert", locked: this.kuncian?.g === g }));
      }
    }
  }
  dispose() {
    this.disposed = true;
    this.wayangLook?.dispose();
    this.clearKapitan(false);
    this.playerRig?.dispose();
    this.saddleRig?.dispose();
    for (const g of this.guards) g.rig?.dispose();
    cancelAnimationFrame(this.raf);
    this.disposers.forEach((d) => d());
    this.detachWorld();
    disposeLevel(this.level);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
  private setPhase(p: Phase, reason: LoseReason = null) {
    this.phase = p;
    this.loseReason = reason;
    if (p !== "playing" && document.pointerLockElement) document.exitPointerLock();
    if (p === "won" || p === "lost") this.chron.end(p === "won", reason);
    if (p !== "playing" && this.fogDirty && this.fog.cols) {
      this.fogDirty = false;
      this.cb.onExplored?.(this.def.id, packFog(this.fog.seen));
    }
    this.cb.onPhase(p, reason);
  }
  private toast(t: string) {
    this.toastText = t;
    this.toastT = 2.2;
  }

  // ------------------------------------------------------------------ loop

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.pollPad(dt);
    this.reportLoad();
    // hit-stop slows the world for a beat; input still lands (keys are events)
    const ts = this.phase === "playing" ? this.feel.step(dt) : 1;
    if (this.phase === "playing") this.update((this.wheel ? dt * TOOL.slow : dt) * ts);
    if (this.pendingTravel) {
      const e = this.pendingTravel;
      this.pendingTravel = null;
      this.doTravel(e);
    }
    if (this.phase === "title") this.attractCamera();
    if (this.phase === "intro") this.stepIntro(dt);
    this.render(dt);
  };

  /** Gamepad buttons act as their key codes; sticks move and look. Polled each frame (the Gamepad API has no input events). */
  private pollPad(dt: number) {
    const pad = typeof navigator !== "undefined" && navigator.getGamepads ? pickPad([...navigator.getGamepads()]) : null;
    const s = pad ? readPad(pad, this.deadzone) : null;
    const raw = diffButtons(this.padPrev, s?.buttons ?? []);
    this.padPrev = s?.buttons ?? [];
    if (pad && s && (raw.down.length || Math.hypot(s.move.x, s.move.y) > 0.5 || Math.hypot(s.look.x, s.look.y) > 0.25)) this.cb.onPadUse?.(padStyle(pad.id));
    // in play the player's own layout applies; menus keep the buttons where they are printed
    const slot = (i: number) => padSlot(this.padBinds, i);
    const playing = this.phase === "playing";
    const down = playing ? raw.down.map(slot) : raw.down;
    for (const i of raw.up.map(slot)) {
      if (i === PAD_TOOL) {
        const r = this.padTool;
        this.padTool = null;
        if (r?.wheel) this.releaseKey("Tab");
        else if (r) this.pressKey("ToolNext");
        continue;
      }
      const held = this.padHeld.release(i);
      if (held) this.releaseKey(held);
    }
    this.padMove = { x: 0, y: 0, run: false };
    if (!s) return;
    const pressed = (i: number) => down.includes(i);
    if (this.phase === "intro") {
      if (pressed(PAD_CONFIRM) || pressed(PAD_START)) this.skipIntro();
      return;
    }
    if (this.phase !== "playing") {
      if (padCapture.on) return;
      if (down.length && this.cb.onPadAny?.()) return;
      if (pressed(PAD_CIRCLE)) this.cb.onPadBack?.();
      if (pressed(PAD_UP)) this.cb.onPadNav?.(-1);
      if (pressed(PAD_DOWN)) this.cb.onPadNav?.(1);
      if (PAD_TAB_PREV.some(pressed)) this.cb.onPadTab?.(-1);
      if (PAD_TAB_NEXT.some(pressed)) this.cb.onPadTab?.(1);
      if (pressed(PAD_CONFIRM) || pressed(PAD_START)) this.cb.onPadConfirm?.();
      return;
    }
    if (pressed(PAD_START)) {
      this.pause();
      return;
    }
    const choosing = this.pantun.choosing || !!this.chat;
    if (choosing && pressed(PAD_DOWN)) this.pressKey("PadDown");
    const hud = this.buildHud();
    const ctx = ctxFromHud(hud);
    for (const i of down) {
      if (i === PAD_TOOL) {
        this.padTool = { t: this.time, wheel: false };
        continue;
      }
      let code: string | undefined = PAD_KEYS[i];
      if (i === PAD_CROSS) code = choosing ? "Space" : padCross(ctx);
      else if (i === PAD_CIRCLE) code = choosing ? "KeyX" : padCircle(ctx);
      else if (choosing && i === PAD_UP) code = "ArrowUp";
      else if (!choosing && i === PAD_UP) code = "KeyT"; // d-pad up: talk to whoever is near
      else if (!choosing && i === PAD_DOWN) code = "KeyH"; // d-pad down: whistle for your horse
      else if (!choosing && i === PAD_VIEW) code = padExtra(hud.use ?? []);
      if (code) this.pressKey(this.padHeld.press(i, code));
    }
    if (this.padTool && !this.padTool.wheel && this.time - this.padTool.t >= PAD_WHEEL_HOLD) {
      this.padTool.wheel = true;
      this.pressKey("Tab");
    }
    this.padMove = { ...s.move, run: s.buttons.some((on, i) => on && PAD_RUN.includes(slot(i))) };
    // the stick has its own speed, apart from the mouse and touch one that look() applies
    const rate = PAD_LOOK_RATE * dt * (this.wheel ? 1 : this.padSens / this.lookSens);
    if (s.look.x || s.look.y) this.look(s.look.x * rate, s.look.y * rate);
  }

  private attractCamera() {
    const w = this.world;
    if (w?.ready) {
      // the open map: a slow high circle round Bukit Melaka, looking down over the Istana, the town and the river
      const { pos, look } = hillOrbit(this.time);
      const y = Math.max(pos.y, w.ground(pos.x, pos.z) + 30);
      this.camera.position.set(pos.x, y, pos.z);
      this.camera.lookAt(look.x, w.ground(look.x, look.z) + look.y, look.z);
      return;
    }
    const { pos, look } = harbourDrift(this.time);
    this.camera.position.set(pos.x, pos.y, pos.z);
    this.camera.lookAt(look.x, look.y, look.z);
  }

  private get crouched() {
    return !!this.boat || this.lowCeiling || this.keys.has("ControlLeft") || this.keys.has("ControlRight") || this.crouchToggle;
  }

  private update(dt: number) {
    // answering a penjaga pintu, or talking or trading: the world holds still until the player is done
    if (this.pantun.choosing || this.chat) {
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) {
        this.hudTimer = 0.05;
        this.cb.onHud(this.buildHud());
      }
      return;
    }
    if (this.world && !this.worldTick()) {
      // held: the screen must still say why (the loading overlay is drawn from the HUD)
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) {
        this.hudTimer = 0.08;
        this.cb.onHud(this.buildHud());
      }
      return;
    }
    this.run.time += dt;
    this.tideTick();
    this.toastT = Math.max(0, this.toastT - dt);
    this.knifeCd = Math.max(0, this.knifeCd - dt);
    if (this.roll) {
      this.roll.t += dt;
      if (this.roll.t >= ROLL.dur) {
        this.roll = null;
        this.rollCd = ROLL.cd;
      }
    } else this.rollCd = Math.max(0, this.rollCd - dt);
    const L = this.level;
    const p = this.p;
    this.reveal();
    this.checkKitab(dt);
    this.chatter(dt);
    this.pantun.update(dt, this.p, this.guards);
    // ---- alam ghaib: Mata Helang burns semangat; the bunian paths are solid while it is open (or while stood on)
    const gh = this.ghaib.step(dt, this.eagle, p, L.colliders);
    this.eagle = gh.open;
    if (gh.say) this.toast(gh.say);

    // ---- player movement
    // WASD or the arrow keys (Steam Deck's desktop layout sends arrows from the left stick)
    const k = this.keys;
    let fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    let str = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    let len = Math.hypot(fwd, str);
    // keyboard wins, then the touch joystick, then the gamepad stick
    const tm = this.touchMove.x !== 0 || this.touchMove.y !== 0 ? this.touchMove : this.padMove;
    const touchActive = len === 0 && (tm.x !== 0 || tm.y !== 0);
    if (touchActive) {
      fwd = tm.y;
      str = tm.x;
      len = Math.hypot(fwd, str); // normalised below: direction only, gait is walk or run like the keyboard
    }
    if (len > 0) {
      fwd /= len;
      str /= len;
    }
    const crouched = this.crouched;
    p.running = (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || (touchActive && tm.run)) && !crouched && !this.carrying && !this.swing && this.charge === null && len > 0;

    if (this.boat) {
      const sprint = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || (touchActive && tm.run);
      p.running = false;
      this.paddle(dt, fwd, str, len, sprint);
    } else if (this.horse) {
      const sprint = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || (touchActive && tm.run);
      this.ride(dt, fwd, str, len, sprint);
      // a gallop is as loud as a sprint
      p.running = this.horse.speed > this.horse.spec.walk + 1;
    } else if (this.swim) {
      this.swimMove(dt, fwd, str, len);
    } else if (this.kuncian) {
      this.stepLock(dt);
      p.moving = p.running = false;
    } else if (this.leap) {
      const l = this.leap;
      l.t += dt;
      const k = clamp(l.t / l.dur, 0, 1);
      const e = k * (2 - k);
      const g = l.guard;
      // land just behind the guard, following him if he keeps walking
      const tx = g.x - Math.sin(g.yaw) * 0.5;
      const tz = g.z - Math.cos(g.yaw) * 0.5;
      p.x = l.from.x + (tx - l.from.x) * e;
      p.z = l.from.z + (tz - l.from.z) * e;
      p.y = leapHeight(l.from.y, g.y, k);
      p.yaw = yawTo(p, g);
      if (k >= 1) {
        this.leap = null;
        p.y = g.y;
        p.vy = 0;
        p.grounded = true;
        if (!g.dead) this.killGuard(g, "air", KICK.air);
      }
      p.moving = false;
    } else if (this.climb) {
      const c = this.climb;
      c.t += dt;
      const k = clamp(c.t / c.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      p.x = c.from.x + (c.to.x - c.from.x) * e;
      p.z = c.from.z + (c.to.z - c.from.z) * e;
      // rise first, then pull forward
      const rise = clamp(k * 1.6, 0, 1);
      p.y = c.from.y + (c.to.y - c.from.y) * rise;
      if (k >= 1) {
        this.climb = null;
        p.vy = 0;
        p.grounded = true;
      }
      p.moving = false;
    } else {
      const from = { x: p.x, z: p.z };
      const speed = (this.swing || this.charge !== null ? 1.0 : this.carrying ? 2.2 : crouched ? 1.7 : p.running ? 6.2 : 3.4) * (this.mudUnderfoot ? TIDE.mudSpeed : 1) * this.ghaib.speedMul(this.eagle);
      const fx = Math.sin(this.camYaw);
      const fz = Math.cos(this.camYaw);
      const rx = -Math.cos(this.camYaw);
      const rz = Math.sin(this.camYaw);
      const mx = fx * fwd + rx * str;
      const mz = fz * fwd + rz * str;
      p.moving = len > 0 || !!this.roll;
      if (this.roll) {
        const r = this.roll;
        const sp = ROLL.speed * (1 - (0.5 * r.t) / ROLL.dur);
        p.x += r.dx * sp * dt;
        p.z += r.dz * sp * dt;
        p.yaw = Math.atan2(r.dx, r.dz);
      } else if (p.moving) {
        this.moveDir = { x: mx, z: mz };
        const target = Math.atan2(mx, mz);
        p.yaw += clamp(wrapAngle(target - p.yaw), -12 * dt, 12 * dt);
        p.x += mx * speed * dt;
        p.z += mz * speed * dt;
      }
      // on foot the player ducks under what is low (lowOverhead holds the crouch while they are there)
      pushOut(p, PLAYER_R, L.colliders, p.y, CROUCH_H);
      // walking (or dropping) into a river or pool starts a swim; carrying a body, the bank stops you as before
      if (this.intoWater(p.x, p.z) && !this.carrying && !this.roll && p.y < this.waterY(p.x, p.z) + SWIM.maxEntryY) {
        this.enterWater();
        this.applyBounds();
      } else this.applyBounds(from);

      // vertical
      p.vy -= 20 * dt;
      p.y += p.vy * dt;
      const g = this.mudGround(p.x, p.z, groundHeight(p.x, p.z, p.y, L.colliders));
      if (p.y <= g) {
        // landing weight: a hop barely dips the view, a drop off a roof settles hard
        if (!p.grounded && p.vy < -4) this.feel.kick({ dip: landDip(-p.vy), trauma: landTrauma(-p.vy) });
        p.y = g;
        p.vy = 0;
        p.grounded = true;
      } else if (p.y > g + 0.05) p.grounded = false;

      // holding Space against a wall climbs it
      if (this.keys.has("Space") && p.moving) this.tryClimb();
    }

    this.lowCeiling = this.phase === "playing" && !this.horse && !this.swim && lowOverhead(p, L.colliders);

    // ---- hiding
    this.hidden = !!this.swim?.under || L.hides.some((h) => p.y < 1 && dist2D(p, h) < h.r);
    this.chron.tick(this.run.time, { x: p.x, y: p.y, z: p.z, hidden: this.hidden, swim: !!this.swim, dive: !!this.swim?.under, horse: !!this.horse, boat: !!this.boat, hp: this.hp });
    // wayang: near a blencong the player's shadow is thrown large on the screen, where guards see it
    this.shade = shadowOnScreen(this.def.wayang, p, this.hidden || !!this.swim);
    this.dalang.tick(dt, this.shade);

    // ---- noise
    const stance = { crouched, running: p.running };
    const nr = this.hidden ? 0 : noiseRadius(stance, p.moving && p.grounded) * this.mods.noise * (this.mudUnderfoot ? TIDE.mudNoise : 1) * this.hearMul;
    if (nr > 0) for (const g of this.guards) if (!g.dead && dist2D(g, p) < nr * (Math.abs(g.y - p.y) > 2 ? 0.5 : 1)) this.hear(g, p);

    // ---- guards
    this.stepKapitan();
    for (const g of this.guards) this.updateGuard(g, dt, stance);
    this.stepCrowd(dt);
    this.stepHomes(dt);
    this.stepFauna(dt);
    this.stepCalled(dt);
    this.stepStops(dt);
    this.stepTorches(dt);
    this.stepPrayer(dt);
    this.stepSilat(dt);
    this.stepFishing(dt);
    if (this.dest && dist2D(this.p, this.dest) < DEST_ARRIVE) {
      this.setDestination(null);
      this.toast(hudMsg("play.toast.arrived"));
    }
    this.stepRest(dt);

    // ---- fighting
    this.stepCombat(dt);
    if (this.hp <= 0) {
      this.setPhase("lost", "slain");
      return;
    }

    if (this.detected) {
      this.setPhase("lost", "detected");
      return;
    }

    // ---- escape
    if (this.objective === "escape" && dist2D(p, L.exit) < (this.boat ? 3.5 : this.horse ? 3 : 2.4)) {
      this.setPhase("won");
      return;
    }

    // ---- gates to neighbouring maps: stand in one for a beat; the swap runs at the end of the frame
    this.gateCd = Math.max(0, this.gateCd - dt);
    this.gateFade = Math.max(0, this.gateFade - dt / 0.4);
    let gate = this.gateCd > 0 || this.climb || this.leap ? null : exitAt(this.def.id, p.x, p.z);
    if (gate && !this.gateOpen(gate.to)) {
      // a locked gate: say so once per visit, never travel
      if (this.gateLockedAt !== gate.id) this.toast(hudMsg("play.toast.gateLocked"));
      this.gateLockedAt = gate.id;
      gate = null;
    } else if (!gate) this.gateLockedAt = null;
    if (gate && !this.pendingTravel) {
      this.gateDwell = gate === this.gateNow ? this.gateDwell + dt : dt;
      this.gateNow = gate;
      if (this.gateDwell >= 0.6) this.pendingTravel = gate;
    } else {
      this.gateDwell = 0;
      this.gateNow = null;
    }
    if (this.gateNow || this.gateFade > 0 || this.rest?.sleep) this.hudTimer = 0;

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.08;
      this.cb.onHud(this.buildHud());
    }
  }

  private enterWater() {
    const p = this.p;
    this.swim = { under: false, breath: SWIM.breath * this.mods.breath, gasp: 0 };
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    p.vy = 0;
    p.grounded = true;
    this.toast(hudMsg("play.toast.swim"));
  }

  /** Swim: camera-relative like walking, slower; crouch dives while breath lasts. Reaching dry land climbs out. */
  private swimMove(dt: number, fwd: number, str: number, len: number) {
    const s = this.swim!;
    const p = this.p;
    const wy = this.waterY(p.x, p.z);
    s.gasp = Math.max(0, s.gasp - dt);
    const wantDive = this.keys.has("ControlLeft") || this.keys.has("ControlRight") || this.crouchToggle;
    // under a jetty, bridge or hull a diver stays down until clear (or out of breath)
    const roofed = s.under && this.level.colliders.some((b) => b.minY > p.y && b.minY < wy + SWIM.surfaceY + HEAD_H && p.x > b.minX - PLAYER_R && p.x < b.maxX + PLAYER_R && p.z > b.minZ - PLAYER_R && p.z < b.maxZ + PLAYER_R);
    s.under = (wantDive || roofed) && s.gasp === 0 && s.breath > 0;
    if (s.under) {
      s.breath = Math.max(0, s.breath - dt);
      if (s.breath === 0) {
        s.under = false;
        s.gasp = SWIM.gasp;
        this.crouchToggle = false;
        this.toast(hudMsg("play.toast.breathOut"));
      }
    } else s.breath = Math.min(SWIM.breath * this.mods.breath, s.breath + dt * SWIM.refill);
    // diving is silent; a fast crawl at the surface splashes like running
    p.running = !s.under && p.running;
    const speed = s.under ? SWIM.dive : p.running ? SWIM.fast : SWIM.speed;
    const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
    const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
    p.moving = len > 0;
    if (p.moving) {
      this.moveDir = { x: mx, z: mz };
      p.yaw += clamp(wrapAngle(Math.atan2(mx, mz) - p.yaw), -8 * dt, 8 * dt);
      const q = { x: p.x + mx * speed * dt, z: p.z + mz * speed * dt };
      // jetties, decks and hulls stop a swimmer at the surface (Space climbs aboard); a diver passes under decks
      pushOut(q, PLAYER_R, this.level.colliders, p.y);
      if (!this.tideWet(q.x, q.z)) {
        // ashore (a bank, or up onto a jetty) unless something tall is in the way; surface first when diving
        const g = groundHeight(q.x, q.z, wy, this.level.colliders);
        if (!s.under && g <= wy + STEP_H) {
          Object.assign(p, { x: q.x, z: q.z, y: g, vy: 0, grounded: true });
          this.swim = null;
          this.applyBounds();
          return;
        }
      } else {
        p.x = q.x;
        p.z = q.z;
      }
    }
    this.applyBounds();
    // in the sea a swimmer rides up with the tide (never lower than at mean water)
    let ty = wy + (s.under ? SWIM.diveY : SWIM.surfaceY) + (this.inSea(p.x, p.z) ? Math.max(0, seaSurface(this.level.tide) + 0.3) : 0);
    // a shallow river bed stops a diver (open map)
    if (this.world) ty = Math.max(ty, terrainAt(p.x, p.z));
    p.y += clamp(ty - p.y, -SWIM.sink * dt, SWIM.sink * dt);
    p.vy = 0;
    p.grounded = true;
  }

  private applyBounds(from?: { x: number; z: number }) {
    const b = this.level.bounds;
    const p = this.p;
    p.x = clamp(p.x, b.minX, b.maxX);
    // the sea is open past the jetty, out to the anchored ship (swimming, or walking a deck out there)
    p.z = clamp(p.z, b.minZ - SWIM.seaReach, b.maxZ);
    if (!from || !this.intoWater(p.x, p.z)) return;
    // stepping into water without swimming (carrying a body): keep whichever axis stays dry, so the player slides
    // along the bank, the bridge rail or the jetty's edge
    if (!this.intoWater(from.x, p.z)) p.x = from.x;
    else if (!this.intoWater(p.x, from.z)) p.z = from.z;
    else {
      p.x = from.x;
      p.z = from.z;
    }
  }

  // ---- the open map (world.ts)
  private attachWorld() {
    if (!this.def.world) return;
    const w = new World(
      `${MODELS_URL}/world`,
      this.def.world === "melaka" ? pasarPlacements() : [],
      this.quality === "low" ? "low" : "high",
    );
    this.world = w;
    TERRAIN = w;
    this.dayT = 0;
    this.weather = new Weather(this.def.seed);
    this.nightSaid = null;
    this.rainSaid = false;
    this.rain = new RainView();
    this.scene.add(this.rain.mesh);
    // the lamp pool is made once and kept (adding lights later would recompile every material)
    if (!this.worldLamps.length)
      for (let i = 0; i < (this.quality === "low" ? WORLD_LAMPS.low : WORLD_LAMPS.high); i++) {
        const l = new THREE.PointLight(0xffa04a, 0, WORLD_LAMPS.range, 1.5);
        l.position.set(0, -50, 0);
        this.scene.add(l);
        this.worldLamps.push(l);
      }
    if (!this.torchLights.length)
      for (let i = 0; i < (this.quality === "low" ? TORCH.lights.low : TORCH.lights.high); i++) {
        const l = new THREE.PointLight(0xff9a3a, 0, TORCH.range, 1.6);
        l.position.set(0, -50, 0);
        this.scene.add(l);
        this.torchLights.push(l);
      }
    this.sunDisc.visible = false;
    this.worldAt = null;
    this.worldPlaced = false;
    this.level.root.add(w.root);
    this.camera.far = QUALITY[this.quality].fogFar * WORLD_FOG * 1.1;
    this.camera.updateProjectionMatrix();
    this.worldFailed = false;
    w.load(this.level.start).catch((e) => {
      console.warn("[world] map failed to load", e);
      if (this.world === w) this.worldFailed = true;
      this.toast(hudMsg("play.toast.worldFailed"));
    });
  }
  private worldFailed = false;
  /** character models and the horse, for the loader */
  private rigsIn: [number, number] = [0, 10];
  private rigsDone = false;
  private horseDone = false;
  private loadSent: LoadView | null | undefined;
  private loading(): LoadView | null {
    const w = this.world;
    if (!w) return null;
    const [done, total] = this.rigsDone ? [1, 1] : this.rigsIn;
    return loadView({ ...w.counts, ground: w.ready, people: [done + (this.horseDone ? 1 : 0), total + 1], failed: this.worldFailed });
  }
  private reportLoad() {
    const v = this.loading();
    if (this.loadSent !== undefined && sameLoad(this.loadSent, v)) return;
    this.loadSent = v;
    this.cb.onLoad?.(v);
  }
  private detachWorld() {
    this.rain?.dispose();
    this.rain = null;
    this.skyLook = null;
    this.sightMul = this.hearMul = 1;
    for (const l of this.worldLamps) l.intensity = 0;
    for (const l of this.torchLights) l.intensity = 0;
    this.sunDisc.visible = true;
    this.resetSky();
    this.crowdView?.dispose();
    this.crowdView = null;
    this.homeView?.dispose();
    this.homeView = null;
    this.jemaahView?.dispose();
    this.jemaahView = null;
    this.silatView?.dispose();
    this.silatView = null;
    this.jemaah = [];
    this.silat = [];
    this.silatAt = null;
    this.prayerKey = this.prayerHalls = "";
    this.praying = false;
    this.doorView?.dispose();
    this.doorView = null;
    this.homes = null;
    this.homesAt = null;
    this.forcing = null;
    this.chat = null;
    this.greetedShops.clear();
    this.tauntedShops.clear();
    this.ownHome = null;
    this.faunaView?.dispose();
    this.faunaView = null;
    this.fauna = null;
    this.crowd = null;
    this.riders = null;
    for (const v of this.riderViews.values()) dropRiderView(v);
    this.riderViews.clear();
    this.worldPeople = false;
    this.laneCells.clear();
    this.horsesLaid = false;
    this.myHorse = null;
    this.called = null;
    this.routeGrid = null;
    this.pins = [];
    this.dest = null;
    this.route = null;
    this.autoRide = null;
    this.destBeam?.removeFromParent();
    this.destBeam = null;
    this.worldNav = null;
    if (!this.world) return;
    this.world.dispose();
    this.world = null;
    TERRAIN = null;
    this.camera.far = 400;
    this.camera.updateProjectionMatrix();
  }
  /**
   * Once a frame on the open map: false (hold still) until the ground, the places near the start and the people are
   * in (loadProgress.ts); then stand the player on it once, and
   * gather the solid assets round them whenever they have moved a few metres or more assets have loaded.
   */
  private worldTick(): boolean {
    const w = this.world!;
    if (!this.worldPlaced && !this.loading()?.playable) return false;
    const p = this.p;
    const C = this.level.colliders;
    if (!this.worldAt || Math.hypot(p.x - this.worldAt.x, p.z - this.worldAt.z) > 6 || this.worldAt.v !== w.version) {
      this.worldAt = { x: p.x, z: p.z, v: w.version };
      C.length = 0;
      w.collidersNear(p.x, p.z, 28, C);
      const O = this.level.occluders;
      O.length = 0;
      for (const b of C) if (b.maxY - b.minY >= 1.5) O.push(b);
      if (this.homes) for (const d of this.homes.doors) C.push(...d.boxes);
    }
    if (!this.worldPlaced) {
      this.worldPlaced = true;
      p.y = groundHeight(p.x, p.z, 99, C);
      p.vy = 0;
      this.camPos.set(0, 0, 0); // start behind the player, not on the way there from the title's view
    }
    if (!this.worldPeople) this.peopleTheWorld(w);
    if (!this.horsesLaid && w.loaded) {
      this.horsesLaid = true;
      this.worldHorses(w);
      this.findOwnHome(w);
    }
    this.worldNavTick(w);
    return true;
  }

  /**
   * Lay the guards' walking grid round the player again once they have walked NAV_MOVE metres from its middle (or more
   * of the town has loaded, at most every 2 s), while any guard is near enough to use it. The ground is not flat, so
   * each collider is taken as its height above what is under it (navBase), snapped to a quarter metre so a house's
   * floor or a flat roof is one surface: guards go round houses, under stilts, and climb onto floors, verandahs and
   * low flat roofs after you. Over water, anything up to 6 m above it (a bridge, a jetty, a moored boat) is deck:
   * walked on, not round. Deep water elsewhere is no-go.
   */
  private worldNavTick(w: World) {
    const p = this.p;
    const n = this.worldNav;
    if (n && Math.hypot(p.x - n.x, p.z - n.z) < NAV_MOVE && (n.v === w.version || this.time - n.t < 2)) return;
    if (!this.guards.some((g) => !g.dead && dist2D(g, p) < FAR_AI)) {
      if (n && Math.hypot(p.x - n.x, p.z - n.z) > NAV_SPAN) this.worldNav = null; // walked off it: guards fall back to the near set
      return;
    }
    const h = NAV_SPAN / 2;
    const x = Math.round(p.x);
    const z = Math.round(p.z);
    const raw: Box[] = [];
    w.collidersNear(x, z, h + 2, raw);
    const snap = (v: number) => Math.round(v * 4) / 4;
    const cell = (a: number, c: number) => (Math.floor(a * 2) + 20000) * 40000 + (Math.floor(c * 2) + 20000);
    const deck = new Set<number>();
    const rel: Box[] = [];
    for (const b of raw) {
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const wl = w.swimmable(cx, cz) ? w.waterLevel(cx, cz) : null;
      if (wl !== null && b.maxY > wl + 0.3 && b.maxY < wl + 6) {
        for (let a = b.minX; a < b.maxX + 0.25; a += 0.5) for (let c = b.minZ; c < b.maxZ + 0.25; c += 0.5) deck.add(cell(a, c));
        continue;
      }
      const g = wl ?? terrainAt(cx, cz);
      rel.push({ ...b, minY: b.minY - g, maxY: snap(b.maxY - g) });
    }
    const grid = buildNav(rel, {
      minX: x - h,
      maxX: x + h,
      minZ: z - h,
      maxZ: z + h,
      minTop: 0.3,
      maxLayers: 6,
      wetAt: (a, c) => w.swimmable(a, c) && !deck.has(cell(a, c)),
    });
    this.worldNav = { grid, x, z, v: w.version, t: this.time, boxes: raw };
    this.nav = grid;
    for (const g of this.guards) g.agent.setNav(grid);
  }

  /** Put the townsfolk on the roads and, on Jelajah Melaka, the Portuguese patrols on their beats. */
  private peopleTheWorld(w: World) {
    this.worldPeople = true;
    const dry = (x: number, z: number) => w.waterLevel(x, z) === null;
    const rs = roads(dry);
    // riders keep to the main roads (the crowd's list gains the lanes between the houses later)
    if (this.def.world === "melaka") this.riders = new Riders(rs.slice(), seeded(this.def.seed + 3));
    if (this.def.world === "melaka")
      for (const d of melakaGuards(rs, dry)) {
        const g = this.makeGuard(d.waypoints, false, this.guards.length);
        g.y = w.ground(g.x, g.z);
        if (this.guards.length % 2 === 0) {
          g.torch = makeTorch(1);
          g.torch.position.set(0.36, 1.2, 0.28); // in the left hand: the right has the halberd
          g.torch.rotation.x = 0.3;
          g.torch.visible = false;
          g.group.add(g.torch);
        }
        g.yaw = yawTo(g, d.waypoints[1 % d.waypoints.length]);
        this.guards.push(g);
      }
    this.fauna = new Fauna(
      {
        places: (x, z, r, names) => w.placesNear(x, z, r, names),
        clear: (x, z, r) => w.clear(x, z, r),
        dry: (x, z) => w.waterLevel(x, z) === null,
        ground: terrainAt,
        swim: (x, z) => w.swimmable(x, z),
        water: (x, z) => w.waterLevel(x, z) ?? 0,
      },
      seeded(this.def.seed + 7),
    );
    this.faunaView = new FaunaView();
    this.scene.add(this.faunaView.root);
    this.crowd = new Crowd(rs, seeded(this.def.seed));
    this.crowdView = new CrowdView(this.rigs.pendekar ?? null, 0, { woman: this.rigs.perempuan });
    this.scene.add(this.crowdView.root);
    this.homes = new Homes();
    this.homeView = new CrowdView(this.rigs.pendekar ?? null, 11, { woman: this.rigs.perempuan, cina: this.rigs.cina, gujerat: this.rigs.gujerat, ulama: this.rigs.ulama, penghulu: this.rigs.penghulu });
    this.scene.add(this.homeView.root);
    this.jemaahView = new CrowdView(this.rigs.pendekar ?? null, 23, { ulama: this.rigs.ulama });
    this.scene.add(this.jemaahView.root);
    this.silatView = new CrowdView(this.rigs.pendekar ?? null, 31);
    this.scene.add(this.silatView.root);
    this.doorView = new DoorView();
    this.scene.add(this.doorView.root);
  }

  /** Walk the townsfolk; while a fight goes on near the player, the folk round it scatter. */
  private stepCrowd(dt: number) {
    const c = this.crowd;
    if (!c) return;
    const p = this.p;
    const w = this.world;
    // lanes between the houses round the player, once every asset is in (so none runs through a house still loading)
    if (w?.loaded) {
      const lw = { clear: (x: number, z: number, r: number) => w.clear(x, z, r), dry: (x: number, z: number) => w.waterLevel(x, z) === null, ground: terrainAt };
      const cx = Math.floor(p.x / LANE.cell);
      const cz = Math.floor(p.z / LANE.cell);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const key = (cx + i + 1000) * 4000 + (cz + j + 1000);
          if (this.laneCells.has(key)) continue;
          this.laneCells.add(key);
          const mx = (cx + i + 0.5) * LANE.cell;
          const mz = (cz + j + 0.5) * LANE.cell;
          const town = Math.hypot(mx - FOLK_TOWN.x, mz - FOLK_TOWN.z) < FOLK_TOWN.r + FOLK_TOWN.fade / 2;
          if (town || Math.hypot(mx - PASAR.x, mz - PASAR.z) < LANE.cell || w.placesNear(mx, mz, LANE.cell * 0.6, HOUSE_NAMES).length >= 3) c.addRoads(lanesIn(cx + i, cz + j, lw, seeded(key)));
        }
    }
    const d = Math.hypot(p.x - FOLK_TOWN.x, p.z - FOLK_TOWN.z);
    const k = clamp((d - FOLK_TOWN.r) / FOLK_TOWN.fade, 0, 1);
    this.village.t -= dt;
    if (w && this.village.t <= 0) {
      this.village.t = 1;
      this.village.n = w.placesNear(p.x, p.z, 120, HOUSE_NAMES).length;
    }
    const town = Math.round(FOLK_MANY + (FOLK_FEW - FOLK_MANY) * k);
    // the Pasar by day: a market crowd
    const market = this.def.world === "melaka" && dayPart(dayFraction(this.dayT)) === "day" && Math.hypot(p.x - PASAR.x, p.z - PASAR.z) < PASAR_R ? FOLK_MARKET : 0;
    const want = Math.max(town, market, Math.min(FOLK_VILLAGE, FOLK_FEW + Math.round(this.village.n * 0.8)));
    c.update(dt, p, this.praying ? Math.round(want * 0.35) : want, terrainAt);
    this.scareT -= dt;
    if (this.scareT <= 0) {
      this.scareT = 0.5;
      if (this.guards.some((g) => !g.dead && g.brain.state === "alert" && dist2D(g, p) < 30)) c.scare(p, 14);
    }
    this.stepRiders(dt);
  }

  /** The riders on the roads: kept round the player, giving way to whoever is on the road ahead. */
  private stepRiders(dt: number) {
    const rd = this.riders;
    if (!rd) return;
    const p = this.p;
    const night = dayPart(dayFraction(this.dayT)) === "night";
    const block: Vec2[] = this.mounted ? [] : [p];
    if (this.horse) block.push(this.horse);
    for (const q of this.crowd?.live ?? []) if (Math.abs(q.x - p.x) < 200 && Math.abs(q.z - p.z) < 200) block.push(q);
    for (const g of this.guards) if (!g.dead && dist2D(g, p) < 200) block.push(g);
    rd.update(dt, p, night ? RIDERS.night : RIDERS.max, block);
    const live = new Set(rd.list.map((r) => r.id));
    for (const [id, v] of this.riderViews)
      if (!live.has(id)) {
        dropRiderView(v);
        this.riderViews.delete(id);
      }
    for (const r of rd.list) {
      let v = this.riderViews.get(r.id);
      if (!v) {
        v = makeRiderView(r.look, this.rigs.penunggang);
        this.level.root.add(v.group);
        this.riderViews.set(r.id, v);
      }
      v.group.position.set(r.x, terrainAt(r.x, r.z), r.z);
      v.group.rotation.y = r.yaw;
      v.rig.update(dt, r.speed, HORSE.walk, HORSE.gallop, { ridden: true });
      v.seat?.update(dt, v.rig);
    }
  }

  /** a rider slow enough, near enough, to pull down from the saddle */
  private nearRider(): Rider | null {
    const p = this.p;
    if (!this.riders || this.mounted || this.carrying || !p.grounded || this.swim) return null;
    let best: Rider | null = null;
    for (const r of this.riders.list) if (r.speed < RIDERS.slow && dist2D(r, p) < RIDERS.reach && (!best || dist2D(r, p) < dist2D(best, p))) best = r;
    return best;
  }

  /**
   * E by a stopped rider: pull them down and take the horse. They run off shouting: the folk near scatter and the
   * guards within earshot come; one close by sees it for what it is.
   */
  private pullRider(r: Rider) {
    const rd = this.riders;
    if (!rd) return;
    rd.remove(r);
    const v = this.riderViews.get(r.id);
    if (v) dropRiderView(v);
    this.riderViews.delete(r.id);
    const group = new THREE.Group();
    this.level.root.add(group);
    const y = terrainAt(r.x, r.z);
    const h: Horse = { group, x: r.x, y, z: r.z, yaw: r.yaw, speed: 0, home: { x: r.x, z: r.z, yaw: r.yaw }, rig: null, kind: "kuda", spec: HORSE };
    this.dressHorse(h);
    this.horses.push(h);
    this.mountHorse(h);
    const p = this.p;
    this.crowd?.scare(p, RIDERS.scare);
    for (const g of this.guards) {
      if (g.dead || g.stun > 0) continue;
      const d = dist2D(g, p);
      if (d < 12 && g.brain.state !== "alert") {
        g.brain = forceAlert();
        g.meter = 1;
        this.run.alerts++;
        g.lastKnown = { x: p.x, z: p.z };
      } else if (d < RIDERS.hear) this.hear(g, p);
    }
    this.toast(hudMsg("play.toast.horseTaken"));
  }

  /** The houses round the player: their doors, the families in them, and a palang being forced. */
  private stepHomes(dt: number) {
    const w = this.world;
    const hm = this.homes;
    if (!w || !hm) return;
    const p = this.p;
    if (!this.homesAt || Math.hypot(p.x - this.homesAt.x, p.z - this.homesAt.z) > 3 || this.homesAt.v !== w.version) {
      this.homesAt = { x: p.x, z: p.z, v: w.version };
      if (hm.setHouses(w.housesNear(p.x, p.z, HOMES.near, HOUSE_NAMES))) this.worldAt = null; // gather the colliders again, doors and all
    }
    const others: Vec2[] = [];
    for (const g of this.guards) if (!g.dead && dist2D(g, p) < HOMES.near + 5) others.push(g);
    for (const q of this.crowd?.live ?? []) if (Math.hypot(q.x - p.x, q.z - p.z) < HOMES.near + 5) others.push(q);
    const ev = hm.update(dt, dayFraction(this.dayT), p, this.crouched, others);
    if (ev.shout) {
      this.toast(hudMsg("play.toast.homeShout"));
      this.crowd?.scare(ev.shout, 16);
      for (const g of this.guards) if (!g.dead && dist2D(g, ev.shout) < 40) this.hear(g, p);
    }
    this.stepForce(dt);
  }

  // ---------------------------------------------------------------- talking, trading, the peti, a rummage

  /** The wallet from the save (and after it is reset). */
  setWallet(w: Wallet) {
    this.wallet = cleanWallet(w);
    this.fillDarts();
    this.showArms();
    this.hudTimer = 0;
  }
  private setW(w: Wallet) {
    this.wallet = w;
    this.cb.onWallet?.(w);
    this.fillDarts();
    this.showArms();
    this.hudTimer = 0;
  }
  /** a sumpit owned: a quiver of darts, once each time out */
  private fillDarts() {
    if (this.dartsFilled || !this.wallet.arms.includes("sumpit")) return;
    this.dartsFilled = true;
    this.darts = Math.max(this.darts, DARTS);
  }
  private get wpn() {
    return WEAPONS[this.wallet.wield];
  }
  private showArms() {
    const v = this.armsView;
    const drawn = this.drawnT > 0;
    v.tombak.visible = this.wallet.wield === "tombak" && !drawn;
    v.parang.visible = this.wallet.wield === "parang" && !drawn;
    v.sumpit.visible = this.wallet.arms.includes("sumpit") && this.wallet.wield !== "tombak";
  }
  /**
   * The blade in hand: drawn while a fight is near, a strike readied or swung, a parry up or a palang forced; put
   * away a little after. It is set at the right hand (the rig's bone, or where the plain figure's hand is) and aimed
   * by what the player is doing: raised while readying, swept down through a cut, thrust out with the tombak, held
   * across for a parry.
   */
  private stepHand(dt: number) {
    const fighting = !!this.swing || this.charge !== null || this.parryT > 0 || !!this.forcing || (!this.mounted && !this.swim && !!this.hostileNear(8));
    const was = this.drawnT > 0;
    this.drawnT = fighting ? 1.2 : Math.max(0, this.drawnT - dt);
    const drawn = this.drawnT > 0 && this.player.group.visible && !this.carrying && !this.swim && !this.climb;
    if (drawn !== was) this.showArms();
    const H = this.hand;
    H.group.visible = drawn;
    if (!drawn) return;
    const id = this.wallet.wield;
    H.keris.visible = id === "keris";
    H.tombak.visible = id === "tombak";
    H.parang.visible = id === "parang";
    // the hand's place: the rig's right-hand bone, else the plain figure's side
    const rig = this.saddleRig?.object.visible ? this.saddleRig : this.playerRig;
    if (rig !== this.handBoneOf) {
      this.handBoneOf = rig;
      this.handBone = null;
      rig?.object.traverse((o) => {
        if (!this.handBone && /(righthand|^handr)$/i.test(o.name.replace(/[^a-z]/gi, ""))) this.handBone = o;
      });
    }
    const at = new THREE.Vector3();
    if (this.handBone) this.handBone.getWorldPosition(at);
    else this.player.group.localToWorld(at.set(-0.32, 1.0, 0.3));
    // the aim: pitch 0 points the blade up, PI/2 straight ahead
    const w = this.wpn;
    let pitch = 0.75;
    let push = 0;
    let roll = 0;
    const sw = this.swing;
    if (sw) {
      const dur = sw.heavy ? w.heavyDur : w.dur;
      const hitAt = sw.heavy ? w.heavyHitAt : w.hitAt;
      const k = sw.t < hitAt ? sw.t / hitAt : 1 - (sw.t - hitAt) / Math.max(0.01, dur - hitAt);
      if (id === "tombak") {
        // a thrust: level, out and back
        pitch = Math.PI / 2;
        push = Math.max(0, k) * (sw.heavy ? 0.8 : 0.55);
      } else {
        // a cut: from raised behind down through the front
        const from = sw.heavy ? -0.9 : -0.3;
        const to = Math.PI / 2 + 0.5;
        pitch = sw.t < hitAt ? from + (to - from) * k : to - (to - 0.75) * (1 - k);
      }
    } else if (this.charge !== null) {
      // readying a heavy blow: drawn back, and further the longer it is held
      const k = Math.min(1, this.charge / w.hold);
      pitch = id === "tombak" ? Math.PI / 2 - 0.2 : 0.4 - 1.3 * k;
      push = id === "tombak" ? -0.35 * k : 0;
    } else if (this.parryT > 0) {
      pitch = 0.2;
      roll = Math.PI / 2 - 0.2;
    }
    const yaw = this.p.yaw;
    H.group.position.set(at.x + Math.sin(yaw) * push, at.y, at.z + Math.cos(yaw) * push);
    H.group.rotation.set(pitch, yaw, roll, "YXZ");
  }

  /** B / right stick click: the next blade owned. Not mid-strike. */
  private switchWeapon() {
    if (this.swing || this.charge !== null) return;
    this.wieldWeapon(nextWeapon(this.wallet.arms, this.wallet.wield));
  }
  /** Take this blade in hand (the pause menu's gear tab, or B). */
  wieldWeapon(id: WeaponId) {
    if (id !== "keris" && !this.wallet.arms.includes(id)) return;
    if (id === this.wallet.wield) return;
    this.setW({ ...this.wallet, wield: id });
    this.toast(hudMsg("play.toast.weapon." + id));
  }

  /** The kampung house nearest the open map's start is the player's: no family there, the peti inside. */
  private findOwnHome(w: World) {
    if (this.def.world !== "melaka" || !this.homes) return;
    const s = this.level.start;
    const h = w.housesNear(s.x, s.z, 400, new Set(["rumah_bujang", "rumah_serambi"]))[0];
    if (!h) return;
    this.homes.own = h.i;
    this.ownHome = { x: h.x, z: h.z };
    this.homesAt = null;
  }

  /** whoever is near enough to talk to (townsfolk, or someone at home who is not asleep or afraid) */
  private talkTarget(): Person | null {
    const p = this.p;
    let best: Person | null = null;
    let bd = 2.6;
    const look = (q: Person | null) => {
      if (!q || q.lie || q.cower || q.fear > 0) return;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < bd && Math.abs(q.y - p.y) < 1.6) {
        bd = d;
        best = q;
      }
    };
    this.crowd?.live.forEach(look);
    this.homes?.people.forEach(look);
    return best;
  }

  private canTalk() {
    return !!this.world && !this.chat && !this.swim && !this.horse && !this.boat && !this.carrying && !this.climb && !this.leap && !this.roll && !this.hostileNear(8);
  }

  /** T / d-pad up near someone: speak to them; with no one near, the saddlebags or the hold. */
  private tryTalk() {
    const q = this.canTalk() ? this.talkTarget() : null;
    if (!q) {
      const pk = this.packHere();
      if (pk) this.openStore(pk);
      else this.fishKey();
      return;
    }
    const f = dayFraction(this.dayT);
    const shopOpen = !!q.asset && q.asset in SHOPS && dayPart(f) === "day";
    const kind: "folk" | "shop" | "ulama" = shopOpen ? "shop" : q.asset === "rumah_ulama" ? "ulama" : "folk";
    const house = q.house ?? -1;
    const opts: ChatOpt[] = ["greet", "taunt", "way", "news"];
    if (kind === "shop" && !this.tauntedShops.has(house)) opts.push("trade");
    opts.push("bye");
    const p = this.p;
    if (q.house === undefined) q.idle = Math.max(q.idle, 8); // a passer-by stops to listen
    q.yaw = Math.atan2(p.x - q.x, p.z - q.z);
    p.yaw = yawTo(p, q);
    this.chat = { who: q, kind, shop: shopOpen ? q.asset! : null, house, opts, sel: kind === "shop" && opts.includes("trade") ? opts.indexOf("trade") : 0, line: [hudMsg(`chat.hello.${kind}`)], panel: null };
    this.hudTimer = 0;
  }

  /** E in one's own rumah: the peti; T on (or beside) the mount: the saddlebags; T in the sampan: its hold. */
  private openStore(store: Store = "peti") {
    this.chat = { who: null, kind: "peti", shop: null, house: this.homes?.own ?? -1, opts: [], sel: 0, line: [], panel: "store", store };
    this.hudTimer = 0;
  }
  /** the saddlebags or the hold within reach: riding and stood still, or on foot beside one's own mount */
  private packHere(): "pelana" | "petak" | null {
    if (!this.world || this.chat || this.swim || this.carrying || this.climb || this.leap || this.hostileNear(8)) return null;
    if (this.horse) return Math.abs(this.horse.speed) < 0.6 ? "pelana" : null;
    if (this.boat) return Math.abs(this.boat.speed) < 0.6 ? "petak" : null;
    const h = this.myHorse;
    if (h && h !== this.called?.h && dist2D(h, this.p) < h.spec.mount + 0.6) return "pelana";
    return null;
  }

  /** E inside someone else's house: go through it (once). A sleeping house may stir. */
  private rummage() {
    const h = this.homes?.lootable(this.p);
    if (!h || !this.homes) return;
    const loot = lootOf(h.asset, this.homes.rummage(h));
    this.setW(takeLoot(this.wallet, loot));
    const item = loot.items[0];
    if (!loot.pitis && !item) this.toast(hudMsg("play.toast.lootNone"));
    else if (item) this.toast(hudMsg(`play.toast.loot.${item}`, { pitis: loot.pitis }));
    else this.toast(hudMsg("play.toast.loot", { pitis: loot.pitis }));
  }

  private closeChat() {
    this.chat = null;
    this.hudTimer = 0;
  }

  private chatKey(code: string) {
    const c = this.chat!;
    if (c.panel) {
      if (["KeyX", "Backspace", "KeyT", "Escape", "KeyE"].includes(code)) {
        if (c.panel === "store") this.closeChat();
        else c.panel = null;
      }
      return;
    }
    const n = c.opts.length;
    if (/^Digit[1-9]$/.test(code) && Number(code.slice(5)) <= n) this.pickChat(Number(code.slice(5)) - 1);
    else if (["KeyW", "ArrowUp", "ToolPrev"].includes(code)) c.sel = (c.sel + n - 1) % n;
    else if (["KeyS", "ArrowDown", "PadDown", "ToolNext"].includes(code)) c.sel = (c.sel + 1) % n;
    else if (["KeyE", "Space", "Enter", "Mouse0"].includes(code)) this.pickChat(c.sel);
    else if (["KeyX", "Backspace", "KeyT"].includes(code)) this.closeChat();
  }

  /** Touch or a click on the talk panel. */
  chatPick(i: number) {
    if (this.chat && !this.chat.panel) this.pickChat(i);
  }
  /** Close the talk panel (or step back from the trade to the talk). */
  chatBack() {
    if (!this.chat) return;
    if (this.chat.panel === "trade") this.chat.panel = null;
    else this.closeChat();
    this.hudTimer = 0;
  }

  private pickChat(i: number) {
    const c = this.chat;
    if (!c) return;
    const o = c.opts[i];
    if (!o) return;
    c.sel = i;
    const n = this.chatN++;
    const p = this.p;
    if (o === "bye") this.closeChat();
    else if (o === "greet") {
      if (c.kind === "shop") this.greetedShops.add(c.house);
      c.line = [hudMsg(`chat.greet.${c.kind}.${n % 3}`)];
    } else if (o === "taunt") {
      for (const g of this.guards) if (!g.dead && dist2D(g, p) < 20) this.hear(g, p);
      const q = c.who;
      if (c.kind === "folk" && q && q.house === undefined) {
        // a passer-by takes offence and hurries off
        this.crowd?.scare(p, Math.hypot(q.x - p.x, q.z - p.z) + 0.3);
        this.toast(hudMsg(`chat.taunt.${n % 4}`));
        this.closeChat();
        return;
      }
      if (c.house >= 0) this.tauntedShops.add(c.house);
      c.opts = c.opts.filter((x) => x !== "trade" && x !== "taunt" && x !== "greet");
      c.sel = 0;
      c.line = [hudMsg(`chat.taunt.${n % 4}`)];
    } else if (o === "way") c.line = this.wayLine();
    else if (o === "news") c.line = [hudMsg(c.kind === "ulama" ? `chat.ulama.${n % 4}` : `chat.news.${n % 10}`)];
    else if (o === "trade") c.panel = "trade";
    this.hudTimer = 0;
  }

  /** the way to the map marker, else to the objective: which way and how far */
  private wayLine(): string[] {
    const p = this.p;
    const o = this.def.objective;
    const tgt: Vec2 | null | undefined = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    if (!this.dest && !tgt) return [hudMsg("chat.way.none")];
    const to: Vec2 = this.dest ?? tgt ?? this.level.exit;
    const dx = to.x - p.x;
    const dz = to.z - p.z;
    const d = Math.hypot(dx, dz);
    const lead = hudMsg(this.dest ? "chat.way.dest" : "chat.way.obj");
    if (d < 30) return [lead, hudMsg("chat.way.here")];
    return [lead, hudMsg(`dir.${compass(dx, dz)}`), d >= 1000 ? hudMsg("chat.way.km", { km: (d / 1000).toFixed(1) }) : hudMsg("chat.way.m", { m: Math.round(d / 10) * 10 })];
  }

  /** room on the belt for a bought tool */
  private beltRoom(id: ItemId) {
    const t = ITEMS[id].tool;
    if (t === "dart") return this.wallet.arms.includes("sumpit") ? DARTS_MAX - this.darts : 0;
    if (t === "torch") return TORCH.max - this.torches;
    return t === "knife" ? this.maxKnives - this.knives : t === "pepper" ? PEPPER_MAX - this.pepper : Infinity;
  }

  /** Buy one at the open shop. */
  tradeBuy(id: ItemId) {
    const c = this.chat;
    if (!c?.shop || c.panel !== "trade") return;
    const r = buy(this.wallet, c.shop, id, this.greetedShops.has(c.house), this.beltRoom(id));
    if (!r.ok) {
      c.line = [hudMsg(`chat.trade.${r.why}`)];
      this.hudTimer = 0;
      return;
    }
    const t = ITEMS[id].tool;
    if (t === "knife") this.knives++;
    else if (t === "pepper") this.pepper++;
    else if (t === "dart") this.darts++;
    else if (t === "torch") this.torches++;
    c.line = [hudMsg("chat.trade.bought")];
    this.setW(r.w);
  }
  /** Sell one to the open shop. */
  tradeSell(id: ItemId) {
    const c = this.chat;
    if (!c?.shop || c.panel !== "trade") return;
    const r = sell(this.wallet, c.shop, id);
    if (!r.ok) return;
    c.line = [hudMsg("chat.trade.sold")];
    this.setW(r.w);
  }
  /** Put one into the peti at home (into = true) or take one out; "pitis": all the coins. */
  stashItem(id: ItemId | "pitis", into: boolean) {
    if (this.chat?.panel !== "store") return;
    this.setW(stash(this.wallet, id, into, this.chat.store ?? "peti"));
  }
  /** Eat one from the bag (from the pause menu or a panel). */
  eatItem(id: ItemId) {
    if (this.hp >= this.maxHp) {
      this.toast(hudMsg("play.toast.notHungry"));
      return;
    }
    const r = eat(this.wallet, id);
    if (!r) return;
    this.hp = Math.min(this.maxHp, this.hp + r.heal);
    this.toast(hudMsg("play.toast.ate"));
    this.setW(r.w);
  }
  /** the wallet as it is now (the pause menu reads it) */
  walletNow(): Wallet {
    return this.wallet;
  }

  private chatHud(): ChatHud | null {
    const c = this.chat;
    if (!c) return null;
    const w = this.wallet;
    let panel: ChatHud["panel"] = null;
    if (c.panel === "trade" && c.shop) {
      const greeted = this.greetedShops.has(c.house);
      const sh = SHOPS[c.shop];
      panel = {
        kind: "trade",
        shop: c.shop,
        greeted,
        pitis: w.pitis,
        sells: sh.sells.map((id) => ({ id, price: buyPrice(id, greeted), ok: w.pitis >= buyPrice(id, greeted) && this.beltRoom(id) > 0 })),
        buys: sh.buys.map((id) => ({ id, price: sellPrice(id), n: w.bag[id] ?? 0 })),
      };
    } else if (c.panel === "store") {
      const st = c.store ?? "peti";
      panel = { kind: "store", store: st, pitis: w.pitis, petiPitis: w.petiPitis, bag: w.bag, held: w[st], bagLoad: load(w.bag), heldLoad: load(w[st]), heldCap: STORE_CAP[st] };
    }
    const who = c.kind === "peti" ? `chat.who.${c.store ?? "peti"}` : c.kind === "shop" && c.shop ? `chat.who.${c.shop}` : `chat.who.${c.kind}`;
    return { who: hudMsg(who), line: c.line, opts: c.opts, sel: c.sel, panel };
  }

  /** E held at a barred door, no fight on: start breaking its palang. */
  private startForce(): boolean {
    const d = this.homes?.barredNear(this.p);
    if (!d || this.carrying || !this.p.grounded || this.hostileNear(this.wpn.reach + 0.6)) return false;
    this.forcing = { door: d, t: 0, beat: 0, at: { x: this.p.x, z: this.p.z } };
    return true;
  }

  /** Each heave is loud (the guards near hear it); held long enough the palang snaps and the door is open for good. */
  private stepForce(dt: number) {
    const fz = this.forcing;
    if (!fz) return;
    const p = this.p;
    if (!(this.keys.has("KeyE") || this.keys.has("Mouse0")) || Math.hypot(p.x - fz.at.x, p.z - fz.at.z) > 0.8 || !fz.door.barred) {
      this.forcing = null;
      return;
    }
    fz.t += dt;
    fz.beat -= dt;
    p.yaw = yawTo(p, fz.door.mid);
    if (fz.beat <= 0) {
      fz.beat = HOMES.forceBeat;
      for (const g of this.guards) if (!g.dead && dist2D(g, p) < HOMES.forceHear) this.hear(g, p);
    }
    if (fz.t >= HOMES.force) {
      this.homes?.force(fz.door);
      this.forcing = null;
      this.toast(hudMsg("play.toast.forced"));
    }
  }

  /**
   * Horses for the open map: one by the start, and at the Istana's and the Bendahara's gates, each on the nearest
   * clear, dry, level spot to where it is meant to stand.
   */
  private worldHorses(w: World) {
    if (this.def.world !== "melaka") return;
    const ist = w.placesNear(-406.7, -366.7, 30, new Set(["istana"]))[0];
    const ben = w.placesNear(-646.7, -100, 60, new Set(["rumah_bendahara", "rumah_bendahara_1511"]))[0];
    const want: (Vec2 & { kind?: "gajah" })[] = [{ x: this.level.start.x + 9, z: this.level.start.z + 5 }];
    if (ist) want.push({ x: ist.x + 40, z: ist.z + 22 }, { x: ist.x - 38, z: ist.z + 26, kind: "gajah" }); // the Sultan's riding elephant, saddled by the Istana
    if (ben) want.push({ x: ben.x + 18, z: ben.z - 14 }, { x: ben.x + 21, z: ben.z - 11 });
    for (const at of want) {
      const big = at.kind === "gajah";
      const spot = this.clearSpot(w, at, 40, big ? 3.5 : 2, big ? 2.5 : 1.5);
      if (!spot) continue;
      const group = new THREE.Group();
      this.level.root.add(group);
      const yaw = Math.atan2(at.x - spot.x, at.z - spot.z) || 0.6;
      const h: Horse = { group, x: spot.x, y: terrainAt(spot.x, spot.z), z: spot.z, yaw, speed: 0, home: { x: spot.x, z: spot.z, yaw }, rig: null, kind: big ? "gajah" : "kuda", spec: big ? GAJAH_RIDE : HORSE };
      this.dressHorse(h);
      this.horses.push(h);
      if (!this.myHorse) this.myHorse = h;
    }
  }

  /** An animal's bite or charge: like a guard's blow, a heart lost and a knock back, unless the player rolls. */
  private animalHit(by: "buaya" | "gajah", from: Vec2) {
    if (this.roll || this.hurtT < 0.6) return;
    const p = this.p;
    this.hp = Math.max(0, this.hp - 1);
    this.feel.kick(KICK.hurt);
    this.hurtT = 0;
    this.hurtAnimT = 0.4;
    this.playerKick = "hit";
    this.rest = null;
    const d = dist2D(from, p) || 1;
    const k = by === "gajah" ? 2.5 : 0.8;
    const kx = p.x + ((p.x - from.x) / d) * k;
    const kz = p.z + ((p.z - from.z) / d) * k;
    if (by === "buaya" || !this.wet(kx, kz)) {
      p.x = kx;
      p.z = kz;
      pushOut(p, PLAYER_R, this.level.colliders, p.y);
    }
    this.toast(hudMsg(by === "buaya" ? "play.toast.buaya" : "play.toast.gajah"));
  }

  /** The animals: hens scattered by a running player squawk, and the guards near them come to look. */
  private stepFauna(dt: number) {
    if (!this.fauna) return;
    const p = this.p;
    // idle horses stand on the open map's ground (they were laid before it loaded, or stepped off by a rider)
    for (const h of this.horses) if (h !== this.horse && h !== this.called?.h) h.y = groundHeight(h.x, h.z, terrainAt(h.x, h.z) + 0.5, this.level.colliders);
    this.squawkT = Math.max(0, this.squawkT - dt);
    const ev = this.fauna.update(dt, p, p.running && p.moving, !!this.swim);
    for (const hit of ev.hits) this.animalHit(hit.by, hit);
    // elephants and buffalo are solid: the player is pushed off them
    if (!this.horse)
      for (const a of this.fauna.animals) {
        const r = KINDS[a.kind].solid;
        if (!r) continue;
        const dx = p.x - a.x;
        const dz = p.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < r + PLAYER_R && d > 1e-3) {
          p.x = a.x + (dx / d) * (r + PLAYER_R);
          p.z = a.z + (dz / d) * (r + PLAYER_R);
        }
      }
    for (const at of ev.squawks) {
      let heard = false;
      for (const g of this.guards)
        if (!g.dead && dist2D(g, at) < FAUNA.squawkRange) {
          this.hear(g, p);
          heard = true;
        }
      if (heard && this.squawkT <= 0) {
        this.squawkT = 20;
        this.toast(hudMsg("play.toast.squawk"));
      }
    }
  }

  /** A killing seen by the townsfolk: they run, and the guards near any of them hear the scream. */
  private witness(at: Vec2) {
    const seen = this.crowd?.scare(at, 22) ?? [];
    if (!seen.length) return false;
    let heard = false;
    for (const g of this.guards)
      if (!g.dead && seen.some((q) => dist2D(g, q) < 40)) {
        this.hear(g, at);
        heard = true;
      }
    return heard;
  }

  /**
   * The guards' map reaches out to sea so the ship's crew can patrol its deck; the open sea itself (past the jetty's
   * end) is water, so no one walks on it.
   */
  private navBounds() {
    const b = this.level.bounds;
    // the open map lays its own grid round the player (worldNavTick); this small one round the start is a stand-in
    if (this.def.world) {
      const s = this.level.start;
      return { ...b, minX: s.x - 20, maxX: s.x + 20, minZ: s.z - 20, maxZ: s.z + 20, water: [] };
    }
    const minZ = b.minZ - SWIM.seaReach;
    return { ...b, minZ, water: [...b.water, { minX: b.minX - 1, maxX: b.maxX + 1, minZ: minZ - 1, maxZ: b.minZ }] };
  }

  /** in the sea: past the shoreline */
  private inSea(_x: number, z: number) {
    return z < this.level.bounds.jettyZ - 0.1;
  }

  /** water under this spot (rivers, pools, the sea), decks and boats or not */
  private waterAt(x: number, z: number) {
    if (this.world) return this.world.swimmable(x, z);
    return this.level.bounds.water.some((a) => inArea(a, x, z, 0.1)) || this.inSea(x, z);
  }

  /** a step here lands in the water: water below, and no jetty, deck or hull underfoot */
  private intoWater(x: number, z: number) {
    return this.tideWet(x, z) && groundHeight(x, z, this.p.y, this.level.colliders) < this.waterY(x, z) + 0.05;
  }
  /** height of the water surface here: y = 0 on the district maps, the river or sea level on the open map */
  private waterY(x: number, z: number) {
    return this.world ? (this.world.waterLevel(x, z) ?? 0) : 0;
  }

  // ---- pasang surut (tide.ts). Only the player feels the mud and the flood: guards keep to the nav grid and waterAt.
  private tideTick() {
    this.tide = tideAt(this.run.time, tidePhase(this.def.id));
    const st = this.tide.state;
    if (st === this.tideSaid) return;
    const first = this.tideSaid === null;
    this.tideSaid = st;
    if (first || this.toastT > 0 || (st !== "surut" && st !== "pasang")) return;
    this.toast(hudMsg(st === "surut" ? "play.toast.surut" : "play.toast.pasang"));
  }
  private tideMap(): TideMap {
    const b = this.level.bounds;
    return { shoreZ: this.def.shoreZ, minX: b.minX, maxX: b.maxX, rivers: b.water.filter((a) => isTidal({ w: a.maxX - a.minX })) };
  }
  private onMud(x: number, z: number) {
    return onMudflat(this.tideMap(), this.tide.k, x, z);
  }
  /** the player's feet are in the mud (not on a deck or a roof above it) */
  private get mudUnderfoot() {
    return this.p.y < 0.1 && !this.swim && this.onMud(this.p.x, this.p.z);
  }
  /** water for the player: the map's water and the tide's flood, less the bared mud */
  private tideWet(x: number, z: number) {
    return (this.waterAt(x, z) || inFlood(this.tideMap(), this.tide.k, x, z)) && !this.onMud(x, z);
  }
  /** on the shore mud the ground slopes down under the sea (off decks and hulls, which stand above it) */
  private mudGround(x: number, z: number, g: number) {
    return g < 0.05 && z < this.def.shoreZ && this.onMud(x, z) ? seaMudY(this.def.shoreZ - z) + 0.02 : g;
  }
  /** climbing out of the water: a little higher at the top of the tide */
  private get swimReach() {
    return SWIM.climbRise + TIDE.reach * floodShare(this.tide.k);
  }

  /** over a river and off every bridge or jetty */
  private wet(x: number, z: number) {
    // the open map: deep water with no deck over it (the bridge, a jetty)
    if (this.world) return this.world.swimmable(x, z) && groundHeight(x, z, this.p.y + 1, this.level.colliders) < this.waterY(x, z) + 0.05;
    return isWet(this.level.bounds, x, z, 0.1, 0.1);
  }

  private tryJumpOrClimb() {
    if (this.swim) {
      // from the water: up onto a jetty, deck, prahu or the ship's side
      if (!this.climb && !this.swim.under && this.tryClimb(this.swimReach)) this.swim = null;
      return;
    }
    if (this.climb || this.leap || this.mounted) return;
    if (this.tryClimb()) return;
    if (this.p.grounded) {
      this.p.vy = 7.2;
      this.p.grounded = false;
    }
  }

  /** Vault / climb onto a ledge in front of the player (up to ~3.7 m). */
  private tryClimb(maxRise = 3.7): boolean {
    const t = this.findClimb(maxRise);
    if (!t) return false;
    const p = this.p;
    const h = t.y - p.y;
    this.climb = {
      t: 0,
      dur: 0.35 + h * 0.13,
      from: new THREE.Vector3(p.x, p.y, p.z),
      to: new THREE.Vector3(t.x, t.y, t.z),
    };
    p.vy = 0;
    return true;
  }

  /** The ledge the player faces and could climb (rise above the feet at most maxRise): where they would land. */
  private findClimb(maxRise: number): { x: number; y: number; z: number } | null {
    if (this.climb) return null;
    const p = this.p;
    const dx = Math.sin(p.yaw);
    const dz = Math.cos(p.yaw);
    let best: Box | null = null;
    for (const reach of [0.5, 0.85]) {
      const px = p.x + dx * (PLAYER_R + reach);
      const pz = p.z + dz * (PLAYER_R + reach);
      for (const b of this.level.colliders) {
        if (b.ramp || b.maxY <= p.y + STEP_H || b.maxY > p.y + maxRise) continue;
        // standing under a raised floor: do not climb up through it
        if (b.minY > p.y && p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ) continue;
        if (px < b.minX - 0.05 || px > b.maxX + 0.05 || pz < b.minZ - 0.05 || pz > b.maxZ + 0.05) continue;
        if (!best || b.maxY < best.maxY) best = b;
      }
      if (best) break;
    }
    if (!best) return null;
    const tx = clamp(p.x + dx * (PLAYER_R + 0.95), best.minX + 0.5, best.maxX - 0.5);
    const tz = clamp(p.z + dz * (PLAYER_R + 0.95), best.minZ + 0.5, best.maxZ - 0.5);
    return { x: tx, y: best.maxY, z: tz };
  }

  // ------------------------------------------------------------------ guards

  private hear(g: Guard, src: Vec2 & { y?: number }) {
    if (g.brain.state === "alert") return;
    g.noiseFlag = true;
    g.investigate = { x: src.x, z: src.z };
    g.investigateY = src.y ?? 0;
  }

  private updateGuard(g: Guard, dt: number, stance: { crouched: boolean; running: boolean }) {
    if (g.dead) {
      g.fall = Math.min(1, g.fall + dt * 3);
      if (g.carried) {
        g.x = this.p.x;
        g.z = this.p.z;
        g.y = this.p.y + 0.9;
      }
      return;
    }
    const p = this.p;
    const L = this.level;
    if (this.world && g.brain.state === "patrol" && !g.climb && g.stun <= 0 && dist2D(g, p) > FAR_AI) {
      this.farPatrol(g, dt);
      return;
    }

    // gravity: guards that walk off a roof drop to the ground
    if (!g.climb) {
      const gh = groundHeight(g.x, g.z, g.y, this.guardBoxes);
      if (g.y > gh + 0.01) {
        g.vy -= 20 * dt;
        g.y = Math.max(gh, g.y + g.vy * dt);
      } else {
        if (g.vy < -3) g.agent.reset(); // dropped off a roof: the old path is on the wrong layer
        g.y = gh;
        g.vy = 0;
      }
    }

    g.atkCd = Math.max(0, g.atkCd - dt);
    if (g.stagger > 0 || g.flinch > 0) {
      g.stagger = Math.max(0, g.stagger - dt);
      g.flinch = Math.max(0, g.flinch - dt);
      if (g.stagger <= 0) g.parried = false;
      return;
    }
    if (g.stun > 0) {
      g.atk = null;
      g.stun -= dt;
      g.meter = Math.max(0, g.meter - dt * 0.3);
      if (g.stun <= 0) {
        g.brain = { state: "suspicious", timer: 0 };
        g.investigate = { x: p.x, z: p.z };
        g.investigateY = p.y;
      }
      return;
    }

    // ---- senses
    const alertNow = g.brain.state === "alert";
    const eye = { x: g.x, y: g.y + 1.7, z: g.z };
    const chest = { x: p.x, y: p.y + (stance.crouched ? 0.6 : 1.1), z: p.z };
    // wayang: a shadow on the screen is seen from further and sooner (VIS itself when there is none)
    const vis0 = shadowVision(VIS, this.shade);
    // a guard's own torch: he sees by its light as by day
    const byTorch = !!g.torch?.visible && dist2D(g, p) < TORCH.see;
    const vis = this.sightMul < 1 && !byTorch ? { ...vis0, range: vis0.range * this.sightMul } : vis0;
    const seen = canSee(eye, g.yaw, chest, vis, L.occluders, this.hidden);
    g.seesPlayer = seen;
    if (seen) {
      g.lastKnown = { x: p.x, z: p.z };
      g.lastKnownY = p.y;
      g.meter = alertNow ? 1 : stepMeter(g.meter, true, detectionRate(dist2D(g, p), vis.range, stance) * vis.rate * this.mods.detect * this.pantun.detectMul(g) * this.kapitanLight(), dt);
    } else {
      g.meter = stepMeter(g.meter, false, 0, dt, alertNow || g.brain.state === "search" ? 0.1 : 0.25);
    }

    // ---- bodies: a guard whose cone catches a downed guard investigates, then raises the alarm
    const prev = g.brain.state;
    const found = alertNow ? false : this.noticeBodies(g, eye, dt);

    // ---- brain
    g.brain = stepBrain(g.brain, { meter: g.meter, seesPlayer: seen, heardNoise: g.noiseFlag }, dt);
    const noisePoint = g.noiseFlag ? g.investigate : null;
    g.noiseFlag = false;
    const now = g.brain.state;
    if (now !== "alert") g.atk = null;
    if (now !== prev) {
      // the marker pops when he notices (suspicious or alert) and shrinks away when he gives up
      if (now === "suspicious" || now === "alert" || now === "patrol") g.pop = { t: 0, gain: now !== "patrol" };
      if (now === "alert") this.feel.kick(KICK.spotted);
      if (now === "alert") this.say(g, found ? "body" : "alert");
      else if (now === "suspicious") this.say(g, "suspicious");
      else if (now === "search") this.say(g, "search");
      else if (now === "patrol") this.say(g, "giveup");
      if (now === "alert") {
        this.run.alerts++;
        this.chron.add({ k: "spotted", body: found, target: g.isTarget });
        this.dalang.cue(found ? "body" : "spotted");
        if (this.def.undetected) this.detected = true;
        g.meter = 1;
        if (!g.lastKnown) {
          g.lastKnown = { x: p.x, z: p.z };
          g.lastKnownY = p.y;
        }
        this.toast(found ? hudMsg("play.toast.bodyFound") : g.isTarget ? (missionText(this.lang, this.def, "targetSpotted") ?? hudMsg("play.toast.spotted")) : hudMsg("play.toast.spotted"));
        for (const o of this.guards) {
          if (o !== g && !o.dead && o.stun <= 0 && o.brain.state !== "alert" && dist2D(o, g) < 14) {
            o.brain = forceAlert();
            o.meter = 1;
            o.lastKnown = g.lastKnown;
            o.lastKnownY = g.lastKnownY;
          }
        }
      } else if (now === "patrol") {
        g.meter = 0;
        g.investigate = null;
        let bi = 0;
        let bd = Infinity;
        g.waypoints.forEach((w, i) => {
          const d = dist2D(g, w);
          if (d < bd) {
            bd = d;
            bi = i;
          }
        });
        g.wp = bi;
      } else if (now === "suspicious") {
        g.investigate = noisePoint ?? g.lastKnown ?? g.investigate;
        if (!noisePoint && g.lastKnown) g.investigateY = g.lastKnownY;
      }
    }

    // ---- movement per state
    if (g.climb) {
      this.advanceClimb(g, dt);
      return;
    }
    switch (g.brain.state) {
      case "patrol": {
        const w = g.waypoints[g.wp];
        if (g.wait > 0) {
          g.wait -= dt;
          g.yaw += Math.sin(this.time * 1.3 + g.id) * dt * 0.8;
        } else if (this.navMove(g, w, w.y ?? 0, 1.7, dt, 4) < 0.5) {
          g.wp = (g.wp + 1) % g.waypoints.length;
          g.wait = 1.2;
        }
        break;
      }
      case "suspicious": {
        if (seen) this.turnToward(g, yawTo(g, p), 6, dt);
        else {
          const pt = g.investigate ?? g.lastKnown;
          if (pt && dist2D(g, pt) > 2) this.navMove(g, pt, g.investigate ? g.investigateY : g.lastKnownY, 1.3, dt, 5);
          else g.yaw += Math.sin(this.time * 2 + g.id) * dt * 1.5;
        }
        break;
      }
      case "alert": {
        if (this.fight(g, dt)) break;
        const pt = g.lastKnown ?? { x: p.x, z: p.z };
        const ptY = g.lastKnown ? g.lastKnownY : p.y;
        if (dist2D(g, pt) > 1.0 || ptY > g.y + 0.6) this.chase(g, pt, ptY, 4.0, dt, 9);
        else this.turnToward(g, yawTo(g, p), 9, dt);
        break;
      }
      case "search": {
        const pt = g.lastKnown;
        if (pt && (dist2D(g, pt) > 1.2 || g.lastKnownY > g.y + 0.6)) this.chase(g, pt, g.lastKnownY, 2.4, dt, 6);
        else g.yaw += 1.4 * dt;
        break;
      }
    }
  }

  /** A guard far from the player on the open map: round his waypoints on the terrain, seeing and hearing nothing. */
  private farPatrol(g: Guard, dt: number) {
    g.seesPlayer = false;
    g.atk = null;
    const w = g.waypoints[g.wp];
    if (g.wait > 0) g.wait -= dt;
    else if (this.moveToward(g, w, 1.7, dt, 4) < 0.5) {
      g.wp = (g.wp + 1) % g.waypoints.length;
      g.wait = 1.2;
    }
    g.y = terrainAt(g.x, g.z);
    g.vy = 0;
  }

  /** Pursue a point (possibly on a roof) along the nav graph, climbing links where the path says so. */
  private chase(g: Guard, pt: Vec2, ptY: number, speed: number, dt: number, turn: number) {
    return this.navMove(g, pt, ptY, speed, dt, turn);
  }

  /**
   * Walk toward a world point using A* over the nav grid. Falls back to straight-line
   * movement if navigation has nothing to offer. Returns the remaining distance.
   */
  private navMove(g: Guard, pt: Vec2, ptY: number, speed: number, dt: number, turn: number): number {
    // the open map: the grid round the player (worldNavTick), in heights above navBase; outside it, straight at
    // the point, sliding round walls
    if (this.world) {
      const n = this.worldNav;
      const h = NAV_SPAN / 2 - 1;
      if (!n || Math.abs(g.x - n.x) > h || Math.abs(g.z - n.z) > h) return this.moveToward(g, pt, speed, dt, turn);
      const c = g.agent.update({ x: g.x, y: g.y - this.navBase(g.x, g.z), z: g.z }, { x: pt.x, y: ptY - this.navBase(pt.x, pt.z), z: pt.z }, dt);
      if (c.kind === "walk") {
        this.moveToward(g, c.to, speed, dt, turn);
        return dist2D(g, pt);
      }
      if (c.kind === "climb") {
        const k = c.link.keys[0];
        g.climb = { t: 0, dur: climbDuration(c.link.keys), link: c.link, off: this.navBase(k.x, k.z) };
        g.vy = 0;
        if (c.link.up) g.yaw = c.link.faceYaw;
        return dist2D(g, pt);
      }
      // the grid cannot reach it (up a house's stairs, through a narrow door): the last few metres straight
      if (c.kind === "arrived") return !c.reachable && dist2D(g, pt) < 6 ? this.moveToward(g, pt, speed, dt, turn) : Math.min(dist2D(g, pt), 0.4);
      if (c.kind === "wait") return dist2D(g, pt);
      return this.moveToward(g, pt, speed, dt, turn);
    }
    const cmd = g.agent.update({ x: g.x, y: g.y, z: g.z }, { x: pt.x, y: ptY, z: pt.z }, dt);
    const d = dist2D(g, pt);
    switch (cmd.kind) {
      case "walk":
        this.moveToward(g, cmd.to, speed, dt, turn);
        return d;
      case "climb":
        g.climb = { t: 0, dur: climbDuration(cmd.link.keys), link: cmd.link };
        g.vy = 0;
        if (cmd.link.up) g.yaw = cmd.link.faceYaw;
        return d;
      case "wait":
        return d;
      case "arrived":
        return Math.min(d, 0.4);
      case "fallback":
        return this.moveToward(g, pt, speed, dt, turn);
    }
  }

  /** What the open map's walking grid measures heights from here: the water's surface over deep water, else the ground. */
  private navBase(x: number, z: number) {
    const w = this.world;
    if (!w) return 0;
    return w.swimmable(x, z) ? (w.waterLevel(x, z) ?? 0) : terrainAt(x, z);
  }

  /** what guards stand on and bump into: on the open map the wider set gathered for their grid, when there is one */
  private get guardBoxes() {
    return this.worldNav?.boxes ?? this.level.colliders;
  }

  private advanceClimb(g: Guard, dt: number) {
    const c = g.climb;
    if (!c) return;
    c.t += dt;
    const q = sampleClimb(c.link.keys, c.t);
    g.x = q.x;
    g.y = q.y + (c.off ?? 0);
    g.z = q.z;
    if (c.t >= c.dur) {
      g.climb = null;
      g.agent.finishClimb();
    }
  }

  /** Look for undiscovered bodies in the cone. Returns true on the frame the guard discovers one. */
  private noticeBodies(g: Guard, eye: { x: number; y: number; z: number }, dt: number): boolean {
    let seen: Guard | null = null;
    let sd = Infinity;
    for (const b of this.guards) {
      if (!b.dead || b.carried || b.discovered) continue;
      const hidden = isBodyHidden(b, this.level.hides);
      if (!canSeeBody(eye, g.yaw, b, VIS, this.level.occluders, hidden, b.y)) continue;
      const d = dist2D(g, b);
      if (d < sd) {
        sd = d;
        seen = b;
      }
    }
    if (seen) g.bodyTarget = seen;
    g.bodyMeter = stepBodyMeter(g.bodyMeter, !!seen, seen ? sd : BODY.range, dt);
    const t = g.bodyTarget;
    if (!t || t.discovered || !t.dead) return false;
    const r = bodyReaction(g.bodyMeter);
    if (r === "discovered") {
      t.discovered = true;
      g.bodyMeter = 0;
      g.bodyTarget = null;
      g.brain = forceAlert();
      g.lastKnown = { x: t.x, z: t.z };
      g.lastKnownY = t.y;
      return true;
    }
    if (r === "suspicious") {
      g.noiseFlag = true;
      g.investigate = { x: t.x, z: t.z };
      g.investigateY = t.y;
    }
    return false;
  }

  private turnToward(g: Guard, target: number, rate: number, dt: number) {
    g.yaw += clamp(wrapAngle(target - g.yaw), -rate * dt, rate * dt);
  }

  /** Turn then walk toward `pt`; returns the remaining distance. */
  private moveToward(g: Guard, pt: Vec2, speed: number, dt: number, turnRate: number) {
    const want = yawTo(g, pt);
    this.turnToward(g, want, turnRate, dt);
    const d = dist2D(g, pt);
    if (Math.abs(wrapAngle(want - g.yaw)) < 0.9) {
      const step = Math.min(speed * dt, d);
      const ox = g.x;
      const oz = g.z;
      g.x += Math.sin(g.yaw) * step;
      g.z += Math.cos(g.yaw) * step;
      pushOut(g, 0.45, this.guardBoxes, g.y);
      // guards never wade or swim: a step off a deck, a jetty or a bank into the water is refused
      if (this.waterAt(g.x, g.z) && groundHeight(g.x, g.z, g.y, this.guardBoxes) < this.waterY(g.x, g.z) + 0.05) {
        g.x = ox;
        g.z = oz;
      }
    }
    return d;
  }

  // ------------------------------------------------------------------ actions

  /** Who E would kill: a guard within reach from behind, or failing that one below the player to leap onto. */
  private takedownTarget(): { guard: Guard | null; near: boolean; air: boolean } {
    const p = this.p;
    let best: Guard | null = null;
    let near = false;
    for (const g of this.guards) {
      if (g.dead) continue;
      const d = dist2D(g, p);
      if (d > 2.0 || Math.abs(p.y - g.y) > 1.8) continue;
      near = true;
      const ok = g.stun > 0 || g.stagger > 0 || (g.brain.state !== "alert" && isBehind(g, g.yaw, p));
      if (ok && (!best || d < dist2D(best, p))) best = g;
    }
    if (best || !p.grounded || this.carrying) return { guard: best, near, air: false };
    // nobody looks up: from above, facing does not matter, only that he has not spotted the player
    for (const g of this.guards) {
      if (g.dead || g.climb || (g.brain.state === "alert" && g.stun <= 0)) continue;
      if (!canAirAssassinate(p, g, this.level.colliders, this.mods.airDrop)) continue;
      if (!best || dist2D(g, p) < dist2D(best, p)) best = g;
    }
    return { guard: best, near, air: !!best };
  }

  private tryTakedown() {
    if (this.boat) {
      this.goAshore();
      return;
    }
    if (this.horse) {
      this.dismount();
      return;
    }
    if (this.swim) {
      // from the water the only thing to do is climb into a sampan
      const b = this.nearBoat();
      if (b) this.board(b);
      return;
    }
    if (this.climb || this.leap || this.carrying) return;
    if (this.nearCharm() && this.charm) {
      this.charmFound = true;
      this.charmPopT = 0; // the mesh pops and then hides itself (render)
      this.feel.kick(KICK.charm);
      this.toast(hudMsg("play.toast.charm", { name: this.charm.name }));
      this.cb.onAmulet?.(this.charm.id);
      this.chron.add({ k: "charm", name: this.charm.name });
      return;
    }
    if (this.nearLoot()) {
      this.taken = true;
      if (this.loot) this.loot.visible = false;
      this.completeObjective();
      return;
    }
    const { guard, air } = this.inSanctuary() ? { guard: null, air: false } : this.takedownTarget();
    if (!guard) {
      if (this.pantun.tryOpen(this.p)) {
        this.hudTimer = 0;
        return;
      }
      const rider = this.nearRider();
      if (rider) {
        this.pullRider(rider);
        return;
      }
      const body = this.nearCarcass();
      if (body) {
        this.takeCarcass(body);
        return;
      }
      const prey = this.preyAhead(this.wpn.reach + 0.4);
      if (prey && !this.swing) {
        this.p.yaw = yawTo(this.p, prey);
        this.swing = { t: 0, hit: false, heavy: false };
        this.stabT = this.wpn.dur;
        this.playerKick = "stab";
        return;
      }
      const b = this.nearBoat();
      const h = b ? null : this.nearHorse();
      if (b) this.board(b);
      else if (h) this.mountHorse(h);
      else if (this.homes?.atOwn(this.p)) this.openStore();
      else if (this.homes?.lootable(this.p) && !this.hostileNear(8)) this.rummage();
      else if (!this.startForce()) this.startCharge();
      return;
    }
    if (air) {
      const p = this.p;
      this.leap = { t: 0, dur: leapDuration(p.y - guard.y), from: new THREE.Vector3(p.x, p.y, p.z), guard };
      p.vy = 0;
      return;
    }
    if (guard.parried && guard.stagger > 0 && this.p.grounded && Math.abs(guard.y - this.p.y) < 0.5) {
      this.startLock(guard);
      return;
    }
    this.killGuard(guard, guard.stagger > 0 ? "counter" : "silent");
  }

  /** E on a guard still reeling from a parry: his arm is taken and locked, and then he is finished (kunci.ts) */
  private startLock(g: Guard) {
    const p = this.p;
    const to = lockSpot(p, g);
    const free = { x: to.x, z: to.z };
    pushOut(free, PLAYER_R, this.level.colliders, g.y);
    // no room for him there (a wall, the water): the lock is made where they stand
    const fits = !this.wet(to.x, to.z) && dist2D(free, to) < 0.1 && dist2D(g, to) < KUNCI.pull;
    this.kuncian = { g, t: 0, from: { x: g.x, z: g.z }, to: fits ? to : { x: g.x, z: g.z } };
    this.swing = null;
    this.charge = null;
    this.parryT = 0;
    this.stabT = 0;
    this.crouchToggle = false;
    this.feel.kick(KICK.parry);
  }

  private stepLock(dt: number) {
    const l = this.kuncian!;
    const { g } = l;
    const p = this.p;
    if (g.dead) {
      this.kuncian = null;
      return;
    }
    l.t += dt;
    const k = clamp(l.t / KUNCI.settle, 0, 1);
    g.x = l.from.x + (l.to.x - l.from.x) * k;
    g.z = l.from.z + (l.to.z - l.from.z) * k;
    p.yaw = yawTo(p, g);
    g.yaw = yawTo(g, p);
    g.atk = null;
    g.stagger = Math.max(g.stagger, 0.5);
    if (l.t >= KUNCI.dur) {
      this.kuncian = null;
      this.killGuard(g, "counter");
    }
  }

  // ------------------------------------------------------------------ boats

  /** Take the level's sampans, and work out which decks they cannot pass under. */
  private takeBoats() {
    this.boats = this.level.boats.map((b) => ({ ...b, speed: 0, home: { x: b.x, z: b.z, yaw: b.yaw } }));
    this.boat = null;
    for (const b of this.boats) this.dressBoat(b);
    const { water, decks } = this.level.bounds;
    const spans = (d: (typeof decks)[number]) =>
      water.some((w) => (d.minZ <= w.minZ && d.maxZ >= w.maxZ) || (d.minX <= w.minX && d.maxX >= w.maxX));
    this.boatBlockers = decks.filter((d) => !spans(d));
  }

  /** Bow, middle and stern all on open water, clear of the banks, jetties and the map edge. */
  private boatFits(x: number, z: number, yaw: number) {
    const b = this.level.bounds;
    for (const t of [-2, 0, 2]) {
      const px = x + Math.sin(yaw) * t;
      const pz = z + Math.cos(yaw) * t;
      if (px < b.minX + 0.8 || px > b.maxX - 0.8) return false;
      if (!b.water.some((w) => inArea(w, px, pz, -0.7))) return false;
      if (this.boatBlockers.some((d) => inArea(d, px, pz, 0.8))) return false;
    }
    return true;
  }

  /** The stick or WASD points where to go (camera-relative, like walking); the sampan turns toward it and paddles on. */
  private paddle(dt: number, fwd: number, str: number, len: number, sprint: boolean) {
    const b = this.boat!;
    const p = this.p;
    if (len > 0) {
      const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
      const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
      const diff = wrapAngle(Math.atan2(mx, mz) - b.yaw);
      b.yaw += clamp(diff, -BOAT.turn * dt, BOAT.turn * dt);
      // slow while turning hard, so a sharp turn pivots instead of sweeping wide
      const want = (sprint ? BOAT.fast : BOAT.speed) * Math.max(0.15, Math.cos(diff));
      b.speed += clamp(want - b.speed, -BOAT.accel * dt, BOAT.accel * dt);
    } else b.speed += clamp(-b.speed, -BOAT.drag * dt, BOAT.drag * dt);
    const nx = b.x + Math.sin(b.yaw) * b.speed * dt;
    const nz = b.z + Math.cos(b.yaw) * b.speed * dt;
    if (this.boatFits(nx, nz, b.yaw)) {
      b.x = nx;
      b.z = nz;
    } else if (this.boatFits(nx, b.z, b.yaw)) b.x = nx;
    else if (this.boatFits(b.x, nz, b.yaw)) b.z = nz;
    else b.speed *= 0.3;
    Object.assign(p, { x: b.x, y: BOAT.seatY, z: b.z, vy: 0, grounded: true, yaw: b.yaw, moving: Math.abs(b.speed) > 0.3 });
  }

  private nearBoat(): Boat | null {
    const p = this.p;
    if (this.carrying || !p.grounded || p.y > 1.2) return null;
    let best: Boat | null = null;
    for (const b of this.boats) if (dist2D(b, p) < BOAT.board && (!best || dist2D(b, p) < dist2D(best, p))) best = b;
    return best;
  }

  private board(b: Boat) {
    this.swim = null;
    this.boat = b;
    b.speed = 0;
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    this.toast(hudMsg("play.toast.sampanIn"));
  }

  /** A dry spot beside the boat to step out onto (bank or deck), or null when the boat is out in the stream. */
  private shoreSpot(): { x: number; y: number; z: number } | null {
    return this.boat ? this.stepOffSpot(this.boat, 0) : null;
  }

  /** A clear dry spot beside something the player sits on (a sampan, a horse), near ground level `groundY`. */
  private stepOffSpot(b: { x: number; z: number; yaw: number }, groundY: number, wide = 0): { x: number; y: number; z: number } | null {
    const C = this.level.colliders;
    const B = this.level.bounds;
    const fx = Math.sin(b.yaw);
    const fz = Math.cos(b.yaw);
    const cands: [number, number][] = [];
    for (const d of [1.4, 2.0, 2.6]) for (const t of [0, -1, 1]) for (const s of [-1, 1]) cands.push([s * (d + wide), t]);
    for (const t of [3, -3]) cands.push([0, t * (1 + wide)]);
    for (const [side, along] of cands) {
      const x = b.x + fz * side + fx * along;
      const z = b.z - fx * side + fz * along;
      if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ || this.wet(x, z)) continue;
      const y = groundHeight(x, z, groundY + 1.0, C);
      if (y > groundY + 0.45) continue;
      const q = { x, z };
      pushOut(q, PLAYER_R, C, y);
      if (Math.hypot(q.x - x, q.z - z) > 0.01) continue;
      return { x, y, z };
    }
    return null;
  }

  private goAshore() {
    const s = this.shoreSpot();
    if (!s) {
      this.toast(hudMsg("play.toast.sampanFar"));
      return;
    }
    const b = this.boat!;
    b.speed = 0;
    this.boat = null;
    Object.assign(this.p, { ...s, vy: 0, grounded: true, moving: false });
  }

  // ------------------------------------------------------------------ horses

  /** on a boat or a horse, or swimming: no jumping, rolling, striking or carrying */
  private get mounted() {
    return !!this.boat || !!this.horse || !!this.swim;
  }

  /** Put the level's horses out, each with a model (or a block horse while none is loaded). */
  /** Replace the built-in jungle trees and ferns with the loaded models, if any. */
  private dressFoliage() {
    this.dressRocks();
    const m = this.plantModels;
    const fo = this.level.foliage;
    if (!m) return;
    if (m.trees.length && fo.trees.length) {
      fo.treeGroup.clear();
      m.trees.forEach((model, k) => fo.treeGroup.add(instanceModel(model, fo.trees.filter((_, i) => i % m.trees.length === k), true)));
    }
    if (m.fern && fo.ferns.length) {
      fo.fernGroup.clear();
      fo.fernGroup.add(instanceModel(m.fern, fo.ferns, false));
    }
  }

  private dressRocks() {
    const ms = this.rockModels;
    const fo = this.level.foliage;
    if (!ms.length || !fo.rocks.length) return;
    fo.rockGroup.clear();
    ms.forEach((model, k) => fo.rockGroup.add(instanceModel(model, fo.rocks.filter((r) => r.kind % ms.length === k), true)));
  }

  private takeHorses() {
    this.horse = null;
    this.horses = (this.def.horses ?? []).map((d) => {
      const group = new THREE.Group();
      this.level.root.add(group);
      const h: Horse = { group, x: d.x, y: 0, z: d.z, yaw: d.rotY, speed: 0, home: { x: d.x, z: d.z, yaw: d.rotY }, rig: null, kind: "kuda", spec: HORSE };
      this.dressHorse(h);
      return h;
    });
  }

  private dressHorse(h: Horse) {
    h.rig?.dispose?.();
    h.group.clear();
    h.rig = h.kind === "gajah" ? gajahRig() : buildHorse();
    h.group.add(h.rig.object);
  }

  private dressBoat(b: Boat) {
    if (!this.boatModel) return;
    b.group.clear();
    const c = this.boatModel.clone();
    c.position.y = BOAT.modelY;
    b.group.add(c);
  }

  /** Like walking, the stick or WASD points where to go; the horse turns toward it, walks, or gallops with Shift. */
  private ride(dt: number, fwd: number, str: number, len: number, sprint: boolean) {
    const h = this.horse!;
    const M = h.spec;
    const p = this.p;
    const C = this.level.colliders;
    const B = this.level.bounds;
    if (len > 0 && this.autoRide) this.autoRide = null;
    const auto = this.autoRide ? this.autoSteer(h, dt) : null;
    if (auto) {
      const diff = wrapAngle(auto.yaw - h.yaw);
      h.yaw += clamp(diff, -M.turn * dt, M.turn * dt);
      const want = auto.speed * Math.max(0.25, Math.cos(diff));
      h.speed += clamp(want - h.speed, -M.drag * dt, M.accel * dt);
    } else if (len > 0) {
      const mx = Math.sin(this.camYaw) * fwd - Math.cos(this.camYaw) * str;
      const mz = Math.cos(this.camYaw) * fwd + Math.sin(this.camYaw) * str;
      const diff = wrapAngle(Math.atan2(mx, mz) - h.yaw);
      h.yaw += clamp(diff, -M.turn * dt, M.turn * dt);
      const want = (sprint ? M.gallop : M.walk) * Math.max(0.2, Math.cos(diff));
      h.speed += clamp(want - h.speed, -M.drag * dt, M.accel * dt);
    } else h.speed += clamp(-h.speed, -M.drag * dt, M.drag * dt);
    const step = h.speed * dt;
    const q = { x: h.x + Math.sin(h.yaw) * step, z: h.z + Math.cos(h.yaw) * step };
    pushOut(q, M.r, C, h.y);
    q.x = clamp(q.x, B.minX, B.maxX);
    q.z = clamp(q.z, B.minZ, B.maxZ);
    if (q.z < B.jettyZ) q.x = clamp(q.x, -B.jettyHalf, B.jettyHalf);
    if (this.wet(q.x, q.z)) {
      // no swimming: slide along the bank
      if (!this.wet(h.x, q.z)) q.x = h.x;
      else if (!this.wet(q.x, h.z)) q.z = h.z;
      else {
        q.x = h.x;
        q.z = h.z;
      }
    }
    // pulling up against a wall
    if (step > 0.01 && Math.hypot(q.x - h.x, q.z - h.z) < step * 0.3) h.speed *= 0.8;
    h.x = q.x;
    h.z = q.z;
    h.y = groundHeight(h.x, h.z, h.y, C);
    Object.assign(p, { x: h.x, y: h.y + M.saddleY, z: h.z, vy: 0, grounded: true, yaw: h.yaw, moving: Math.abs(h.speed) > 0.3 });
    if (h.kind === "gajah") this.trample(h);
  }

  /** An elephant in a hurry bowls over the guards in its way: down and dazed, and alert after. */
  private trample(h: Horse) {
    if (h.speed < TRAMPLE.speed) return;
    const fx = Math.sin(h.yaw);
    const fz = Math.cos(h.yaw);
    for (const g of this.guards) {
      if (g.dead || g.stun > 0 || Math.abs(g.y - h.y) > 1.5) continue;
      const dx = g.x - h.x;
      const dz = g.z - h.z;
      const along = dx * fx + dz * fz;
      if (along < 0 || along > h.spec.r + TRAMPLE.reach || Math.abs(dx * fz - dz * fx) > h.spec.r + 0.4) continue;
      const side = dx * fz - dz * fx >= 0 ? 1 : -1;
      const nx = g.x + fz * side * TRAMPLE.shove;
      const nz = g.z - fx * side * TRAMPLE.shove;
      if (!this.wet(nx, nz)) {
        g.x = nx;
        g.z = nz;
        pushOut(g, PLAYER_R, this.level.colliders, g.y);
      }
      g.stun = TRAMPLE.stun;
      this.ghaib.onStun(g.id);
      g.atk = null;
      g.animKick = "hit";
      if (g.brain.state !== "alert") {
        g.brain = forceAlert();
        g.meter = 1;
        this.run.alerts++;
      }
      g.lastKnown = { x: this.p.x, z: this.p.z };
      this.feel.kick(KICK.strike);
      this.toast(hudMsg("play.toast.trample"));
    }
  }

  /** your horse is there to be called (the open map, on foot, it is not already beside you) */
  private canCall(): boolean {
    const h = this.myHorse;
    return !!h && !!this.world && !this.horse && !this.boat && !this.swim && !this.called && dist2D(h, this.p) > CALL.show;
  }

  /** H: whistle. A horse far off is brought round out of sight first; then it comes at a gallop. */
  private callHorse() {
    const h = this.myHorse;
    const w = this.world;
    const p = this.p;
    if (!h || !w || this.horse || this.boat || this.swim) return;
    for (const g of this.guards) if (!g.dead && dist2D(g, p) < CALL.hear) this.hear(g, p);
    if (dist2D(h, p) <= CALL.stop + 1) return;
    if (dist2D(h, p) > CALL.far) {
      // round behind the player (away from where the camera looks), on clear, dry, level ground
      const bx = p.x - Math.sin(this.camYaw) * CALL.lead;
      const bz = p.z - Math.cos(this.camYaw) * CALL.lead;
      const at = this.clearSpot(w, { x: bx, z: bz }, 30) ?? this.clearSpot(w, p, 12);
      if (!at) {
        this.toast(hudMsg("play.toast.horseNoWay"));
        return;
      }
      h.x = at.x;
      h.z = at.z;
      h.y = terrainAt(at.x, at.z);
    }
    h.speed = 0;
    this.called = { h, t: 0, still: 0 };
    this.toast(hudMsg("play.toast.horseCall"));
  }

  /** the nearest clear (room m round), dry, level (over step m) spot to `at` within r: where a horse is laid or set down */
  private clearSpot(w: World, at: Vec2, r: number, room = 2, step = 1.5): Vec2 | null {
    for (let d = 0; d < r; d += 2)
      for (let k = 0; k < 12; k++) {
        const x = at.x + Math.sin(k * 0.5236) * d;
        const z = at.z + Math.cos(k * 0.5236) * d;
        const g = terrainAt(x, z);
        if (w.waterLevel(x, z) === null && w.clear(x, z, room) && Math.abs(terrainAt(x + step, z) - g) < 0.5 && Math.abs(terrainAt(x, z + step) - g) < 0.5) return { x, z };
      }
    return null;
  }

  /** The called horse comes: a gallop, a walk for the last stretch, and a stop beside the player, facing them. */
  private stepCalled(dt: number) {
    const c = this.called;
    if (!c) return;
    const h = c.h;
    const p = this.p;
    const w = this.world;
    if (!w || this.horse) {
      this.called = null;
      return;
    }
    // a horse that was lying gets to its feet first
    if ((h.rig?.down?.() ?? 0) > 0.05) {
      h.speed = 0;
      return;
    }
    c.t += dt;
    const d = dist2D(h, p);
    if (d <= CALL.stop + (h.kind === "gajah" ? 1.5 : 0)) {
      h.speed = 0;
      this.called = null;
      this.toast(hudMsg("play.toast.horseCame"));
      return;
    }
    const want = Math.atan2(p.x - h.x, p.z - h.z);
    const diff = wrapAngle(want - h.yaw);
    h.yaw += clamp(diff, -h.spec.turn * 1.5 * dt, h.spec.turn * 1.5 * dt);
    const target = (d > CALL.slow ? h.spec.gallop : h.spec.walk) * Math.max(0.2, Math.cos(diff));
    h.speed += clamp(target - h.speed, -h.spec.drag * dt, h.spec.accel * dt);
    const step = h.speed * dt;
    const q = { x: h.x + Math.sin(h.yaw) * step, z: h.z + Math.cos(h.yaw) * step };
    pushOut(q, h.spec.r, this.level.colliders, h.y);
    if (this.wet(q.x, q.z)) {
      q.x = h.x;
      q.z = h.z;
    }
    const moved = Math.hypot(q.x - h.x, q.z - h.z);
    c.still = moved < step * 0.3 ? c.still + dt : 0;
    h.x = q.x;
    h.z = q.z;
    h.y = groundHeight(h.x, h.z, terrainAt(h.x, h.z) + 0.5, this.level.colliders);
    if (c.still > CALL.stuck || c.t > CALL.give) {
      // a wall or the river in the way: it finds its own way round, out of sight, and is simply there
      const at = this.clearSpot(w, { x: p.x - Math.sin(this.camYaw) * 5, z: p.z - Math.cos(this.camYaw) * 5 }, 10);
      if (at) {
        h.x = at.x;
        h.z = at.z;
        h.y = terrainAt(at.x, at.z);
        h.yaw = Math.atan2(p.x - h.x, p.z - h.z);
      }
      h.speed = 0;
      this.called = null;
      this.toast(hudMsg("play.toast.horseCame"));
    }
  }

  private nearHorse(): Horse | null {
    const p = this.p;
    if (this.carrying || this.mounted || !p.grounded) return null;
    let best: Horse | null = null;
    for (const h of this.horses) if (Math.abs(h.y - p.y) < 0.8 && dist2D(h, p) < h.spec.mount && (!best || dist2D(h, p) < dist2D(best, p))) best = h;
    return best;
  }

  private mountHorse(h: Horse) {
    this.horse = h;
    this.myHorse = h;
    this.called = null;
    h.speed = 0;
    this.crouchToggle = false;
    this.swing = null;
    this.charge = null;
    this.toast(hudMsg(h.kind === "gajah" ? "play.toast.gajahOn" : "play.toast.horseOn"));
  }

  private horseSpot() {
    return this.horse ? this.stepOffSpot(this.horse, this.horse.y, this.horse.kind === "gajah" ? 1.0 : 0) : null;
  }

  private dismount() {
    const s = this.horseSpot();
    if (!s) {
      this.toast(hudMsg("play.toast.horseNoRoom"));
      return;
    }
    this.horse!.speed = 0;
    this.horse = null;
    this.autoRide = null;
    Object.assign(this.p, { ...s, vy: 0, grounded: true, moving: false });
  }

  // ------------------------------------------------------------------ fighting

  private hostileNear(r: number): Guard | null {
    const p = this.p;
    let best: Guard | null = null;
    for (const g of this.guards) {
      if (g.dead || g.stun > 0 || g.brain.state !== "alert" || Math.abs(p.y - g.y) > 1.3) continue;
      const d = dist2D(g, p);
      if (d < r && (!best || d < dist2D(best, p))) best = g;
    }
    return best;
  }

  /** X: roll in the move direction (or forward). The first part of it cannot be hit. */
  private tryRoll() {
    const p = this.p;
    if (this.roll || this.rollCd > 0 || this.climb || this.leap || this.carrying || this.mounted || !p.grounded) return;
    const d = p.moving ? this.moveDir : { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
    const n = Math.hypot(d.x, d.z) || 1;
    this.roll = { t: 0, dx: d.x / n, dz: d.z / n };
    this.swing = null;
    this.charge = null;
    this.parryT = 0;
    this.crouchToggle = false;
    this.playerKick = "roll";
  }

  /** R / right click: a short parry window. A strike that lands inside it staggers the guard. */
  private tryParry() {
    if (this.parryCd > 0 || this.roll || this.climb || this.leap || this.carrying || this.swim) return;
    this.parryT = PARRY.win * this.mods.parryWin * this.wpn.parry;
    this.parryCd = this.parryT + PARRY.cd;
    this.swing = null;
    this.charge = null;
    this.playerKick = "block";
    const g = this.hostileNear(4);
    if (g) this.p.yaw = yawTo(this.p, g);
  }

  /** E / left click with no takedown on offer, an alert guard close: start readying a strike. Letting go swings it. */
  private startCharge() {
    if (this.charge !== null || this.swing || this.roll || this.climb || this.leap || this.carrying || this.mounted || !this.p.grounded) return;
    if (this.inSanctuary()) return;
    if (!this.hostileNear(this.wpn.reach + 0.6)) return;
    this.charge = 0;
  }

  /** While readying: count the hold, and on release swing light (a tap) or heavy (held long enough). */
  private stepCharge(dt: number) {
    if (this.charge === null) return;
    if (this.keys.has("KeyE") || this.keys.has("Mouse0")) {
      this.charge += dt;
      const g = this.hostileNear(this.wpn.reach + 0.6);
      if (g) this.p.yaw = yawTo(this.p, g);
      return;
    }
    const heavy = this.charge >= this.wpn.hold;
    this.charge = null;
    this.trySwing(heavy);
  }

  /** An open keris strike at an alert guard in front: light, or heavy after a held press. */
  private trySwing(heavy: boolean) {
    const p = this.p;
    if (this.swing || this.roll || this.climb || this.leap || this.carrying || !p.grounded || this.inSanctuary()) return;
    const g = this.hostileNear(this.wpn.reach + 0.6);
    if (!g) return;
    p.yaw = yawTo(p, g);
    this.swing = { t: 0, hit: false, heavy };
    this.stabT = heavy ? this.wpn.heavyDur : this.wpn.dur;
    this.playerKick = heavy ? "heavy" : "stab";
  }

  private stepCombat(dt: number) {
    const p = this.p;
    this.parryT = Math.max(0, this.parryT - dt);
    this.parryCd = Math.max(0, this.parryCd - dt);
    this.hurtT += dt;
    if (this.hurtT > this.mods.regenDelay) this.hp = Math.min(this.maxHp, this.hp + dt / REGEN_STEP);
    this.stepCharge(dt);
    const s = this.swing;
    if (!s) return;
    s.t += dt;
    const w = this.wpn;
    if (!s.hit && s.t >= (s.heavy ? w.heavyHitAt : w.hitAt)) {
      s.hit = true;
      let g: Guard | null = null;
      for (const o of this.guards) {
        if (o.dead || Math.abs(p.y - o.y) > 1.3) continue;
        const d = dist2D(o, p);
        if (d > w.reach || Math.abs(wrapAngle(yawTo(p, o) - p.yaw)) > w.arc) continue;
        if (!g || d < dist2D(g, p)) g = o;
      }
      if (g) this.strikeGuard(g, s.heavy);
      else {
        const a = this.preyAhead(w.reach);
        if (a) this.huntKill(a);
      }
    }
    if (s.t >= (s.heavy ? w.heavyDur : w.dur)) this.swing = null;
  }

  private strikeGuard(g: Guard, heavy = false) {
    if (g.stagger > 0 || g.stun > 0) {
      this.killGuard(g, "counter");
      return;
    }
    const w = this.wpn;
    g.hp -= heavy ? w.heavyDamage : w.damage;
    this.feel.kick(heavy ? KICK.heavy : KICK.strike);
    if (g.hp <= 0) {
      this.killGuard(g, "cut");
      return;
    }
    // a guard struck while unaware turns and fights
    if (g.brain.state !== "alert") {
      g.brain = forceAlert();
      g.meter = 1;
      this.run.alerts++;
      if (this.def.undetected) this.detected = true;
    }
    g.lastKnown = { x: this.p.x, z: this.p.z };
    g.lastKnownY = this.p.y;
    if (heavy) {
      // a heavy blow breaks his guard whatever his poise
      g.stagger = w.stagger;
      g.parried = false;
      g.atk = null;
      g.atkCd = Math.max(g.atkCd, w.stagger + 0.4);
      if (w.shove > 0) {
        // the tombak's heavy thrust throws him back
        const d = dist2D(g, this.p) || 1;
        const nx = g.x + ((g.x - this.p.x) / d) * w.shove;
        const nz = g.z + ((g.z - this.p.z) / d) * w.shove;
        if (!this.wet(nx, nz)) {
          g.x = nx;
          g.z = nz;
          pushOut(g, PLAYER_R, this.level.colliders, g.y);
        }
      }
      g.animKick = "hit";
      this.toast(hudMsg("play.toast.guardBroken"));
    } else if (this.time - g.lastFlinch > POISE) {
      g.flinch = FLINCH;
      g.lastFlinch = this.time;
      g.atk = null;
      g.animKick = "hit";
    }
    for (const o of this.guards) if (!o.dead && o !== g && dist2D(o, g) < w.hear) this.hear(o, g);
  }

  /** An alert guard within reach fights instead of chasing. Returns false when he is out of reach. */
  private fight(g: Guard, dt: number): boolean {
    const p = this.p;
    if (g.atk !== null) {
      // he tracks the player early in the swing and commits late, so a sideways roll gets clear
      this.turnToward(g, yawTo(g, p), g.atk < GUARD_ATK.windup * 0.6 ? 8 : 1.5, dt);
      const before = g.atk;
      g.atk += dt;
      if (before < GUARD_ATK.windup && g.atk >= GUARD_ATK.windup) this.guardStrikes(g);
      if (g.atk !== null && g.atk >= GUARD_ATK.windup + GUARD_ATK.recover) {
        g.atk = null;
        g.atkCd = GUARD_ATK.cdMin + Math.random() * GUARD_ATK.cdRand;
      }
      return true;
    }
    if (dist2D(g, p) > GUARD_ATK.reach || Math.abs(p.y - g.y) > 1.2 || this.climb || this.leap) return false;
    this.turnToward(g, yawTo(g, p), 9, dt);
    const swinging = this.guards.filter((o) => o.atk !== null).length;
    if (g.atkCd <= 0 && swinging < GUARD_ATK.maxAtOnce && this.time - this.lastGuardSwing > 0.45) {
      g.atk = 0;
      g.animKick = "stab";
      this.lastGuardSwing = this.time;
    }
    return true;
  }

  private guardStrikes(g: Guard) {
    const p = this.p;
    const facing = Math.abs(wrapAngle(yawTo(g, p) - g.yaw)) < 0.9;
    if (dist2D(g, p) > GUARD_ATK.reach + 0.5 || Math.abs(p.y - g.y) > 1.3 || !facing) return;
    // the one held in a lock shields from the rest
    if (this.kuncian) return;
    if (this.roll && this.roll.t < ROLL.iframes) {
      this.toast(hudMsg("play.toast.dodged"));
      return;
    }
    if (this.parryT > 0) {
      g.atk = null;
      g.stagger = STAGGER;
      g.parried = true;
      g.atkCd = STAGGER + 0.6;
      g.animKick = "hit";
      this.parryT = 0;
      this.parryCd = 0;
      this.feel.kick(KICK.parry);
      this.toast(hudMsg("play.toast.parried"));
      this.chron.add({ k: "parry" });
      return;
    }
    this.hp = Math.max(0, this.hp - 1);
    this.feel.kick(KICK.hurt);
    this.hurtT = 0;
    this.hurtAnimT = 0.4;
    this.playerKick = "hit";
    this.swing = null;
    this.charge = null;
    // knocked back a step
    const d = dist2D(g, p) || 1;
    const kx = p.x + ((p.x - g.x) / d) * 0.5;
    const kz = p.z + ((p.z - g.z) / d) * 0.5;
    if (!this.wet(kx, kz)) {
      p.x = kx;
      p.z = kz;
      pushOut(p, PLAYER_R, this.level.colliders, p.y);
    }
    if (this.hp > 0) this.toast(hudMsg(this.hp < 1.5 ? "play.toast.hurtBadly" : "play.toast.hurt"));
  }

  private killGuard(guard: Guard, how: "air" | "counter" | "silent" | "cut", kick: Kick = KICK.takedown) {
    this.stabT = 0.7;
    this.feel.kick(kick);
    guard.dead = true;
    guard.meter = 0;
    guard.climb = null;
    guard.agent.reset();
    this.ghaib.onKill(guard.id, guard.isTarget && this.def.objective.kind === "kill");
    // a takedown made from inside a haystack or bush drags the body into the cover
    const cover = this.level.hides.find((h) => this.hidden && dist2D(this.p, h) < h.r);
    if (cover) {
      guard.x = cover.x + (guard.x - cover.x) * 0.2;
      guard.z = cover.z + (guard.z - cover.z) * 0.2;
    }
    this.p.yaw = yawTo(this.p, guard);
    this.chron.kill(how, guard.isTarget, !!cover);
    for (const o of this.guards) if (!o.dead && o !== guard && dist2D(o, guard) < 5) this.hear(o, guard);
    const screamed = !cover && this.witness(guard);
    if (guard.isTarget && this.def.objective.kind === "kill") this.completeObjective();
    else if (screamed) this.toast(hudMsg("play.toast.folkScream"));
    else this.toast(hudMsg(cover ? `play.toast.kill.${how}.cover` : `play.toast.kill.${how}`));
    if (!guard.isTarget) this.dalang.cue("kill");
  }

  /** F: pick up the nearest body, or drop the one being carried (hidden if dropped inside cover). */
  private tryCarry() {
    if (this.climb || this.leap || this.mounted) return;
    const p = this.p;
    if (this.carrying) {
      const b = this.carrying;
      this.carrying = null;
      b.carried = false;
      b.x = p.x + Math.sin(p.yaw) * 0.6;
      b.z = p.z + Math.cos(p.yaw) * 0.6;
      b.y = p.y;
      if (isBodyHidden(b, this.level.hides)) this.chron.add({ k: "hideBody" });
      this.feel.kick(KICK.drop);
      this.toast(hudMsg(isBodyHidden(b, this.level.hides) ? "play.toast.bodyHidden" : "play.toast.bodyDropped"));
      return;
    }
    const b = this.nearestBody();
    if (!b) return;
    this.carrying = b;
    b.carried = true;
    this.feel.kick(KICK.carry); // the weight of the body settles on the shoulders
    this.toast(hudMsg("play.toast.carrying"));
  }

  private nearestBody(): Guard | null {
    let best: Guard | null = null;
    for (const g of this.guards) {
      if (!g.dead || g.carried) continue;
      const d = dist2D(g, this.p);
      if (d < 2.0 && Math.abs(this.p.y - g.y) < 1.8 && (!best || d < dist2D(best, this.p))) best = g;
    }
    return best;
  }

  /** Along the view to the first wall within range: the nearest living guard within r of the line on the way, and how far. */
  private aimRay(range: number, r: number): { o: THREE.Vector3; dir: THREE.Vector3; tMax: number; guard: Guard | null; t: number } {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const o = this.camera.position;
    let tMax = range;
    const wall = raycastBoxes({ x: o.x, y: o.y, z: o.z }, dir, this.level.colliders, tMax);
    if (wall !== null) tMax = wall;
    let guard: Guard | null = null;
    let tg = tMax;
    for (const g of this.guards) {
      if (g.dead) continue;
      const c = new THREE.Vector3(g.x, g.group.position.y + 1.1, g.z).sub(o);
      const t = c.dot(dir);
      if (t < 0 || t > tg) continue;
      if (c.addScaledVector(dir, -t).length() < r) {
        guard = g;
        tg = t;
      }
    }
    return { o, dir, tMax, guard, t: tg };
  }

  private tryThrow() {
    if (this.knives <= 0 || this.knifeCd > 0 || this.climb || this.leap || this.swim) return;
    this.knives--;
    this.knifeCd = 0.8;
    const { o, dir, tMax, guard: hitGuard, t: tg } = this.aimRay(40, 0.8);
    const prey = hitGuard ? null : this.preyOnRay(o, dir, tMax);
    if (prey) {
      this.knifeFly = { t: 0, from: new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z), to: new THREE.Vector3(prey.a.x, prey.a.y + 0.2, prey.a.z) };
      this.huntKill(prey.a);
      return;
    }
    const t = hitGuard ? tg : tMax;
    const hit = o.clone().addScaledVector(dir, t);
    const chest = new THREE.Vector3(this.p.x, this.p.y + 1.3, this.p.z);
    this.knifeFly = { t: 0, from: chest, to: hit };
    this.chron.add({ k: "tool", tool: "knife", hit: hitGuard ? 1 : 0 });
    if (hitGuard) {
      hitGuard.stun = this.mods.knifeStun;
      this.ghaib.onStun(hitGuard.id);
      this.say(hitGuard, "stunned");
      hitGuard.atk = null;
      hitGuard.meter = 0;
      this.feel.kick(KICK.knifeStun);
      this.toast(hudMsg("play.toast.stunned"));
    } else {
      // clatter: guards near the landing point go and look
      for (const g of this.guards) if (!g.dead && dist2D(g, hit) < 11) this.hear(g, { x: hit.x, z: hit.z });
      this.toast(hudMsg("play.toast.distraction"));
    }
  }

  // ------------------------------------------------------------------ HUD

  private buildHud(): HudState {
    const p = this.p;
    let meter = 0;
    let rank = 0;
    let alert: GuardState | "calm" = "calm";
    const order: Record<GuardState, number> = { patrol: 0, suspicious: 1, search: 2, alert: 3 };
    for (const g of this.guards) {
      if (g.dead) continue;
      meter = Math.max(meter, g.meter);
      if (g.brain.state !== "patrol" && order[g.brain.state] >= rank) {
        rank = order[g.brain.state];
        alert = g.brain.state;
      }
    }
    const sanc = this.inSanctuary();
    const tg = sanc ? { guard: null, near: false, air: false } : this.takedownTarget();
    let prompt = "";
    const barredDoor = !this.horse && !this.boat && !this.swim ? this.homes?.barredNear(p) : null;
    const onFoot = !this.horse && !this.boat && !this.swim && !this.carrying;
    const ownIn = onFoot && !!this.homes?.atOwn(p);
    const lootIn = onFoot && !ownIn && !!this.homes?.lootable(p);
    const talkTo = this.canTalk() && !!this.talkTarget();
    const incoming = this.guards.some((g) => g.atk !== null && g.atk < GUARD_ATK.windup && !g.dead && dist2D(g, p) < GUARD_ATK.reach + 0.5);
    const foe = sanc ? null : this.hostileNear(this.wpn.reach + 0.6);
    if (this.climb || this.leap) prompt = "";
    else if (this.rest) prompt = this.rest.sleep ? "" : hudMsg("play.prompt.resting", { time: clock(dayFraction(this.dayT)) });
    else if (this.gateNow) prompt = hudMsg("play.prompt.gate", { label: gateLabel(this.lang, this.gateNow) });
    else if (this.swim)
      prompt = this.nearBoat()
        ? hudMsg("play.prompt.climbBoat")
        : !this.swim.under && this.findClimb(this.swimReach)
          ? hudMsg("play.prompt.climbUp")
          : this.swim.under ? hudMsg("play.prompt.diving") : this.swim.gasp > 0 ? hudMsg("play.prompt.gasp") : hudMsg("play.prompt.dive");
    else if (incoming && !this.roll) prompt = hudMsg("play.prompt.parryRoll");
    else if (this.boat) prompt = this.shoreSpot() ? hudMsg("play.prompt.ashore") : "";
    else if (this.horse && this.autoRide) prompt = hudMsg("play.prompt.autoRiding");
    else if (this.horse && this.dest) prompt = hudMsg("play.prompt.autoRide");
    else if (this.horse) prompt = this.horseSpot() ? hudMsg("play.prompt.dismount") : "";
    else if (this.charge !== null) prompt = hudMsg(this.charge >= this.wpn.hold ? "play.prompt.heavyGo" : "play.prompt.heavyHold");
    else if (this.nearCharm() && !this.carrying && this.charm) prompt = hudMsg("play.prompt.takeCharm", { name: this.charm.name });
    else if (this.nearLoot() && !this.carrying) prompt = missionText(this.lang, this.def, "take") ? `E  ${missionText(this.lang, this.def, "take")}` : hudMsg("play.prompt.take");
    else if (tg.guard && tg.air) prompt = tg.guard.isTarget && missionText(this.lang, this.def, "leap") ? `E  ${missionText(this.lang, this.def, "leap")}` : hudMsg("play.prompt.air");
    else if (tg.guard) prompt = tg.guard.isTarget && missionText(this.lang, this.def, "strike") ? `E  ${missionText(this.lang, this.def, "strike")}` : tg.guard.parried && tg.guard.stagger > 0 ? hudMsg("play.prompt.kunci") : tg.guard.stagger > 0 ? hudMsg("play.prompt.finish") : tg.guard.stun > 0 ? hudMsg("play.prompt.finishStunned") : hudMsg("play.prompt.takedown");
    else if (foe && !this.carrying) prompt = hudMsg("play.prompt.fight");
    else if (this.carrying) prompt = hudMsg("play.prompt.dropBody");
    else if (tg.near) prompt = hudMsg("play.prompt.behind");
    else if (this.pantun.prompt(p)) prompt = this.pantun.prompt(p);
    else if (this.forcing) prompt = hudMsg("play.prompt.forcing", { pct: Math.round((this.forcing.t / HOMES.force) * 100) });
    else if (barredDoor) prompt = hudMsg("play.prompt.barred");
    else if (ownIn) prompt = hudMsg("play.prompt.peti");
    else if (lootIn) prompt = hudMsg("play.prompt.rummage");
    else if (this.fishing) prompt = hudMsg(this.fishing.bite > 0 ? "play.prompt.fishStrike" : "play.prompt.fishWait");
    else if (this.nearCarcass()) prompt = hudMsg("play.prompt.takeCarcass", { what: tr(this.lang, `item.${this.nearCarcass()!.item}`) });
    else if (this.nearRider()) prompt = hudMsg("play.prompt.pullRider");
    else if (this.nearBoat()) prompt = hudMsg("play.prompt.board");
    else if (this.nearHorse()) prompt = hudMsg("play.prompt.mount");
    else if (this.nearestBody()) prompt = hudMsg("play.prompt.carryBody");
    else if (talkTo) prompt = hudMsg("play.prompt.talk");
    else if (this.packHere()) prompt = hudMsg(`play.prompt.${this.packHere()}`);
    else if (this.hidden) prompt = hudMsg("play.prompt.hidden");
    else if (this.world && !p.moving && this.underRoof()) prompt = hudMsg("play.prompt.sleep");

    // the situation's own actions, for the touch buttons (the keyboard reads the prompt)
    const use: UseKind[] = [];
    if (!this.climb && !this.leap) {
      if (this.rest && !this.rest.sleep) use.push("getUp");
      else if (this.rest) {
        /* asleep: nothing to press */
      } else if (this.swim) {
        if (this.nearBoat()) use.push("board");
        else if (!this.swim.under && this.findClimb(this.swimReach)) use.push("climbUp");
      } else if (this.boat) {
        if (this.shoreSpot()) use.push("ashore");
      } else if (this.horse) {
        if (this.autoRide) use.push("stopRide");
        else if (this.dest) use.push("ride");
        if (this.horseSpot()) use.push("dismount");
      } else if (!this.carrying && !this.gateNow) {
        if ((this.nearCharm() && this.charm) || this.nearLoot()) use.push("take");
        else if (this.nearCarcass()) use.push("take");
        else if (this.nearRider()) use.push("pull");
        else if (this.nearBoat()) use.push("board");
        else if (this.nearHorse()) use.push("mount");
        else if (this.forcing || barredDoor) use.push("force");
        else if (ownIn) use.push("store");
        else if (lootIn) use.push("loot");
        else if (this.world && !foe && this.underRoof()) use.push("sleep");
      }
    }
    if (talkTo) use.push("talk");
    else {
      const pk = this.packHere();
      if (pk) use.push(pk);
    }
    if (this.fishing || this.castSpot()) use.push(this.fishing?.bite ? "strike" : "fish");
    if (onFoot && !foe && this.canCall()) use.push("callHorse");
    const mode: Mode = this.swim ? "swim" : this.boat ? "boat" : this.horse ? "horse" : "foot";
    const guardsNear = this.guards.some((g) => !g.dead && dist2D(g, p) < GUARDS_NEAR);

    const o = this.def.objective;
    const tgt: Vec2 | null | undefined =
      this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    const obj: Vec2 = tgt ?? this.level.exit;
    const rel = wrapAngle(yawTo(p, obj) - this.camYaw);
    const free = o.kind === "free";
    return {
      meter,
      chat: this.chatHud(),
      pitis: this.wallet.pitis,
      mode,
      guardsNear,
      use,
      worldLoad: this.world && !this.worldPlaced ? (this.worldFailed ? "failed" : "loading") : null,
      breath: this.swim ? this.swim.breath / (SWIM.breath * this.mods.breath) : null,
      alert,
      objective: free ? "" : ((this.objective === "main" ? missionText(this.lang, this.def, "objective") : missionText(this.lang, this.def, "escape")) ?? ""),
      northDeg: (this.camYaw * 180) / Math.PI,
      objDeg: free ? (this.dest ? (-wrapAngle(yawTo(p, this.dest) - this.camYaw) * 180) / Math.PI : null) : (-rel * 180) / Math.PI,
      eagle: this.eagle,
      semangat: this.ghaib.semangat,
      crouched: this.crouched,
      hidden: this.hidden,
      knives: this.knives,
      tool: this.tool,
      ammo: { knife: this.knives, stone: this.stones, pepper: this.pepper, sumpit: this.darts, obor: this.torches },
      weapon: this.wallet.wield,
      wheel: this.wheel?.sel ?? null,
      prompt,
      carrying: !!this.carrying,
      canCarry: !!this.nearestBody(),
      toast: this.toastT > 0 ? this.toastText : "",
      talk: this.talk.t > 0 ? this.talk.text : "",
      hp: this.hp,
      maxHp: this.maxHp,
      combat: this.hp < this.maxHp || !!this.hostileNear(8),
      incoming,
      narration: this.dalang.line,
      shadow: this.shade,
      pantun: this.pantun.hud(),
      tide: this.tide,
      fade: Math.max(this.gateNow ? Math.max(0, (this.gateDwell - 0.3) / 0.3) : this.gateFade, this.sleepFade()),
    };
  }

  // ------------------------------------------------------------------ render

  private syncMeshes() {
    const p = this.p;
    this.player.group.position.set(p.x, p.y, p.z);
    this.player.group.rotation.y = p.yaw;
    for (const h of this.horses) {
      h.group.position.set(h.x, h.y, h.z);
      h.group.rotation.y = h.yaw;
    }
    for (const b of this.boats) {
      // a gentle rock on the current
      b.group.position.set(b.x, Math.sin(this.time * 1.4 + b.home.x) * 0.03, b.z);
      b.group.rotation.set(0, b.yaw, Math.sin(this.time * 1.1 + b.home.z) * 0.035);
    }
    const far = this.world ? FAR_DRAW : Infinity;
    for (const g of this.guards) {
      g.group.visible = g.carried || dist2D(g, p) < far;
      const tip = g.dead && !g.rig?.has("death");
      g.group.position.set(g.x, g.y + (tip && !g.carried ? 0.25 * g.fall : 0), g.z);
      g.group.rotation.y = g.yaw;
      g.group.rotation.x = tip ? -g.fall * (Math.PI / 2) : 0;
    }
  }

  /**
   * The open map's clock and weather: advance them, work out the look (daycycle.ts), paint the sky dome with it,
   * move the rain, set the guards' sight and hearing, and say when night falls, day breaks or a shower comes.
   */
  private stepSky(dt: number) {
    if (!this.world) return;
    this.dayT += dt;
    this.weather.step(dt);
    const wx = this.weather;
    const f = dayFraction(this.dayT);
    const L = skyAt(f, wx.cloud, wx.rain);
    this.skyLook = L;
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    const srgb = (c: THREE.Color, v: THREE.Vector3) => {
      const o = c.clone().convertLinearToSRGB();
      v.set(o.r, o.g, o.b);
    };
    srgb(L.hor, u.uHor.value);
    srgb(L.mid, u.uMid.value);
    srgb(L.top, u.uTop.value);
    srgb(L.sun, u.uSun.value);
    u.uSunDir.value.copy(L.sunDir);
    u.uMoonDir.value.copy(L.dir.y > 0 && L.sunDir.y < 0.06 ? L.dir : new THREE.Vector3(0, -1, 0));
    u.uNight.value = L.stars;
    u.uCloud.value = wx.cloud;
    this.rain?.update(this.time, this.camera.position, wx.rain, L.fog);
    // near a lit house at night the guards see as well as by day
    const p = this.p;
    const lit = this.worldLamps.some((l) => l.intensity > 1 && Math.hypot(l.position.x - p.x, l.position.z - p.z) < 7) || this.inTorchLight();
    this.sightMul = lit ? Math.max(L.sight, 0.95 - 0.25 * wx.rain) : L.sight;
    this.hearMul = L.hearing;
    if (this.phase !== "playing") return;
    const night = L.dark > 0.5;
    if (this.nightSaid !== null && night !== this.nightSaid) this.toast(hudMsg(night ? "play.toast.nightfall" : "play.toast.daybreak", { time: clock(f) }));
    this.nightSaid = night;
    const wet = wx.rain > 0.3;
    if (wet !== this.rainSaid) this.toast(hudMsg(wet ? "play.toast.rain" : "play.toast.rainEnd"));
    this.rainSaid = wet;
  }

  /** Under a house's roof on the open map: something solid 1.6 to 7 m over the player's head. */
  private underRoof() {
    const p = this.p;
    // ducked in the open space under a stilt house is not indoors
    return !this.lowCeiling && this.level.colliders.some((b) => b.minY > p.y + 1.6 && b.minY < p.y + 7 && p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ);
  }

  /**
   * Z on the open map: sit and rest (time runs REST.rate times as fast), or under a roof sleep to the next dawn or
   * dusk. Only when no guard is near (REST.safe m) or hunting within REST.wary m; Z again, or any move, stands up.
   */
  private tryRest() {
    if (this.rest) {
      if (!this.rest.sleep) this.rest = null;
      return;
    }
    if (!this.world) return;
    const p = this.p;
    if (this.swim || this.boat || this.horse || this.climb || this.leap || this.carrying || !p.grounded) return;
    if (this.guards.some((g) => !g.dead && (dist2D(g, p) < REST.safe || (g.brain.state !== "patrol" && dist2D(g, p) < REST.wary)))) {
      this.toast(hudMsg("play.toast.restUnsafe"));
      return;
    }
    const sleep = this.underRoof();
    this.rest = { sleep, t: 0, slept: false, heal: 0 };
    this.crouchToggle = false;
    this.toast(hudMsg(sleep ? "play.toast.sleep" : "play.toast.rest"));
  }

  private stepRest(dt: number) {
    const r = this.rest;
    if (!r) return;
    const p = this.p;
    r.t += dt;
    if (r.sleep) {
      // fade out, the hours pass, fade back in at the waking hour, rested
      if (r.t >= 0.8 && !r.slept) {
        r.slept = true;
        const w = wakeFrom(dayFraction(this.dayT));
        this.dayT += w.seconds;
        this.weather.skip(w.seconds);
        this.hp = this.maxHp;
        this.toast(hudMsg("play.toast.woke", { time: clock(w.to) }));
      }
      if (r.t >= 2.4) this.rest = null;
      return;
    }
    // sitting out: a guard coming to look, a hit or a move ends it
    if (p.moving || this.hurtT < 0.2 || this.guards.some((g) => !g.dead && g.brain.state !== "patrol" && dist2D(g, p) < REST.wary)) {
      this.rest = null;
      return;
    }
    const fast = dt * (REST.rate - 1);
    this.dayT += fast;
    this.weather.skip(fast);
    r.heal += dt * REST.rate;
    const per = (DAY.length / 24) * REST.healHours;
    if (r.heal >= per) {
      r.heal -= per;
      if (this.hp < this.maxHp) this.hp++;
    }
  }

  /** the black a sleeper's eyes close into and open from */
  private sleepFade() {
    const r = this.rest;
    if (!r?.sleep) return 0;
    return r.t < 0.8 ? r.t / 0.8 : r.t < 1.6 ? 1 : Math.max(0, 1 - (r.t - 1.6) / 0.8);
  }

  /** the district maps' fixed dusk sky */
  private resetSky() {
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    u.uHor.value.set(0.98, 0.56, 0.32);
    u.uMid.value.set(0.62, 0.32, 0.4);
    u.uTop.value.set(0.12, 0.12, 0.3);
    u.uSun.value.set(0, 0, 0);
    u.uNight.value = 0;
    u.uCloud.value = 0;
    this.hemi.color.setHex(0xffd2a6);
    this.hemi.groundColor.setHex(0x6a5878);
    this.ambient.color.setHex(0x9a86a8);
    this.sun.color.setHex(0xffa860);
  }

  /** Centre the sun's shadow box on what the camera sees, and move the lamp lights to the lanterns nearest it. */
  private followLights(dt: number) {
    const inPlay = this.phase !== "title" && this.phase !== "intro";
    const c = inPlay ? this.p : this.camera.position;
    // snapped to whole metres so the shadow map does not shimmer as the player walks
    const fx = Math.round(c.x);
    const fz = Math.round(c.z);
    const look = this.skyLook;
    if (look) {
      const fy = Math.round(terrainAt(fx, fz));
      this.sun.target.position.set(fx, fy, fz);
      this.sun.position.set(fx + look.dir.x * 60, fy + look.dir.y * 60, fz + look.dir.z * 60);
    } else {
      this.sun.position.set(fx - 40, 24, fz + 30);
      this.sun.target.position.set(fx, 0, fz);
    }
    this.lampTimer -= dt;
    if (this.lampTimer > 0) return;
    this.lampTimer = 0.5;
    if (look && this.world) {
      // lamps lit in the houses nearest the player as night comes on
      const near = this.world.placesNear(c.x, c.z, WORLD_LAMPS.reach, LIT);
      const on = clamp((look.dark - 0.25) / 0.4, 0, 1);
      this.worldLamps.forEach((l, i) => {
        const h = near[i];
        l.intensity = h ? on * WORLD_LAMPS.glow : 0;
        if (h) l.position.set(h.x, h.y + 2.4, h.z);
      });
    }
    const lights = this.level.lampLights;
    const near = [...this.level.lamps].sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
    lights.forEach((l, i) => near[i] && l.position.set(near[i].x, 3.0, near[i].z));
  }

  private render(dt: number) {
    const p = this.p;
    this.stepSky(dt);
    this.followLights(dt);
    wind.value = this.time % 3600;
    applyTide(this.level.tide, this.tide.k);
    this.syncMeshes();
    this.navDbg?.updatePaths(this.guards);

    const crouch = this.phase !== "title" && this.crouched;
    const bob = p.moving && p.grounded ? Math.sin(this.time * (p.running ? 13 : 8)) * 0.04 : 0;
    this.animateRigs(dt);
    if (this.crowd && this.crowdView) this.crowdView.sync(this.crowd.people, dt, p);
    if (this.homes && this.homeView) this.homeView.sync(this.homes.people, dt, p);
    this.jemaahView?.sync(this.jemaah, dt, p);
    this.silatView?.sync(this.silat, dt, p);
    if (this.homes && this.doorView) this.doorView.sync(this.homes.doors);
    const w = this.world;
    if (w && this.fauna && this.faunaView) {
      const cam = this.camera.position;
      this.faunaView.sync(this.fauna.animals, this.time, cam, this.skyLook?.dark ?? 0, terrainAt, () => w.placesNear(cam.x, cam.z, 70, MANGROVE), this.fauna.crocs);
    }
    // the built-in figure squashes and bobs; a model has crouch and walk clips instead
    const rigged = !!this.playerRig;
    this.player.group.scale.y = crouch && !rigged ? 0.72 : 1;
    this.player.body.rotation.z = p.running ? 0.12 : 0;
    this.player.group.position.y = p.y + (rigged ? 0 : bob);
    this.player.group.visible = this.phase !== "title" && this.phase !== "intro";
    this.stepHand(dt);
    // a ring on the water marks the swimmer (faint while diving, so you can still see where you are)
    if (this.swim && !this.ripple) {
      this.ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.7, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0.45, depthWrite: false }),
      );
      this.scene.add(this.ripple);
    }
    if (this.ripple) {
      this.ripple.visible = !!this.swim && this.player.group.visible;
      if (this.swim) {
        this.ripple.position.set(p.x, this.inSea(p.x, p.z) ? seaSurface(this.level.tide) + SWIM.seaY + 0.3 : this.waterY(p.x, p.z) + 0.09 + 0.05 * floodShare(this.tide.k), p.z);
        this.ripple.scale.setScalar(1 + 0.12 * Math.sin(this.time * 4));
        (this.ripple.material as THREE.MeshBasicMaterial).opacity = this.swim.under ? 0.15 : 0.45;
      }
    }

    for (const g of this.guards) {
      const showState = g.brain.state !== "patrol" && !g.dead;
      const showAll = this.eagle && !g.dead;
      g.silhouette.visible = showAll;
      g.cone.visible = showAll;
      g.marker.visible = showAll || showState;
      g.marker.rotation.y += dt * 2.5;
      const winding = g.atk !== null && g.atk < GUARD_ATK.windup;
      let mScale = winding ? 1.8 : 1 + Math.sin(this.time * 6) * 0.12 * (g.brain.state === "alert" ? 1.5 : 0.5);
      if (g.pop) {
        g.pop.t += dt;
        // noticing swells the marker past full size; losing you shrinks it away
        if (g.pop.t >= FEEL.markerPop) g.pop = undefined;
        else if (!winding) mScale *= markerPopScale(g.pop.t, g.pop.gain);
        if (g.pop && !g.pop.gain) g.marker.visible = !g.dead;
      }
      g.marker.scale.setScalar(mScale);
      const col = winding ? 0xffffff : g.stagger > 0 ? 0xffd24a : g.brain.state === "patrol" && g.isTarget ? 0xffd24a : STATE_COLOR[g.brain.state];
      (g.marker.material as THREE.MeshBasicMaterial).color.setHex(col);
      g.coneMat.color.setHex(col);
      const beam = g.group.getObjectByName("beam");
      if (beam) beam.visible = !g.dead;
    }

    // camera
    if (this.phase === "playing" || this.phase === "paused" || this.phase === "won" || this.phase === "lost") {
      // scratch vectors, reused every frame (CAM_LOOK, CAM_OFF, CAM_WANT below the class)
      // crouching and standing ease the view height instead of snapping it
      const lookH = crouch ? 1.1 : 1.55;
      this.camLookY = this.camLookY === null ? lookH : this.camLookY + (lookH - this.camLookY) * (1 - Math.pow(0.001, dt));
      const look = CAM_LOOK.set(p.x, p.y + this.camLookY, p.z);
      // swimming (and diving), keep the view on the water surface
      if (this.swim) look.y = Math.max(look.y, this.waterY(p.x, p.z) + 0.5);
      // auto-recenter: after a moment without look input, drift the camera behind the way he is moving.
      // Never while standing, rolling, climbing, fighting, in Mata Helang, or walking back toward the camera.
      this.lookIdle += dt;
      const mount = this.horse ?? this.boat;
      const A = mount ? AUTO_CAM_MOUNTED : AUTO_CAM;
      const going = mount ? Math.abs(mount.speed) > 0.3 : p.moving;
      if (this.autoCam && this.phase === "playing" && going && !this.roll && !this.climb && !this.swing && this.charge === null && !this.eagle && this.lookIdle > A.delay) {
        // a mount: where it is facing (backing up, the camera stays put); on foot: the way he walks
        const heading = mount ? mount.yaw : Math.atan2(this.moveDir.x, this.moveDir.z);
        const diff = wrapAngle(heading - this.camYaw);
        if (Math.abs(diff) < A.maxAngle && (!mount || mount.speed > 0)) {
          const ramp = Math.min(1, (this.lookIdle - A.delay) / A.ramp);
          this.camYaw += clamp(diff * A.rate * dt, -A.maxSpeed * dt, A.maxSpeed * dt) * ramp;
        }
      }
      const rx = -Math.cos(this.camYaw) * 0.45;
      const rz = Math.sin(this.camYaw) * 0.45;
      look.x += rx;
      look.z += rz;
      const dist = 5.4;
      const cp = Math.cos(this.camPitch);
      const off = CAM_OFF.set(-Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), -Math.cos(this.camYaw) * cp);
      const hit = raycastBoxes(look, off, this.level.colliders, dist);
      const d = hit === null ? dist : Math.max(1.0, hit - 0.35);
      const want = CAM_WANT.copy(look).addScaledVector(off, d);
      want.y = Math.max(want.y, terrainAt(want.x, want.z) + 0.4);
      if (this.camPos.lengthSq() === 0) this.camPos.copy(want);
      this.camPos.lerp(want, 1 - Math.pow(0.0005, dt));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(look);
      // shake, roll and landing dip ride on top of the camera, never on the player (feel.ts)
      if (this.phase === "playing") {
        const f = this.feel.offset();
        if (f.x || f.y || f.roll || f.dip) {
          this.camera.translateX(f.x);
          this.camera.translateY(f.y + f.dip);
          this.camera.rotateZ(f.roll);
        }
      }
    }
    this.sky.position.copy(this.camera.position);
    this.world?.stepMapArt();
    this.world?.update(this.camera.position, (this.scene.fog as THREE.Fog).far, (this.scene.fog as THREE.Fog).color, {
      wet: this.weather.soak,
      // the grass parts for him, on foot or in the saddle
      walker: this.phase === "title" || this.phase === "intro" || this.swim || this.boat ? null : { x: p.x, y: this.mounted ? p.y - HORSE.saddleY : p.y, z: p.z },
    });
    // the open sea takes the map's water once the terrain is in: depth-coloured, rippling, foam at the beaches (water.ts)
    const ww = this.world?.water;
    const sea = this.level.tide.sea;
    if (ww && sea.material !== ww.material) {
      (sea.material as THREE.Material).dispose();
      sea.material = ww.material;
    }

    // Mata Helang look: darker, bluish world so guards and cones stand out
    const e = this.eagle;
    const L = this.skyLook;
    const fog = this.scene.fog as THREE.Fog;
    if (L && !e) {
      // the open map's hour and weather
      this.renderer.toneMappingExposure = L.exposure;
      this.hemi.color.copy(L.hemiSky);
      this.hemi.groundColor.copy(L.hemiGround);
      this.hemi.intensity = L.hemiI;
      this.ambient.color.copy(L.amb);
      this.ambient.intensity = L.ambI;
      this.sun.color.copy(L.sun);
      this.sun.intensity = L.sunI;
      fog.color.copy(L.fog);
    } else {
      this.renderer.toneMappingExposure = e ? 0.85 : 1.2;
      this.hemi.intensity = e ? LIGHT.eagleHemi : LIGHT.hemi;
      this.ambient.intensity = e ? LIGHT.eagleAmbient : LIGHT.ambient;
      this.sun.intensity = e ? LIGHT.eagleSun : LIGHT.sun;
      fog.color.setHex(e ? FOG_EAGLE : FOG_DUSK);
    }
    // mountain mist: thickens north of the level's mistZ, and more so up the ledges
    const Q = QUALITY[this.quality];
    const mz = this.def.mistZ;
    const mist = mz === undefined ? 0 : clamp((this.p.z - mz) / MIST.ramp, 0, 1) * (0.7 + 0.3 * clamp(this.p.y / 12, 0, 1));
    const reach = this.world ? WORLD_FOG : 1;
    fog.near = Q.fogNear * reach * (1 - MIST.near * mist) * (L?.fogMul ?? 1);
    fog.far = Q.fogFar * reach * (1 - MIST.far * mist) * (L?.fogMul ?? 1);
    if (!e && mist > 0) fog.color.lerp(FOG_MIST, mist * 0.75);
    // gloom (a cave, a night level): dim the sun and sky fill, shorten the fog and darken it
    const gloom = this.def.gloom ?? 0;
    if (gloom > 0) {
      this.hemi.intensity *= 1 - 0.55 * gloom;
      this.ambient.intensity *= 1 - 0.4 * gloom;
      this.sun.intensity *= 1 - 0.6 * gloom;
      fog.near *= 1 - 0.5 * gloom;
      fog.far *= 1 - 0.45 * gloom;
      if (!e) fog.color.lerp(FOG_GLOOM, gloom);
    }
    // wayang kulit: the lit kelir's colour and depth, and the player's shadow thrown from the nearest blencong
    this.wayangLook?.frame(dt, fog, p, this.def.wayang, this.shade, this.player.group.visible && !this.swim);
    this.ghaib.render(dt, this.time, e, p, fog);
    // trees and rocks stop at the fog; ferns (small, and many) much sooner
    const fo = this.level.foliage;
    const cam = this.camera.position;
    cullFoliage(fo.treeGroup, cam, fog.far + 8);
    cullFoliage(fo.rockGroup, cam, fog.far);
    cullFoliage(fo.fernGroup, cam, Math.min(fog.far, 45));
    // the falls flow
    if (this.level.flow) this.level.flow.offset.y = (this.time * 0.9) % 1;

    // the hidden tangkal turns and bobs; once taken it swells, rises and fades out
    if (this.charm?.group.visible) {
      this.charm.group.rotation.y += dt * (this.charmPopT === null ? 1.6 : 7);
      this.charm.group.position.y = 1.7 + Math.sin(this.time * 2) * 0.08;
      if (this.charmPopT !== null) {
        this.charmPopT += dt;
        const pop = charmPop(this.charmPopT);
        this.charm.group.scale.setScalar(pop.scale);
        this.charm.group.position.y += pop.lift;
        if (this.charmPopT >= FEEL.charmPop) {
          this.charmPopT = null;
          this.charm.group.visible = false;
          this.charm.group.scale.setScalar(1);
        }
      }
    }
    // exit beam pulse
    const eb = this.level.exitBeam.material as THREE.MeshBasicMaterial;
    if (eb.opacity > 0) eb.opacity = 0.3 + Math.sin(this.time * 3) * 0.08;

    // pepper cloud: swells, then thins out
    if (this.puff) {
      const f = this.puff;
      f.t += dt;
      f.mesh.visible = f.t < 1.4;
      f.mesh.scale.setScalar(0.4 + Math.min(1, f.t / 0.35) * (TOOL.pepperR - 0.4));
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * Math.max(0, 1 - f.t / 1.4);
    }
    // knife flight
    if (this.knifeFly) {
      const k = this.knifeFly;
      k.t += dt / 0.2;
      this.knifeMesh.visible = true;
      this.knifeMesh.position.lerpVectors(k.from, k.to, clamp(k.t, 0, 1));
      this.knifeMesh.lookAt(k.to);
      this.knifeMesh.rotateX(Math.PI / 2);
      if (k.t >= 1) {
        this.knifeFly = null;
        this.knifeMesh.visible = false;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

const CAM_LOOK = new THREE.Vector3();
const CAM_OFF = new THREE.Vector3();
const CAM_WANT = new THREE.Vector3();

/** Every mesh of a loaded model as one InstancedMesh, at each of the spots. */
function instanceModel(model: THREE.Object3D, list: Placed[], shadow: boolean): THREE.Group {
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
