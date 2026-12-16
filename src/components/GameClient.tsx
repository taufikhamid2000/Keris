"use client";

import { listenToTown } from "@/game/ambience";
import { firstKotaWin } from "@/game/epilogue";
import Epilogue from "./Epilogue";
import ChapterSelect from "./ChapterSelect";
import { CHAPTERS, STORY, chapterComplete, isUnlocked, nextStoryLevelId, storyLevelId } from "@/game/chapters";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Game, HudState, IntroView, LoseReason, MapState, Phase } from "@/game/engine";
import { TOOLS, toolName } from "@/game/tools";
import { isTouchDevice, pickQuality, qualityFromUrl } from "@/game/touch";
import { nameButtons, padName } from "@/game/controls";
import { InputContext, PAD_CONFIRM_EVENT, useButtons, useDevice } from "./useInput";
import { LEVELS, initialLevel, missionText, type LevelDef } from "@/game/levels";
import { MELAKA } from "@/game/melaka";
import { PLACES } from "@/game/kitab";
import { freePoints } from "@/game/skills";
import {
  checkpointFor,
  defaultSave,
  formatTime,
  getSaveStore,
  hasProgress,
  markIntroSeen,
  shouldShowIntro,
  recordStart,
  recordWin,
  addAmulet, setExplored, addKitab,
  wearAmulet,
  withCheckpoint,
  type Checkpoint,
  type MissionStats,
} from "@/game/save";
import MapLoader, { Bar } from "./MapLoader";
import type { LoadView } from "@/game/loadProgress";
import KerisEmblem from "./KerisEmblem";
import PauseMenu, { PAUSE_TABS } from "./PauseMenu";
import SettingsPanel, { SETTINGS_SECTION_EVENT } from "./SettingsPanel";
import Minimap from "./Minimap";
import { useT } from "./useT";
import { trMsg } from "@/game/hudMsg";
import type { Lang } from "@/game/i18n";
import SkillTree from "./SkillTree";
import Kitab from "./Kitab";
import { earnedPoints, learnSkill, resetSkills, skillMods } from "@/game/skills";
import { amuletForLevel, withAmulet } from "@/game/amulets";
import TouchControls, { enterFullscreenLandscape } from "./TouchControls";
import HikayatScroll from "./HikayatScroll";
import { tellHikayat } from "@/game/hikayat";
import { setTale } from "@/game/save";
import WayangOverlay from "./WayangOverlay";
import { PantunChoice, PantunLine } from "./PantunChoice";
import { Bekal, ChatPanel, Pakaian } from "./ChatPanel";
import { addPantun } from "@/game/pantun";
import { TideBadge } from "./Tide";
import { DuaPemainButton, KapitanHostPanel } from "./KapitanHost";
import { changeNote, judge, recordJudgement, type Whisper } from "@/game/ghaib";

const EMPTY: HudState = {
  meter: 0,
  alert: "calm",
  objective: "",
  northDeg: 0,
  objDeg: null,
  eagle: false,
  crouched: false,
  hidden: false,
  knives: 0,
  tool: "knife",
  ammo: { knife: 0, stone: 0, pepper: 0, sumpit: 0, obor: 0 },
  weapon: "keris",
  wheel: null,
  prompt: "",
  toast: "",
  talk: "",
  carrying: false,
  canCarry: false,
  hp: 3,
  maxHp: 3,
  breath: null,
  combat: false,
  incoming: false,
};

const SERVER_SAVE = defaultSave();

interface WinResult {
  time: number;
  rating: number;
  newBestTime: boolean;
  newBestRating: boolean;
  /** skill points this win earned (first completion, first Ghost) */
  points: number;
  /** the win screen's wording for this run (a wayang mission's ending depends on how it was played) */
  text?: { title: string; body: string };
}

declare global {
  interface Window {
    __keris?: Game;
  }
}

/** Linear story: the mission Continue resumes. A saved, unfinished, unlocked attempt; else the next story mission. */
function resumeMissionId(save: { checkpointMission: string | null; missions: Record<string, { completed: boolean }> }): string | null {
  const cp = LEVELS.find((l) => l.missionId === save.checkpointMission);
  if (cp && !save.missions[cp.missionId]?.completed && isUnlocked(save, cp.id)) return cp.missionId;
  return LEVELS.find((l) => l.id === storyLevelId(save))?.missionId ?? null;
}

const mq = (q: string) => window.matchMedia(q).matches;
const subscribeMQ = (query: string) => (cb: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const subscribeTouch = subscribeMQ("(pointer: coarse)");
const touchSnapshot = () =>
  isTouchDevice({
    coarse: mq("(pointer: coarse)"),
    fine: mq("(pointer: fine)"),
    hasTouchStart: "ontouchstart" in window,
    maxTouchPoints: navigator.maxTouchPoints || 0,
    search: window.location.search,
  });
const subscribePortrait = subscribeMQ("(orientation: portrait)");
const portraitSnapshot = () => mq("(orientation: portrait)");

// [key label, description key]; a label without the "hud." prefix is the button itself, "[Code]" tokens included
const CONTROLS: [string, string][] = [
  ["[KeyW] [KeyA] [KeyS] [KeyD]", "hud.ctl.move"],
  ["[ShiftLeft]", "hud.ctl.run"],
  ["[KeyC] / Ctrl", "hud.ctl.crouch"],
  ["[Space]", "hud.ctl.jump"],
  ["hud.ctl.k.look", "hud.ctl.look"],
  ["hud.ctl.k.stab", "hud.ctl.stab"],
  ["hud.ctl.k.parry", "hud.ctl.parry"],
  ["[KeyX]", "hud.ctl.roll"],
  ["[KeyQ]", "hud.ctl.tool"],
  ["hud.ctl.k.wheel", "hud.ctl.wheel"],
  ["[KeyF]", "hud.ctl.carry"],
  ["[KeyT]", "hud.ctl.talk"],
  ["[KeyH]", "hud.ctl.callHorse"],
  ["[KeyB]", "hud.ctl.weapon"],
  ["[KeyT]", "hud.ctl.pack"],
  ["[KeyG]", "hud.ctl.fish"],
  ["[KeyZ]", "hud.ctl.rest"],
  ["[KeyE]", "hud.ctl.house"],
  ["hud.ctl.k.horse", "hud.ctl.horse"],
  ["hud.ctl.k.sampan", "hud.ctl.sampan"],
  ["hud.ctl.k.swim", "hud.ctl.swim"],
  ["[KeyV]", "hud.ctl.eagle"],
  ["Esc", "hud.ctl.pause"],
];

const PAD_CONTROLS: [string, string][] = [
  ["hud.pad.k.lstick", "hud.ctl.move"],
  ["hud.pad.k.rstick", "hud.ctl.look"],
  ["[ShiftLeft] / [Pad10]", "hud.ctl.run"],
  ["[KeyC]", "hud.ctl.crouch"],
  ["[Space]", "hud.ctl.jump"],
  ["[KeyE]", "hud.ctl.stab"],
  ["[KeyR]", "hud.ctl.parry"],
  ["[KeyX]", "hud.ctl.roll"],
  ["[KeyQ]", "hud.ctl.tool"],
  ["[Tab]", "hud.pad.wheel"],
  ["[Pad14] [Pad15]", "hud.pad.switch"],
  ["[KeyF]", "hud.ctl.carry"],
  ["[KeyT]", "hud.ctl.talk"],
  ["[KeyH]", "hud.ctl.callHorse"],
  ["[KeyB]", "hud.ctl.weapon"],
  ["[KeyT]", "hud.ctl.pack"],
  ["[KeyG]", "hud.ctl.fish"],
  ["[KeyZ]", "hud.ctl.rest"],
  ["[KeyE]", "hud.ctl.house"],
  ["[KeyV]", "hud.ctl.eagle"],
  ["[Escape]", "hud.pad.options"],
  ["[Map]", "hud.pad.openMap"],
  ["hud.pad.k.menu", "hud.pad.menu"],
  ["hud.pad.k.map", "hud.pad.map"],
];

const TOUCH_CONTROLS: [string, string][] = [
  ["hud.tctl.k.move", "hud.tctl.move"],
  ["hud.tctl.k.look", "hud.tctl.look"],
  ["hud.tctl.k.jump", "hud.tctl.jump"],
  ["hud.tctl.k.action", "hud.tctl.action"],
  ["hud.tctl.k.defend", "hud.tctl.defend"],
  ["hud.tctl.k.tool", "hud.tctl.tool"],
  ["hud.tctl.k.crouch", "hud.tctl.crouch"],
  ["hud.tctl.k.gold", "hud.tctl.gold"],
  ["hud.ctl.k.horse", "hud.tctl.horse"],
  ["hud.ctl.k.sampan", "hud.tctl.sampan"],
  ["hud.ctl.k.swim", "hud.tctl.swim"],
  ["hud.tctl.k.eagle", "hud.tctl.eagle"],
  ["II", "hud.ctl.pause"],
];

function Compass({ north, obj, lang, mini, def }: { north: number; obj: number | null; lang: Lang; mini?: MapState; def?: LevelDef }) {
  const t = useT(lang);
  const marks = [t("hud.compass.n"), t("hud.compass.e"), t("hud.compass.s"), t("hud.compass.w")];
  const map = !!(mini && def);
  return (
    <div className={`compass${map ? " has-map" : ""}`} aria-label={t("hud.compass.aria")}>
      {map && <Minimap def={def} s={mini} northDeg={north} />}
      <div className="compass-ring" style={{ transform: `rotate(${north}deg)` }}>
        {marks.map((m, i) => (
          <span key={m} style={{ transform: `rotate(${i * 90}deg) translateY(${map ? -58 : -34}px)` }}>
            {m}
          </span>
        ))}
      </div>
      {obj !== null && (
        <div className="compass-obj" style={{ transform: `rotate(${obj}deg)` }}>
          <i style={mini?.walk ? { borderBottomColor: mini.walk.walk.color } : undefined} />
        </div>
      )}
      <b />
    </div>
  );
}

/** "*** Hantu": stars and the rating's name in the chosen language */
function rate(t: (k: string) => string, r: number | null): string {
  if (r === null) return "-";
  const n = Math.max(1, Math.min(3, Math.round(r)));
  return `${"*".repeat(n)} ${t(`hud.rating.${n}`)}`;
}

function Best({ m, lang, className = "" }: { m: MissionStats | undefined; lang: Lang; className?: string }) {
  const t = useT(lang);
  if (!m || (m.bestTime === null && m.bestRating === null)) return null;
  return <p className={`best ${className}`}>{t("hud.best", { time: formatTime(m.bestTime), rating: rate(t, m.bestRating) })}</p>;
}

function Controls({ lang }: { lang: Lang }) {
  const t = useT(lang);
  const buttons = useButtons(lang);
  const rows = buttons.device === "touch" ? TOUCH_CONTROLS : buttons.device === "pad" ? PAD_CONTROLS : CONTROLS;
  return (
    <table className="controls">
      <tbody>
        {rows.map(([k, d]) => (
          <tr key={k + d}>
            <td>
              <kbd>{buttons.name(k.startsWith("hud.") ? t(k) : k)}</kbd>
            </td>
            <td>{buttons.name(t(d))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The engine sends the HUD about 12 times a second; standing still (or looking at a menu) most of those are the
 * same as the last one. This keeps the previous object when nothing changed, so React skips the re-render.
 */
function keepSameHud(set: (h: HudState) => void) {
  let last = "";
  return (h: HudState) => {
    const key = JSON.stringify(h);
    if (key === last) return;
    last = key;
    set(h);
  };
}

/** Ilmu actions: the save store is one per tab, so these never change and the memoized SkillTree can skip renders. */
const learn = (id: string) => getSaveStore().update((d) => learnSkill(d, id));
const unlearnAll = () => getSaveStore().update(resetSkills);

/** The menu currently on top: settings over the title, or whichever overlay is last in the DOM. */
const topOverlay = () => {
  const all = document.querySelectorAll<HTMLElement>(".overlay");
  return all[all.length - 1] ?? null;
};
const menuButtons = () => [...(topOverlay()?.querySelectorAll<HTMLElement>(".btn:not(:disabled), .padnav:not(:disabled), .ph-item:not(:disabled), .st-item:not(:disabled)") ?? [])].filter((el) => el.checkVisibility?.() ?? true);

/** Move focus up or down through the top menu's buttons (d-pad, arrow keys). */
function moveFocus(dir: -1 | 1) {
  const btns = menuButtons();
  if (!btns.length) return;
  const i = btns.indexOf(document.activeElement as HTMLElement);
  const next = i < 0 ? (dir > 0 ? 0 : btns.length - 1) : (i + dir + btns.length) % btns.length;
  btns[next].focus();
}

/** Gamepad A: the focused menu button, else the menu's primary (non-ghost) button. */
function padConfirm() {
  // a view that reads the controller itself (the pause map's cursor) cancels this to keep A for its own
  if (!window.dispatchEvent(new Event(PAD_CONFIRM_EVENT, { cancelable: true }))) return;
  const top = topOverlay();
  const active = document.activeElement;
  // a list in Settings: Cross steps to its next choice, round to the first (a click would not open it)
  if (active instanceof HTMLSelectElement && top?.contains(active) && !active.disabled) {
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex")!.set!;
    set.call(active, (active.selectedIndex + 1) % active.options.length);
    active.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (top && active instanceof HTMLElement && active !== document.body && top.contains(active) && !active.matches(":disabled")) active.click();
  else top?.querySelector<HTMLButtonElement>(".btn:not(.ghost):not(:disabled), .st-item:not(:disabled), .ph-item:not(:disabled)")?.click();
}

/** B / Circle on a menu: what Esc does. */
const padBack = () => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape" }));

/** D-pad left / right on a focused slider or list in Settings moves it (true: used up). */
function padAdjust(dir: -1 | 1) {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement && el.type === "range") {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    const step = Number(el.step) || 1;
    set.call(el, String(Math.round((Number(el.value) + dir * step) / step) * step));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  if (el instanceof HTMLSelectElement) {
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex")!.set!;
    set.call(el, Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + dir)));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  // a switch: right turns it on, left off
  if (el instanceof HTMLInputElement && el.type === "checkbox") {
    if (!el.disabled && el.checked !== dir > 0) el.click();
    return true;
  }
  return false;
}

type MenuView = "main" | "ilmu" | "kitab" | "controls" | "credits";

/**
 * ?menu=classic keeps the old title screen and the district missions (Bateri Jambatan and the rest, the chapters,
 * ?level=) as they were: archived, not deleted. Without it the game is Jelajah Melaka only: the splash, the start
 * screen (a framed list over the live view of Melaka, Kitab and Ilmu cards), and both Teruskan and Permainan baharu
 * go into the open map.
 */
const classicMenu = () => new URLSearchParams(window.location.search).get("menu") === "classic";
const noSub = () => () => {};

export default function GameClient() {
  const mount = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [phase, setPhase] = useState<Phase>("title");
  const [reason, setReason] = useState<LoseReason>(null);
  const [hud, setHud] = useState<HudState>(EMPTY);
  /** how far the open map has loaded (null: no map to load) */
  const [load, setLoad] = useState<LoadView | null>(null);
  const [failed, setFailed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [win, setWin] = useState<WinResult | null>(null);
  const [epilogue, setEpilogue] = useState(false);
  const finishEpilogue = useCallback(() => setEpilogue(false), []);
  /** the hikayat of the attempt that just ended (win or loss) */
  const [tale, setTaleText] = useState("");
  /** the puteri's whisper on the last win (ghaib.ts) */
  const [whisper, setWhisper] = useState<Whisper | null>(null);
  const [introView, setIntroView] = useState<IntroView | null>(null);
  /** what to do when the cutscene ends: go on into the mission, or back to the title (replay) */
  const introMode = useRef<"mission" | "replay">("mission");
  /** "press any button" splash dismissed; a real gesture first, so fullscreen and the Gamepad API unlock */
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);
  const [view, setView] = useState<MenuView>("main");
  const classic = useSyncExternalStore(noSub, classicMenu, () => false);
  /** the open-world boot has started its first map (?level= or Jelajah Melaka); later splashes always go to Melaka */
  /** the start screen's panel beside its list, if one is open */
  const [startPanel, setStartPanel] = useState<"credits" | "kitab" | "ilmu" | null>(null);
  /** pause menu: open tab, and the map and run numbers read when the game paused */
  const [pauseTab, setPauseTab] = useState(0);
  /** the pause screen opens on its list rather than the map (Options on a controller opens the settings over it) */
  const [pauseHome, setPauseHome] = useState(false);
  const [mapState, setMapState] = useState<MapState | null>(null);
  const store = getSaveStore();
  useEffect(() => {
    const retry = () => store.retryPending();
    window.addEventListener("pagehide", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      window.removeEventListener("pagehide", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [store]);
  const save = useSyncExternalStore(store.subscribe, store.getSnapshot, () => SERVER_SAVE);
  // the mission picked on the title screen; the ref lets engine callbacks read the current one
  const [level, setLevel] = useState<LevelDef>(LEVELS[0]);
  const levelRef = useRef<LevelDef | null>(null);
  const mission = save.missions[level.missionId];
  const qualityPref = save.settings.quality;
  useEffect(() => {
    if (game && save.settings.ambience) return listenToTown(game);
  }, [game, save.settings.ambience]);
  const touch = useSyncExternalStore(subscribeTouch, touchSnapshot, () => false);
  const portrait = useSyncExternalStore(subscribePortrait, portraitSnapshot, () => false) && touch;
  // what the player is holding right now: prompts, key caps and the touch buttons follow it
  const { device, style, usedPad } = useDevice(touch);
  const fingers = device === "touch";
  const { keys, pad } = save.settings;
  const hands = useMemo(() => ({ device, style, keys, pad }), [device, style, keys, pad]);

  useEffect(() => {
    if (!mount.current) return;
    let disposed = false;
    let inst: Game | null = null;
    // first load: ?level=<id> or the mission with a saved attempt; a rebuilt engine (quality change) keeps the pick
    const search = window.location.search;
    const lv = levelRef.current ?? (classicMenu() ? initialLevel(search, resumeMissionId(store.get())) : MELAKA);
    levelRef.current = lv;
    setLevel(lv);
    const missionId = () => (levelRef.current ?? lv).missionId;
    import("@/game/engine")
      .then(({ Game }) => {
        if (disposed || !mount.current) return;
        inst = new Game(
          mount.current,
          {
            onHud: keepSameHud(setHud),
            onLoad: setLoad,
            onPhase: (p, r) => {
              if (p === "won" && inst) {
                const before = store.get();
                setEpilogue(firstKotaWin(before, missionId()));
                const out = recordWin(before, inst.stats(), missionId());
                store.set(out.data);
                setWin({
                  time: inst.stats().time,
                  rating: out.rating,
                  newBestTime: out.newBestTime,
                  newBestRating: out.newBestRating,
                  points: earnedPoints(out.data) - earnedPoints(before),
                  text: inst.winText(),
                });
              }
              if ((p === "won" || p === "lost") && inst) {
                const text = tellHikayat(inst.chronicle(), levelRef.current ?? lv, inst.stats(), store.get().settings.lang);
                setTaleText(text);
                // a loss is only kept when the mission has no tale yet, so it never replaces a winning one
                if (p === "won" || !store.get().tales[missionId()]) store.update((d) => setTale(d, missionId(), text));
              }
              if (p === "won" && inst) {
                // Bisikan puteri: her verdict on how this mission was played, added to the save's restu
                const d = store.get();
                const w = judge(inst.ghaibTally(), d.puteri.restu, inst.levelDef.id, d.puteri.judged, d.settings.lang);
                store.set(recordJudgement(d, w));
                setWhisper(w);
              }
              if (p === "paused" && inst) {
                // the pause screen opens on the map, as the map screen
                setMapState(inst.mapState());
                setPauseTab(0);
                setPauseHome(false);
              }
              setPhase(p);
              setReason(r);
            },
            // a gate carried the player to another map: the engine already swapped it, so only adopt it here (no title, no list)
            onTravel: (def: LevelDef) => {
              levelRef.current = def; // before onCheckpoint("start"), so missionId() is the new one
              setLevel(def);
              inst?.setExplored(store.get().explored[def.id] ?? null); // the swap leaves the fog empty
            },
            onIntro: setIntroView,
            onIntroEnd: () => {
              if (!inst) return;
              setIntroView(null);
              if (introMode.current === "mission") {
                store.update(markIntroSeen);
                setWin(null);
                inst.start("start");
              } else inst.showTitle();
            },
            onPadConfirm: padConfirm,
            onPadNav: moveFocus,
            onPadTab: (d, shoulder) => {
              if (!shoulder && padAdjust(d)) return;
              // over Settings the shoulders go between its sections, and the pause tabs behind stay put
              if (document.querySelector(".overlay.settings")) {
                if (shoulder) window.dispatchEvent(new CustomEvent(SETTINGS_SECTION_EVENT, { detail: d }));
                return;
              }
              setPauseTab((t) => (t + d + PAUSE_TABS.length) % PAUSE_TABS.length);
            },
            onPadUse: usedPad,
            onPadBack: padBack,
            onPadOptions: () => {
              setPauseHome(true);
              setShowSettings(true);
            },
            onPadAny: () => {
              if (startedRef.current) return false;
              startedRef.current = true;
              setStarted(true);
              return true;
            },
            onAmulet: (id) => store.update((d) => addAmulet(d, id)),
            onExplored: (lvl, packed) => store.update((d) => setExplored(d, lvl, packed)),
            onKitab: (id) => store.update((d) => addKitab(d, id)),
            onPantun: (id) => store.update((d) => addPantun(d, id)),
            onWallet: (w) => store.update((d) => ({ ...d, wallet: w })),
            onStop: (id) => store.update((d) => (d.stops.includes(id) ? d : { ...d, stops: [...d.stops, id] })),
            onJobs: (jobs) => store.update((d) => ({ ...d, jobs })),
            onCheckpoint: (cp) => store.update((d) => (cp === "start" ? recordStart(d, missionId()) : withCheckpoint(d, cp))),
          },
          { quality: pickQuality(touch, window.location.search, qualityPref), touch, level: lv },
        );
        window.__keris = inst;
        inst.gateOpen = (id) => isUnlocked(store.get(), id);
        setGame(inst);
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      inst?.dispose();
      setLoad(null);
      delete window.__keris;
    };
  }, [touch, qualityPref, store, usedPad]);

  useEffect(() => {
    game?.setLang(save.settings.lang);
  }, [game, save.settings.lang]);

  useEffect(() => {
    game?.setSkills(withAmulet(skillMods(save.skills), save.amulet, save.amulets));
  }, [game, save.skills, save.amulet, save.amulets]);

  // this mission's tangkal is left off the map once it is found
  const charmId = amuletForLevel(level.id)?.id;
  const charmFound = !!charmId && save.amulets.includes(charmId);
  useEffect(() => {
    game?.setAmuletFound(charmFound);
  }, [game, charmFound, level]);

  useEffect(() => {
    game?.setKitab(save.kitab);
  }, [game, save.kitab]);

  useEffect(() => {
    game?.setPantun(save.pantun);
  }, [game, save.pantun]);

  useEffect(() => {
    game?.setWallet(save.wallet);
  }, [game, save.wallet]);

  useEffect(() => {
    game?.setStops(save.stops);
  }, [game, save.stops]);

  useEffect(() => {
    game?.setJobs(save.jobs);
  }, [game, save.jobs]);

  useEffect(() => {
    game?.setRestu(save.puteri.restu);
  }, [game, save.puteri.restu]);

  // the pause map remembers explored ground between attempts
  const explored = save.explored[level.id] ?? null;
  useEffect(() => {
    game?.setExplored(explored);
  }, [game, explored, level]);

  useEffect(() => {
    game?.setLookSettings(save.settings.lookSens, save.settings.invertY, save.settings.autoCam);
  }, [game, save.settings.lookSens, save.settings.invertY, save.settings.autoCam]);

  const { invertX, padSens, deadzone } = save.settings;
  useEffect(() => {
    game?.setControls({ keys, pad, invertX, padSens, deadzone });
  }, [game, keys, pad, invertX, padSens, deadzone]);

  // camera shake is off when "Kurangkan gegaran" is on, or the system asks for reduced motion
  useEffect(() => {
    game?.setReduceShake(save.settings.reduceShake || mq("(prefers-reduced-motion: reduce)"));
  }, [game, save.settings.reduceShake]);

  // a rotated phone must not keep playing under the "rotate" prompt
  useEffect(() => {
    if (portrait) game?.pause();
  }, [portrait, game, phase]);

  const dismissSplash = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStarted(true);
    if (touch) enterFullscreenLandscape();
  };
  const splash = phase === "title" && !started;

  // splash: any key (not a lone modifier or a held repeat). Menu: arrows move focus, Esc backs out of a sub-view.
  useEffect(() => {
    if (phase !== "title") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      if (!startedRef.current) {
        e.preventDefault();
        dismissSplash();
        return;
      }
      if (showSettings) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        moveFocus(e.key === "ArrowDown" ? 1 : -1);
      } else if (e.key === "Escape" && view !== "main") setView("main");
      else if (e.key === "Escape") setStartPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // pause menu: Q / E or left / right switch tabs, up / down move through the buttons
  useEffect(() => {
    if (phase !== "paused" || showSettings) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const d = e.code === "KeyQ" || e.key === "ArrowLeft" ? -1 : e.code === "KeyE" || e.key === "ArrowRight" ? 1 : 0;
      if (d) {
        e.preventDefault();
        setPauseTab((t) => (t + d + PAUSE_TABS.length) % PAUSE_TABS.length);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        moveFocus(e.key === "ArrowDown" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, showSettings]);

  // The open map is not yet fit to be seen. Read from the loader's own state, not only the HUD: on a slow phone the
  // engine can be busy for seconds between Play and its first HUD, and the half-built map must not show meanwhile.
  const held = phase === "playing" && (!!hud.worldLoad || (!!level.world && !load?.playable));
  const g = () => game;
  // maps the player has been to (a mission record or explored ground); gates show only these by name
  const knownMaps = useMemo(() => {
    const out: Record<string, string> = {};
    for (const l of LEVELS) if (save.missions[l.missionId] || save.explored[l.id]) out[l.id] = missionText(save.settings.lang, l, "name") ?? l.name;
    return out;
  }, [save.missions, save.explored, save.settings.lang]);
  /** Pick a mission on the title screen: the engine swaps the map in place. */
  const pickLevel = (l: LevelDef) => {
    levelRef.current = l;
    setLevel(l);
    game?.setLevel(l);
  };
  const begin = (from: Checkpoint = "start", l: LevelDef = level) => {
    if (touch) enterFullscreenLandscape();
    setWin(null);
    if (l !== level) pickLevel(l);
    // the cutscene plays before the very first mission only; "Replay intro" in Settings shows it again
    if (from === "start" && l.intro && shouldShowIntro(store.get())) playIntro("mission");
    else g()?.start(from);
  };
  const playIntro = (mode: "mission" | "replay") => {
    introMode.current = mode;
    setIntroView(null);
    g()?.playIntro(mq("(prefers-reduced-motion: reduce)"));
  };
  const skipIntro = () => g()?.skipIntro();
  // Continue resumes the saved attempt, whichever mission it is on
  const continueLevel = LEVELS.find((l) => l.missionId === resumeMissionId(save)) ?? null;
  const firstLevel = LEVELS.find((l) => l.id === STORY[0]) ?? LEVELS[0];
  const nextLevel = LEVELS.find((l) => l.id === nextStoryLevelId(level.id)) ?? null;
  const storyChapter = CHAPTERS.find((c) => c.levels.includes(level.id));
  const freeSelect = !storyChapter || chapterComplete(storyChapter, save);
  const canContinue = hasProgress(save) && continueLevel !== null;
  const checkpointHere = checkpointFor(save, level.missionId);
  const savedHere = save.checkpointMission === level.missionId && save.checkpoint !== null;
  const lang = save.settings.lang;
  const t = useT(lang);
  /** fill a line's "[KeyE]" tokens (this component provides the context, so it cannot read it) */
  const name = (text: string) => nameButtons(text, hands, (code) => t(`btn.touch.${code}`));
  const settingsBtn = (
    <button className="btn ghost" onClick={() => setShowSettings(true)}>
      {t("pause.settings")}
    </button>
  );
  const toTitle = () => {
    g()?.showTitle();
    if (classic) return;
    startedRef.current = false;
    setStarted(false);
  };
  const menuBtn = (
    <button className="btn ghost" onClick={toTitle}>
      {t("pause.mainMenu")}
    </button>
  );
  // Return to the teller when there is one. Kota Batu also offers free roam after a standalone win.
  const offerTown = !!game?.storyBack || (phase === "won" && level.id === "kota");
  const townBtn = (cls: string) =>
    offerTown && (
      <button className={`btn${cls}`} onClick={() => begin("start", MELAKA)}>
        {t("cerita.return")}
      </button>
    );
  const resume = () => {
    if (touch) enterFullscreenLandscape();
    g()?.resume();
  };
  const credits = (
    <>
      <h2>{t("title.credits")}</h2>
      <p>{t("title.credits.1")}</p>
      <p>{t("title.credits.2")}</p>
      <p>{t("title.credits.3")}</p>
      <p>{t("title.credits.4")}</p>
      <p className="dim small">{t("title.credits.5")}</p>
    </>
  );
  // the pause list's Bab: carry on the story, start it again, any mission once its chapter is done, the open map
  const storyAt = continueLevel ?? firstLevel;
  const babChapter = CHAPTERS.find((c) => c.levels.includes(storyAt.id));
  const babFree = !babChapter || chapterComplete(babChapter, save);
  const bab = (
    <>
      <div className="bab-actions">
        {canContinue && continueLevel && (
          <button className="btn" onClick={() => begin(checkpointFor(save, continueLevel.missionId), continueLevel)} disabled={!game}>
            {t("title.continueNamed", { name: missionText(lang, continueLevel, "name") ?? continueLevel.name })}
          </button>
        )}
        <button className={`btn${canContinue ? " ghost" : ""}`} onClick={() => begin("start", firstLevel)} disabled={!game}>
          {t("title.newGame")}
        </button>
        {!level.world && (
          <button className="btn ghost" onClick={() => begin("start", MELAKA)} disabled={!game}>
            {t("title.explore")}
          </button>
        )}
        <DuaPemainButton disabled={!game} />
      </div>
      <ChapterSelect missions={save.missions} lang={lang}>
        {babFree ? (
          <div className="missions">
            {LEVELS.map((l) => (
              <button key={l.id} className={`btn ghost${l === level ? " on" : ""}`} onClick={() => begin(checkpointFor(save, l.missionId), l)} disabled={!game}>
                {missionText(lang, l, "name") ?? l.name}
                {save.missions[l.missionId]?.completed ? " ✓" : ""}
              </button>
            ))}
          </div>
        ) : (
          <p className="dim small">{t("chapters.locked")}</p>
        )}
      </ChapterSelect>
    </>
  );

  // Teruskan: into the open map (the first time the ?level= one, if the address names one)
  // Teruskan and Permainan baharu: the open map, always (the missions are archived behind ?menu=classic)
  const play = () => {
    setStartPanel(null);
    begin("start", MELAKA);
  };
  const points = freePoints(save);
  const togglePanel = (p: "credits" | "kitab" | "ilmu") => setStartPanel((cur) => (cur === p ? null : p));

  const skillTree = (
    <SkillTree save={save} onLearn={learn} onReset={unlearnAll} />
  );
  const alertCls = hud.alert === "calm" ? "" : hud.alert;

  return (
    <InputContext.Provider value={hands}>
    <div className={`root${fingers ? " touch-ui" : ""}${device === "pad" ? " pad-ui" : ""}${game?.quality === "low" ? " q-low" : ""}${phase === "playing" && hud.chat?.face ? " talking" : ""}`} onContextMenu={(e) => touch && e.preventDefault()}>
      <div ref={mount} className="stage" />
      {/* the title shows the town from above: until there is ground to show, a plain night sky stands in */}
      {phase === "title" && !classic && !failed && <div className={`title-veil${load?.playable || (load && load.stage !== "ground" && load.stage !== "shape") ? " gone" : ""}`} aria-hidden="true" />}
      {/* gate travel: the screen dips to black while the next map loads (HudState.fade, cast until engine types merge) */}
      {(hud.fade ?? 0) > 0 && <div className="intro-fade" style={{ opacity: hud.fade }} />}
      {level.wayang && game && <WayangOverlay hud={hud} playing={phase === "playing"} lang={lang} />}
      {failed && (
        <div className="overlay">
          <div className="panel">
            <h2>{t("hud.webgl.title")}</h2>
            <p>{t("hud.webgl.body")}</p>
          </div>
        </div>
      )}

      {phase === "playing" && (
        <div className="hud">
          <div className="topleft">
            {hud.objective && (
              <div className="objective">
                <span className="label">{t("hud.objective")}</span>
                {name(trMsg(lang, hud.objective))}
              </div>
            )}
            <div className={`meter ${alertCls}`}>
              <div className="meter-fill" style={{ width: `${Math.round(hud.meter * 100)}%` }} />
              <span>{t(`hud.alert.${hud.alert}`)}</span>
            </div>
            <div className="chips">
              {hud.hidden && <em>{t("hud.chip.hidden")}</em>}
              {hud.crouched && <em>{t("hud.chip.crouched")}</em>}
              {hud.eagle && <em className="gold">{t("hud.chip.eagle")}</em>}
              {!!hud.pantun?.disguise && <em className="gold">{t("hud.chip.disguise", { s: hud.pantun.disguise })}</em>}
              {hud.weapon !== "keris" && <em className="tool-chip">{t(`arm.${hud.weapon}`)}</em>}
              <em className="tool-chip">
                {toolName(lang, hud.tool)} x{hud.ammo[hud.tool]}
              </em>
            </div>
            {hud.semangat !== undefined && (hud.eagle || hud.semangat < 0.999) && (
              <div className={`semangat${hud.eagle ? " on" : ""}`} aria-label={t("hud.semangat.aria", { pct: Math.round(hud.semangat * 100) })}>
                <div style={{ width: `${Math.round(hud.semangat * 100)}%` }} />
                <span>{t("hud.semangat")}</span>
              </div>
            )}
          </div>
          {hud.eagle && <div className="ghaib-veil" aria-hidden="true" />}
          <Compass north={hud.northDeg} obj={hud.objDeg} lang={lang} mini={save.settings.minimap ? hud.mini : undefined} def={level} />
          <TideBadge t={hud.tide} />
          {hud.combat && (
            <div className={`hp ${hud.incoming ? "incoming" : ""}`} aria-label={t("hud.hp.aria", { hp: Math.ceil(hud.hp), max: hud.maxHp })}>
              {Array.from({ length: hud.maxHp }, (_, i) => (
                <div key={i}>
                  <div style={{ width: `${Math.round(Math.min(1, Math.max(0, hud.hp - i)) * 100)}%` }} />
                </div>
              ))}
            </div>
          )}
          {hud.breath !== null && hud.breath < 0.999 && (
            <div className="breath" aria-label={t("hud.breath.aria", { pct: Math.round(hud.breath * 100) })}>
              <div style={{ width: `${Math.round(hud.breath * 100)}%` }} />
            </div>
          )}
          {hud.stamina != null && hud.stamina < 0.999 && (
            <div className={`breath tenaga${hud.blown ? " blown" : ""}`} aria-label={t("hud.stamina.aria", { pct: Math.round(hud.stamina * 100) })}>
              <div style={{ width: `${Math.round(hud.stamina * 100)}%` }} />
            </div>
          )}
          {hud.prompt && <div className="prompt">{name(trMsg(lang, hud.prompt))}</div>}
          {hud.toast && <div className="toast">{name(trMsg(lang, hud.toast))}</div>}
          {hud.talk && <div className="talk">&ldquo;{hud.talk}&rdquo;</div>}
          {hud.pantun?.line && !hud.pantun.choice && <PantunLine line={hud.pantun.line} lang={lang} />}
          {hud.wheel && (
            <div className="wheel" aria-label={t("hud.wheel.aria")}>
              {TOOLS.map((tool, i) => {
                const a = (i * 2 * Math.PI) / TOOLS.length;
                return (
                  <div
                    key={tool.id}
                    className={`wheel-slot${hud.wheel === tool.id ? " on" : ""}${hud.ammo[tool.id] <= 0 ? " out" : ""}`}
                    style={{ transform: `translate(${Math.sin(a) * 110}px, ${-Math.cos(a) * 110}px)` }}
                  >
                    <kbd>{i + 1}</kbd>
                    <b>{toolName(lang, tool.id)}</b>
                    <span>x{hud.ammo[tool.id]}</span>
                  </div>
                );
              })}
              <p className="wheel-desc">{t(`play.tool.${hud.wheel}.desc`)}</p>
            </div>
          )}
          <div className="hint">{name(t(device === "pad" ? "hud.pad.hint" : "hud.hint"))}</div>
        </div>
      )}

      {held && (
        <div className="overlay world-load" role="status" aria-live="polite">
          <div className="panel">
            {!(load?.failed || hud.worldLoad === "failed") ? (
              <>
                <KerisEmblem />
                <p>{t("play.world.loading")}</p>
                {load && <Bar label={t(`play.load.${load.playable ? "far" : load.stage}`)} pct={load.ready} />}
              </>
            ) : (
              <>
                <p>{t("play.world.failed")}</p>
                <button className="btn" onClick={() => window.location.reload()}>
                  {t("play.world.reload")}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {phase === "playing" && !held && load?.playable && !load.done && !load.failed && (
        <div className="load-chip">
          <Bar label={t("play.load.far")} pct={load.all} />
        </div>
      )}

      {phase === "intro" && (
        <div className="intro" onPointerDown={skipIntro} role="region" aria-label={t(game?.boat ? "hud.ferry.aria" : "hud.intro.aria")}>
          <div className="intro-bar top" />
          <div className="intro-bar bottom" />
          <div className="intro-fade" style={{ opacity: introView?.fade ?? 1 }} />
          <p className="intro-caption" style={{ opacity: introView?.opacity ?? 0 }} aria-live="polite">
            {introView?.text}
          </p>
          <button
            className="btn ghost intro-skip"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={skipIntro}
          >
            {t("hud.intro.skip")}
          </button>
          {!fingers && <span className="intro-hint">{name(t(device === "pad" ? "hud.intro.hint.pad" : "hud.intro.hint"))}</span>}
        </div>
      )}

      {phase === "playing" && fingers && <TouchControls game={game} hud={hud} lang={lang} />}
      {phase === "playing" && hud.pantun?.choice && <PantunChoice view={hud.pantun.choice} game={game} lang={lang} />}
      {phase === "playing" && hud.chat && <ChatPanel view={hud.chat} game={game} lang={lang} />}

      {splash && (
        <div className="overlay splash" onPointerDown={dismissSplash} role="button" tabIndex={-1} aria-label={t("title.splash.aria")}>
          <div className="splash-inner">
            <KerisEmblem />
            <h1>Keris</h1>
            <p className="kicker">{t("title.kicker")}</p>
            <p className="press">{fingers ? t("title.splash.touch") : t("title.splash.key")}</p>
            {!classic && <MapLoader load={load} booting={!game && !failed} lang={lang} />}
          </div>
        </div>
      )}

      {phase === "title" && started && !classic && (
        <div className="overlay start-screen">
          <nav className="st-list" aria-label={t("title.menu.aria")}>
            <div className="st-brand">
              <KerisEmblem />
              <div>
                <h1>Keris</h1>
                <p className="kicker">{t("title.kicker")}</p>
              </div>
            </div>
            <button className="st-item" onClick={play} disabled={!game} autoFocus>
              {hasProgress(save) ? t("title.continue") : t("title.explore")}
            </button>
            <button className="st-item" onClick={play} disabled={!game}>
              {t("title.newGame")}
            </button>
            <div className="st-gap" />
            <button className="st-item" onClick={() => setShowSettings(true)}>
              {t("pause.settings")}
            </button>
            <button className={`st-item${startPanel === "credits" ? " on" : ""}`} onClick={() => togglePanel("credits")}>
              {t("title.credits")}
            </button>
            <MapLoader load={load} booting={!game && !failed} lang={lang} />
          </nav>
          {startPanel ? (
            <section className="songket menu-pane st-panel" aria-live="polite">
              {startPanel === "credits" && credits}
              {startPanel === "kitab" && (
                <>
                  <h2>{t("title.kitab")}</h2>
                  <Kitab save={save} lang={lang} />
                </>
              )}
              {startPanel === "ilmu" && (
                <>
                  <h2>{t("title.ilmu")}</h2>
                  {skillTree}
                </>
              )}
            </section>
          ) : (
            <aside className="st-cards">
              <button className="st-card" onClick={play} disabled={!game}>
                <span className="kicker">{t("start.card.world")}</span>
                <b>{missionText(lang, MELAKA, "name") ?? MELAKA.name}</b>
                <span>{t("start.card.worldSub")}</span>
              </button>
              <button className="st-card" onClick={() => togglePanel("kitab")}>
                <span className="kicker">{t("title.kitab")}</span>
                <b>{t("start.card.kitab", { n: save.kitab.length, total: PLACES.length })}</b>
                <span>{t("start.card.kitabSub")}</span>
              </button>
              <button className="st-card" onClick={() => togglePanel("ilmu")}>
                <span className="kicker">{t("title.ilmu")}</span>
                <b>{points > 0 ? t("start.card.points", { n: points }) : t("start.card.noPoints")}</b>
                <span>{t("start.card.ilmuSub")}</span>
              </button>
            </aside>
          )}
          <footer className="pause-keys start-keys">
            {startPanel ? (
              <button type="button" onClick={() => setStartPanel(null)}>
                {t("common.back")} {!fingers && <kbd>{device === "pad" ? padName(style, 1) : "Esc"}</kbd>}
              </button>
            ) : (
              <span className="st-hint">{t(fingers ? "title.hint.touch" : device === "pad" ? "title.hint.pad" : "title.hint.mouse")}</span>
            )}
          </footer>
        </div>
      )}

      {phase === "title" && started && classic && (
        <div className="overlay title menu-screen">
          <nav className="menu" aria-label={t("title.menu.aria")}>
            <div className="brand">
              <KerisEmblem />
              <div>
                <p className="kicker">{t("title.kicker")}</p>
                <h1>Keris</h1>
              </div>
            </div>
            {canContinue && (
              <button className="btn" onClick={() => continueLevel && begin(checkpointFor(save, continueLevel.missionId), continueLevel)} disabled={!game}>
                {continueLevel === level ? t("title.continue") : t("title.continueNamed", { name: continueLevel ? (missionText(lang, continueLevel, "name") ?? continueLevel.name) : "" })}
              </button>
            )}
            <button className={`btn${canContinue ? " ghost" : ""}`} onClick={() => begin("start", firstLevel)} disabled={!game}>
              {t("title.newGame")}
            </button>
            <DuaPemainButton disabled={!game} />
            <button className={`btn ghost${view === "ilmu" ? " on" : ""}`} onClick={() => setView(view === "ilmu" ? "main" : "ilmu")}>
              {t("title.ilmu")}
            </button>
            <button className={`btn ghost${view === "kitab" ? " on" : ""}`} onClick={() => setView(view === "kitab" ? "main" : "kitab")}>
              {t("title.kitab")}
            </button>
            {settingsBtn}
            <button className={`btn ghost${view === "controls" ? " on" : ""}`} onClick={() => setView(view === "controls" ? "main" : "controls")}>
              {t("title.controls")}
            </button>
            <button className={`btn ghost${view === "credits" ? " on" : ""}`} onClick={() => setView(view === "credits" ? "main" : "credits")}>
              {t("title.credits")}
            </button>
            <p className="dim small">
              {touch ? t("title.hint.touch") : t("title.hint.mouse")}
            </p>
          </nav>
          <section className="songket menu-pane" aria-live="polite">
            {view === "main" && (
              <>
                <ChapterSelect missions={save.missions} lang={save.settings.lang}>
                {freeSelect ? (
                <div className="missions">
                  {LEVELS.map((l) => (
                    <button key={l.id} className={`btn ghost${l === level ? " on" : ""}`} aria-pressed={l === level} onClick={() => pickLevel(l)} disabled={!game}>
                      {missionText(lang, l, "name") ?? l.name}
                      {save.missions[l.missionId]?.completed ? " ✓" : ""}
                    </button>
                  ))}
                </div>
                ) : (
                  <p className="dim small">{t("chapters.locked")}</p>
                )}
                </ChapterSelect>
                <h3>{missionText(lang, level, "name") ?? level.name}</h3>
                <p className="story">{missionText(lang, level, "story") ?? level.story}</p>
                {/* the open map (?level=melaka) is off the mission list, so it gets its own start button */}
                {level.world && (
                  <button className="btn" onClick={() => begin("start", level)} disabled={!game}>
                    {t("title.explore")}
                  </button>
                )}
                {savedHere && (
                  <p className="dim small">{checkpointHere === "target" ? t("title.checkpoint", { label: missionText(lang, level, "checkpoint") ?? level.checkpointLabel }) : t("title.checkpointStart")}</p>
                )}
                <Best m={mission} lang={lang} />
              </>
            )}
            {view === "ilmu" && (
              <>
                <h2>{t("title.ilmu")}</h2>
                {skillTree}
              </>
            )}
            {view === "kitab" && (
              <>
                <h2>{t("title.kitab")}</h2>
                <Kitab save={save} lang={lang} />
              </>
            )}
            {view === "controls" && (
              <>
                <h2>{t("title.controls")}</h2>
                <Controls lang={lang} />
              </>
            )}
            {view === "credits" && (
              credits
            )}
            {view !== "main" && (
              <button className="btn ghost back" onClick={() => setView("main")}>
                {t("common.back")}
              </button>
            )}
          </section>
        </div>
      )}

      {phase === "paused" && (
        <PauseMenu
          lang={save.settings.lang}
          def={level}
          s={mapState}
          onPick={(x, z) => {
            if (!game) return;
            game.setDestination(x, z);
            setMapState(game.mapState());
          }}
          onPin={(x, z, r) => {
            if (!game) return;
            game.togglePin(x, z, r);
            setMapState(game.mapState());
          }}
          onTravel={(id) => {
            if (!game || !game.fastTravel(id)) return;
            resume();
          }}
          onWalk={(id) => {
            if (!game) return;
            game.startWalk(id);
            setMapState(game.mapState());
          }}
          keysOff={showSettings}
          detail={(sx0, sy0, sx1, sy1, w, h, done) => (game ? game.mapDetail(sx0, sy0, sx1, sy1, w, h, done) : done(null))}
          tab={pauseTab}
          startHome={pauseHome}
          setTab={setPauseTab}
          touch={fingers}
          controls={<Controls lang={lang} />}
          best={<Best m={mission} lang={lang} />}
          skills={skillTree}
          kitab={<Kitab save={save} lang={lang} />}
          visited={save.kitab}
          known={knownMaps}
          places={save.kitab}
          charms={{ found: save.amulets, worn: save.amulet, wear: (id) => store.update((d) => wearAmulet(d, id)) }}
          wear={save.wallet.wear}
          clothes={<Pakaian clothes={save.wallet.clothes} wear={save.wallet.wear} game={game} lang={lang} />}
          bekal={level.world ? <Bekal pitis={save.wallet.pitis} bag={save.wallet.bag} arms={save.wallet.arms} wield={save.wallet.wield} forged={save.wallet.forged} game={game} lang={lang} /> : null}
          lastTale={save.tales[level.missionId] ? <HikayatScroll text={save.tales[level.missionId]} title={t("menu.hikayat.last")} lang={save.settings.lang} /> : null}
          onResume={resume}
          onRestart={() => begin("start")}
          onSettings={() => setShowSettings(true)}
          onMainMenu={toTitle}

          credits={credits}
          bab={classic ? bab : undefined}
        />
      )}

      {phase === "won" && epilogue && (
        <Epilogue lang={lang} finish={finishEpilogue} hint={fingers ? "" : name(t(device === "pad" ? "hud.intro.hint.pad" : "hud.intro.hint"))} />
      )}
      {phase === "won" && !epilogue && (
        <div className="overlay">
          <div className="panel">
            <h2>{win?.text?.title ?? missionText(lang, level, "winTitle") ?? level.win.title}</h2>
            <p>{win?.text?.body ?? missionText(lang, level, "winBody") ?? level.win.body}</p>
            {win && (
              <p className={`best ${win.newBestTime || win.newBestRating ? "new" : ""}`}>
                {t("hud.win.time", { time: formatTime(win.time), rating: rate(t, win.rating) })}
                {(win.newBestTime || win.newBestRating) && ` · ${t("hud.win.newBest")}`}
              </p>
            )}
            {win && win.points > 0 && (
              <p className="best new">
                {t(win.points === 1 ? "hud.win.points.one" : "hud.win.points.many", { n: win.points })}
              </p>
            )}
            {whisper && (
              <blockquote className={`bisikan ${whisper.mood}`}>
                <span className="small">{t("hud.win.whisper")}</span>
                <p>&ldquo;{whisper.line}&rdquo;</p>
                {whisper.change && <p className="small">{changeNote(lang, whisper.change)}</p>}
              </blockquote>
            )}
            <Best m={mission} lang={lang} />
            {tale && <HikayatScroll text={tale} lang={save.settings.lang} />}
            {townBtn("")}
            {level.id === "kota" && (
              <button className="btn ghost" onClick={() => setEpilogue(true)}>{t("epilogue.replay")}</button>
            )}
            {nextLevel && (
              <button className={`btn${offerTown ? " ghost" : ""}`} onClick={() => begin("start", nextLevel)}>
                {t("hud.win.next", { name: missionText(lang, nextLevel, "name") ?? nextLevel.name })}
              </button>
            )}
            <button className={`btn${nextLevel || offerTown ? " ghost" : ""}`} onClick={() => begin("start")}>
              {t("hud.win.again")}
            </button>
            {menuBtn}
          </div>
        </div>
      )}

      {phase === "lost" && (
        <div className="overlay lost">
          <div className="panel">
            <h2>{t(`hud.lose.${reason === "slain" ? "slain" : reason === "detected" ? "detected" : "failed"}.title`)}</h2>
            <p>{t(`hud.lose.${reason === "slain" ? "slain" : reason === "detected" ? "detected" : "failed"}.body`)}</p>
            {checkpointHere === "target" && (
              <button className="btn" onClick={() => begin("target")}>
                {t("hud.lose.retry")}
              </button>
            )}
            <button className={`btn${checkpointHere === "target" ? " ghost" : ""}`} onClick={() => begin("start")}>
              {checkpointHere === "target" ? t("hud.lose.restartMission") : t("hud.lose.restart")}
            </button>
            {townBtn(" ghost")}
            {menuBtn}
            <Best m={mission} lang={lang} />
            {tale && <HikayatScroll text={tale} lang={save.settings.lang} />}
          </div>
        </div>
      )}

      {showSettings && (
        <SettingsPanel
          store={store}
          save={save}
          canChangeQuality={phase === "title"}
          urlQuality={qualityFromUrl(window.location.search)}
          onReplayIntro={
            phase === "title" && game && level.intro
              ? () => {
                  setShowSettings(false);
                  playIntro("replay");
                }
              : undefined
          }
          onClose={() => setShowSettings(false)}
        />
      )}

      {started && <KapitanHostPanel game={game} phase={phase} />}

      {portrait && phase !== "intro" && (
        <div className="overlay rotate" role="alert">
          <div className="panel">
            <div className="rotate-icon" aria-hidden="true" />
            <h2>{t("hud.rotate.title")}</h2>
            <p>{t("hud.rotate.body")}</p>
          </div>
        </div>
      )}
    </div>
    </InputContext.Provider>
  );
}
