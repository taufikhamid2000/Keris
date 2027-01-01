import { fitting } from "./physique.js";
import { taste } from "./taste.js";
import { say } from "./words.js";
const { floor, max, min } = Math;

export const START = {
  aiman: { strength: 15, stamina: 20, muscle: 20, fat: 22 },
  damak: { strength: 22, stamina: 26, muscle: 28, fat: 24 },
  damar: { strength: 34, stamina: 10, muscle: 34, fat: 30 },
  som: { strength: 16, stamina: 8, muscle: 18, fat: 44 },
  wan: { strength: 46, stamina: 38, muscle: 52, fat: 22 }
};
const NAMES = { strength: "Strength", stamina: "Stamina", focus: "Focus" }, LIMIT = 2.5, LEAN = new Set(["fish", "kembung", "siakap", "todak", "pari"]);
const lose = (days) => days < 4 ? 0 : days < 8 ? 0.01 : days < 15 ? 0.02 : 0.03;

export function mobility({ muscle, fat, strength, practice = 0 }) {
  const load = max(0, fat - 12) + muscle * .42;
  const power = strength + practice * .8;
  const lift = min(1, max(0, (power + 20 - load) / 90));
  const effort = max(.9, min(1.35, 1 + (load - power * .55) / 250));
  return { pace: 1 + .085 * lift, jump: 1 + .055 * lift, effort };
}

export function body(start) {
  const b = { practice: 0, ...start, peak: { strength: start.strength, stamina: start.stamina }, idle: { strength: 0, stamina: 0 }, done: {}, lean: 0 };
  return Object.assign(b, {
    train(kind, what, amount) {
      const done = b.done[kind] ?? 0, back = b[what] < b.peak[what] ? 2 : 1, gain = amount * back * (1 - b[what] / 105) / (1 + (done / LIMIT) ** 2) * (what === "strength" && b.lean > 0 ? 1.5 : 1);
      if (kind === "climb") b.practice = min(100, b.practice + gain * 3);
      b.done[kind] = done + amount;
      b[what] = min(100, b[what] + gain);
      b.idle[what] = 0;
      b.peak[what] = max(b.peak[what], b[what]);
      if (what === "strength") b.muscle = min(100, b.muscle + gain * (b.lean > 0 ? 1.3 : 0.75));
      b.fat = max(6, b.fat - gain * 0.35);
      return gain;
    },
    eat(k, kind, full) {
      if (LEAN.has(kind)) b.lean = 1;
      if (full) b.fat = min(95, b.fat + k * 1.6);
    },
    day(fades) {
      b.done = {};
      b.sets = {};
      b.lean = max(0, b.lean - 1);
      for (const k of ["strength", "stamina"]) {
        const r = lose(++b.idle[k]);
        if (!fades || !r) continue;
        const to = max(b.peak[k] * 0.75, b[k] * (1 - r));
        if (k === "strength") b.muscle = max(8, b.muscle - (b[k] - to));
        b[k] = min(b[k], to);
      }
    }
  });
}

export async function loadFit({ world }) {
  const bodies = Object.fromEntries(Object.entries(START).map(([k, v]) => [k, body(v)])), mind = { focus: 10, done: 0 }, carvers = new Map();
  const bar = document.createElement("div"), note = document.createElement("div"), edge = document.createElement("div");
  bar.id = "focus";
  bar.innerHTML = "<i></i>";
  note.id = "gain";
  edge.id = "calm";
  document.getElementById("vitals").append(bar);
  document.body.append(edge, note);
  let h = null, calm = 1, on = false, last = {}, was = {}, hour = null, shown = 0, clock = 0, shaped = 0;
  const who = () => h?.parts.find((p) => p.heirs)?.heirs.bodyOf ?? "damak", me = () => h?.mode?.name === "now" ? bodies.aiman : bodies[who()] ?? bodies.damak;
  const tell = (k, v) => {
    const n = floor(v), id = who() + k;
    if (last[id] !== undefined && n > last[id]) note.textContent = `${say(NAMES[k])} ${n} ↑`, note.classList.add("on"), shown = clock + 3;
    last[id] = n;
  };
  const train = (kind, what, amount) => {
    if (what !== "focus") return void me().train(kind, what, amount);
    mind.done += amount;
    mind.focus = min(100, mind.focus + amount * (1 - mind.focus / 105) / (1 + (mind.done / (LIMIT * 2)) ** 2));
  };
  const still = () => {
    if (on) return on = false;
    if (calm > 0.15 && !h.away && (!h.mode || /^(fight|ride)$/.test(h.mode.name))) on = true, h.heard?.push("swing");
  };
  addEventListener("keydown", (e) => e.code === "KeyV" && !e.repeat && !e.ctrlKey && !e.metaKey && h && h.mode?.name !== "fight" && still());
  const watch = (dt) => {
    const m = h.mode?.name, a = h.action?.name, moving = h.speed > 0.3 || h.stickX || h.stickZ || h.keys.has("KeyW");
    if (h.sprinting && !m) train("run", "stamina", dt * 0.018);
    if (m === "swim" && h.speed > 0.3) train("swim", "stamina", dt * 0.014), train("swim2", "strength", dt * 0.005);
    if (m === "row" && moving) train("row", "strength", dt * 0.012), train("row2", "stamina", dt * 0.006);
    if (m === "raga") train("raga", "stamina", dt * 0.01);
    if (m === "read" || m === "pray") {
      train(m, "focus", dt * .045);
      if (m === "pray") last[who() + "focus"] = floor(mind.focus);
    }
    if (m === "sit") train("sit", "focus", dt * 0.03);
    if (m === "fish") train("fish", "focus", dt * 0.012);
    if (a !== was.a && /^(pull|climb|scale|hang|catch|vault|leap)$/.test(a ?? "")) train("climb", "strength", 0.09);
    if (h.tried.hits > (was.hits ?? h.tried.hits) && m === "fight") train("fight", "strength", 0.05 * (h.tried.hits - was.hits));
    was = { a, hits: h.tried.hits };
  };
  return {
    groups: [],
    fit: { bodies, mind, train, still, me, get slow() {
      return on;
    }, get calm() {
      return calm;
    }, set calm(n) {
      calm = n;
    } },
    keep: () => ({ fit: { bodies: Object.fromEntries(Object.entries(bodies).map(([k, { train, eat, day, ...b }]) => [k, b])), mind: { ...mind } } }),
    recall({ fit }) {
      for (const k in fit?.bodies ?? {}) if (bodies[k]) Object.assign(bodies[k], fit.bodies[k]);
      Object.assign(mind, fit?.mind);
      last = {};
    },
    update(hero, cam, dt) {
      if (!h) {
        h = hero;
        h.train = train;
        h.still = still;
        h.ate = (k, kind) => me().eat(k, kind, h.energy > 0.92);
      }
      clock += dt;
      const b = me(), time = h.parts.find((p) => p.cycle)?.cycle.time;
      if (time !== undefined) {
        if (hour !== null && time < hour - 6) for (const o of Object.values(bodies)) o.day(o === b && taste.fades), mind.done = 0;
        hour = time;
      }
      if (dt > 0) watch(dt);
      h.mobility = mobility(b);
      h.tire = max(0.35, 1.3 - 0.0115 * b.stamina) * h.mobility.effort;
      h.force = max(-0.3, (b.strength - 22) / 60);
      h.guarded = min(1.05, 1.09 - 0.004 * b.strength);
      if (on && (h.away || h.mode && !/^(fight|ride)$/.test(h.mode.name) || calm <= 0)) on = false;
      calm = on ? max(0, calm - dt / (h.slow || 1) / (2.5 + mind.focus * 0.05)) : min(1, calm + dt / (h.mode?.name === "sit" ? 6 : 26));
      if (on) train("calm", "focus", dt * 0.05);
      h.slow = on ? 0.4 : 1;
      if (h.mode?.name === "fight" && !h.floored) h.acts.push({ label: "Focus", key: "V", go: still });
      for (const k of ["strength", "stamina"]) tell(k, b[k]);
      tell("focus", mind.focus);
      if (clock > shown) note.classList.remove("on");
      bar.style.opacity = +(calm < 0.995);
      bar.firstElementChild.style.transform = `scaleX(${calm})`;
      edge.classList.toggle("on", on);
      if ((shaped -= dt) < 0) {
        shaped = 3;
        const man = h.hero.as ?? h.hero, s = START[who()] ?? START.damak;
        if (!carvers.has(man)) carvers.set(man, fitting(man, man === h.hero));
        carvers.get(man)((b.muscle - s.muscle) / 55, (b.fat - s.fat) / 50);
      }
    }
  };
}
