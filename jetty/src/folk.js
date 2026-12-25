import * as THREE from "three";
import { loadHero } from "./hero.js";
import { file } from "./load.js";
import { lang, say } from "./words.js";
const D = Math.PI / 180, { min, max, abs, atan2, hypot, PI } = Math, wrap = (a) => atan2(Math.sin(a), Math.cos(a)), MS = lang === "ms";
const SPOTS = [["dara", 0.74, 1.6, -58, 0], ["jusuh", -0.72, 0.98, 64, 0], ["awang", -1.3, -2.1, 72, 0.135], ["budin", -0.74, -4.25, 48, 0], ["melur", 1.12, -4.42, -48, 0], ["suri", 1.62, -4.98, -62, 0], ["beras", -0.8, -7.9, 58, 0], ["rempah", 0.76, -12.8, -72, 0], ["steward", -0.66, -13.35, 74, 0]], WOMEN = new Set(["dara", "melur", "suri"]);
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
  const list = await Promise.all(SPOTS.map(async ([who, x, z, a, y]) => {
    const m = await loadHero(renderer, { dir: `people/${who}/`, ...WOMEN.has(who) ? { skin: "people/skin_f", bumps: 0.25 } : {} });
    const words = await talk;
    m.group.position.set(x, y, z);
    m.group.rotation.y = a * D;
    world.circles.push({ x, z, r: 0.24, y0: y, y1: y + 1.6, person: true });
    return { who, m, x, z, y, a: a * D, look: 0, dy: 0, dp: 0, n: 0, tall: who === "budin" ? 1.2 : 1.5, name: words[who].name[MS ? 1 : 0], lines: words[who].lines.map((l) => l[MS ? 1 : 0]) };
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
  let near = null, saying = null, until = 0, clock = 0, first = true;
  const speak = () => {
    if (!near) return;
    saying = near;
    until = clock + 6;
    if (near.who === "budin" && kiteState === "carried") {
      kiteState = "flying";
      released = clock;
      near.said = say("You got it back! Look, it’s flying higher than the lamps!");
    } else if (near.who === "budin" && kiteState === "roof" && !asked) {
      asked = true;
      near.said = say("My red kite’s stuck on the high roof. Can you jump across from the low one?");
    } else near.said = near.lines[near.n++ % near.lines.length];
  };
  addEventListener("keydown", (e) => {
    if (e.code === "KeyE" && !e.repeat) speak();
  });
  const update = (hero, cam, dt) => {
    clock += dt;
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
    if (!!near !== !!hero.talk) document.getElementById("up").textContent = say(near ? "Talk" : "Jump");
    hero.talk = near ? speak : null;
    if (saying && (saying.d > 2.8 || clock > until)) saying = null;
    list.forEach((p, i) => {
      const g = p.m.group;
      v.set(p.x, p.y + 0.9, p.z).applyMatrix4(cam.matrixWorldInverse);
      const t = Math.tan(cam.fov * PI / 360) * cam.aspect;
      g.visible = first || v.z < 0.6 && v.z > -17 && abs(v.x) < -v.z * t + 1.1;
      if (!g.visible) return;
      p.m.move(0, dt);
      const want = p === saying ? 1 : p.d < 2.6 ? 0.8 : 0;
      p.look += (want - p.look) * min(1, dt * 3.5);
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
      if (p === saying && abs(all) > 1) g.rotation.y += Math.sign(all) * min(abs(all) - 0.9, dt * 1.6);
      dy = max(-1.15, min(1.15, dy));
      const dp = max(-0.35, min(0.35, atan2(ty, hypot(tx, tz)) - Math.asin(max(-1, min(1, f.y)))));
      p.dy += (dy - p.dy) * min(1, dt * 5);
      p.dp += (dp - p.dp) * min(1, dt * 5);
      const k = p.look;
      twist(b.spine_03, UP, p.dy * k * 0.2);
      b.spine_03.updateMatrixWorld(true);
      twist(b.neck_01, UP, p.dy * k * 0.35);
      b.neck_01.updateMatrixWorld(true);
      twist(b.head, UP, p.dy * k * 0.45);
      b.head.updateMatrixWorld(true);
      side.set(tz, 0, -tx).normalize();
      twist(b.head, side, -p.dp * k * 0.8);
    });
    first = false;
    if (saying) show(`<b style="color:#ffd79a;font-weight:600">${saying.name}</b><br>${saying.said}`);
    else if (near) show(`<b class="talkKey" style="color:#ffd79a;font-weight:600">E&nbsp;</b> ${say("Talk to")} ${near.name}`);
    else show(clock < foundUntil ? say("You found Budin’s kite. Take it to him just past the sheds.") : null);
  };
  return { list, update, groups: [...list.map((p) => p.m.group), kite, line], meshes: list.flatMap((p) => p.m.meshes), see: list.flatMap((p) => p.m.see), speak, tris: list.reduce((a, p) => a + p.m.tris, 0) };
}
export {
  SPOTS,
  WOMEN,
  loadFolk
};
