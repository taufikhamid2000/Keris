import * as THREE from "three";
import { loadHero } from "./hero.js";
import { file, picture } from "./load.js";
import { reacting } from "./poses.js";
import { height, into, out } from "./ship.js";
import { lang, say } from "./words.js";
const D = Math.PI / 180, { min, max, abs, atan2, hypot, PI } = Math, wrap = (a) => atan2(Math.sin(a), Math.cos(a)), MS = lang === "ms";
const SPOTS = [["dara", 0.74, 1.6, -58, 0], ["jusuh", -0.72, 0.98, 64, 0], ["awang", -1.3, -2.1, 72, 0.135], ["budin", -0.74, -4.25, 48, 0], ["melur", 1.12, -4.42, -48, 0], ["suri", 1.62, -4.98, -62, 0], ["beras", -0.8, -7.9, 58, 0], ["rempah", 0.76, -12.8, -72, 0], ["steward", -0.66, -13.35, 74, 0]], WOMEN = new Set(["dara", "melur", "suri"]);
const CREW = [
  { who: "jusuh", at: [5.9, 3], to: [7.6, 4.6], skin: [0.8, 0.74, 0.7], cloth: [0.62, 0.7, 0.8], name: "Salleh, deckhand", lines: ["Mind the ropes, they trip everyone once.", "We scrub this deck at dawn and it’s dirty by noon.", "The ladder over the side goes down to the water. Handy if you fall in."] },
  { who: "awang", at: [-2.9, 1.7], to: [3, 1], skin: [0.92, 0.84, 0.78], cloth: [1, 0.52, 0.45], name: "Nakhoda Idris, master of the ship", lines: ["Welcome aboard. Touch nothing that is tied down.", "We wait for the wind to turn. It never asks if we are ready.", "Gujarat cloth in, Maluku cloves out. That is our whole life."] },
  { who: "beras", at: [-10.3, -0.8], to: [-6, 1], skin: [0.72, 0.64, 0.58], cloth: [0.62, 0.7, 0.55], name: "Tok Man, helmsman", lines: ["From here I can feel every plank of her.", "Steer by the stars, and by your stomach."] },
  { who: "rempah", at: [12.4, 1.9], to: [24, 3], skin: [1.12, 1.04, 0.98], cloth: [0.85, 0.74, 0.5], name: "Jamal, lookout", lines: ["I saw you on the jetty long before you saw me.", "In this mist you hear a ship before you see it."] }
];
const RAJA = { who: "mendeliar", at: [0.82, -10.2, -72, 0], skin: [0.86, 0.78, 0.72], cloth: [1, 1, 1], map: picture("people/mendeliar/cloth_color.webp", false), name: "Raja Mendeliar, merchant", lines: ["Good day, my friend. Tell me, what do people say in the kampung?", "Kitol owes me a kati of gold. I never raise my voice about it. I only count the days.", "I pay well for news. A ship’s cargo can sink, but what a man knows keeps its price.", "Si Kitol, by the lock-up, hears everything. Bring me what he tells you."] };
RAJA.map.colorSpace = THREE.SRGBColorSpace;
const FEE = 5, GOSSIP = ["Kitol told you that? How interesting. Here, %1 pitis, and we never spoke.", "I make no promises, my friend. I only listen. Take %1 pitis."];
const HAILS = ["Oi, someone’s coming aboard!", "Come up, come up! Watch your step!"];
const CALLS = ["Hoi! Get down from there!", "Careful, that thatch is slippery!", "Look, he’s on the roof!", "Mind you don’t fall!"], AIR = new Set(["jump", "leap", "fall"]);
const SORE = ["Hey! Watch where you’re going!", "Oi! No shoving!", "Mind my toes!", "Slow down, will you!"];
export const barges = (hero, p, hard) => {
  const dx = p.x - hero.x, dz = p.z - hero.z, d = hypot(dx, dz);
  return hard && d < 0.5 && abs(hero.feet - p.y) < 0.6 && dx * Math.sin(hero.heading) + dz * Math.cos(hero.heading) > 0.6 * d;
};
const v = new THREE.Vector3(), f = new THREE.Vector3(), qp = new THREE.Quaternion(), qd = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
const twist = (b, axis, a) => {
  b.parent.getWorldQuaternion(qp);
  qd.setFromAxisAngle(axis, a);
  b.quaternion.premultiply(qp).premultiply(qd).premultiply(qp.invert());
};
function redKite() {
  const points = [], colors = [];
  const red = [0.68, 0.035, 0.018], gold = [0.95, 0.53, 0.11], dark = [0.38, 0.012, 0.009];
  const triangle = (color, a, b, c) => {
    points.push(...a, ...b, ...c);
    colors.push(...color, ...color, ...color);
  };
  const top = [0, 0.33, 0], center = [0, 0.05, 0.07], tip = [0, -0.49, 0];
  for (const side of [-1, 1]) {
    const wing = [side * 0.38, 0.06, 0], inset = [side * 0.26, 0.06, 0.024];
    triangle(side > 0 ? red : dark, top, center, inset);
    triangle(gold, top, inset, wing);
    triangle(side > 0 ? dark : red, center, tip, wing);
    triangle(gold, [0, 0.06, 0.075], [side * 0.1, 0.055, 0.06], [0, -0.14, 0.05]);
  }
  let last = tip;
  for (let i = 1; i <= 10; i++) {
    const next = [0.055 * Math.sin(i * 0.7), tip[1] - 0.07 * i, 0];
    const a = [last[0] + 0.018, last[1], 0], b = [next[0] + 0.018, next[1], 0];
    triangle(gold, last, next, a);
    triangle(gold, a, b, next);
    if (i % 4 === 2) for (const x of [-0.09, 0.09]) triangle(red, next, [next[0] + x, next[1] + 0.04, 0], [next[0] + x, next[1] - 0.04, 0]);
    last = next;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
}
async function loadFolk(renderer, world) {
  const talk = file("people/lines.json").then((b) => JSON.parse(new TextDecoder().decode(b)));
  const crew = CREW.map((c) => {
    const [x, y, z] = out(...c.at, height(...c.at)), to = out(...c.to);
    return [c.who, x, z, atan2(to[0] - x, to[2] - z) / D, y, c];
  });
  const list = await Promise.all([...SPOTS, ...crew, ["awang", RAJA.at[0], RAJA.at[1], RAJA.at[2], RAJA.at[3], RAJA]].map(async ([who, x, z, a, y, c]) => {
    const m = await loadHero(renderer, { dir: `people/${who}/`, ...WOMEN.has(who) ? { skin: "people/skin_f", bumps: 0.25 } : {} });
    const words = await talk;
    if (c) {
      m.mats.skin.color.multiply(new THREE.Color(...c.skin));
      m.mats.cloth.color.setRGB(...c.cloth);
      if (c.map) m.mats.cloth.map = c.map;
    }
    m.group.position.set(x, y, z);
    m.group.rotation.y = a * D;
    const circle = { x, z, r: 0.24, y0: y, y1: y + 1.6, person: true };
    world.circles.push(circle);
    return { who: c ? c.who === RAJA.who ? RAJA.who : "crew" : who, crew: !!c && c !== RAJA, m, x, z, y, circle, home: { x, z }, body: reacting(m.group, m.bone), flinch: 0, dodge: 0, point: 0, away: new THREE.Vector3(0, 0, 1), step: null, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, a: a * D, look: 0, dy: 0, dp: 0, n: 0, tall: who === "budin" ? 1.2 : 1.5, name: c ? say(c.name) : words[who].name[MS ? 1 : 0], lines: c ? c.lines.map(say) : words[who].lines.map((l) => l[MS ? 1 : 0]) };
  }));
  const box = document.createElement("div");
  box.id = "dialog";
  box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);max-width:min(620px,86vw);padding:10px 16px;border-radius:8px;background:rgba(8,12,14,.66);color:#e8e2d4;line-height:1.45;font-family: "Segoe UI",system-ui,sans-serif;text-align:center;opacity:0;transition:opacity .25s;pointer-events:none';
  document.body.append(box);
  const show = (h) => {
    if (h === null) {
      box.style.opacity = 0;
      return;
    }
    if (box.dataset.h !== h) {
      box.dataset.h = h;
      box.innerHTML = h;
    }
    box.style.opacity = 1;
  };
  const kite = redKite(), pole = new THREE.Vector3(-1.19, 2.3, -5.79);
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xd6b787, fog: false }));
  line.frustumCulled = line.visible = kite.visible = false;
  let kiteState = "roof", asked = false, foundUntil = 0, released = 0;
  let near = null, offer = null, saying = null, until = 0, clock = 0, first = true;
  const speak = () => {
    if (!near) return offer?.go();
    saying = near;
    until = clock + 6;
    if (near.who === "budin" && kiteState === "carried") {
      kiteState = "flying";
      released = clock;
      near.said = say("You got it back! Look, it’s flying higher than the lamps!");
    } else if (near.who === "budin" && kiteState === "roof" && !asked) {
      asked = true;
      near.said = say("My red kite’s stuck on the high roof. Can you jump across from the low one?");
    } else if (near.who === RAJA.who && gossip && !gossip.paid) {
      gossip.paid = true;
      world.pitis = (world.pitis ?? 0) + FEE;
      near.said = say(GOSSIP[fees++ % GOSSIP.length]).replace("%1", FEE);
    } else near.said = near.lines[near.n++ % near.lines.length];
  };
  addEventListener("keydown", (e) => {
    if (e.code === "KeyE" && !e.repeat) speak();
  });
  let shown = say("Jump"), top = 0, flying = false, perch = null, call = null, calls = 0, aboard = false, hails = 0, hard = 0, sore = 0, gossip = null, fees = 0, shout = null;
  const self = { busy: false, onBarge: null, hail: (name, said, seconds = 3) => shout = { name, said, until: clock + seconds } };
  const aim = new THREE.Vector3();
  const go = (p, x, z) => {
    p.step = { x0: p.x, z0: p.z, x1: x, z1: z, t: 0, left: (x - p.x) * Math.cos(p.m.group.rotation.y) - (z - p.z) * Math.sin(p.m.group.rotation.y) > 0 };
  };
  const stepAway = (hero, p) => {
    if (p.step || hypot(p.x - p.home.x, p.z - p.home.z) > 0.05) return;
    const { y0 } = p.circle, a = atan2(p.away.x, p.away.z);
    p.circle.y0 = 99;
    search: for (const far of [0.32, 0.2]) for (const turn of [0, 0.7, -0.7]) {
      const x = p.x + Math.sin(a + turn) * far, z = p.z + Math.cos(a + turn) * far;
      if (!hero.footing(x, z, p.y) || hero.hits(x, z, p.y, 0.22, 1.5)) continue;
      go(p, x, z);
      break search;
    }
    p.circle.y0 = y0;
  };
  const notice = (p, wait, seconds) => {
    p.lookFrom = clock + wait;
    p.lookUntil = p.lookFrom + seconds;
  };
  const react = (hero, dt) => {
    const name = hero.action?.name, air = AIR.has(name), landed = flying && (!name || name === "land" || name === "roll") && top - hero.feet > 1;
    top = air ? max(top, hero.feet) : hero.feet;
    flying = air;
    const roof = !name && world.roofs.find((r) => hero.x > r.x0 && hero.x < r.x1 && hero.z > r.z0 && hero.z < r.z1 && abs(r.h(hero.x) - hero.feet) < 0.1);
    if (hero.feet < 1.2) perch = call = null;
    if (roof && roof !== perch) {
      perch = roof;
      const below = list.filter((p) => hypot(p.x - hero.x, p.z - hero.z) < 10);
      below.forEach((p, i) => notice(p, 0.12 * i, 4.5));
      const p = below.sort((a, b) => b.m.group.visible - a.m.group.visible || a.d - b.d)[0];
      if (p) call = { p, said: say(CALLS[calls++ % CALLS.length]), until: clock + 3.5 };
    }
    const deck = hero.feet > 2.2 && Number.isFinite(height(...into(hero.x, hero.z)));
    if (deck && !aboard) {
      const watch = list.filter((p) => p.crew && hypot(p.x - hero.x, p.z - hero.z) < 9);
      watch.forEach((p, i) => notice(p, 0.25 * i, 5));
      const p = watch.sort((a, b) => a.d - b.d)[0];
      if (p) call = { p, said: say(HAILS[hails++ % HAILS.length]), until: clock + 3.5 };
    }
    aboard = deck || aboard && hero.feet > 0.5;
    if (call && clock > call.until) call = null;
    if (hero.speed > 3 && !hero.mode && !hero.action) hard = clock + 0.25;
    const hx = Math.sin(hero.heading), hz = Math.cos(hero.heading);
    for (const p of list) {
      const dx = p.x - hero.x, dz = p.z - hero.z, d = hypot(dx, dz), ahead = dx * hx + dz * hz, off = dx * hz - dz * hx;
      if (abs(hero.feet - p.y) < 0.6) {
        if (landed && d < 3.2) {
          p.away.set(dx / (d || 1), 0, dz / (d || 1));
          p.flinchUntil = clock + 0.7;
          notice(p, 0, 3);
          if (d < 1.1) stepAway(hero, p);
        } else if (hero.speed > 3 && name !== "roll" && abs(off) < 1.1 && ahead > -0.2 && ahead < 1.4 && clock > p.dodgeUntil && clock > p.flinchUntil) {
          const s = off < 0 ? -1 : 1;
          p.away.set(hz * s + hx * 0.3, 0, -hx * s + hz * 0.3).normalize();
          p.dodgeUntil = clock + 1.1;
          notice(p, 0, 2.5);
          stepAway(hero, p);
        }
      }
      if (barges(hero, p, clock < hard) && !(clock < p.sore)) {
        p.sore = clock + 1.5;
        p.away.set(hx, 0, hz);
        p.flinchUntil = clock + 0.6;
        notice(p, 0, 3);
        if (!shout) self.hail(p.name, say(SORE[sore++ % SORE.length]), 2.2);
        self.onBarge?.(p);
      }
      const ease = (k, on) => p[k] += (on - p[k]) * min(1, dt * (on ? 14 : 3.5));
      ease("flinch", +(clock < p.flinchUntil));
      ease("dodge", +(clock < p.dodgeUntil && clock > p.flinchUntil));
      ease("point", +(call?.p === p));
      if (!p.step && clock > p.lookUntil && p.x !== p.home.x && hypot(hero.x - p.home.x, hero.z - p.home.z) > 0.9) go(p, p.home.x, p.home.z);
      if (p.step) {
        const s = p.step, t = s.t = min(1, s.t + dt / 0.4), k = t * t * (3 - 2 * t);
        p.x = p.circle.x = s.x0 + (s.x1 - s.x0) * k;
        p.z = p.circle.z = s.z0 + (s.z1 - s.z0) * k;
        p.m.group.position.set(p.x, p.y, p.z);
        if (t === 1) p.step = null;
      }
    }
  };
  const update = (hero, cam, dt) => {
    clock += dt;
    const rumour = hero.parts.find((o) => o.kitol)?.kitol.rumour();
    if (rumour?.told) gossip = rumour;
    if (first) {
      const roof = world.roofs.find(r => r.x0 > 0);
      kite.position.set(3.45, roof.h(3.45) + 0.13, 0.6);
      kite.rotation.set(-atan2(1, roof.h(3) - roof.h(2)), -PI / 2, 0, "YXZ");
      kite.visible = true;
    }
    if (kiteState === "roof" && !hero.action && hypot(hero.x - kite.position.x, hero.feet - kite.position.y, hero.z - kite.position.z) < 0.72) {
      kiteState = "carried";
      kite.visible = false;
      foundUntil = clock + 6;
    }
    if (kiteState === "flying") {
      kite.visible = line.visible = true;
      kite.position.set(-2.5 + 0.65 * Math.sin(clock), 4.4 + 0.25 * Math.sin(clock * 1.7), -11.5);
      kite.position.lerp(pole, max(0, 1 - (clock - released) / 2) ** 2);
      kite.rotation.set(-0.35, 0.25, -0.18 * Math.cos(clock));
      line.geometry.setFromPoints([pole, kite.position]);
    }
    near = null;
    let best = 1.95;
    cam.updateMatrixWorld();
    for (const p of list) {
      const d = hypot(hero.x - p.x, hero.z - p.z, hero.feet - p.y);
      p.d = d;
      if (d < best) {
        best = d;
        near = p;
      }
    }
    offer = hero.offer;
    if (hero.mode || offer?.first || self.busy) near = null;
    const label = say(near ? "Talk" : offer?.label ?? "Jump");
    if (label !== shown) document.getElementById("up").textContent = shown = label;
    hero.talk = near || offer ? speak : null;
    if (saying && (saying.d > 2.8 || clock > until)) saying = null;
    react(hero, dt);
    list.forEach((p) => {
      const g = p.m.group;
      v.set(p.x, p.y + 0.9, p.z).applyMatrix4(cam.matrixWorldInverse);
      const t = Math.tan(cam.fov * PI / 360) * cam.aspect;
      g.visible = first || v.z < 0.6 && v.z > -17 && abs(v.x) < -v.z * t + 1.1;
      if (!g.visible) return;
      p.body.reset();
      p.m.move(0, dt);
      p.body.pose({ flinch: p.flinch, dodge: p.dodge, point: p.point, away: p.away, step: p.step, target: aim.set(hero.x, hero.feet + 1.1, hero.z) });
      const alert = clock > p.lookFrom && clock < p.lookUntil;
      const want = p === saying || alert ? 1 : p.d < 2.6 ? 0.8 : 0;
      p.look += (want - p.look) * min(1, dt * (alert ? 8 : 3.5));
      if (!alert && p !== saying) {
        const home = wrap(p.a - g.rotation.y);
        g.rotation.y += Math.sign(home) * min(abs(home), dt * 1.6);
      }
      if (p.look < 0.02) {
        p.dy *= 0.9;
        p.dp *= 0.9;
        return;
      }
      const b = p.m.bone;
      g.updateMatrixWorld(true);
      b.head.getWorldPosition(v);
      b.head.getWorldQuaternion(qp);
      f.set(0, 0, 1).applyQuaternion(qp);
      const tx = hero.x - v.x, tz = hero.z - v.z, ty = hero.feet + 1.5 - v.y;
      let dy = wrap(atan2(tx, tz) - atan2(f.x, f.z));
      const all = wrap(atan2(tx, tz) - g.rotation.y);
      if ((p === saying || alert) && abs(all) > 1) g.rotation.y += Math.sign(all) * min(abs(all) - 0.9, dt * (alert ? 3 : 1.6));
      dy = max(-1.15, min(1.15, dy));
      const dp = max(-0.35, min(alert ? 0.9 : 0.35, atan2(ty, hypot(tx, tz)) - Math.asin(max(-1, min(1, f.y)))));
      p.dy += (dy - p.dy) * min(1, dt * 5);
      p.dp += (dp - p.dp) * min(1, dt * 5);
      const k = p.look;
      side.set(tz, 0, -tx).normalize();
      twist(b.spine_03, side, -p.dp * k * 0.2);
      twist(b.spine_03, UP, p.dy * k * 0.2);
      b.spine_03.updateMatrixWorld(true);
      twist(b.neck_01, side, -p.dp * k * 0.35);
      twist(b.neck_01, UP, p.dy * k * 0.35);
      b.neck_01.updateMatrixWorld(true);
      twist(b.head, UP, p.dy * k * 0.45);
      b.head.updateMatrixWorld(true);
      twist(b.head, side, -p.dp * k * 0.45);
    });
    first = false;
    if (shout && clock > shout.until) shout = null;
    if (shout) show(`<b style="color:#ffd79a;font-weight:600">${shout.name}</b><br>${shout.said}${offer ? `<br><b class="talkKey" style="color:#ffd79a;font-weight:600">E&nbsp;</b> ${offer.text}` : ""}`);
    else if (saying) show(`<b style="color:#ffd79a;font-weight:600">${saying.name}</b><br>${saying.said}`);
    else if (near) show(`<b class="talkKey" style="color:#ffd79a;font-weight:600">E&nbsp;</b> ${say("Talk to")} ${near.name}`);
    else if (offer) show(`<b class="talkKey" style="color:#ffd79a;font-weight:600">E&nbsp;</b> ${offer.text}`);
    else if (call && clock > foundUntil) show(`<b style="color:#ffd79a;font-weight:600">${call.p.name}</b><br>${call.said}`);
    else show(clock < foundUntil ? say("You found Budin’s kite. Take it to him just past the sheds.") : null);
  };
  return Object.assign(self, { list, update, groups: [...list.map((p) => p.m.group), kite, line], meshes: list.flatMap((p) => p.m.meshes), see: list.flatMap((p) => p.m.see), speak, tris: list.reduce((a, p) => a + p.m.tris, 0) });
}
export {
  SPOTS,
  WOMEN,
  loadFolk
};
