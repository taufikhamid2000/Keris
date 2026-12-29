import { P } from "./profile.js";
import { say } from "./words.js";
const { min, max, sqrt } = Math, KEY = "keris-picture", ORDER = ["auto", "sharp", "smooth"];
const MODES = {
  auto: { name: "Auto", frame: 19, gpu: 15.2, low: 0.62, high: 2 },
  sharp: { name: "Sharp", frame: 34, gpu: 28, low: 1.3, high: 2.5 },
  smooth: { name: "Smooth", frame: 19, gpu: 12, low: 0.5, high: 1 }
};

export function picture(gl, apply) {
  let mode = "auto", scale = 1, cap = Infinity, rest = 0, skip = 10, drop = null, stuck = 0, wait = 40, probe = null, n = 0;
  try {
    mode = MODES[localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : "auto";
  } catch {
  }
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2"), gpu = [], frames = [];
  const middle = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  const top = () => max(1, min(MODES[mode].high, devicePixelRatio || 1, sqrt(P.pixels / (innerWidth * innerHeight)))), high = () => mode === "smooth" ? 1 : top();
  const low = () => min(MODES[mode].low, high());
  const set = (to) => {
    const next = max(low(), min(high(), to));
    gpu.length = frames.length = 0;
    skip = 10;
    if (Math.abs(next - scale) < 0.02) return;
    scale = next;
    apply(scale);
  };
  const tune = () => {
    if (gpu.length < 7) return;
    const ms = middle(gpu), want = max(ms > 60 && mode !== "sharp" ? 0.45 : low(), scale * sqrt(MODES[mode].gpu / ms));
    gpu.length = 0;
    if (want < scale * 0.95 || want > scale * 1.07) set(want > scale ? min(want, scale * 1.08) : want);
  };
  const pace = (ms) => {
    if (ms > 400) return;
    frames.push(ms);
    if (frames.length < 45) return;
    const m = middle(frames), goal = MODES[mode].frame;
    frames.length = 0;
    if (rest > 0 && --rest === 0) cap = Infinity;
    if (stuck > 0) stuck--;
    if (drop && m > drop.ms * 0.93) {
      if (scale > low() + 0.02) return set(scale * 0.8);
      stuck = 25;
      const back = drop.scale;
      drop = null;
      return set(back);
    }
    drop = null;
    if (m > goal * 1.12) {
      if (stuck || scale <= low()) return;
      drop = { ms: m, scale };
      cap = scale * 0.95;
      rest = wait;
      wait = min(640, wait * 2);
      set(scale * max(0.75, sqrt(goal / m)));
    } else if (!stuck && m < goal * 0.95 && scale < min(cap, high()) - 0.02) set(min(cap, scale * 1.15));
  };
  const start = (ms) => {
    if (skip > 0) return void skip--;
    if (!timer) return pace(ms);
    if (probe) {
      if (!gl.getQueryParameter(probe, gl.QUERY_RESULT_AVAILABLE)) return;
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(probe, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(probe);
      probe = null;
      return tune();
    }
    if (++n % 9) return;
    probe = gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT, probe);
    return true;
  };
  const end = () => gl.endQuery(timer.TIME_ELAPSED_EXT);

  const box = document.getElementById("tools"), full = document.getElementById("full"), pick = document.getElementById("pick"), whole = matchMedia("(display-mode: fullscreen)");
  const label = () => {
    pick.textContent = say(MODES[mode].name);
    pick.title = `${say("Picture")}: ${say(MODES[mode].name)}`;
    pick.setAttribute("aria-label", pick.title);
  };
  const seen = () => {
    const on = !!document.fullscreenElement;
    full.hidden = !document.fullscreenEnabled || !on && whole.matches;
    full.title = say(on ? "Leave full screen" : "Full screen");
    full.setAttribute("aria-label", full.title);
    full.classList.toggle("on", on);
  };
  pick.onclick = () => {
    pick.blur();
    mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
    try {
      localStorage.setItem(KEY, mode);
    } catch {
    }
    cap = Infinity;
    rest = stuck = 0;
    wait = 40;
    drop = null;
    label();
    set(mode === "sharp" ? high() : min(scale, high()));
  };
  full.onclick = () => {
    full.blur();
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" }))?.catch?.(() => {
    });
  };
  document.addEventListener("fullscreenchange", seen);
  whole.addEventListener?.("change", seen);
  label();
  seen();
  box.hidden = false;
  if (mode === "sharp") set(high());
  return { start, end };
}
