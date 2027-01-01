import { REST } from "./pusaka.js";
import { PORTS } from "./berths.js";
import { BRIDGE, FOOTBRIDGE, HOUSES } from "./plan.js";
import { bank, chance, FIELDS, HILLS, ISLES, jungle, noise, PLACES, plotAt, RIVER, ROADS, SHORE, shoreline } from "./map.js";
import { face, icon } from "./icons.js";
import { keyName } from "./keys.js";
import { say } from "./words.js";
import { flow } from "./current.js";
import { WAYS } from "./lorong.js";
import { WRECK } from "./wreck.js";
const { abs, cos, hypot, max, min, PI, round, sin } = Math, X0 = -1000, Z0 = -1010, W = 2000, H = 1350;
const ICON = { keris: "M4 3L9 3L10 6L13 8L12 11L15 13L14 16L20 22L11 17L12 14L8 12L9 9L5 7Z", ship: "M1 14H23L19 21H5ZM4 4C7 5 10 5 12 4V12H4ZM13.5 6C15.5 6.6 17.5 6.6 19 6V12H13.5Z", horse: "M6 23L6 19C7 15 11 14 10 11L6 14L2 11L8 4L10 0L12 4C19 5 21 13 20 23Z", boat: "M1 14L23 14L18 21L6 21ZM11 1L11 12L4 12ZM13 4L20 12L13 12Z" }, INK = "#4a3422", PAPER = "#e6d4aa", SEA = "#b3c2b1", NASKH = '"Noto Naskh Arabic","Amiri","Scheherazade New","Traditional Arabic","Geeza Pro",serif', ROOF = "#8d4a2c";
const TAGS = [["The jetty", 32, 36, 0], ["The kampung", 40, -46, 0], ["The mosque", -58, 24, 1], ["The palace", -10, -196, 0.5], ["Melaka River", 6, -452, 0.5], ["Upeh", -330, -196, 0.5], ["Bunga Raya", -68, -300, 0], ["The rice fields", 163, -626, 0.5], ["Bukit Cina", 446, -742, 0.5], ["Hilir", 392, -112, 0.5], ["The jungle", -62, -962, 0.5]];

function draw(world) {
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  g.translate(-X0, -Z0);
  const line = (p, close) => {
    g.beginPath();
    p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z));
    if (close) g.closePath();
  }, points = (l) => Array.from({ length: l.n }, (_, i) => [l.p[i * 3], l.p[i * 3 + 1], l.p[i * 3 + 2]]), stroke = (color, w, a = 1) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.globalAlpha = a;
    g.stroke();
    g.globalAlpha = 1;
  }, fill = (color, a = 1) => {
    g.fillStyle = color;
    g.globalAlpha = a;
    g.fill();
    g.globalAlpha = 1;
  };
  g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < 260; i++) {
    const x = X0 + chance(i, 1) * W, z = Z0 + chance(i, 2) * H, r = 40 + chance(i, 3) * 190;
    const s = g.createRadialGradient(x, z, 0, x, z, r);
    s.addColorStop(0, i % 3 ? "rgba(150,108,52,.055)" : "rgba(255,246,216,.1)");
    s.addColorStop(1, "rgba(150,108,52,0)");
    g.fillStyle = s;
    g.fillRect(x - r, z - r, r * 2, r * 2);
  }
  const coast = points(SHORE), sea = [...coast, [2000, 900], [-2000, 900]];
  g.save();
  line(sea, true);
  g.clip();
  line(sea, true);
  fill(SEA);
  const isle = ([a, b, r], more) => {
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const u = i / 48 * 2 * PI, d = r + more + 9 * noise(cos(u) * 2 + a, sin(u) * 2);
      g.lineTo(a + cos(u) * d / 0.86, b + sin(u) * d);
    }
  };
  for (const d of [46, 34, 24, 15, 7]) for (const [w, color, a] of [[d * 2 + 1.5, INK, 0.4], [d * 2, SEA, 1]]) {
    line(coast);
    stroke(color, w, a);
    for (const s of ISLES) isle(s, 0), stroke(color, w, a);
  }
  for (let i = 0; i < 150; i++) {
    const x = X0 + chance(i, 5) * W, z = 60 + chance(i, 6) * 280;
    if (shoreline(x, z) > -60) continue;
    g.beginPath();
    g.moveTo(x - 9, z);
    g.quadraticCurveTo(x - 4.5, z - 5, x, z);
    g.quadraticCurveTo(x + 4.5, z - 5, x + 9, z);
    stroke(INK, 1.1, 0.3);
  }
  for (let x = X0 + 60; x < X0 + W; x += 115) for (let z = 70; z < Z0 + H - 20; z += 62) {
    const [u, v] = flow(x, z), k = hypot(u, v);
    if (k < 0.35 || ISLES.some(([a, b, r]) => hypot(a - x, b - z) < r + 45)) continue;
    const c = u / k, s = v / k, at = (a, b) => [x + c * a - s * b, z + s * a + c * b];
    line([at(-17, 0), at(17, 0)]);
    stroke("#3d6a78", 2.2, 0.55);
    line([at(9, -6), at(17, 0), at(9, 6)]);
    stroke("#3d6a78", 2.2, 0.55);
  }
  for (const s of ISLES) isle(s, 0), fill(PAPER), stroke(INK, 2.4);
  g.restore();
  line(coast);
  stroke(INK, 2.6);
  for (const [dx, color] of [[3.4, INK], [0, SEA]]) {
    const p = points(RIVER);
    for (let i = 0; i < p.length - 1; i++) {
      if (dx && p[i][1] > -14) continue;
      line([p[i], p[i + 1]]);
      stroke(color, p[i][2] * 2 + dx);
    }
  }
  for (let x = FIELDS.x0 + 13; x < FIELDS.x1; x += 27) for (let z = FIELDS.z0 + 8; z < FIELDS.z1; z += 17) {
    const p = plotAt(x, z);
    if (!p) continue;
    g.beginPath();
    g.rect(p.a, p.b, 27, 17);
    fill(p.wet ? "#8fa86a" : "#b9b56c", 0.5);
    stroke(INK, 1, 0.45);
    for (let k = 0; k < 6; k++) line([[p.a + 4 + k * 3.8, p.b + 12], [p.a + 4 + k * 3.8, p.b + 6]]), stroke("#4f6a2c", 1.2, 0.55);
  }
  for (const [a, b, r, h] of HILLS) for (let k = 0; k < 4; k++) {
    const d = r * (0.16 + k * 0.17), n = round(d * 0.42);
    for (let i = 0; i < n; i++) {
      const u = (i + chance(i, k + 7) * 0.6) / n * 2 * PI, l = r * 0.09 * (0.7 + chance(i, k) * 0.6), x = a + cos(u) * d, z = b + sin(u) * d * 0.86;
      if (road(x, z)) continue;
      line([[x, z], [x + cos(u) * l, z + sin(u) * l]]);
      stroke(INK, h > 35 ? 2 : 1.5, (h > 35 ? 0.62 : 0.34) * (sin(u) > -0.2 ? 1 : 0.5));
    }
  }
  const near = HOUSES.map((h) => [h.x, h.z]);
  for (let i = 0; i < W / 19; i++) for (let j = 0; j < (H - 330) / 19; j++) {
    const x = X0 + (i + 0.15 + 0.7 * chance(i, j)) * 19, z = Z0 + (j + 0.15 + 0.7 * chance(j, i + 3)) * 19, k = jungle(x, z);
    if (k < 0.3 + chance(i + 9, j) * 0.4 || shoreline(x, z) < 12 || bank(x, z) < 9 || road(x, z) || near.some(([a, b]) => Math.abs(a - x) < 10 && Math.abs(b - z) < 10)) continue;
    const s = 5.4 + chance(i, j + 5) * 3.4;
    line([[x, z + s * 0.4], [x, z + s * 1.25]]);
    stroke(INK, 1.4, 0.8);
    g.beginPath();
    for (const [u, v, r] of [[-0.55, 0, 0.6], [0.55, 0.02, 0.6], [0, -0.5, 0.72]]) g.moveTo(x + (u + r) * s, z + v * s), g.arc(x + u * s, z + v * s, r * s, 0, 2 * PI);
    stroke(INK, 1.5, 0.75);
    fill(chance(i, j) < 0.5 ? "#7d9257" : "#6a834b");
  }
  for (const { line: l, wide } of ROADS) line(points(l)), stroke(INK, wide * 2 + 2.6, 0.75);
  for (const { line: l, wide } of ROADS) line(points(l)), stroke("#f0dfb6", wide * 2 + 0.4);
  const roof = (x, z, w, d, yaw, color = ROOF) => {
    g.save();
    g.translate(x, z);
    g.rotate(-yaw);
    g.beginPath();
    g.rect(-w / 2, -d / 2, w, d);
    fill(color);
    stroke(INK, 1.2);
    line([[-w / 2, 0], [w / 2, 0]]);
    stroke("#e0b083", 1, 0.7);
    g.restore();
  };
  for (const h of HOUSES) roof(h.x, h.z, h.w * 1.12, h.d * 1.12, h.yaw, h.kind === "lapak" ? "#b98b52" : ROOF);
  for (const r of world.roofs) if (r.x1 > -58 && r.x0 < 20 && r.z0 > -190 && r.x1 - r.x0 > 2.4 && r.z1 - r.z0 > 2.4) roof((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, r.x1 - r.x0, r.z1 - r.z0, 0);
  for (const [a, b, w] of [[[BRIDGE.x0 - 3, BRIDGE.z], [BRIDGE.x1 + 2, BRIDGE.z], 6], [FOOTBRIDGE.a, FOOTBRIDGE.b, 4], [[0, -26], [0, 14], 5], ...PORTS.map((p) => [[p.x, p.z0], [p.x, p.z1], 4])]) line([a, b]), stroke(INK, w + 3), stroke("#a2744a", w);
  const ship = (x, z, s, way = 1) => {
    g.save();
    g.translate(x, z);
    g.scale(s * way, s);
    line([[-13, 0], [-9, 6], [9, 6], [14, -2], [7, 0]], true);
    fill("#7d4c2d");
    stroke(INK, 1.4);
    for (const [u, v, w] of [[-5, 15, 7], [4, 19, 8]]) {
      g.beginPath();
      g.moveTo(u, 0);
      g.lineTo(u, -v - 2);
      g.quadraticCurveTo(u + w, -v * 0.6, u + w - 1, -3);
      g.lineTo(u, -3);
      fill("#ecdcb2");
      stroke(INK, 1.2);
    }
    g.restore();
  };
  for (const [x, z, s, w] of [[-9, 0, 1.1, 1], [-330, 175, 1.6, 1], [-210, 268, 1.7, -1], [330, 236, 1.6, 1], [500, 292, 1.7, -1], [-520, 128, 1.5, -1]]) ship(x, z, s, w);
  g.save();
  g.translate(-10.6, -142);
  for (const [w, y, h] of [[44, 6, 14], [30, -6, 13], [17, -17, 13]]) {
    line([[-w / 2, y], [-w / 2 + 6, y - h], [w / 2 - 6, y - h], [w / 2, y]], true);
    fill(ROOF);
    stroke(INK, 1.8);
  }
  g.restore();
  g.save();
  g.translate(-41, -47);
  for (const [w, y, h] of [[25, 6, 9], [17, -2, 8], [9, -9, 10]]) {
    line([[-w / 2, y], [0, y - h - 3], [w / 2, y]], true);
    fill("#a4603a");
    stroke(INK, 1.6);
  }
  g.restore();
  g.beginPath();
  g.arc(372, -492, 5, 0, 2 * PI);
  fill(SEA);
  stroke(INK, 2.4);
  g.save();
  g.translate(845, 205);
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8, r = i % 4 ? i % 2 ? 38 : 56 : 92, u = PI / 16 * (i % 4 ? 1 : 1.2);
    for (const s of [-1, 1]) {
      line([[0, 0], [sin(a) * r, -cos(a) * r], [sin(a + s * u) * r * 0.3, -cos(a + s * u) * r * 0.3]], true);
      fill(s > 0 ? "#7c4a2c" : "#ecdcb2");
      stroke(INK, 1.1);
    }
  }
  g.beginPath();
  g.arc(0, 0, 64, 0, 2 * PI);
  stroke(INK, 1.4, 0.7);
  g.restore();
  g.fillStyle = INK;
  g.textAlign = "center";
  g.font = "600 34px Georgia,serif";
  g.fillText(say("N"), 845, 102);
  g.font = "italic 400 38px Georgia,serif";
  g.globalAlpha = 0.62;
  "SELAT MELAKA".split("").forEach((q, i) => g.fillText(q, -452 + i * 45, 226 + 7 * sin(i * 0.55)));
  g.globalAlpha = 1;
  g.font = "400 66px Georgia,serif";
  g.fillText("MELAKA", -808, 236);
  g.font = `400 54px ${NASKH}`;
  g.fillText("ملاک", -808, 166);
  g.font = "400 42px Georgia,serif";
  g.fillText("1511", -808, 290);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const edge = g.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, W * 0.62);
  edge.addColorStop(0, "rgba(96,60,24,0)");
  edge.addColorStop(1, "rgba(80,48,18,.5)");
  g.fillStyle = edge;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = INK;
  for (const [m, w] of [[14, 5], [26, 1.6]]) g.lineWidth = w, g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  return c;
}
const road = (x, z) => ROADS.some(({ line, wide }) => line.far(x, z, 9) < wide + 6);

export async function loadPeta({ world }) {
  const box = document.createElement("div"), style = document.createElement("style"), button = document.getElementById("chart");
  style.textContent = `#map{position:fixed;inset:0;display:flex;overflow:hidden;touch-action:none;cursor:grab;background:#0a0d0eed;z-index:4;opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s}
#map.on{opacity:1;visibility:visible}
#map .sheet{position:relative;flex:none;margin:auto;height:calc(var(--z,1)*max(56vh,min(100vh - 20px,(100vw - 20px)*.675)));aspect-ratio:${W}/${H};box-shadow:0 10px 60px #000c;background:${PAPER}}
#map canvas{display:block;width:100%;height:100%}
#map .tag,#map .at{position:absolute;white-space:nowrap;pointer-events:none}
#map .tag{font:italic 600 clamp(11px,2.1vh,20px)/1 Georgia,serif;color:#3a2614;text-shadow:0 0 3px #ecdcb4,0 0 3px #ecdcb4,0 0 6px #ecdcb4,0 0 6px #ecdcb4}
#map .at i{position:absolute;left:-12px;top:-12px;width:20px;height:20px;border-radius:50%;border:2px solid #fff4d8;background:#6b3f1f;box-shadow:0 1px 4px #0008}
#map .at i svg{display:block;margin:3px;fill:#fff4d8}
#map .me svg{position:absolute;left:-17px;top:-17px;overflow:visible;filter:drop-shadow(0 1px 2px #0009)}
#map .me b{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:#c8371f55;animation:ping 1.8s infinite}
@keyframes ping{from{transform:scale(.4)}to{transform:scale(1.7);opacity:0}}
#map .goal svg{position:absolute;left:-14px;top:-35px;filter:drop-shadow(0 1px 2px #0009)}
#map.aim::after{content:"";position:fixed;left:var(--cx,50%);top:var(--cy,50%);width:26px;height:26px;margin:-13px 0 0 -13px;pointer-events:none;background:linear-gradient(#3a2614,#3a2614) center/2px 100% no-repeat,linear-gradient(#3a2614,#3a2614) center/100% 2px no-repeat}
#today{position:fixed;left:calc(12px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top));width:min(330px,46vw);max-height:calc(100dvh - 84px);display:flex;flex-direction:column;border-radius:14px;background:#0c1114e8;border:1px solid #f4e6c860;color:#f4ead6;overflow:hidden;touch-action:pan-y;cursor:default}
#today>button{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:0;background:none;color:#ffd79a;font:600 15px system-ui;text-align:left;cursor:pointer}
#today>button span{flex:1}#today em{font-style:normal;opacity:.85}#today>button i{font-style:normal}
#today nav{display:flex;flex-direction:column;overflow-y:auto;padding:0 6px}
#today nav button{display:flex;align-items:center;gap:10px;min-height:40px;padding:5px 10px;border:0;border-radius:9px;background:none;color:inherit;font:500 15px/1.25 system-ui;text-align:left;cursor:pointer}
#today nav button span{flex:1}#today nav button.picked{color:#ffc83d}#today nav button.sel{background:#ffd79a;color:#181a1b}#today nav button:disabled{opacity:.55}
#today p{margin:4px 16px 12px;color:#c9c0ac;font-size:13px;line-height:1.35}
@media (max-height:480px){#today nav button{min-height:36px;font-size:14px}#today p{margin-bottom:8px}}
@media (orientation:portrait){#today{width:min(330px,calc(100vw - 110px))}}
#map .way i{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:#c8371f}
#map .way b{position:absolute;left:7px;top:-.5em;display:none}
#map .left b{left:auto;right:7px}
#map.near .way b{display:inline}
#map .do{position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:flex-end;gap:8px}
#map .do button{height:44px;padding:0 16px;border-radius:22px;border:1px solid #f4e6c8a0;background:#0c1114e8;color:#fff4de;font:600 14px system-ui;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#map .do button:active{background:#ffd79a;color:#181a1b}
#map .near{position:fixed;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));display:flex;gap:8px}
#map .near button{width:46px;height:46px;padding:0;border-radius:50%;border:1px solid #f4e6c8a0;background:#0c1114e8;color:#fff4de;cursor:pointer;touch-action:manipulation}
#map .near button:active{background:#ffd79a;color:#181a1b}
#map .do b{color:#ffd79a;margin-right:6px}
body.now #chart{display:none!important}`;
  document.head.append(style);
  box.id = "map";
  const sheet = document.createElement("div"), tools = document.createElement("div"), place = (o, x, z) => {
    o.style.left = (max(X0 + 20, min(X0 + W - 20, x)) - X0) / W * 100 + "%";
    o.style.top = (z - Z0) / H * 100 + "%";
  }, at = (kind, name) => {
    const o = document.createElement("div");
    o.className = "at " + kind;
    if (name) o.title = say(name);
    o.innerHTML = name ? `<i><svg width="14" height="14" viewBox="0 0 24 24"><path d="${ICON[kind]}"/></svg></i>` : '<b></b><svg width="34" height="34" viewBox="-17 -17 34 34"><path d="M0-14L10 11L0 5L-10 11Z" fill="#c8371f" stroke="#fff4d8" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    return o;
  };
  sheet.className = "sheet";
  tools.className = "do";
  const horse = at("horse", "Horse"), boat = at("boat", "Sampan"), ship = at("ship", "Your ship"), keris = at("keris", "The keris"), flag = Object.assign(document.createElement("div"), { className: "at goal", hidden: true, innerHTML: `<svg width="28" height="36" viewBox="0 0 28 36"><path d="M14 35C10 27 2 21 2 13A12 12 0 0 1 26 13C26 21 18 27 14 35Z" fill="#2fb7a8" stroke="#0d3b38" stroke-width="2"/><path d="M10 6V20M10 7H19L16.5 10L19 13H10" fill="none" stroke="#f4fffd" stroke-width="2.2"/></svg>` }), goal = Object.assign(document.createElement("div"), { className: "at goal", innerHTML: `<svg width="28" height="36" viewBox="0 0 28 36"><path d="M14 35C10 27 2 21 2 13A12 12 0 0 1 26 13C26 21 18 27 14 35Z" fill="#ffc83d" stroke="#5a3418" stroke-width="2"/><path d="M14 6.5L16 11L20.8 11.4L17.2 14.6L18.3 19.3L14 16.8L9.7 19.3L10.8 14.6L7.2 11.4L12 11Z" fill="#5a3418"/></svg>` }), me = at("me");
  for (const [name, x, z, k] of TAGS) {
    const o = document.createElement("div");
    o.className = "tag";
    o.textContent = say(name);
    o.style.transform = `translate(${-k * 100}%,-50%)`;
    place(o, x, z);
    sheet.append(o);
  }
  const wreck = Object.assign(document.createElement("div"), { className: "tag" });
  sheet.append(wreck, boat, ship, keris, horse, goal, flag, me);
  place(keris, REST.x, REST.z);
  place(wreck, WRECK.x, WRECK.z);
  const press = (key, name, go) => {
    const b = document.createElement("button");
    const i = icon(name);
    b.innerHTML = `<b class="talkKey"></b>${i?.svg ?? say(name)}`;
    b.setAttribute("aria-label", say(name));
    b.firstChild.dataset.key = key;
    b.onclick = go;
    tools.append(b);
    return b;
  };
  const near = document.createElement("div");
  near.className = "near";
  box.append(sheet, tools, near);
  document.body.append(box);
  let mark = null;
  const put = (x, y) => {
    const r = sheet.getBoundingClientRect(), u = X0 + (x - r.left) / r.width * W, v = Z0 + (y - r.top) / r.height * H;
    if (u < X0 || u > X0 + W || v < Z0 || v > Z0 + H) return;
    const p = flag.firstChild.getBoundingClientRect();
    mark = !flag.hidden && x > p.left - 4 && x < p.right + 4 && y > p.top - 4 && y < p.bottom + 4 ? null : [Math.round(u), Math.round(v)];
    h?.heard?.push("knock");
    show();
  };
  let h = null, cam = null, on = false, page = null, clock = 0, was = null, held = [];
  let z = matchMedia("(pointer:coarse)").matches ? 2 : 1, slid = 0, vx = 0, vy = 0, beat = 0;
  const pan = (x, y) => {
    box.scrollLeft -= x;
    box.scrollTop -= y;
  };
  let cx = innerWidth / 2, cy = innerHeight / 2;
  const cross = (x, y) => {
    cx = max(16, min(innerWidth - 16, x));
    cy = max(16, min(innerHeight - 16, y));
    box.style.setProperty("--cx", cx + "px");
    box.style.setProperty("--cy", cy + "px");
  };
  const steer = (x, y, first) => {
    const go = () => {
      const a = box.scrollLeft, b = box.scrollTop;
      box.scrollLeft += x;
      box.scrollTop += y;
      x -= box.scrollLeft - a;
      y -= box.scrollTop - b;
      if (abs(x) < 1) x = 0;
      if (abs(y) < 1) y = 0;
    }, slip = () => {
      const a = cx, b = cy;
      cross(cx + x, cy + y);
      x -= cx - a;
      y -= cy - b;
    };
    first ? (slip(), go()) : (go(), slip());
  };
  const ASIDE = [[0, 0], ...[25, 38, 52, 66].flatMap((d) => [[-d, 0], [d, 0], [0, -d], [-d, -d], [d, -d]])];
  const apart = () => {
    const taken = [goal, flag].filter((o) => !o.hidden).map((o) => o.firstChild.getBoundingClientRect());
    for (const o of [horse, keris, ship, boat]) {
      o.style.transform = "";
      if (o.hidden) continue;
      const r = o.firstChild.getBoundingClientRect(), hits = ([x, y]) => taken.some((q) => r.left + x < q.right - 1 && r.right + x > q.left + 1 && r.top + y < q.bottom - 1 && r.bottom + y > q.top + 1);
      const [x, y] = ASIDE.find((d) => !hits(d)) ?? [0, 0];
      if (x || y) o.style.transform = `translate(${x}px,${y}px)`;
      taken.push(o.firstChild.getBoundingClientRect());
    }
  };
  const zoom = (to, cx = innerWidth / 2, cy = innerHeight / 2) => {
    const a = sheet.getBoundingClientRect(), u = (cx - a.left) / a.width, v = (cy - a.top) / a.height;
    z = max(1, min(6, to));
    box.style.setProperty("--z", z);
    box.classList.toggle("near", z >= 4);
    const b = sheet.getBoundingClientRect();
    pan(cx - b.left - u * b.width, cy - b.top - v * b.height);
    apart();
  };
  const find = () => {
    vx = vy = 0;
    const a = me.getBoundingClientRect();
    pan(innerWidth / 2 - a.left, innerHeight / 2 - a.top);
    const b = me.getBoundingClientRect();
    cross(b.left, b.top);
  };
  for (const [name, go] of [["Zoom in", () => zoom(z * 1.6)], ["Zoom out", () => zoom(z / 1.6)], ["Find me", find]]) {
    const b = document.createElement("button");
    face(b, name);
    b.onclick = go;
    near.append(b);
  }
  box.style.setProperty("--z", z);
  const fingers = new Map(), spread = () => {
    const [a, b] = [...fingers.values()];
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
  };
  box.onpointerdown = (e) => {
    if (e.target.closest("button,#today")) return;
    if (!fingers.size) slid = 0;
    vx = vy = 0;
    box.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  box.onpointermove = (e) => {
    if (e.pointerType === "mouse") cross(e.clientX, e.clientY);
    if (!fingers.has(e.pointerId)) return;
    const a = spread(), was = beat;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b = spread(), dx = b.x - a.x, dy = b.y - a.y, dt = max(1, (beat = e.timeStamp) - was);
    slid += hypot(dx, dy) + abs(b.d - a.d);
    pan(dx, dy);
    if (a.d > 0) zoom(z * b.d / a.d, b.x, b.y), vx = vy = 0;
    else vx += (dx / dt - vx) * 0.4, vy += (dy / dt - vy) * 0.4;
  };
  box.onpointerup = box.onpointercancel = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return vx = vy = 0;
    if (e.timeStamp - beat > 80) vx = vy = 0;
    if (slid >= 6 || e.type !== "pointerup") return;
    sheet.contains(document.elementsFromPoint(e.clientX, e.clientY).find((o) => o !== box)) ? put(e.clientX, e.clientY) : close();
  };
  box.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom(z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY);
  }, { passive: false });
  let then = 0;
  const glide = (now) => {
    if (!on) return;
    const dt = min(50, now - then || 16), pad = navigator.getGamepads?.()?.find?.((g) => g?.mapping === "standard");
    then = now;
    if (!fingers.size && hypot(vx, vy) > 0.02) pan(vx * dt, vy * dt), vx *= Math.exp(-dt / 220), vy *= Math.exp(-dt / 220);
    if (pad) {
      const ax = (i) => abs(pad.axes[i] ?? 0) > 0.165 ? pad.axes[i] : 0, pull = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      if (ax(0) || ax(1)) steer(ax(0) * dt * 0.9, ax(1) * dt * 0.9, false);
      if (ax(2) || ax(3)) steer(ax(2) * dt * 0.55, ax(3) * dt * 0.55, true);
      if (abs(pull) > 0.05) zoom(z * Math.exp(pull * dt * 0.0024), cx, cy);
    }
    requestAnimationFrame(glide);
  };
  const whistle = () => {
    if (world.halt) return;
    close();
    if (h) h.tried.whistle++;
    h?.parts.find((p) => p.herd)?.whistle(h, cam);
  };
  const marks = {}, show = () => {
    const { herd } = h.parts.find((p) => p.herd) ?? {}, s = herd?.[0].steed ?? herd?.[0], b = h.parts.find((p) => p.boat)?.boat, k = h.parts.find((p) => p.kapal)?.kapal.b, far = (o) => o && hypot(o.x - h.x, o.z - h.z) > 30;
    place(me, max(X0 + 20, min(X0 + W - 20, h.x)), max(Z0 + 20, min(Z0 + H - 20, h.z)));
    me.lastChild.style.transform = `rotate(${PI - h.heading}rad)`;
    horse.hidden = !far(s);
    boat.hidden = !far(b);
    if (s) place(horse, s.x, s.z);
    if (b) place(boat, b.x, b.z);
    ship.hidden = !far(k);
    if (k) place(ship, k.x, k.z);
    const aim = h.parts.find((p) => p.today)?.today.goal;
    goal.hidden = !aim;
    if (aim) place(goal, ...aim);
    flag.hidden = !mark;
    if (mark) place(flag, ...mark);
    apart();
    for (const w of WAYS) if (!marks[w.id] && h.parts.find((p) => p.lorong)?.lorong.found.has(w.id)) {
      const o = marks[w.id] = Object.assign(document.createElement("div"), { className: "tag way" + (w.id === "board" ? " left" : ""), innerHTML: `<i></i><b>${say(w.name)}</b>` });
      place(o, ...w.at);
      sheet.append(o);
    }
    wreck.textContent = "✕ " + say(h.parts.find((p) => p.wreck)?.wreck.note ?? "A wreck");
  };
  const pads2 = (b) => b.some(Boolean) || !!h?.padded, pads = () => {
    if (!on) return;
    const now = navigator.getGamepads?.()?.find?.((g) => g?.mapping === "standard")?.buttons.map((b) => b.pressed) ?? [], hit = (i) => now[i] && !held[i];
    const T = h.parts.find((p) => p.today)?.today;
    if (pads2(now) && !box.classList.contains("aim")) box.classList.add("aim");
    if (hit(10)) find();
    if (hit(11) || hit(2)) put(cx, cy);
    if (hit(3)) T?.fold();
    if (T?.on && (hit(12) || hit(13))) T.move(hit(13) ? 1 : -1);
    else if (hit(13)) whistle();
    if (T?.on && hit(0)) T.choose();
    else if (hit(8) || hit(9) || hit(1)) close();
    h.pads = held = now;
    requestAnimationFrame(pads);
  };
  const open = (listed = false) => {
    if (on && listed === true) return h.parts.find((p) => p.today)?.today.fold();
    if (on || world.halt || !h || document.body.classList.contains("now") || h.mode?.name === "caught") return;
    on = world.paper = true;
    h.tried.map++;
    h.drop();
    document.exitPointerLock?.();
    h.heard?.push("paper");
    for (const b of tools.querySelectorAll("b")) b.textContent = say(keyName(b.dataset.key));
    const T = h.parts.find((p) => p.today)?.today;
    if (T && T.box.parentNode !== box) box.append(T.box);
    if (T) listed === true && !T.on ? T.fold(true) : T.draw();
    box.classList.toggle("aim", !!h.padded);
    show();
    box.classList.add("on");
    held = Array(20).fill(true);
    requestAnimationFrame(() => {
      if (!page) sheet.prepend(page = draw(world));
      find();
      then = 0;
      glide(performance.now());
    });
    requestAnimationFrame(pads);
  };
  const close = () => {
    if (!on) return;
    on = world.paper = false;
    h.drop();
    fingers.clear();
    vx = vy = 0;
    box.classList.remove("on");
  };
  const toggle = () => on ? close() : open();
  press("Tab", "Close the map", close);
  press("T", "Whistle for the horse", whistle);
  if (button) face(button, "Map"), button.onclick = () => (button.blur(), toggle());
  const T = () => h?.parts.find((p) => p.today)?.today, listing = (by) => T()?.on && T().move(by);
  const keys = { KeyO: () => T()?.fold(), ArrowUp: () => listing(-1), ArrowDown: () => listing(1), Enter: () => T()?.on && T().choose(), KeyX: () => put(cx, cy), Tab: () => close(), Escape: () => close(), KeyC: () => find(), KeyT: () => whistle(), Equal: () => zoom(z * 1.6), NumpadAdd: () => zoom(z * 1.6), Minus: () => zoom(z / 1.6), NumpadSubtract: () => zoom(z / 1.6) };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return;
    if (e.code === "Tab") e.preventDefault();
    if (on) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!e.repeat) keys[e.code]?.();
    } else if (e.repeat || world.halt) return;
    else if (e.code === "Tab") open();
    else if (e.code === "KeyO") open(true);
    else if (e.code === "KeyT" && h && !document.body.classList.contains("now")) whistle();
  }, true);
  return {
    groups: [],
    keep: () => mark ? { mark } : {},
    recall: ({ mark: m }) => void (mark = Array.isArray(m) && m.every(Number.isFinite) ? m : null),
    peta: { open, close, show: () => on && show(), clear: () => mark = null, put, get mark() {
      return mark;
    }, set mark(m) {
      mark = m;
    }, whistle, draw: () => page ??= draw(world), get on() {
      return on;
    } },
    update(hero, c, dt) {
      if (!h) h = hero, h.chart = open, h.whistle = whistle;
      cam = c;
      clock += dt;
      const here = PLACES.find((p) => hypot(h.x - p.x, h.z - p.z) < p.r && !(h.mode?.name === "sleep"));
      if (here !== was) {
        was = here;
        if (here && !(here.told > clock)) here.told = clock + 240, h.arrive?.(here.name, 3);
      }
    }
  };
}
