import { say } from "./words.js";
const flat = matchMedia("(orientation: portrait)");
export const handheld = () => !matchMedia("(any-pointer: fine)").matches && navigator.maxTouchPoints > 0;
let sign = null, fine = false;

export async function widen() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement) await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen?.());
  } catch {
  }
  if (!handheld()) return true;
  try {
    if (!screen.orientation?.lock) return true;
    await screen.orientation.lock("landscape");
    return true;
  } catch {
    return false;
  }
}
export const upright = () => !!sign && !fine && flat.matches;

export function landscape() {
  if (!handheld() || sign) return;
  sign = document.getElementById("turn");
  const show = () => sign.hidden = !upright();
  sign.querySelector("button").onclick = () => (fine = true, show());
  flat.addEventListener?.("change", show);
  addEventListener("resize", show);
  show();
}
export function onTap(tries = 5) {
  if (!handheld()) return;
  let busy = false;
  const tap = async (e) => {
    if (busy || e.target.closest?.("#turn button,#full")) return;
    busy = true;
    if (await widen() || --tries < 1) removeEventListener("pointerup", tap);
    busy = false;
  };
  addEventListener("pointerup", tap);
}
