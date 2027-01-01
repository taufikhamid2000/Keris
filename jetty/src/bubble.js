import { Vector3 } from "three";
import { shown } from "./dial.js";
const { min, max, abs, tan, PI } = Math, SHORT = 62, PACE = 0.06;

const busy = () => ["place", "pitis", "task", "wanted", "keys", "hint", "raga"].map((id) => document.getElementById(id)).filter((o) => o && getComputedStyle(o).opacity > 0.05).map((o) => o.getBoundingClientRect()).filter((r) => r.width).sort((a, b) => a.top - b.top);
const split = (text) => {
  const out = [];
  for (const s of text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text]) {
    if (out.length && (out.at(-1) + s).length <= SHORT) out[out.length - 1] += s;
    else out.push(s);
  }
  return out.map((s) => s.trim()).filter(Boolean);
};

export function bubble() {
  const box = document.createElement("div"), style = document.createElement("style"), at = new Vector3();
  style.textContent = `#bubble{position:fixed;left:0;top:0;width:max-content;max-width:min(210px,52vw);padding:6px 11px;border-radius:12px;background:#080c0ecc;font-size:14px;line-height:1.35;text-align:center;opacity:0;transition:opacity .3s;pointer-events:none}
#bubble b{display:block;font-size:11px;font-weight:600;color:#ffd79a}
#bubble::after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-top-color:#080c0ecc;border-bottom:0}
#bubble.away::after{display:none}
@media (pointer:coarse){#bubble{font-size:13px}}`;
  document.head.append(style);
  box.id = "bubble";
  document.body.append(box);
  let now = null, w = 0, h = 0;
  const show = () => {
    const [name, text] = [document.createElement("b"), document.createElement("span")];
    name.textContent = now.who.name?.split(",")[0] ?? "";
    text.textContent = now.parts[now.i];
    box.replaceChildren(name, text);
    now.left = max(now.i || now.parts.length > 1 ? 0 : now.least, 1.4 + now.parts[now.i].length * PACE);
    w = box.offsetWidth / 2;
    h = box.offsetHeight;
  };
  const step = (cam, dt) => {
    if (!now) return;
    if ((now.left -= dt) < 0) {
      if (++now.i < now.parts.length) show();
      else return stop();
    }
    const { who } = now, t = tan(cam.fov * PI / 360);
    at.set(who.x, who.y + (who.tall ?? 1.5) + 0.32, who.z).applyMatrix4(cam.matrixWorldInverse);
    const deep = max(0.1, -at.z), sx = at.x / (deep * t * cam.aspect), behind = at.z > -0.1, away = behind || abs(sx) > 1.05;
    const W = innerWidth, H = innerHeight, side = behind ? (at.x < 0 ? -9 : 9) : sx;
    const x = min(W - w - 10, max(w + (shown() ? 140 : 10), (side + 1) / 2 * W)), over = away ? H * 0.3 : min(H * 0.36, max(h + 74, (1 - at.y / (deep * t)) / 2 * H - 8));
    const y = busy().reduce((y, r) => x + w > r.left - 6 && x - w < r.right + 6 && y > r.top - 6 && y - h < r.bottom + 6 ? r.bottom + 8 + h : y, over);
    box.classList.toggle("away", away);
    box.style.opacity = +!(away && now.rank === 0);
    box.style.transform = `translate(${Math.round(x - w)}px,${Math.round(y - h)}px)`;
  };
  const stop = () => {
    now = null;
    box.style.opacity = 0;
  };
  return {
    say(who, text, rank = 0, least = 0) {
      if (now && now.rank > rank) return 0;
      now = { who, parts: split(text), i: 0, rank, least };
      show();
      return now.parts.reduce((t, q) => t + 1.5 + q.length * PACE, 0);
    },
    step,
    stop,
    get who() {
      return now?.who ?? null;
    },
    get rank() {
      return now?.rank ?? -1;
    }
  };
}
