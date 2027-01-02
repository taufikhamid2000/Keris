import { BARS, SETS, liftedTo, workout } from "./workout.js";
import * as THREE from "three";
import { LENGTH, keris } from "./blade.js";
import { devout } from "./devout.js";
import { startOpening, beginVisit, notice } from "./opening.js";
import { grips } from "./grip.js";
import { pack } from "./labour.js";
import { loadTaufik } from "./taufik.js";
import { airy, DOORS, LANE, laned, LOW, level, outside, roomAt, walk } from "./denah.js";
import { loadHero } from "./hero.js";
import { GLOWS, PEOPLE, SIGHTS } from "./kampung.js";
import { ROOM, buildHouse } from "./house.js";
import { air, hour } from "./hours.js";
import { mind } from "./mind.js";
import { G, NL, patch } from "./shading.js";
import { LAMP } from "./tok.js";
import { say } from "./words.js";
import { around, loud, keep, read, taste } from "./taste.js";
import { sheltered, weather } from "./hujan.js";
import { DAMP, LAMPS, LANES, PORCH, YARD_HERO } from "./yard.js";
import { ss } from "./sums.js";
const { sin, cos, min, max, abs, hypot, floor, round, random, PI } = Math, V3 = THREE.Vector3, Y = 40, EYE = 1.56;

export const LINE = [["Taufik", 2000], ["Rosli", 1972], ["Osman", 1945], ["Zainal", 1919], ["Kassim", 1894], ["Dollah", 1868], ["Sulaiman", 1843], ["Jaafar", 1817], ["Ismail", 1791], ["Talib", 1765], ["Bakar", 1740], ["Hassan", 1714], ["Daud", 1688], ["Ibrahim", 1662], ["Yusuf", 1637], ["Ahmad", 1611], ["Omar", 1585], ["Ali", 1560], ["Megat", 1534], ["Seri", 1511], ["Damak", 1485]];
const when = (p) => 2026 - 515 * p ** 3;
const CHAT = ["Have you got to Tok’s house yet?", "The keris in the yellow cloth is yours now. He wanted you to have it.", "He always said, don’t draw it unless you’re ready to listen."];
const LOOK = [
  { at: [-2.37, 1.64, -0.25], near: 1.9, label: "Look at the photos", say: "Ayah, Tok, Tok’s father. After that, nobody remembers the names." },
  { at: [2.12, 1.05, 0.42], near: 1.5, label: "Look at the vase", say: "Tok said this came off a ship, hundreds of years ago. We all laughed at him." },
  { at: [-2.37, 1.42, 0.86], near: 1.5, label: "Look at the congkak board", say: "Tok never lost at congkak. We’re fairly sure he cheated." },
  { at: [0.52, 0.83, -1.66], near: 1.45, label: "Look at the glasses", say: "His glasses. I keep thinking he’ll come back for them." },
  { at: [1.6, 1.62, -2.18], near: 1.6, label: "Look at the calendar", say: "He circled the 24th of August. The day Melaka fell. He did that every year." },
  { at: [0, 1.75, -2.2], near: 1.7, label: "Look out of the window", say: "Kampung Baru, with the whole of KL standing over it. Tok never wanted any other view." },
  { room: "living", at: [-0.75, 1.6, 2.28], near: 2, label: "Look at the photos", say: "Ayah and his brother, on the steps outside. Tok kept this one where visitors would see it." },
  { room: "living", at: [2, 1.2, 3.83], near: 1.6, label: "Look at the cabinet", say: "The good plates. They only came out for Raya." },
  { room: "living", at: [2.06, 0.77, 6.1], near: 1.6, label: "Look at the radio", say: "Tok’s radio. Keroncong every morning, loud enough for the whole street." },
  { room: "kitchen", at: [3.95, 1.6, -0.9], near: 1.7, label: "Look out of the window", say: "The Twin Towers, over the zinc roofs. Tok watched them go up from this sink." },
  { room: "kitchen", saji: true, at: [4.62, 0.86, 1.68], near: 1.6 },
  { room: "bedroom", at: [4.6, 0.6, 6], near: 1.7, label: "Look at the bed", say: "Mak changed the sheets. Nobody has slept here since." },
  { room: "bedroom", at: [2.68, 0.75, 6], near: 1.5, label: "Look at the prayer mat", say: "His prayer mat, folded the way he left it." },
  { room: "porch", at: [-0.72, 0.6, 7.42], near: 2, label: "Look at the chair", say: "Tok’s chair. He sat here every evening and greeted everyone who walked past." },
  { room: "porch", at: [3.55, 1.75, 9.9], near: 2.6, label: "Look at the flag", say: "He put it up every August, first thing on the first. This year Mak did it." },
  { room: "yard", at: [2.45, -0.6, 10.85], near: 2.2, label: "Look at the water jar", say: "You wash your feet before you go up. Tok never let anyone off." },
  { room: "yard", at: [4.58, -0.6, 8.65], near: 2.4, label: "Look at the motorbike", say: "His old kapcai, under its cover. Mak still starts it every Sunday." },
  { room: "yard", at: [-3.3, 0.5, 12.9], near: 2.6, label: "Look at the mango tree", say: "Tok planted this the day Ayah was born. Half the mangoes land on next door’s roof." },
  { room: "yard", gate: true, at: [0.75, 0.3, 17], near: 2.3 },
  { room: "yard", at: [-9.5, 0.6, 8], near: 6.5, label: "Look at the house next door", say: "Mak Cik Zai’s place. The light’s on, so she’s already seen me." },
  { room: "yard", far: [7, 11, -52], from: 6, label: "Look at the Twin Towers", say: "People kept offering to buy this land. Tok kept pouring them coffee and saying no." }
];

const SWITCHES = [
  { light: "study", at: [0.62, 1.32, 2.19] },
  { room: "living", light: "living", at: [0.62, 1.32, 2.27] },
  { room: "kitchen", light: "kitchen", at: [2.47, 1.32, 2.2], turn: PI / 2 },
  { room: "bedroom", light: "bedroom", at: [2.47, 1.32, 5.38], turn: PI / 2 },
  { room: "porch", light: "porch", at: [1.5, 1.32, 6.935] }
].map((o) => ({ ...o, near: 1.6 }));

function voices() {
  let ctx, out, hiss, rain, blow, town;
  const filter = (f, q, type = "bandpass") => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const loop = (f, q, gain, type) => {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = hiss;
    s.loop = true;
    g.gain.value = gain;
    s.connect(filter(f, q, type)).connect(g).connect(out);
    s.start(0, random() * 2);
    return g;
  };
  const wake = () => {
    if (!window.AudioContext) return false;
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0;
      out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      hiss.getChannelData(0).forEach((_, i, a) => a[i] = random() * 2 - 1);
      rain = [loop(5200, 0.4, 0.05), loop(1500, 0.5, 0.05), loop(260, 0.6, 0.07, "lowpass")];
      blow = loop(230, 0.8, 0.05);
      town = loop(140, 0.5, 0, "lowpass");
    }
    if (ctx.state === "suspended" && !document.hidden) ctx.resume();
    return ctx.state === "running" && loud() > 0;
  };
  const env = (g, t, attack, len, gain) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(1e-4, t + len);
  };
  const tone = (f0, f1, len, gain, at = 0, attack = 0.003) => {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    env(g, t, attack, len, gain);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len);
  };
  const puff = (f0, f1, q, len, gain, at = 0, attack = 0.004) => {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = filter(f0, q), g = ctx.createGain();
    s.buffer = hiss;
    b.frequency.setValueAtTime(f0, t);
    b.frequency.exponentialRampToValueAtTime(f1, t + len);
    env(g, t, attack, len, gain);
    s.connect(b).connect(g).connect(out);
    s.start(t, random() * 2, len);
  };
  const cues = {
    drum: (k) => (tone(96 - 22 * k, 44, 0.5, 0.5 + 0.35 * k), puff(420, 180, 0.8, 0.09, 0.22)),
    buzz: () => [0, 0.42].forEach((t) => [0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18].forEach((d) => tone(168, 160, 0.03, 0.05, t + d))),
    cloth: () => [0, 0.32].forEach((t) => puff(900, 2600, 0.6, 0.42, 0.1, t, 0.2)),
    take: () => (puff(1800, 900, 0.8, 0.12, 0.1), tone(320, 210, 0.08, 0.09)),
    scrape: (k) => puff(3300 + 2600 * k + random() * 500, 4200 + 2600 * k, 3, 0.09, 0.03 + 0.05 * k),
    ring: () => [[523, 0.16, 3.4], [1187, 0.12, 2.9], [1961, 0.09, 2.3], [2794, 0.06, 1.7], [4210, 0.035, 1.1]].forEach(([f, g, l]) => tone(f, f * 0.998, l, g)),
    whoosh: () => puff(200, 2400, 0.5, 1.5, 0.34, 0, 1.1),
    click: () => (puff(2600, 1500, 2, 0.03, 0.2), tone(900, 500, 0.02, 0.05)),
    door: () => (tone(210, 150, 0.5, 0.035, 0, 0.1), tone(330, 250, 0.38, 0.02, 0.08, 0.1), puff(500, 260, 0.8, 0.12, 0.09, 0.55)),
    home: () => puff(2400, 240, 0.5, 1.2, 0.26, 0, 0.1),
    soil: () => (tone(86, 52, 0.07, 0.05), puff(1100, 480, 0.7, 0.08, 0.06)),
    step: () => (tone(108, 60, 0.09, 0.11), puff(700, 380, 0.8, 0.05, 0.05))
  };
  return {
    play: (n, k) => wake() && cues[n]?.(k),
    mix: (on, wet, turn, open = 0) => {
      if (!wake() && !ctx) return;
      const t = ctx.currentTime;
      out.gain.setTargetAtTime(on ? 0.85 * loud() : 0, t, on ? 0.4 : 0.15);
      if (!on) return;
      rain.forEach((g, i) => g.gain.setTargetAtTime([0.05, 0.05, 0.07][i] * around() * wet * (1 - 0.35 * open), t, 0.12));
      town.gain.setTargetAtTime(0.16 * open * around(), t, 0.4);
      blow.gain.setTargetAtTime(turn * (0.035 + 0.03 * sin(t * 9)), t, 0.05);
    }
  };
}

export const fresh = () => {
  try {
    const record = JSON.parse(read("2026"));
    return record !== 1 && !record?.visited;
  } catch {
    return true;
  }
};
export async function loadNow({ r, S, man, post, hero, folk, faces = [] }) {
  const scene = new THREE.Scene(), h = await buildHouse({ vase: S.kit?.goods.vase?.[0] }), { root } = h, V = voices();
  scene.fog = S.scene.fog;
  scene.environment = S.scene.environment;
  scene.environmentRotation.copy(S.scene.environmentRotation);
  root.position.y = Y;
  scene.add(root);
  if (faces[0]) Object.assign(h.more[0].material, { map: faces[0], needsUpdate: true });
  faces.forEach((t, i) => t && Object.assign(h.faces[i].m.material, { map: t, needsUpdate: true }));

  const lamp = (x, y, z, c, power, shadow) => {
    const l = new THREE.PointLight(new THREE.Color(...c), power, 9, 2);
    l.position.set(x, y, z);
    if (shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(512, 512);
      l.shadow.bias = -6e-3;
      l.shadow.normalBias = 0.02;
      l.shadow.radius = 3.5;
      l.shadow.camera.near = 0.06;
    }
    root.add(l);
    return l;
  };
  const tube = lamp(-2.2, 2.4, -0.25, [0.8, 0.95, 1], 0, true), desk = lamp(-0.33, 1.23, -1.81, [1, 0.68, 0.36], 0, true), flame = lamp(2.16, 1.29, 0.12, [1, 0.5, 0.17], 0, true);
  const neon = [lamp(-0.7, 1.7, -2.75, [1, 0.24, 0.3], 0), lamp(0.75, 1.85, -2.75, [0.25, 0.7, 1], 0)], fill = lamp(0.3, 2, 0.9, [1, 0.8, 0.6], 0), cell = lamp(0.47, 0.95, -1.42, [0.75, 0.88, 1], 0), soul = lamp(0, 1.3, -0.5, [1, 0.62, 0.22], 0);
  const far = { kitchen: lamp(...LAMP.kitchen, [0.85, 0.95, 1], 0), bedroom: lamp(...LAMP.bedroom, [1, 0.66, 0.34], 0) }, POWER = { living: 6.5, kitchen: 5.5, bedroom: 3.4 };
  const sun = new THREE.DirectionalLight(new THREE.Color(0.6, 0.75, 1), 0);
  sun.position.set(-2.6, 5.4, -7);
  sun.target.position.set(0.2, 0, 0.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 15 });
  sun.shadow.bias = -6e-4;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  root.add(sun, sun.target);
  const lights = [tube, desk, flame];

  const k = keris(), blade = k.group;
  blade.matrixAutoUpdate = false;
  root.add(blade);
  blade.traverse((o) => o.castShadow = o.isMesh);
  const hands = grips(man), arms = arm(man), watch = strap(h, man);
  const me = await loadTaufik(r), ours = grips(me), stand = devout(me.group, me.bone);
  let boom = 0, facing = 0, stepped = 0, posed = false;
  scene.add(me.group);

  const card = document.createElement("div"), style = document.createElement("style"), years = document.createElement("div"), thought = document.createElement("div"), flash = document.createElement("div"), chat = document.createElement("div");
  style.textContent = `#years,#thought,#place{position:fixed;left:0;right:0;margin:auto;text-align:center;pointer-events:none;opacity:0;text-shadow:0 1px 14px #000c,0 0 3px #000a}
#years{top:13vh;font:400 min(15vh,96px)/1 Georgia,serif;letter-spacing:.06em;color:#f7e8c8;transition:opacity .35s}
#years span{display:block;margin-top:.55em;font-size:min(3.6vh,24px);letter-spacing:.09em;color:#ffcf8a}
#thought{bottom:max(22vh,176px);max-width:min(560px,86vw);width:fit-content;padding:5px 14px;border-radius:10px;background:#080c0eb3;font:italic 400 clamp(15px,2.9vh,20px)/1.45 Georgia,serif;color:#f4ead6;transition:opacity .5s}
#place{top:38vh;width:fit-content;font:400 min(6.4vh,44px)/1.2 Georgia,serif;letter-spacing:.2em;text-indent:.2em;color:#f7e8c8;transition:opacity 1.2s}
#flash{position:fixed;inset:0;background:radial-gradient(circle,#fff8e6,#ffd79a);opacity:0;pointer-events:none}
#chat{position:fixed;left:0;right:0;bottom:15vh;margin:auto;width:min(350px,86vw);padding:10px 14px 14px;border-radius:20px;background:#10161be8;border:1px solid #ffffff1c;box-shadow:0 12px 40px #000a;opacity:0;transform:translateY(16px);transition:opacity .3s,transform .3s;pointer-events:none;font:15px/1.4 system-ui,sans-serif;color:#eef2f3}
#chat.on{opacity:1;transform:none}
#chat b{display:block;margin-bottom:8px;font-size:13px;color:#9fd8b8}
#chat p{margin:0 0 7px;padding:8px 12px;width:fit-content;border-radius:4px 14px 14px 14px;background:#25323a}
body.now #wanted,body.now #pitis,body.now #bubble,body.now #energy,body.now #up,body.now #dash,body.now #low{display:none!important}
@media (pointer:coarse){#thought{bottom:34vh;font-size:16px;line-height:1.35}#chat{bottom:26vh}}
@media (pointer:coarse) and (orientation:landscape){#thought{bottom:calc(12px + env(safe-area-inset-bottom));max-width:calc(100vw - 2*min(46vw,260px) - 44px)}#gain{bottom:calc(max(98px,var(--tip,0px) + 24px) + env(safe-area-inset-bottom))}#heard{bottom:calc(max(128px,var(--tip,0px) + 54px) + env(safe-area-inset-bottom))}}
@media (max-height:480px){#chat{top:10px;bottom:auto;box-sizing:border-box;width:min(520px,calc(100vw - 320px));padding:8px 12px 5px}#chat b{margin-bottom:5px}#chat p{margin-bottom:5px;padding:6px 11px}}`;
  document.head.append(style);
  for (const [o, id] of [[years, "years"], [thought, "thought"], [card, "place"], [flash, "flash"], [chat, "chat"]]) {
    o.id = id;
    document.body.append(o);
  }
  const talk = document.createElement("b");
  talk.textContent = "Mak";
  chat.append(talk, ...CHAT.map((t) => {
    const p = document.createElement("p");
    p.textContent = say(t);
    return p;
  }));
  const draws = (g, w, H) => {
    g.fillStyle = "#0d1418";
    g.fillRect(0, 0, w, H);
    g.fillStyle = "#dfe9ea";
    g.textAlign = "center";
    g.font = "300 84px system-ui,sans-serif";
    g.fillText("9:47", w / 2, 170);
    g.font = "500 24px system-ui,sans-serif";
    g.fillText(say("Monday, 24 August"), w / 2, 214);
    CHAT.forEach((t, i) => {
      g.fillStyle = "#263239";
      g.beginPath();
      g.roundRect(22, 280 + i * 108, w - 44, 92, 18);
      g.fill();
      g.textAlign = "left";
      g.fillStyle = "#9fd8b8";
      g.font = "700 21px system-ui,sans-serif";
      g.fillText("Mak", 40, 312 + i * 108);
      g.fillStyle = "#e8eef0";
      g.font = "400 20px system-ui,sans-serif";
      const s = say(t);
      g.fillText(s.length > 31 ? s.slice(0, 30) + "…" : s, 40, 344 + i * 108);
    });
  };
  h.screen(draws);

  let state = "off", p = 0, was = 0, t = 0, clock = 0, seen = false, unwrapped = 0, lift = 0, year = 2026, name = "", x = 0, z = 1.45, pace = 0, foot = 0, still = 0, until = 0, sway = new V3(), kept = null, wild = 0, met = false, arrived = 9, rung = 0, first = true, leaving = false, swing = 0, ajar = false, room = "study", lent = "", stale = 0, front = false, gap = 0, ground = 0, been = false, train = null, came = [0, 0], lid = false, raise = 0;
  const dark = new Set(), on = (k) => +!dark.has(k), shines = [];
  const { yard } = h, town = h.city.find((c) => c.o.renderOrder === -44), near = [yard.towers[1], ...yard.own], study = h.root.children.filter((o) => !o.isLight && o !== sun.target && o !== blade && ![h.rooms, yard.root, ...Object.values(h.door), h.phone].includes(o) && !h.city.some((c) => c.o === o) && !h.mist.some((c) => c.o === o) && !h.glass.some((c) => c.o === o));
  const think = (line, seconds = 0, ready = false) => {
    thought.textContent = ready ? line : say(line);
    thought.style.opacity = 1;
    document.documentElement.style.setProperty("--tip", thought.offsetHeight + "px");
    until = clock + (seconds || 1.8 + line.length * 0.058);
  };
  const title = (line, seconds = 3, top = "") => {
    card.style.top = top;
    card.textContent = say(line);
    card.style.opacity = 1;
    setTimeout(() => card.style.opacity = 0, seconds * 1e3);
  };
  const sky = weather(), cloths = [...new Set(me.meshes.filter((o) => /jeans|cloth|shirt/i.test(o.name) || o.material === me.mats.cloth).map((o) => o.material))].map((m) => [m, m.color.clone(), m.roughness]);
  let shield = 0, out = 0, grumbled = false, dripped = false, reach = null;
  const rainy = (dt) => {
    const open = api.on && !sheltered(x, z, room);
    sky.step(dt, open, !outside(room));
    DAMP.value = sky.damp;
    yard.fall(sky.level);
    out = open && sky.level > 0.25 ? out + dt : 0;
    shield = max(0, min(1, shield + (out > 0.25 && !reach ? dt : -dt) * 3.2));
    for (const [m, c, r] of cloths) m.color.copy(c).multiplyScalar(1 - 0.45 * sky.soaked), m.roughness = r * (1 - 0.45 * sky.soaked);
    if (sky.news === "started") grumbled = dripped = false;
    if (visit && !visit.done || state !== "free" || year < 2026) return;
    if (sky.news === "started" && outside(room)) think("Here it comes again.");
    if (sky.news === "stopped" && outside(room)) think("It stopped. I can smell the wet road.");
    if (out > 4 && !grumbled) grumbled = true, think("I’m getting soaked. Better get under a roof.");
    if (!outside(room) && sky.soaked > 0.45 && !dripped) dripped = true, think("I’m dripping all over Tok’s floor.");
  };
  const swung = (side) => {
    const a = 1.66 * ss(0, 1, swing), b = 1.72 * ss(0, 1, gap), r = swing > 0.5 && reach?.closing ? 0.5 : 0.74;
    return side === "study" ? [[0, 0.95 + r * cos(a), 1, 2.19 + r * sin(a)]] : [[+(z < 6.89), 0.15 + 0.46 * cos(b), 1.03, 6.87 - 0.46 * sin(b)], [+(z > 6.89), 1.25 - 0.46 * cos(b), 1.03, 6.87 - 0.46 * sin(b)]];
  };
  const handle = (o) => {
    if (reach) return;
    const [u, v] = o.face, d = hypot(u - x, v - z) || 1;
    reach = { t: 0, walked: 0, long: 0.95, stand: d > 0.62 ? [u + (x - u) / d * 0.55, v + (z - v) / d * 0.55] : [x, z], ...o };
  };
  const arm2 = (who) => {
    const k = ss(0, 0.28, reach.t) * (1 - ss(reach.long - 0.3, reach.long, reach.t));
    for (const [i, u, h, v] of reach.hands()) who.hold(i, new V3(u, Y + h, v), new V3(0, 1, 0), { w: k, curl: 0.75, elbow: [0.5, -0.9, -0.2] });
  };
  let street = null, ajar2 = false, latch = 0, calling = null, folks = [];
  const openLane = () => {
    street ??= yard.lane();
    calling ??= Promise.all(PEOPLE.map(async (o) => {
      const m = await loadHero(r, { dir: `people/${o.who}/` });
      m.mats.cloth.color.setRGB(...o.cloth);
      m.mats.skin.color.multiply(new THREE.Color(...o.skin));
      m.group.position.set(o.at[0], Y + LOW + (o.up ?? 0), o.at[1]);
      m.group.rotation.y = o.face;
      scene.add(m.group);
      folks.push({ o, m, told: 0, turn: o.face });
    })).catch(() => calling = null);
    ajar2 = LANE.open = true;
    LANES.value = 1;
    V.play("door");
    stale = 2;
  };
  const closeLane = () => {
    ajar2 = false;
    V.play("door");
  };
  const usualAt = [neon[0], neon[1]].map((l) => [l.position.clone(), l.color.clone()]);
  let lent2 = false;
  const roadside = (dt) => {
    latch = ajar2 ? min(1, latch + dt / 0.8) : max(0, latch - dt / 0.7);
    if (!ajar2 && !latch && LANE.open && !laned(x, z)) LANE.open = false;
    LANE.way = latch > 0.8;
    yard.leaves.forEach((o, i) => o.rotation.y = (i ? -1.5 : 1.5) * ss(0, 1, latch));
    if (street) street.visible = outside(room) && LANE.open;
    const away = laned(x, z), seen = street?.visible;
    yard.drift.position.set(away ? round(x) - 2 : 0, 0, away ? max(0, round(z) - 10) : 0);
    for (const n of folks) {
      const d = hypot(n.o.at[0] - x, n.o.at[1] - z);
      if (!(n.m.group.visible = !!seen && d < 45)) continue;
      const want = d < 4.5 ? Math.atan2(x - n.o.at[0], z - n.o.at[1]) : n.o.face;
      n.turn += Math.atan2(sin(want - n.turn), cos(want - n.turn)) * min(1, dt * 3);
      n.m.group.rotation.y = n.turn;
      n.m.move(0, dt);
    }
    if (away) {
      lent2 = true;
      const by = GLOWS.map((g) => [hypot(g.at[0] - x, g.at[2] - z), g]).sort((a, b) => a[0] - b[0]);
      neon.forEach((l, i) => {
        const [, g] = by[i];
        l.position.set(...g.at);
        l.color.setRGB(...g.c);
        l.distance = 15;
        l.intensity = g.power * (g.at[1] > 3 ? 0.55 : 0.45);
      });
    } else if (lent2) lent2 = false, neon.forEach((l, i) => (l.position.copy(usualAt[i][0]), l.color.copy(usualAt[i][1]), l.distance = 9));
  };
  const chatter = (n) => {
    const line = say(n.o.lines[n.told++ % n.o.lines.length]);
    think(`${n.o.name}: “${line}”`, 2.4 + line.length * 0.06, true);
  };
  const paintAll = () => {
    for (const f of h.fades) {
      const k = 1 - ss(f.born, f.end, year);
      if (f.gone.value === k && f.was === k) continue;
      f.gone.value = f.was = k;
      for (const o of f.list) o.visible = k < 1;
    }
    for (const c of h.city) {
      c.m.opacity = ss(c.born, c.end, year) * (1 - ss(c.died - 14, c.died, year));
      c.o.visible = c.m.opacity > 0;
    }
    h.phone.visible = year > 2024;
    h.moon.m.opacity = 1 - ss(1920, 1975, year);
    for (const g of h.glass) {
      g.o.visible = year > 1931;
      g.m.color.setScalar(g.k * (g === h.glass[0] ? sky.damp : sky.level) * ss(1931, 1990, year) * (0.25 + 0.75 * ss(2005, 2026, year)));
    }
  };

  const outdoors = () => {
    const out = outside(room), seen = h.rooms.visible && (out || room === "living" || gap > 0), w = out ? max(ss(6.9, 9.2, z), ss(5.7, 6.1, x), ss(2.5, 2.8, -x)) : 0, inner = !out || swing > 0 && gap > 0 && z < 12;
    yard.root.visible = seen;
    for (const c of near) c.o.visible &&= seen;
    yard.towers[out ? 0 : 1].o.visible = false;
    if (out) for (const { o } of [...h.city, ...h.mist]) if (o.renderOrder > -20) o.visible = false;
    for (const { o } of h.city) o.position.x = x * 0.85 * w, o.position.z = z * 0.85 * w;
    town.o.position.y = -1.6 + 2 * w;
    for (const o of study) o.visible = inner;
    h.door.plug.visible = !swing || !inner;
    yard.rain.value = clock;
    if (out && z > 9.4 && !been) been = true, title("Kampung Baru", 3.5);
  };

  {
    const plate = patch(new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.5 }), "plain", { shade: 1 }), at = new V3();
    for (const { at, turn = 0, light } of SWITCHES) {
      const g = new THREE.Group(), knob = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.014), plate);
      g.position.set(...at);
      g.rotation.y = turn + (light === "study" ? PI : 0);
      knob.position.z = 0.01;
      knob.rotation.x = 0.16;
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.012), plate), knob);
      (light === "study" ? root : light === "porch" ? yard.root : h.rooms).add(g);
      if (light === "study") study.push(g);
    }
    const brass = patch(new THREE.MeshStandardMaterial({ color: 0xb98a3a, roughness: 0.35, metalness: 0.7 }), "plain", { shade: 1 });
    for (const k of [-0.065, 0.035]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), brass);
      o.position.set(0.77, 1, k);
      h.door.leaf.add(o);
    }
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const e = o.isMesh && o.material.emissive;
      if (!e || e.r + e.g + e.b < 0.5) return;
      o.geometry.computeBoundingBox();
      o.geometry.boundingBox.getCenter(at).applyMatrix4(o.matrixWorld);
      shines.push([o.material, roomAt(at.x, at.z)]);
    });
  }
  const lamps = (dt) => {
    for (const [m, k] of shines) m.emissiveIntensity = on(k);
    PORCH.value = on("porch");
    yard.porch.visible = !!on("porch");
    raise += (+lid - raise) * min(1, dt * 6);
    h.rooms.saji.position.set(4.62 + 0.36 * raise, 0.757 + 0.16 * sin(raise * PI), 1.68 + 0.26 * raise);
    h.rooms.saji.rotation.z = -0.5 * sin(raise * PI);
  };
  const cam3 = new THREE.PerspectiveCamera(), eye = new V3(), lay = new THREE.Matrix4(), raised = new THREE.Matrix4(), one = new V3(1, 1, 1), A = new V3(), B = new V3(), C = new V3(), from = new THREE.Quaternion(), to = new THREE.Quaternion(), pa = new V3(), pb = new V3(), m4 = new THREE.Matrix4();
  lay.makeBasis(new V3(0, 0, -1), new V3(1, 0, 0), new V3(0, -1, 0)).setPosition(0.13, ROOM.desk + 0.024, ROOM.lay);
  const pose = (dt) => {
    const tall = min(1, max(0, (1.25 - cam3.aspect) / 0.7)), ang = (0.3 + 0.75 * tall) + 0.05 * sin(clock * 0.9), pull = p * LENGTH * 1.03;
    A.set(-cos(ang), -sin(ang), -0.16).normalize();
    B.set(0.02 * (1 - tall) - 0.06 * tall + sway.x, -0.105 - 0.05 * tall + sway.y + 0.004 * sin(clock * 1.3), -0.4 - 0.1 * tall).addScaledVector(A, -pull * 0.42);
    A.transformDirection(cam3.matrixWorld);
    B.applyMatrix4(cam3.matrixWorld).sub(root.position);
    C.set(0, 0, 1).transformDirection(cam3.matrixWorld);
    const up = A.clone().negate(), side = new V3().crossVectors(up, C).normalize(), face = new V3().crossVectors(side, up);
    raised.makeBasis(side, up, face).setPosition(B);
    lay.decompose(pa, from, one);
    raised.decompose(pb, to, one);
    const e = ss(0.38, 1, lift);
    blade.matrix.compose(pa.lerp(pb, e), from.slerp(to, e), one.set(1, 1, 1));
    k.blade.position.y = pull;
    blade.updateMatrixWorld(true);
    man.group.position.set(x, Y + ground + 0.02, z);
    man.group.rotation.set(0, (train ? train.stand[2] : hero.yaw) + PI, 0);
    man.move(0, dt);
    man.bone.head.scale.setScalar(1e-3);
    const near = ss(0, 0.34, lift);
    if (lift > 0) {
      const axis = A.set(0, -1, 0).transformDirection(blade.matrixWorld).clone(), hilt = k.blade.localToWorld(new V3(0.004, 0.05, 0)), body = k.sheath.localToWorld(new V3(0, -0.082, 0));
      const low = (v, dx) => v.lerpVectors(new V3(dx, -0.62, -0.22).applyMatrix4(cam3.matrixWorld), v.clone(), near);
      hands.hold(1, low(hilt, 0.3), axis, { elbow: [0.9, -0.5, -0.2], curl: 0.35 + 0.65 * near });
      hands.hold(0, low(body, -0.3), axis.negate(), { elbow: [0.9, -0.6, 0], off: 0.038, curl: 0.35 + 0.65 * near });
    }
    if (train) {
      const lifts = train.stat === "strength", way = lifts ? 1 : -1, tall = Y + LOW + (lifts ? liftedTo(train.k) : BARS), wide = lifts ? 0.3 : 0.27;
      for (const i of [0, 1]) hands.hold(i, new V3(train.at[0] + way * (i ? wide : -wide), tall, train.at[2] + (lifts ? 0 : 0.34)), new V3(way * (i ? -1 : 1), 0, 0), { elbow: [0.6, -0.8, -0.2], curl: 1, off: 0.026 });
    }
    if (reach?.t > 0 && !me.group.visible) arm2(hands);
    arms.visible = !me.group.visible && (lift > 0 || !!train || reach?.t > 0);
    watch.visible = arms.visible && watch.fade.gone.value < 1;
  };

  let fallenOnce = false;
  const glare = (on, ms, dark = false) => {
    flash.style.background = dark ? "#050304" : "";
    flash.style.transition = `opacity ${ms}ms`;
    flash.style.opacity = on;
  };
  const message = document.createElement("p"), end = document.createElement("div"), hint = document.createElement("div");
  message.style.background = "#245248";
  end.style.cssText = "position:fixed;inset:0;display:none;place-items:center;background:black;color:#ede1c4;font:clamp(38px,9vw,92px) Georgia,serif;letter-spacing:.3em;padding-left:.3em;z-index:999";
  hint.style.cssText = "position:fixed;top:5vh;left:50%;transform:translateX(-50%);font:15px system-ui;color:#fff4cf;text-shadow:0 1px 4px black;pointer-events:none;text-align:center";
  document.body.append(end, hint);
  let visit, finish = 0, readUntil = 0;
  const observe = () => {
    if (!visit || visit.done || cover > 0.05 || state !== "free") return;
    if (finish) {
      const elapsed = clock - finish;
      hero.offer = null;
      if (elapsed >= 5) end.style.display = "grid";
      if (elapsed >= 7) end.textContent = "KERIS";
      if (elapsed >= 10) {
        end.style.display = "none";
        finish = 0;
        notice(hero, "done");
      }
      return;
    }
    if (room === "living" && abs(x - (1.8 - z * 0.17)) < 1 && notice(hero, "prints")) think("Bare feet. Mine.");
    const reading = chat.classList.contains("on");
    const task = !visit.prints ? "Check the hallway" : !visit.rice ? "Look at the kitchen table" : !visit.read ? "Read the messages" : "";
    hint.textContent = reading || clock < until ? "" : say(task);
    if (visit.prints && visit.rice && visit.read && clock > until && clock > readUntil && !train && !reach) {
      chat.classList.remove("on");
      hero.offer = null;
      finish = clock;
      think("I was in Damak’s body. So who was in mine?", 5);
    }
  };
  const home = () => {
    if (api.on || leaving || hero.mode || hero.action) return;
    leaving = true;
    hero.tried.home++;
    V.play("home");
    glare(1, 380);
    setTimeout(() => {
      leaving = false;
      hero.mode || hero.action ? glare(0, 300) : (beginVisit(hero), enter(false));
    }, 420);
  };
  const fallen = () => {
    if (api.on || leaving) return;
    leaving = true;
    V.play("home");
    glare(1, 520, true);
    setTimeout(() => {
      leaving = false;
      const part = (k) => hero.parts.find((p) => p[k]);
      part("fight")?.fight.reset();
      part("send")?.send(hero);
      hero.health = 0.55;
      enter(false, true);
    }, 560);
  };
  const exercise = workout();
  const mine = () => hero.parts.find(p => p.fit)?.fit.bodies.aiman;
  let preview = 0;
  const checkpoint = (visited) => keep("2026", JSON.stringify({ visited, body: mine(), met, unwrapped: unwrapped === 1, lifted: state === "hold" }));
  let resumed = false;
  const enter = (start, fell = false) => {
    if (state !== "off") return;
    if (!resumed && mine()) {
      resumed = true;
      try {
        const saved = JSON.parse(read("2026"))?.body;
        if (saved?.reps > (mine().reps ?? 0)) Object.assign(mine(), saved);
      } catch {}
    }
    kept = { yaw: hero.yaw, pitch: hero.pitch, mode: hero.mode, fov: 48 };
    first = start;
    ajar = front = false;
    swing = gap = ground = 0;
    api.on = true;
    hero.away = true;
    hero.mode = mode;
    hero.offer = null;
    hero.acts = [];
    hero.yaw = 0;
    hero.pitch = -0.06;
    x = 0;
    z = start ? 1.45 : -0.55;
    document.body.classList.add("now");
    man.group.removeFromParent();
    scene.add(man.group);
    man.group.visible = true;
    for (const m of man.meshes) {
      m.userData.seen = m.visible;
      m.visible = false;
    }
    man.belt?.show(false);
    G.uHeroB.value.w = 0;
    p = start ? 0 : 1;
    lift = start ? 0 : 1;
    unwrapped = start ? 0 : 1;
    h.open(unwrapped);
    state = start ? "free" : "back";
    facing = PI;
    boom = 0;
    const record = hero.w.opening?.visit;
    if (record) {
      message.textContent = say("Why were you talking like that last night? You sounded like Tok.");
      chat.append(message);
      for (const old of chat.querySelectorAll("p:not(:last-child)")) old.hidden = true;
    }
    if (!fell && !start && record?.active) {
      visit = record;
      p = was = lift = 0;
      state = "free";
      z = 0.35;
      hero.yaw = PI + 0.54;
      hero.pitch = -0.33;
      facing = 0.54;
      ajar = front = met = true;
      swing = gap = 1;
      stale = 2;
      sky.force(true, 300);
      sky.level = 1;
      h.rooms.visit.visible = true;
      h.rooms.saji.visible = false;
      glare(0, 700);
      if (!visit.done && !visit.prints) think("I left that door shut.");
      if (!visit.read) V.play("buzz"), hero.heard?.push("buzz");
    }
    if (fell) {
      p = lift = 0;
      state = "free";
      met = true;
      const again = fallenOnce;
      setTimeout(() => (glare(0, 1100, true), think(again ? "Again." : "The keris slipped out of my hand, and I’m back. My ribs still hurt.")), 60);
      fallenOnce = true;
    }
    t = 0;
    r.shadowMap.needsUpdate = true;
    if (start) {
      title("Kuala Lumpur, 2026", 4.5);
      try {
        const record = JSON.parse(read("2026"));
        if (record && !record.visited) {
          met = !!record.met;
          if (record.unwrapped) h.open(unwrapped = 1);
          if (record.lifted) z = -0.55, lift = 1, state = "hold";
        }
      } catch {}
    }
  };
  const leave = () => {
    if (visit) {
      visit.active = false;
      hero.saveVisit?.();
      visit = null;
      hint.textContent = "";
      h.rooms.visit.visible = false;
      h.rooms.saji.visible = true;
    }
    state = "off";
    train = null;
    api.on = false;
    hero.away = false;
    hero.mode = null;
    hero.offer = null;
    Object.assign(hero, { yaw: kept.yaw, pitch: kept.pitch });
    document.body.classList.remove("now");
    man.group.removeFromParent();
    S.scene.add(man.group);
    man.bone.head.scale.setScalar(1);
    for (const m of man.meshes) m.visible = m.userData.seen;
    man.belt?.show(true);
    arms.visible = watch.visible = false;
    hour(air.name);
    post.pTone.material.uniforms.uExp.value = 1.25;
    years.style.opacity = 0;
    chat.classList.remove("on");
    r.shadowMap.needsUpdate = true;
    arrived = 0;
    preview = 0;
    if (first) {
      hero.w.opening = startOpening();
    }
    checkpoint(true);
  };
  const cross = () => {
    state = "cross";
    t = 0;
    V.play("ring");
    V.play("whoosh");
    glare(1, 420);
  };

  const spot = () => {
    const f = [-sin(hero.yaw) * cos(hero.pitch), sin(hero.pitch), -cos(hero.yaw) * cos(hero.pitch)];
    let best = null, top = taste.follow ? 0.72 : 0.86;
    for (const o of [{ keris: true, at: [0.02, 0.84, ROOM.lay], near: 1.6 }, { phone: true, at: [0.47, 0.82, -1.42], near: 1.4 }, { door: true, at: [1.38, 1.52, 2.2], near: 1.7 }, { front: true, room: "living", at: [0.7, 1.45, 6.86], near: 1.7 }, { front: true, room: "porch", at: [0.7, 1.45, 6.92], near: 1.7 }, ...yard.gym, ...SWITCHES, ...LOOK, ...LANE.open ? [...SIGHTS, ...folks.map((n) => ({ person: n, room: "yard", at: [n.o.at[0], LOW + (n.o.up ?? 0) + 1.3, n.o.at[1]], near: n.o.near ?? 3.3 }))] : []]) {
      if ((o.room ?? "study") !== room || x < o.from || o.far && laned(x, z)) continue;
      const [u, v, w] = o.far ? [o.far[0], o.far[1] - EYE - ground, o.far[2]] : [o.at[0] - x, o.at[1] - EYE - ground, o.at[2] - z], d = hypot(u, v, w), on = (o.far ? -0.06 : 0) + (u * f[0] + v * f[1] + w * f[2]) / d;
      if ((o.far || d < o.near) && on > top) top = on, best = o;
    }
    return best;
  };
  const turnTo = (from, to) => Math.atan2(sin(to - from), cos(to - from));
  const mode = {
    name: "now",
    step(_, input, dt) {
      stepped = 0;
      if (finish || cover > 0.05) return 0;
      if (state !== "free" && state !== "hold") return 0;
      if (reach) {
        const [u, v] = reach.stand, d = hypot(u - x, v - z), aim = Math.atan2(reach.face[0] - x, reach.face[1] - z);
        facing += turnTo(facing, aim) * min(1, dt * 11);
        reach.walked += dt;
        if (d < 0.05 || reach.walked > 0.9 || reach.t > 0) return reach.t += dt, 0;
        const go = min(d, dt * 1.5), [nx, nz] = walk(x, z, (u - x) / d * go, (v - z) / d * go, swing > 0.85, gap > 0.85);
        stepped = hypot(nx - x, nz - z) / (dt || 1);
        if (stepped < 0.1) reach.walked = 1;
        [x, z] = [nx, nz];
        return stepped * dt;
      }
      if (train) {
        const [dx, dz] = train.stand, k = min(1, dt * 7);
        if (!input.dx && !input.dz) {
          x += (train.at[0] + dx - x) * k;
          z += (train.at[2] + dz - z) * k;
          return 0;
        }
        [x, z] = came;
        train = null;
      }
      const pace2 = (laned(x, z) ? 1.05 : 0.72) + 0.16 * shield, [nx, nz] = walk(x, z, input.dx * pace2, input.dz * pace2, swing > 0.85, gap > 0.85);
      if (yard.gym.some(({at}) => abs(nx-at[0]) < .93 && abs(nz-at[2]) < .94)) return 0;
      const d = hypot(nx - x, nz - z);
      if (dt > 0) stepped = d / dt;
      if (d > 1e-4) facing += turnTo(facing, Math.atan2(input.dx, input.dz)) * min(1, dt * 10);
      x = nx;
      z = nz;
      ground = level(x, z);
      if ((pace += d) > 0.62) pace = 0, V.play(ground < LOW + 0.01 ? "soil" : "step");
      return d;
    }
  };

  const step = (dt) => {
    clock += dt;
    t += dt;
    if (clock > until && thought.style.opacity > 0) thought.style.opacity = 0, document.documentElement.style.setProperty("--tip", "0px");
    const grip = state === "hold" && hero.gripped;
    hero.step(dt);
    hero.offer = null;
    hero.acts = [];
    if (state === "off") return;
    was = p;
    const o = state === "free" && !finish ? train ?? spot() : null;
    const plan = exercise(o?.stat ? o : null, dt, train ? hero.gripped : false, mine(), (r, b) => {
      b.reps = (b.reps ?? 0) + 1;
      if (r.full || r.reps % 5 === 0) checkpoint(!first);
      const stat = say(o.stat === "strength" ? "Strength" : "Stamina");
      if (r.full && r.sets >= SETS) think("That’s enough for today. The rest happens while I sleep.");
      else if (r.risen) think(stat + " " + Math.floor(b[o.stat]) + " ↑", 2, true);
      else if (r.spent) think("I need a minute.", 2.4);
      else if (r.full) think(r.good > o.count * 0.7 ? "Good set. Breathe." : "Sloppy. Slower next time.", 2.2);
    });
    hero.offer = plan?.text ? plan : null;
    if (o?.stat && !train) {
      if (plan?.done) hero.offer = { text: say("Enough for today. Come back tomorrow."), label: "Look", tip: true, go: () => think("That’s enough for today. The rest happens while I sleep.") };
      else hero.offer = { text: say(o.label), label: o.label, go: () => (came = [x, z], train = o, hero.yaw = o.stand[2], hero.pitch = o.stat === "strength" ? -0.12 : -0.5) };
    } else if (train && plan?.done) [x, z] = came, train = null;
    if (state === "free") {
      if (o?.keris) hero.offer = unwrapped < 1 ? { text: say("Unwrap the yellow cloth"), label: "Unwrap", go: () => (state = "open", t = 0, V.play("cloth"), chat.classList.remove("on")) } : { text: say("Pick up the keris"), label: "Pick up", go: () => (state = "lift", t = 0, V.play("take"), chat.classList.remove("on")) };
      else if (o?.door) hero.offer = { text: say(ajar ? "Close the door" : "Open the door"), label: ajar ? "Close" : "Open", go: () => z < DOORS.study[1] - 0.29 && handle({ face: [1.5, 2.3], stand: ajar ? [1.28, 1.88] : [1.22, 1.72], closing: ajar, long: ajar ? 1.25 : 0.95, hands: () => swung("study"), go: () => (ajar = !ajar, V.play("door")) }) };
      else if (o?.front && abs(z - 6.89) > 0.325) hero.offer = { text: say(front ? "Close the door" : "Open the door"), label: front ? "Close" : "Open", go: () => handle({ face: [0.7, 6.89], stand: [0.7, z > 6.89 ? 7.42 : front ? 6.02 : 6.22], long: 1.1, hands: () => swung("front"), go: () => (front = !front, V.play("door")) }) };
      else if (o?.phone) hero.offer = { text: say("Read the messages"), label: "Read", go: () => (chat.classList.toggle("on") && notice(hero, "read") && (readUntil = clock + 5), preview = 0, met = true, checkpoint(!first)) };
      else if (o?.light) hero.offer = { text: say(dark.has(o.light) ? "Turn the light on" : "Turn the light off"), label: dark.has(o.light) ? "Light on" : "Light off", go: () => handle({ face: [o.at[0], o.at[2]], long: 0.75, hands: () => [[1, o.at[0], o.at[1], o.at[2]]], go: () => (dark.delete(o.light) || dark.add(o.light), V.play("click"), stale = 2) }) };
      else if (o?.saji && visit) hero.offer = { text: say("Look at the kitchen table"), label: "Look", go: () => (notice(hero, "rice"), think("Two plates. The rice is still warm.")) };
      else if (o?.saji) hero.offer = { text: say(lid ? "Put the food cover back" : "Lift the food cover"), label: lid ? "Cover" : "Lift", go: () => (lid = !lid, V.play("take"), lid && think("Mak left nasi lemak. Two packets. She still counts him.")) };
      else if (o?.gate) hero.offer = { text: say(ajar2 ? "Close the gate" : "Open the gate"), label: ajar2 ? "Close" : "Open", go: () => handle({ face: [0.75, 17], stand: [0.75, z > 17 ? 17.95 : 16.2], long: 0.9, hands: () => [[1, 0.9, -0.14, 17]], go: () => ajar2 ? closeLane() : openLane() }) };
      else if (o?.person) hero.offer = { text: say("Talk to %1").replace("%1", o.person.o.name), label: "Talk", go: () => chatter(o.person) };
      else if (o?.say) hero.offer = { text: say(o.label), label: "Look", go: () => think(o.say) };
      if (first && !met && cover <= 0.05 && room === "study" && z < 0.6 && abs(x) < 1.5) {
        met = true;
        preview = clock + 8;
        chat.classList.add("on");
        V.play("buzz");
        hero.heard?.push("buzz");
        checkpoint(false);
      }
      if (preview && clock >= preview) preview = 0, chat.classList.remove("on");
      if (!o?.phone && !preview) chat.classList.remove("on");
      if (cover > 0.05) hero.offer = null;
      if (!first && !met && clock > 3.4 && clock - rung > 9) rung = clock, V.play("buzz"), hero.heard?.push("buzz");
    }
    if (reach) {
      hero.offer = null;
      if (!reach.done && reach.t > 0.3) reach.done = true, reach.go();
      if (reach.t > reach.long) reach = null;
    }
    observe();
    rainy(dt);
    if (ajar && lift > 0) ajar = front = false, V.play("door");
    if (gap !== +front && room === "living" && z > 6.12 && x > -0.15 && x < 1.55) z = max(6.12, z - dt * 0.7);
    if (gap !== +front) gap = front ? min(1, gap + dt / 0.9) : max(0, gap - dt / 0.6), stale = 2;
    h.rooms.fronts.forEach((o, i) => o.rotation.y = (i ? -1.72 : 1.72) * ss(0, 1, gap));
    if (swing !== +ajar) swing = ajar ? min(1, swing + dt / 0.9) : max(0, swing - dt / 0.6), stale = 2;
    const e = ss(0, 1, swing), was2 = room;
    h.door.leaf.rotation.y = -1.66 * e;
    h.rooms.visible = swing > 0;
    if ((room = roomAt(x, z)) !== was2) stale = 2;
    if (state === "open") {
      unwrapped = min(1, t / 1.7);
      h.open(unwrapped);
      r.shadowMap.needsUpdate = true;
      if (unwrapped === 1) state = "free", checkpoint(!first);
    }
    if (state === "lift") {
      lift = min(1, t / 1.9);
      if (lift === 1) {
        state = "hold";
        t = 0;
        if (first) {
          think("There’s writing here. Jawi, I think. It’s too rusted to read.", 5);
          checkpoint(false);
        }
      }
    }
    if (state === "hold") {
      hero.offer = { text: say("Hold to draw the keris"), label: "Hold to draw", hold: true, go() {} };
      if (!first && p < 0.02 && !grip) hero.acts.push({ label: say("Put it down"), key: "G", go: () => (state = "down", t = 0) });
      p = grip ? min(1, p + dt * (0.1 + 0.2 * p)) : max(0, p - dt * 0.65);
      if (p === 1) cross();
    }
    if (state === "down") {
      lift = max(0, 1 - t / 1.2);
      if (!lift) state = "free";
    }
    if (state === "back") {
      p = max(0, 1 - ss(0, 2.6, t) * 1.0001);
      if (t < dt * 2) glare(0, 700);
      if (p <= 1e-4) p = 0, state = "hold";
    }
    if (state === "cross" && t > 0.5) return leave(), setTimeout(() => glare(0, 1900), 80);
    year = when(p);
    const speed = dt > 0 ? (p - was) / dt : 0, who = LINE.find(([, b]) => b <= year - 19 || b === 1485) ?? LINE.at(-1), i = LINE.indexOf(who);
    if (p > 0.004 && who[0] !== name) {
      if (name) V.play("drum", min(1, i / 20));
      name = who[0];
      years.dataset.n = i;
    }
    if (p <= 0.004) name = "";
    years.style.opacity = +(p > 0.02 && state !== "cross");
    years.innerHTML = `${round(year)}<span>${LINE[i][0]}${LINE[i + 1] ? ` bin ${LINE[i + 1][0]}` : ""}</span>`;
    if (abs(speed) > 0.02 && random() < dt * 16) V.play("scrape", p);
    wild += abs(speed) * dt * 60;
    V.mix(true, ss(1931, 2026, year) * (state === "cross" ? 0 : sky.level), ss(1983, 1990, year), outside(room) ? 1 : 0.3 * gap);
    paintAll();
    outdoors();
    const flick = min(1, abs(speed) * 7), day = 0.5 + 0.5 * sin(wild * 1.7);
    tube.intensity = 5 * on("study") * ss(1972, 1974, year) * (year < 1990 && year > 1971 && sin(clock * 47) > 0.2 ? 0.45 : 1);
    desk.intensity = 1.9 * on("study") * ss(1965, 1968, year);
    const lit = ss(1896, 1899, year) * (1 - ss(1938, 1962, year)), thick = 1 - ss(1511, 1870, year);
    flame.intensity = 2.6 * lit * (0.92 + 0.08 * sin(clock * 11) * sin(clock * 5.3));
    neon[0].intensity = 0.75 * ss(1985, 1995, year) * (0.72 + 0.28 * sin(clock * 0.9));
    neon[1].intensity = 0.8 * ss(1985, 2010, year) * (0.7 + 0.3 * sin(clock * 0.57 + 2));
    roadside(dt);
    const away = room !== "study", by = z < 3.53 && !outside(room) ? "kitchen" : "bedroom", lend = away ? by : "", glow = swing > 0;
    if (lend !== lent) {
      lent = lend;
      stale = 2;
      desk.position.set(...lent ? LAMP[lent] : [-0.33, 1.23, -1.81]);
      desk.color.copy(lent ? far[lent].color : new THREE.Color(1, 0.68, 0.36));
    }
    for (const k in far) far[k].intensity = glow && k !== lent ? POWER[k] * on(k) : 0;
    if (lent) desk.intensity = POWER[lent] * on(lent);
    flame.position.set(...glow ? LAMP.living : [2.16, 1.29, 0.12]);
    flame.color.setRGB(1, glow ? 0.76 : 0.5, glow ? 0.48 : 0.17);
    if (glow) flame.intensity = POWER.living * on("living");
    lamps(dt);
    fill.intensity = 0.7 * (0.2 + 0.8 * on("study")) * ss(1955, 1974, year) + 0.16 * lit;
    cell.intensity = 0.035 * +(year > 2024);
    soul.intensity = 0.05 * ss(0.4, 1, lift) + 0.75 * ss(0.35, 1, p) ** 2;
    blade.getWorldPosition(soul.position).sub(root.position).y += 0.14;
    soul.position.z += 0.12;
    sun.intensity = 0.22 + flick * day * 3.4 * ss(1931, 1990, year) + 0.5 * (1 - ss(1520, 1931, year));
    sun.color.setRGB(0.6 + 0.4 * flick * day, 0.75, 1 - 0.35 * flick * day);
    scene.environmentIntensity = 0.13 - 0.06 * (1 - ss(1511, 1931, year));
    G.uFogP.value.set(0.012 + 0.12 * thick, 0, 1.5, -1.45);
    G.uFogC.value.setRGB(0.4, 0.42, 0.4).multiplyScalar(0.25 + 1.1 * thick);
    G.uFogE.value.setRGB(0.07, 0.085, 0.09).multiplyScalar(0.4 + thick);
    G.uFogT.value.setRGB(0.1, 0.13, 0.14).multiplyScalar(0.3 + thick);
    G.uFogL.value.setRGB(0.04, 0.05, 0.05);
    h.fan.rotation.y += dt * 5.2 * ss(1983, 1992, year);
    const min60 = 47 + clock / 60 - (2026 - year) * 31;
    h.hands.minute.rotation.z = 1.002 - min60 * PI / 30;
    h.hands.hour.rotation.z = -0.951 - (9 + min60 / 60) * PI / 6;
    h.hands.second.rotation.z = 3.03 - floor(clock) * PI / 30;
    h.glass[1].map.offset.y += dt * 0.055 * sky.level;
    h.leaves.o.rotation.z = 0.006 * sin(clock * 0.8);
    for (const m of h.mist) {
      m.a += dt * m.go * (1 + abs(speed) * 30);
      if (m.a > 1.7) m.a -= 3.4;
      m.o.position.set(sin(m.a) * m.d, m.o.position.y, -cos(m.a) * m.d);
      m.o.rotation.y = -m.a;
      m.o.visible = (m.m.opacity = (0.13 + 0.6 * (1 - ss(1511, 1625, year))) * (1 - ss(1890, 1931, year)) * ss(1.7, 1.2, abs(m.a))) > 0;
    }
    still += dt;
    const live = year > 1983 && year < 2027 || lit > 0 || lift > 0;
    lights.forEach((l) => l.shadow.autoUpdate = l.shadow.needsUpdate = l.intensity > 0 && (stale > 0 || !away && (l !== flame || lit > 0)));
    if (stale > 0) stale--, r.shadowMap.needsUpdate = true;
    else if (live && !away && (still > 0.045 || dt === 0)) still = 0, r.shadowMap.needsUpdate = true;
  };
  const follow = (dt) => {
    me.group.visible = boom > 0.55;
    if (!me.group.visible) return;
    if (!stepped && !train && abs(turnTo(facing, hero.yaw + PI)) > 1.9) facing += turnTo(facing, hero.yaw + PI) * min(1, dt * 3);
    me.again();
    me.shoes(outside(room));
    me.group.position.set(x, Y + ground + (outside(room) ? 0.03 : 0.01), z);
    if (!train) {
      posed = false;
      me.group.rotation.set(0, facing, 0);
      me.move(stepped, dt);
      if (reach?.t > 0) return arm2(ours);
      if (!(shield > 0)) return;
      const { head } = me.bone, k = ss(0, 1, shield), fx = sin(facing), fz = cos(facing);
      head.rotateX(0.3 * k);
      me.group.updateMatrixWorld(true);
      head.getWorldPosition(A);
      return ours.hold(1, new V3(A.x + fx * 0.13 + fz * 0.03, A.y + 0.2, A.z + fz * 0.13 - fx * 0.03), new V3(-fx, -0.25, -fz), { reach: new V3(fz, 0.1, -fx), w: k, curl: 0.05, elbow: [0.9, -0.15, 0.3], deep: 0.06, off: 0.015 });
    }
    facing = train.stand[2] + PI;
    me.group.rotation.set(0, facing, 0);
    const lifts = train.stat === "strength", tall = lifts ? liftedTo(train.k) : BARS, turn = train.k * PI * 2, dip = lifts ? ss(1.1, 0.76, tall) : 0;
    const foot = (a) => [0.34 - 0.18 * cos(a), 0.05 + 0.2 * sin(a)], [ly, lz] = foot(turn), [ry, rz] = foot(turn + PI);
    stand(lifts ? pack({ hip: [0.87 - 0.13 * dip, -0.1 * dip], lean: 2 + 26 * dip, bend: 4, head: 2 - 12 * dip, l: [0.16, 0.07, 0.03, 0], r: [-0.16, 0.07, 0.03, 0], L: [0.3, tall, 0.4], R: [-0.3, tall, 0.4] })
      : pack({ hip: [1.1, -0.02], lean: 17, bend: 14, head: -8, l: [0.13, ly, lz, 12], r: [-0.13, ry, rz, 12], knee: [0.12, 0.3, 1], L: [0.27, 1.24, 0.58], R: [-0.27, 1.24, 0.58] }), dt, posed ? 30 : 1e3);
    posed = true;
    const way = lifts ? 1 : -1, wide = lifts ? 0.3 : 0.27;
    for (const i of [0, 1]) ours.hold(i, new V3(train.at[0] + way * (i ? wide : -wide), Y + LOW + tall, train.at[2] + (lifts ? 0 : 0.34)), new V3(way * (i ? -1 : 1), 0, 0), { elbow: [0.6, -0.8, -0.2], curl: 1, off: 0.026 });
  };
  let cover = 0, shown = false;
  const stool = h.root.children.filter((o) => o.userData.prop === "chair"), T0 = new V3(), T1 = new V3(), faced = new THREE.Quaternion();
  const poster = (cam, dt) => {
    cover = shown ? 1 : max(0, cover - dt / 2.2);
    for (const o of stool) o.visible = cover < 0.3;
    if (cover <= 0) return;
    const k = ss(0, 1, cover), slim = cam.aspect > 1.9, tall = cam.aspect < 1;
    T0.set(0.95 + 0.012 * sin(clock * 0.31), Y + 1.2 + 0.008 * sin(clock * 0.23), -0.35);
    T1.set(slim ? -0.62 : tall ? -0.1 : -0.42, Y + (slim ? 1 : tall ? 1.2 : 1.06), -1.9);
    faced.copy(cam.quaternion);
    A.copy(cam.position);
    cam.position.lerp(T0, k);
    lay2.lookAt(T0, T1, UP2);
    cam.quaternion.slerpQuaternions(faced, qt.setFromRotationMatrix(lay2), k);
    const fov = cam.fov + ((slim ? 31 : tall ? 62 : 40) - cam.fov) * k;
    if (abs(fov - cam.fov) > 0.01) cam.fov = fov, cam.updateProjectionMatrix();
    me.group.visible &&= cover < 0.35;
    cam.updateMatrixWorld();
  };
  const lay2 = new THREE.Matrix4(), qt = new THREE.Quaternion(), UP2 = new V3(0, 1, 0);
  const look = (cam, dt) => {
    kept.fov = cam.fov === 60 || cam.fov === 74 || cover > 0 ? kept.fov : cam.fov;
    const fov = cam.aspect < 0.8 ? 74 : 60;
    if (cam.fov !== fov) cam.fov = fov, cam.updateProjectionMatrix();
    const bob = 0.008 * +(taste.shake !== 0) * sin(pace / 0.62 * PI * 2);
    const press = train ? train.stat === "strength" ? 0.1 * (liftedTo(train.k) - 1.54) : 0.14 + 0.012 * sin(train.k * PI * 2) : 0;
    const pitch = hero.pitch - 0.1 * ss(0, 1, lift) * (1 - ss(0.1, 0.5, p)), away = taste.follow && !(room === "study" && (hero.offer?.label === "Read" || chat.classList.contains("on"))) && !lift && state !== "back" && state !== "cross" ? train ? 2.3 : 1.9 : 0;
    cam.position.set(x, Y + EYE + ground + (away ? 0 : bob + press), z);
    cam.rotation.set(pitch, hero.yaw, 0, "YXZ");
    let far = 0;
    const at = (d) => {
      const w = min(1, d / 0.9), side = 0.36 * w, up = 0.05 * w;
      return [x + cos(hero.yaw) * side + sin(hero.yaw) * cos(pitch) * d, EYE + ground + up - sin(pitch) * d, z - sin(hero.yaw) * side + cos(hero.yaw) * cos(pitch) * d];
    };
    while (far < away && airy(...at(far + 0.1), swing > 0.85, gap > 0.85)) far += 0.1;
    boom = away ? far < boom ? far : boom + (far - boom) * min(1, (dt || 1) * 5) : 0;
    if (boom > 0.05) {
      const [a, b, c] = at(boom);
      cam.position.set(a, Y + b, c);
    }
    YARD_HERO.value.set(x, Y + ground + 0.95, z, boom > 0.55 && outside(room) ? 1 : 0);
    follow(dt);
    cam.updateMatrixWorld();
    poster(cam, dt);
    cam3.copy(cam);
    cam3.updateMatrixWorld();
    pose(dt);
  };
  const light12 = () => {
    const out = outside(room);
    for (let i = 0; i < NL; i++) {
      const a = out && LAMPS[[0, 1, 9, 3][i]];
      if (a) {
        G.uLP.value[i].set(a.at[0], a.at[1] + Y, a.at[2], 0.05);
        G.uLC.value[i].set(...a.c).multiplyScalar(a.power * (i ? 1 : on("porch")) * [0.0014, 0.0009, 0, 0.0014][i]);
        continue;
      }
      const l = [tube, desk, flame, soul][i], v = G.uLP.value[i];
      if (!l) {
        v.set(0, -99, 0, 0.1);
        G.uLC.value[i].set(0, 0, 0);
        continue;
      }
      l.getWorldPosition(eye);
      v.set(eye.x, eye.y, eye.z, 0.05);
      const k = l.intensity * (swing > 0 ? [0.0011, lent ? 0.0008 : 0.0035, 0.0008, 0.007] : [0.0011, 0.0035, 0.004, 0.007])[i];
      G.uLC.value[i].set(l.color.r * k, l.color.g * k, l.color.b * k);
    }
  };
  const draw = (time) => {
    G.uTime.value = time;
    G.uFogCamY.value = Y + EYE + ground;
    G.uLite.value = 0;
    G.uReflOn.value = 0;
    light12();
    r.info.reset();
    const pre = post.noPre;
    post.noPre = null;
    post.render(scene, cam3);
    post.noPre = pre;
  };
  const wakeUp = (cam, dt) => {
    if (arrived > 6) return;
    if (!arrived) {
      cam.fov = kept.fov;
      cam.updateProjectionMatrix();
      title("Melaka, 1511", 4);
    }
    arrived += dt;
    const e = ss(0.5, 3.1, arrived);
    if (e < 1) {
      man.bone.head.getWorldPosition(eye);
      eye.x -= sin(hero.yaw) * 0.12;
      eye.z -= cos(hero.yaw) * 0.12;
      eye.y += 0.05;
      cam.position.lerpVectors(eye, A.copy(cam.position), e);
      cam.updateMatrixWorld();
      hero.me.body.visible = e > 0.24;
    }
  };
  const api = { on: false, sky, get covered() {
    return cover > 0.05;
  }, title(on) {
    shown = on;
    if (on) cover = 1;
  }, enter, step, look, draw, wakeUp, think, scene, get state() {
    return { state, p, lift, year, x, z, room, swing, gap, ground };
  }, set(o) {
    if ("p" in o) p = was = o.p;
    if ("lift" in o) lift = o.lift;
    if ("x" in o) x = o.x;
    if ("z" in o) z = o.z;
    ground = level(x, z);
    if ("doors" in o) [ajar, front] = o.doors, swing = +ajar, gap = +front, stale = 2;
    if (o.open) unwrapped = 1, h.open(1);
    if (o.state) state = o.state;
  }, tick(dt) {
    clock += dt;
    if (clock > until && thought.style.opacity > 0) thought.style.opacity = 0, document.documentElement.style.setProperty("--tip", "0px");
    if (arrived < 3) V.mix(false);
    head.step(hero, dt);
  } };
  const head = mind(think, folk);
  Object.assign(hero, { home, fallen, tell: think, arrive: (line, seconds) => title(line, seconds, "15vh"), glare, chime: () => V.play("ring") });
  paintAll();
  post.compile(scene);
  h.rooms.visible = yard.root.visible = false;
  return api;
}

export function portraits(r, S, people) {
  const size = [240, 300], target = new THREE.WebGLRenderTarget(size[0] * 2, size[1] * 2, { samples: 4 }), cam = new THREE.PerspectiveCamera(24, size[0] / size[1], 0.1, 20), data = new Uint8Array(size[0] * size[1] * 16), at = new V3(), spots = [new THREE.PointLight(0xffffff, 0, 9, 2), new THREE.PointLight(0xffffff, 0, 9, 2)], scene = new THREE.Scene();
  const { environment, fog } = S.scene, fogP = G.uFogP.value.clone();
  Object.assign(scene, { environment, fog, environmentIntensity: 0.55 });
  for (let i = 0; i < 8; i++) {
    const l = spots[i] ?? new THREE.PointLight(0xffffff, 0, 9, 2);
    l.castShadow = i > 4;
    l.shadow.autoUpdate = false;
    scene.add(l);
  }
  const key = new THREE.DirectionalLight(0xffffff, 0);
  key.castShadow = true;
  key.shadow.autoUpdate = false;
  scene.add(key);
  G.uFogP.value.set(0, 0, 1.5, -1.45);
  const shot = ({ m, look = 0, drop = 0 }, tone) => {
  const message = document.createElement("p"), end = document.createElement("div"), hint = document.createElement("div");
  message.style.background = "#245248";
  end.style.cssText = "position:fixed;inset:0;display:none;place-items:center;background:black;color:#ede1c4;font:clamp(38px,9vw,92px) Georgia,serif;letter-spacing:.3em;padding-left:.3em;z-index:999";
  hint.style.cssText = "position:fixed;top:5vh;left:50%;transform:translateX(-50%);font:15px system-ui;color:#fff4cf;text-shadow:0 1px 4px black;pointer-events:none;text-align:center";
  document.body.append(end, hint);
  let visit, finish = 0, readUntil = 0;
  const observe = () => {
    if (!visit || visit.done || cover > 0.05 || state !== "free") return;
    if (finish) {
      const elapsed = clock - finish;
      hero.offer = null;
      if (elapsed >= 5) end.style.display = "grid";
      if (elapsed >= 7) end.textContent = "KERIS";
      if (elapsed >= 10) {
        end.style.display = "none";
        finish = 0;
        notice(hero, "done");
      }
      return;
    }
    if (room === "living" && abs(x - (1.8 - z * 0.17)) < 1 && notice(hero, "prints")) think("Bare feet. Mine.");
    const reading = chat.classList.contains("on");
    const task = !visit.prints ? "Check the hallway" : !visit.rice ? "Look at the kitchen table" : !visit.read ? "Read the messages" : "";
    hint.textContent = reading || clock < until ? "" : say(task);
    if (visit.prints && visit.rice && visit.read && clock > until && clock > readUntil && !train && !reach) {
      chat.classList.remove("on");
      hero.offer = null;
      finish = clock;
      think("I was in Damak’s body. So who was in mine?", 5);
    }
  };
    const home = m.group.parent, was = [m.group.position.clone(), m.group.rotation.y, m.group.visible];
    scene.add(m.group);
    m.group.position.set(0, 60, 0);
    m.group.rotation.y = look;
    m.group.visible = true;
    m.move(0, 0.4);
    m.group.updateMatrixWorld(true);
    m.bone.head.getWorldPosition(at);
    cam.position.set(0, at.y + 0.02 + drop, 1.9);
    cam.lookAt(0, at.y - 0.03 + drop, 0);
    cam.updateMatrixWorld();
    spots[0].position.set(-0.7, at.y + 0.25, 1.5);
    spots[0].intensity = 5;
    spots[1].position.set(1.2, at.y - 0.1, 1.1);
    spots[1].intensity = 1.6;
    r.setRenderTarget(target);
    r.setClearColor(0x2a2a2a, 1);
    r.clear();
    r.render(scene, cam);
    r.readRenderTargetPixels(target, 0, 0, size[0] * 2, size[1] * 2, data);
    r.setRenderTarget(null);
    r.setClearColor(0, 1);
    home?.add(m.group);
    m.group.position.copy(was[0]);
    m.group.rotation.y = was[1];
    m.group.visible = was[2];
    const c = Object.assign(document.createElement("canvas"), { width: size[0], height: size[1] }), g = c.getContext("2d"), img = g.createImageData(...size);
    for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++) {
      const i = ((size[1] * 2 - 1 - y * 2) * size[0] * 2 + x * 2) * 4, o = (y * size[0] + x) * 4, l = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255, n = min(1, l ** 0.5 * 1.16) * 208 + 14 + (random() - 0.5) * 13;
      img.data.set([n * tone[0] + 14, n * tone[1] + 10, n * tone[2] + 6, 255], o);
    }
    g.putImageData(img, 0, 0);
    return c;
  };
  const out = people.map(({ list, tone, wide }) => {
    const W = wide ? 420 : size[0], H = wide ? 246 : size[1], c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d"), n = list.length, w = W / n;
    list.forEach((p, i) => {
      const o = shot(p, tone), k = w / H, cut = min(size[0], size[1] * k), tall = cut / k;
      g.drawImage(o, (size[0] - cut) / 2, (size[1] - tall) * 0.35, cut, tall, i * w, 0, w, H);
    });
    const s = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.66);
    s.addColorStop(0, "rgba(20,12,6,0)");
    s.addColorStop(1, "rgba(20,12,6,.7)");
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  G.uFogP.value.copy(fogP);
  target.dispose();
  return out;
}
function arm(man) {
  const skin = man.meshes.find((m) => m.material === man.mats.skin), dry = Object.assign(skin.material.clone(), { onBeforeCompile: skin.material.onBeforeCompile, customProgramCacheKey: skin.material.customProgramCacheKey, roughness: 1.4 }), g = skin.geometry, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, out = [];
  const mine = new Set(skin.skeleton.bones.map((b, i) => /lowerarm|hand|index|middle|ring|pinky|thumb|forearm/.test(b.name) ? i : -1));
  const ok = (i) => {
    let a = 0;
    for (let k = 0; k < 4; k++) if (mine.has(J.getComponent(i, k))) a += W.getComponent(i, k);
    return a > 0.25;
  };
  for (let i = 0; i < I.count; i += 3) {
    const t = [0, 1, 2].map((k) => I.getX(i + k));
    if (t.every(ok)) out.push(...t);
  }
  const geo = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) geo.setAttribute(n, a);
  geo.setIndex(out);
  const o = new THREE.SkinnedMesh(geo, dry);
  o.bind(skin.skeleton, skin.bindMatrix);
  o.frustumCulled = o.visible = false;
  skin.parent.add(o);
  return o;
}
function strap(h, man) {
  const f = h.fade(1989, 0.2), g = new THREE.Group(), v = new V3(), hand = man.bone.hand_l;
  const out = man.bone.middle_01_l.position.clone().normalize(), across = new V3().subVectors(man.bone.index_01_l.position, man.bone.pinky_01_l.position).normalize().negate(), back = new V3().crossVectors(across, out).normalize().negate(), side = new V3().crossVectors(out, back);
  h.watch.updateMatrixWorld(true);
  h.watch.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const a = v.z < 0 ? v.z / 0.089 * PI : v.z / 0.128 * PI, x = v.x, y = v.y;
      v.copy(out).multiplyScalar(x - 0.022).addScaledVector(back, cos(a) * (0.0215 + y)).addScaledVector(side, sin(a) * (0.0295 + y));
      P.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
    h.show(geo, h.dress(o.material, f), f, false, g);
  });
  g.fade = f;
  g.visible = false;
  hand.add(g);
  return g;
}
