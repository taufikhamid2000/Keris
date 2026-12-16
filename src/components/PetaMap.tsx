"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MapState } from "@/game/engine";
import { PLACES, placeCentre, placeOnLevel, placeText } from "@/game/kitab";
import type { LevelDef, Rect } from "@/game/levels";
import { REGIONS } from "@/game/melaka";
import { MAP_ROADS, planToGame } from "@/game/roads";
import { MODELS_URL } from "@/game/models";
import { TRAVEL } from "@/game/travel";
import type { WalkId, WorldWalk } from "@/game/worldWalks";
import { gateText, mapExits } from "./MapSide";
import { DEFAULT_LANG, type Lang } from "@/game/i18n";
import { trMsg } from "@/game/hudMsg";
import { diffButtons, pickPad, readPad } from "@/game/gamepad";
import { useT } from "./useT";
import { PAD_CONFIRM_EVENT, useButtons } from "./useInput";

/*
 * The pause menu's full-screen map, drawn on a canvas. The camera lives in a ref and a frame loop eases it (drag with
 * a glide after, wheel and pinch zoom about the pointer, keys to pan, a fly to whatever is picked), so moving the map
 * never re-renders React; only what is shown (the legend, the card) is React state.
 *
 * Map units are the game's x and z flipped (screen x = -x, screen y = -z: north up). k is screen pixels a map unit.
 */

/** zoom limits (1 fits the whole map) */
const MIN = 1;
const MAX_DISTRICT = 6;
const MAX_WORLD = 40;
/** the open map opens (and recentres) this far in on the player: about 1.6 km across */
const NEAR_WORLD = 5;
const NEAR_DISTRICT = 2.5;
/** region names: the big ones fade out towards this zoom, the small ones in from that one */
const BIG_UNTIL = 9;
const SMALL_FROM = 2.2;
/** the open map asks for a close-up from this zoom, once the camera has stood still this long (s) */
const DETAIL_FROM = 2.5;
const DETAIL_MARGIN = 1.35;
const DETAIL_WAIT = 0.25;
const DETAIL_MAX_PX = 3200;
/** easing rates (1/s): zoom, fly, glide decay */
const EASE_ZOOM = 14;
const EASE_FLY = 7;
const GLIDE = 4.5;
/** key panning, screen pixels a second */
const KEY_PAN = 700;
/**
 * A controller's cursor: screen pixels a second at full tilt (a curve gives fine steps near the middle), a share of
 * that over a mark so it settles there, and how near the edge it goes (pushed on past it, the map moves instead).
 */
const CURSOR_SPEED = 720;
const CURSOR_STICKY = 0.4;
const CURSOR_EDGE = 10;
/** the triggers zoom about the cursor: e-folds a second at a full pull */
const PAD_ZOOM = 2.4;
/** standard-mapping buttons the map reads itself: A picks, X drops a pin, Y recentres, View opens the legend, LT / RT zoom */
const PB = { pick: 0, pin: 2, home: 3, zoomOut: 6, zoomIn: 7, legend: 8 } as const;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Kind = "dest" | "obj" | "exit" | "stop" | "place" | "home" | "forge" | "gate" | "pin" | "job" | "story" | "walk";
/** what the legend turns on and off */
type Layer = "stops" | "places" | "home" | "forges" | "jobs" | "story" | "gates" | "pins" | "route" | "roads" | "regions" | "hide" | "walks";
const LAYERS_KEY = "keris.mapLegend";

type Stop = NonNullable<MapState["travel"]>[number];
interface Blip {
  id: string;
  kind: Kind;
  x: number;
  z: number;
  name: string;
  text?: string;
  stop?: Stop;
  walk?: WorldWalk;
}

const COLOR: Record<Kind, string> = {
  dest: "#ffd24a",
  obj: "#ff7a5c",
  exit: "#6cc8e8",
  stop: "#5fd0c8",
  place: "#e8c36a",
  home: "#ffcf8a",
  forge: "#ff9a4a",
  gate: "#9be28a",
  pin: "#9fd8e2",
  job: "#d9a8ff",
  story: "#ff5d78",
  walk: "#c5d48a",
};
const blipColor = (b: Blip) => b.walk?.color ?? COLOR[b.kind];
/** which layer hides a kind (none: always shown) */
const LAYER_OF: Partial<Record<Kind, Layer>> = { stop: "stops", place: "places", home: "home", forge: "forges", gate: "gates", pin: "pins", job: "jobs", story: "story", walk: "walks" };
/** drawn and picked in this order, the last on top */
const ORDER: Kind[] = ["exit", "gate", "place", "pin", "forge", "stop", "home", "job", "story", "walk", "obj", "dest"];

/** each kind's mark, in a 24 x 24 box centred on 12, 12 */
const GLYPH: Record<Kind, string> = {
  stop: "M4.5 13.5 H19.5 L16.5 18 H7.5 Z M12 5 V13.5 M12 5.5 L17 12 H12",
  place: "M5 6.5 Q8.5 5 12 6.5 Q15.5 5 19 6.5 V18 Q15.5 16.5 12 18 Q8.5 16.5 5 18 Z M12 6.5 V18",
  home: "M5 12 L12 5.5 L19 12 M7.5 10.5 V18.5 H16.5 V10.5 M10.5 18.5 V14.5 H13.5 V18.5",
  // an anvil, sparks flying off it
  forge: "M4 9.5 H20 Q18.5 11.5 16 11.5 Q14.5 12 14.5 14 L16 18 H8 L9.5 14 Q9.5 12 7 11.5 Q4.5 11 4 9.5 Z M9.5 6.5 L8.5 4.5 M12 6 V3.5 M14.5 6.5 L15.5 4.5",
  gate: "M6 19 V10.5 L12 5.5 L18 10.5 V19 M9.5 19 V13.5 H14.5 V19",
  pin: "M12 7.5 A4.5 4.5 0 1 0 12.01 7.5 Z",
  dest: "M12 19 L7 11.5 A5.6 5.6 0 1 1 17 11.5 Z M12 8 A2 2 0 1 0 12.01 8",
  // a speech bubble: someone to speak to
  job: "M5 6 H19 V15.5 H12.5 L8.5 19.5 V15.5 H5 Z M8.5 10.8 H15.5",
  // a keris, point down: the story goes on here
  story: "M12.6 7.6 Q11.4 5.4 13 3.4 L15.6 4.2 M7.6 9.2 L16.4 7.2 M10.4 8.6 Q8.8 11 10.8 13 Q12.8 15.4 11.4 20.8 Q15.4 15.6 13.6 12.6 Q12.2 10.2 14 7.8",
  obj: "M12 5 L19 12 L12 19 L5 12 Z",
  walk: "M8 20 V5 M8 6 H16 L19 9 L16 12 H8 M5 20 H11",
  exit: "M12 6 A6 6 0 1 0 12.01 6 M9 12 H15 M13 9.5 L15.5 12 L13 14.5",
};
const PATHS: Partial<Record<Kind, Path2D>> = {};
const glyph = (k: Kind) => (PATHS[k] ??= new Path2D(GLYPH[k]));

/** the open map's roads in game x, z, worked out once */
let ROADS: Path2D | null = null;
function roadPath() {
  if (ROADS) return ROADS;
  const p = new Path2D();
  for (const d of MAP_ROADS) {
    d.forEach((g, i) => {
      if (i) p.lineTo(g.x, g.z);
      else p.moveTo(g.x, g.z);
    });
  }
  return (ROADS = p);
}

/** a rect of the level (centred x, z, w x d) into a path, in game x, z */
const rectInto = (p: Path2D, r: Rect) => p.rect(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);

/** the district map's ground, fill by fill, in game x, z (drawn under a flip into map units) */
interface Ground {
  fills: { path: Path2D; fill: string; stroke?: string; width?: number; layer?: Layer }[];
  lines: { path: Path2D; stroke: string; width: number; dash?: number[] }[];
}
function groundOf(def: LevelDef): Ground {
  const b = def.bounds;
  const pad = 6;
  const many = <T,>(list: T[] | undefined, add: (p: Path2D, v: T) => void) => {
    const p = new Path2D();
    for (const v of list ?? []) add(p, v);
    return p;
  };
  const sea = new Path2D();
  const seaH = def.shoreZ - (b.minZ - pad);
  if (seaH > 0) sea.rect(b.minX - pad, b.minZ - pad, b.maxX - b.minX + pad * 2, seaH);
  const circle = (r: number) => (p: Path2D, c: { x: number; z: number }) => {
    p.moveTo(c.x + r, c.z);
    p.arc(c.x, c.z, r, 0, Math.PI * 2);
  };
  const pal = def.palisade;
  const wall = new Path2D();
  wall.rect(pal.minX, pal.minZ, pal.maxX - pal.minX, pal.maxZ - pal.minZ);
  return {
    fills: [
      { path: many(def.forestFloor, rectInto), fill: "#2b3a26" },
      { path: many(def.clearings, (p, c) => circle(c.r)(p, c)), fill: "#4a3f2c" },
      { path: sea, fill: "#1d3a48" },
      { path: many(def.water, rectInto), fill: "#2a5566" },
      { path: many(def.cliffs, rectInto), fill: "#5a564c", stroke: "#7a7568", width: 0.3 },
      { path: many([...def.decks, def.jetty, ...def.steps], rectInto), fill: "#7a5a36" },
      { path: many(def.stalls, rectInto), fill: "#8a6a3a" },
      { path: many(def.houses, rectInto), fill: "#a0784a", stroke: "#2a1a10", width: 0.3 },
      { path: many(def.towers, (p, t) => p.rect(t.x - 1.5, t.z - 1.5, 3, 3)), fill: "#a0784a", stroke: "#2a1a10", width: 0.3 },
      { path: many(def.prahus, (p, q) => circle(1.4 * (q.scale ?? 1))(p, q)), fill: "#6a4a2a" },
      { path: many(def.ships, circle(4)), fill: "#6a4a2a" },
      { path: many([...def.hay, ...def.bushes], circle(0.9)), fill: "#6f8a3a", layer: "hide" },
    ],
    lines: [
      { path: many(def.trails, (p, t) => t.forEach((q, i) => (i ? p.lineTo(q.x, q.z) : p.moveTo(q.x, q.z)))), stroke: "#5d4f37", width: 1.4 },
      { path: wall, stroke: "#8a6a4a", width: 0.8, dash: [2, 1] },
      { path: many(def.fences, (p, f) => (p.moveTo(f.minX, f.z), p.lineTo(f.maxX, f.z))), stroke: "#8a6a4a", width: 0.8 },
    ],
  };
}

/** what the frame loop draws from, refreshed after each render */
interface Live {
  shown: Blip[];
  s: MapState | null;
  layers: Partial<Record<Layer, boolean>>;
  sel: string | null;
  hover: string | null;
  fog: HTMLCanvasElement | null;
  ground: Ground;
  lang: Lang;
}

/** unexplored ground as a picture a pixel a fog square (plus a ring of unexplored round it), drawn smoothed so the edge is soft */
function fogImage(f: MapState["fog"]): HTMLCanvasElement | null {
  if (!f.cols || typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = f.cols + 2;
  cv.height = f.rows + 2;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(cv.width, cv.height);
  for (let j = 0; j < cv.height; j++)
    for (let i = 0; i < cv.width; i++) {
      const seen = i > 0 && j > 0 && i <= f.cols && j <= f.rows && f.seen[(j - 1) * f.cols + (i - 1)];
      const o = (j * cv.width + i) * 4;
      img.data[o] = 18;
      img.data[o + 1] = 13;
      img.data[o + 2] = 10;
      img.data[o + 3] = seen ? 0 : 228;
    }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/** a round number of metres for the scale bar, about `px` pixels long */
function scaleStep(k: number, px = 110) {
  const want = px / k;
  for (const m of [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000]) if (m >= want * 0.6) return m;
  return 2000;
}
const metres = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km` : `${Math.round(m)} m`);

function readLayers(): Partial<Record<Layer, boolean>> {
  try {
    return JSON.parse(localStorage.getItem(LAYERS_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export default function PetaMap({
  def,
  s,
  visited = [],
  known = {},
  lang = DEFAULT_LANG,
  touch = false,
  keysOff = false,
  onPick,
  onPin,
  onHome,
  onTravel,
  onWalk,
  detail,
}: {
  def: LevelDef;
  s: MapState | null;
  visited?: string[];
  known?: Record<string, string>;
  lang?: Lang;
  touch?: boolean;
  /** another panel has the keyboard (settings, the home list) */
  keysOff?: boolean;
  /** a click (not a drag) on the open map: set the destination there, in game x, z (null clears it) */
  onPick?: (x: number | null, z?: number) => void;
  /** drop a pin at x, z, or lift the one within r metres */
  onPin?: (x: number, z: number, r: number) => void;
  /** Esc: back to the pause list */
  onHome?: () => void;
  /** the open map: travel to a stop reached before */
  onTravel?: (id: string) => void;
  onWalk?: (id: WalkId) => void;
  /** the open map: paint a close-up of a screen box at w x h pixels (World.mapDetail) */
  detail?: (sx0: number, sy0: number, sx1: number, sy1: number, w: number, h: number, done: (url: string | null) => void) => void;
}) {
  const world = !!def.world;
  const MAX = world ? MAX_WORLD : MAX_DISTRICT;
  const t = useT(lang);
  const buttons = useButtons(lang);
  const keyed = buttons.device === "keys";
  /** a controller is in hand: the cursor shows, and the buttons say which do what */
  const padOn = buttons.device === "pad" && !keysOff;
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [layers, setLayers] = useState<Partial<Record<Layer, boolean>>>(readLayers);
  const [legend, setLegend] = useState(() => typeof window === "undefined" || window.innerWidth > 720);
  const [open, setOpen] = useState<Layer | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [pinMode, setPinMode] = useState(false);
  const on = (k: Layer) => layers[k] !== false;

  // the map's box in map units, padded
  const b = def.bounds;
  const pad = 6;
  const box = useMemo(() => ({ x: -b.maxX - pad, y: -b.maxZ - pad, w: b.maxX - b.minX + pad * 2, h: b.maxZ - b.minZ + pad * 2 }), [b]);

  // ------------------------------------------------------------ what is marked on it
  const blips = useMemo(() => {
    const out: Blip[] = [];
    if (!s) return out;
    if (s.dest) out.push({ id: "dest", kind: "dest", x: s.dest.x, z: s.dest.z, name: t("map.kind.dest") });
    if (s.objective) out.push({ id: "obj", kind: "obj", x: s.objective.x, z: s.objective.z, name: def.objective.kind === "steal" ? t("map.legend.item") : t("map.legend.target") });
    if (!s.noExit) out.push({ id: "exit", kind: "exit", x: s.exit.x, z: s.exit.z, name: t("map.legend.escape") });
    if (s.home) out.push({ id: "home", kind: "home", x: s.home.x, z: s.home.z, name: t("map.kind.home") });
    (s.forges ?? []).forEach((f, i) => out.push({ id: `forge:${i}`, kind: "forge", x: f.x, z: f.z, name: t("map.kind.forge") }));
    for (const j of s.jobs ?? []) if (j.state !== "done") out.push({ id: `job:${j.id}`, kind: "job", x: j.x, z: j.z, name: t(`job.${j.id}.name`), text: trMsg(lang, j.goal) });
    if (s.story) out.push({ id: "story", kind: "story", x: s.story.x, z: s.story.z, name: t(`mission.${s.story.level}.name`), text: trMsg(lang, s.story.goal) });
    for (const st of s.travel ?? []) out.push({ id: `stop:${st.id}`, kind: "stop", x: st.x, z: st.z, name: st.name, stop: st });
    for (const walk of s.walks ?? []) {
      const first = walk.stops[0];
      out.push({ id: `walk:${walk.id}`, kind: "walk", x: first.x, z: first.z, name: t(`map.walk.${walk.id}`), walk });
    }
    for (const e of mapExits(s)) out.push({ id: `gate:${e.id}`, kind: "gate", x: e.x, z: e.z, name: gateText(e, known, lang) });
    (s.pins ?? []).forEach((p, i) => out.push({ id: `pin:${i}`, kind: "pin", x: p.x, z: p.z, name: `${t("map.kind.pin")} ${i + 1}` }));
    return out;
  }, [s, def.objective.kind, known, lang, t]);

  const places = useMemo(() => {
    const out: Blip[] = [];
    for (const p of PLACES) {
      if (!visited.includes(p.id) || !placeOnLevel(p, def.id) || (world && p.level !== def.id)) continue;
      const at = placeCentre(p, b);
      const tx = placeText(lang, p);
      if (at) out.push({ id: `place:${p.id}`, kind: "place", ...at, name: tx.title, text: tx.text });
    }
    return out;
  }, [visited, b, def.id, world, lang]);

  const all = useMemo(() => [...places, ...blips].sort((a, c) => ORDER.indexOf(a.kind) - ORDER.indexOf(c.kind)), [places, blips]);
  const shown = useMemo(() => all.filter((p) => !LAYER_OF[p.kind] || layers[LAYER_OF[p.kind]!] !== false), [all, layers]);
  const ground = useMemo(() => groundOf(def), [def]);
  const fog = useMemo(() => (s && !world ? fogImage(s.fog) : null), [s, world]);

  // ------------------------------------------------------------ camera
  const cam = useRef({
    x: world && s ? -s.player.x : box.x + box.w / 2,
    y: world && s ? -s.player.z : box.y + box.h / 2,
    z: world && s ? NEAR_WORLD : MIN,
    tz: world && s ? NEAR_WORLD : MIN,
    /** where the zoom holds still, screen pixels from the middle */
    ax: 0,
    ay: 0,
    vx: 0,
    vy: 0,
    fly: null as { x: number; y: number } | null,
    still: 0,
  });
  const view = useRef({ w: 0, h: 0, dpr: 1 });
  const dirty = useRef(true);
  const held = useRef(new Set<string>());
  /** pixels a map unit at zoom 1 */
  const fitK = () => (view.current.w && view.current.h ? Math.min(view.current.w / box.w, view.current.h / box.h) : 0.1);
  const kOf = (z: number) => fitK() * z;
  const toScreen = (x: number, z: number) => {
    const c = cam.current;
    const k = kOf(c.z);
    return { x: view.current.w / 2 + (-x - c.x) * k, y: view.current.h / 2 + (-z - c.y) * k };
  };
  const toGame = (px: number, py: number) => {
    const c = cam.current;
    const k = kOf(c.z);
    return { x: -(c.x + (px - view.current.w / 2) / k), z: -(c.y + (py - view.current.h / 2) / k) };
  };
  const zoomAbout = (tz: number, ax = 0, ay = 0) => {
    const c = cam.current;
    c.tz = clamp(tz, MIN, MAX);
    c.ax = ax;
    c.ay = ay;
    dirty.current = true;
  };
  const flyTo = (x: number, z: number, zoom?: number) => {
    const c = cam.current;
    c.fly = { x: -x, y: -z };
    c.vx = c.vy = 0;
    if (zoom !== undefined) zoomAbout(Math.max(c.tz, zoom));
    dirty.current = true;
  };
  const recentre = () => s && flyTo(s.player.x, s.player.z, world ? NEAR_WORLD : NEAR_DISTRICT);

  // ------------------------------------------------------------ the pictures (the open map's flat map and its close-up)
  const base = useRef<HTMLImageElement | null>(null);
  const baseUrl = world ? (s?.mapImage ?? `${MODELS_URL}/world/terrain_albedo.png`) : null;
  useEffect(() => {
    if (!baseUrl) return;
    const img = new Image();
    img.onload = () => {
      base.current = img;
      dirty.current = true;
    };
    img.src = baseUrl;
  }, [baseUrl]);
  const close = useRef<{ img: HTMLImageElement; url: string; x: number; y: number; w: number; h: number; upp: number } | null>(null);
  const asking = useRef(false);
  useEffect(
    () => () => {
      if (close.current) URL.revokeObjectURL(close.current.url);
    },
    [],
  );
  const askDetail = () => {
    const c = cam.current;
    const { w, h } = view.current;
    if (!world || !detail || asking.current || c.z < DETAIL_FROM || !w || !h) return;
    const upp = 1 / kOf(c.z);
    const sw = w * upp;
    const sh = h * upp;
    const have = close.current;
    if (have && have.upp <= upp * 1.15 && have.x <= c.x - sw / 2 && have.y <= c.y - sh / 2 && have.x + have.w >= c.x + sw / 2 && have.y + have.h >= c.y + sh / 2) return;
    const q = Math.min(1.5, window.devicePixelRatio || 1);
    const pw = Math.min(DETAIL_MAX_PX, Math.round(w * DETAIL_MARGIN * q));
    const ph = Math.min(DETAIL_MAX_PX, Math.round(h * DETAIL_MARGIN * q));
    const bx = { x: c.x - (sw * DETAIL_MARGIN) / 2, y: c.y - (sh * DETAIL_MARGIN) / 2, w: sw * DETAIL_MARGIN, h: sh * DETAIL_MARGIN };
    asking.current = true;
    detail(bx.x, bx.y, bx.x + bx.w, bx.y + bx.h, pw, ph, (url) => {
      if (!url) {
        asking.current = false;
        return;
      }
      const img = new Image();
      img.onload = () => {
        asking.current = false;
        if (close.current) URL.revokeObjectURL(close.current.url);
        close.current = { img, url, ...bx, upp: bx.w / pw };
        dirty.current = true;
      };
      img.onerror = () => {
        asking.current = false;
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
  };

  // ------------------------------------------------------------ drawing
  const fonts = useRef({ display: "Georgia, serif", ui: "system-ui, sans-serif" });
  const live = useRef<Live>({ shown: [], s: null, layers: {}, sel: null, hover: null, fog: null, ground, lang });
  const fns = useRef<{ draw: () => void; askDetail: () => void; pad: (dt: number) => boolean }>({ draw: () => {}, askDetail: () => {}, pad: () => false });
  /** the mark under a controller's cursor (named and ringed as the mouse's hover is, without a render) */
  const padHover = useRef<string | null>(null);
  const draw = () => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const { w: W, h: H, dpr } = view.current;
    const c = cam.current;
    const k = kOf(c.z);
    const L = live.current;
    const hov = L.hover ?? padHover.current;
    const lay = (n: Layer) => L.layers[n] !== false;
    const st = L.s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = world ? "#0e2a3c" : "#120d0a";
    ctx.fillRect(0, 0, W, H);
    // map units to screen
    const mu = () => ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - c.x * k), dpr * (H / 2 - c.y * k));
    // game x, z to screen (the flip)
    const gu = () => ctx.setTransform(-dpr * k, 0, 0, -dpr * k, dpr * (W / 2 - c.x * k), dpr * (H / 2 - c.y * k));
    mu();
    ctx.fillStyle = "#3d3426";
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (world) {
      if (base.current) ctx.drawImage(base.current, -4000, -4000, 8000, 8000);
      const cl = close.current;
      if (cl && c.z >= DETAIL_FROM * 0.8) ctx.drawImage(cl.img, cl.x, cl.y, cl.w, cl.h);
    }
    gu();
    for (const f of L.ground.fills) {
      if (f.layer && !lay(f.layer)) continue;
      ctx.fillStyle = f.fill;
      ctx.fill(f.path);
      if (f.stroke) {
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = f.width ?? 0.3;
        ctx.stroke(f.path);
      }
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const l of L.ground.lines) {
      ctx.strokeStyle = l.stroke;
      ctx.lineWidth = l.width;
      ctx.setLineDash(l.dash ?? []);
      ctx.stroke(l.path);
    }
    ctx.setLineDash([]);
    if (world && lay("roads")) {
      const px = clamp(k * 6, 1.6, 7);
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = "#3b2e1c";
      ctx.lineWidth = (px * 1.9) / k;
      ctx.stroke(roadPath());
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#f1e4c2";
      ctx.lineWidth = px / k;
      ctx.stroke(roadPath());
    }
    if (L.fog && st) {
      const f = st.fog;
      ctx.drawImage(L.fog, f.minX - f.cell, f.minZ - f.cell, (f.cols + 2) * f.cell, (f.rows + 2) * f.cell);
    }
    if (st?.route && lay("route")) {
      const p = new Path2D();
      st.route.forEach((q, i) => (i ? p.lineTo(q.x, q.z) : p.moveTo(q.x, q.z)));
      ctx.strokeStyle = "rgba(20, 12, 24, .75)";
      ctx.lineWidth = 9 / k;
      ctx.stroke(p);
      ctx.strokeStyle = st.walk?.walk.color ?? COLOR.dest;
      ctx.lineWidth = 5 / k;
      ctx.stroke(p);
      ctx.strokeStyle = "rgba(255, 250, 225, .85)";
      ctx.lineWidth = 1.6 / k;
      ctx.setLineDash([6 / k, 10 / k]);
      ctx.stroke(p);
      ctx.setLineDash([]);
    }

    // screen space from here on
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const preview = L.shown.find((bl) => bl.id === L.sel)?.walk;
    const walk = preview ?? st?.walk?.walk;
    if (walk && lay("walks")) {
      for (const [i, stop] of walk.stops.entries()) {
        if (!i) continue;
        const p = toScreen(stop.x, stop.z);
        if (p.x < -16 || p.y < -16 || p.x > W + 16 || p.y > H + 16) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#1a1220";
        ctx.fill();
        ctx.strokeStyle = walk.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = walk.color;
        ctx.font = `600 11px ${fonts.current.ui}`;
        ctx.fillText(String(i + 1), p.x, p.y);
      }
    }
    const taken: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const free = (x0: number, y0: number, x1: number, y1: number) => {
      if (taken.some((r) => x0 < r.x1 && x1 > r.x0 && y0 < r.y1 && y1 > r.y0)) return false;
      taken.push({ x0, y0, x1, y1 });
      return true;
    };
    const label = (text: string, x: number, y: number, size: number, fill: string, font: string, spacing = 0, alpha = 1) => {
      if (alpha <= 0.02) return;
      ctx.font = `${size}px ${font}`;
      (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
      const half = ctx.measureText(text).width / 2;
      if (!free(x - half - 4, y - size * 0.7, x + half + 4, y + size * 0.7)) return;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(3, size * 0.28);
      ctx.strokeStyle = "rgba(14, 9, 8, .8)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
      ctx.globalAlpha = 1;
    };

    // the player first, so names keep clear of the arrow
    const me = st ? toScreen(st.player.x, st.player.z) : null;
    if (me) taken.push({ x0: me.x - 16, y0: me.y - 16, x1: me.x + 16, y1: me.y + 16 });
    // the marks: a dark disc with a ring and a sign in the kind's colour
    const R0 = touch ? 13 : 11;
    const marks: { b: Blip; x: number; y: number; r: number }[] = [];
    for (const bl of L.shown) {
      const p = toScreen(bl.x, bl.z);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      const big = bl.id === L.sel || bl.id === hov;
      // the story's mark stands out from the rest by size as well as by colour
      const R = bl.kind === "story" ? R0 * 1.35 : R0;
      marks.push({ b: bl, x: p.x, y: p.y, r: big ? R * 1.3 : R });
      taken.push({ x0: p.x - R, y0: p.y - R, x1: p.x + R, y1: p.y + R });
    }
    // region names, under the marks' names
    if (world && lay("regions"))
      for (const r of REGIONS) {
        const a = r.big ? clamp((BIG_UNTIL - c.z) / 3, 0, 1) : clamp((c.z - SMALL_FROM) / 1.2, 0, 1);
        if (a <= 0) continue;
        const g = planToGame(r.u, r.v);
        const p = toScreen(g.x, g.z);
        const text = r.name[L.lang === "en" ? 1 : 0];
        label(r.big ? text.toUpperCase() : text, p.x, p.y, r.big ? 24 : 14, r.water ? "#bfe3ea" : "#fff6e0", r.water ? `italic ${fonts.current.display}` : fonts.current.display, r.big ? 7 : 1.5, a * (r.big ? 0.9 : 1));
      }
    // names beside the marks: always for what is picked or under the pointer, the rest once there is room
    const named = world ? c.z >= 2.2 : true;
    for (const m of [...marks].sort((a, c2) => (a.b.id === L.sel || a.b.id === hov ? -1 : 0) - (c2.b.id === L.sel || c2.b.id === hov ? -1 : 0))) {
      const must = m.b.id === L.sel || m.b.id === hov;
      if (!must && (!named || m.b.kind === "pin" || m.b.kind === "dest")) continue;
      label(m.b.name, m.x, m.y + m.r + 11, must ? 14 : 12.5, must ? "#fff6e0" : blipColor(m.b), fonts.current.ui, 0.3);
    }
    for (const m of marks) {
      const col = m.b.kind === "dest" && st?.walk ? st.walk.walk.color : blipColor(m.b);
      const picked = m.b.id === L.sel;
      if (picked) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r + 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 246, 224, .18)";
        ctx.fill();
      }
      if (m.b.kind === "dest") {
        // the destination stands up off the map as a pin
        ctx.save();
        ctx.translate(m.x, m.y);
        const s2 = (m.r * 2.4) / 24;
        ctx.translate(-12 * s2, -19 * s2);
        ctx.scale(s2, s2);
        ctx.fillStyle = col;
        ctx.strokeStyle = "#1a1220";
        ctx.lineWidth = 1.6;
        ctx.fill(glyph("dest"), "evenodd");
        ctx.stroke(glyph("dest"));
        ctx.restore();
        continue;
      }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(16, 11, 20, .88)";
      ctx.fill();
      ctx.lineWidth = picked ? 2.6 : 2;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.save();
      ctx.translate(m.x, m.y);
      const s2 = (m.r * 1.25) / 24;
      ctx.scale(s2, s2);
      ctx.translate(-12, -12);
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1.9;
      ctx.lineCap = "round";
      if (m.b.kind === "obj" || m.b.kind === "pin") ctx.fill(glyph(m.b.kind));
      else ctx.stroke(glyph(m.b.kind));
      ctx.restore();
    }
    // the player: a white arrow the way they face, in a soft ring
    if (st && me) {
      ctx.save();
      ctx.translate(me.x, me.y);
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, .16)";
      ctx.fill();
      ctx.rotate(-st.player.yaw);
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(8, 9);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#c0392b";
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    // off the edge: an arrow at the rim towards the destination, the objective and the player
    const rim = (x: number, z: number, col: string) => {
      const p = toScreen(x, z);
      const m = 26;
      if (p.x >= m && p.y >= m && p.x <= W - m && p.y <= H - m) return;
      const dx = p.x - W / 2;
      const dy = p.y - H / 2;
      const f = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6));
      ctx.save();
      ctx.translate(W / 2 + dx * f, H / 2 + dy * f);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-6, -8);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6, 8);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.strokeStyle = "#1a1220";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    };
    if (st?.dest) rim(st.dest.x, st.dest.z, COLOR.dest);
    if (st?.objective) rim(st.objective.x, st.objective.z, COLOR.obj);
    if (st) rim(st.player.x, st.player.z, "#ffffff");
    // the scale, bottom middle
    const m = scaleStep(k);
    const len = m * k;
    const sx0 = W / 2 - len / 2;
    const sy0 = H - 26;
    ctx.strokeStyle = "rgba(14, 9, 8, .8)";
    ctx.lineWidth = 5;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(sx0, sy0 - 5);
    ctx.lineTo(sx0, sy0);
    ctx.lineTo(sx0 + len, sy0);
    ctx.lineTo(sx0 + len, sy0 - 5);
    ctx.stroke();
    ctx.strokeStyle = "#fff6e0";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `12px ${fonts.current.ui}`;
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(14, 9, 8, .8)";
    ctx.strokeText(metres(m), W / 2, sy0 - 11);
    ctx.fillStyle = "#fff6e0";
    ctx.fillText(metres(m), W / 2, sy0 - 11);
  };
  // ------------------------------------------------------------ the frame loop: ease the camera, draw when anything moved
  useEffect(() => {
    const el = frame.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const css = getComputedStyle(el);
    fonts.current = { display: css.getPropertyValue("--font-display").trim() || fonts.current.display, ui: css.getPropertyValue("--font-ui").trim() || fonts.current.ui };
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = el.clientWidth;
      const h = el.clientHeight;
      view.current = { w, h, dpr };
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      dirty.current = true;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const c = cam.current;
      let moving = false;
      // zoom eases to its target, holding the point under the anchor still
      if (Math.abs(c.tz - c.z) > 1e-4) {
        const k0 = kOf(c.z);
        const nz = Math.abs(c.tz - c.z) < c.z * 0.002 ? c.tz : c.z + (c.tz - c.z) * (1 - Math.exp(-dt * EASE_ZOOM));
        const k1 = kOf(nz);
        if (!c.fly) {
          c.x += c.ax / k0 - c.ax / k1;
          c.y += c.ay / k0 - c.ay / k1;
        }
        c.z = nz;
        moving = true;
      }
      if (c.fly) {
        const e = 1 - Math.exp(-dt * EASE_FLY);
        c.x += (c.fly.x - c.x) * e;
        c.y += (c.fly.y - c.y) * e;
        if (Math.hypot(c.fly.x - c.x, c.fly.y - c.y) * kOf(c.z) < 0.5) {
          c.x = c.fly.x;
          c.y = c.fly.y;
          c.fly = null;
        }
        moving = true;
      }
      // the glide after a drag
      if (Math.abs(c.vx) + Math.abs(c.vy) > 0) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const d = Math.exp(-dt * GLIDE);
        c.vx *= d;
        c.vy *= d;
        if (Math.hypot(c.vx, c.vy) * kOf(c.z) < 8) c.vx = c.vy = 0;
        moving = true;
      }
      // keys pan
      const hk = held.current;
      if (hk.size) {
        const kx = (hk.has("right") ? 1 : 0) - (hk.has("left") ? 1 : 0);
        const ky = (hk.has("down") ? 1 : 0) - (hk.has("up") ? 1 : 0);
        if (kx || ky) {
          c.fly = null;
          c.x += (kx * KEY_PAN * dt) / kOf(c.z);
          c.y += (ky * KEY_PAN * dt) / kOf(c.z);
          moving = true;
        }
      }
      // a controller: its cursor, sticks and triggers
      if (fns.current.pad(dt)) moving = true;
      c.x = clamp(c.x, box.x, box.x + box.w);
      c.y = clamp(c.y, box.y, box.y + box.h);
      if (moving) c.still = 0;
      else if (c.still < DETAIL_WAIT && (c.still += dt) >= DETAIL_WAIT) fns.current.askDetail();
      if (moving || dirty.current) {
        dirty.current = false;
        fns.current.draw();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // the loop reads everything through refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------ pointer: drag, glide, pinch, hover, tap
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const down = useRef<{ x: number; y: number; moved: boolean; right: boolean; t: number } | null>(null);
  const pinch = useRef(0);
  const track = useRef({ t: 0, vx: 0, vy: 0 });
  const local = (e: { clientX: number; clientY: number }) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const pick = (px: number, py: number, slack = 6): Blip | null => {
    const L = live.current;
    const r = (touch ? 13 : 11) + slack;
    let best: Blip | null = null;
    let bd = r;
    // the last drawn is on top: look from the end
    for (let i = L.shown.length - 1; i >= 0; i--) {
      const bl = L.shown[i];
      const p = toScreen(bl.x, bl.z);
      const d = Math.hypot(p.x - px, p.y - (bl.kind === "dest" ? py + 12 : py));
      if (d < bd) {
        bd = d;
        best = bl;
      }
    }
    return best;
  };

  /** A click (not a drag) at a screen point: a pin (the right button, or pin mode), a mark's card, else the destination. Returns the mark it picked. */
  const mapClick = (px: number, py: number, right: boolean, slack: number): Blip | null => {
    const g = toGame(px, py);
    if ((right || pinMode) && onPin) {
      onPin(g.x, g.z, 16 / kOf(cam.current.z));
      setPinMode(false);
      return null;
    }
    const bl = pick(px, py, slack);
    if (bl) {
      if (bl.id === sel && bl.kind === "dest" && onPick) {
        onPick(null);
        setSel(null);
        return null;
      }
      setSel(bl.id);
      return bl;
    }
    if (sel) setSel(null);
    if (onPick) onPick(g.x, g.z);
    return null;
  };

  // ------------------------------------------------------------ a controller (read here each frame; the engine only sends menu presses while paused)
  const cursor = useRef<{ x: number; y: number } | null>(null);
  const cursorEl = useRef<HTMLDivElement>(null);
  const cursorAt = useRef("");
  /** last frame's buttons; null until read, so whatever is held as the map opens (A on "Peta", Start) is no press */
  const padPrev = useRef<boolean[] | null>(null);
  /** the cursor is over the map's own UI (a panel, the card, a button), not the map */
  const overUi = useRef(false);
  /** a card opened from the controller: its first action takes the focus once drawn, so A again does it */
  const focusCard = useRef(false);
  const cardFirst = () => frame.current?.querySelector<HTMLElement>(".peta-card .pc-acts button:not(:disabled)") ?? null;
  /** the map's own button with the focus (the cursor's, the d-pad's, or a card's first) */
  const uiFocus = () => {
    const a = document.activeElement;
    return a instanceof HTMLElement && a.closest(".peta-ui") && frame.current?.contains(a) ? a : null;
  };
  /** A: the focused button of the map's own, else a click on the map under the cursor */
  const padPick = (x: number, y: number) => {
    const f = uiFocus();
    if (f) {
      f.click();
      return;
    }
    if (overUi.current) return;
    const bl = mapClick(x, y, false, 10);
    if (!bl) return;
    if (bl.id === sel) cardFirst()?.focus({ preventScroll: true });
    else focusCard.current = true;
  };
  /** Each frame: the left stick moves the cursor, the right one the map, the triggers zoom, and the buttons act. True when the map moved. */
  const padStep = (dt: number): boolean => {
    const gp = !keysOff && typeof navigator !== "undefined" && navigator.getGamepads ? pickPad([...navigator.getGamepads()]) : null;
    const { w, h } = view.current;
    if (!gp || !w || !h) {
      padPrev.current = null;
      return false;
    }
    const st = readPad(gp);
    const prev = padPrev.current ?? st.buttons;
    padPrev.current = st.buttons;
    const c = cam.current;
    const k = kOf(c.z);
    const e = CURSOR_EDGE;
    const cur = (cursor.current ??= { x: w / 2, y: h / 2 });
    let panned = false;
    // left stick: the cursor, held back over a mark; pushed on at the edge, the map moves under it
    const mx = st.move.x;
    const my = -st.move.y;
    const m = Math.hypot(mx, my);
    if (m > 0) {
      const v = CURSOR_SPEED * Math.pow(m, 0.6) * (padHover.current ? CURSOR_STICKY : 1);
      const nx = cur.x + mx * v * dt;
      const ny = cur.y + my * v * dt;
      const ox = nx < e ? nx - e : nx > w - e ? nx - (w - e) : 0;
      const oy = ny < e ? ny - e : ny > h - e ? ny - (h - e) : 0;
      if (ox || oy) {
        c.x += ox / k;
        c.y += oy / k;
        panned = true;
      }
      cur.x = nx;
      cur.y = ny;
    }
    cur.x = clamp(cur.x, e, w - e);
    cur.y = clamp(cur.y, e, h - e);
    // right stick: the map itself, as the keys pan it
    if (st.look.x || st.look.y) {
      c.x += (st.look.x * KEY_PAN * dt) / k;
      c.y += (st.look.y * KEY_PAN * dt) / k;
      panned = true;
    }
    if (panned) c.fly = null;
    // the triggers: zoom about the cursor
    const pull = (gp.buttons[PB.zoomIn]?.value ?? 0) - (gp.buttons[PB.zoomOut]?.value ?? 0);
    if (Math.abs(pull) > 0.05) {
      c.fly = null;
      zoomAbout(c.tz * Math.exp(pull * PAD_ZOOM * dt), cur.x - w / 2, cur.y - h / 2);
    }
    if (padOn) {
      // the cursor follows; what it is over: a button of the map's own takes the focus, the map names a mark
      const at = `translate(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px)`;
      if (at !== cursorAt.current && cursorEl.current) {
        cursorEl.current.style.transform = at;
        if (m > 0) {
          const r = frame.current!.getBoundingClientRect();
          const el = document.elementFromPoint(r.left + cur.x, r.top + cur.y);
          overUi.current = !!el && el !== canvas.current;
          const btn = el?.closest<HTMLElement>(".peta-ui button") ?? null;
          const f = uiFocus();
          if (btn && frame.current!.contains(btn)) {
            if (f !== btn) btn.focus({ preventScroll: true });
          } else f?.blur();
        }
        cursorAt.current = at;
      }
      const hv = overUi.current ? null : (pick(cur.x, cur.y, 8)?.id ?? null);
      if (hv !== padHover.current) {
        padHover.current = hv;
        dirty.current = true;
      }
      cursorEl.current?.classList.toggle("over", !!hv || !!uiFocus());
    } else if (padHover.current) {
      padHover.current = null;
      dirty.current = true;
    }
    for (const i of diffButtons(prev, st.buttons).down) {
      if (i === PB.pick) padPick(cur.x, cur.y);
      else if (i === PB.pin && onPin && !overUi.current) mapClick(cur.x, cur.y, true, 0);
      else if (i === PB.home) recentre();
      else if (i === PB.legend) setLegend((v) => !v);
    }
    return panned;
  };
  // a card opened from the controller: its first action takes the focus
  useEffect(() => {
    if (!focusCard.current) return;
    focusCard.current = false;
    cardFirst()?.focus({ preventScroll: true });
  }, [sel]);
  // A is the map's own while it is up (padPick): the menu's "press the focused or first button" must not act as well
  useEffect(() => {
    if (keysOff) return;
    const mine = (e: Event) => e.preventDefault();
    window.addEventListener(PAD_CONFIRM_EVENT, mine);
    return () => window.removeEventListener(PAD_CONFIRM_EVENT, mine);
  }, [keysOff]);

  // after every render: the frame loop reads the latest through these refs, and draws again
  useEffect(() => {
    live.current = { shown, s, layers, sel, hover: hover?.id ?? null, fog, ground, lang };
    fns.current = { draw, askDetail, pad: padStep };
    dirty.current = true;
  });

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      const c = cam.current;
      c.fly = null;
      setHover(null);
      // a mouse wheel notch is about 100; a trackpad sends small steps
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomAbout(c.tz * Math.exp(-d * 0.0022), p.x - view.current.w / 2, p.y - view.current.h / 2);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------ keys
  const keyRef = useRef<(e: KeyboardEvent, isDown: boolean) => void>(() => {});
  const onKey = (e: KeyboardEvent, isDown: boolean) => {
    const dir: Record<string, string> = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };
    const d = dir[e.code];
    if (d) {
      if (isDown) {
        held.current.add(d);
        setHover(null);
      } else held.current.delete(d);
      e.preventDefault();
      return;
    }
    if (!isDown || e.repeat) return;
    const c = cam.current;
    if (e.code === "KeyC") recentre();
    else if (e.key === "+" || e.key === "=") zoomAbout(c.tz * 1.6);
    else if (e.key === "-") zoomAbout(c.tz / 1.6);
    else if (e.code === "KeyL") setLegend((v) => !v);
  };
  const selRef = useRef(sel);
  useEffect(() => {
    keyRef.current = onKey;
    selRef.current = sel;
  });
  useEffect(() => {
    if (keysOff) return;
    const dn = (e: KeyboardEvent) => keyRef.current(e, true);
    const up = (e: KeyboardEvent) => keyRef.current(e, false);
    const keys = held.current;
    const blur = () => keys.clear();
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      keys.clear();
    };
  }, [keysOff]);
  // Esc closes the card before the pause menu sees it
  useEffect(() => {
    if (keysOff) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !selRef.current) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      setSel(null);
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [keysOff]);

  // ------------------------------------------------------------ legend
  const toggle = (k: Layer) => {
    const next = { ...layers, [k]: layers[k] === false };
    setLayers(next);
    try {
      localStorage.setItem(LAYERS_KEY, JSON.stringify(next));
    } catch {
      // private window: the toggles last until the menu closes
    }
  };
  const choose = (bl: Blip) => {
    setSel(bl.id);
    flyTo(bl.x, bl.z, world ? Math.max(cam.current.tz, 3) : undefined);
  };
  const rows: { k: Layer; kind?: Kind; line?: string; items: Blip[] }[] = [
    ...(world ? [{ k: "stops" as Layer, kind: "stop" as Kind, items: all.filter((x) => x.kind === "stop") }] : []),
    ...(s?.walks?.length ? [{ k: "walks" as Layer, kind: "walk" as Kind, items: all.filter((x) => x.kind === "walk") }] : []),
    { k: "places", kind: "place", items: all.filter((x) => x.kind === "place") },
    ...(s?.home ? [{ k: "home" as Layer, kind: "home" as Kind, items: all.filter((x) => x.kind === "home") }] : []),
    ...(s?.forges?.length ? [{ k: "forges" as Layer, kind: "forge" as Kind, items: all.filter((x) => x.kind === "forge") }] : []),
    ...(s?.jobs ? [{ k: "jobs" as Layer, kind: "job" as Kind, items: all.filter((x) => x.kind === "job") }] : []),
    ...(s?.story ? [{ k: "story" as Layer, kind: "story" as Kind, items: all.filter((x) => x.kind === "story") }] : []),
    ...(mapExits(s).length ? [{ k: "gates" as Layer, kind: "gate" as Kind, items: all.filter((x) => x.kind === "gate") }] : []),
    ...(onPin ? [{ k: "pins" as Layer, kind: "pin" as Kind, items: all.filter((x) => x.kind === "pin") }] : []),
    ...(world
      ? [
          { k: "route" as Layer, line: COLOR.dest, items: [] },
          { k: "roads" as Layer, line: "#f1e4c2", items: [] },
          { k: "regions" as Layer, line: "", items: [] },
        ]
      : [{ k: "hide" as Layer, line: "#6f8a3a", items: [] }]),
  ];

  // ------------------------------------------------------------ the card for what is picked
  const picked = all.find((x) => x.id === sel) ?? null;
  const away = picked && s ? Math.hypot(picked.x - s.player.x, picked.z - s.player.z) : 0;
  const km = s?.route ? s.route.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - s.route![i - 1].x, p.z - s.route![i - 1].z) : 0), 0) / 1000 : 0;
  const stopWhy = (st: Stop) => (s?.travelBlock ? t(s.travelBlock) : st.ok ? null : Math.hypot(st.x - (s?.player.x ?? 0), st.z - (s?.player.z ?? 0)) <= TRAVEL.near ? t("map.travel.here") : t("map.travel.poor"));
  const kindName = (k: Kind) => (k === "obj" ? (def.objective.kind === "steal" ? t("map.legend.item") : t("map.legend.target")) : k === "exit" ? t("map.legend.escape") : t(`map.kind.${k}`));

  // how to be taken to the marker from where the player is: on foot, on a horse or in a sampan, or already on the way
  const m = s?.mount;
  const go = !m ? "map.dest.ride" : m.kind === "boat" ? (m.auto ? "map.dest.paddling" : "map.dest.paddleNow") : m.auto ? "map.dest.riding" : "map.dest.rideNow";
  const activeWalk = s?.walk;
  let guidance = "";
  if (pinMode) guidance = t("map.pin.hint");
  else if (activeWalk) guidance = s?.route ? t("map.walk.distance", { d: metres(km * 1000) }) : t("map.walk.noRoad");
  else if (world && s?.dest) guidance = s.route ? `${t("map.dest.route", { km: km.toFixed(1) })} · ${buttons.name(t(go))}` : t("map.dest.noWay");
  else if (world) guidance = padOn ? t("map.dest.hintPad", { a: buttons.button(PB.pick) }) : t("map.dest.hint");
  const status = [
    activeWalk ? t("map.walk.next", { name: t(`map.walk.stop.${activeWalk.walk.stops[activeWalk.next].name}`), n: activeWalk.next + 1, total: activeWalk.walk.stops.length }) : "",
    guidance,
    padOn ? t("map.pad.zoom", { lt: buttons.button(PB.zoomOut), rt: buttons.button(PB.zoomIn) }) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      ref={frame}
      className={`peta full peta-canvas${pinMode ? " pinning" : ""}${hover ? " over" : ""}${padOn ? " pad" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest(".peta-ui")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const p = local(e);
        ptrs.current.set(e.pointerId, p);
        const c = cam.current;
        c.vx = c.vy = 0;
        c.fly = null;
        track.current = { t: performance.now(), vx: 0, vy: 0 };
        down.current = ptrs.current.size === 1 ? { ...p, moved: false, right: e.button === 2, t: performance.now() } : null;
        if (ptrs.current.size === 2) {
          const [a, q] = [...ptrs.current.values()];
          pinch.current = Math.hypot(a.x - q.x, a.y - q.y);
        }
      }}
      onPointerMove={(e) => {
        const p = local(e);
        const was = ptrs.current.get(e.pointerId);
        if (!was) {
          // hovering (a mouse): which mark is under it
          if (e.pointerType !== "mouse") return;
          const bl = (e.target as HTMLElement).closest(".peta-ui") ? null : pick(p.x, p.y);
          if ((bl?.id ?? null) !== (hover?.id ?? null)) {
            setHover(bl ? { id: bl.id, ...toScreen(bl.x, bl.z) } : null);
          }
          return;
        }
        ptrs.current.set(e.pointerId, p);
        const c = cam.current;
        if (down.current && Math.hypot(p.x - down.current.x, p.y - down.current.y) > 6) {
          if (!down.current.moved && hover) setHover(null);
          down.current.moved = true;
        }
        if (ptrs.current.size >= 2) {
          const [a, q] = [...ptrs.current.values()];
          const d = Math.hypot(a.x - q.x, a.y - q.y);
          if (pinch.current > 0 && d > 0) {
            const mx = (a.x + q.x) / 2 - view.current.w / 2;
            const my = (a.y + q.y) / 2 - view.current.h / 2;
            const k0 = kOf(c.z);
            const nz = clamp(c.z * (d / pinch.current), MIN, MAX);
            c.x += mx / k0 - mx / kOf(nz);
            c.y += my / k0 - my / kOf(nz);
            c.z = c.tz = nz;
            dirty.current = true;
          }
          pinch.current = d;
          return;
        }
        if (!down.current?.moved) return;
        const k = kOf(c.z);
        const dx = p.x - was.x;
        const dy = p.y - was.y;
        c.x -= dx / k;
        c.y -= dy / k;
        // the drag's speed, smoothed, for the glide after
        const now = performance.now();
        const dtm = Math.max(1, now - track.current.t) / 1000;
        track.current = { t: now, vx: track.current.vx * 0.6 + (-dx / k / dtm) * 0.4, vy: track.current.vy * 0.6 + (-dy / k / dtm) * 0.4 };
        dirty.current = true;
      }}
      onPointerUp={(e) => {
        ptrs.current.delete(e.pointerId);
        pinch.current = 0;
        const d = down.current;
        down.current = null;
        if (!d) return;
        const c = cam.current;
        if (d.moved) {
          // let it glide, unless the pointer stood still before letting go
          if (performance.now() - track.current.t < 80) {
            c.vx = track.current.vx;
            c.vy = track.current.vy;
          }
          return;
        }
        const p = local(e);
        mapClick(p.x, p.y, d.right, touch ? 10 : 6);
      }}
      onPointerCancel={(e) => {
        ptrs.current.delete(e.pointerId);
        pinch.current = 0;
        down.current = null;
      }}
      onPointerLeave={() => hover && !ptrs.current.size && setHover(null)}
    >
      <canvas ref={canvas} className="peta-cv" aria-label={t("map.aria", { name: def.name })} role="img" />
      {/* a controller's cursor, moved by the frame loop (padStep), over everything on the map */}
      <div ref={cursorEl} className="peta-cursor" hidden={!padOn} aria-hidden="true" />

      {hover && hover.id !== sel && (
        <div className="peta-tip" style={{ left: hover.x, top: hover.y }} aria-hidden="true">
          {all.find((x) => x.id === hover.id)?.name}
        </div>
      )}

      <div className="peta-ui peta-zoom" role="group" aria-label={t("map.zoom.group")}>
        <button type="button" aria-label={t("map.zoom.in")} onClick={() => zoomAbout(cam.current.tz * 1.6)}>
          +
        </button>
        <button type="button" aria-label={t("map.zoom.out")} onClick={() => zoomAbout(cam.current.tz / 1.6)}>
          &minus;
        </button>
        <button type="button" aria-label={t("map.zoom.fitAria")} onClick={() => ((cam.current.fly = { x: box.x + box.w / 2, y: box.y + box.h / 2 }), zoomAbout(MIN))}>
          {t("map.zoom.fit")}
        </button>
      </div>

      <aside className={`peta-ui peta-legend${legend ? "" : " shut"}`} aria-label={t("map.legend")}>
        <button type="button" className="pl-head" aria-expanded={legend} onClick={() => setLegend(!legend)}>
          <span>{t("map.legend")}</span>
          {keyed && <kbd>L</kbd>}
          {padOn && <kbd>{buttons.button(PB.legend)}</kbd>}
        </button>
        {legend && (
          <ul>
            {rows.map((r) => {
              const lit = on(r.k);
              const many = r.items.length > 0;
              return (
                <li key={r.k} className={lit ? "" : "off"}>
                  <div className="pl-row">
                    <button type="button" className="pl-eye" aria-pressed={lit} onClick={() => toggle(r.k)} title={t(`map.layer.${r.k}`)}>
                      {r.kind ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ color: COLOR[r.kind] }}>
                          <circle cx="12" cy="12" r="11" className="pl-disc" />
                          <path d={GLYPH[r.kind]} transform="translate(12 12) scale(.62) translate(-12 -12)" className={r.kind === "pin" ? "fill" : ""} />
                        </svg>
                      ) : (
                        <i className="pl-line" style={{ background: r.line || undefined }} />
                      )}
                      <span>{t(`map.layer.${r.k}`)}</span>
                    </button>
                    {many && (
                      <button type="button" className={`pl-more${open === r.k ? " on" : ""}`} aria-expanded={open === r.k} onClick={() => setOpen(open === r.k ? null : r.k)}>
                        {r.items.length}
                      </button>
                    )}
                  </div>
                  {open === r.k && many && (
                    <ol>
                      {r.items.map((it) => (
                        <li key={it.id}>
                          <button type="button" className={it.id === sel ? "on" : ""} onClick={() => choose(it)}>
                            {it.name}
                            {it.stop && <span className="dim small"> · {t("map.travel.cost", { n: it.stop.fare, h: Math.max(1, Math.round(it.stop.hours)) })}</span>}
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      {picked && (
        <section className="peta-ui peta-card" style={{ borderColor: blipColor(picked) }} aria-live="polite">
          <header>
            <span className="pc-kind" style={{ color: blipColor(picked) }}>
              {kindName(picked.kind)}
            </span>
            <button type="button" className="pc-x" aria-label={t("map.card.close")} onClick={() => setSel(null)}>
              &times;
            </button>
          </header>
          <h3>{picked.name}</h3>
          {picked.text && <p className="pc-text">{picked.text}</p>}
          {picked.walk && (
            <>
              <p className="small dim">{t("map.walk.onFoot")}</p>
              <ol className="small">
                {picked.walk.stops.map((stop, i) => (
                  <li key={stop.name} aria-current={activeWalk?.walk.id === picked.walk?.id && activeWalk?.next === i ? "step" : undefined}>
                    {t(`map.walk.stop.${stop.name}`)}
                  </li>
                ))}
              </ol>
            </>
          )}
          {s && <p className="small dim">{t("map.card.away", { d: metres(away) })}{picked.stop && <> · {t("map.travel.cost", { n: picked.stop.fare, h: Math.max(1, Math.round(picked.stop.hours)) })}</>}</p>}
          {picked.stop && onTravel && !stopWhy(picked.stop) && <p className="small dim">{t("map.travel.hint")}</p>}
          <div className="pc-acts">
            {picked.stop && onTravel && (
              <button type="button" className="btn sm" disabled={!!stopWhy(picked.stop)} title={stopWhy(picked.stop) ?? undefined} onClick={() => onTravel(picked.stop!.id)}>
                {t("map.travel.go")}
              </button>
            )}
            {picked.walk && onWalk && activeWalk?.walk.id !== picked.walk.id && (
              <button type="button" className="btn sm" onClick={() => { if (picked.walk) onWalk(picked.walk.id); setSel(null); }}>
                {t("map.walk.follow")}
              </button>
            )}
            {onPick && picked.kind !== "dest" && !picked.walk && (
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  onPick(picked.x, picked.z);
                  setSel(null);
                }}
              >
                {t("map.act.dest")}
              </button>
            )}
            {onPick && picked.kind === "dest" && (
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  onPick(null);
                  setSel(null);
                }}
              >
                {t(activeWalk ? "map.walk.stop" : "map.dest.clear")}
              </button>
            )}
            {onPin && picked.kind === "pin" && (
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  onPin(picked.x, picked.z, 1);
                  setSel(null);
                }}
              >
                {t("map.card.unpin")}
              </button>
            )}
          </div>
          {picked.stop && stopWhy(picked.stop) && <p className="small dim">{stopWhy(picked.stop)}</p>}
        </section>
      )}

      <div className="peta-ui peta-keys">
        {status && <p className="peta-status">{status}</p>}
        {!!s?.walks?.length && (
          <button type="button" aria-expanded={legend && open === "walks"} onClick={() => { setLegend(true); setOpen(legend && open === "walks" ? null : "walks"); }}>
            {t("map.layer.walks")}
          </button>
        )}
        <button type="button" onClick={recentre} disabled={!s}>
          {t("map.act.recentre")} {keyed && <kbd>C</kbd>}
          {padOn && <kbd>{buttons.button(PB.home)}</kbd>}
        </button>
        {onPin && (
          <button type="button" className={pinMode ? "on" : ""} onClick={() => setPinMode(!pinMode)}>
            {t("map.act.pin")} {keyed && <kbd>{t("map.key.rclick")}</kbd>}
            {padOn && <kbd>{buttons.button(PB.pin)}</kbd>}
          </button>
        )}
        {onPick && s?.dest && (
          <button type="button" onClick={() => onPick(null)}>
            {t(activeWalk ? "map.walk.stop" : "map.dest.clear")}
          </button>
        )}
        {onHome && (
          <button type="button" onClick={onHome}>
            {t("map.act.menu")} {!touch && <kbd>{keyed ? "Esc" : buttons.button(1)}</kbd>}
          </button>
        )}
      </div>
    </div>
  );
}
