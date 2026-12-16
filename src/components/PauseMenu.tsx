"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { MapState } from "@/game/engine";
import { AMULETS, amuletById, amuletDesc, amuletForLevel } from "@/game/amulets";
import { missionText, type LevelDef, type Rect } from "@/game/levels";
import { toolName } from "@/game/tools";
import { formatTime } from "@/game/save";
import { DEFAULT_LANG, type Lang } from "@/game/i18n";
import type { OutfitId } from "@/game/outfit";
import { useT } from "./useT";
import { useButtons } from "./useInput";
import { TideNote } from "./Tide";
import PetaMap from "./PetaMap";
import KerisEmblem from "./KerisEmblem";
import { MapObjectives } from "./MapSide";
import { MODELS_URL } from "@/game/models";
import { MAP_ROADS } from "@/game/roads";
import type { WalkId } from "@/game/worldWalks";

/** the open map's roads as screen polylines (game x, z flipped), worked out once */
const ROAD_LINES = MAP_ROADS.map((d) =>
  d
    .map((p) => `${-p.x},${-p.z}`)
    .join(" "),
);

/** the map opens first, as the pause screen itself; the mission brief next to it */
export const PAUSE_TABS = [{ id: "peta" }, { id: "hikayat" }, { id: "kelengkapan" }, { id: "ilmu" }, { id: "kitab" }] as const;

/** what the map's left rail turns on and off */
export type MapLayer = "regions" | "places" | "roads" | "route" | "pins" | "gates" | "hide";

// The map looks down with north (+z, inland) up; facing +z, +x is on the left, so screen x is -x.
const sx = (x: number) => -x;
const sy = (z: number) => -z;
const box = (r: Rect, key: string | number, cls: string) => (
  <rect key={key} className={cls} x={sx(r.x + r.w / 2)} y={sy(r.z + r.d / 2)} width={r.w} height={r.d} />
);

/** Unexplored ground under a dark veil; explored squares are cut out of it with soft edges. */
function Fog({ f, vx, vy, vw, vh }: { f: MapState["fog"]; vx: number; vy: number; vw: number; vh: number }) {
  const holes: ReactNode[] = [];
  for (let z = 0; z < f.rows; z++)
    for (let x = 0; x < f.cols; x++) {
      if (!f.seen[z * f.cols + x]) continue;
      const x0 = f.minX + x * f.cell;
      const z0 = f.minZ + z * f.cell;
      // world box [x0, x0+cell] x [z0, z0+cell] on screen (x and z flip), a hair wider so squares meet
      holes.push(<rect key={z * f.cols + x} x={sx(x0 + f.cell) - 0.2} y={sy(z0 + f.cell) - 0.2} width={f.cell + 0.4} height={f.cell + 0.4} />);
    }
  return (
    <>
      <defs>
        <filter id="fog-soft" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation={f.cell * 0.6} />
        </filter>
        <mask id="fog-mask" maskUnits="userSpaceOnUse" x={vx} y={vy} width={vw} height={vh}>
          <rect x={vx} y={vy} width={vw} height={vh} fill="#fff" />
          <g fill="#000" filter="url(#fog-soft)">{holes}</g>
        </mask>
      </defs>
      <rect className="m-fog" x={vx} y={vy} width={vw} height={vh} mask="url(#fog-mask)" />
    </>
  );
}

/** The level map; `children` are drawn on top in the same coordinates (screen x = -world x, y = -world z). */
export function MapView({
  def,
  s,
  children,
  view,
  labels,
  labelSize,
  gates,
  regions,
  unit,
  show,
  detail,
  lang = DEFAULT_LANG,
}: {
  def: LevelDef;
  s: MapState | null;
  children?: ReactNode;
  /** the open map zoomed in: a sharper picture of the box it covers, in map units */
  detail?: { url: string; x: number; y: number; w: number; h: number } | null;
  /** optional zoomed window in map units (default: the whole map) */
  view?: { x: number; y: number; w: number; h: number };
  /** place names, in world coordinates, drawn over the map */
  labels?: { text: string; x: number; z: number }[];
  /** label font size in map units */
  labelSize?: number;
  /** gates to other maps, in world coordinates, with their label text */
  gates?: { id: string; x: number; z: number; text: string }[];
  /** the open map's region names, in world coordinates */
  regions?: { text: string; x: number; z: number; big: boolean; water: boolean }[];
  /** map units a screen pixel: markers, lines and names then keep one size on screen at any zoom */
  unit?: number;
  /** layers the map's rail turned off (false) */
  show?: Partial<Record<MapLayer, boolean>>;
  lang?: Lang;
}) {
  const t = useT(lang);
  const b = def.bounds;
  const pad = 6;
  const vx = sx(b.maxX) - pad;
  const vy = sy(b.maxZ) - pad;
  const vw = b.maxX - b.minX + pad * 2;
  const vh = b.maxZ - b.minZ + pad * 2;
  const pal = def.palisade;
  const mark = unit ? unit * 9 : Math.max(vw, vh) / 60;
  const fs = labelSize ?? (unit ? unit * 12 : mark * 1.1);
  const on = (k: MapLayer) => show?.[k] !== false;
  const vb = view ?? { x: vx, y: vy, w: vw, h: vh };
  const routePts = s?.route?.map((p) => `${sx(p.x)},${sy(p.z)}`).join(" ");
  return (
    <svg className="map" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={t("map.aria", { name: missionText(lang, def, "name") ?? def.name })}>
      <rect className="m-land" x={vx} y={vy} width={vw} height={vh} />
      {def.world && (
        <>
          {/* the flat map World.mapImage draws (the terrain texture until it can): column 0 west (screen left), row 0 north (top), 8 km square */}
          <image href={s?.mapImage ?? `${MODELS_URL}/world/terrain_albedo.png`} x={-4000} y={-4000} width={8000} height={8000} preserveAspectRatio="none" />
          {detail && <image href={detail.url} x={detail.x} y={detail.y} width={detail.w} height={detail.h} preserveAspectRatio="none" />}
          {on("roads") && (
            <>
              {ROAD_LINES.map((pts, i) => (
                <polyline key={`e${i}`} className="m-road-edge" points={pts} strokeWidth={mark * 0.6} />
              ))}
              {ROAD_LINES.map((pts, i) => (
                <polyline key={i} className="m-road" points={pts} strokeWidth={mark * 0.32} />
              ))}
            </>
          )}
        </>
      )}
      {def.forestFloor?.map((r, i) => box(r, i, "m-forest"))}
      {def.clearings?.map((c, i) => <circle key={i} className="m-clear" cx={sx(c.x)} cy={sy(c.z)} r={c.r} />)}
      <rect className="m-sea" x={vx} y={sy(def.shoreZ)} width={vw} height={Math.max(0, vy + vh - sy(def.shoreZ))} />
      {def.water.map((r, i) => box(r, i, "m-water"))}
      {def.trails?.map((t, i) => <polyline key={i} className="m-trail" points={t.map((p) => `${sx(p.x)},${sy(p.z)}`).join(" ")} />)}
      {def.cliffs?.map((r, i) => box(r, i, "m-cliff"))}
      {def.decks.map((r, i) => box(r, i, "m-deck"))}
      {box(def.jetty, "jetty", "m-deck")}
      {def.steps.map((r, i) => box(r, i, "m-deck"))}
      {def.stalls.map((r, i) => box(r, i, "m-stall"))}
      {def.houses.map((h, i) => box(h, i, "m-house"))}
      {def.towers.map((t, i) => <rect key={i} className="m-house" x={sx(t.x) - 1.5} y={sy(t.z) - 1.5} width={3} height={3} />)}
      {def.prahus.map((p, i) => <ellipse key={i} className="m-boat" cx={sx(p.x)} cy={sy(p.z)} rx={1.4 * (p.scale ?? 1)} ry={1.4 * (p.scale ?? 1)} />)}
      {def.ships.map((p, i) => <circle key={i} className="m-boat" cx={sx(p.x)} cy={sy(p.z)} r={4} />)}
      {on("hide") && [...def.hay, ...def.bushes].map((h, i) => <circle key={i} className="m-hide" cx={sx(h.x)} cy={sy(h.z)} r={0.9} />)}
      <rect className="m-wall" x={sx(pal.maxX)} y={sy(pal.maxZ)} width={pal.maxX - pal.minX} height={pal.maxZ - pal.minZ} />
      {def.fences?.map((f, i) => <line key={i} className="m-fence" x1={sx(f.minX)} x2={sx(f.maxX)} y1={sy(f.z)} y2={sy(f.z)} />)}
      {s && s.fog.cols > 0 && !def.world && <Fog f={s.fog} vx={vx} vy={vy} vw={vw} vh={vh} />}
      {regions?.map((r) => (
        <text key={r.text} className={`m-region${r.big ? " big" : ""}${r.water ? " water" : ""}`} x={sx(r.x)} y={sy(r.z)} fontSize={(r.big ? 30 : 15) * (unit ?? 1)} textAnchor="middle" dominantBaseline="middle">
          {r.text}
        </text>
      ))}
      {on("route") && routePts && (
        <>
          <polyline className="m-route-edge" points={routePts} strokeWidth={mark * 0.8} />
          <polyline className="m-route" points={routePts} strokeWidth={mark * 0.45} style={s?.walk ? { stroke: s.walk.walk.color } : undefined} />
        </>
      )}
      {on("pins") &&
        s?.pins?.map((p, i) => (
          <g key={i} transform={`translate(${sx(p.x)} ${sy(p.z)})`}>
            <path className="m-pin" d={`M0 0 L${-mark * 0.6} ${-mark * 1.2} A${mark * 0.6} ${mark * 0.6} 0 1 1 ${mark * 0.6} ${-mark * 1.2} Z`} strokeWidth={mark * 0.12} />
            <circle className="m-pin-dot" cy={-mark * 1.45} r={mark * 0.22} />
          </g>
        ))}
      {s?.home && (
        <g transform={`translate(${sx(s.home.x)} ${sy(s.home.z)})`}>
          <path className="m-home" d={`M${-mark * 0.7} 0 L0 ${-mark * 0.75} L${mark * 0.7} 0 L${mark * 0.5} 0 L${mark * 0.5} ${mark * 0.6} L${-mark * 0.5} ${mark * 0.6} L${-mark * 0.5} 0 Z`} strokeWidth={mark * 0.12} />
        </g>
      )}
      {/* the next story mission's teller: a round red mark, where a job's is a diamond */}
      {s?.story && (
        <g transform={`translate(${sx(s.story.x)} ${sy(s.story.z)})`}>
          <circle r={mark * 0.85} fill="#ff5d78" stroke="#1a1220" strokeWidth={mark * 0.16} />
          <circle r={mark * 0.32} fill="#fff6e0" />
        </g>
      )}
      {s?.dest && (
        <g transform={`translate(${sx(s.dest.x)} ${sy(s.dest.z)})`}>
          <path className="m-dest" d={`M0 0 L${-mark * 0.7} ${-mark * 1.4} A${mark * 0.7} ${mark * 0.7} 0 1 1 ${mark * 0.7} ${-mark * 1.4} Z`} strokeWidth={mark * 0.12} />
        </g>
      )}
      {s && (
        <>
          {!s.noExit && (
            <g transform={`translate(${sx(s.exit.x)} ${sy(s.exit.z)})`}>
              <circle className={`m-exit${s.escape ? " on" : ""}`} r={mark * 0.9} strokeWidth={unit ? mark * 0.15 : undefined} />
            </g>
          )}
          {s.objective && (
            <g transform={`translate(${sx(s.objective.x)} ${sy(s.objective.z)}) rotate(45)`}>
              <rect className="m-obj" x={-mark * 0.7} y={-mark * 0.7} width={mark * 1.4} height={mark * 1.4} strokeWidth={unit ? mark * 0.12 : undefined} />
            </g>
          )}
          <g transform={`translate(${sx(s.player.x)} ${sy(s.player.z)}) rotate(${(-s.player.yaw * 180) / Math.PI})`}>
            {unit && <circle className="m-you-halo" r={mark * 1.9} />}
            <path className="m-you" d={`M0 ${-mark * 1.3} L${mark * 0.8} ${mark * 0.9} L0 ${mark * 0.4} L${-mark * 0.8} ${mark * 0.9} Z`} strokeWidth={unit ? mark * 0.12 : undefined} />
          </g>
        </>
      )}
      {on("gates") &&
        gates?.map((g) => {
          const m = mark * 0.9;
          return (
            <g key={g.id} transform={`translate(${sx(g.x)} ${sy(g.z)})`}>
              <path className="m-gate" d={`M${-m} ${m * 0.7} L${-m} ${-m * 0.2} L0 ${-m} L${m} ${-m * 0.2} L${m} ${m * 0.7}`} strokeWidth={m * 0.35} />
              <path className="m-gate" d={`M${-m * 0.5} ${m * 0.1} L0 ${-m * 0.4} L${m * 0.5} ${m * 0.1}`} strokeWidth={m * 0.25} />
              <text className="m-place m-gate-t" y={m * 0.7 + fs * 0.9} fontSize={fs} textAnchor="middle" dominantBaseline="middle">
                {g.text}
              </text>
            </g>
          );
        })}
      {on("places") &&
        labels?.map((l) => {
          // keep clear of the player marker: nudge the name above it when they would collide
          const lx = sx(l.x);
          let ly = sy(l.z);
          const halfW = l.text.length * fs * 0.3;
          if (s && Math.abs(lx - sx(s.player.x)) < halfW + mark && Math.abs(ly - sy(s.player.z)) < fs + mark * 1.4) ly = sy(s.player.z) - mark * 1.6 - fs * 0.5;
          return (
            <text key={l.text} className="m-place" x={lx} y={ly} fontSize={fs} textAnchor="middle" dominantBaseline="middle">
              {l.text}
            </text>
          );
        })}
      {children}
    </svg>
  );
}

function Slot({ name, sub, value, empty = false }: { name: string; sub: string; value: string; empty?: boolean }) {
  return (
    <div className={`slot${empty ? " empty" : ""}`}>
      <span className="label">{sub}</span>
      <b>{name}</b>
      <span className="dim small">{value}</span>
    </div>
  );
}

/** the hour as a clock face reads it (12-hour), and the part of the day it falls in */
function hourOf(f: number) {
  const x = ((f % 1) + 1) % 1;
  const m = Math.floor(x * 24 * 60);
  const h = Math.floor(m / 60);
  const part = x < 0.21 || x >= 0.8 ? "night" : x < 0.27 ? "dawn" : x < 0.46 ? "morning" : x < 0.55 ? "noon" : x < 0.74 ? "afternoon" : "dusk";
  return { text: `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`, part };
}

/**
 * The pause screen. It opens on the map, full screen, with the tabs across the top (Q / E), the hour top left and
 * the player's health and kit top right. Esc steps back to the list behind it (resume, settings, restart, main menu),
 * the game blurred beside it; Esc again returns to the map.
 */
export default function PauseMenu({
  def,
  s,
  tab,
  startHome = false,
  setTab,
  touch,
  keysOff = false,
  controls,
  best,
  onResume,
  onRestart,
  onSettings,
  onMainMenu,
  bab,
  credits,
  skills,
  kitab,
  places = [],
  charms,
  bekal,
  clothes,
  wear,
  lastTale,
  visited = [],
  known = {},
  lang = DEFAULT_LANG,
  onPick,
  onPin,
  onTravel,
  onWalk,
  detail,
}: {
  def: LevelDef;
  s: MapState | null;
  tab: number;
  /** open on the list instead of the map */
  startHome?: boolean;
  /** the open map's close-up picture for a zoomed-in box (Game.mapDetail) */
  detail?: (sx0: number, sy0: number, sx1: number, sy1: number, w: number, h: number, done: (url: string | null) => void) => void;
  setTab: (i: number) => void;
  /** the open map: a click on the map sets the destination marker (null clears it) */
  onPick?: (x: number | null, z?: number) => void;
  /** a right-click drops a pin, or lifts the one within r metres */
  onPin?: (x: number, z: number, r: number) => void;
  /** the open map: travel to a stop reached before (travel.ts) */
  onTravel?: (id: string) => void;
  onWalk?: (id: WalkId) => void;
  touch: boolean;
  /** the settings panel is open over the menu and has the keys */
  keysOff?: boolean;
  controls: ReactNode;
  /** the open map's bag (coins, food to eat, goods to sell) in the gear tab */
  bekal?: ReactNode;
  /** the clothes to change into (ChatPanel.tsx), and the set worn */
  clothes?: ReactNode;
  wear: OutfitId;
  best: ReactNode;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
  /** the chapters and missions to start, and the credits: panels beside the pause list */
  bab?: ReactNode;
  credits?: ReactNode;
  skills: ReactNode;
  kitab: ReactNode;
  /** Kitab place ids written so far (save.kitab) */
  places?: string[];
  /** tangkal found (ids) and the one worn */
  charms: { found: string[]; worn: string | null; wear: (id: string | null) => void };
  /** the hikayat told at the end of this mission's last attempt, if any */
  lastTale?: ReactNode;
  /** Kitab place ids the player has reached; their names are drawn on the map */
  visited?: string[];
  /** maps the player has been to: level id -> name (a gate shows its destination only for these) */
  known?: Record<string, string>;
  lang?: Lang;
}) {
  const t = useT(lang);
  const [home, setHome] = useState(startHome);
  const buttons = useButtons(lang);
  const pad = buttons.device === "pad";
  const back = pad ? buttons.button(1) : "Esc";
  const [panel, setPanel] = useState<"bab" | "credits" | null>(null);
  const cur = PAUSE_TABS[tab]?.id ?? "peta";
  const worn = amuletById(charms.found.includes(charms.worn ?? "") ? charms.worn : null);
  const here = amuletForLevel(def.id);
  const step = (d: number) => setTab((tab + d + PAUSE_TABS.length) % PAUSE_TABS.length);
  const name = missionText(lang, def, "name") ?? def.name;
  const open = (i: number) => {
    setTab(i);
    setHome(false);
    setPanel(null);
  };

  const panelRef = useRef(panel);
  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);
  useEffect(() => {
    if (keysOff) return;
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat) return;
      e.preventDefault();
      // a panel beside the list closes first; then Esc goes between the list and the map
      if (panelRef.current) setPanel(null);
      else setHome((h) => !h);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [keysOff]);

  if (home)
    return (
      <div className="overlay pause-home">
        <nav className="ph-list" aria-label={t("pause.menu.aria")}>
          <div className="ph-mark">
            <KerisEmblem className="ph-emblem" />
            <span>KERIS</span>
          </div>
          <p className="kicker">{name}</p>
          <button className="ph-item primary" onClick={onResume} autoFocus>
            {t("pause.resume")}
          </button>
          <span className="ph-gap" aria-hidden />
          <button className="ph-item" onClick={() => open(0)}>
            {t("pause.tab.peta")}
          </button>
          <button className="ph-item" onClick={() => open(1)}>
            {t("pause.tab.hikayat")}
          </button>
          {bab && (
            <button className={`ph-item${panel === "bab" ? " on" : ""}`} onClick={() => setPanel(panel === "bab" ? null : "bab")}>
              {t("chapters.title")}
            </button>
          )}
          <span className="ph-gap" aria-hidden />
          <button className="ph-item" onClick={onSettings}>
            {t("pause.settings")}
          </button>
          <span className="ph-gap" aria-hidden />
          <button className="ph-item" onClick={onRestart}>
            {t("pause.restart")}
          </button>
          {credits && (
            <button className={`ph-item${panel === "credits" ? " on" : ""}`} onClick={() => setPanel(panel === "credits" ? null : "credits")}>
              {t("title.credits")}
            </button>
          )}
          <button className="ph-item" onClick={onMainMenu}>
            {t("pause.mainMenu")}
          </button>
        </nav>
        {panel && (
          <section className="songket menu-pane ph-panel" aria-live="polite">
            {panel === "bab" ? bab : credits}
          </section>
        )}
        <footer className="pause-keys">
          {!touch && (
            <span className="pause-hint">
              {t("menu.hint.pick")} <kbd>{pad ? buttons.button(0) : "Enter"}</kbd>
            </span>
          )}
          {panel ? (
            <button type="button" onClick={() => setPanel(null)}>
              {t("common.back")} {!touch && <kbd>{back}</kbd>}
            </button>
          ) : (
            <button type="button" onClick={() => setHome(false)}>
              {t("pause.backToMap")} {!touch && <kbd>{back}</kbd>}
            </button>
          )}
        </footer>
      </div>
    );

  const hour = s?.day ? hourOf(s.day.f) : null;
  return (
    <div className={`overlay pause-full${cur === "peta" ? " on-map" : ""}`}>
      {cur === "peta" && (
        <PetaMap
          def={def}
          s={s}
          visited={visited}
          known={known}
          lang={lang}
          touch={touch}
          keysOff={keysOff}
          onPick={def.world ? onPick : undefined}
          onPin={onPin}
          detail={def.world ? detail : undefined}
          onTravel={def.world ? onTravel : undefined}
          onWalk={def.world ? onWalk : undefined}
          onHome={() => setHome(true)}
        />
      )}

      <header className="pause-top">
        <div className="pt-clock">
          {hour ? (
            <>
              <b>{hour.text}</b>
              <span>
                {t(`map.time.${hour.part}`)}
                {s?.day?.rain && <> &middot; {t("map.time.rain")}</>}
              </span>
            </>
          ) : (
            <span className="pt-name">{name}</span>
          )}
        </div>
        <nav className="pt-tabs" role="tablist">
          {!touch && <kbd onClick={() => step(-1)}>{pad ? buttons.button(4) : "Q"}</kbd>}
          {PAUSE_TABS.map((tb, i) => (
            <button key={tb.id} role="tab" aria-selected={i === tab} className={`pt-tab${i === tab ? " on" : ""}`} onClick={() => setTab(i)}>
              {t(`pause.tab.${tb.id}`)}
            </button>
          ))}
          {!touch && <kbd onClick={() => step(1)}>{pad ? buttons.button(5) : "E"}</kbd>}
        </nav>
        {s && (
          <div className="pt-stats">
            <b>
              {t("menu.gear.healthName")} {Math.ceil(s.hp)}/{s.maxHp}
            </b>
            <span>
              {toolName(lang, "knife")} {s.knives}/{s.maxKnives} &middot; {toolName(lang, "stone")} {s.stones} &middot; {toolName(lang, "pepper")} {s.pepper}
            </span>
          </div>
        )}
      </header>

      {cur === "peta" && s && !def.world && (
        <div className="peta-tide">
          <TideNote levelId={def.id} time={s.time} />
        </div>
      )}

      {cur !== "peta" && (
        <>
          <section className="songket menu-pane pause-body" role="tabpanel">
            {cur === "hikayat" && (
              <div className="misi">
                <MapObjectives def={def} s={s} places={places} known={known} lang={lang} />
                <div>
                  <h3>{name}</h3>
                  <p className="story">{missionText(lang, def, "story") ?? def.story}</p>
                  {s && (
                    <p className="small">
                      {t("menu.hikayat.stats", { time: formatTime(s.time), down: s.guardsDown, total: s.guards, alerts: s.alerts })}
                    </p>
                  )}
                  {s && <TideNote levelId={def.id} time={s.time} />}
                  {best}
                  {here && <p className="small">{charms.found.includes(here.id) ? t("menu.hikayat.charmFound", { name: here.name }) : t("menu.hikayat.charmHidden")}</p>}
                  {lastTale}
                  <h3>{t("title.controls")}</h3>
                  {controls}
                </div>
              </div>
            )}
            {cur === "kelengkapan" && (
              <>
                <div className="slots">
                  <Slot sub={t("menu.slot.weapon")} name={t(`arm.${s?.weapon ?? "keris"}`)} value={s?.weapon && s.weapon !== "keris" ? t(`arm.${s.weapon}.desc`) : t("menu.gear.keris")} />
                  <Slot sub={t("menu.slot.tool1")} name={toolName(lang, "knife")} value={s ? t("menu.gear.knives", { n: s.knives, max: s.maxKnives }) : "-"} />
                  <Slot sub={t("menu.slot.tool2")} name={toolName(lang, "stone")} value={s ? t("menu.gear.stones", { n: s.stones }) : "-"} />
                  <Slot sub={t("menu.slot.tool3")} name={toolName(lang, "pepper")} value={s ? t("menu.gear.pepper", { n: s.pepper }) : "-"} />
                  <Slot sub={t("menu.slot.clothing")} name={t(`outfit.${wear}`)} value={t(`outfit.${wear}.desc`)} />
                  {worn ? <Slot sub={t("menu.slot.charm")} name={worn.name} value={amuletDesc(lang, worn.id)} /> : <Slot sub={t("menu.slot.charm")} name={t("menu.gear.empty")} value={charms.found.length ? t("menu.gear.noneWorn") : t("menu.gear.noneFound")} empty />}
                  <Slot sub={t("menu.slot.health")} name={t("menu.gear.healthName")} value={s ? t("menu.gear.healthValue", { n: Math.ceil(s.hp), max: s.maxHp }) : "-"} />
                </div>
                {bekal}
                {clothes}
                <div className="charms">
                  <h3>
                    {t("menu.slot.charm")} <span className="dim small">{t("menu.charms.count", { n: charms.found.length, total: AMULETS.length })}</span>
                  </h3>
                  <ul>
                    {AMULETS.map((a) => {
                      const have = charms.found.includes(a.id);
                      const on = charms.worn === a.id;
                      return (
                        <li key={a.id} className={`charm${have ? "" : " missing"}${on ? " on" : ""}`}>
                          <b>{have ? a.name : t("menu.charms.missing")}</b>
                          <span className="small dim">{have ? amuletDesc(lang, a.id) : a.level === def.id ? t("menu.charms.hereHidden") : t("menu.charms.elsewhere")}</span>
                          {have && (
                            <button className="btn ghost sm" onClick={() => charms.wear(on ? null : a.id)}>
                              {on ? t("menu.charms.takeOff") : t("menu.charms.wear")}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </>
            )}
            {cur === "ilmu" && skills}
            {cur === "kitab" && kitab}
          </section>
          <footer className="pause-keys">
            <button type="button" onClick={onResume}>
              {t("pause.resume")}
            </button>
            <button type="button" onClick={() => setHome(true)}>
              {t("map.act.menu")} {!touch && <kbd>{back}</kbd>}
            </button>
          </footer>
        </>
      )}
    </div>
  );
}
