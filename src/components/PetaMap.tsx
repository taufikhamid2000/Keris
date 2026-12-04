"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MapState } from "@/game/engine";
import { PLACES, placeCentre, placeOnLevel } from "@/game/kitab";
import type { LevelDef } from "@/game/levels";
import { REGIONS } from "@/game/melaka";
import { planToGame } from "@/game/roads";
import { MapView, type MapLayer } from "./PauseMenu";
import { gateText, mapExits } from "./MapSide";
import { DEFAULT_LANG, type Lang } from "@/game/i18n";
import { useT } from "./useT";
import { useButtons } from "./useInput";

const MIN = 1;
/** zoom limits: a district map, and the 8 km open map */
const MAX_DISTRICT = 6;
const MAX_WORLD = 40;
/** the open map opens (and recentres) this far in on the player: about 1.6 km across */
const NEAR_WORLD = 5;
const NEAR_DISTRICT = 2.5;
/** region names: the big ones until this zoom, the small ones from that one */
const BIG_UNTIL = 9;
const SMALL_FROM = 2.2;
/** a tap this many pixels from a pin or the marker picks it */
const PICK_PX = 16;
/** the open map draws a close-up from this zoom: the view and a third again round it, once it has been still this long */
const DETAIL_FROM = 2.5;
const DETAIL_MARGIN = 1.35;
const DETAIL_WAIT = 160;
const DETAIL_MAX_PX = 3200;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const LAYERS_KEY = "keris.mapLayers";
const ICON: Record<MapLayer, string> = {
  regions: "M4 18 L9 5 L14 18 M6 13 H12 M15 18 V10 H20",
  places: "M4 5 Q8 3 12 5 Q16 3 20 5 V19 Q16 17 12 19 Q8 17 4 19 Z M12 5 V19",
  roads: "M8 3 L5 21 M16 3 L19 21 M12 4 V7 M12 10 V13 M12 16 V19",
  route: "M5 19 C5 12 12 14 12 9 C12 5 17 5 19 5 M17 3 L19 5 L17 7",
  pins: "M12 21 C7 15 6 12 6 9 A6 6 0 0 1 18 9 C18 12 17 15 12 21 Z M12 7 A2 2 0 1 0 12.01 7",
  gates: "M5 20 V10 L12 4 L19 10 V20 M9 20 V13 H15 V20",
  hide: "M4 18 C4 12 8 10 12 10 C16 10 20 12 20 18 Z M8 10 C8 7 10 5 12 5 C14 5 16 7 16 10",
};

function readLayers(): Partial<Record<MapLayer, boolean>> {
  try {
    return JSON.parse(localStorage.getItem(LAYERS_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/**
 * The pause menu's full-screen map: opens on the player (the open map zoomed in, a district whole), wheel and pinch
 * zoom, drag to pan, C to recentre. On the open map a click sets the destination (route.ts plans the way) and a
 * right-click drops or lifts a plain pin. A rail of layer toggles down the left, the actions bottom right.
 */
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
  /** the open map: paint a close-up of a screen box at w x h pixels (World.mapDetail) */
  detail?: (sx0: number, sy0: number, sx1: number, sy1: number, w: number, h: number, done: (url: string | null) => void) => void;
}) {
  const world = !!def.world;
  const MAX = world ? MAX_WORLD : MAX_DISTRICT;
  const t = useT(lang);
  const buttons = useButtons(lang);
  const keyed = buttons.device === "keys";
  const frame = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number; moved: boolean; right: boolean } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(() => (world && s ? NEAR_WORLD : MIN));
  const [centre, setCentre] = useState<{ x: number; y: number } | null>(() => (world && s ? { x: -s.player.x, y: -s.player.z } : null));
  const [pinMode, setPinMode] = useState(false);
  const [layers, setLayers] = useState<Partial<Record<MapLayer, boolean>>>(readLayers);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef(0);
  const live = useRef({ wheel: (e: WheelEvent) => void e, key: (e: KeyboardEvent) => void e });

  const b = def.bounds;
  const pad = 6;
  const vx = -b.maxX - pad;
  const vy = -b.maxZ - pad;
  const vw = b.maxX - b.minX + pad * 2;
  const vh = b.maxZ - b.minZ + pad * 2;
  const mid = { x: vx + vw / 2, y: vy + vh / 2 };

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const c = zoom <= MIN ? mid : (centre ?? mid);
  // the window keeps the map's shape at zoom 1 and is letterboxed by the svg; past that it fills the frame
  const w = vw / zoom;
  const h = vh / zoom;
  const upp = size.w > 0 && size.h > 0 ? Math.max(w / size.w, h / size.h) : Math.max(vw, vh) / 600;
  const cx = clamp(c.x, vx, vx + vw);
  const cy = clamp(c.y, vy, vy + vh);

  // the close-up: kept while it still covers the view at least as sharp as the screen, else asked for again
  const [close, setClose] = useState<{ url: string; x: number; y: number; w: number; h: number; upp: number } | null>(null);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);
  useEffect(() => () => {
    if (closeRef.current) URL.revokeObjectURL(closeRef.current.url);
  }, []);
  useEffect(() => {
    if (!world || !detail || zoom < DETAIL_FROM || !size.w || !size.h) return;
    const sw = size.w * upp;
    const sh = size.h * upp;
    const have = closeRef.current;
    if (have && have.upp <= upp * 1.15 && have.x <= cx - sw / 2 && have.y <= cy - sh / 2 && have.x + have.w >= cx + sw / 2 && have.y + have.h >= cy + sh / 2) return;
    const q = Math.min(1.5, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
    const pw = Math.min(DETAIL_MAX_PX, Math.round(size.w * DETAIL_MARGIN * q));
    const ph = Math.min(DETAIL_MAX_PX, Math.round(size.h * DETAIL_MARGIN * q));
    const box = { x: cx - (sw * DETAIL_MARGIN) / 2, y: cy - (sh * DETAIL_MARGIN) / 2, w: sw * DETAIL_MARGIN, h: sh * DETAIL_MARGIN };
    let on = true;
    const id = setTimeout(
      () =>
        detail(box.x, box.y, box.x + box.w, box.y + box.h, pw, ph, (url) => {
          if (!url) return;
          if (!on) return URL.revokeObjectURL(url);
          setClose((old) => {
            if (old) URL.revokeObjectURL(old.url);
            return { url, ...box, upp: box.w / pw };
          });
        }),
      DETAIL_WAIT,
    );
    return () => {
      on = false;
      clearTimeout(id);
    };
  }, [world, detail, zoom, size.w, size.h, upp, cx, cy]);

  const zoomTo = (z: number) => {
    const nz = clamp(z, MIN, MAX);
    setZoom(nz);
    if (nz === MIN) setCentre(null);
    else setCentre({ x: cx, y: cy });
  };
  const recentre = () => {
    if (!s) return;
    setZoom(Math.max(zoom, world ? NEAR_WORLD : NEAR_DISTRICT));
    setCentre({ x: -s.player.x, y: -s.player.z });
  };
  const toggle = (k: MapLayer) => {
    const next = { ...layers, [k]: layers[k] === false };
    setLayers(next);
    try {
      localStorage.setItem(LAYERS_KEY, JSON.stringify(next));
    } catch {
      // private window: the toggles last until the menu closes
    }
  };

  // the wheel zooms about the cursor (the map point under it stays put); handlers are refreshed after every render
  useEffect(() => {
    live.current.wheel = (e: WheelEvent) => {
      const el = frame.current;
      const nz = clamp(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2), MIN, MAX);
      if (!el || nz === zoom) return;
      const r = el.getBoundingClientRect();
      const ox = e.clientX - r.left - r.width / 2;
      const oy = e.clientY - r.top - r.height / 2;
      const nupp = (upp * zoom) / nz;
      setZoom(nz);
      if (nz === MIN) setCentre(null);
      else setCentre({ x: cx + ox * upp - ox * nupp, y: cy + oy * upp - oy * nupp });
    };
    live.current.key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "KeyC") recentre();
      else if (e.key === "+" || e.key === "=") zoomTo(zoom * 1.5);
      else if (e.key === "-") zoomTo(zoom / 1.5);
    };
  });

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const on = (e: WheelEvent) => {
      e.preventDefault();
      live.current.wheel(e);
    };
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, []);

  useEffect(() => {
    if (keysOff) return;
    const on = (e: KeyboardEvent) => live.current.key(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [keysOff]);

  const dist = () => {
    const [p, q] = [...ptrs.current.values()];
    return Math.hypot(p.x - q.x, p.y - q.y);
  };

  const labels = useMemo(() => {
    const out: { text: string; x: number; z: number }[] = [];
    for (const p of PLACES) {
      if (!visited.includes(p.id) || !placeOnLevel(p, def.id) || (world && p.level !== def.id)) continue;
      const at = placeCentre(p, b);
      if (at) out.push({ text: p.title, ...at });
    }
    return out;
  }, [visited, b, def.id, world]);

  const regions = useMemo(
    () =>
      world
        ? REGIONS.filter((r) => (r.big ? zoom < BIG_UNTIL : zoom >= SMALL_FROM)).map((r) => ({
            text: r.name[lang === "en" ? 1 : 0],
            big: !!r.big,
            water: !!r.water,
            ...planToGame(r.u, r.v),
          }))
        : [],
    [world, zoom, lang],
  );

  const exits = mapExits(s);
  const gates = exits.map((e) => ({ id: e.id, x: e.x, z: e.z, text: gateText(e, known, lang) }));
  const rail: MapLayer[] = world ? ["regions", "places", "roads", "route", "pins"] : ["places", ...(exits.length ? (["gates"] as const) : []), "hide", "pins"];
  const km = s?.route ? s.route.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - s.route![i - 1].x, p.z - s.route![i - 1].z) : 0), 0) / 1000 : 0;
  const status = pinMode
    ? t("map.pin.hint")
    : world && s?.dest
      ? s.route
        ? buttons.name(t("map.dest.km", { km: km.toFixed(1) }))
        : t("map.dest.noWay")
      : world
        ? t("map.dest.hint")
        : "";
  const click = touch ? t("map.key.tap") : keyed ? t("map.key.click") : buttons.button(0);

  return (
    <div
      ref={frame}
      className={`peta full${zoom > 1 ? " zoomed" : ""}${pinMode ? " pinning" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest(".peta-ui")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        down.current = ptrs.current.size === 1 ? { x: e.clientX, y: e.clientY, moved: false, right: e.button === 2 } : null;
        if (ptrs.current.size === 2) pinch.current = dist();
      }}
      onPointerMove={(e) => {
        const p = ptrs.current.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (down.current && Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 6) down.current.moved = true;
        ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (ptrs.current.size >= 2) {
          const d = dist();
          if (pinch.current > 0 && d > 0) zoomTo(zoom * (d / pinch.current));
          pinch.current = d;
        } else if (zoom > 1) {
          setCentre({ x: clamp(cx - dx * upp, vx, vx + vw), y: clamp(cy - dy * upp, vy, vy + vh) });
        }
      }}
      onPointerUp={(e) => {
        ptrs.current.delete(e.pointerId);
        pinch.current = 0;
        const d = down.current;
        down.current = null;
        if (!d || d.moved || !frame.current) return;
        // a tap: the map point under it (the svg is centred on cx, cy at upp map units a pixel), in game x, z
        const r = frame.current.getBoundingClientRect();
        const x = -(cx + (e.clientX - r.left - r.width / 2) * upp);
        const z = -(cy + (e.clientY - r.top - r.height / 2) * upp);
        const near = PICK_PX * upp;
        if ((d.right || pinMode) && onPin) {
          onPin(x, z, near);
          setPinMode(false);
        } else if (onPick) {
          // a tap on the marker lifts it
          if (s?.dest && Math.hypot(s.dest.x - x, s.dest.z - z) < near) onPick(null);
          else onPick(x, z);
        }
      }}
      onPointerCancel={(e) => {
        ptrs.current.delete(e.pointerId);
        pinch.current = 0;
      }}
    >
      <MapView
        def={def}
        s={s}
        view={{ x: cx - w / 2, y: cy - h / 2, w, h }}
        unit={upp}
        labels={labels}
        regions={regions}
        gates={gates}
        show={layers}
        detail={zoom >= DETAIL_FROM ? close : null}
        lang={lang}
      />

      <div className="peta-ui peta-rail" role="group" aria-label={t("map.layers")}>
        {rail.map((k) => (
          <button key={k} type="button" className={layers[k] === false ? "off" : ""} aria-pressed={layers[k] !== false} title={t(`map.layer.${k}`)} onClick={() => toggle(k)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={ICON[k]} />
            </svg>
            <span>{t(`map.layer.${k}`)}</span>
          </button>
        ))}
      </div>

      <div className="peta-ui peta-zoom" role="group" aria-label={t("map.zoom.group")}>
        <button type="button" aria-label={t("map.zoom.in")} disabled={zoom >= MAX} onClick={() => zoomTo(zoom * 1.5)}>
          +
        </button>
        <button type="button" aria-label={t("map.zoom.out")} disabled={zoom <= MIN} onClick={() => zoomTo(zoom / 1.5)}>
          &minus;
        </button>
        <button type="button" aria-label={t("map.zoom.fitAria")} disabled={zoom === MIN} onClick={() => zoomTo(MIN)}>
          {t("map.zoom.fit")}
        </button>
      </div>

      <div className="peta-ui peta-keys">
        {status && <p className="peta-status">{status}</p>}
        <button type="button" onClick={recentre} disabled={!s}>
          {t("map.act.recentre")} {keyed && <kbd>C</kbd>}
        </button>
        {onPin && (
          <button type="button" className={pinMode ? "on" : ""} onClick={() => setPinMode(!pinMode)}>
            {t("map.act.pin")} {keyed && <kbd>{t("map.key.rclick")}</kbd>}
          </button>
        )}
        {onPick && (
          <span className="peta-key">
            {s?.dest ? t("map.act.destMove") : t("map.act.dest")} <kbd>{click}</kbd>
          </span>
        )}
        {onPick && s?.dest && (
          <button type="button" onClick={() => onPick(null)}>
            {t("map.dest.clear")}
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
