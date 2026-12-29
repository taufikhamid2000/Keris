import { say } from "./words.js";
const flat = matchMedia("(orientation: portrait)");
export const handheld = () => !matchMedia("(any-pointer: fine)").matches && navigator.maxTouchPoints > 0;
let sign = null, fine = false;

export async function widen() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement) await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen?.());
    if (handheld()) await screen.orientation?.lock?.("landscape");
  } catch {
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
export const onTap = () => handheld() && addEventListener("pointerup", (e) => e.target.closest?.("#turn button,#full") || widen(), { once: true });
