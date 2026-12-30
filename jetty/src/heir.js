import * as THREE from "three";
import { loadHero } from "./hero.js";
import { air } from "./hours.js";
import { file } from "./load.js";
import { reacting } from "./poses.js";
import { GUARD } from "./silat.js";
import { puppet } from "./tackle.js";
import { say } from "./words.js";
import { wrap } from "./sums.js";
const { sin, cos, min, hypot, atan2, PI } = Math;
const WOMAN = { skin: "people/skin_f", bumps: 0.25 };
const WHO = {
  damak: { dir: "hero/", tall: 1.55, name: "Damak", tire: 1, wake: ["Damak again. I’d missed these knees."], lost: ["…What? Why am I standing here?"], lines: ["I had the strangest dream. There were lights, and no mosquitoes.", "You look at me as if you know me from the inside.", "Is that my keris? Look after it."] },
  damar: { dir: "people/steward/", tall: 1.55, name: "Pak Damar", tire: 1.4, cloth: [0.5, 0.47, 0.44], skin: [0.88, 0.8, 0.74], wake: ["Pak Damar. His knees ache. His hands know everything."], lost: ["Hm. Did I fall asleep standing?", "My hands remember something I didn’t do."] },
  som: { dir: "people/suri/", more: WOMAN, tall: 1.5, name: "Mak Som", tire: 1.7, cloth: [0.62, 0.95, 0.6], skin: [0.9, 0.84, 0.8], wake: ["I’m Mak Som. My back hurts, and half the kampung owes me money."], lost: ["Who moved my bananas?", "Oh! I was miles away."] },
  wan: { dir: "people/awang/", tall: 1.55, name: "Hang Wan", tire: 1, cloth: [0.42, 0.5, 0.72], skin: [0.86, 0.8, 0.76], wake: ["Hang Wan. Every guard in sight just stood up straight."], lost: ["Report. No, wait. Where was I?", "Did I leave my post?"] }
};
const OFFER = { ...GUARD, hip: [0.85, 0.01, 0], turn: -8, twist: 0, lean: 6, bend: 4, head: 4, look: 1, l: [0.1, 0.07, 0.12, 0, 6], r: [-0.12, 0.07, -0.1, 0, -20], R: [-0.07, 1.16, 0.52], Rh: [0.55, 0.15, 0.8, 0.1, 1, 0, 0.8], Re: [-0.6, -0.8, -0.1], L: [0.12, 1.1, 0.5], Lh: [-0.5, 0.1, 0.8, 0.1, 1, 0, 0.3], Le: [0.6, -0.8, -0.1] };

export async function loadHeirs({ renderer, S, world, folk }) {
  const read = async (n) => JSON.parse(new TextDecoder().decode(await file(n + "pose.json"))), mine = await read("hero/"), group = new THREE.Group(), bodies = new Map(), lost = { x: 0, z: 0, r: 0.24, y0: -1000, y1: -1000, person: true };
  world.circles.push(lost);
  let h = null, self = null, fight = null, holder = "damak", t = 0, to = null, w = 0, done = false, clock = 0, turns = 0, away = null, due = null;
  const load = (k) => {
    if (bodies.has(k)) return bodies.get(k);
    const o = { ready: false }, { dir, more, cloth, skin } = WHO[k];
    bodies.set(k, o);
    Promise.all([loadHero(renderer, { dir, ...more }), read(dir)]).then(([m, pose]) => {
      if (cloth) m.mats.cloth.color.setRGB(...cloth);
      if (skin) m.mats.skin.color.multiply(new THREE.Color(...skin));
      for (const q of m.meshes) q.castShadow = false;
      m.group.visible = false;
      group.add(m.group);
      S.thin?.base.push(...m.see);
      Object.assign(o, { m, k: pose.pelvis[1] / mine.pelvis[1], ready: true });
    }).catch(() => setTimeout(() => bodies.delete(k), 5e3));
    return o;
  };
  const person = (k) => k === "damar" ? fight?.teacher : folk.list.find((p) => p.who === { damak: "damak", som: "som", wan: "officer" }[k]);
  const spot = (k) => {
    const p = person(k);
    return p?.m && !p.gone ? p.b ?? p : null;
  };
  const vanish = (k) => {
    const p = person(k);
    p.gone = true;
    p.circle.y0 = p.circle.y1 = -1000;
    p.m.group.visible = false;
  };
  const leave = (k, x, y, z, yaw) => {
    let p = person(k);
    if (!p && k === "damak") {
      const m = bodies.get(k).m;
      for (const q of m.meshes) if (/^keris/.test(q.name)) q.visible = false;
      const like = folk.list.find((o) => o.who === "officer");
      p = { ...like, who: "damak", m, circle: lost, crew: false, name: say("Damak"), lines: WHO.damak.lines.map((l) => say(l)), step: null, n: 0, tall: 1.55, body: reacting(m.group, m.bone), flinch: 0, dodge: 0, point: 0, away: new THREE.Vector3(0, 0, 1), look: 0, dy: 0, dp: 0 };
      folk.list.push(p);
    }
    p.gone = false;
    const b = p.b ?? p;
    if (!p.base) p.base = { x: b.x, y: b.y, z: b.z, a: b.yaw ?? b.a };
    Object.assign(b, { x, y, z, yaw });
    if (!p.b) Object.assign(p, { a: yaw, home: { x, z }, step: null, quiet: clock + 6 });
    Object.assign(p.circle, { x, z, y0: y, y1: y + 1.6 });
    p.m.group.position.set(x, y, z);
    p.m.group.rotation.y = yaw;
    p.m.group.visible = true;
    return p;
  };
  const swap = (post) => {
    const p = spot(to), was = holder, old = post ?? { x: h.x, y: h.feet, z: h.z }, at = { x: p.x, y: p.y, z: p.z }, look = atan2(old.x - at.x, old.z - at.z);
    vanish(to);
    const left = leave(was, old.x, old.y, old.z, wrap(look + PI));
    holder = to;
    world.holder = to === "damak" ? null : to;
    h.tire = WHO[to].tire;
    for (const m of h.hero.meshes) m.visible = to === "damak" && !/^keris/.test(m.name);
    for (const [k, o] of bodies) if (o.ready && k !== "damak") o.m.group.visible = k === to;
    h.hero.as = to === "damak" ? null : bodies.get(to).m;
    h.hero.belt.sink(to === "damak" ? 1 : bodies.get(to).k);
    if (post) return;
    Object.assign(h, { x: at.x, z: at.z, feet: at.y, heading: look, turned: look, yaw: wrap(look - PI + 0.28), pitch: -0.06 });
    away = was === "damak" ? null : { k: was };
    const say1 = WHO[was].lost;
    setTimeout(() => folk.hail(left.b?.name ?? left.name, say(say1[turns % say1.length]), 3.2, left.b ?? left), 1500);
    setTimeout(() => h.tell?.(WHO[to].wake[0], 4.4), 4200);
    if (turns++ === 0) setTimeout(() => h.tell?.("It isn’t about blood. I go where the keris goes.", 4.6), 10500);
  };
  const mode = {
    name: "hand",
    step(_, input, dt) {
      t += dt;
      const p = spot(to);
      if (p) h.heading += wrap(atan2(p.x - h.x, p.z - h.z) - h.heading) * min(1, dt * 7);
      if (t > 0.75 && !done) {
        done = true;
        h.glare?.(1, 420);
        h.chime?.();
      }
      if (t > 1.25) {
        self.release();
        h.hero.belt.draw(false);
        h.mode = null;
        p ? swap() : 0;
        h.glare?.(0, 1100);
      }
      return 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(0, dt);
      if (h.mode !== mode) return;
      w = min(1, w + dt * 3.2);
      h.hero.group.updateMatrixWorld(true);
      self.lay(OFFER, w * w * (3 - 2 * w));
    }
  };
  const follow = () => {
    const o = bodies.get(holder), man = h.hero;
    if (holder === "damak" || !o?.ready) return;
    const g = o.m.group;
    g.visible = man.group.visible;
    g.position.copy(man.group.position);
    g.quaternion.copy(man.group.quaternion);
    for (const n in o.m.bone) if (man.bone[n]) o.m.bone[n].quaternion.copy(man.bone[n].quaternion);
    o.m.bone.pelvis.position.copy(man.bone.pelvis.position).multiplyScalar(o.k);
    g.updateMatrixWorld(true);
  };
  const update = (hero, cam, dt) => {
    if (!h) {
      h = hero;
      self = puppet(h.hero, mine.bones);
      fight = h.parts.find((p) => p.fight)?.fight;
    }
    clock += dt;
    if (due && load(due.who).ready && load("damak").ready && spot(due.who) && !h.mode && !h.action) {
      to = due.who;
      swap(due.post);
      due = null;
    }
    follow();
    if (away) {
      const p = person(away.k), b = p.b ?? p;
      if (hypot(b.x - h.x, b.z - h.z) > 30 * air.reach || !p.base) {
        if (p.base && !p.gone) {
          const { x, y, z, a } = p.base;
          leave(away.k, x, y, z, a);
        }
        away = null;
      }
    }
    if (h.mode || h.action || h.hero.belt.drawn || h.parts.find((p) => p.guards && p.nav)?.level > 0) return;
    for (const k of ["damak", "damar", "som", "wan"]) {
      if (k === holder) continue;
      const p = spot(k), d = p ? hypot(p.x - h.x, p.z - h.z) : 99;
      if (d > 7 || Math.abs(p.y - h.feet) > 0.8) continue;
      const o = load(k), mineToo = load(holder);
      if (d > 1.75 || !o.ready || !mineToo.ready || (sin(h.heading) * (p.x - h.x) + cos(h.heading) * (p.z - h.z)) / d < 0.5) continue;
      h.acts.push({ label: say("Hand over the keris"), key: "H", go() {
        if (h.mode || h.action) return;
        to = k;
        t = w = 0;
        done = false;
        h.hero.belt.draw(true);
        h.heard?.push("drawn");
        h.moves = [];
        h.input = null;
        h.mode = mode;
      } });
      return;
    }
  };
  return { groups: [group], update, heirs: { get holder() {
    return due?.who ?? holder;
  }, get bodyOf() {
    return holder;
  }, be(who, post) {
    if (WHO[who] && who !== holder) due = { who, post };
  }, bodies, person } };
}
