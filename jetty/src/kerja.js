import * as THREE from "three";
import { air, dawn, hour } from "./hours.js";
import { file } from "./load.js";
import { height, HILL } from "./map.js";
import { HOUSES } from "./plan.js";
import { rng } from "./noise.js";
import { spin } from "./rumah.js";
import { puppet } from "./tackle.js";
import { CAMP, LESUNG, RACKS } from "./tempat.js";
import { toolbox } from "./tools.js";
import { say } from "./words.js";
import { ease, wrap } from "./sums.js";
const { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math, V3 = THREE.Vector3;
const FLAT = { turn: 0, twist: 0, look: 0 };
const POSE = {
  plant(k) {
    const d = k < 0.4 ? ease(k / 0.4) : k < 0.62 ? 1 : 1 - ease((k - 0.62) / 0.38);
    return { ...FLAT, hip: [0.8, -0.26, 0], lean: 60, bend: 24, head: -8, l: [0.18, 0.07, 0.12, 0, 10], r: [-0.18, 0.07, -0.12, 8, -14], L: [0.17, 0.6, 0.48], R: [-0.1, 0.62 - 0.5 * d, 0.5 + 0.14 * d] };
  },
  chop(k) {
    const u = k < 0.58 ? ease(k / 0.58) : k < 0.7 ? 1 - ((k - 0.58) / 0.12) ** 2 : 0;
    return { ...FLAT, hip: [0.84 - 0.06 * (1 - u), -0.02, 0], lean: 24 - 22 * u, bend: 14 - 12 * u, head: 8, l: [0.18, 0.07, 0.14, 0, 12], r: [-0.18, 0.07, -0.12, 0, -20], L: [0.05, 0.76 + 0.92 * u, 0.5 - 0.32 * u], R: [-0.05, 0.86 + 0.92 * u, 0.42 - 0.32 * u] };
  },
  pound(k) {
    const u = k < 0.6 ? ease(k / 0.6) : 1 - ((k - 0.6) / 0.4) ** 2;
    return { ...FLAT, hip: [0.86, 0, 0], lean: 10 - 5 * u, bend: 10, head: 14, l: [0.15, 0.07, 0.05, 0, 8], r: [-0.15, 0.07, -0.05, 0, -14], L: [0.03, 1.06 + 0.32 * u, 0.42], R: [-0.03, 0.86 + 0.32 * u, 0.46] };
  },
  turn(k) {
    const u = sin(k * 2 * PI);
    return { ...FLAT, hip: [0.84, -0.03, 0], lean: 20, bend: 14, head: 10, l: [0.14, 0.07, 0.06, 0, 8], r: [-0.14, 0.07, -0.04, 0, -12], L: [0.2 + 0.1 * u, 1.14, 0.46], R: [-0.2 + 0.1 * u, 1.14 + 0.08 * max(0, u), 0.46] };
  }
};
const FLOOR = { ...FLAT, hip: [0.15, -0.04, 0], lean: -4, bend: 16, head: 2, l: [-0.13, 0.08, 0.2, 30, 0], r: [0.13, 0.07, 0.27, 30, 0], L: [0.3, 0.22, 0.26], R: [-0.3, 0.22, 0.26] };
const BENCH = { ...FLAT, hip: [0.47, -0.02, 0], lean: -2, bend: 8, head: 2, l: [0.12, 0.07, 0.42, 0, 6], r: [-0.12, 0.07, 0.4, 0, -6], L: [0.17, 0.56, 0.3], R: [-0.17, 0.56, 0.3] };
export const JOBS = [
  { act: "plant", at: [30.8, -578.4], face: 0.1, turns: 10, beat: 1.05, boss: "ngah", pay: 4, ask: "Help plant the rice", label: "Hold to plant", hit: 0.4, cue: "plant", back: 0.24, done: ["Straight enough! Here, you’ve earned this.", "Not bad for soft hands. Come again tomorrow.", "My back thanks you more than I do."] },
  { act: "chop", at: [CAMP.x + 1.9 - 0.75, CAMP.z - 1.5 + 0.55], look: [CAMP.x + 1.9, CAMP.z - 1.5], turns: 8, beat: 1.25, boss: "dollah", pay: 4, ask: "Split some firewood", label: "Hold to chop", hit: 0.69, cue: "chop", tool: "axe", done: ["Clean cuts. Somebody taught you well.", "That will keep the town warm for a night. Take this.", "Careful with that swing, or you’ll have my job."] },
  { act: "pound", at: [LESUNG[1][0] - 0.39, LESUNG[1][1] + 0.28], look: LESUNG[1], turns: 12, beat: 0.8, boss: "rokiah", gift: "nasi", ask: "Help pound the rice", label: "Hold to pound", hit: 0.98, cue: "pound", tool: "pestle", done: ["Listen to that rhythm! Take some rice with you.", "You pound like my son. That’s a compliment. Mostly.", "Enough, enough, leave some rice in the rice."] },
  { act: "turn", at: [RACKS[0][0] - 1.1, RACKS[0][1] + 1.02], face: PI, turns: 9, beat: 1, boss: "limah", gift: "fish", ask: "Turn the drying fish", label: "Hold to turn them", hit: 0.5, cue: "rustle", done: ["Every one of them turned. Take one, you smell like us now.", "Quick hands! The flies are very disappointed.", "Good. Come back this evening and do it again."] }
];
const RIPE = { dusun1: "durian", dusun2: "mango", melaka: "melaka", pisang1: "banana", pisang2: "banana", nyiur1: "coconut", nyiur3: "coconut" };
const SEATS = [
  { x: HILL.x - 3.4, z: HILL.z + 2.2, face: 0.5, bench: true }, { x: HILL.x + 2.4, z: HILL.z + 4.4, face: -0.35, bench: true }, { x: HILL.x + 9.5, z: HILL.z + 9, face: 0.4 }
];

export async function loadKerja({ S, world, folk }) {
  const rest = JSON.parse(new TextDecoder().decode(await file("hero/pose.json"))), { land } = S, group = new THREE.Group(), r = rng(31), hand = new V3(), other = new V3(), tools = {}, seats = [...SEATS];
  group.userData.own = true;
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  for (const [kind, n] of [["balai", 0], ["pondok", 26], ["balai", 1]]) {
    const h = HOUSES.filter((q) => q.kind === kind)[n], [x, z] = spin(h, kind === "balai" ? 3.2 : -0.9, kind === "balai" ? 1.6 : 1);
    seats.push({ x, z, y: h.y + (kind === "balai" ? 0.24 : 0.75), face: h.yaw });
  }
  const young = new THREE.InstancedMesh(sprig(), land.mats.cloth, 40);
  for (let i = 0; i < 40; i++) young.setColorAt(i, new THREE.Color(1, 1, 1));
  young.count = 0;
  young.frustumCulled = false;
  group.add(young);
  let h = null, self = null, hands = null, job = null, sinking = 0, low = 0, k = 0, n = 0, w = 0, idle = 0, open = 0, row = 0, seat = null;
  const tired = new Map(), m4 = new THREE.Matrix4();
  const tool = (name) => {
    if (!name) return null;
    if (!tools[name]) {
      const { wood, cloth } = land.mats, [g, mt] = toolbox({ wood, cloth, brass: cloth }, S.kit, r)[name](), o = new THREE.InstancedMesh(g.build(), mt, 1);
      o.setMatrixAt(0, m4.identity());
      o.setColorAt(0, new THREE.Color(1, 1, 1));
      o.frustumCulled = false;
      h.hero.group.add(o);
      tools[name] = o;
    }
    return tools[name];
  };
  const hide = () => Object.values(tools).forEach((o) => o.visible = false);
  const boss = (id) => folk.list.find((p) => p.who === id && p.town);
  const quit = () => {
    self.release();
    hide();
    if (h.mode === working || h.mode === sitting) h.mode = null;
    job = seat = null;
  };
  const strike = () => {
    n++;
    h.heard?.push(job.cue);
    const x = h.x + sin(h.heading) * 0.62, z = h.z + cos(h.heading) * 0.62;
    if (job.act === "plant") {
      const i = row++ % 40;
      young.setMatrixAt(i, m4.makeRotationY(i).setPosition(x - 0.08 * cos(h.heading), h.feet - 0.03, z + 0.08 * sin(h.heading)));
      young.count = min(40, row);
      young.instanceMatrix.needsUpdate = true;
      S.dust?.puff(x, h.feet + 0.05, z, 3, { wet: 1, up: 1.1, size: 0.05 });
    }
    if (job.act === "chop") S.dust?.puff(job.look[0], h.feet + 0.5, job.look[1], 5, { size: 0.06, up: 1.7 });
    h.energy = max(0.12, h.energy - 0.018);
    h.train?.("work", "strength", 0.09);
    if (n < job.turns) return;
    const p = boss(job.boss), line = say(job.done[(tired.get(job)?.[1] ?? 0) % job.done.length]);
    tired.set(job, [90, (tired.get(job)?.[1] ?? 0) + 1]);
    if (job.pay) world.pitis = (world.pitis ?? 0) + job.pay, h.heard?.push("coins"), h.tell?.(say("You earned %1 pitis.").replace("%1", job.pay), 3, true);
    if (job.gift && hands) {
      const o = hands.make(job.gift, h.x, h.feet + 1, h.z);
      hands.held ? o.y = h.feet + 0.05 : hands.give(o);
      h.heard?.push("grabbed");
    }
    h.did?.add("work");
    h.done?.(job.act);
    if (p) folk.hail(p.name, line, 3.4, p);
    quit();
  };
  const working = {
    name: "work",
    step(_, input, dt) {
      const a = job.look ? atan2(job.look[0] - h.x, job.look[1] - h.z) : job.face;
      h.heading += wrap(a - h.heading) * min(1, dt * 7);
      if (w < 0.7) {
        const e = min(1, dt * 5), x = job.at[0] + (job.back ? -sin(a) * job.back * n : 0), z = job.at[1] + (job.back ? -cos(a) * job.back * n : 0);
        h.x += (x - h.x) * e;
        h.z += (z - h.z) * e;
      }
      const f = h.floor(h.x, h.z, h.feet + 0.3);
      if (Number.isFinite(f)) h.feet += (f - h.feet) * min(1, dt * 10);
      idle = h.gripped ? 0 : idle + dt;
      if (h.gripped && w > 0.6 && dt > 0) {
        const was = k;
        k += dt / job.beat;
        if (was < job.hit && k >= job.hit) return strike(), 0;
        if (k >= 1) {
          k -= 1;
          if (job.back) h.x -= sin(a) * job.back, h.z -= cos(a) * job.back;
        }
      }
      if (idle > 0.5 || hypot(input.x, input.z) > 0.3 && !h.gripped) quit();
      return 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(0, dt);
      if (h.mode !== working) return;
      w = min(1, w + dt * 2.8);
      h.hero.group.updateMatrixWorld(true);
      self.lay(POSE[job.act](k), ease(w));
      const o = tool(job.tool), { group: g, bone } = h.hero;
      hide();
      if (!o) return;
      o.visible = true;
      g.updateMatrixWorld(true);
      g.worldToLocal(bone.hand_r.getWorldPosition(hand));
      g.worldToLocal(bone.hand_l.getWorldPosition(other));
      if (job.tool === "pestle") o.position.set((hand.x + other.x) / 2, hand.y, (hand.z + other.z) / 2 + 0.05);
      else o.position.set(hand.x + 0.03, hand.y, hand.z + 0.07);
      const u = k < 0.58 ? ease(k / 0.58) : k < 0.7 ? 1 - ((k - 0.58) / 0.12) ** 2 : 0;
      o.rotation.set(job.tool === "axe" ? 0.35 - 1.5 * u : 0, 0, 0);
    }
  };
  const sitting = {
    name: "sit",
    step(_, input, dt) {
      const e = min(1, dt * 4);
      h.x += (seat.x - h.x) * e;
      h.z += (seat.z - h.z) * e;
      h.feet += (seat.y - h.feet) * e;
      h.heading += wrap(seat.face - h.heading) * min(1, dt * 6);
      open += dt;
      h.energy = min(1, h.energy + dt * 0.12);
      h.health = min(1, (h.health ?? 1) + dt * 0.03);
      if (hypot(input.x, input.z) > 0.3 && open > 0.6 || input.up) {
        const s = seat;
        quit();
        const x = s.x + sin(s.face) * 0.62, z = s.z + cos(s.face) * 0.62, f = h.floor(x, z, h.feet + 0.6);
        if (Number.isFinite(f)) Object.assign(h, { x, z, feet: f });
      }
      return 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(0, dt);
      if (h.mode !== sitting) return;
      w = min(1, w + dt * 1.8);
      h.hero.group.updateMatrixWorld(true);
      self.lay(seat.bench ? BENCH : FLOOR, ease(w));
    }
  };
  const ripe = new Map();
  let look = 0;
  const forage = () => {
    const cells = h.parts.find((p) => p.wilds)?.wilds.cells, I = floor(h.x / 48), J = floor(h.z / 48);
    for (const [t, list] of ripe) if (hypot(t.x - h.x, t.z - h.z) > 85) {
      for (const o of list) if (o.state === "rest" && o !== hands.held && hypot(o.x - t.x, o.z - t.z) < 2.5) o.state = "gone";
      ripe.delete(t);
    }
    for (let i = I - 1; i < I + 2; i++) for (let j = J - 1; j < J + 2; j++) for (const t of cells?.get(i * 8192 + j)?.trees ?? []) {
      const kind = RIPE[t.kind];
      if (!kind || ripe.has(t) || t.b > (kind === "coconut" ? 0.14 : 0.42) || hypot(t.x - h.x, t.z - h.z) > 40) continue;
      ripe.set(t, Array.from({ length: kind === "durian" || kind === "coconut" ? 1 : 2 }, (_, k) => {
        const a = t.yaw * 7 + k * 1.9, x = t.x + sin(a) * (0.9 + 0.3 * k), z = t.z + cos(a) * (0.9 + 0.3 * k);
        return hands.make(kind, x, height(x, z, true), z);
      }));
    }
  };
  const start = (mode) => {
    h.mode = mode;
    h.moves = [];
    h.input = null;
    k = n = w = idle = open = 0;
  };
  return {
    groups: [group],
    see: [group],
    kerja: { JOBS, seats, get state() {
      return { job: job?.act, n, k, seat: !!seat };
    } },
    update(hero, cam, dt) {
      if (!h) {
        h = hero;
        self = puppet(h.hero, rest.bones);
        hands = h.parts.find((p) => p.hands)?.hands;
        for (const s of seats) s.y ??= height(s.x, s.z, true);
      }
      if ((look -= dt) < 0 && hands && world.away > 0) look = 0.7, forage();
      for (const t of tired.values()) if (t[0] > 0) t[0] -= dt;
      group.visible = world.away > 0 && hypot(h.x - 31, h.z + 578) < 90;
      if ((job || seat) && h.mode !== working && h.mode !== sitting) quit();
      if (sinking) {
        sinking = air.name === "day" || air.name === "sunset" ? min(1, sinking + dt / 14) : 0;
        if (sinking) hour("sunset", "day", low + (1 - low) * ease(sinking));
        if (sinking === 1) sinking = 0, h.did?.add("sunset");
      }
      if (h.mode === working) {
        h.acts = [];
        h.offer = { text: `${say(job.label)} · ${n}/${job.turns}`, label: job.label, hold: true, go() {} };
        return;
      }
      if (h.mode === sitting) {
        h.acts = [];
        h.offer = { text: say("Get up"), label: "Get up", first: true, go: () => sitting.step(h, { x: 0, z: 1, up: true }, 0) };
        if (air.name === "day" && !sinking) h.acts.push({ label: say("Watch the sun go down"), key: "N", go() {
          dawn();
          low = air.to === "sunset" ? air.part : 0;
          sinking = 1e-4;
        } });
        return;
      }
      if (h.mode || h.action || h.offer?.first || !(world.away > 0)) return;
      const j = JOBS.find((o) => hypot(o.at[0] - h.x, o.at[1] - h.z) < 1.5 && !(tired.get(o)?.[0] > 0) && boss(o.boss));
      if (j) return h.offer = { text: say(j.ask), label: j.label, hold: true, first: true, go() {
        job = j;
        start(working);
      } };
      const s = seats.find((o) => hypot(o.x - h.x, o.z - h.z) < 1.35 && abs(o.y - h.feet) < 0.7);
      if (s) h.offer = { text: say("Sit a while"), label: "Sit", go() {
        seat = s;
        start(sitting);
      } };
    }
  };
}
function sprig() {
  const p = [], c = [], n = [], uv = [], idx = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, d = 0.02 + (i % 3) * 0.012, l = 0.2 + (i % 4) * 0.035, x = cos(a) * d, z = sin(a) * d, sx = -sin(a) * 0.006, sz = cos(a) * 0.006, o = p.length / 3;
    p.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + cos(a) * 0.05, l, z + sin(a) * 0.05);
    c.push(0.07, 0.13, 0.02, 0.07, 0.13, 0.02, 0.2, 0.34, 0.05);
    n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    uv.push(0, 0, 0, 0, 0, 0);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 1);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [["position", p, 3], ["normal", n, 3], ["color", c, 3], ["uv", uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  g.setIndex(idx);
  return g;
}
