// The game engine: its state, setting up, and starting, pausing and ending. Everything it does each frame lives in
// the system files beside this one, whose methods are added to Game at the bottom. See docs/CODEMAP.md.
import * as THREE from "three";
import { Riders } from "../riders";
import { newStamina } from "../stamina";
import { Boatmen } from "../boatmen";
import { buildLevel, disposeLevel, type Level } from "../level";
import { HARBOUR, type LevelDef } from "../levels";
import { type ExitDef } from "../worldgraph";
import { DEFAULT_LANG, type Lang } from "../i18n";
import { loadHorse } from "../horse";
import { type Saddled } from "../riding";
import { buildFern, buildJungleTrees } from "../trees";
import { type LoadView } from "../loadProgress";
import { loadProp, loadRigs, Rig, type Anim, type RigTemplate, type Role } from "../models";
import { World } from "../world";
import { Crowd, CrowdView } from "../folk";
import type { Sawah } from "../sawah";
import type { PasarLifeView } from "../pasarLife";
import { CAM_FOV } from "../talkCam";
import { DoorView, Homes, type HouseAt, type LiveDoor } from "../homes";
import { type Jemaah } from "../jemaah";
import { type Gelanggang } from "../gelanggang";
import { type Court } from "../court";
import { defaultWallet, type Store, type Wallet } from "../trade";
import type { Person } from "../folk";
import { RouteGrid } from "../route";
import type { WalkProgress, WorldWalk } from "../worldWalks";
import { Weather, type SkyLook } from "../daycycle";
import { RainView } from "../rain";
import { Fauna, FaunaView } from "../fauna";
import { clamp, type Box, type Vec2 } from "../logic";
import { NavDebug } from "../navDebug";
import { GhaibLayer } from "../ghaibLayer";
import { type IntroState } from "../intro";
import type { Checkpoint } from "../save";
import { QUALITY, pixelRatioFor, type Quality } from "../touch";
import { FX, PostFX, fxOff } from "../postfx";
import { GLOW, glowing } from "../glow";
import { ACES_INVERSE_GLSL } from "../tone";
import { BASE_MODS, type SkillMods } from "../skills";
import { packFog } from "../fog";
import { Feel } from "../feel";
import { FIRST_STEP } from "../gameplayAudio";
import type { GameCue } from "../cueMix";
import { type ToolId } from "../tools";
import { forgedWeapon } from "../forge";
import { Chronicle, type ChronicleData } from "../chronicle";
import { Dalang } from "../wayang";
import { WayangLook } from "../wayangLook";
import { Held } from "../context";
import { DEADZONE, type KeyBinds, type PadBinds } from "../controls";
import { buildNav, type NavGrid } from "../nav";
import { refile, type BoxIndex, type Boxes, type Filed } from "../boxIndex";
import { PantunGates } from "../pantunGates";
import { TIDE, floodShare, tideAt, type TideReading, type TideState } from "../tide";
import { type Phase, type LoseReason, type ChatOpt, type RunStats, type GameCallbacks } from "./types";
import { installHaze } from "../haze";
import { TORCH, TOOL, FOG_DUSK, ROCK, SWIM, LIGHT, MAX_HP, BOAT, JUNGLE_TREE_H, TORCH_AT, type Burning, type Horse, type Boat, START_KNIVES, type Guard, makePendekar, makeHandBlades, makeTorch, makeRiderView, dropRiderView, makeArmsView, type Carcass } from "./shared";
import { spawn, type SpawnSystem } from "./spawn";
import { input, type InputSystem } from "./input";
import { opening, type OpeningSystem } from "./opening";
import { objectives, type ObjectivesSystem } from "./objectives";
import { talk, type TalkSystem } from "./talk";
import { jobs, type JobsSystem } from "./jobs";
import { street, type StreetSystem } from "./street";
import { kenalan, type KenalanSystem } from "./kenalan";
import { cerita, type CeritaSystem } from "./cerita";
import type { Company } from "../company";
import type { Site } from "../kenalan";
import type { Street } from "../street";
import type { JobId, JobLog } from "../jobs";
import { map, type MapSystem } from "./map";
import { coop, type CoopSystem } from "./coop";
import { tools, type Flight, type ToolsSystem } from "./tools";
import { type Gesture, type Poser } from "../gesture";
import { newLanding } from "../mantle";
import { forage, type ForageSystem } from "./forage";
import { village, type VillageSystem } from "./village";
import { debug, type DebugSystem } from "./debug";
import { travel, type TravelSystem } from "./travel";
import { animation, type AnimationSystem } from "./animation";
import { loop, type LoopSystem } from "./loop";
import { water, type WaterSystem } from "./water";
import { climbing, type ClimbingSystem } from "./climbing";
import { openWorld, type OpenWorldSystem } from "./openWorld";
import { townsfolk, type TownsfolkSystem } from "./townsfolk";
import { weapons, type WeaponsSystem } from "./weapons";
import { wildlife, type WildlifeSystem } from "./wildlife";
import { guards, type GuardsSystem } from "./guards";
import { stealth, type StealthSystem } from "./stealth";
import { boats, type BoatsSystem } from "./boats";
import { horses, type HorsesSystem } from "./horses";
import { combat, type CombatSystem } from "./combat";
import { hud, type HudSystem } from "./hud";
import { sky, type SkySystem } from "./sky";
import { render, type RenderSystem } from "./render";

export type * from "./types";

/** the methods each system file adds (see Object.assign below) */
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export interface Game extends SpawnSystem, InputSystem, OpeningSystem, ObjectivesSystem, TalkSystem, JobsSystem, StreetSystem, KenalanSystem, CeritaSystem, MapSystem, CoopSystem, ToolsSystem, ForageSystem, VillageSystem, DebugSystem, TravelSystem, AnimationSystem, LoopSystem, WaterSystem, ClimbingSystem, OpenWorldSystem, TownsfolkSystem, WeaponsSystem, WildlifeSystem, GuardsSystem, StealthSystem, BoatsSystem, HorsesSystem, CombatSystem, HudSystem, SkySystem, RenderSystem {}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class Game {
  phase: Phase = "title";
  loseReason: LoseReason = null;
  renderer: THREE.WebGLRenderer;
  /** the High look (bloom, occlusion, ink, grading: postfx.ts); null on Low, or with ?fx=off */
  post: PostFX | null = null;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  level: Level;
  nav: NavGrid;
  navDbg: NavDebug | null = null;
  sky: THREE.Mesh;
  player = makePendekar();
  /** Mixamo models, once loaded (empty when public/models has none) */
  rigs: Partial<Record<Role, RigTemplate>> = {};
  playerRig: Rig | null = null;
  /** the player dressed for the saddle, sat astride once: shown in place of the other on horseback */
  saddleRig: Rig | null = null;
  saddle: Saddled | null = null;
  /** seconds left of the stab animation after a takedown */
  stabT = 0;
  disposed = false;
  /** the open-world map, on a level with `world` set */
  world: World | null = null;
  /** where the world's colliders were last gathered round the player, and the world's asset count then */
  worldAt: { x: number; z: number; v: number } | null = null;
  worldPlaced = false;
  /** the open map's townsfolk and patrols are out (they wait for the terrain, to know where the water is) */
  worldPeople = false;
  crowd: Crowd | null = null;
  /** riders on the main roads (riders.ts), and their horses and figures */
  riders: Riders | null = null;
  riderViews = new Map<number, ReturnType<typeof makeRiderView>>();
  crowdView: CrowdView | null = null;
  /** the people at work in the rice fields round the player (sawah.ts), and the Pasar's mats, awnings and smoke (pasarLife.ts) */
  sawah: Sawah | null = null;
  sawahView: CrowdView | null = null;
  pasarLife: PasarLifeView | null = null;
  scareT = 0;
  /** the families in the kampung houses round the player and their doors (homes.ts) */
  homes: Homes | null = null;
  homeView: CrowdView | null = null;
  /** the folk at prayer (jemaah.ts): walking to the halls round the player at the azan, in the rows, and home after */
  jemaah: Jemaah | null = null;
  /** the prayer whose azan was last called (its day and name) */
  prayerKey = "";
  /** from the azan to the end of the prayer */
  praying = false;
  /** the Sultan's court and household in the Istana (court.ts), the Istana itself once it is in, and their figures */
  court: Court | null = null;
  istanaAt: HouseAt | null = null;
  istanaT = 0;
  courtView: CrowdView | null = null;
  /** the gelanggang by the balairung (gelanggang.ts): the pesilat walking there and away, at practice, and the guru's next call */
  gelanggang: Gelanggang | null = null;
  guruT = 0;
  doorView: DoorView | null = null;
  homesAt: { x: number; z: number; v: number } | null = null;
  /** breaking a palang with the keris (held E) */
  forcing: { door: LiveDoor; t: number; beat: number; at: Vec2 } | null = null;
  /** money, the bag and the peti at home (from the save) */
  wallet: Wallet = defaultWallet();
  /** the conversation (or the trade, or the peti) open now */
  chat: { who: Person | null; as?: string; kind: "folk" | "shop" | "ulama" | "peti"; shop: string | null; house: number; opts: ChatOpt[]; sel: number; line: string[]; said?: string[]; panel: "trade" | "forge" | "store" | null; store?: Store; hawk?: boolean; hawked?: number } | null = null;
  /** shops greeted (a little off) and taunted (will not trade), by house, for this visit */
  greetedShops = new Set<number>();
  tauntedShops = new Set<number>();
  chatN = 0;
  /** seconds left of the player's own salam */
  greetT = 0;
  /** the camera on the face of the one spoken to: how far in it is (0..1), where it stands (null: no room, it stays), what it looks at */
  talkView: { who: Person; k: number; at: THREE.Vector3 | null; face: THREE.Vector3 } | null = null;
  /** jobs taken from the townsfolk (from the save), the one the HUD speaks of, and the thing one of them has the player find */
  jobLog: JobLog = {};
  jobTrack: JobId | null = null;
  /** story missions told in the town (cerita.ts): the one gone to from there, whose teller the player comes back to; the one last spoken of as done; the one last set out on */
  storyBack: string | null = null;
  taleSaid: string | null = null;
  taleTried: string | null = null;
  jobProp: THREE.Group | null = null;
  /** what happens on the streets near the player (street.ts), and the figures of those in it */
  street: Street | null = null;
  streetView: CrowdView | null = null;
  /** the named people of the town (kenalan.ts), their houses as they are found, and their figures */
  company: Company | null = null;
  siteHouses = new Map<Site, HouseAt>();
  companyView: CrowdView | null = null;
  /** where the player's own rumah stands, once found */
  ownHome: Vec2 | null = null;
  /** kampung houses within 120 m (counted once a second): a village brings out more people */
  village = { n: 0, t: 0 };
  /** the open map's animals (fauna.ts) */
  fauna: Fauna | null = null;
  faunaView: FaunaView | null = null;
  squawkT = 0;
  /** the open map's horses are out (once every asset is in, so they stand clear of the houses) */
  horsesLaid = false;
  /** the open map's route planner (built the first time a marker is set), the marker, the way there, and the ride */
  routeGrid: RouteGrid | null = null;
  /** the planner was built after every asset had loaded (before that, it is built again next time) */
  routeFull = false;
  dest: Vec2 | null = null;
  pins: Vec2[] = [];
  route: Vec2[] | null = null;
  worldWalks: readonly WorldWalk[] = [];
  walk: WalkProgress | null = null;
  autoRide: { i: number; slow: number; replans: number } | null = null;
  destBeam: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial> | null = null;
  /** town cells (LANE.cell squares) whose lanes have been laid */
  laneCells = new Set<number>();
  /** the open map's walking grid round the player (ground only), where it was built and when */
  worldNav: { grid: NavGrid; x: number; z: number; v: number; t: number; solid: BoxIndex } | null = null;
  /** the level's colliders and occluders filed by place (solid, occluding); worldTick bumps this when it gathers them again */
  collidersV = 0;
  private solidFiled: Filed | null = null;
  private occludingFiled: Filed | null = null;
  guards: Guard[] = [];
  keys = new Set<string>();
  raf = 0;
  /** frames drawn since the game was paused: the paused world is frozen, so after a couple it is not drawn again (the map gets the GPU) */
  stillFrames = 0;
  last = 0;
  hudTimer = 0;
  time = 0;

  // player state
  p = { x: 0, y: 0, z: 0, vy: 0, grounded: true, yaw: 0, moving: false, running: false };
  /** his own stamina (stamina.ts); a horse has its own */
  tenaga = newStamina();
  crouchToggle = false;
  /** in the water: diving or at the surface, breath left, and a short gasp after running out (no diving) */
  swim: { under: boolean; breath: number; gasp: number } | null = null;
  ripple: THREE.Mesh | null = null;
  /** a floor overhead is too low to stand under (stilt houses) */
  lowCeiling = false;
  /** pasang surut: the tide this frame, and the state last announced */
  tide: TideReading = tideAt(0, 0.75);
  tideSaid: TideState | null = null;
  camYaw = (3 * Math.PI) / 4;
  camPitch = 0.35;
  camPos = new THREE.Vector3();
  /** lip: how far along the way to the landing the ledge's edge is (m) */
  climb: { t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3; lip: number } | null = null;
  /** air assassination in flight: the player tracks the guard and kills him on landing */
  leap: { t: number; dur: number; from: THREE.Vector3; guard: Guard } | null = null;
  eagle = false;
  /** alam ghaib: semangat meter, bunian paths and the puteri's tally (ghaibLayer.ts) */
  ghaib = new GhaibLayer(this.scene);
  /** what the learned Ilmu skills change (setSkills) */
  mods: SkillMods = BASE_MODS;
  knives = START_KNIVES;
  knifeCd = 0;
  tool: ToolId = "knife";
  stones = TOOL.stones;
  pepper = TOOL.pepper;
  /** sumpit darts on the belt; filled once each time out when a sumpit is owned */
  darts = 0;
  /** torches on the belt, those thrown and burning, the player's own in hand, and the lights for them */
  torches = TORCH.carry;
  burning: Burning[] = [];
  heldTorch = makeTorch(0.9);
  torchLights: THREE.PointLight[] = [];
  /** a line in the water: the float, when the next bite comes (s), and a bite on now (s left to strike) */
  fishing: { at: THREE.Vector3; t: number; next: number; bite: number; rig: THREE.Group } | null = null;
  /** hunted animals lying where they fell, to take */
  carcasses: Carcass[] = [];
  /** travel stops reached, and when next to look for new ones */
  stops: string[] = [];
  stopT = 0;
  dartsFilled = false;
  /** the blades carried on the body (shown per the blade in hand) */
  armsView = makeArmsView();
  /** the blade drawn in the right hand while fighting (placed at the hand each frame, aimed by the strike) */
  hand = makeHandBlades();
  handBone: THREE.Object3D | null = null;
  handBoneOf: Rig | null = null;
  /** seconds the blade stays drawn after the last fighting */
  drawnT = 0;
  /** tool wheel held open: the stick / mouse offset that picks a slot, and the slot it points at */
  wheel: { x: number; y: number; sel: ToolId } | null = null;
  /** pepper cloud: seconds since thrown */
  puff: { t: number; mesh: THREE.Mesh } | null = null;
  hp = MAX_HP;
  hurtT = 99;
  hurtAnimT = 0;
  roll: { t: number; dx: number; dz: number } | null = null;
  /** a kuncian being made: the guard held, how long so far, and where he is drawn from and to */
  kuncian: { g: Guard; t: number; from: Vec2; to: Vec2 } | null = null;
  rollCd = 0;
  parryT = 0;
  parryCd = 0;
  swing: { t: number; hit: boolean; heavy: boolean } | null = null;
  /** seconds E / left click has been held toward a strike, or null when not readying one */
  charge: number | null = null;
  lastGuardSwing = -9;
  moveDir = { x: 0, z: 1 };
  playerKick: Anim | null = null;
  lampTimer = 0;
  /** the open map's hour and weather (daycycle.ts): seconds since it was laid, the showers, and this frame's look */
  dayT = 0;
  weather = new Weather();
  skyLook: SkyLook | null = null;
  rain: RainView | null = null;
  worldLamps: THREE.PointLight[] = [];
  /** the guards' sight and hearing this frame, as shares of a clear day's (dark and rain cut them) */
  sightMul = 1;
  hearMul = 1;
  /** the player stands in lamp or torch light on the open map (his clothes show as by day) */
  inLight = false;
  nightSaid: boolean | null = null;
  rainSaid = false;
  sunDisc!: THREE.Mesh;
  /** resting (Z): sitting out with time running fast, or asleep under a roof (t: seconds since lying down) */
  rest: { sleep: boolean; t: number; slept: boolean; heal: number } | null = null;
  boats: Boat[] = [];
  /** the sampan the player sits in, or null on foot */
  boat: Boat | null = null;
  boatModel: THREE.Object3D | null = null;
  /** the open map: sampans are moored (once every asset is in), the one the player last sat in, and which mount they last rode */
  boatsLaid = false;
  myBoat: Boat | null = null;
  lastMount: "horse" | "boat" | null = null;
  /** a sampan on its way to the player (H): where to, seconds, seconds hardly moving, seconds since the spot was picked */
  boatCalled: { b: Boat; to: { x: number; z: number; yaw: number }; t: number; still: number; re: number } | null = null;
  /** the solid things standing in the water round the player (boats.ts waterBoxes), and the water planner (built when first wanted) */
  boatBoxes: { at: number; list: Box[] } | null = null;
  waterGrid: RouteGrid | null = null;
  waterFull = false;
  /** the open map's boatmen (boatmen.ts), their sampans and the seated figures drawn with them */
  boatmen: Boatmen | null = null;
  boatmenGroups = new Map<number, THREE.Group>();
  boatPeople: Person[] = [];
  boatPool = new Map<number, Person>();
  boatView: CrowdView | null = null;
  plantModels: { trees: THREE.Object3D[]; fern: THREE.Object3D | null } | null = null;
  rockModels: THREE.Object3D[] = [];
  horses: Horse[] = [];
  /** the horse last ridden (at first the one by the start): the one that comes when called */
  myHorse: Horse | null = null;
  called: { h: Horse; t: number; still: number } | null = null;
  /** the horse the player rides, or null */
  horse: Horse | null = null;
  /** jetties and other decks a boat cannot pass (bridges and planks span the river and it slips under them) */
  boatBlockers: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  /** main: the level's objective (kill or steal) is still to do */
  objective: "main" | "escape" = "main";
  /** steal objectives: the item's mesh, and whether it has been taken */
  loot: THREE.Group | null = null;
  taken = false;
  /** this mission's hidden tangkal: its mesh and spot, and whether the player already has it (setAmuletFound) */
  charm: { group: THREE.Group; x: number; z: number; id: string; name: string } | null = null;
  /** explored squares for the pause map; cleared on a fresh attempt, kept across a checkpoint retry */
  fog: { cols: number; rows: number; seen: Uint8Array; at: number } = { cols: 0, rows: 0, seen: new Uint8Array(0), at: -1 };
  /** the saved explored map for this level (packed), laid under each fresh attempt */
  fogSaved: string | null = null;
  fogDirty = false;
  /** gate travel: seconds stood in a gate, the gate, a swap queued for the end of the frame, arrival grace, fade-in after the swap */
  gateDwell = 0;
  gateNow: ExitDef | null = null;
  lang: Lang = DEFAULT_LANG;
  /** `arrive` left out: at the map's own start */
  pendingTravel: { to: string; arrive?: ExitDef["arrive"] } | null = null;
  gateCd = 0;
  gateFade = 0;
  /** Kitab places already written (from the save), so each is announced once */
  kitab = new Set<string>();
  kitabT = 0;
  /** gate sentries and their pantun passwords */
  pantun = new PantunGates({ toast: (t) => this.toast(t), learn: (id) => this.cb.onPantun?.(id) });
  /** the overheard subtitle, its time left and priority; idle chatter waits idleT between lines */
  talk = { text: "", t: 0, pri: -1 };
  idleT = 6;
  lastLine = "";
  /** a townsfolk talk being overheard: the pair, its lines and which is spoken now */
  overheard: { a: Person; b: Person; lines: string[]; i: number } | null = null;
  lastTalk = -1;
  charmFound = false;
  /** set when an alarm is raised on an undetected mission; the mission ends after this frame's guards */
  detected = false;
  hidden = false;
  carrying: Guard | null = null;
  hemi!: THREE.HemisphereLight;
  ambient!: THREE.AmbientLight;
  sun!: THREE.DirectionalLight;
  toastText = "";
  toastT = 0;
  lockedOnce = false;
  /** touch mode never takes pointer lock: while it is held, setPointerCapture in the touch controls throws */
  touch = false;
  intro: IntroState | null = null;
  introKey = "";
  /** the player's hands over the clip (gesture.ts): the poser once the model is in, the gesture being made, the obor arm's lift */
  poser: Poser | null = null;
  gest: Gesture | null = null;
  torchW = 0;
  /** the knees giving as the feet come down off a ledge or a fall (mantle.ts) */
  landing = newLanding();
  /** where the sumpit rests on the back, while it is up at the mouth */
  sumpitRest: { p: THREE.Vector3; q: THREE.Quaternion } | null = null;
  /** knives, stones, obor and darts on their way (tools.ts), and what is being picked up, left lying till the hand is there */
  flights: Flight[] = [];
  taking: { mesh: THREE.Object3D; t: number; remove: boolean }[] = [];
  disposers: (() => void)[] = [];
  touchMove = { x: 0, y: 0, run: false };
  padMove = { x: 0, y: 0, run: false };
  padPrev: boolean[] = [];
  /** key code each held pad button resolved to at press, so release matches */
  padHeld = new Held();
  /** R1: when it went down, and whether it has become a tool-wheel hold */
  padTool: { t: number; wheel: boolean } | null = null;
  lookSens = 1;
  invertY = false;
  invertX = false;
  padSens = 1;
  deadzone = DEADZONE;
  keyBinds: KeyBinds = {};
  padBinds: PadBinds = {};
  /** ease the camera back behind the player while moving without touching the look controls */
  autoCam = true;
  /** seconds since the last look input (mouse, touch drag or right stick) */
  lookIdle = 0;
  /** camera shake, hit-stop and dip (feel.ts) */
  feel = new Feel();
  playCue?: (cue: GameCue, volume?: number) => void;
  stepPhase = FIRST_STEP;
  /** where the horse's stride is (0..1, moveSounds.ts), and whether the player's being out of breath has been heard */
  hoofPhase = 0;
  blownHeard = false;
  /** seconds into the charm pickup pop, or null */
  charmPopT: number | null = null;
  /** eased camera look height, so crouching does not snap the view */
  camLookY: number | null = null;
  run: RunStats = { time: 0, alerts: 0, fromStart: true };
  /** what happened this attempt, for the hikayat told at the end (chronicle.ts) */
  chron = new Chronicle();
  readonly quality: Quality;
  def: LevelDef;
  /** wayang kulit missions: the shadow-play look, the narrator, and the player's shadow on the screen this frame (0..1) */
  wayangLook: WayangLook | null = null;
  dalang = new Dalang();
  shade = 0;
  /** the mission being played */
  get levelDef(): LevelDef {
    return this.def;
  }

  constructor(
    public container: HTMLElement,
    public cb: GameCallbacks,
    opts: { quality?: Quality; touch?: boolean; level?: LevelDef } = {},
  ) {
    this.touch = !!opts.touch;
    this.def = opts.level ?? HARBOUR;
    this.quality = opts.quality ?? "high";
    const Q = QUALITY[this.quality];
    // the High look (postfx.ts); ?fx=off, or a list such as ?fx=-ao,-ink, turns its touches off to compare
    const off = fxOff(window.location.search);
    const look = this.quality === "high" && !off.has("all");
    // with it the world is drawn into a multisampled picture of its own, so the screen itself needs no antialiasing
    this.renderer = new THREE.WebGLRenderer({ antialias: Q.antialias && !look, powerPreference: "high-performance" });
    // asking after every new shader's errors makes the page wait for each one to compile
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.setPixelRatio(pixelRatioFor(this.quality, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    // PCFSoftShadowMap was removed in r182 (three falls back to PCF with a warning), so ask for PCF directly
    this.renderer.shadowMap.type = Q.basicShadows ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.post = look ? PostFX.make(this.renderer, off) : null;
    // flames, lamps and lit windows shine past daylight only where the bloom can show it (glow.ts)
    GLOW.value = this.post?.bloom ? FX.glow : 1;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = "block";

    this.camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.1, 400);
    this.scene.fog = new THREE.Fog(FOG_DUSK, Q.fogNear, Q.fogFar);
    // the fog becomes layered haze, and lit faces take their facets and warm/cool light (haze.ts)
    installHaze();

    // sky dome
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(300, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        // the colours are screen colours (sRGB). Straight to the screen they are written as they are, neither lit nor
        // tone-mapped; with the High look (POST) they go through the tone map's inverse, so they come out the same at
        // the end, and the sun's disc outshines them for the bloom. High quality also draws clouds (CLOUDS).
        defines: { ...(this.post ? { POST: 1 } : {}), ...(look && !off.has("clouds") ? { CLOUDS: 1 } : {}) },
        uniforms: {
          uHor: { value: new THREE.Vector3(0.98, 0.56, 0.32) },
          // the horizon away from the sun, and how far toward uHor it turns facing the sun (the haze blends the same: haze.ts)
          uFar: { value: new THREE.Vector3(0.98, 0.56, 0.32) },
          uGlow: { value: 0 },
          uMid: { value: new THREE.Vector3(0.62, 0.32, 0.4) },
          uTop: { value: new THREE.Vector3(0.12, 0.12, 0.3) },
          uSunDir: { value: new THREE.Vector3(0, -1, 0) },
          uSun: { value: new THREE.Vector3(0, 0, 0) },
          uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
          uNight: { value: 0 },
          uCloud: { value: 0 },
          uTime: { value: 0 },
          uExposure: { value: 1 },
        },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: `
uniform vec3 uHor; uniform vec3 uFar; uniform float uGlow; uniform vec3 uMid; uniform vec3 uTop; uniform vec3 uSunDir; uniform vec3 uSun; uniform vec3 uMoonDir;
uniform float uNight; uniform float uCloud; uniform float uTime; uniform float uExposure;
varying vec3 vP;
float h31(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
#ifdef CLOUDS
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.31;
    a *= 0.5;
  }
  return v;
}
#endif
#ifdef POST
${ACES_INVERSE_GLSL}
vec3 skyLin(vec3 c) { return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045)))); }
#endif
void main() {
  vec3 d = normalize(vP);
  float h = d.y;
  vec3 hor = mix(uFar, uHor, pow(max(dot(d, uSunDir), 0.0), 2.0) * uGlow);
  vec3 c = mix(hor, uMid, smoothstep(0.0, 0.22, h));
  c = mix(c, uTop, smoothstep(0.18, 0.75, h));
  float s = max(dot(d, uSunDir), 0.0);
  float sunUp = smoothstep(-0.1, 0.02, uSunDir.y);
  float m = max(dot(d, uMoonDir), 0.0);
  // how much cloud stands in front of this bit of sky
  float cover = 0.0;
#ifdef CLOUDS
  if (h > 0.0) {
    // one layer overhead, seen flatter toward the horizon, drifting on the wind; the weather's cloud fills it in
    vec2 q = d.xz / (h + 0.1) * 0.8 + vec2(uTime * 0.006, uTime * 0.0025);
    float n = fbm(q);
    float share = mix(0.38, 0.95, uCloud);
    cover = smoothstep(1.0 - share, 1.0 - share + 0.3, n) * smoothstep(0.0, 0.16, h);
    // thinner toward the sun, so that side is lit: pale tops, the sky's own dusk colours in the bellies
    float lit = clamp(0.55 + (n - fbm(q + normalize(uSunDir.xz + vec2(1e-4)) * 0.09)) * 5.0, 0.0, 1.0);
    vec3 belly = mix(uMid, uTop, 0.4) * mix(0.6, 0.85, sunUp) + 0.02;
    vec3 crown = mix(uHor, vec3(1.0, 0.98, 0.94), 0.55 * sunUp) + uSun * pow(s, 5.0) * 0.5 * sunUp + vec3(0.32, 0.36, 0.45) * pow(m, 6.0) * uNight * 0.6;
    vec3 cc = mix(mix(belly, crown, lit), mix(uHor, uMid, 0.45), uCloud * 0.45);
    c = mix(c, cc, cover * 0.9);
  }
#endif
  c += uSun * pow(s, 10.0) * 0.3 * (1.0 - 0.85 * uCloud) * sunUp * (1.0 - 0.6 * cover);
  float disc = pow(s, 900.0) * (1.0 - 0.85 * uCloud) * sunUp * (1.0 - 0.95 * cover);
  c += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99955, 0.9997, m) * 0.9 + pow(m, 40.0) * 0.08) * uNight * (1.0 - 0.8 * uCloud) * (1.0 - 0.9 * cover);
  float st = step(0.9972, h31(floor(d * 260.0))) * smoothstep(0.03, 0.3, h);
  c += vec3(st) * uNight * (1.0 - uCloud) * 0.85 * (1.0 - cover);
#ifdef POST
  gl_FragColor = vec4(acesInverse(skyLin(clamp(c, 0.0, 0.96))) / uExposure + skyLin(uSun) * disc * 40.0, 1.0);
#else
  gl_FragColor = vec4(c + uSun * disc * 5.0, 1.0);
#endif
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
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), glowing(new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false })));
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

  /** Begin the mission, from the beginning or from the "target down" checkpoint. Guard and alert state is never restored. */
  start(from: Checkpoint = "start") {
    this.followTale();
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
  /** Linear story: gates into maps the story has not reached stay shut. Set by the UI from the save. */
  gateOpen: (levelId: string) => boolean = () => true;
  gateLockedAt: string | null = null;
  // ------------------------------------------------------------------ Dua pemain: the Kapitan's hand
  // A friend plays the Kapitan from a phone (kapitanHost.ts). This game is authoritative: the host
  // checks limits, cooldowns and the rate limit (kapitan.ts); these methods only check the world.
  kap = {
    epoch: 0,
    lanterns: [] as { x: number; z: number; obj: THREE.Group }[],
    /** guards sent somewhere keep "hearing" the spot until they reach it (hold: until the time runs out) */
    orders: new Map<Guard, { x: number; z: number; until: number; hold: boolean }>(),
    /** where a guard last saw the pendekar, in play time */
    seen: null as { x: number; z: number; t: number } | null,
  };
  get maxHp() {
    return MAX_HP + this.mods.maxHp;
  }
  get maxKnives() {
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
  /** The save's cumulative restu: the bunian paths shine brighter or flicker, and semangat drains slower when blessed. */
  setRestu(restu: number) {
    this.ghaib.setRestu(restu);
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

  /** night on the open map: torches are lit */
  get torchNight() {
    return !!this.world && (this.skyLook?.dark ?? 0) > TORCH.night;
  }
  dispose() {
    this.disposed = true;
    this.wayangLook?.dispose();
    this.post?.dispose();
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
  setPhase(p: Phase, reason: LoseReason = null) {
    this.phase = p;
    this.stillFrames = 0;
    this.loseReason = reason;
    if (p !== "playing" && document.pointerLockElement) document.exitPointerLock();
    if (p === "won" || p === "lost") this.chron.end(p === "won", reason);
    if (p !== "playing" && this.fogDirty && this.fog.cols) {
      this.fogDirty = false;
      this.cb.onExplored?.(this.def.id, packFog(this.fog.seen));
    }
    this.cb.onPhase(p, reason);
  }
  toast(t: string) {
    this.toastText = t;
    this.toastT = 2.2;
  }

  // ------------------------------------------------------------------ loop

  frame = (now: number) => {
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
    // paused: the world stands still behind the menu, so draw it a couple of times and then leave the GPU to the map
    // (the map's picture still paints a few rows a frame)
    if (this.phase === "paused" && this.stillFrames >= 2) {
      this.world?.stepMapArt();
      return;
    }
    this.stillFrames = this.phase === "paused" ? this.stillFrames + 1 : 0;
    this.render(dt);
  };

  get crouched() {
    return !!this.boat || this.lowCeiling || this.keys.has("ControlLeft") || this.keys.has("ControlRight") || this.crouchToggle;
  }
  worldFailed = false;
  /** character models and the horse, for the loader */
  rigsIn: [number, number] = [0, 10];
  rigsDone = false;
  horseDone = false;
  loadSent: LoadView | null | undefined;
  /** the blade in hand, as far as the smith has taken it (forge.ts) */
  get wpn() {
    return forgedWeapon(this.wallet.wield, this.wallet.forged[this.wallet.wield] ?? 0);
  }
  /** the player's feet are in the mud (not on a deck or a roof above it) */
  get mudUnderfoot() {
    return this.p.y < 0.1 && !this.swim && this.onMud(this.p.x, this.p.z);
  }
  /** climbing out of the water: a little higher at the top of the tide */
  get swimReach() {
    return SWIM.climbRise + TIDE.reach * floodShare(this.tide.k);
  }

  /** what guards stand on and bump into: on the open map the wider set gathered for their grid, when there is one */
  get guardBoxes(): Boxes {
    return this.worldNav?.solid ?? this.solid;
  }

  /** the level's colliders filed by place (boxIndex.ts): what the body, the camera, horses and tools ask about one spot */
  get solid(): BoxIndex {
    return (this.solidFiled = refile(this.level.colliders, this.collidersV, this.solidFiled)).ix;
  }

  /** the level's occluders filed by place: what guards' sight lines are tried against */
  get occluding(): BoxIndex {
    return (this.occludingFiled = refile(this.level.occluders, this.collidersV, this.occludingFiled)).ix;
  }

  // ------------------------------------------------------------------ horses

  /** on a boat or a horse, or swimming: no jumping, rolling, striking or carrying */
  get mounted() {
    return !!this.boat || !!this.horse || !!this.swim;
  }
}

Object.assign(Game.prototype, spawn, input, opening, objectives, talk, jobs, street, kenalan, cerita, map, coop, tools, forage, village, debug, travel, animation, loop, water, climbing, openWorld, townsfolk, weapons, wildlife, guards, stealth, boats, horses, combat, hud, sky, render);
