"use client";

import { useEffect, useRef, useState } from "react";
import { KEY_ACTIONS, PAD_SLOTS, bindableKey, boundButton, boundKey, keyName, padCapture, padName, rebindKey, rebindPad, type KeyBinds, type PadBinds } from "@/game/controls";
import { pickPad } from "@/game/gamepad";
import type { Lang } from "@/game/i18n";
import { useButtons } from "./useInput";
import { useT } from "./useT";

const PAD_START = 9;
const WAIT_MS = 8000;

interface Props {
  lang: Lang;
  keys: KeyBinds;
  pad: PadBinds;
  set: (patch: { keys?: KeyBinds; pad?: PadBinds }) => void;
}

/** The keyboard keys and controller buttons, each movable: pick a line, then press what should do it. */
export default function BindingList({ lang, keys, pad, set }: Props) {
  const t = useT(lang);
  const { style } = useButtons(lang);
  /** the line waiting for a press: an action's code, or a controller slot */
  const [wait, setWait] = useState<string | number | null>(null);
  // the listeners below outlive renders: they read the bindings as they are at the moment of the press
  const live = useRef({ keys, pad, set });
  useEffect(() => {
    live.current = { keys, pad, set };
  });

  useEffect(() => {
    if (typeof wait !== "string") return;
    const on = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code !== "Escape" && !bindableKey(e.code)) return;
      if (e.code !== "Escape") live.current.set({ keys: rebindKey(live.current.keys, wait, e.code) });
      setWait(null);
    };
    window.addEventListener("keydown", on, true);
    return () => window.removeEventListener("keydown", on, true);
  }, [wait]);

  useEffect(() => {
    if (typeof wait !== "number") return;
    padCapture.on = true;
    const until = performance.now() + WAIT_MS;
    /** nothing counts until every button has been let go (the press that opened the line) */
    let armed = false;
    let taken: number | null = null;
    let frame = 0;
    const poll = () => {
      frame = requestAnimationFrame(poll);
      const p = pickPad([...(navigator.getGamepads?.() ?? [])]);
      const down = p ? p.buttons.flatMap((b, i) => (b.pressed || b.value > 0.5 ? [i] : [])) : [];
      if (taken !== null) {
        // keep the menus deaf until the button is up again
        if (down.length) return;
        if (taken !== PAD_START) live.current.set({ pad: rebindPad(live.current.pad, wait, taken) });
        setWait(null);
      } else if (!armed) armed = down.length === 0;
      else {
        const hit = down.find((i) => i === PAD_START || (PAD_SLOTS as readonly number[]).includes(i));
        if (hit !== undefined) taken = hit;
        else if (performance.now() > until) setWait(null);
      }
    };
    frame = requestAnimationFrame(poll);
    return () => {
      cancelAnimationFrame(frame);
      padCapture.on = false;
    };
  }, [wait]);

  const moved = Object.keys(keys).length + Object.keys(pad).length > 0;
  return (
    <>
      <details className="codebox">
        <summary className="padnav" tabIndex={0}>
          {t("settings.keys")}
        </summary>
        {KEY_ACTIONS.map((a) => (
          <div className="row bind" key={a}>
            <span>{t(`act.${a}`)}</span>
            <button className="btn ghost sm" onClick={() => setWait(a)}>
              {wait === a ? t("settings.bind.key") : keyName(boundKey(keys, a))}
            </button>
          </div>
        ))}
      </details>
      <details className="codebox">
        <summary className="padnav" tabIndex={0}>
          {t("settings.padButtons")}
        </summary>
        {PAD_SLOTS.map((s) => (
          <div className="row bind" key={s}>
            <span>{t(`pad.slot.${s}`)}</span>
            <button className="btn ghost sm" onClick={() => setWait(s)}>
              {wait === s ? t("settings.bind.pad") : padName(style, boundButton(pad, s))}
            </button>
          </div>
        ))}
      </details>
      <p className="dim small">{t("settings.bind.note")}</p>
      {moved && (
        <button className="btn ghost sm" onClick={() => set({ keys: {}, pad: {} })}>
          {t("settings.bind.reset")}
        </button>
      )}
    </>
  );
}
