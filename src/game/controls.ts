// What is in the player's hands (keyboard and mouse, fingers, a controller), what each button is called there, and
// the player's own bindings. Pure (no DOM). The engine speaks in keyboard codes throughout: a rebound key or button
// is translated to the code of the action it now does before the engine sees it.

export type Device = "keys" | "touch" | "pad";
export type PadStyle = "ps" | "xbox";

/** the actions a key can be moved to, each named by the code the engine knows it by */
export const KEY_ACTIONS = ["KeyW", "KeyS", "KeyA", "KeyD", "ShiftLeft", "Space", "KeyC", "KeyE", "KeyF", "KeyR", "KeyX", "KeyQ", "Tab", "KeyT", "KeyH", "KeyG", "KeyZ", "KeyV", "KeyB"] as const;
/** the controller buttons that can be moved (standard layout); d-pad, View and Start keep their jobs */
export const PAD_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11] as const;
/** the View / Share button: rest, sleep, fish or ride to the marker, whichever the place offers */
export const PAD_VIEW = 8;

/** action code -> the physical key that does it now (only the moved ones) */
export type KeyBinds = Record<string, string>;
/** button slot -> the physical button that does its job now (only the moved ones) */
export type PadBinds = Record<string, number>;

export const PAD_SENS_MIN = 0.4;
export const PAD_SENS_MAX = 2.5;
export const DEADZONE_MIN = 0.05;
export const DEADZONE_MAX = 0.4;
export const DEADZONE = 0.15;

/** set while the settings page waits for a button to bind, so the menus leave that press alone */
export const padCapture = { on: false };

export const boundKey = (b: KeyBinds, action: string) => b[action] ?? action;

/** The code the engine should hear for a physical key, or null when the key's job has moved elsewhere. */
export function translateKey(b: KeyBinds, physical: string): string | null {
  const does = KEY_ACTIONS.find((a) => boundKey(b, a) === physical);
  if (does) return does;
  return (KEY_ACTIONS as readonly string[]).includes(physical) ? null : physical;
}

/** keys that menus and the browser need, never bound to an action */
export function bindableKey(code: string) {
  return !!code && !/^(Escape|Enter|NumpadEnter|F\d+|Arrow\w+|Digit\d|Meta\w+|OS\w+|ContextMenu)$/.test(code);
}

/** Put `action` on `physical`; whatever was there takes the action's old key, so nothing is ever left doubled. */
export function rebindKey(b: KeyBinds, action: string, physical: string): KeyBinds {
  if (!bindableKey(physical)) return b;
  const next: KeyBinds = { ...b, [action]: physical };
  const other = KEY_ACTIONS.find((a) => a !== action && boundKey(b, a) === physical);
  if (other) next[other] = boundKey(b, action);
  for (const a of Object.keys(next)) if (next[a] === a) delete next[a];
  return next;
}

export const boundButton = (b: PadBinds, slot: number) => b[slot] ?? slot;

/** the slot a physical button acts as */
export function padSlot(b: PadBinds, physical: number): number {
  return PAD_SLOTS.find((s) => boundButton(b, s) === physical) ?? physical;
}

export function rebindPad(b: PadBinds, slot: number, physical: number): PadBinds {
  const slots = PAD_SLOTS as readonly number[];
  if (!slots.includes(slot) || !slots.includes(physical)) return b;
  const next: PadBinds = { ...b, [slot]: physical };
  const other = PAD_SLOTS.find((s) => s !== slot && boundButton(b, s) === physical);
  if (other !== undefined) next[other] = boundButton(b, slot);
  for (const s of Object.keys(next)) if (next[s] === Number(s)) delete next[s];
  return next;
}

/** saved bindings as they can be trusted: known entries only, and no two actions on one key or button */
export function cleanKeys(v: unknown): KeyBinds {
  if (typeof v !== "object" || v === null) return {};
  const out: KeyBinds = {};
  for (const a of KEY_ACTIONS) {
    const k = (v as Record<string, unknown>)[a];
    if (typeof k === "string" && k !== a && k.length < 24 && bindableKey(k)) out[a] = k;
  }
  return new Set(KEY_ACTIONS.map((a) => boundKey(out, a))).size === KEY_ACTIONS.length ? out : {};
}

export function cleanPad(v: unknown): PadBinds {
  if (typeof v !== "object" || v === null) return {};
  const out: PadBinds = {};
  for (const s of PAD_SLOTS) {
    const k = (v as Record<string, unknown>)[s];
    if (typeof k === "number" && k !== s && (PAD_SLOTS as readonly number[]).includes(k)) out[s] = k;
  }
  return new Set(PAD_SLOTS.map((s) => boundButton(out, s))).size === PAD_SLOTS.length ? out : {};
}

/** the family of a controller, from the name the browser reports: PlayStation signs, else the Xbox letters */
export function padStyle(id: string): PadStyle {
  return /054c|playstation|dualsense|dualshock|^wireless controller/i.test(id) ? "ps" : "xbox";
}

const PAD_NAMES: Record<PadStyle, string[]> = {
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "LS", "RS", "D-pad ↑", "D-pad ↓", "D-pad ←", "D-pad →", "Guide"],
  ps: ["✕", "○", "□", "△", "L1", "R1", "L2", "R2", "Share", "Options", "L3", "R3", "D-pad ↑", "D-pad ↓", "D-pad ←", "D-pad →", "PS", "Touchpad"],
};

export const padName = (style: PadStyle, button: number) => PAD_NAMES[style][button] ?? `B${button}`;

/** the slot that does each action on a controller (context.ts and gamepad.ts decide the same the other way round) */
const PAD_OF: Record<string, number> = {
  Space: 0,
  KeyX: 0,
  KeyF: 1,
  KeyR: 1,
  KeyE: 2,
  KeyV: 3,
  KeyQ: 4,
  Tab: 5,
  KeyC: 6,
  ShiftLeft: 7,
  KeyG: PAD_VIEW,
  KeyZ: PAD_VIEW,
  Escape: 9,
  KeyB: 11,
  KeyT: 12,
  KeyH: 13,
  // in the talk and pantun lists the d-pad picks
  KeyW: 12,
  KeyS: 13,
};

/** the four move keys written together read as one stick on a controller or touch screen */
const MOVE = "[KeyW][KeyA][KeyS][KeyD]";

export function keyName(code: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (code.startsWith("Shift")) return code === "ShiftRight" ? "R Shift" : "Shift";
  if (code.startsWith("Control")) return code === "ControlRight" ? "R Ctrl" : "Ctrl";
  if (code.startsWith("Alt")) return code === "AltRight" ? "R Alt" : "Alt";
  if (code === "Escape") return "Esc";
  return code.replace(/^Numpad/, "Num ").replace(/^Bracket/, "[ ] ");
}

export interface Hands {
  device: Device;
  style: PadStyle;
  keys: KeyBinds;
  pad: PadBinds;
}

/** what the button for a "[Code]" token is called on this device (touch buttons are named by `touchName`) */
export function buttonName(h: Hands, code: string, touchName: (code: string) => string): string {
  // the map: Esc on keys and touch, the touchpad click on a controller
  if (code === "Map") code = h.device === "pad" ? "Pad17" : "Escape";
  if (h.device === "touch") return touchName(code);
  if (h.device === "keys") return keyName(boundKey(h.keys, code));
  const explicit = /^Pad(\d+)$/.exec(code);
  if (explicit) return padName(h.style, boundButton(h.pad, Number(explicit[1])));
  const slot = PAD_OF[code];
  return slot === undefined ? keyName(code) : padName(h.style, boundButton(h.pad, slot));
}

const TOKEN = /\[(Key[A-Z]|Space|ShiftLeft|Tab|Escape|Map|Pad\d+)\]/g;
/** a prompt's leading button, as in "[KeyE]  Take it" */
const LEAD = /(^|·\s+)\[(?:Key[A-Z]|Space|ShiftLeft|Tab|Escape|Map|Pad\d+)\]\s\s/g;

/** Fill the "[KeyE]" tokens of a line with what the player is holding. On touch a prompt's leading key is dropped. */
export function nameButtons(text: string, h: Hands, touchName: (code: string) => string): string {
  if (!text.includes("[")) return text;
  let t = h.device === "touch" ? text.replace(LEAD, "$1") : text;
  if (h.device !== "keys") t = t.split(MOVE).join(h.device === "pad" ? "L" : touchName("KeyW"));
  return t.replace(TOKEN, (_, code: string) => buttonName(h, code, touchName));
}
