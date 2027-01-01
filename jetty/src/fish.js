import * as THREE from "three";
import { createSplash } from "../../src/splash.js";
import { air } from "./hours.js";
import { moonlit } from "./stage.js";
import { KINDS } from "./goods.js";
import { dot } from "./istana.js";
import { lift as heave } from "./lift.js";
import { file } from "./load.js";
import { patch } from "./shading.js";
import { WATER } from "./swim.js";
import { puppet } from "./tackle.js";
import { taste } from "./taste.js";
import { say } from "./words.js";
import { mix, ss, wrap } from "./sums.js";
const { sin, cos, min, max, hypot, random, PI } = Math, V3 = THREE.Vector3;

const RINGS = 14, SIDES = 5, LONG = 2.75, THREAD = 16;
export const SPOTS = [{ x: 0.72, z: 7.3, face: PI / 2, side: -0.4, lean: [[0.98, 0, 8.05], [1.13, 2.62, 8.72]] }, { x: -0.72, z: -8.6, face: -PI / 2, side: 0.4, lean: [[-0.98, 0, -10.5], [-1.14, 2.62, -11.3]] }, { x: -0.7, z: -24, face: -PI / 2, side: 0.4, lean: [[-0.98, 0, -25], [-1.13, 2.62, -25.7]] }, { x: -138.2, z: -110.2, y: 1.75, river: true, face: 0, side: 0.4, lean: [[-137.3, 1.75, -109.62], [-136.7, 4.35, -109.5]] }];
const FISH = [{ kind: "kembung", odds: 0.52, kati: [0.4, 1], fight: 0.75 }, { kind: "todak", odds: 0.16, kati: [1, 2.6], fight: 1.05 }, { kind: "siakap", odds: 0.2, kati: [1.4, 5], fight: 1.15 }, { kind: "pari", odds: 0.12, kati: [3, 9], fight: 1.4 }];
const RIVER = [{ ...FISH[2], odds: 0.6 }, { ...FISH[3], odds: 0.22 }, { ...FISH[1], odds: 0.18 }];
const HOLD = { hip: [0.84, -0.02, 0], turn: -16, twist: -4, lean: 3, bend: 4, head: 2, look: 1, l: [0.12, 0.07, 0.17, 0, 6], r: [-0.13, 0.07, -0.14, 0, -34], R: [-0.13, 1.06, 0.33], Rh: [0.3, 0.3, 0.9, 0.9, -0.3, 0, 0.95], Re: [-0.7, -0.7, -0.2], L: [0.03, 0.93, 0.21], Lh: [-0.6, 0.2, 0.8, -0.2, 0.9, 0.2, 0.95], Le: [0.7, -0.6, -0.2] };
const BACK = { ...HOLD, turn: -40, twist: -18, lean: -4, hip: [0.84, -0.07, 0], R: [-0.25, 1.44, 0.02], L: [-0.1, 1.2, 0.16], head: -4 };
const FLING = { ...HOLD, turn: 6, twist: 12, lean: 12, hip: [0.82, 0.07, 0], R: [-0.08, 1.24, 0.5], L: [0.02, 1.04, 0.36], r: [-0.12, 0.1, -0.24, 26, -30] };
const HAUL = { ...HOLD, turn: -20, lean: -13, bend: 2, hip: [0.74, -0.15, 0], R: [-0.14, 1.24, 0.27], L: [0.02, 1, 0.24], l: [0.13, 0.07, 0.3, 0, 6], r: [-0.14, 0.07, -0.16, 0, -34], head: 6 };
const LIFTED = { ...HOLD, turn: -8, lean: 0, R: [-0.16, 1.12, 0.26], L: [0.12, 1.34, 0.4], Lh: [-0.2, 0.9, 0.3, 0, 0.2, 1, 0.9], head: 4 };
const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => v + ((b[n] ?? a[n])[i] - v) * k) : a[n] + ((b[n] ?? a[n]) - a[n]) * k]));

export const buzz = (ms, force = 0.5) => {
  if (!taste.buzz) return;
  try {
    navigator.vibrate?.(ms);
    for (const g of navigator.getGamepads?.() ?? []) g?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms, strongMagnitude: force, weakMagnitude: force });
  } catch {
  }
};

export async function loadFishing({ S, world, folk }) {
  const rest = JSON.parse(new TextDecoder().decode(await file("hero/pose.json"))), group = new THREE.Group(), white = dot(255, 255, 255), full = dot(255, 255, 255), spray = new THREE.Group(), splash = createSplash(spray, WATER);
  white.colorSpace = THREE.SRGBColorSpace;
  for (const o of spray.children) {
    o.material.fog = false;
    o.material.color.multiplyScalar(0.25);
    if (o.geometry.type !== "RingGeometry") o.scale.setScalar(0.4);
  }
  const tint = moonlit(spray);
  const mat = patch(Object.assign(S.kit.mats.thatch.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 });
  const one = (g) => {
    const o = new THREE.InstancedMesh(g, mat, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.frustumCulled = false;
    o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const cane = () => {
    const g = new THREE.CylinderGeometry(1, 1, 1, SIDES, RINGS - 1, true), n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = 1 - g.attributes.uv.getY(i), joint = (k * 9) % 1 < 0.09 ? 0.6 : 1;
      c.set([0.34 * joint, 0.24 * joint, 0.1 * joint], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    return g;
  };
  const side = new V3(), up = new V3(), at = new V3(), tip = new V3();
  const shape = (o, base, dir, pull, bend) => {
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, w = SIDES + 1;
    side.crossVectors(dir, up.set(0, 1, 0)).normalize();
    if (side.lengthSq() < 0.5) side.set(1, 0, 0);
    up.crossVectors(side, dir);
    for (let r = 0; r < RINGS; r++) {
      const t = r / (RINGS - 1), k = bend * t ** 2.4, thick = mix(0.0125, 0.0035, t);
      at.copy(base).addScaledVector(dir, LONG * (t - k * 0.22)).addScaledVector(pull, LONG * k * 0.62);
      if (r === RINGS - 1) tip.copy(at);
      for (let s = 0; s < w; s++) {
        const a = s / SIDES * 2 * PI, i = r * w + s, x = side.x * cos(a) + up.x * sin(a), y = side.y * cos(a) + up.y * sin(a), z = side.z * cos(a) + up.z * sin(a);
        P.setXYZ(i, at.x + x * thick, at.y + y * thick, at.z + z * thick);
        N.setXYZ(i, x, y, z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  };
  const rods = SPOTS.map((s) => {
    const o = one(cane()), a = new V3(...s.lean[0]), b = new V3(...s.lean[1]);
    o.userData.home = () => shape(o, a, b.clone().sub(a).normalize(), new V3(0, -1, 0), 0.05);
    o.userData.home();
    return o;
  });
  const bob = new THREE.SphereGeometry(0.045, 10, 8);
  bob.scale(0.8, 1.25, 0.8);
  bob.setAttribute("color", new THREE.BufferAttribute(Float32Array.from({ length: bob.attributes.position.count * 3 }, (_, i) => bob.attributes.position.getY(Math.floor(i / 3)) > 0.005 ? [0.75, 0.07, 0.04][i % 3] : [0.7, 0.62, 0.45][i % 3]), 3));
  const floater = one(bob), thread = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(THREAD * 3), 3)), new THREE.LineBasicMaterial({ color: 0xcfd6d2, transparent: true, opacity: 0.55, fog: false }));
  thread.frustumCulled = false;
  group.add(thread);
  floater.visible = thread.visible = false;
  S.hideInDeck.push(...group.children);
  S.hideInWater.push(...group.children);
  const bar = document.createElement("div"), style = document.createElement("style");
  style.textContent = "#pull{position:fixed;left:0;right:0;bottom:calc(108px + env(safe-area-inset-bottom));margin:auto;width:150px;height:7px;border-radius:4px;background:#0009;overflow:hidden;opacity:0;transition:opacity .25s;pointer-events:none}#pull i{display:block;height:100%;transform-origin:left}body.now #pull{display:none}";
  bar.id = "pull";
  bar.append(document.createElement("i"));
  document.head.append(style);
  document.body.append(bar);

  let h = null, self = null, hands = null, spot = null, rod = null, state = "off", t = 0, w = 0, pose = HOLD, bite = 0, nibble = 0, dip = 0, fish = null, p = 0, q = 0, over = 0, slack = 0, run = false, turnAt = 0, sway = 0, leaving = 0, shown = 0, best = 0, caught = 0, sold = 0, item = null;
  const end = new V3(), from = new V3(), to = new V3(), dir = new V3(), base = new V3(), pull = new V3(), hand = new V3(), v = new V3();
  try {
    best = +localStorage.getItem("keris-fish") || 0;
  } catch {
  }
  const go = (s) => (state = s, t = 0), hear = (n) => h.heard?.push(n);
  const outward = (d, x = 0) => v.set(spot.x + sin(spot.face) * d + cos(spot.face) * x, WATER, spot.z + cos(spot.face) * d - sin(spot.face) * x);
  const pick = () => {
    let r = random();
    const list = spot.river ? RIVER : FISH, k = list.find((f) => (r -= f.odds) < 0) ?? list[0], n = random() ** 1.7;
    return { ...k, kati: mix(...k.kati, n), fight: k.fight * (0.9 + n * 0.3) };
  };
  const cast = () => {
    go("cast");
    hear("swing");
  };
  const quit = () => {
    if (rod) rod.userData.home();
    floater.visible = thread.visible = false;
    const landed = item;
    if (item) hands.give(item), item = null;
    self.release();
    if (h.mode === mode) h.mode = null;
    state = "off";
    rod = spot = null;
    if (landed) h.saveRace?.();
  };
  const strike = () => {
    if (state === "wait") {
      if (bite > 0) {
        fish = pick();
        bite = 0;
        p = 0.05;
        q = 0.45;
        over = slack = 0;
        run = true;
        turnAt = 0.5;
        go("fight");
        hear("hooked");
        buzz(90, 0.7);
      } else {
        go("back");
        h.tell?.(nibble > 0.05 ? "Too soon. It was only tasting." : "Nothing on the hook.", 2.4);
      }
    }
  };
  const mode = {
    name: "fish",
    step(_, input, dt) {
      t += dt;
      h.x += (spot.x - h.x) * min(1, dt * 8);
      h.z += (spot.z - h.z) * min(1, dt * 8);
      h.heading += wrap((state === "show" ? h.yaw + 0.55 : spot.face) - h.heading) * min(1, dt * 7);
      const l = hypot(input.x, input.z);
      leaving = l > 0.3 ? leaving + dt : 0;
      if (leaving > (state === "fight" ? 0.9 : 0.22) && state !== "land" && state !== "show") return quit(), 0;
      if (state === "take" && t > 0.5) go("ready");
      if (state === "cast" && t > 0.95) {
        go("wait");
        outward(5.6, random() - 0.5);
        end.copy(v);
        splash.burst(end.x, end.z, 0.3);
        hear("plop");
        bite = 0;
        nibble = 0;
        turnAt = 2.4 + random() * 5;
      }
      if (state === "wait") {
        turnAt -= dt;
        nibble = max(0, nibble - dt * 3);
        if (bite > 0 && (bite -= dt) <= 0) {
          turnAt = 2 + random() * 4;
          bite = 0;
        }
        if (turnAt < 0 && !bite) {
          if (random() < 0.45) {
            nibble = 1;
            turnAt = 0.7 + random() * 2.4;
            hear("drip");
            splash.burst(end.x, end.z, 0.08);
          } else {
            bite = 0.95;
            hear("plop");
            splash.burst(end.x, end.z, 0.32);
            buzz(140, 0.9);
          }
        }
        dip += ((bite > 0 ? 0.2 : nibble * 0.045) - dip) * min(1, dt * 14);
      } else dip = 0;
      if (state === "back" && t > 0.7) go("ready");
      if (state === "fight") {
        const hard = fish.fight, on = h.gripped;
        if ((turnAt -= dt) < 0) {
          run = !run;
          turnAt = run ? 0.55 + random() * 0.8 * hard : 0.9 + random() * 1.1 / hard;
          if (run) hear("thrash"), buzz(70, 0.4), splash.burst(end.x, end.z, 0.35);
        }
        const aim = on ? run ? 0.95 + 0.4 * hard : 0.62 : run ? 0.34 : 0.04;
        q += (aim - q) * min(1, dt * (on && run ? 1.7 : 2.8));
        p = max(0, p + dt * (on ? run ? 0.03 : 0.27 / hard : run ? -0.075 : -0.015));
        over = q > 1 ? over + dt : max(0, over - dt * 2);
        slack = q < 0.12 ? slack + dt : 0;
        sway += (run ? 1 : 0.25) * dt * 3.4;
        outward(mix(5.6, 1.35, p), sin(sway) * 1.1 * (1 - p * 0.6));
        end.lerp(v, min(1, dt * 4));
        if (on && (shown -= dt) < 0) shown = 0.16, hear("reel");
        if (over > 0.28) {
          go("back");
          hear("snap");
          buzz(200, 1);
          h.tell?.("The line broke. Let go when it runs.", 3);
        } else if (slack > 2.6) {
          go("back");
          h.tell?.("It got away. Keep the line tight.", 3);
        } else if (p >= 1) {
          go("land");
          from.copy(end);
          item = hands.make(fish.kind, end.x, end.y, end.z, { state: "hung", size: min(1.5, 0.78 + fish.kati * 0.12), kati: fish.kati });
          splash.burst(end.x, end.z, 0.7);
          hear("out");
          buzz(120, 0.6);
        }
      }
      if (state === "land" && t > 0.8) {
        go("show");
        caught++;
        h.did?.add("fish");
        h.done?.("fish");
        const k = say(KINDS[fish.kind].name), heavy = fish.kati > best + 0.05;
        h.tell?.(say(heavy && best ? "%1, %2 kati. Your heaviest yet!" : "%1, %2 kati.").replace("%1", k[0].toUpperCase() + k.slice(1)).replace("%2", fish.kati.toFixed(1)), 3.6, true);
        if (heavy) {
          best = fish.kati;
          try {
            localStorage.setItem("keris-fish", best);
          } catch {
          }
        }
      }
      if (state === "show" && t > 2.2) quit();
      return 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(0, dt);
      if (state === "off") return;
      const goal = state === "cast" ? t < 0.42 ? BACK : FLING : state === "fight" ? blend(HOLD, HAUL, h.gripped ? 1 : 0.25 + q * 0.3) : state === "land" ? HAUL : state === "show" ? LIFTED : state === "back" ? blend(HOLD, HAUL, 0.6 * sin(min(1, t / 0.7) * PI)) : HOLD;
      pose = blend(pose, goal, min(1, dt * (state === "cast" ? t < 0.42 ? 9 : 22 : 8)));
      w = min(1, w + dt * 4);
      const k = pose, live = state === "fight" ? 0.012 * q : 0, breath = sin(h.clock ?? t);
      h.hero.group.updateMatrixWorld(true);
      self.lay({ ...k, R: [k.R[0] + (random() - 0.5) * live, k.R[1] + (random() - 0.5) * live + breath * 0.002, k.R[2]] }, w);
      h.hero.group.updateMatrixWorld(true);
      follow(dt);
    }
  };
  const palm = (n, o) => h.hero.bone["hand_" + n].localToWorld(o.copy(h.hero.bone["middle_01_" + n].position).multiplyScalar(0.9));
  let lift = 0.6;
  const follow = (dt) => {
    palm("l", base);
    palm("r", hand);
    const want = state === "cast" ? t < 0.42 ? 1.95 : 0.42 : state === "fight" ? 0.78 + (h.gripped ? 0.32 : 0) : state === "land" || state === "show" ? 1.12 : state === "take" ? 1.1 : 0.62, y = h.heading;
    lift += (want - lift) * min(1, dt * (state === "cast" ? t < 0.42 ? 8 : 17 : 6));
    dir.set(sin(y) * cos(lift), sin(lift), cos(y) * cos(lift));
    if (state === "show") base.copy(hand);
    base.addScaledVector(dir, -0.24);
    const loose = state === "ready" || state === "take", flying = state === "cast";
    if (flying) {
      const k = ss(0.4, 0.95, t);
      outward(5.6);
      to.copy(v);
      end.copy(tip).lerp(to, k);
      end.y = mix(tip.y - 0.5, WATER, k * k) + sin(k * PI) * 0.7;
    }
    if (loose) end.set(tip.x, tip.y - 0.75, tip.z);
    if (state === "back") end.lerp(v.set(tip.x, tip.y - 0.75, tip.z), min(1, dt * 7));
    if (state === "land" || state === "show") {
      const k = state === "land" ? ss(0, 0.8, t) : 1;
      to.set(h.x + sin(y) * 0.62 + cos(y) * 0.16, h.feet + 1.02 + 0.02 * sin(t * 5), h.z + cos(y) * 0.62 - sin(y) * 0.16);
      if (state === "show") palm("l", to), to.y -= 0.2;
      end.copy(from).lerp(to, k);
      end.y += sin(k * PI) * 0.75;
      Object.assign(item, { x: end.x, y: end.y - 0.12, z: end.z });
      const flap = 0.5 * (state === "land" ? 1 : Math.exp(-t * 1.3)) * sin(t * 23);
      item.q.setFromEuler(new THREE.Euler(-PI / 2 + 0.15, y + PI / 2 + flap, 0, "YXZ"));
    }
    const bend = state === "fight" ? 0.2 + 0.85 * q : state === "land" ? 0.7 : state === "show" ? 0.1 : flying && t > 0.42 ? 0.5 * sin(ss(0.42, 0.95, t) * PI) : 0.07 + (bite > 0 ? 0.22 : 0);
    pull.subVectors(end, base).normalize();
    if (loose || state === "wait" && !bite) pull.set(0, -1, 0);
    shape(rod, base, dir, pull, bend);
    const line = thread.geometry.attributes.position, tight = state === "fight" ? min(1, q * 1.6) : state === "wait" ? bite > 0 ? 1 : 0.25 : state === "land" ? 1 : 0.6, sag = (1 - tight) * tip.distanceTo(end) * 0.12;
    const dive = state === "wait" ? dip : state === "fight" ? 0.12 + 0.1 * sin(sway * 5) : 0;
    const rise = state === "wait" || state === "fight" ? heave(end.x, end.z).y : 0;
    for (let i = 0; i < THREAD; i++) {
      const k = i / (THREAD - 1);
      line.setXYZ(i, mix(tip.x, end.x, k), mix(tip.y, end.y + rise - dive, k) - sin(k * PI) * sag, mix(tip.z, end.z, k));
    }
    line.needsUpdate = true;
    floater.visible = state !== "show" && state !== "land";
    thread.visible = state !== "show";
    const rock = state === "wait" ? 0.012 * sin(t * 2.1) : 0;
    floater.setMatrixAt(0, new THREE.Matrix4().makeRotationZ(state === "wait" ? 0.25 * sin(t * 1.3) : 0.2).setPosition(end.x, end.y + 0.02 + rock + rise - dive, end.z));
    spray.position.y = rise;
    floater.instanceMatrix.needsUpdate = true;
  };

  const buyer = (k) => folk.list.find((o) => (o.who === "dara" ? k.sell : o.buys && (k.sell ? o.buys.fresh : o.buys[hands.held.kind])) && hypot(o.x - h.x, o.z - h.z) < 2.4);
  const update = (hero, cam, dt) => {
    if (!h) {
      h = hero;
      self = puppet(h.hero, rest.bones);
      hands = h.parts.find((o) => o.hands)?.hands;
    }
    group.visible = hypot(h.x, max(0, h.z - 10, -25 - h.z)) < 26 * air.reach || hypot(h.x + 138, h.z + 110) < 40;
    rods.forEach((o, i) => o.visible = !SPOTS[i].river || h.x < -80);
    if (state !== "off" && h.mode !== mode) quit();
    splash.step(dt);
    tint();
    bar.style.opacity = +(state === "fight");
    if (state === "fight") {
      const i = bar.firstElementChild, k = min(1, q);
      i.style.transform = `scaleX(${k})`;
      i.style.background = k > 0.85 ? "#e0432c" : k > 0.68 ? "#e8a33c" : "#e9ddc0";
    }
    if (h.mode === mode) {
      h.acts = [];
      h.offer = state === "ready" ? { text: say("Cast the line"), label: "Cast", go: cast } : state === "wait" ? { text: say(bite > 0 ? "Now! Pull!" : "Pull when the float goes under"), label: "Pull", tip: true, go: strike } : state === "fight" ? { text: say(run ? "It runs! Let go!" : "Hold to pull it in"), label: "Hold to pull", hold: true, go() {} } : null;
      if (dt > 0) h.yaw += wrap(spot.face + PI + spot.side - h.yaw) * min(1, dt * 2.6) * (["take", "cast", "land"].includes(state) || h.looked > t - 0.1 && state !== "show" ? 1 : 0);
      return;
    }
    if (h.mode || h.action || !hands) return;
    const o = hands.held, k = o && KINDS[o.kind], b = k && !hands.held.price && buyer(k);
    if (b) {
      const price = !k.sell ? max(1, Math.round(b.buys[o.kind])) : max(1, Math.round((b.buys?.fresh ?? 1) * k.sell * (0.6 + (o.kati ?? 1) * 0.4) * (o.done > 0.7 && o.done < 1.3 ? 1.5 : o.done > 0.2 ? 0.5 : 1)));
      h.offer = { text: say("Sell the %1 for %2 pitis").replace("%1", hands.name(o)).replace("%2", price), label: `${say("Sell")} · ${price} pitis`, first: true, go() {
        if (hands.refuse(b, o)) return;
        hands.lose();
        world.pitis = (world.pitis ?? 0) + price;
        hear("coins");
        folk.hail(b.name, say((k.sell ? ["Fresh from the water! I’ll take it.", "Good fish. Bring me more.", "Look at the size of it!"] : ["Ripe and heavy. Here you are.", "Did you climb for this? Good.", "I’ll have it sold before noon."])[sold++ % 3]), 2.6, b);
      } };
      return;
    }
    if (h.offer?.first || o && !o.kati) return;
    const near = SPOTS.findIndex((s) => hypot(s.x - h.x, s.z - h.z) < 1.25);
    if (near < 0 || !(abs0(h.feet - (SPOTS[near].y ?? 0)) < 0.5)) return;
    h.offer = { text: say("Take the fishing rod"), label: "Fish", go() {
      spot = SPOTS[near];
      rod = rods[near];
      h.mode = mode;
      h.moves = [];
      h.input = null;
      w = 0;
      lift = 1.1;
      leaving = 0;
      pose = HOLD;
      tip.set(h.x, h.feet + 2, h.z);
      go("take");
      hear("grabbed");
    } };
  };
  const abs0 = Math.abs;
  return { groups: [group, spray], see: [...group.children, spray], update, fishing: { get landed() {
      return item;
    }, get state() {
    return { state, bite, p: +p.toFixed(2), q: +q.toFixed(2), run, fish: fish?.kind, kati: fish?.kati, caught, at: end.toArray().map((n) => +n.toFixed(2)) };
  }, strike, cast, spots: SPOTS } };
}
