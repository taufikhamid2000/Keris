"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { buttonName, nameButtons, padName, type Device, type Hands, type PadStyle } from "@/game/controls";
import type { Lang } from "@/game/i18n";
import { useT } from "./useT";

export const InputContext = createContext<Hands>({ device: "keys", style: "xbox", keys: {}, pad: {} });

/** Sent (cancelable) before a controller's A presses a menu button: a view that reads the pad itself cancels it. */
export const PAD_CONFIRM_EVENT = "keris:padconfirm";

/**
 * What the player last used. Until anything is used, the machine decides (a finger pointer: touch; else keyboard).
 * The mouse, keys and fingers are heard here; a controller is only seen by the engine, which reports it (`usedPad`).
 */
export function useDevice(touch: boolean): { device: Device; style: PadStyle; usedPad: (style: PadStyle) => void } {
  const [used, setUsed] = useState<Device | null>(null);
  const [style, setStyle] = useState<PadStyle>("xbox");
  const usedPad = useCallback((s: PadStyle) => {
    setStyle(s);
    setUsed("pad");
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.isTrusted && e.code && setUsed("keys");
    const down = (e: PointerEvent) => setUsed(e.pointerType === "mouse" ? "keys" : "touch");
    const move = (e: PointerEvent) => e.pointerType === "mouse" && (e.movementX || e.movementY) && setUsed("keys");
    const gone = () => setUsed((u) => (u === "pad" ? null : u));
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("gamepaddisconnected", gone);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("gamepaddisconnected", gone);
    };
  }, []);
  return { device: used ?? (touch ? "touch" : "keys"), style, usedPad };
}

/** The hands, and `name(text)`: "[KeyE]" tokens filled with what is held; `key(code)` and `button(n)` for caps. */
export function useButtons(lang: Lang) {
  const hands = useContext(InputContext);
  const t = useT(lang);
  const touchName = (code: string) => t(`btn.touch.${code}`);
  return {
    ...hands,
    name: (text: string) => nameButtons(text, hands, touchName),
    key: (code: string) => buttonName(hands, code, touchName),
    button: (n: number) => padName(hands.style, n),
  };
}
