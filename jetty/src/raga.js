import * as THREE from "three";
import { buzz } from "./fish.js";
import { loadHero } from "./hero.js";
import { air } from "./hours.js";
import { GB } from "./kit.js";
import { ground } from "./land.js";
import { file } from "./load.js";
import { dot } from "./istana.js";
import { patch } from "./shading.js";
import { GUARD, mix, play } from "./silat.js";
import { puppet, runner } from "./tackle.js";
import { say } from "./words.js";
import { wrap } from "./sums.js";
const { sin, cos, min, max, abs, hypot, atan2, random, floor, PI } = Math, V3 = THREE.Vector3;
export const RING = { x: -8.2, z: -56.4, r: 1.85 }, SEAT = [0.9, 2.95, -1.15], PULL = 9.8;
const EARLY = 0.3, LATE = 0.17, SWING = 0.13;
const open = { turn: 0, twist: 0, tilt: 0, look: 0, Lh: [0.5, -0.1, 0.8, 0, -1, 0, 0.25], Rh: [-0.5, -0.1, 0.8, 0, -1, 0, 0.25], Le: [0.6, -0.6, -0.6], Re: [-0.6, -0.6, -0.6] };
const READY = { ...GUARD, ...open, hip: [0.81, 0, 0], lean: 7, bend: 8, head: -8, l: [0.17, 0.07, 0.1, 0, 14], r: [-0.17, 0.07, -0.05, 6, -16], L: [0.31, 0.9, 0.22], R: [-0.31, 0.9, 0.2] };
const p = (o) => ({ ...READY, ...o });
const KICKS = [
  [[0, READY], [0.06, p({ hip: [0.82, -0.02, 0.04], r: [-0.2, 0.2, -0.16, 34, -20], L: [0.42, 1, 0.16], R: [-0.4, 0.98, 0.12] })], [0.13, p({ hip: [0.86, -0.04, 0.06], lean: -5, bend: 14, head: 16, l: [0.1, 0.07, 0.02, 0, 16], r: [0.03, 0.6, 0.3, -6, 60], L: [0.5, 1.1, 0.12], R: [-0.48, 1.06, 0.02] }), "in"], [0.2, p({ hip: [0.87, -0.04, 0.06], lean: -6, bend: 12, head: 6, l: [0.1, 0.07, 0.02, 0, 16], r: [0.05, 0.66, 0.3, -10, 60], L: [0.5, 1.12, 0.12], R: [-0.48, 1.08, 0.02] })], [0.46, READY]],
  [[0, READY], [0.06, p({ hip: [0.82, -0.02, 0.04], r: [-0.14, 0.24, -0.1, 40, 0] })], [0.13, p({ hip: [0.87, -0.04, 0.05], lean: -7, bend: 12, head: 14, l: [0.1, 0.07, 0, 0, 10], r: [-0.09, 0.42, 0.2, 58, 0], L: [0.46, 1.06, 0.18], R: [-0.46, 1.04, 0.1] }), "in"], [0.2, p({ hip: [0.88, -0.04, 0.05], lean: -8, bend: 10, head: 4, l: [0.1, 0.07, 0, 0, 10], r: [-0.09, 0.46, 0.22, 56, 0], L: [0.46, 1.08, 0.18], R: [-0.46, 1.06, 0.1] })], [0.46, READY]]
];
const COUNT = { 5: "Lima!", 10: "Sepuluh!", 15: "Lima belas!", 20: "Dua puluh!", 25: "Dua puluh lima!", 30: "Tiga puluh!", 40: "Empat puluh!", 50: "Lima puluh!", 75: "Tujuh puluh lima!", 100: "Seratus!" };
const DROPPED = ["Aiyo! Again, again!", "Don’t look at your feet. Look at the ball.", "Haha! It’s all right. Again!"], HELLO = ["Come in, come in! Keep it off the ground.", "Three is better than two. Ready?"], TALES = ["A prince once drew his keris over this game. The ball knocked off his headcloth.", "My brother did forty. I was counting. I was."];

export async function loadRaga({ renderer, S, world, folk }) {
  const read = async (n) => JSON.parse(new TextDecoder().decode(await file(n + "/pose.json")));
  const [mine, own] = await Promise.all([read("hero"), read("people/budin")]), group = new THREE.Group(), see = [], size = own.pelvis[1] / mine.pelvis[1];
  const seat = (i) => [RING.x + sin(SEAT[i]) * RING.r, RING.z + cos(SEAT[i]) * RING.r];
  const boys = [{ name: "Leman", cloth: [1.05, 0.7, 0.3], skin: [0.92, 0.84, 0.78] }, { name: "Uda", cloth: [0.42, 0.62, 0.72], skin: [0.8, 0.72, 0.66] }].map((o, i) => {
    const [x, z] = seat(i), b = { x, z, y: ground(x, z), yaw: atan2(RING.x - x, RING.z - z), name: say(o.name), tall: 1.28 };
    world.circles.push({ x, z, r: 0.2, y0: b.y, y1: b.y + 1.2, person: true });
    return { o, m: null, b, k: size, puppet: null, move: null, pose: null, t: 9, kick: 0 };
  });
  let ready = false, called = false;
  const bring = async () => {
    called = true;
    for (const n of boys) {
      const m = await loadHero(renderer, { dir: "people/budin/" }), { b, o } = n;
      m.mats.cloth.color.setRGB(...o.cloth);
      m.mats.skin.color.multiply(new THREE.Color(...o.skin));
      m.group.position.set(b.x, b.y, b.z);
      m.group.rotation.y = b.yaw;
      group.add(m.group);
      S.thin?.base.push(...m.see);
      Object.assign(n, { m, puppet: puppet(m, own.bones) });
    }
    ready = true;
  };
  const me = { k: 1, t: 9, kick: 0, pose: null };
  const weave = new GB(), R = 0.088, frame = new V3(), quat = new THREE.Quaternion();
  weave.add(new THREE.SphereGeometry(R * 0.9, 14, 10), new THREE.Matrix4(), { tint: [0.1, 0.065, 0.03] });
  for (let i = 0; i < 6; i++) {
    const y = i ? 1 / Math.sqrt(5) : 1, a = i * 2 * PI / 5, q = Math.sqrt(1 - y * y);
    frame.set(cos(a) * q, y, sin(a) * q);
    for (const s of [-1, 0, 1]) weave.add(new THREE.TorusGeometry(R * (s ? 0.965 : 0.995), 0.0062, 4, 22), new THREE.Matrix4().compose(frame.clone().multiplyScalar(s * 0.0145), quat.setFromUnitVectors(new V3(0, 0, 1), frame), new V3(1, 1, 1)), { tint: s ? [0.42, 0.29, 0.13] : [0.52, 0.37, 0.17] });
  }
  const white = dot(255, 255, 255), full = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.InstancedMesh(weave.build(), patch(Object.assign(S.kit.mats.thatch.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 }), 1);
  ball.setColorAt(0, new THREE.Color(1, 1, 1));
  ball.frustumCulled = false;
  ball.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1cc, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  group.add(ball, ring);
  see.push(ball, ring);
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  const score = document.createElement("div"), style = document.createElement("style");
  style.textContent = "#raga{position:fixed;left:0;right:0;top:calc(9vh + env(safe-area-inset-top));text-align:center;color:#f8ecd2;font:600 44px/1 Inter,system-ui,sans-serif;text-shadow:0 2px 14px #000c;opacity:0;transition:opacity .3s;pointer-events:none}#raga small{display:block;font:500 13px/1.8 Inter,system-ui,sans-serif;opacity:.8}body.now #raga{display:none}";
  score.id = "raga";
  document.head.append(style);
  document.body.append(score);

  let h = null, self = null, count = 0, best = 0, state = "fly", t = 0, T = 1.3, from = 0, to = 1, pressed = -1, cool = 0, w = 0, leaving = 0, told = 0, spin = 0, quiet = 0, joined = 0, fair = false, clock = 0, clock2 = 0;
  const A = new V3(), B = new V3(), at = new V3(), v = new V3(), m4 = new THREE.Matrix4(), turnQ = new THREE.Quaternion(), axis = new V3(1, 0, 0);
  try {
    best = +localStorage.getItem("keris-raga") || 0;
  } catch {
  }
  const playing = () => h?.mode === mode;
  const place = (i, o, wild = 0.1) => {
    const [x, z] = i === 2 ? [h.x, h.z] : seat(i), d = hypot(RING.x - x, RING.z - z) || 1, k = i === 2 ? 1 : size;
    return o.set(x + (RING.x - x) / d * 0.33 * k + (random() - 0.5) * wild, (i === 2 ? h.feet : boys[i].b.y) + 0.62 * k, z + (RING.z - z) / d * 0.33 * k + (random() - 0.5) * wild);
  };
  const send = (i, clean = 1) => {
    from = i;
    const others = [0, 1, ...playing() ? [2] : []].filter((k) => k !== i);
    to = playing() && i !== 2 && random() < 0.62 ? 2 : others[floor(random() * others.length)];
    A.copy(at);
    place(to, B, 0.08 + (1 - clean) * 0.3);
    T = max(0.94, 1.34 - count * 0.0075) * (0.94 + random() * 0.14) * (1.12 - clean * 0.12);
    t = 0;
    pressed = -1;
    state = "fly";
    spin = 5 + random() * 6;
    if (!playing()) return;
    count++;
    h.heard?.push("raga");
    if (i === 2) buzz(35, 0.35);
    if (COUNT[count]) folk.hail(boys[count % 2].b.name, say(COUNT[count]), 1.5, boys[count % 2].b), quiet = clock + 2;
  };
  const drop = () => {
    state = "drop";
    t = 0;
    v.set((B.x - A.x) / T * 0.35, -2.4, (B.z - A.z) / T * 0.35);
    if (!playing()) return;
    if (count > 9) h.done?.("raga");
    const mark = count > best;
    if (mark && count > 4) {
      best = count;
      try {
        localStorage.setItem("keris-raga", best);
      } catch {
      }
      if (count > 19) h.did?.add("raga");
      world.trust = min(3, (world.trust || 0) + 0.3);
    }
    if (clock > quiet) folk.hail(boys[told % 2].b.name, say(DROPPED[told++ % 3]), 2.4, boys[told % 2].b);
    show(count, mark && count > 4);
    count = 0;
  };
  const show = (n, record) => {
    score.innerHTML = `${n}<small>${record ? say("Your best yet!") : best ? `${say("Best")} ${best}` : ""}</small>`;
  };
  const kick = () => {
    if (!playing() || cool > 0 || state !== "fly") return;
    me.t = 0;
    me.kick = floor(random() * KICKS.length);
    cool = 0.36;
    h.heard?.push("swing");
    if (to !== 2) return;
    if (t > T - EARLY && t < T + LATE) pressed = t;
    else if (t > T * 0.3) cool = 0.9;
  };
  const quit = () => {
    self.release();
    if (h.mode === mode) h.mode = null;
    count = 0;
  };
  const mode = {
    name: "raga",
    step(_, input, dt) {
      const [x, z] = seat(2), e = hypot(x - h.x, z - h.z), k = min(1, 2.4 * dt / (e || 1));
      const q = e > 0.02 && h.push(h.x + (x - h.x) * k, h.z + (z - h.z) * k);
      if (q) h.x = q.x, h.z = q.z;
      h.feet += (h.floor(h.x, h.z) - h.feet) * min(1, dt * 12);
      h.heading += wrap(atan2(RING.x - h.x, RING.z - h.z) - h.heading) * min(1, dt * 6);
      if (input.up) kick();
      leaving = hypot(input.x, input.z) > 0.3 ? leaving + dt : 0;
      if (leaving > 0.3) quit();
      return e > 0.05 ? 2.4 * dt : 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(h.speed ?? 0, dt);
      if (!playing()) return;
      w = min(1, w + dt * 4);
      body(me, dt, h.hero.group, self, h.feet, w);
    }
  };
  const sized = (o, k) => k === 1 ? o : { ...o, hip: o.hip.map((n) => n * k), ...Object.fromEntries(["l", "r", "L", "R"].map((n) => [n, [o[n][0] * k, o[n][1] * k, o[n][2] * k, ...o[n].slice(3)]])) };
  const body = (o, dt, g, doll, feet, weight) => {
    o.t += dt;
    const base = { ...READY, head: max(-34, min(26, -(at.y - feet - 1.45 * o.k) * 26)), hip: [0.81 + 0.012 * sin(clock * 5 + o.k * 9), 0, 0] };
    const k = o.t < 0.46 ? play(KICKS[o.kick], o.t) : base;
    o.pose = o.pose ? mix(o.pose, k, min(1, dt * (o.t < 0.3 ? 50 : 12))) : k;
    g.updateMatrixWorld(true);
    doll.lay(sized(o.pose, o.k), weight);
  };
  const fly = (dt) => {
    t += dt;
    if (state === "fly") {
      const s = t / T;
      at.lerpVectors(A, B, s);
      at.y += PULL * T * T / 2 * s * (1 - s);
      if (to !== 2) {
        const b = boys[to];
        if (t > T - SWING && b.t > 0.4) b.t = 0, b.kick = floor(random() * KICKS.length);
        if (t >= T) send(to);
      } else if (pressed >= 0 && t >= max(T, pressed + SWING)) {
        h.energy = max(0, h.energy - 0.008);
        send(2, max(0, 1 - abs(pressed - T + SWING) / 0.26));
      } else if (t > T + LATE && pressed < 0) drop();
    } else if (state === "drop") {
      v.y -= PULL * dt;
      at.addScaledVector(v, dt);
      const y = ground(at.x, at.z) + R;
      if (at.y < y) {
        if (v.y < -0.8) h?.heard?.push("raga");
        at.y = y;
        v.y *= -0.42;
        v.x *= 0.6;
        v.z *= 0.6;
      }
      spin *= 1 - dt * 1.5;
      if (t > 1.9) {
        const i = hypot(at.x - boys[0].b.x, at.z - boys[0].b.z) < hypot(at.x - boys[1].b.x, at.z - boys[1].b.z) ? 0 : 1;
        state = "fetch";
        t = 0;
        A.copy(at);
        place(i, B, 0);
        from = i;
      }
    } else {
      const s = min(1, t / 0.6);
      at.lerpVectors(A, B, s);
      at.y += 0.35 * sin(s * PI);
      if (t > 0.6 - SWING && boys[from].t > 0.4) boys[from].t = 0;
      if (t > 0.6) count = 0, send(from);
    }
    turnQ.premultiply(quat.setFromAxisAngle(axis, spin * dt));
    ball.setMatrixAt(0, m4.compose(at, turnQ, frame.set(1, 1, 1)));
    ball.instanceMatrix.needsUpdate = true;
  };
  const update = (hero, cam, dt) => {
    if (!h) {
      h = hero;
      self = puppet(h.hero, mine.bones);
      place(0, at);
      send(0);
    }
    const d = hypot(RING.x - cam.position.x, RING.z - cam.position.z);
    if (!called && (cam.position.z < -10 || clock2 > 9) && dt > 0) bring().catch(() => called = false);
    clock2 += dt;
    group.visible = ready && air.name !== "night" && d < 24 * air.reach && cam.position.z < -28;
    if (joined && !playing()) joined = 0, count = 0, score.style.opacity = 0;
    if (!group.visible) return playing() && quit();
    clock += dt;
    cool = max(0, cool - dt);
    if (dt > 0) fly(dt);
    boys.forEach((o) => {
      if (hypot(o.b.x - cam.position.x, o.b.z - cam.position.z) > 30) return;
      o.puppet.release();
      o.move ??= runner(o.m, h.hero, size);
      o.move(0, dt);
      const face = atan2(at.x - o.b.x, at.z - o.b.z), home = atan2(RING.x - o.b.x, RING.z - o.b.z);
      o.m.group.rotation.y = o.b.yaw += wrap(home + max(-0.7, min(0.7, wrap(face - home))) - o.b.yaw) * min(1, dt * 6);
      body(o, dt, o.m.group, o.puppet, o.b.y, 1);
    });
    if (playing()) {
      const live = state === "fly" && to === 2, s = live ? min(1, t / T) : 0;
      ring.visible = live;
      ring.position.set(B.x, ground(B.x, B.z) + 0.035, B.z);
      ring.scale.setScalar(0.17 + (1 - s) * 0.85);
      ring.material.opacity = live ? 0.25 + 0.6 * s : 0;
      if (count) show(count);
      score.style.opacity = +(count > 1 || state !== "fly");
      h.acts = [];
      h.offer = { text: say(live ? "Kick as the ring closes" : "Wait for the ball"), label: "Kick", go: kick };
      if (joined < 1.4) joined += dt, h.yaw += wrap(h.heading + PI - 0.3 - h.yaw) * min(1, dt * 3);
      return;
    }
    ring.visible = false;
    const [x, z] = seat(2);
    if (h.mode || h.action || h.offer?.first || hypot(RING.x - h.x, RING.z - h.z) > 3.1 || abs(h.feet - boys[0].b.y) > 0.8) return;
    if (!fair) fair = true, folk.hail(boys[0].b.name, say(TALES[told++ % 2]), 3.6, boys[0].b);
    h.offer = { text: say("Join the game"), label: "Join", go() {
      h.mode = mode;
      h.moves = [];
      h.input = null;
      w = 0;
      me.t = 9;
      me.pose = null;
      joined = 0.01;
      count = 0;
      folk.hail(boys[1].b.name, say(HELLO[told++ % 2]), 2.4, boys[1].b);
      quiet = clock + 2.4;
    } };
  };
  return { groups: [group], see, update, raga: { kick, get ready() {
    return ready;
  }, get state() {
    return { state, to, t, T, count, best, playing: playing(), left: +(T - t).toFixed(2) };
  } } };
}
