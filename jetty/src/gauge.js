import * as THREE from "three";
import { haunt } from "./spirit.js";
import { say } from "./words.js";
const { min, max, abs } = Math, v = new THREE.Vector3();
const CSS = `#health{order:-1;opacity:0;transition:opacity .4s;pointer-events:none}
#health i{position:absolute;inset:0;background:#d9553f;transform-origin:left}
#health i:first-child{background:#f4e6c8}
#health.last{box-shadow:0 0 0 2px #ffd79a,0 0 12px 3px #ffd79a}
#pain{position:fixed;inset:0;background:radial-gradient(ellipse at center,#5a0a0000 45%,#6a0d06cc);opacity:0;pointer-events:none}
#pips{position:fixed;left:0;top:0;display:flex;gap:4px;opacity:0;transition:opacity .2s;pointer-events:none;filter:drop-shadow(0 1px 2px #000)}
#pips i{width:9px;height:9px;transform:rotate(45deg);background:#f4e6c8;border:1px solid #1a1410}
#pips.lock::before{content:"";position:absolute;inset:-7px -9px;border:2px solid #ffd79a;border-width:0 2px;border-radius:9px}
#pips.open i{background:#ffc02e;box-shadow:0 0 8px 2px #ffc02e}
#pips i.off,#pips.open i.off{background:#0007;box-shadow:none}
#close{position:fixed;left:0;right:0;bottom:calc(74px + env(safe-area-inset-bottom));margin:auto;box-sizing:border-box;width:min(340px,72vw);padding:12px 18px;border-radius:12px;background:#080c0ecc;color:#f4ead6;text-align:center;font-size:16px;opacity:0;transition:opacity .25s;pointer-events:none}
#close.on{opacity:1}
#close div{position:relative;height:9px;margin:2px 0 9px;border-radius:5px;background:#26323a}
#close i{position:absolute;inset:0;border-radius:5px;background:#d9553f;transform-origin:left}
#close u{position:absolute;top:-4px;width:2px;height:17px;background:#ffd79a}
#threat i{position:fixed;top:42%;width:22px;height:22px;margin-top:-11px;border:solid #ff5a3c;border-width:6px 0 0 6px;filter:drop-shadow(0 0 3px #000) drop-shadow(0 0 2px #000);opacity:0;transition:opacity .08s;pointer-events:none}
#threat i:first-child{left:calc(20px + env(safe-area-inset-left));transform:rotate(-45deg)}
#threat i:last-child{right:calc(20px + env(safe-area-inset-right));transform:rotate(135deg)}
#threat i.on{opacity:1}
#spirit{position:fixed;left:0;right:0;bottom:calc(76px + env(safe-area-inset-bottom));margin:auto;width:170px;color:#ffd79a;text-align:center;font-size:15px;font-weight:600;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .2s;pointer-events:none}
#spirit.on{opacity:1}
#spirit div{height:8px;margin-top:3px;border-radius:4px;background:#0009;overflow:hidden}
#spirit i{display:block;height:100%;background:#ffc84a;transform-origin:left}
#spirit.ending{color:#ff8a6a;animation:ending .4s infinite alternate}
#spirit.ending i{background:#ff5a3c}
@keyframes ending{to{opacity:.45}}
#moves h1{margin-left:16px}
#moves nav button{flex-wrap:wrap;gap:0 6px}
#moves em{flex-basis:100%;text-align:left}
body.now #spirit,body.now #threat,body.now #health,body.now #pips,body.now #close,body.clean #health{display:none}`;

export function gauges() {
  const style = document.createElement("style"), [box, red, pips, card, threat, spirit] = ["health", "pain", "pips", "close", "threat", "spirit"].map((id) => Object.assign(document.createElement("div"), { id }));
  style.textContent = CSS;
  document.head.append(style);
  document.getElementById("vitals").append(box);
  document.body.append(red, pips, card, threat, spirit);
  box.innerHTML = "<i></i><i></i>";
  threat.innerHTML = "<i></i><i></i>";
  spirit.innerHTML = "<span></span><div><i></i></div>";
  card.innerHTML = "<div><i></i><u></u></div><span></span>";
  return { box, red, pips, card, threat, spirit };
}

export function spend(s, dt) {
  const { h } = s;
  if (h.health < s.had - 0.01) s.held = 0.5;
  s.had = h.health;
  if ((s.held -= dt) < 0) s.pale -= dt * 0.7;
  s.pale = max(s.pale, s.had);
}

function warn(s, cam) {
  const { h } = s, from = [false, false];
  if (h.mode === s.mode && !s.down) for (const f of s.foes) {
    if (!f.on || f.st !== "wind" || f.done) continue;
    v.set(f.b.x, f.b.y + 1.1, f.b.z).applyMatrix4(cam.matrixWorldInverse);
    const side = +(v.x > 0), ahead = v.z < 0;
    if (ahead && abs(v.applyMatrix4(cam.projectionMatrix).x) < 0.97) continue;
    from[side] = true;
    if (!f.cued) f.cued = true, h.heard?.push({ cue: "threat", pan: side ? 0.85 : -0.85 });
  }
  from.forEach((on, i) => s.threat.children[i].classList.toggle("on", on));
}

function score(s) {
  const { n, was, who } = s.lost, part = (v) => max(1, Math.round(v * 100)), [bar, mark] = s.card.firstElementChild.children;
  bar.style.transform = `scaleX(${1 - n})`;
  mark.hidden = was === undefined;
  mark.style.left = `${(1 - min(was ?? 1, n)) * 100}%`;
  s.card.lastElementChild.textContent = say(who ? "%1 had %2% left." : "They had %2% left.").replace("%1", who).replace("%2", part(n)) + (was === undefined ? "" : " " + (n < was ? say("Your best yet.") : say("Your best: %1%.").replace("%1", part(was))));
}

function target(s, cam) {
  const f = s.h.mode === s.mode && !s.down && s.target?.on && !s.target.down ? s.target : null;
  s.pips.style.opacity = +!!f;
  s.pips.classList.toggle("open", !!f && /^(dizzy|open)$/.test(f.st));
  s.pips.classList.toggle("lock", !!f && s.locked === f);
  if (!f) return;
  const n = min(6, f.full);
  if (s.pips.children.length !== n) s.pips.innerHTML = "<i></i>".repeat(n);
  [...s.pips.children].forEach((o, i) => o.classList.toggle("off", i >= Math.ceil(f.hp / f.full * n)));
  v.set(f.b.x, f.b.y + 1.76, f.b.z).project(cam);
  s.pips.style.transform = `translate(calc(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px - 50%),${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`;
}

export function show(s, cam) {
  const { h } = s;
  warn(s, cam);
  haunt(s, cam);
  const [strip, bar] = s.box.children;
  s.box.classList.toggle("last", s.safe > 0);
  strip.style.transform = `scaleX(${s.pale})`;
  s.box.style.opacity = +(h.health < 0.995 || h.mode === s.mode);
  bar.style.transform = `scaleX(${h.health})`;
  const shut = h.mode === s.mode && !!s.down && s.down.t > 0.5 && !s.down.sent && !!s.lost;
  if (shut !== s.card.classList.contains("on")) {
    s.card.classList.toggle("on", shut);
    if (shut) score(s);
  }
  target(s, cam);
}
