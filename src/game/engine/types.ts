// What the engine tells the screen, and what the screen can ask of it.
import { type LevelDef } from "../levels";
import { type LoadView } from "../loadProgress";
import { type ItemId, type Store, type Wallet } from "../trade";
import { type GuardState } from "../logic";
import type { Checkpoint } from "../save";
import { type ToolId } from "../tools";
import { type WeaponId } from "../weapons";
import { type Mode, type UseKind } from "../context";
import { type PadStyle } from "../controls";
import type { PantunHud } from "../pantun";
import { type TideReading } from "../tide";
import type { JobId, JobLog } from "../jobs";
import type { WalkProgress, WorldWalk } from "../worldWalks";

/** The chronicle keeps its own English wording for kills; the HUD toast is a dictionary key per kind. */

export type Phase = "title" | "intro" | "playing" | "paused" | "won" | "lost";

/** slain: cut down in a fight; detected: any alarm, on a mission that must stay unseen */
export type LoseReason = "slain" | "detected" | null;

/** what can be said to someone (hold T / d-pad up / Cakap) */
export type ChatOpt = "greet" | "taunt" | "way" | "news" | "trade" | "forge" | "hawk" | "job" | "jobGive" | "jobYes" | "jobNo" | "story" | "storyGo" | "storyNo" | "goods" | "walk" | "bye";

export interface ChatHud {
  /** who is being spoken to, and what they said last (HUD messages, shown one after another) */
  who: string;
  line: string[];
  opts: ChatOpt[];
  sel: number;
  /** there is someone there: the camera is on their face, and the words keep below it */
  face: boolean;
  panel:
    | null
    | { kind: "trade"; shop: string; hawk?: boolean; greeted: boolean; pitis: number; sells: { id: ItemId; price: number; ok: boolean }[]; buys: { id: ItemId; price: number; n: number }[] }
    | { kind: "forge"; greeted: boolean; pitis: number; rows: { id: WeaponId; tier: number; price: number | null; ok: boolean }[] }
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
  /** stamina left, 0..1: the horse's in the saddle, else the player's own (null in the water or a boat); blown: none to sprint on yet */
  stamina?: number | null;
  blown?: boolean;
  alert: GuardState | "calm";
  objective: string;
  northDeg: number;
  objDeg: number | null;
  /** what the minimap draws (map.ts miniMapState): the player, the marker and route, pins, the objective */
  mini?: MapState;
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
  /** Options / Start pressed in play: the game has just paused, open the settings over it */
  onPadOptions?: () => void;
  /** B / Circle on a menu screen */
  onPadBack?: () => void;
  /** any gamepad button pressed on a menu screen; return true to consume it (the "press any button" splash) */
  onPadAny?: () => boolean;
  /** d-pad up (-1) or down (+1) on a menu screen */
  onPadNav?: (dir: -1 | 1) => void;
  /** LB / RB (shoulder: true) or d-pad left / right on a menu screen: previous (-1) or next (+1) tab */
  onPadTab?: (dir: -1 | 1, shoulder: boolean) => void;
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
  /** a job taken or moved on (jobs.ts), for the save */
  onJobs?: (log: JobLog) => void;
}

/** a job on the pause map: under way (where it leads), on offer (where it is given) or done; goal is a HUD message */
export interface JobMark {
  id: JobId;
  state: "active" | "offer" | "done";
  x: number;
  z: number;
  goal: string;
  pay: number;
}

/** the next story mission on the open map (cerita.ts): where its teller is, and how far the story has come; goal is a HUD message */
export interface StoryMark {
  level: string;
  x: number;
  z: number;
  goal: string;
  done: number;
  total: number;
}

/** Where things stand, for the pause menu's map and gear tabs (read when the game pauses). */
export interface MapState {
  player: { x: number; z: number; yaw: number };
  /** the open map: the marker the player set, and the way there (route.ts) */
  dest?: { x: number; z: number } | null;
  route?: { x: number; z: number }[] | null;
  /** Melaka walking routes, and the next stop on the one the player is following. */
  walks?: readonly WorldWalk[];
  walk?: WalkProgress | null;
  /** the horse or sampan the player is on, and whether it is taking them to the marker (null on foot) */
  mount?: { kind: "horse" | "boat"; auto: boolean } | null;
  /** the open map: plain pins the player dropped (no route), its flat picture (World.mapImage), and the hour */
  pins?: { x: number; z: number }[];
  /** the player's own rumah (the peti is inside) */
  home?: { x: number; z: number } | null;
  /** the smiths' forges of the open map (pandai.ts) */
  forges?: readonly { x: number; z: number }[];
  /** the open map's jobs (jobs.ts) */
  jobs?: JobMark[];
  /** the open map's next story mission (null: all done) */
  story?: StoryMark | null;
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

export interface IntroView {
  text: string;
  /** 0..1 */
  opacity: number;
  /** black overlay alpha, 0..1 */
  fade: number;
}
