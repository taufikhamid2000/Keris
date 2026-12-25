import * as THREE from "three";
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
const { sin, cos, min, max, abs, hypot, atan2, random, PI } = Math, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const LIFT = 0.35, FALL = 20, ROOM = 14, NEAR = 24;
const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const OUCH = ["Ow! Who threw that?", "Are you mad? That hurt!", "Hey! Keep your hands to yourself!"], BUMP = ["Oi! Something hit my foot!", "Careful with that!"];
const THIEF = ["Thief! He didn’t pay for that!", "Stop him! That was mine!"], THANKS = ["Thank you. Come again.", "Good choice. Eat it while it’s fresh."], POOR = ["You don’t have enough pitis for that.", "No pitis, no food. I have children too."];
const HOLD = { R: [-0.27, 1, 0.25] };
const TIMES = { take: 0.5, put: 0.5, throw: 0.55, eat: 2.3, drink: 2.4 };

export const facing = (hero, x, z) => {
  const dx = x - hero.x, dz = z - hero.z, d = hypot(dx, dz), on = d < 0.3 ? 1 : (sin(hero.heading) * dx + cos(hero.heading) * dz) / d;
  return { d, on, score: d * (1.5 - on * 0.5) };
};
export const feed = (hero, k) => hero.energy = min(1, (hero.energy ?? 1) + k);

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
  const mat = misty(patch(Object.assign(base.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 }));
  const meshes = {}, many = (geo, m, n) => {
    const o = new THREE.InstancedMesh(geo, m, n);
    for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color(1, 1, 1));
    o.receiveShadow = true;
    o.frustumCulled = false;
    group.add(o);
    return o;
  };
  for (const [k, geo] of Object.entries(shapes())) {
    meshes[k] = many(geo, mat, k === "cup" ? 1 : 20);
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

  const items = [], hint = document.createElement("div");
  hint.className = "talkKey";
  hint.style.cssText = "position:fixed;right:18px;bottom:52px;padding:6px 12px;border-radius:8px;background:rgba(8,12,14,.62);color:#e8e2d4;opacity:0;transition:opacity .25s;pointer-events:none";
  document.body.append(hint);
  const make = (kind, x, y, z, more) => {
    const o = { kind, x, y: y + KINDS[kind].mid, z, q: new THREE.Quaternion().setFromAxisAngle(UP, x * 7 + z * 3), v: new V3(), w: new V3(), state: "rest", size: 1, ...more };
    items.push(o);
    return o;
  };
  let who = null, self = null, held = null, act = null, clock = 0, spot = null, sold = 0, spite = -99, stolen = 0, lines = 0, shown = "", cup = false, padWas = [];
  const any = (list) => say(list[lines++ % list.length]), named = (k) => say(KINDS[k].name);
  const level = () => who.parts.find((p) => p.guards)?.level ?? 0;
  const stock = (all) => {
    for (let i = items.length; i--;) if (items[i].state === "gone" || all && items[i] !== held && !items[i].fixed) items.splice(i, 1);
    if (!all) return;
    for (const [k, x, z, h = 1.5] of PLACES) {
      const y = who.floor(x, z, h);
      if (y > WATER) make(k, x, y, z);
    }
    for (const w of WARES) shelve(w);
  };
  const shelve = (w) => {
    const [k, seller, x, z, price, up] = w;
    if (!folk.list.some((p) => p.who === seller)) return;
    make(k, x, (z < -28.9 ? ground(x, z) : 0) + up, z, { price, seller, ware: w });
  };
  const seller = (o) => folk.list.find((p) => p.who === o.seller && hypot(p.x - o.x, p.z - o.z) < 5);
  const wake = (o) => Object.assign(o, { price: 0, seller: null, ware: null });
  const refill = (o) => {
    if (o.ware) later.push([clock + 45, o.ware]);
    wake(o);
  };
  const later = [];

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
    if (world.pitis < o.price) return folk.hail(p.name, any(POOR), 2.6);
    world.pitis -= o.price;
    refill(o);
    take(o);
    if (sold++ % 2 === 0) folk.hail(p.name, any(THANKS), 2.4);
  };
  const steal = (o) => {
    const p = seller(o);
    if (!ready()) return;
    refill(o);
    take(o);
    if (!p) return;
    folk.hail(p.name, any(THIEF), 3);
    folk.startle?.(p, who.x, who.z);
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
    o.size = 1;
    o.hits = 0;
    o.t = 0;
    o.v.copy(f).multiplyScalar(k.speed);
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
    if (name) folk.hail(name, any(meant ? OUCH : BUMP), 2.8);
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
      g.setMatrixAt(g.count++, m4.compose(pos, o.q, one.setScalar(o.size)));
    };
    for (const o of items) {
      if (o === held && (cup || who.mode && who.mode.name !== "crouch" || !who.me.body.visible)) continue;
      if (hypot(o.x - cam.position.x, o.z - cam.position.z) < NEAR && abs(o.y - cam.position.y) < ROOM) put(o);
    }
    if (cup) {
      inHand(dish);
      put(dish);
    }
    for (const g of Object.values(meshes)) if (g.count) g.instanceMatrix.needsUpdate = true;
    for (const { o, x, z } of baskets) o.count = +(hypot(x - cam.position.x, z - cam.position.z) < NEAR);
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
    if (hero.mode && hero.mode.name !== "crouch" || hero.action || act || folk.busy && hero.speed > 3) return;
    let best = 1.55;
    const near = folk.list.some((p) => abs(p.y - hero.feet) < 1 && hypot(p.x - hero.x, p.z - hero.z) < 1.95);
    for (const o of items) if (o.state === "rest" && o.kind !== "shard" && abs(o.y - hero.feet - 0.5) < 0.95) {
      const f = facing(hero, o.x, o.z);
      if (f.d < 1.2 && f.score < best && f.on > (near ? 0.6 : 0)) {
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
  const pad = () => {
    const p = [...navigator.getGamepads?.() ?? []].find((g) => g?.mapping === "standard"), now = [2, 3, 4].map((i) => !!p?.buttons[i]?.pressed);
    now.forEach((on, i) => on && !padWas[i] && who.acts[i]?.go());
    padWas = now;
  };

  const update = (hero, cam, dt) => {
    if (!who) begin(hero);
    clock += dt;
    haze.value = 1 - 0.85 * ss(-60, -76, hero.z);
    if (act && (hero.action || hero.mode && hero.mode.name !== "crouch")) {
      if (held) held.size = 1;
      act = null;
    }
    if (act && dt > 0) {
      const { name, t } = act, next = act.t += dt, past = (n) => t < n && next >= n;
      if (name === "take" && past(0.25)) {
        const { o } = act;
        if (held) lay(held, o.x, o.y - KINDS[o.kind].mid, o.z);
        held = o;
        o.state = "held";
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
      if (name === "eat" && held) held.size = 1 - 0.28 * [0.55, 1.18, 1.8].filter((n) => next > n).length;
      if (name === "eat" && past(1.95)) {
        feed(hero, KINDS[held.kind].eat);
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
    for (let i = later.length; i--;) if (clock > later[i][0] && hypot(later[i][1][2] - hero.x, later[i][1][3] - hero.z) > 3) shelve(later.splice(i, 1)[0][1]);
    splash.step(dt);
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
        hero.offer = { text: say("Buy the %1 for %2 pitis. You have %3.").replace("%1", named(o.kind)).replace("%2", o.price).replace("%3", world.pitis), label: "Buy", first: true, go: () => buy(o) };
        if (!held) hero.acts.push({ label: say("Steal"), key: "R", go: () => steal(o) });
      } else hero.offer = { text: say("Pick up the %1").replace("%1", named(o.kind)), label: "Pick up", first: true, go: () => take(o) };
    }
    draw(cam);
  };
  const tips = () => {
    const html = who.acts.map((a) => `<b style="color:#ffd79a;font-weight:600">${a.key}</b> ${a.label}`).join(" &nbsp; ");
    if (html && html !== shown) hint.innerHTML = shown = html;
    hint.style.opacity = +!!html;
  };
  return { groups: [group, spray], see: [...group.children, spray], hands: { items, stock: () => stock(true), get held() {
    return held;
  }, pad, tips }, update };
}
