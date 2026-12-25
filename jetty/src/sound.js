import { Vector3 } from "three";
const { min, max, abs, random } = Math, VOLUME = 0.8, KEY = "keris-mute";
const between = (a, b) => a + random() * (b - a);
const saved = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export function sound(p) {
  let ctx, out, hiss, muted = saved(), last, before = 0, top = 0, lap = 1, groan = 5;
  const foot = new Vector3(), feet = ["l", "r"].map((s) => ({ bone: p.hero.bone["foot_" + s], pan: s === "l" ? -0.12 : 0.12, up: false }));
  const swell = (g, t, attack, len, gain) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(1e-4, t + len);
  };
  const place = (node, pan) => {
    const s = ctx.createStereoPanner();
    s.pan.value = pan;
    node.connect(s).connect(out);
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
    const { x, y } = p.action.edge ?? {}, straws = p.w.roofs.some((r) => abs(r.h(x) - y) < 0.05);
    return straws ? thatch : wood;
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
  const sea = (f, q, gain, rate, pan) => {
    const s = ctx.createBufferSource(), b = band(f, q), g = ctx.createGain(), o = ctx.createOscillator(), depth = ctx.createGain();
    s.buffer = hiss;
    s.loop = true;
    g.gain.value = gain;
    o.frequency.value = rate;
    depth.gain.value = gain * 0.55;
    o.connect(depth).connect(g.gain);
    s.connect(b).connect(band(f * 2.2, 0.5, "lowpass")).connect(g);
    place(g, pan);
    s.start(0, random() * 3);
    o.start();
  };
  const wake = () => {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = muted ? 0 : VOLUME;
      out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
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
    muted = !muted;
    out?.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.04);
    try {
      localStorage.setItem(KEY, muted ? "1" : "0");
    } catch {
    }
  });
  return (dt) => {
    if (ctx?.state !== "running" || muted) return;
    const name = p.action?.name;
    if (name && (name !== last || p.p < before)) cues[name]?.();
    else if (!name && last === "jump") land(0.35);
    last = name;
    before = p.p;
    top = name && name !== "land" && name !== "roll" ? max(top, p.feet) : p.feet;
    for (const f of feet) {
      const y = f.bone.getWorldPosition(foot).y - p.feet;
      if (y > 0.13) f.up = true;
      else if (y < 0.095 && f.up) {
        f.up = false;
        if ((!name || name === "land") && p.speed > 0.5) strike(p.speed > 3 ? 0.4 : 0.26, 0, f.pan);
      }
    }
    if ((lap -= dt) < 0) {
      lap = between(0.35, 1.9);
      const f = between(190, 420), pan = between(-0.9, 0.9);
      for (let i = 0; i < 1 + random() * 2; i++) tone(f * between(0.9, 1.1), f * between(1.4, 1.9), between(0.05, 0.12), between(0.03, 0.08), i * between(0.07, 0.13), pan);
    }
    if ((groan -= dt) < 0) {
      groan = between(6, 15);
      creak(between(0.02, 0.045), 0, between(-0.9, 0.9));
    }
  };
}
