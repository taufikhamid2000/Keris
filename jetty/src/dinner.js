import * as THREE from "three";
import { devout } from "./devout.js";
import { facing, feed } from "./hands.js";
import { loadHero } from "./hero.js";
import { box, dot, lathe } from "./istana.js";
import { GB, mat4 } from "./kit.js";
import { WORK } from "./labour.js";
import { file } from "./load.js";
import { REST } from "./pusaka.js";
import { patch } from "./shading.js";
import { puppet } from "./tackle.js";
import { mix, ss, wrap } from "./sums.js";
import { say } from "./words.js";
const { abs, atan2, hypot, max, min, sin, cos, PI } = Math, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const Y = REST.y, ROOM = [-16.5, -11.9, -45.8, -40.2], CLOTH = [0.2, 0.44, 0.5];
export const HER = [-16.23, -42.6], SEATS = { worn: [-14.33, -42.76], clean: [-14.33, -42.2] }, DUSK = 18.5, LATE = 4.5;
const MINE = [-14.82, -42.66], HERS = [-15.17, -42.62], JUG = [-15.05, -41.98], BOWL = [-14.83, -42.06];
const FLOOR = { turn: 0, twist: 0, look: 0, hip: [0.15, -0.04, 0], lean: -4, bend: 16, head: 8, l: [-0.13, 0.08, 0.2, 30, 0], r: [0.13, 0.07, 0.27, 30, 0], L: [0.3, 0.22, 0.26], R: [-0.3, 0.22, 0.26] };
export const ASKS = {
  seat: [["Sit on the worn side", "worn", true], ["Sit on the clean side", "clean", false]],
  wash: [["Reach for the rice", "grab", false], ["Pour water over your hand", "pour", true]],
  how: [["Eat with your right hand", "eat", true], ["Look for a spoon", "look", false]]
};
const WRONG = { clean: "Wrong. Do what his hands want to do.", grab: "Wrong. His hand was going to the water.", look: "Wrong. There’s no spoon. Use his hand." };
const LONG = { sit: 1.7, pour: 2.8, grab: 1.2, look: 2, eat: 6, line: 3.6, full: 3.4, rise: 1.3 }, NEXT = { sit: "wash", pour: "how", grab: "how", look: "eat", eat: "line", line: "full", full: "rise" };
const WIDE = [[-13.25, 1.3, -43.75], [-15.25, 0.6, -42.5]], NEAR = [[-14.78, 0.62, -43.12], [-15.22, 0.04, -42.6]];

export async function loadDinner({ renderer, S, world, folk }) {
  const group = new THREE.Group(), set = new THREE.Group(), circle = { x: HER[0], z: HER[1], r: 0.26, y0: -1000, y1: -1000 };
  const white = dot(255, 255, 255), full = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const mat = patch(Object.assign(S.kit.mats.thatch.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 });
  const mesh = (draw) => {
    const gb = new GB();
    draw(gb);
    const o = new THREE.InstancedMesh(gb.build(), mat, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.receiveShadow = true;
    o.frustumCulled = false;
    set.add(o);
    return o;
  };
  const grain = new THREE.IcosahedronGeometry(1, 0);
  const food = (gb) => {
    gb.add(new THREE.SphereGeometry(0.085, 14, 8), mat4([0, 0.012, -0.04], 0, [1, 0.4, 1]), { tint: [0.8, 0.83, 0.74] });
    for (let i = 0; i < 310; i++) {
      const a = i * 2.39996, r = Math.sqrt(i / 310), d = 0.089 * r * (1 + 0.05 * sin(5 * a));
      const y = 0.012 + 0.034 * Math.sqrt(1 - r * r) + 0.003 * sin(i * 3.9), c = 0.79 + 0.14 * sin(i * 13);
      gb.add(grain, mat4([d * cos(a), y, d * sin(a) - 0.04], i * 1.73, [0.006, 0.0027, 0.003], 0.5 * sin(i)), { tint: [c, c * 0.97, c * 0.83] });
    }
    gb.add(new THREE.SphereGeometry(0.06, 12, 8), mat4([0.02, 0.024, 0.09], 0.3, [1.5, 0.3, 0.55]), { tint: [0.42, 0.24, 0.1] });
    gb.add(new THREE.ConeGeometry(0.035, 0.05, 4), mat4([-0.085, 0.024, 0.118], 0.3, [1, 1, 0.3], 0, -PI / 2), { tint: [0.34, 0.19, 0.08] });
  };
  mesh((gb) => {
    box(gb, -15.07, Y + 0.022, -42.45, 2.1, 0.012, 1.3, [0.42, 0.33, 0.17]);
    for (let i = 0; i < 12; i++) box(gb, -16.03 + i * 0.174, Y + 0.029, -42.45, 0.05, 0.003, 1.28, [0.33, 0.24, 0.12]);
    gb.add(new THREE.CircleGeometry(0.27, 20), mat4([SEATS.worn[0], Y + 0.032, SEATS.worn[1]], 0, [1, 1.1, 1], -PI / 2), { tint: [0.2, 0.14, 0.075] });
    for (const [x, z] of [MINE, HERS]) {
      box(gb, x, Y + 0.033, z, 0.3, 0.004, 0.5, [0.045, 0.12, 0.03]);
      for (let i = 0; i < 16; i++) box(gb, x, Y + 0.0352, z - 0.23 + i * 0.031, 0.3, 0.001, 0.008, [0.07, 0.17, 0.045]);
      box(gb, x, Y + 0.037, z, 0.012, 0.005, 0.5, [0.16, 0.24, 0.07]);
    }
    lathe(gb, BOWL[0], Y + 0.03, BOWL[1], 1, [[0, 0], [0.06, 0], [0.11, 0.05], [0.115, 0.062], [0.1, 0.055], [0.05, 0.012], [0, 0.012]], [0.4, 0.2, 0.1], 18);
  });
  const mine = mesh(food), hers = mesh(food), jug = mesh((gb) => {
    lathe(gb, 0, 0, 0, 1, [[0, 0], [0.05, 0], [0.085, 0.06], [0.08, 0.11], [0.035, 0.16], [0.032, 0.2], [0.045, 0.225], [0.035, 0.22], [0.02, 0.17]], [0.46, 0.22, 0.11], 18);
    box(gb, 0, 0.13, 0.085, 0.02, 0.02, 0.1, [0.4, 0.19, 0.1], 0, -0.7);
  });
  mine.position.set(MINE[0], Y + 0.034, MINE[1]);
  hers.scale.setScalar(1.35);
  hers.position.set(HERS[0], Y + 0.034, HERS[1]);
  group.userData.own = true;
  group.add(set);
  group.visible = set.visible = false;
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  world.circles.push(circle);

  let h = null, self = null, rest = null, woman = null, state = { on: false, met: false, done: false, right: 0 };
  let here = false, left = false, fresh = true, phase = null, t = 0, clock = 0, right = 0, seat = "worn", mood = "down", hold = 0, musing = 0, pending = null, quit = false, next = 0, w = 0, tilt = 0;
  const eye = new V3(), to = new V3(), aim = new V3(), q = new THREE.Quaternion(), up = new THREE.Quaternion(), hand = new V3();
  const part = (k) => h.parts.find((o) => o[k])?.[k], own = () => !world.holder, tell = (line, s = 3.6) => h.tell?.(line, s);
  const evening = () => {
    const time = part("cycle")?.time ?? 19;
    return time >= DUSK || time < LATE;
  };
  const inside = (p) => p.x > ROOM[0] && p.x < ROOM[1] && p.z > ROOM[2] && p.z < ROOM[3];
  const room = () => inside(h) && abs(h.feet - Y) < 0.7;
  const trouble = () => {
    const law = h.parts.find((o) => o.nav), f = part("fight");
    return !!(law?.hunted || law?.level > 0 || world.arrest || f?.foes?.some((o) => o.on && !o.down && !o.friendly));
  };
  const company = () => [...folk.list, ...part("guards") ?? [], part("fight")?.teacher?.b].some((p) => p && !p.gone && inside(p));
  const seen = (cam) => {
    eye.set(...WIDE[1]).setY(Y + 0.4).project(cam);
    return eye.z < 1 && abs(eye.x) < 1.2 && abs(eye.y) < 1.4;
  };
  const show = (on) => {
    here = on;
    Object.assign(circle, on ? { y0: Y, y1: Y + 0.9 } : { y0: -1000, y1: -1000 });
    if (!on) return;
    set.visible = true;
    mood = "down";
    mine.scale.setScalar(1.35);
    place(0);
  };
  const place = (k) => {
    jug.position.set(mix(JUG[0], BOWL[0] - 0.03, k), Y + 0.03 + 0.2 * k, mix(JUG[1], BOWL[1] - 0.2, k));
    jug.rotation.set(1.15 * k ** 2, 0, 0);
  };
  const bring = () => {
    if (woman) return;
    const o = woman = { ready: false };
    Promise.all([loadHero(renderer, { dir: "people/melur/", skin: "people/skin_f", bumps: 0.25 }), file("hero/pose.json")]).then(([m, pose]) => {
      m.mats.cloth.color.setRGB(...CLOTH);
      m.mats.skin.color.multiply(new THREE.Color(0.95, 0.88, 0.82));
      for (const e of m.meshes) e.castShadow = false;
      m.group.position.set(HER[0], Y + 0.03, HER[1]);
      m.group.rotation.y = PI / 2;
      m.group.visible = false;
      group.add(m.group);
      S.thin?.base.push(...m.see);
      rest = JSON.parse(new TextDecoder().decode(pose)).bones;
      Object.assign(o, { m, set: devout(m.group, m.bone), ready: true, p: { x: HER[0], y: Y, z: HER[1], tall: 1.05, name: "", d: 1 } });
    }).catch(() => setTimeout(() => woman = null, 5e3));
  };
  const sway = (dt) => {
    const { m, set: pose } = woman, want = WORK.rest.pose(clock * 0.8, true), { head } = m.bone;
    want[4] = mood === "down" ? 30 : 2;
    pose(want, dt || 1, 4);
    tilt += ((mood === "tilt" ? 0.3 : 0) - tilt) * min(1, dt * 4);
    if (tilt < 0.005) return;
    m.group.updateMatrixWorld(true);
    head.parent.getWorldQuaternion(up);
    head.quaternion.premultiply(up).premultiply(q.setFromAxisAngle(to.set(1, 0, 0), tilt)).premultiply(up.invert());
  };

  const go = (name) => {
    phase = name;
    t = 0;
  };
  const judge = (what, ok) => {
    mood = ok ? "down" : "tilt";
    hold = ok ? 0.6 : 3;
    if (ok) right++;
    else tell(WRONG[what]), musing &&= max(musing, 3.8);
  };
  const sit = (where) => {
    self ??= puppet(h.hero, rest);
    Object.assign(h, { moves: [], input: null, offer: null, mode });
    h.hero.belt?.draw(false);
    seat = where;
    right = w = next = 0;
    quit = false;
    mood = "up";
    go("sit");
  };
  const pick = (ask, what, ok) => {
    if (ask !== "seat") return judge(what, ok), go(what);
    pending = what;
    if (part("hands")?.held) h.acts.find((a) => a.key === "G")?.go();
  };
  const rise = (early) => {
    quit = early;
    here = false;
    circle.y0 = circle.y1 = -1000;
    if (early) set.visible = false, left = true;
    h.heading = h.turned = PI / 2;
    h.yaw = -PI / 2;
    h.pitch = -0.05;
    go("rise");
  };
  const end = () => {
    self.release();
    h.mode = null;
    phase = null;
    if (quit) return;
    state.done = true;
    state.right = right;
    h.saveRace?.();
  };
  const mode = {
    name: "dinner",
    low: true,
    step(_, input, dt) {
      t += dt;
      hold -= dt;
      const [x, z] = SEATS[seat], e = min(1, dt * 4);
      h.x += (x - h.x) * e;
      h.z += (z - h.z) * e;
      h.feet += (Y + 0.03 - h.feet) * e;
      if (phase === "rise") return t > LONG.rise && end(), 0;
      h.heading += wrap(-PI / 2 - h.heading) * min(1, dt * 6);
      h.yaw = PI / 2;
      next = hypot(input.x, input.z) > 0.3 ? next + dt : 0;
      if (trouble() || next > 0.5 && phase !== "full") return rise(true), 0;
      if (ASKS[phase] || t < LONG[phase]) return 0;
      const was = phase;
      go(NEXT[phase]);
      if (was === "sit") judge(seat, seat === "worn");
      if (was === "eat") {
        feed(h, 0.6);
        h.fed = 150;
        h.ate?.(0.6, "nasi");
      }
      if (phase === "line") mood = "up", folk.hail("", say(right === 3 ? "You were quiet today." : "You’re strange tonight."), 3.2, woman.p);
      if (phase === "rise") rise(false);
      return 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(0, dt);
      if (h.mode !== mode) return;
      w = phase === "rise" ? max(0, w - dt * 1.3) : min(1, w + dt * 1.1);
      const g = h.hero.group, k = { ...FLOOR }, at = ([x, z], y) => g.worldToLocal(hand.set(x, Y + y, z)).toArray();
      g.updateMatrixWorld(true);
      if (phase === "pour") {
        const u = ss(0, 0.8, t) * (1 - ss(2.1, 2.8, t));
        place(u);
        k.L = at([jug.position.x + 0.03, jug.position.z - 0.06], jug.position.y - Y + 0.12);
        k.R = at([BOWL[0], BOWL[1]], 0.16 + 0.1 * (1 - u));
        k.lean = 6;
        k.head = 18;
      } else if (phase === "grab") k.R = at(MINE, 0.14), k.lean = 6, k.head = 16;
      else if (phase === "look") k.twist = 34 * sin(t * PI), k.look = -1;
      else if (phase === "eat") {
        const u = ss(0.1, 0.9, 0.5 - 0.5 * cos(t * 2 * PI / 1.5)), low = at(MINE, 0.1);
        k.Re = [-0.5, -1, -0.1];
        k.R = [-0.02, 0.57, 0.24].map((v, i) => mix(low[i], v, u));
        k.lean = 8 - 6 * u;
        k.head = 18 - 8 * u;
        mine.scale.setScalar(1.35 * max(0.25, 1 - t / 6 * 0.75));
      }
      self.lay(k, w * w * (3 - 2 * w) || 0.001);
    }
  };
  const film = (cam, dt) => {
    const [a, b] = phase === "full" ? NEAR : WIDE;
    cam.position.set(a[0], Y + a[1], a[2]);
    cam.lookAt(aim.set(b[0], Y + b[1], b[2]));
    cam.updateMatrixWorld();
    h.me.body.visible = phase !== "full";
  };
  const offer = (name) => {
    const [a, b] = ASKS[name], act = ([label, what, ok]) => ({ label: say(label), go: () => phase === (name === "seat" ? null : name) && pick(name, what, ok) });
    h.offer = { text: say(a[0]), label: a[0], first: true, go: act(a).go };
    h.acts = [...name === "seat" ? h.acts.filter((o) => o.key === "G") : [], { ...act(b), key: "R" }];
  };

  return {
    groups: [group],
    see: [set],
    dinner: {
      begin() {
        if (state.on) return;
        state.on = true;
        h?.saveRace?.();
      },
      get goal() {
        if (!h || !state.on || !own()) return null;
        if (state.done) return { at: [REST.x, REST.z], line: say("Take up the keris") };
        return { at: [-14.6, -42.6], line: say(evening() ? "Go home and eat" : "Go home and eat, at dusk") };
      },
      get on() {
        return state.on;
      },
      get done() {
        return state.done;
      },
      get right() {
        return state.right;
      },
      get here() {
        return here;
      },
      get phase() {
        return phase;
      },
      get ready() {
        return !!woman?.ready;
      }
    },
    keep: () => ({ dinner: { ...state } }),
    recall({ dinner: s }) {
      state = { on: !!s?.on, met: !!s?.met, done: !!s?.done, right: max(0, min(3, Math.round(s?.right) || 0)) };
      here = set.visible = false;
      circle.y0 = circle.y1 = -1000;
      fresh = true;
    },
    update(hero, cam, dt) {
      h = hero;
      clock += dt;
      if (phase && h.mode !== mode) self.release(), phase = null, left = true, here = set.visible = false, circle.y0 = circle.y1 = -1000;
      const away = hypot(h.x - HER[0], h.z - HER[1]);
      if (state.on && !state.done && away < 60) bring();
      if (!phase && state.on) {
        const at = room(), bed = h.mode?.name === "sleep", open = fresh || bed || !at && (away > 12 || !seen(cam));
        if (!at) left = false;
        const want = !state.done && !left && own() && evening() && !!woman?.ready && !trouble() && !company();
        if (want !== here && open) show(want);
        if (!here && set.visible && !at && !seen(cam)) set.visible = false;
        if (woman?.ready || state.done) fresh = false;
        if (here && want && at && !h.mode && !h.action) {
          if (!state.met) {
            state.met = true;
            tell("Two leaves laid out. He doesn’t live alone.", 3.8);
            musing = 4.2;
          }
          if (pending && !part("hands")?.held) sit(pending), pending = null;
          else if (facing(h, -15, -42.5).d < 2.1 && !pending) offer("seat");
        } else pending = null;
      } else if (ASKS[phase]) {
        h.offer = null;
        h.acts = [];
        if (hold <= 0) offer(phase);
      } else if (phase) h.offer = null, h.acts = [];
      if (here && musing > 0 && !(dt > musing)) musing -= dt;
      else if (here && musing > 0) musing = 0, tell("I don’t know her name. I can’t ask.");
      if (phase && phase !== "rise") film(cam, dt);
      group.visible = (here || set.visible) && hypot(cam.position.x - HER[0], cam.position.z - HER[1]) < 22;
      if (!woman?.ready) return;
      woman.m.group.visible = here;
      if (here && group.visible) sway(dt);
    }
  };
}
