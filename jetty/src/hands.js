import * as THREE from "three";
import { air } from "./hours.js";
import { moonlit } from "./stage.js";
import { createSplash } from "../../src/splash.js";
import { BASKETS, JARS, KINDS, PLACES, WARES, shapes } from "./goods.js";
import { dot } from "./istana.js";
import { mat4 } from "./kit.js";
import { ground } from "./land.js";
import { file } from "./load.js";
import { patch } from "./shading.js";
import { WATER } from "./swim.js";
import { puppet } from "./tackle.js";
import { noise, trouble } from "./wanted.js";
import { say } from "./words.js";
import { ss } from "./sums.js";
const { sin, cos, min, max, abs, hypot, atan2, random, PI } = Math, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const LIFT = 0.35, FALL = 20, ROOM = 14, NEAR = 24;

const OUCH = ["Ow! Who threw that?", "Are you mad? That hurt!", "Hey! Keep your hands to yourself!"], BUMP = ["Oi! Something hit my foot!", "Careful with that!"];
const CROSS = ["Not to you. I remember your face.", "You took from me. Go and buy somewhere else."], THIEF = ["Thief! He didn’t pay for that!", "Stop him! That was mine!"], THANKS = ["Thank you. Come again.", "Good choice. Eat it while it’s fresh."], POOR = ["You don’t have enough pitis for that.", "No pitis, no food. I have children too."];
const ROBBED = ["You stole that from me. I won’t pay for it.", "You took from me. I want nothing from you.", "Give me that. And don’t come back today."], HEARD = ["I know where you got that. Keep it.", "I heard the shout. I want nothing from you now."];
const EARSHOT = 15, GRUDGE = 180;
const HOLD = { R: [-0.27, 1, 0.25] };
const TIMES = { take: 0.5, put: 0.5, throw: 0.55, eat: 2.3, drink: 2.4 };

export const facing = (hero, x, z) => {
  const dx = x - hero.x, dz = z - hero.z, d = hypot(dx, dz), on = d < 0.3 ? 1 : (sin(hero.heading) * dx + cos(hero.heading) * dz) / d;
  return { d, on, score: d * (1.5 - on * 0.5) };
};
export const feed = (hero, k) => {
  hero.fed = true;
  hero.energy = min(1, (hero.energy ?? 1) + k);
  hero.health = min(1, (hero.health ?? 1) + k * 0.75);
};

export async function loadHands({ S, world, folk }) {
  world.pitis ??= 10;
  const stalls = BASKETS.filter(([who]) => folk.list.some((p) => p.who === who) || who === "som");
  for (const [, x, z, s] of stalls) {
    const y = z < -28.9 ? ground(x, z) : 0;
    world.circles.push({ x, z, r: 0.13 * s, y0: y - 0.1, y1: y + 0.2 * s });
  }
  const rest = JSON.parse(new TextDecoder().decode(await file("hero/pose.json"))), group = new THREE.Group(), haze = { value: 1 }, base = S.kit.mats.thatch;
  const misty = (m) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      f(s, r);
      s.uniforms.uFogK = haze;
    };
    return m;
  };
  const white = dot(255, 255, 255), full = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const LIT = new Set(["crouch", "grill"]), warm = new THREE.Color(), mat = misty(patch(Object.assign(base.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 }));
  const meshes = {}, many = (geo, m, n) => {
    const o = new THREE.InstancedMesh(geo, m, n);
    for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color(1, 1, 1));
    o.receiveShadow = true;
    o.frustumCulled = false;
    group.add(o);
    return o;
  };
  for (const [k, geo] of Object.entries(shapes())) {
    meshes[k] = many(geo, mat, k === "cup" ? 1 : 40);
    meshes[k].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    meshes[k].count = 0;
  }
  const { geo, mat: weave } = S.kit.goods.basket[0], own = weave.clone();
  own.onBeforeCompile = weave.onBeforeCompile;
  own.customProgramCacheKey = weave.customProgramCacheKey;
  misty(own);
  const baskets = stalls.map(([, x, z, s]) => {
    const o = many(geo, own, 1);
    o.setMatrixAt(0, mat4([x, z < -28.9 ? ground(x, z) : 0, z], x, s));
    return { o, x, z };
  });
  S.hideInDeck.push(...group.children);
  S.hideInWater.push(...group.children);
  const spray = new THREE.Group(), splash = createSplash(spray, WATER);
  for (const o of spray.children) {
    o.material.fog = false;
    o.material.color.multiplyScalar(0.25);
    if (o.geometry.type !== "RingGeometry") o.scale.setScalar(0.5);
  }
  const tint = moonlit(spray);

  const items = [];
  const make = (kind, x, y, z, more) => {
    const o = { kind, x, y: y + KINDS[kind].mid, z, q: new THREE.Quaternion().setFromAxisAngle(UP, x * 7 + z * 3), v: new V3(), w: new V3(), state: "rest", size: 1, ...more };
    items.push(o);
    return o;
  };
  let who = null, self = null, held = null, act = null, clock = 0, spot = null, sold = 0, spite = -99, stolen = 0, lines = 0, cup = false;
  const any = (list) => say(list[lines++ % list.length]), named = (k) => say(KINDS[k].name), ripe = (o) => (o?.done ?? 0) > 1.35 ? "burnt %1" : (o?.done ?? 0) > 0.72 ? "grilled %1" : "", title = (o) => ripe(o) ? say(ripe(o)).replace("%1", named(o.kind)) : named(o.kind);
  const level = () => who.parts.find((p) => p.guards)?.level ?? 0;
  const stock = (all) => {
    for (let i = items.length; i--;) if (items[i].state === "gone" || all && items[i] !== held && !items[i].fixed) items.splice(i, 1);
    if (!all) return;
    for (const [k, x, z, h = 1.5] of PLACES) {
      const y = who.floor(x, z, h);
      if (y > WATER) make(k, x, y, z);
    }
    for (const w of WARES) shelve(w);
    for (const p of world.bunches ?? []) grow(p);
  };
  const grow = (p) => make("banana", p.x, p.y, p.z, { bunch: p });
  const shelve = (w) => {
    const [k, seller, x, z, price, up] = w;
    if (!folk.list.some((p) => p.who === seller)) return;
    make(k, x, (z < -28.9 ? ground(x, z) : 0) + up, z, { price, seller, ware: w });
  };
  const seller = (o) => folk.list.find((p) => p.who === o.seller && !p.gone && hypot(p.x - o.x, p.z - o.z) < 5);
  const wake = (o) => Object.assign(o, { price: 0, seller: null, ware: null, bunch: null, again: null });
  const refill = (o) => {
    if (o.ware) later.push([clock + 45, o.ware, o.ware[2], o.ware[3]]);
    if (o.again) later.push([clock + 45, o.again, o.x, o.z]);
    wake(o);
  };
  const later = [], sprouting = [];

  const ready = () => !act && !who.action && (!who.mode || who.mode.name === "crouch");
  const start = (name, more) => act = { name, t: 0, ...more };
  const lay = (o, x, y, z) => {
    Object.assign(o, { x, y: y + KINDS[o.kind].mid, z, state: "rest" });
    o.q.setFromAxisAngle(UP, who.turned);
  };
  const down = () => {
    for (const [f, s] of [[0.5, -0.12], [0.4, -0.3], [0.35, 0.2], [0.25, 0]]) {
      const x = who.x + sin(who.turned) * f + cos(who.turned) * s, z = who.z + cos(who.turned) * f - sin(who.turned) * s, y = who.floor(x, z, who.feet + 0.85);
      if (abs(y - who.feet) < 1.1 && y > WATER && !who.hits(x, z, y + 0.02, 0.06, 0.2)) return [x, y, z];
    }
    return [who.x, who.feet, who.z];
  };
  const take = (o) => {
    if (!ready() || o.state !== "rest") return;
    start("take", { o, at: new V3(o.x, o.y, o.z) });
  };
  const buy = (o) => {
    const p = seller(o);
    if (!ready() || !p) return;
    if (sour(robbed, p)) return folk.hail(p.name, any(CROSS), 2.8, p);
    if (world.pitis < o.price) return folk.hail(p.name, any(POOR), 2.6, p);
    world.pitis -= o.price;
    refill(o);
    take(o);
    if (sold++ % 2 === 0) folk.hail(p.name, any(THANKS), 2.4, p);
  };
  const robbed = new WeakMap(), wary = new WeakMap(), me = () => world.holder ?? "damak";
  const grudge = (m, p) => m.set(p, { ...m.get(p), [me()]: clock + GRUDGE }), sour = (m, p) => m.get(p)?.[me()] > clock;
  const alarm = (o, p) => {
    const town = who.parts.find((q) => q.rakyat)?.rakyat.people.map((h) => h.p) ?? [];
    o.heard = [p.who];
    for (const q of new Set([p, ...folk.list, ...town])) if (!q.gone && hypot(q.x - p.x, q.z - p.z) <= EARSHOT) {
      grudge(wary, q);
      if (q.who !== p.who) o.heard.push(q.who);
    }
    grudge(robbed, p);
  };
  const lose = () => {
    if (held) held.state = "gone";
    held = null;
  };
  const refuse = (p, o, gift) => {
    const known = o.heard?.includes(p.who), own = o.heard?.[0] === p.who;
    if (!known && !sour(wary, p)) return false;
    if (own && gift) lose(), who.heard?.push("grabbed");
    folk.hail(p.name, say(own ? ROBBED[gift ? 2 : 0] : known ? HEARD[0] : (sour(robbed, p) ? ROBBED : HEARD)[1]), 3, p);
    return true;
  };
  const steal = (o) => {
    const p = seller(o);
    if (!ready()) return;
    refill(o);
    take(o);
    if (!p) return;
    folk.hail(p.name, any(THIEF), 3, p);
    folk.startle?.(p, who.x, who.z);
    alarm(o, p);
    trouble(++stolen > 1 ? 2 : 1, "theft");
  };
  const ACTS = {
    throw: () => ready() && held && start("throw"),
    put: () => ready() && held && start("put", { at: new V3(...down()) }),
    eat: () => ready() && held && start(KINDS[held.kind].drink ? "drink" : "eat")
  };
  const sip = {
    name: "sip",
    step(h, input, dt) {
      const j = sip.at;
      h.heading = atan2(j[0] - h.x, j[1] - h.z);
      if ((sip.t += dt) > 1.5 && !sip.had) {
        sip.had = true;
        feed(h, 0.3);
        h.heard?.push("kick");
      }
      if (sip.t > 2.9) h.mode = null;
      return 0;
    },
    pose(h, dt) {
      h.hero.move(0, dt);
    }
  };
  const drink = (j) => {
    if (!ready() || who.mode) return;
    Object.assign(sip, { at: j, t: 0, had: false });
    who.mode = sip;
    who.moves = [];
    who.heard?.push("stroke");
  };

  const reach = (at) => {
    const g = who.hero.group, low = at.y - who.feet, k = min(1, max(0, (0.75 - low) / 0.75));
    if (k < 0.1) return { R: at };
    const side = g.worldToLocal(at.clone());
    return { hip: [0.86 - 0.3 * k, -0.12 * k], lean: 6 + 44 * k, bend: 6 + 20 * k, head: -8 * k, l: [0.12, 0.07, 0.14, 0], r: [-0.12, 0.09, -0.24 * k, 40 * k], L: [0.2, 0.62, 0.32], R: side.toArray() };
  };
  const overlay = () => {
    if (who.mode === sip) {
      const { t, at } = sip, deep = ss(0, 0.45, t) * (1 - ss(0.85, 1.25, t)), up = ss(0.9, 1.4, t) * (1 - ss(2.3, 2.8, t));
      if (deep > 0.02) {
        const y = who.feet + at[2] - 0.02;
        return [reach(new V3(who.x + (at[0] - who.x) * 0.8, y, who.z + (at[1] - who.z) * 0.8)), deep];
      }
      return [{ head: -20 * up, R: [-0.05, 1.46, 0.2] }, up];
    }
    if (act?.name === "take" || act?.name === "put") return [reach(act.at), ss(0, 0.42, act.t / 0.5) * (1 - ss(0.58, 1, act.t / 0.5)) || 0.001];
    if (!who.mode && !who.action) {
      if (act?.name === "throw") {
        const t = act.t, a = [-0.36, 1.5, -0.24], b = [-0.12, 1.5, 0.56], c = [0.02, 1.02, 0.42], k = ss(0.18, 0.28, t), m = ss(0.3, 0.5, t);
        return [{ R: a.map((v, i) => v + (b[i] - v) * k + (c[i] - b[i]) * m), L: [0.26, 1.15, 0.36] }, ss(0, 0.14, t) * (1 - ss(0.45, 0.55, t)) || 0.001];
      }
      if (act?.name === "eat") {
        const up = ss(0, 0.35, act.t) * (1 - ss(2, 2.3, act.t)), bite = 0.05 * sin(act.t * 10);
        return [{ head: 6 - 4 * sin(act.t * 10), R: [-0.05, 1.43 - max(0, bite), 0.2 + max(0, bite)] }, up || 0.001];
      }
      if (act?.name === "drink") {
        const up = ss(0, 0.4, act.t) * (1 - ss(2.05, 2.4, act.t));
        return [{ head: -26 * up, L: [0.1, 1.5, 0.24], R: [-0.1, 1.5, 0.24] }, up || 0.001];
      }
      if (held) return [HOLD, 0.85];
    }
    return null;
  };
  const shoot = () => {
    const o = held, k = KINDS[o.kind], { yaw, pitch } = who, f = new V3(-sin(yaw) * cos(pitch), sin(pitch) + LIFT, -cos(yaw) * cos(pitch));
    held = null;
    const x = who.x - sin(yaw) * 0.2, z = who.z - cos(yaw) * 0.2;
    if (who.hits(o.x, o.z, o.y - 0.05, 0.08, 0.1)) Object.assign(o, { x, z, y: who.feet + 1.45 });
    o.state = "fly";
    o.shook = false;
    o.bite = 1;
    o.hits = 0;
    o.t = 0;
    o.v.copy(f).multiplyScalar(k.speed);
    const sight = new V3(-sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)), eye = new V3(who.x, who.feet + 1.5, who.z), nuts = pitch > 0.22 && (world.crowns ?? []).map((c) => ({ c, d: c.distanceTo(eye), on: c.clone().sub(eye).normalize().dot(sight) })).filter((n) => n.d < 17 && n.on > 0.955).sort((a, b) => b.on - a.on)[0];
    if (nuts) {
      const t = max(0.55, nuts.d / 13), wild = () => (random() - 0.5) * 0.06 * nuts.d;
      o.v.set(nuts.c.x + wild() - o.x, nuts.c.y + wild() - o.y, nuts.c.z + wild() - o.z).divideScalar(t);
      o.v.y += FALL * t / 2;
    }
    o.w.set(cos(yaw), 0, -sin(yaw)).multiplyScalar(-9);
  };
  const knock = (o, speed) => {
    const k = KINDS[o.kind];
    if (o.loud === false || !k.noise || speed < 2) return;
    if (!o.hits++) {
      noise(o.x, o.z, k.noise);
      who.heard?.push("leap");
    }
    if (!k.breaks || speed < 4) return;
    o.state = "gone";
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + random(), s = make("shard", o.x, o.y, o.z, { state: "fly", hits: 1, t: 0, end: clock + 9 });
      s.v.set(cos(a) * (0.7 + random()), 1 + random() * 1.6, sin(a) * (0.7 + random())).addScaledVector(o.v, 0.12);
      s.w.set(random() * 14 - 7, random() * 14 - 7, random() * 14 - 7);
    }
  };
  const person = (c) => folk.list.find((p) => p.circle === c) ?? who.parts.find((p) => p.guards)?.guards.find((p) => p.circle === c) ?? who.parts.find((p) => p.household)?.household.find((h) => h.p.circle === c)?.p;
  const strike = (o, c, speed) => {
    const p = person(c), guard = p?.brain, name = guard ? say("Palace guard") : p?.name;
    const meant = !o.hits && speed > 4;
    if (p) folk.startle?.(p, o.x - o.v.x, o.z - o.v.z);
    if (name) folk.hail(name, any(meant ? OUCH : BUMP), 2.8, p);
    knock(o, speed);
    if (!meant) return;
    trouble(guard || clock - spite < 40 ? 2 : 1, "throw");
    spite = clock;
  };
  const turn = new THREE.Quaternion(), axis = new V3(), level0 = new THREE.Euler(0, 0, 0, "YXZ");
  const fly = (o, dt) => {
    const k = KINDS[o.kind], n = Math.ceil(o.v.length() * dt / 0.08) || 1, h = dt / n;
    const spin = o.w.length();
    if (spin > 0.01) o.q.premultiply(turn.setFromAxisAngle(axis.copy(o.w).divideScalar(spin), spin * dt));
    o.t += dt;
    for (let i = 0; i < n && o.state === "fly"; i++) {
      o.v.y -= FALL * h;
      const x = o.x + o.v.x * h, y = o.y + o.v.y * h, z = o.z + o.v.z * h, speed = o.v.length();
      const nuts = o.kind !== "shard" && !o.shook && y > 4 && world.crowns?.find((q) => hypot(q.x - x, q.y - y, q.z - z) < 0.62);
      if (nuts) {
        o.shook = true;
        o.v.multiplyScalar(-0.2);
        who.heard?.push("rustle");
        for (let k = 0; k < 1 + (random() < 0.4); k++) {
          const n = make("coconut", nuts.x + (random() - 0.5) * 0.4, nuts.y - 0.35, nuts.z + (random() - 0.5) * 0.4, { state: "fly", t: 0, hits: 0, shook: true });
          n.v.set((random() - 0.5) * 0.9, -0.5, (random() - 0.5) * 0.9);
        }
        who.did?.add("nut");
        continue;
      }
      const c = o.kind !== "shard" && who.solids.find((s) => s.person && hypot(s.x - x, s.z - z) < s.r + k.r && y > s.y0 && y < s.y1 + 0.12);
      if (c) {
        strike(o, c, speed);
        const dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz) || 1;
        o.v.set(dx / d * 1.6, max(0.6, o.v.y * 0.2), dz / d * 1.6);
        o.x = c.x + dx / d * (c.r + k.r + 0.02);
        o.z = c.z + dz / d * (c.r + k.r + 0.02);
        continue;
      }
      if (y < WATER && who.floor(x, z, y + 0.4) < WATER) {
        splash.burst(x, z, o.kind === "shard" ? 0.2 : 0.55);
        if (o.kind !== "shard") {
          noise(x, z, k.noise * 0.7);
          who.heard?.push("stroke");
        }
        o.state = "gone";
        return;
      }
      const f = who.floor(x, z, o.y - k.mid + 0.02) + k.mid;
      if (y <= f && o.v.y < 0) {
        o.x = x;
        o.z = z;
        o.y = f;
        knock(o, speed);
        o.v.y *= -k.bounce;
        o.v.x *= 0.58;
        o.v.z *= 0.58;
        o.w.set(o.v.z, 0, -o.v.x).divideScalar(k.r);
        if (o.v.length() < 0.7) o.state = o.state === "fly" ? "rest" : o.state;
        continue;
      }
      if (who.hits(x, z, y - 0.04, 0.05, 0.08)) {
        const a = who.hits(x, o.z, o.y - 0.04, 0.05, 0.08), b = who.hits(o.x, z, o.y - 0.04, 0.05, 0.08);
        knock(o, speed);
        if (a || !b) o.v.x *= -0.4;
        if (b || !a) o.v.z *= -0.4;
        if (!a && !b) o.v.y *= -0.3;
        if (o.t > 4) Object.assign(o, { state: "rest" });
        continue;
      }
      Object.assign(o, { x, y, z });
      if (y < -8) o.state = "gone";
    }
    if (o.t > 9) o.state = "gone";
  };

  const palm = {}, pos = new V3(), quat = new THREE.Quaternion(), one = new V3(1, 1, 1), m4 = new THREE.Matrix4(), out = new V3(), flip = new V3();
  const inHand = (o) => {
    const { bone } = who.hero, k = KINDS[o.kind];
    if (!palm.at) {
      const f = (n) => bone[n + "_r"].position;
      palm.at = f("middle_01").clone().multiplyScalar(0.95);
      palm.out = new V3().crossVectors(new V3().subVectors(f("pinky_01"), f("index_01")), palm.at).normalize();
      palm.curl = new V3().crossVectors(palm.at.clone().normalize(), palm.out).normalize();
    }
    if (act?.name === "drink" && act.t > 0.1) {
      bone.hand_r.getWorldPosition(pos).add(bone.hand_l.getWorldPosition(out)).multiplyScalar(0.5);
      pos.y += 0.03;
      quat.setFromAxisAngle(UP, who.turned).multiply(turn.setFromAxisAngle(axis.set(1, 0, 0), -1.1 * ss(0.2, 0.6, act.t) * (1 - ss(1.9, 2.3, act.t))));
    } else {
      bone.hand_r.getWorldQuaternion(quat);
      out.copy(palm.out).applyQuaternion(quat);
      bone.hand_r.getWorldPosition(pos).add(flip.copy(palm.at).applyQuaternion(quat)).addScaledVector(out, k.r + 0.015);
      quat.setFromAxisAngle(UP, who.turned);
      if (who.mode === sip) quat.multiply(turn.setFromAxisAngle(axis.set(1, 0, 0), -0.8 * ss(1.3, 1.6, sip.t) * (1 - ss(2.2, 2.5, sip.t))));
    }
    o.x = pos.x;
    o.y = pos.y;
    o.z = pos.z;
    o.q.copy(quat);
  };
  const dish = { kind: "cup", q: new THREE.Quaternion(), size: 1 };
  const draw = (cam) => {
    for (const o of Object.values(meshes)) o.count = 0;
    const put = (o) => {
      const g = meshes[o.kind], k = KINDS[o.kind];
      if (g.count === g.instanceMatrix.count) return;
      pos.set(0, -k.mid * o.size, 0).applyQuaternion(o.q);
      pos.set(o.x + pos.x, o.y + pos.y, o.z + pos.z);
      if (k.grill) {
        const d = o.done ?? 0, a = min(1, d), b = min(1, max(0, (d - 1.05) / 0.55));
        g.setColorAt(g.count, warm.setRGB(1 + 0.25 * a - 1.13 * b, 1 - 0.3 * a - 0.6 * b, 1 - 0.66 * a - 0.25 * b));
        g.instanceColor.needsUpdate = true;
      }
      g.setMatrixAt(g.count++, m4.compose(pos, o.q, one.setScalar(o.size * (o.bite ?? 1))));
    };
    for (const o of items) {
      if (o === held && (cup || who.mode && !LIT.has(who.mode.name) || !who.me.body.visible)) continue;
      if (hypot(o.x - cam.position.x, o.z - cam.position.z) < NEAR * air.reach && abs(o.y - cam.position.y) < ROOM) put(o);
    }
    if (cup) {
      inHand(dish);
      put(dish);
    }
    for (const g of Object.values(meshes)) if (g.count) g.instanceMatrix.needsUpdate = true;
    for (const { o, x, z } of baskets) o.count = +(hypot(x - cam.position.x, z - cam.position.z) < NEAR * air.reach);
  };

  const begin = (hero) => {
    who = hero;
    self = puppet(hero.hero, rest.bones);
    const pose = hero.pose;
    hero.pose = (dt) => {
      self.release();
      pose.call(hero, dt);
      const over = hero.mode?.name === "crouch" ? null : overlay();
      if (!over) return;
      hero.hero.group.updateMatrixWorld(true);
      self.lay(...over);
    };
    stock(true);
  };
  const seek = (hero) => {
    spot = null;
    if (hero.mode && hero.mode.name !== "crouch" || hero.action || act) return;
    let best = 1.55;
    for (const o of items) if (o.state === "rest" && o.kind !== "shard" && abs(o.y - hero.feet - 0.5) < 0.95) {
      const f = facing(hero, o.x, o.z);
      if (f.d < 1.2 && f.score < best && f.on > 0) {
        best = f.score;
        spot = { o, near: f.on > 0.75 && f.d < 1 };
      }
    }
    if (!hero.mode) for (const j of JARS) {
      if (abs(hero.floor(j[0] + 0.6, j[1] + 0.6, hero.feet + 0.3) - hero.feet) > 0.6) continue;
      const f = facing(hero, j[0], j[1]);
      if (f.d < 1.35 && f.on > 0.6 && f.score * 1.15 < best) {
        best = f.score * 1.15;
        spot = { j };
      }
    }
  };
  addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    who?.acts?.find((a) => e.code === "Key" + a.key)?.go();
  });
  const update = (hero, cam, dt) => {
    if (!who) begin(hero);
    clock += dt;
    haze.value = 1 - 0.85 * ss(-60, -76, hero.z);
    if (act && (hero.action || hero.mode && hero.mode.name !== "crouch")) {
      if (held) held.bite = 1;
      act = null;
    }
    if (act && dt > 0) {
      const { name, t } = act, next = act.t += dt, past = (n) => t < n && next >= n;
      if (name === "take" && past(0.25)) {
        const { o } = act;
        if (held) lay(held, o.x, o.y - KINDS[o.kind].mid, o.z);
        held = o;
        o.state = "held";
        if (o.bunch) sprouting.push([clock + 100, o.bunch]), wake(o);
      }
      if (name === "put" && past(0.25) && held) {
        lay(held, act.at.x, act.at.y, act.at.z);
        held = null;
      }
      if (name === "throw") {
        if (hero.speed < 0.5) hero.heading = hero.yaw + PI;
        if (past(0.26) && held) {
          inHand(held);
          shoot();
        }
      }
      if (name === "eat" && held) held.bite = 1 - 0.28 * [0.55, 1.18, 1.8].filter((n) => next > n).length;
      if (name === "eat" && past(1.95)) {
        const k = KINDS[held.kind], d = held.done ?? 0, good = d > 0.72 && d < 1.35, big = min(1.6, 0.8 + (held.kati ?? 1) * 0.15);
        hero.ate?.(k.eat ?? 0.2, held.kind);
        feed(hero, good ? k.grill * big : d >= 1.35 ? 0.04 : k.eat);
        if (good) hero.fed = 150;
        hero.eaten?.(held, good);
        held.state = "gone";
        held = null;
      }
      if (name === "drink" && past(0.7)) hero.heard?.push("kick");
      if (name === "drink" && past(1.8)) {
        feed(hero, KINDS[held.kind].drink);
        held.kind = KINDS[held.kind].left;
      }
      if (next > TIMES[name]) act = null;
    }
    cup = hero.mode === sip && sip.t > 0.1;
    if (held) inHand(held);
    for (const o of [...items]) {
      if (o.state === "fly" && dt > 0) fly(o, dt);
      else if (o.state === "rest" && dt > 0 && !o.flat && o.kind !== "shard") {
        level0.setFromQuaternion(o.q);
        turn.setFromAxisAngle(UP, level0.y);
        o.q.slerp(turn, min(1, dt * 7));
        if (o.q.angleTo(turn) < 0.01) o.flat = true;
      } else if (o.state !== "rest") o.flat = false;
      if (o.end < clock) o.state = "gone";
    }
    if (items.some((o) => o.state === "gone")) stock(false);
    for (let i = later.length; i--;) if (clock > later[i][0] && hypot(later[i][2] - hero.x, later[i][3] - hero.z) > 3) {
      const [, w] = later.splice(i, 1)[0];
      typeof w === "function" ? w() : shelve(w);
    }
    for (let i = sprouting.length; i--;) if (clock > sprouting[i][0] && hypot(sprouting[i][1].x - hero.x, sprouting[i][1].z - hero.z) > 4) grow(sprouting.splice(i, 1)[0][1]);
    splash.step(dt);
    tint();
    seek(hero);
    hero.acts = [];
    const idle = !hero.action && (!hero.mode || hero.mode.name === "crouch");
    if (held && idle) {
      const k = KINDS[held.kind];
      hero.acts.push({ label: say("Throw"), key: "F", go: ACTS.throw });
      if (k.eat || k.drink) hero.acts.push({ label: say(k.eat ? "Eat" : "Drink"), key: "Q", go: ACTS.eat });
      hero.acts.push({ label: say("Put down"), key: "G", go: ACTS.put });
    }
    if (spot && (!hero.offer || spot.near && !hero.offer.first)) {
      const { o, j } = spot, p = o?.price ? seller(o) : null;
      if (j) hero.offer = { text: say("Drink some water"), label: "Drink", first: true, go: () => drink(j) };
      else if (p) {
        hero.offer = { text: say("Buy the %1 for %2 pitis. You have %3.").replace("%1", named(o.kind)).replace("%2", o.price).replace("%3", world.pitis), label: `${say("Buy")} · ${o.price} pitis`, first: true, go: () => buy(o) };
        if (!held) hero.acts.push({ label: say("Steal"), key: "R", go: () => steal(o) });
      } else hero.offer = { text: say("Pick up the %1").replace("%1", title(o)), label: "Pick up", first: true, go: () => take(o) };
    }
    draw(cam);
  };
  return { groups: [group, spray], see: [...group.children, spray], hands: { items, make, take, refuse, wary: (p) => sour(wary, p), name: (o) => title(o), stock: () => stock(true), get held() {
    return held;
  }, give(o) {
    if (held && held !== o) lay(held, ...down());
    held = o;
    o.state = "held";
  }, lose }, update };
}
