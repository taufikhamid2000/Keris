"use client";

import { useCallback, useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import BindingList from "./BindingList";
import { DEADZONE_MAX, DEADZONE_MIN, PAD_SENS_MAX, PAD_SENS_MIN } from "@/game/controls";
import { useT } from "./useT";
import { useButtons } from "./useInput";
import { LANGS, type Lang } from "@/game/i18n";
import { LOOK_SENS_MAX, LOOK_SENS_MIN, hasProgress, updateSettings, type QualityPref, type SaveData, type SaveStore } from "@/game/save";

/** GameClient sends this (detail: -1 or +1) when L1 / R1 is pressed over Settings: the previous or next section */
export const SETTINGS_SECTION_EVENT = "keris:settings-section";

/** the sections, top to bottom; their names are strings keys */
const SECTIONS = ["settings.sec.general", "settings.controls", "settings.sec.save"] as const;

interface Props {
  store: SaveStore;
  save: SaveData;
  /** quality can only be swapped while no mission is running (it rebuilds the renderer) */
  canChangeQuality: boolean;
  /** ?quality=low|high in the URL: wins over the saved value for this session */
  urlQuality: string | null;
  onClose: () => void;
  /** offered from the title screen only: plays the intro cutscene again without changing the save */
  onReplayIntro?: () => void;
}

/** what d-pad up / down and the arrow keys walk through in the panel */
const controlsIn = (root: Element | null) =>
  [...(root?.querySelectorAll<HTMLElement>(".padnav:not(:disabled), .btn:not(:disabled)") ?? [])].filter((el) => el.checkVisibility?.() ?? true);

/** a list's choice moved by one (left / right), as GameClient's padAdjust does it, so React sees the change */
function stepSelect(el: HTMLSelectElement, dir: number) {
  const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex")!.set!;
  set.call(el, Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + dir)));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/** one line: its name on the left, the value read out, then the control */
function Row({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <label className="row set-row">
      <span className="set-label">{label}</span>
      {value !== undefined && <span className="set-val">{value}</span>}
      {children}
    </label>
  );
}

export default function SettingsPanel({ store, save, canChangeQuality, urlQuality, onClose, onReplayIntro }: Props) {
  const s = save.settings;
  const t = useT(s.lang);
  const buttons = useButtons(s.lang);
  const pad = buttons.device === "pad";
  const touch = buttons.device === "touch";
  const [confirming, setConfirming] = useState(false);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [sec, setSec] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<typeof s>) => store.update((d) => updateSettings(d, patch));
  const onOff = (on: boolean) => t(on ? "settings.on" : "settings.off");

  /** the section the focus is in (or the last one picked) */
  const secNow = useCallback(() => {
    const at = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-sec]");
    return at ? Number(at.dataset.sec) : sec;
  }, [sec]);
  const goSection = useCallback((i: number) => {
    const n = (i + SECTIONS.length) % SECTIONS.length;
    const el = body.current?.querySelector<HTMLElement>(`[data-sec="${n}"]`);
    if (!el) return;
    setSec(n);
    el.scrollIntoView({ block: "start" });
    controlsIn(el)[0]?.focus({ preventScroll: true });
  }, []);

  // a controller or keyboard starts on the first line; a finger does not (no focus ring to show)
  useEffect(() => {
    if (!touch) controlsIn(panel.current)[0]?.focus({ preventScroll: true });
    // only on open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // L1 / R1 from GameClient: the previous or next section
  useEffect(() => {
    const on = (e: Event) => goSection(secNow() + ((e as CustomEvent<number>).detail < 0 ? -1 : 1));
    window.addEventListener(SETTINGS_SECTION_EVENT, on);
    return () => window.removeEventListener(SETTINGS_SECTION_EVENT, on);
  }, [goSection, secNow]);

  // keys: Esc (or Circle, sent as Esc) closes; up / down walk the lines; left / right change a list or a switch; Q / E jump sections
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!e.repeat) onClose();
        return;
      }
      const el = document.activeElement;
      if (el instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const list = controlsIn(panel.current);
        const i = list.indexOf(el as HTMLElement);
        const d = e.key === "ArrowDown" ? 1 : -1;
        list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length]?.focus();
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.repeat) {
        const d = e.key === "ArrowRight" ? 1 : -1;
        if (el instanceof HTMLSelectElement) {
          e.preventDefault();
          stepSelect(el, d);
        } else if (el instanceof HTMLInputElement && el.type === "checkbox") {
          e.preventDefault();
          if (el.checked !== d > 0) el.click();
        }
      } else if (e.key === "Enter" && !e.repeat && (el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && el.type === "checkbox"))) {
        // Enter does what Cross does: a switch flips, a list steps round
        e.preventDefault();
        if (el instanceof HTMLSelectElement) {
          if (el.selectedIndex === el.options.length - 1) stepSelect(el, -el.selectedIndex);
          else stepSelect(el, 1);
        } else el.click();
      } else if ((e.code === "KeyQ" || e.code === "KeyE") && !e.repeat) {
        e.preventDefault();
        goSection(secNow() + (e.code === "KeyE" ? 1 : -1));
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose, goSection, secNow]);

  const onFocus = (e: FocusEvent) => {
    const at = (e.target as HTMLElement).closest<HTMLElement>("[data-sec]");
    if (at) setSec(Number(at.dataset.sec));
  };

  return (
    <div className="overlay settings" role="dialog" aria-label={t("settings.title")}>
      <div className="panel songket set-panel" ref={panel}>
        <header className="set-head">
          <h2>{t("settings.title")}</h2>
          <nav className="set-tabs" aria-label={t("settings.sec.aria")}>
            {!touch && <kbd onClick={() => goSection(sec - 1)}>{pad ? buttons.button(4) : "Q"}</kbd>}
            {SECTIONS.map((k, i) => (
              <button key={k} type="button" tabIndex={-1} className={`set-tab${i === sec ? " on" : ""}`} aria-current={i === sec} onClick={() => goSection(i)}>
                {t(k)}
              </button>
            ))}
            {!touch && <kbd onClick={() => goSection(sec + 1)}>{pad ? buttons.button(5) : "E"}</kbd>}
          </nav>
        </header>

        <div className="set-body" ref={body} onFocus={onFocus}>
          <section className="set-sec" data-sec={0}>
            <h3>{t(SECTIONS[0])}</h3>
            <Row label={t("lang.label")}>
              <select className="padnav" value={s.lang} onChange={(e) => set({ lang: e.target.value as Lang })} aria-label={t("lang.label")}>
                {LANGS.map((l) => (
                  <option key={l} value={l}>
                    {t(`lang.${l}`)}
                  </option>
                ))}
              </select>
            </Row>
            <Row label={t("settings.quality")}>
              <select
                className="padnav"
                value={s.quality}
                disabled={!canChangeQuality || !!urlQuality}
                onChange={(e) => set({ quality: e.target.value as QualityPref })}
                aria-label={t("settings.quality")}
              >
                <option value="auto">{t("settings.quality.auto")}</option>
                <option value="low">{t("settings.quality.low")}</option>
                <option value="high">{t("settings.quality.high")}</option>
              </select>
            </Row>
            {urlQuality && <p className="set-note">{t("settings.quality.url", { q: urlQuality })}</p>}
            {!urlQuality && !canChangeQuality && <p className="set-note">{t("settings.quality.titleOnly")}</p>}
            <Row label={t("settings.ambience")} value={onOff(s.ambience)}>
              <input className="padnav switch" type="checkbox" checked={s.ambience} onChange={(e) => set({ ambience: e.target.checked })} aria-label={t("settings.ambience")} />
            </Row>
            <Row label={t("settings.minimap")} value={onOff(s.minimap)}>
              <input className="padnav switch" type="checkbox" checked={s.minimap} onChange={(e) => set({ minimap: e.target.checked })} aria-label={t("settings.minimap.aria")} />
            </Row>
            <Row label={t("settings.reduceShake")} value={onOff(s.reduceShake)}>
              <input className="padnav switch" type="checkbox" checked={s.reduceShake} onChange={(e) => set({ reduceShake: e.target.checked })} aria-label={t("settings.reduceShake.aria")} />
            </Row>
          </section>

          <section className="set-sec" data-sec={1}>
            <h3>{t(SECTIONS[1])}</h3>
            <Row label={t("settings.lookSens.aria")} value={`${s.lookSens.toFixed(1)}x`}>
              <input
                className="padnav"
                type="range"
                min={LOOK_SENS_MIN}
                max={LOOK_SENS_MAX}
                step={0.1}
                value={s.lookSens}
                onChange={(e) => set({ lookSens: Number(e.target.value) })}
                aria-label={t("settings.lookSens.aria")}
              />
            </Row>
            <Row label={t("settings.padSens.aria")} value={`${s.padSens.toFixed(1)}x`}>
              <input
                className="padnav"
                type="range"
                min={PAD_SENS_MIN}
                max={PAD_SENS_MAX}
                step={0.1}
                value={s.padSens}
                onChange={(e) => set({ padSens: Number(e.target.value) })}
                aria-label={t("settings.padSens.aria")}
              />
            </Row>
            <Row label={t("settings.deadzone.aria")} value={`${Math.round(s.deadzone * 100)}%`}>
              <input
                className="padnav"
                type="range"
                min={DEADZONE_MIN}
                max={DEADZONE_MAX}
                step={0.01}
                value={s.deadzone}
                onChange={(e) => set({ deadzone: Number(e.target.value) })}
                aria-label={t("settings.deadzone.aria")}
              />
            </Row>
            <Row label={t("settings.invertY")} value={onOff(s.invertY)}>
              <input className="padnav switch" type="checkbox" checked={s.invertY} onChange={(e) => set({ invertY: e.target.checked })} aria-label={t("settings.invertY")} />
            </Row>
            <Row label={t("settings.invertX")} value={onOff(s.invertX)}>
              <input className="padnav switch" type="checkbox" checked={s.invertX} onChange={(e) => set({ invertX: e.target.checked })} aria-label={t("settings.invertX")} />
            </Row>
            <Row label={t("settings.autoCam")} value={onOff(s.autoCam)}>
              <input className="padnav switch" type="checkbox" checked={s.autoCam} onChange={(e) => set({ autoCam: e.target.checked })} aria-label={t("settings.autoCam.aria")} />
            </Row>
            <BindingList lang={s.lang} keys={s.keys} pad={s.pad} set={set} />
          </section>

          <section className="set-sec" data-sec={2}>
            <h3>{t(SECTIONS[2])}</h3>
            {onReplayIntro && (
              <button className="btn ghost" onClick={onReplayIntro}>
                {t("settings.replayIntro")}
              </button>
            )}

            <details className="codebox">
              <summary className="padnav" tabIndex={0}>
                {t("settings.backup")}
              </summary>
              <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={3} placeholder={t("settings.saveCode")} aria-label={t("settings.saveCode")} spellCheck={false} />
              <div>
                <button className="btn ghost sm" onClick={() => (setCode(store.exportCode()), setMsg(t("settings.codeReady")))}>
                  {t("settings.export")}
                </button>
                <button className="btn ghost sm" onClick={() => setMsg(store.importFrom(code) ? t("settings.imported") : t("settings.codeInvalid"))}>
                  {t("settings.import")}
                </button>
              </div>
            </details>
            {msg && (
              <p className="small" role="status">
                {msg}
              </p>
            )}

            {confirming ? (
              <div className="confirm" role="alertdialog" aria-label={t("settings.confirm.aria")}>
                <p>{t("settings.confirm.text")}</p>
                <button
                  className="btn danger"
                  onClick={() => {
                    store.reset();
                    setConfirming(false);
                    setMsg(t("settings.resetDone"));
                  }}
                >
                  {t("settings.confirm.yes")}
                </button>
                <button className="btn ghost" onClick={() => setConfirming(false)}>
                  {t("common.cancel")}
                </button>
              </div>
            ) : (
              <button className="btn ghost" onClick={() => setConfirming(true)} disabled={!hasProgress(save) && Object.keys(save.missions).length === 0}>
                {t("settings.reset")}
              </button>
            )}
            <p className="set-note">{t("settings.savedNote")}</p>
          </section>
        </div>

        <footer className="set-foot">
          {!touch && (
            <p className="menu-hints" aria-hidden>
              <span>
                <kbd>{pad ? buttons.button(0) : "Enter"}</kbd> {t("menu.hint.pick")}
              </span>
              <span>
                <kbd>{pad ? "◀ ▶" : "← →"}</kbd> {t("menu.hint.adjust")}
              </span>
              <span>
                <kbd>{pad ? `${buttons.button(4)} ${buttons.button(5)}` : "Q E"}</kbd> {t("menu.hint.section")}
              </span>
              <span>
                <kbd>{pad ? buttons.button(1) : "Esc"}</kbd> {t("common.close")}
              </span>
            </p>
          )}
          <button className="btn" onClick={onClose}>
            {t("common.close")}
          </button>
        </footer>
      </div>
    </div>
  );
}
