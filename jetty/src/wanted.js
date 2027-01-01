import { barges } from "./folk.js";
import { loadGuards } from "./guards.js";
import { palace } from "./istana.js";
import { file } from "./load.js";
import { arrest } from "./penjara.js";
import { say } from "./words.js";
const { abs, hypot, max, min } = Math, NAME = "Palace guard";
const WARN = {
  shove: ["You there! Stop shoving people about.", "Enough! Keep your hands to yourself."],
  roof: ["You on the roof! Get down from there!", "That is the Sultan’s roof, not a hill. Come down."],
  horse: ["That is not your horse. Get down!"],
  throw: ["You there! Stop throwing things at people.", "Enough! Put that down, now."],
  theft: ["You there! Pay for what you take."],
  blame: ["You there! People are complaining about you."]
};
const THRONE = ["Away from the throne!"], HORSE = ["Come back with that horse!"], ELEPHANT = ["He has taken the Sultan’s elephant! Block the way out!"], STEAL = ["Stop, thief!"], HUH = ["What was that?", "Did you hear something? Over there."], CHASE = ["Stop! In the Sultan’s name!", "After him!"];
const OUT = { swim: ["Get out of that water!", "He has to come out sometime."], row: ["Bring that sampan back!"], high: ["Come down from there!", "We can wait all night."] };
const LOST = ["Where did he go?", "He can’t be far. Look around."];
const COOL = 9, HOUSE = { x: -14.8, z: -42, yaw: -1.6 }, PATH = { x: -7.2, z: -48.5, yaw: 3.1 }, JETTY = { x: 0, z: 5.2, yaw: 0 };
let asked = 0, cause = "shove", crime = "blame", sounds = [];

export const trouble = (level, why = "blame") => {
  asked = max(asked, level);
  cause = why;
};

export const noise = (x, z, reach) => sounds.push([x, z, reach]);

function icons() {
  const box = document.createElement("div");
  box.id = "wanted";
  box.style.cssText = "position:fixed;left:calc(14px + env(safe-area-inset-left));top:calc(60px + env(safe-area-inset-top));display:flex;gap:4px;pointer-events:none;filter:drop-shadow(0 1px 3px #000c)";
  const keris = '<svg viewBox="0 0 20 48" width="24" height="57" style="opacity:0;transform:translateY(-8px);transition:opacity .35s,transform .35s"><path d="M8 17C5 22 11 24 8 29S11 36 9 40L10 47 12 40C14 36 9 33 12 29S9 22 13 17Z" fill="#f4e6c8" stroke="#1a1410" stroke-width="1"/><path d="M3 14.500Q10 12 18 16L16 18.500Q10 16.500 5 18Z" fill="#ffc27a" stroke="#1a1410" stroke-width="1"/><path d="M8.500 14C7 9 9 7 7 4.500 6 2 10 .8 12.500 2.500 15 5 12 8 12.500 14Z" fill="#c4442e" stroke="#1a1410" stroke-width="1"/></svg>';
  box.innerHTML = keris.repeat(3);
  document.body.append(box);
  let was = 0;
  return (level, fading, t) => {
    if (level !== was) [...box.children].forEach((k, i) => Object.assign(k.style, { opacity: +(i < level), transform: i < level ? "" : "translateY(-8px)" }));
    if (level !== was && document.getElementById("pitis")) document.getElementById("pitis").style.marginLeft = `${level * 28}px`;
    was = level;
    box.style.opacity = fading ? 0.65 + 0.35 * Math.cos(t * 5) : 1;
  };
}

export async function loadWanted({ renderer, world, folk }) {
  const guards = await loadGuards(renderer, world), show = icons(), black = document.createElement("div");
  black.style.cssText = "position:fixed;inset:0;background:#05080a;opacity:0;pointer-events:none;transition:opacity .4s";
  document.body.append(black);
  let level = 0, hunted = false, hits = [], strikes = 0, warned = 0, cool = 0, clock = 0, hard = 0, quiet = 0, grab = 0, lines = 0, lost = false;
  let ridden = null, stolen = null;
  const mount = (hero) => {
    if (hero.mode?.name !== "ride") return null;
    const herd = hero.parts.find((p) => p.herd)?.herd.filter((h) => h.steed) ?? [], far = (h) => hypot(h.steed.x - hero.x, h.steed.z - hero.z);
    return herd.reduce((a, b) => a && far(a) < far(b) ? a : b, null);
  };
  const speak = (list, seconds = 2.6, wait = 5) => {
    if (clock < quiet) return;
    quiet = clock + wait;
    folk.hail(say(NAME), say(list[lines++ % list.length]), seconds);
  };
  let safe = false, high = 0, throned = false;
  folk.onBarge = () => {
    if (safe || world.arrest) return;
    hits = hits.filter((t) => clock - t < 20);
    if (clock - (hits.at(-1) ?? -9) < 1.2) return;
    hits.push(clock);
    if (level || hits.length > 2) trouble(1, "shove");
  };
  world.blame = trouble;
  const calm = () => {
    level = strikes = warned = cool = grab = 0;
    hunted = lost = folk.busy = false;
    hits = [];
    guards.list.forEach(guards.home);
  };
  const chase = (hero, to) => {
    level = max(level, to);
    crime = cause;
    cool = 0;
    grab = hunted ? 0 : -1;
    const g = guards.alarm(hero, level > 2 ? 999 : 26, hunted ? 0 : 0.8, level > 2);
    hunted = folk.busy = true;
    g.pointing = 1.2;
    quiet = 0;
    speak(stolen ? stolen.name === "horse" ? HORSE : ELEPHANT : cause === "throne" ? THRONE : cause === "theft" ? STEAL : CHASE);
    cause = "blame";
  };
  const answer = (hero) => {
    const to = world.holder === "wan" ? 0 : asked;
    asked = 0;
    if (world.holder === "wan" && (level || hunted)) calm();
    if (!to || hero.mode === held || safe && !hunted) return;
    if (!hunted && guards.list.every((g) => hypot(g.x - hero.x, g.z - hero.z) > 85)) return void (world.trust = max(0, (world.trust || 0) - to * 0.5));
    if (to > 1) return (to > level || !hunted) && chase(hero, to);
    if (hunted) return;
    cool = 0;
    if (!level) {
      level = 1;
      const g = [...guards.list].sort((a, b) => a.d - b.d)[0];
      Object.assign(g, { task: { t: 0 }, way: null, rest: 0 });
    } else if (warned && ++strikes > 1) chase(hero, 2);
  };

  const send = (hero) => {
    const to = (hero.z < -30 ? [HOUSE, PATH] : [JETTY]).find((s) => {
      const y = hero.floor(s.x, s.z, 1.5);
      return hero.footing(s.x, s.z, y) && !hero.hits(s.x, s.z, y);
    }) ?? (hero.z < -30 ? PATH : JETTY);
    const feet = hero.floor(to.x, to.z, 1.5);
    Object.assign(hero, { x: to.x, z: to.z, feet, yaw: to.yaw, pitch: -0.035, heading: to.yaw + Math.PI, turned: to.yaw + Math.PI });
    calm();
    guards.list.forEach((g) => guards.place(g, hero));
  };
  const prison = arrest({ world, folk, guards, black, rest: JSON.parse(new TextDecoder().decode(await file("hero/pose.json"))), calm, trouble }), held = prison.mode;
  const seize = (hero) => {
    quiet = 0;
    prison.seize(hero, level, crime);
  };
  const reached = (hero) => guards.list.some((g) => {
    if (g.brain.state !== "alert" || prison.safe || g.hold > 0 || hero.mode?.under && hero.mode.name !== "crouch" || g.duel || hero.mode?.name === "fight") return false;
    if (ridden) return abs(ridden.steed.speed) < 1.5 && abs(ridden.steed.y - g.y) < 1 && g.d < (ridden.name === "horse" ? 1.7 : 2.6);
    const mode = hero.mode?.name, up = abs(hero.feet - g.y);
    return mode === "row" ? g.d < 1.35 && up < 1.4 : mode === "swim" ? g.d < 0.95 && up < 1.6 : g.d < 0.95 && up < 1;
  });

  const update = (hero, cam, dt) => {
    clock += dt;
    ridden = mount(hero);
    stolen = ridden?.name === "horse" && world.leave?.() ? null : ridden;
    guards.update(hero, cam, dt, hunted, level > 2, ridden ? ridden.name === "horse" ? 1 : 1.8 : 0.3);
    if (dt <= 0) return;
    safe = !!world.sanctuary?.some((s) => hero.x > s.x0 && hero.x < s.x1 && hero.z > s.z0 && hero.z < s.z1);
    if (palace.roof(hero)) {
      if (clock > high) trouble(1, "roof");
      high = clock > high ? clock + 9 : high;
    }
    const throne = palace.throne(hero);
    if (throne && !throned) trouble(2, "throne");
    throned = throne;
    answer(hero);
    for (const s of sounds.splice(0)) if (guards.hear(...s, hero) && !hunted) speak(HUH, 2.2, 4);
    if (hero.speed > 3 && !hero.mode && !hero.action) hard = clock + 0.25;
    for (const g of guards.list) if (!g.duel && barges(hero, g, clock < hard) && !(clock < g.sore)) {
      g.sore = clock + 1.5;
      folk.onBarge(g);
    }
    const seen = hunted && guards.list.filter((g) => g.sees && g.brain.state === "alert"), out = seen && seen.length > 0 && seen.every((g) => g.out);
    prison.step(hero, dt);
    if (hero.mode === held) grab = 0;
    else if (hunted) {
      grab = !safe && reached(hero) ? grab + dt : min(grab + dt, max(0, grab - dt));
      if (grab > (hero.mode?.name === "row" ? 1.2 : ridden ? 0.6 : 0.22)) seize(hero);
      else if (seen.length && !out && !safe) {
        if (level < 2) chase(hero, 2);
        cool = 0;
        lost = false;
      } else {
        cool += dt * (out ? 0.6 : guards.list.some((g) => g.brain.state === "search" && !g.there) ? 0.5 : 1) * (1 + 0.5 * (world.trust ?? 0));
        if (out && !safe) {
          const g = seen.reduce((a, b) => a.d < b.d ? a : b);
          if (clock >= quiet) g.pointing = 2;
          speak(OUT[hero.mode?.name] ?? OUT.high, 2.6, 6);
        } else if (!lost && cool > 3.2) {
          lost = true;
          if (guards.list.some((g) => g.d < 20 && g.brain.state === "search")) speak(LOST);
        }
        if (cool > COOL) {
          cool = 0;
          if (--level === 0) calm();
        }
      }
    } else if (level) {
      const g = guards.list.find((g) => g.task);
      if (g && !warned && (g.d < 2.6 || g.task.there || g.d < 9 && g.clear && g.task.t > 6)) {
        warned = clock;
        g.pointing = 2.4;
        quiet = 0;
        speak((stolen ? WARN.horse : WARN[cause]) ?? WARN.blame, 3.6);
      }
      if (g && (warned && clock - warned > 3.6 || g.task.t > 25)) {
        if (warned && stolen) chase(hero, 2);
        else guards.home(g);
      }
      cool += dt;
      if (!hunted && cool > (warned ? 14 : 28)) calm();
    }
    show(level, cool > 1.5 && hunted, clock);
  };
  const late = (hero) => {
    prison.choices(hero);
    if (hunted && !hero.mode && !hero.action && !safe && guards.list.some((g) => g.brain.state === "alert" && g.d < 4.5 && abs(g.y - hero.feet) < 1)) hero.acts.unshift({ label: "Fight back", key: "J", go: () => hero.strike?.() });
  };
  return { groups: guards.groups, see: guards.see, update, late, prison, keep: prison.keep, recall: ({ jail }) => void (prison.jailed = jail), guards: guards.list, nav: guards.nav, folk, send, get hunted() {
    return hunted;
  }, get level() {
    return level;
  } };
}
