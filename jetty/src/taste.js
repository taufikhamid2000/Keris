const read = (key) => {
  try {
    return localStorage.getItem("keris-" + key);
  } catch {
    return null;
  }
};
export const kept = (key, list, usual) => {
  const v = read(key);
  return v !== null && list.includes(+v) ? +v : usual;
};
export const keep = (key, value) => {
  try {
    if (value === null) localStorage.removeItem("keris-" + key);
    else localStorage.setItem("keris-" + key, value);
  } catch {
  }
};
export { read };
const still = () => globalThis.matchMedia?.("(prefers-reduced-motion:reduce)").matches;
export const LOUD = [0, 25, 50, 75, 100], SWIFT = [50, 75, 100, 125, 150, 200], TEXT = [100, 120, 140], heard = new Set();
export const taste = {
  loud: kept("loud", LOUD, read("mute") === "1" ? 0 : 100),
  around: kept("around", LOUD, 100),
  captions: kept("captions", [0, 1], 0),
  tap: kept("tap", [0, 1], 0),
  buzz: kept("buzz", [0, 1], 1),
  swift: kept("swift", SWIFT, 100),
  flip: kept("flip", [0, 1], 0),
  hints: kept("hints", [0, 1], 1),
  fades: kept("fades", [0, 1], 0),
  follow: kept("follow", [0, 1], 1),
  shake: kept("shake", [0, 1], still() ? 0 : 1),
  text: kept("text", TEXT, 100)
};
export function prefer(key, value) {
  keep(key, taste[key] = value);
  if (key === "loud" || key === "around") for (const f of heard) f();
}
export const loud = () => taste.loud / 100, around = () => taste.around / 100;
let before = 100;
export function hush() {
  const now = taste.loud;
  prefer("loud", now ? 0 : before);
  if (now) before = now;
}
