import { keep, read } from "./taste.js";
const NAMES = { Escape: "Esc", ShiftLeft: "Shift", CapsLock: "Caps Lock", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'", Backquote: "`", Backslash: "\\", Comma: ",", Period: ".", Slash: "/" };
const fair = (code) => typeof code === "string" && !!code && !/^(Escape|F\d+|Control|Alt|Meta|OS|Context|Print|Unidentified)/.test(code);
const one = (code) => code === "ShiftRight" ? "ShiftLeft" : code;

// Always a swap, so every action keeps exactly one key. `mine` goes from the game's code to the key, `back` the other way.
let mine = {}, back = {};
const settle = (map) => {
  mine = Object.fromEntries(Object.entries(map).filter(([a, b]) => a !== b));
  back = Object.fromEntries(Object.entries(mine).map(([a, b]) => [b, a]));
};
try {
  const map = JSON.parse(read("keys")) ?? {}, from = Object.keys(map), to = new Set(Object.values(map));
  if (to.size === from.length && from.every((c) => fair(c) && to.has(c))) settle(map);
} catch {
}
export const keyName = (code) => {
  const c = /^[A-Z]$/.test(code) ? "Key" + code : code, key = mine[c] ?? c;
  return NAMES[key] ?? key.replace(/^(Key|Digit)/, "").replace(/([a-z])([A-Z0-9])/g, "$1 $2");
};
export const keyNames = (codes) => codes.split(" ").map(keyName).join(" ");
export function bind(code, key) {
  key = one(key);
  if (!fair(key)) return null;
  const other = back[key] ?? key;
  settle({ ...mine, [other]: mine[code] ?? code, [code]: key });
  keep("keys", JSON.stringify(mine));
  return other;
}
export function usual() {
  settle({});
  keep("keys", null);
}
// Must listen before anything else does, so the whole game only ever sees its own codes.
export function remap() {
  for (const type of ["keydown", "keyup"]) addEventListener(type, (e) => {
    const raw = one(e.code), code = back[raw] ?? raw;
    e.raw = e.code;
    if (code === e.code) return;
    Object.defineProperty(e, "code", { value: code });
    if (code !== raw && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault();
  }, true);
}
