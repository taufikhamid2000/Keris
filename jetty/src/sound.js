import { Vector3 } from "three";
import { captions } from "./captions.js";
import { palace } from "./istana.js";
import { bank, CX, CZ, shoreline, TOP, WATER } from "./map.js";
import { G } from "./shading.js";
import { around, heard as louder, hush, loud } from "./taste.js";
const { min, max, abs, exp, hypot, random } = Math, VOLUME = 0.8, ECHO = 0.18;
const RINGS = new Set(["hit", "hard", "cut", "chop", "pound", "block", "lock", "hurt", "fall", "smack", "knock"]);
const inPalace = (p) => abs(p.x - CX) < 33 && p.z - CZ < 9 && p.feet > TOP + 2.6 && (p.feet < TOP + 6 || palace.loft(p));
const inMasjid = (p) => abs(p.x + 51) < 7.4 && abs(p.z + 47) < 7.2 && p.feet > 1.3 && p.feet < 5.7;
export const indoors = (p) => !p.away && (inPalace(p) || inMasjid(p));
const between = (a, b) => a + random() * (b - a);

export function sound(p) {
  p.heard = [];
  const caption = captions();
  let ctx, out, air, bus, echo, level, rings = false, veil, tide, surf = 2, damp = 1, asked = 0, coast = -9, deep = false, hiss, last, before = 0, top = 0, lap = 1, groan = 5;
  const foot = new Vector3(), feet = ["l", "r"].map((s) => ({ bone: p.hero.bone["foot_" + s], pan: s === "l" ? -0.12 : 0.12, up: false }));
  const swell = (g, t, attack, len, gain) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(1e-4, t + len);
  };
  const place = (node, pan, to = bus) => {
    const s = ctx.createStereoPanner();
    s.pan.value = pan;
    node.connect(s).connect(to);
    if (rings) s.connect(echo);
  };
  const hold = () => {
    const t = ctx.currentTime;
    level.gain.cancelScheduledValues(t);
    level.gain.setTargetAtTime(0, t, 0.008);
    level.gain.setTargetAtTime(ECHO, t + 0.25, 0.06);
  };
  const band = (f, q, type = "bandpass") => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const tone = (f0, f1, len, gain, at = 0, pan = 0) => {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    swell(g, t, 0.003, len, gain);
    o.connect(g);
    place(g, pan);
    o.start(t);
    o.stop(t + len);
  };
  const brush = (f0, f1, q, len, gain, at = 0, pan = 0, attack = 0.003) => {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = band(f0, q), g = ctx.createGain();
    s.buffer = hiss;
    b.frequency.setValueAtTime(f0, t);
    b.frequency.exponentialRampToValueAtTime(f1, t + len);
    swell(g, t, attack, len, gain);
    s.connect(b).connect(g);
    place(g, pan);
    s.start(t, random() * 3, len);
  };
  const creak = (gain, at = 0, pan = 0) => {
    const t = ctx.currentTime + at, len = between(0.35, 0.9), base = between(34, 56), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(base, t);
    for (let i = 1; i < 6; i++) o.frequency.linearRampToValueAtTime(base * between(0.8, 1.35), t + len * i / 5);
    swell(g, t, len * 0.4, len, gain);
    for (const f of [between(340, 520), between(820, 1250)]) o.connect(band(f, 8)).connect(g);
    place(g, pan);
    o.start(t);
    o.stop(t + len);
  };
  const straw = (n, gain, at = 0, len = 0.14, pan = 0) => {
    for (let i = 0; i < n; i++) brush(between(2200, 6200), between(1800, 5200), 1.4, between(0.012, 0.035), gain * between(0.4, 1), at + random() * len, pan + between(-0.1, 0.1));
  };
  const swish = (gain, len = 0.24) => brush(420, 950, 0.8, len, gain, 0, 0, len * 0.45);
  const wood = (force, at = 0, pan = 0) => {
    const f = between(165, 235);
    tone(118, 58, 0.09 + force * 0.1, 0.42 * force, at, pan);
    tone(f, f * 0.94, 0.08 + force * 0.05, 0.13 * force, at, pan);
    tone(f * 2.3, f * 2.2, 0.06, 0.05 * force, at, pan);
    brush(between(1000, 1700), 700, 0.8, 0.035, 0.2 * force, at, pan);
  };
  const thatch = (force, at = 0, pan = 0) => {
    straw(5 + Math.round(force * 9), 0.14 + 0.34 * force, at, 0.1 + force * 0.08, pan);
    tone(92, 52, 0.1, 0.34 * force, at, pan);
  };
  const strike = (force, at, pan) => (abs(p.roof(p.x, p.z) - p.feet) < 0.1 ? thatch : wood)(force, at, pan);
  const grip = () => {
    const { x, y, z } = p.action.edge ?? {}, straws = p.w.roofs.some((r) => x > r.x0 - 0.1 && x < r.x1 + 0.1 && z > r.z0 - 0.1 && z < r.z1 + 0.1 && abs(r.h(x, z) - y) < 0.05);
    return straws ? thatch : wood;
  };
  const step = (force, pan) => {
    const soil = p.w.floors.reduce((h, f) => f.at && p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1 ? max(h, f.at(p.x, p.z)) : h, -99);
    if (abs(soil - p.feet) > 0.14) return strike(force, 0, pan);
    if (soil < WATER + 0.06) return slosh(0.2 * force + 0.04, 0.32, 0, pan), drops(3, 0.03, 0.08, 0.2);
    const sand = soil < -0.35, f = sand ? between(1500, 2300) : between(620, 980);
    brush(f, f * 0.5, 0.6, sand ? 0.13 : 0.08, (sand ? 0.26 : 0.34) * force, 0, pan, 0.012);
    tone(between(74, 96), 52, 0.06, 0.2 * force, 0, pan);
  };
  const land = (least) => {
    const force = max(least, min(1, (top - p.feet) / 2.6));
    strike(force);
    strike(force * 0.6, 0.035);
    if (force > 0.5) creak(0.05 * force, 0.07);
  };
  const cues = {
    jump: () => (strike(0.45), swish(0.05)),
    leap: () => (strike(0.7), swish(0.09, 0.45)),
    catch: () => (grip()(0.8, 0, -0.1), grip()(0.7, 0.03, 0.1), creak(0.06, 0.08)),
    pull: () => (swish(0.06, 0.4), grip()(0.3, 0.3), grip()(0.4, 0.54), grip()(0.35, 0.72)),
    climb: () => (grip()(0.4, 0.1), swish(0.05, 0.3), grip()(0.45, 0.38)),
    vault: () => (grip()(0.6, 0.08, -0.1), swish(0.07, 0.3)),
    fall: () => brush(300, 900, 0.7, 0.6, 0.07, 0, 0, 0.5),
    land: () => land(0.35),
    roll: () => (land(0.45), brush(500, 1100, 0.7, 0.4, 0.08, 0.02, 0, 0.1), strike(0.5, 0.16), strike(0.4, 0.34))
  };
  const drops = (n, gain, at, len) => {
    for (let i = 0; i < n; i++) {
      const f = between(500, 1500);
      tone(f, f * between(1.3, 1.9), between(0.03, 0.07), gain * between(0.3, 1), at + random() * len, between(-0.3, 0.3));
    }
  };
  const slosh = (gain, len, at = 0, pan = 0) => {
    brush(between(420, 620), between(900, 1300), 0.7, len, gain, at, pan, len * 0.3);
    brush(between(1900, 2600), 1200, 0.6, len * 0.8, gain * 0.35, at + len * 0.15, pan, len * 0.25);
  };
  const bubbles = (n, gain, len) => {
    for (let i = 0; i < n; i++) {
      const f = between(180, 460);
      tone(f, f * between(1.5, 2.3), between(0.04, 0.1), gain * between(0.4, 1), random() * len, between(-0.25, 0.25));
    }
  };
  let arm = 1;
  const heard = {
    leap: () => (strike(0.55), swish(0.07, 0.4)),
    swing: () => brush(between(520, 700), 1500, 0.8, 0.17, 0.11, 0, 0, 0.07),
    threat: (pan = 0) => (tone(520, 780, 0.16, 0.22, 0, pan), brush(700, 1700, 0.9, 0.2, 0.2, 0, pan, 0.08)),
    hit: () => (tone(165, 62, 0.1, 0.5), brush(1100, 420, 0.8, 0.07, 0.42), tone(420, 260, 0.05, 0.09)),
    hard: () => (tone(120, 40, 0.18, 0.7), brush(800, 260, 0.7, 0.12, 0.5), creak(0.05, 0.05)),
    cut: () => (brush(3800, 1500, 1.2, 0.12, 0.3), tone(150, 60, 0.1, 0.35), tone(2300, 2250, 0.3, 0.03)),
    chop: () => (wood(1), brush(2600, 900, 1.2, 0.05, 0.4), creak(0.03, 0.05)),
    pound: () => (tone(96, 44, 0.16, 0.6), wood(0.4, 0.01)),
    plant: () => (slosh(0.09, 0.22), drops(1, 0.03, 0.08, 0.1)),
    whistle: () => (tone(1500, 2350, 0.22, 0.14), tone(1505, 2360, 0.22, 0.05, 0.01), tone(2350, 1750, 0.34, 0.15, 0.25), brush(2300, 2600, 6, 0.5, 0.05, 0, 0, 0.05)),
    paper: () => (brush(2600, 4200, 1.2, 0.16, 0.12, 0, 0, 0.05), brush(1800, 900, 1, 0.12, 0.08, 0.1)),
    block: () => (wood(0.7), brush(1500, 700, 0.9, 0.06, 0.3)),
    lock: () => (wood(0.6), tone(880, 870, 0.5, 0.07), brush(2600, 900, 1, 0.12, 0.24)),
    hurt: () => (tone(110, 38, 0.24, 0.75), brush(600, 200, 0.7, 0.2, 0.5)),
    fall: () => (strike(1), brush(420, 160, 0.6, 0.3, 0.4, 0.02), strike(0.5, 0.13)),
    drawn: () => (brush(2600, 6200, 2.4, 0.34, 0.16, 0, 0, 0.16), tone(2100, 2090, 0.9, 0.05, 0.2), tone(3150, 3140, 0.7, 0.03, 0.2)),
    sheathed: () => (brush(5200, 2200, 2.2, 0.2, 0.12, 0, 0, 0.05), wood(0.3, 0.18)),
    rustle: () => (straw(16, 0.12, 0, 0.35), thatch(0.4, 0.05)),
    raga: () => (tone(between(190, 230), 120, 0.07, 0.34), brush(1300, 700, 1, 0.05, 0.22), tone(between(620, 700), 560, 0.05, 0.06)),
    wings: () => { for (let i = 0; i < 9; i++) brush(between(700, 1100), 420, 0.9, 0.07, between(0.05, 0.11), i * 0.075 + random() * 0.03, between(-0.5, 0.5), 0.02); },
    cluck: () => { for (let i = 0; i < 4; i++) tone(between(620, 820), between(380, 520), 0.07, 0.06, i * 0.09 + random() * 0.04, between(-0.4, 0.4)); brush(900, 500, 1, 0.3, 0.06); },
    plop: () => (tone(420, 150, 0.12, 0.3), drops(4, 0.06, 0.03, 0.25), brush(1500, 700, 0.8, 0.14, 0.12)),
    drip: () => (tone(700, 1150, 0.05, 0.08), drops(1, 0.05, 0.05, 0.1)),
    hooked: () => (brush(2400, 5200, 2, 0.18, 0.16), tone(420, 150, 0.12, 0.3), slosh(0.24, 0.4)),
    thrash: () => (slosh(0.2, 0.4, 0, between(-0.3, 0.3)), drops(5, 0.05, 0.05, 0.35)),
    reel: () => (tone(between(300, 420), 260, 0.035, 0.05), brush(1900, 1300, 2, 0.05, 0.05)),
    snap: () => (brush(5200, 1500, 1.4, 0.06, 0.4), tone(900, 220, 0.12, 0.12), swish(0.12, 0.4)),
    grabbed: () => (wood(0.3), brush(900, 1500, 1, 0.12, 0.08)),
    coins: () => [0, 0.07, 0.13, 0.24].forEach((a) => (tone(between(2600, 3400), 2500, 0.16, 0.05, a), brush(4200, 3600, 3, 0.03, 0.08, a))),
    sizzle: () => (brush(between(3600, 6400), between(2800, 5200), 1.1, between(0.08, 0.2), between(0.03, 0.075), 0, between(-0.1, 0.1), 0.02), random() < 0.25 && brush(between(900, 1600), 500, 2, 0.03, 0.12)),
    grab: () => p.action?.edge && grip()(0.16, 0, (arm = -arm) * 0.12),
    clutch: () => p.action?.edge && (grip()(0.55, 0.02, -0.1), grip()(0.45, 0.06, 0.1)),
    splash: () => {
      tone(130, 42, 0.32, 0.6);
      brush(900, 380, 0.5, 0.55, 0.55, 0, 0, 0.008);
      brush(3200, 1500, 0.5, 0.9, 0.2, 0.05, 0, 0.12);
      drops(12, 0.07, 0.35, 0.9);
      bubbles(10, 0.09, 0.8);
    },
    stroke: () => (slosh(0.15, 0.42, 0, (arm = -arm) * 0.25), drops(2, 0.035, 0.2, 0.3)),
    kick: () => (brush(160, 320, 0.8, 0.5, 0.2, 0, 0, 0.2), bubbles(3, 0.07, 0.4)),
    dive: () => (slosh(0.2, 0.5), bubbles(9, 0.1, 0.9)),
    surface: () => (slosh(0.22, 0.5), drops(6, 0.06, 0.15, 0.5), brush(1100, 1500, 1.6, 0.4, 0.09, 0.2, 0, 0.2)),
    gasp: () => (slosh(0.24, 0.5), drops(6, 0.06, 0.15, 0.5), brush(900, 1700, 2.2, 0.5, 0.28, 0.12, 0, 0.3), brush(1500, 800, 2, 0.45, 0.14, 0.75, 0, 0.1), brush(900, 1600, 2.2, 0.4, 0.2, 1.25, 0, 0.25)),
    out: () => (slosh(0.32, 0.6), drops(14, 0.07, 0.2, 1.5)),
    haul: () => (creak(0.08), creak(0.06, 0.45), straw(14, 0.1, 0.1, 0.7), brush(480, 900, 0.8, 0.8, 0.12, 0, 0, 0.4)),
    luff: () => { for (let i = 0; i < 3; i++) brush(between(520, 680), 260, 0.7, 0.09, 0.13, i * 0.11 + random() * 0.04, between(-0.3, 0.3), 0.02); },
    timber: () => creak(between(0.05, 0.1), 0, between(-0.6, 0.6)),
    knock: () => (wood(0.8), wood(0.5, 0.18), creak(0.08, 0.1)),
    scrape: () => (creak(0.12), brush(260, 150, 0.7, 0.9, 0.5, 0, 0, 0.15), wood(0.7), wood(0.5, 0.2)),
    crack: () => (wood(1), tone(82, 34, 0.3, 0.7), brush(1500, 320, 0.7, 0.24, 0.5), creak(0.12, 0.06)),
    anchor: () => (brush(760, 420, 1.1, 0.7, 0.16, 0, 0, 0.1), creak(0.07), tone(120, 40, 0.34, 0.55, 0.62), brush(1000, 360, 0.5, 0.7, 0.5, 0.62), drops(14, 0.06, 0.8, 1.4)),
    boom: () => (tone(96, 27, 0.9, 1), tone(170, 48, 0.24, 0.6), brush(1500, 90, 0.5, 1.5, 0.85, 0, 0, 0.004), brush(3800, 700, 0.7, 0.22, 0.4), creak(0.07, 0.2)),
    thunder: () => (tone(74, 25, 1.1, 0.42, 0, between(-0.5, 0.5)), brush(420, 80, 0.5, 1.6, 0.3, 0, between(-0.5, 0.5), 0.05)),
    whiz: () => brush(1700, 520, 3, 0.5, 0.2, 0, between(-0.7, 0.7), 0.2),
    plunge: () => (tone(150, 46, 0.26, 0.34), brush(900, 380, 0.5, 0.6, 0.34, 0, between(-0.5, 0.5), 0.01), brush(3200, 1500, 0.5, 0.9, 0.14, 0.05, 0, 0.12), drops(8, 0.05, 0.3, 0.8)),
    smash: () => (wood(1), wood(0.9, 0.04), tone(88, 30, 0.34, 0.9), brush(2100, 260, 0.6, 0.34, 0.62), straw(10, 0.2, 0.05, 0.4), creak(0.13, 0.1)),
    smack: () => (tone(150, 60, 0.16, 0.4), brush(1300, 320, 0.7, 0.2, 0.3), straw(5, 0.1, 0.03, 0.2)),
    gong: () => [1, 1.52, 2.36, 2.91].forEach((k, i) => tone(148 * k, 146 * k, 2.4 - i * 0.4, 0.16 / (i + 1))),
    oars: () => (tone(104, 60, 0.22, 0.3), brush(380, 200, 1, 0.05, 0.12), slosh(0.17, 0.5, 0.05, -0.35), slosh(0.17, 0.5, 0.08, 0.35), drops(4, 0.03, 0.3, 0.4))
  };
  const sea = (f, q, gain, rate, pan) => {
    const s = ctx.createBufferSource(), b = band(f, q), g = ctx.createGain(), o = ctx.createOscillator(), depth = ctx.createGain();
    s.buffer = hiss;
    s.loop = true;
    g.gain.value = gain;
    o.frequency.value = rate;
    depth.gain.value = gain * 0.55;
    o.connect(depth).connect(g.gain);
    s.connect(b).connect(band(f * 2.2, 0.5, "lowpass")).connect(g);
    place(g, pan, tide);
    s.start(0, random() * 3);
    o.start();
  };
  const looped = (from, rise, gain) => {
    let n = null;
    return (k = 0) => {
      if (!n) {
        if (k < 0.02) return;
        const s = ctx.createBufferSource(), b = band(from, 0.55);
        n = { g: ctx.createGain(), b };
        s.buffer = hiss;
        s.loop = true;
        n.g.gain.value = 0;
        s.connect(b).connect(n.g).connect(air);
        s.start(0, random() * 3);
      }
      n.g.gain.setTargetAtTime(k * gain * (0.8 + 0.2 * Math.sin(ctx.currentTime * 2.3)), ctx.currentTime, 0.15);
      n.b.frequency.setTargetAtTime(from + rise * k, ctx.currentTime, 0.2);
    };
  };
  const blow = looped(380, 620, 0.3), wash = looped(230, 420, 0.4);
  const wake = () => {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      bus = out;
      out.gain.value = VOLUME * loud();
      air = ctx.createGain();
      air.gain.value = around();
      air.connect(out);
      veil = band(20000, 0.5, "lowpass");
      out.connect(veil).connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      echo = ctx.createDelay(0.1);
      echo.delayTime.value = 0.06;
      level = ctx.createGain();
      level.gain.value = ECHO;
      const wall = band(1900, 0.5, "lowpass"), again = ctx.createDelay(0.1), fade = ctx.createGain();
      again.delayTime.value = 0.037;
      fade.gain.value = 0.42;
      echo.connect(wall).connect(level).connect(out);
      wall.connect(again).connect(fade).connect(echo);
      tide = ctx.createGain();
      tide.connect(air);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      hiss.getChannelData(0).forEach((_, i, a) => a[i] = random() * 2 - 1);
      sea(210, 0.6, 0.12, 0.11, -0.4);
      sea(230, 0.6, 0.12, 0.083, 0.4);
      sea(540, 1.1, 0.07, 0.19, 0.55);
      sea(660, 1.1, 0.065, 0.14, -0.6);
      sea(1300, 0.8, 0.014, 0.23, 0);
    }
    if (ctx.state === "suspended" && !document.hidden) ctx.resume();
  };
  for (const e of ["keydown", "pointerdown", "pointerup"]) addEventListener(e, wake);
  document.addEventListener("visibilitychange", () => ctx?.[document.hidden ? "suspend" : "resume"]());
  addEventListener("keydown", (e) => {
    if (e.code !== "KeyM" || e.repeat) return;
    hush();
  });
  louder.add(() => {
    out?.gain.setTargetAtTime(p.away ? 0 : VOLUME * loud(), ctx.currentTime, 0.04);
    air?.gain.setTargetAtTime(around(), ctx.currentTime, 0.04);
  });
  let gone = false;
  return (dt) => {
    const news = p.heard.splice(0);
    caption(news, dt);
    if (ctx?.state !== "running" || !loud()) return;
    if (gone !== !!p.away) out.gain.setTargetAtTime((gone = !!p.away) ? 0 : VOLUME * loud(), ctx.currentTime, gone ? 0.12 : 0.7);
    if (gone) return;
    if (deep !== !!p.sunk) {
      deep = !!p.sunk;
      veil.frequency.setTargetAtTime(deep ? 620 : 20000, ctx.currentTime, 0.05);
    }
    const inside = indoors(p);
    for (const n of news) {
      rings = inside && RINGS.has(n.cue ?? n);
      if (inside && !rings) hold();
      heard[n.cue ?? n]?.(n.pan);
    }
    rings = inside;
    blow(p.rush);
    wash(p.wash);
    const swims = p.mode?.name === "swim";
    const name = p.action?.name;
    if (name && (name !== last || p.p < before)) cues[name]?.();
    else if (!name && last === "jump" && !swims) land(0.35);
    last = name;
    before = p.p;
    top = name && name !== "land" && name !== "roll" ? max(top, p.feet) : p.feet;
    for (const f of feet) {
      const y = f.bone.getWorldPosition(foot).y - p.feet;
      if (swims) f.up = false;
      else if (y > 0.13) f.up = true;
      else if (y < 0.095 && f.up) {
        f.up = false;
        if ((!name || name === "land") && p.speed > 0.5) step(p.speed > 3 ? 0.4 : 0.26, f.pan);
      }
    }
    rings = false;
    bus = air;
    if ((asked -= dt) < 0) {
      asked = 0.4;
      coast = shoreline(p.x, p.z);
      damp = exp(-max(0, min(coast, bank(p.x, p.z)) - 4) / 38);
      tide.gain.setTargetAtTime(0.1 + 0.9 * damp, ctx.currentTime, 0.7);
    }
    if (G.uSwell.value > 0 && (surf -= dt) < 0) {
      surf = between(3.1, 4.9);
      const k = G.uSwell.value * exp(-max(0, abs(coast) - 3) / 20), pan = between(-0.55, 0.55);
      if (k > 0.03) brush(480, 1450, 0.45, 2.2, 0.3 * k, 0, pan, 1), brush(2700, 1500, 0.6, 2.7, 0.11 * k, 0.8, pan * 0.6, 0.5);
    }
    if ((lap -= dt) < 0 && damp < 0.2) lap = 1;
    if (lap < 0) {
      lap = between(0.35, 1.9);
      const f = between(190, 420), pan = between(-0.9, 0.9);
      for (let i = 0; i < 1 + random() * 2; i++) tone(f * between(0.9, 1.1), f * between(1.4, 1.9), between(0.05, 0.12), between(0.03, 0.08), i * between(0.07, 0.13), pan);
    }
    if ((groan -= dt) < 0 && hypot(p.x, p.z + 6) > 48 && hypot(p.x + 135, p.z + 112) > 34) groan = 3;
    if (groan < 0) {
      groan = between(6, 15);
      creak(between(0.02, 0.045), 0, between(-0.9, 0.9));
    }
    bus = out;
  };
}
