import * as THREE from "three";
import { air } from "./hours.js";
import { GB, mat4 } from "./kit.js";
import { loadHero } from "./hero.js";
import { devout, drumming, LENGTH, prayer, still, sweeping, walking } from "./devout.js";
import { BX, BZ, F, H, into, level, LV, many, out } from "./mason.js";
import { say } from "./words.js";
import { loud } from "./taste.js";
import { mix, ss } from "./sums.js";
const { min, max, abs, sin, cos, hypot, atan2, PI } = Math, V3 = THREE.Vector3;

const QIBLA = -PI / 2, AGAIN = 39.8, SALAM = 86.8, RUKU = 20.8, PLACES = [-5.15, -3.35, -1.55].flatMap((z) => [0, 1.26, -1.26, 2.1, -2.1, 0.42, -0.42, 2.94, -2.94].filter((x) => (x || z > -2) && (abs(x) < 2 || z > -4)).map((x) => [x, z]));
const roomy = (h, x, z) => [0, 0.45, 0.9].every((d) => {
  const [u, v] = out(x, z - d);
  return !h.hits?.(u, v, LV + F + 0.1);
});
export function place(h, x, z, men = []) {
  const taken = men.map((m) => m.o.row), free = PLACES.filter(([a, b]) => !taken.some(([c, d]) => hypot(a - c, b - d) < 0.6)), by = free.map((p) => [hypot(p[0] - x, p[1] - z) + (p[1] + 5.15) * 1.5, p]).sort((a, b) => a[0] - b[0]);
  const open = ([a, b]) => {
    const n = Math.ceil(hypot(a - x, b - z) / 0.25);
    for (let k = 1; k <= n; k++) if (h.hits?.(...out(mix(x, a, k / n), mix(z, b, k / n)), LV + F + 0.1)) return false;
    return roomy(h, a, b);
  };
  return by.map((o) => o[1]).find(open) ?? null;
}
export function quietTime(h, now = null, men = []) {
  if (h.mode?.quiet) {
    h.offer = { text: say("Stand up"), label: "Stand up", first: true, go: h.mode.leave };
    return;
  }
  if (h.mode || h.action || h.offer || !h.hero || h.hero.belt?.drawn || abs(h.feet - LV - F) > .18 || h.speed > 0.6) return;
  const [x,z] = into(h.x, h.z), called = !!now && (now.state !== "wait") && !(now.state === "pray" && now.clock > SALAM - 12);
  const book = called ? null : [[-5.6,1.2],[5.7,3.4]].find(([u,v]) => hypot(u-x,v-z) < 1.15);
  const inside = abs(x) < H - 0.35 && z < H + 0.3 && z > -H + 1.2 || abs(x) < 6.8 && z >= H + 0.3 && z < 11.2;
  const spot = called && inside ? place(h, x, z, men) : null;
  if (!book && !(inside && (spot || roomy(h, x, z)))) return;
  const label = book ? "Read" : "Pray";
  h.offer = { text: say(book ? "Read at the book stand" : called ? "Pray with the jemaah" : "Pray"), label, go() {
    if (h.mode || h.action) return;
    const { group, bone } = h.hero, set = devout(group, bone);
    const rest = Object.values(bone).map(b => [b, b.quaternion.clone()]), hip = bone.pelvis.position.clone();
    const facing = book ? atan2(book[1]-z, x-book[0]) : QIBLA;
    let elapsed = 0, going = spot, pace = 0, late = 0, own = !called;
    const mode = {
      quiet: true, name: book ? "read" : "pray",
      get still() {
        return !going;
      },
      leave() {
        if (h.mode !== mode) return;
        h.mode = null;
        for (const [b,q] of rest) b.quaternion.copy(q);
        bone.pelvis.position.copy(hip);
        h.hero.move(0, 0);
      },
      step(_, input, dt) {
        if (input.up || input.down || hypot(input.x,input.z) > .25) return mode.leave(), 0;
        pace = 0;
        if (going) {
          const [u, v] = into(h.x, h.z), d = hypot(going[0] - u, going[1] - v), go = min(d, 1.25 * dt);
          if (d > 0.03) {
            const [a, b] = out(u + (going[0] - u) / d * go, v + (going[1] - v) / d * go);
            h.heading = h.turned = atan2(a - h.x, b - h.z);
            [h.x, h.z] = [a, b];
            pace = 1.25;
            return go;
          }
          going = null;
        }
        h.heading = h.turned = h.heading + atan2(sin(facing - h.heading), cos(facing - h.heading)) * min(1, dt * 6);
        if (own) elapsed += dt;
        else if (now.state === "pray") {
          if (!elapsed) late = now.clock > RUKU + 36 ? 4.8 : now.clock > RUKU ? AGAIN : 0;
          elapsed = max(0.01, now.clock - 0.4);
          if (late && elapsed > SALAM) own = true, elapsed = late;
        } else if (elapsed || now.state === "wait") own = true;
        if (!book && elapsed >= LENGTH) mode.leave();
        return 0;
      },
      pose(_, dt) {
        if (pace) return h.hero.move(pace, dt);
        set(book ? still("read") : elapsed ? prayer(elapsed) : still("stand"), dt);
      }
    };
    if (!going) h.heading = h.turned = facing;
    h.mode = mode;
  }};
}

export const PEOPLE = [
  { who: "awang", tone: [0.86, 0.78, 0.72], cloth: [3.2, 3.9, 4.6], at: [-3.3, -5.2], face: 0.5, pose: "read", via: [[-1.4, -3.4], [0, -4]], row: [0, -7.05], name: "Imam Yusuf", lines: ["Welcome. Come in, there is room for everyone.", "Four great posts carry the roof. They were floated down the river from the forest.", "When the beduk sounds, we stand together. You may sit and watch, if you like."] },
  { who: "beras", tone: [0.72, 0.64, 0.58], cloth: [0.75, 0.9, 0.95], at: [-4.6, 9.9], face: -PI / 2, pose: "stand", via: [[-3.4, 9.2], [0, 9.2], [0, 0]], row: [-0.42, -5.15], name: "Bilal Osman", lines: ["I look after the beduk. One buffalo gave us that skin.", "On a still evening they hear it out on the ships.", "Climb the menara, but mind your head at the top."] },
  { who: "jusuh", tone: [1.05, 0.98, 0.92], cloth: [0.55, 0.8, 0.62], at: [4.7, -1], face: PI + 0.2, pose: "read", via: [[4.7, 0.4], [1.6, 0.4], [1.4, -1.5]], row: [0.42, -5.15], name: "Haji Salim", lines: ["I come early to read. It is quieter than my house.", "The lamps burn coconut oil. I trim them myself."] },
  { who: "awang", tone: [0.8, 0.74, 0.7], cloth: [1.1, 1.9, 2.8], at: [3.5, 9.7], face: 1.35, pose: "rest", via: [[3, 8.7], [0, 8.7], [0, 0]], row: [1.26, -5.15], name: "Ismail, carpenter", lines: ["There isn’t an iron nail in this roof. Knock out the pegs and you could carry it away.", "We were just talking about the rain. It always finds the one loose palm leaf."] },
  { who: "jusuh", tone: [1.02, 0.95, 0.9], cloth: [0.6, 0.55, 0.85], at: [4.75, 9.9], face: -1.5, pose: "rest", via: [[3.6, 8.7], [0, 8.7], [0, 0]], row: [-1.26, -5.15], name: "Mahmud, trader from Pasai", lines: ["We have a mosque with a roof like this at home in Pasai.", "I trade all day. Here nobody asks me the price of anything."] },
  { who: "beras", tone: [0.78, 0.7, 0.66], cloth: [0.7, 1, 1.45], at: [-5.2, 15.4], face: 0.9, pose: "sweep", via: [[-1.2, 14.6], [0, 13.6], [0, 9], [0, 0]], row: [-0.42, -3.35], name: "Pak Deris", lines: ["The tanjung tree drops its flowers, and I sweep them up. Tomorrow it drops some more.", "Wash at the pool before you go in. Mind, the stones are slippery."] },
  { who: "awang", tone: [1.05, 1, 0.96], cloth: [2.3, 2.6, 2.2], at: [-3.4, 3.3], face: 2.6, pose: "rest", via: [[-1.2, 1.8], [-0.4, 0]], row: [0.42, -3.35], name: "Tok Jenal", lines: ["My father helped to raise these posts. I carried the water.", "Sit a while. The mist will still be there when you go out."] }
];

function drum() {
  let ctx, hiss, wet;
  return (near, pan) => {
    if (!window.AudioContext || !loud() || document.hidden || near < 0.02 || navigator.userActivation?.hasBeenActive === false) return;
    if (!ctx) {
      ctx = new AudioContext();
      wet = ctx.createDynamicsCompressor();
      wet.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      hiss.getChannelData(0).forEach((_, i, a) => a[i] = Math.random() * 2 - 1);
    }
    ctx.resume();
    const t = ctx.currentTime + 0.02, side = ctx.createStereoPanner();
    side.pan.value = pan;
    side.connect(wet);
    const env = (gain, len) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain * near, t + 0.004);
      g.gain.exponentialRampToValueAtTime(1e-4, t + len);
      g.connect(side);
      return g;
    };
    for (const [a, b, len, gain] of [[104, 58, 1.7, 0.8], [167, 96, 0.8, 0.3], [262, 170, 0.3, 0.12]]) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(a, t);
      o.frequency.exponentialRampToValueAtTime(b, t + 0.16);
      o.connect(env(gain, len));
      o.start(t);
      o.stop(t + len);
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = hiss;
    f.type = "lowpass";
    f.frequency.value = 900;
    s.connect(f).connect(env(0.4, 0.07));
    s.start(t);
    s.stop(t + 0.1);
  };
}
const CAPS = [[0.62, 0.6, 0.54], [0.07, 0.065, 0.07], [0.3, 0.1, 0.07]];
function bareheaded({ meshes, mats, bone }, n) {
  const c = meshes.find((o) => o.material === mats.cloth), I = c.geometry.index.array, J = c.geometry.attributes.skinIndex, w = c.geometry.attributes.skinWeight, head = c.skeleton.bones.indexOf(bone.head), on = (v) => [0, 1, 2, 3].some((k) => J.getComponent(v, k) === head && w.getComponent(v, k) > 0.5), keep = [];
  for (let i = 0; i < I.length; i += 3) if (!on(I[i]) || !on(I[i + 1]) || !on(I[i + 2])) keep.push(I[i], I[i + 1], I[i + 2]);
  c.geometry.setIndex(keep);
  const skin = meshes.find((o) => o.material === mats.skin), P = skin.geometry.attributes.position, SJ = skin.geometry.attributes.skinIndex, top = new V3(0, -9, 0), at = new V3(), low = new V3(9, 9, 9), high = new V3(-9, -9, -9), h = skin.skeleton.bones.indexOf(bone.head);
  for (let i = 0; i < P.count; i++) if (SJ.getX(i) === h && P.getY(i) > top.y) top.fromBufferAttribute(P, i);
  for (let i = 0; i < P.count; i++) if (P.getY(i) > top.y - 0.07) {
    low.min(at.fromBufferAttribute(P, i));
    high.max(at);
  }
  const g = new THREE.LatheGeometry([[0.5, 0], [0.52, 0.03], [0.515, 0.06], [0.45, 0.086], [0.3, 0.1], [0, 0.104]].map((v) => new THREE.Vector2(...v)), 20);
  g.scale(high.x - low.x + 0.014, 1, high.z - low.z + 0.014);
  g.translate((low.x + high.x) / 2, top.y - 0.078, (low.z + high.z) / 2);
  g.applyMatrix4(skin.bindMatrix).applyMatrix4(skin.skeleton.boneInverses[h]);
  return { cap: g, color: CAPS[n % 3] };
}
const BEATS = [0, 1.5, 3, 4.5, 5.7, 6.7, 7.5, 8.15, 8.7, 9.15, 9.55, 9.9, 10.2, 11.4, 12.6];

function gear({ beam, r }) {
  const twigs = new GB();
  beam(twigs, [0, 0, 0], [0, -0.85, 0.42], 0.03, 0.03, [1.3, 1, 0.66]);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, d = 0.03 + i * 0.0035;
    beam(twigs, [0, -0.8, 0.4], [cos(a) * d, -1.12 + r() * 0.05, 0.62 + sin(a) * d * 0.7], 0.008, 0.008, [1.4, 1.1, 0.7]);
  }
  const mallet = new GB();
  beam(mallet, [0, 0, -0.12], [0, 0, 0.36], 0.03, 0.03, [1.2, 0.9, 0.6]);
  mallet.add(new THREE.SphereGeometry(0.065, 10, 8), mat4([0, 0, 0.36]), { tint: [0.9, 0.7, 0.5] });
  return { sweep: twigs, stand: mallet };
}

function pose(him, now, dt) {
  const { o, p } = him, { group, bone } = him.m;
  him.clock += dt;
  group.position.set(p.x, p.y, p.z);
  him.turn += atan2(sin(p.a - him.turn), cos(p.a - him.turn)) * min(1, dt * 6);
  if (him.s > 0 || o.pose !== "stand") group.rotation.y = him.turn;
  const moving = him.pace > 0.05, resting = him.s === 0;
  let want, rate = 5;
  if (moving) want = walking(him.gait), rate = 14;
  else if (now.state === "pray" && him.s === him.far.at(-1)) want = prayer(now.clock - him.lag), rate = 9;
  else if (!resting) want = still("stand");
  else if (o.pose === "sweep") want = sweeping(him.clock), rate = 10;
  else if (now.state === "call" && o.pose === "stand") want = drumming(him.hit ?? 1), rate = 22;
  else want = still(o.pose);
  him.set(want, dt || 1, dt ? rate : 99);
  if (!him.tool) return;
  const hand = bone.hand_r.getWorldPosition(new V3());
  group.worldToLocal(hand);
  him.tool.position.copy(hand);
  him.tool.visible = resting && (o.pose === "sweep" || now.state === "call");
  if (o.pose === "stand") him.tool.rotation.set(-0.5 - (him.hit ?? 1) * 0.9, 0.12, 0);
  else {
    const up = bone.hand_l.getWorldPosition(new V3());
    group.worldToLocal(up);
    up.sub(hand);
    him.tool.rotation.set(0.1, 0, 0);
    him.tool.quaternion.setFromUnitVectors(new V3(0, 0.9, -0.44).normalize(), up.normalize());
  }
}

function walk(h, dt, hero, folk) {
  const { p, far, pts } = h, left = h.goal - h.s;
  h.pace = 0;
  const home = h.s === 0 && h.goal === 0;
  if (h.held > 0) h.held -= dt;
  else if (left) {
    const way = Math.sign(left), [wx, wz] = [p.x, p.z], ahead = hero && abs(hero.feet - p.y) < 1 && hypot(hero.x - wx, hero.z - wz) < 0.75 && sin(p.a) * (hero.x - wx) + cos(p.a) * (hero.z - wz) > 0;
    h.wait = ahead ? (h.wait ?? 0) + dt : max(0, (h.wait ?? 0) - dt * 0.4);
    if (!ahead || h.wait > 2.5) {
      const d = min(abs(left), 1.12 * dt);
      h.s = abs(left) <= d ? h.goal : h.s + way * d;
      h.pace = d / max(dt, 1e-4);
      h.gait += d * 2 * PI / 1.12;
    }
    let i = 1;
    while (i < far.length - 1 && h.s > far[i]) i++;
    const k = (h.s - far[i - 1]) / (far[i] - far[i - 1] || 1), lx = mix(pts[i - 1][0], pts[i][0], k), lz = mix(pts[i - 1][1], pts[i][1], k);
    [p.x, p.z] = out(lx, lz);
    p.y = LV + level(lx, lz) + 0.02;
    p.a = atan2(way * (pts[i][0] - pts[i - 1][0]), way * (pts[i][1] - pts[i - 1][1])) + PI / 2;
  }
  if (h.s === h.goal) p.a = h.s ? PI * 1.5 : h.o.face + PI / 2;
  const free = !hero || hypot(hero.x - p.x, hero.z - p.z) > h.box[0] + 0.24;
  if (h.pace) h.circle = false;
  else if (free) h.circle = true;
  Object.assign(p.circle, { x: p.x, z: p.z, r: h.box[0], y0: h.circle === false ? 99 : p.y, y1: h.circle === false ? 99 : p.y + h.box[1] });
  if (home !== h.listed) {
    h.listed = home;
    const at = folk.list.indexOf(p);
    if (home && at < 0) folk.list.push(p);
    else if (!home && at >= 0) folk.list.splice(at, 1);
  }
}

export async function jemaah({ renderer, world, folk, outer, see }, b) {
  const { M } = b, now = { state: "wait", clock: 0, met: false }, tools = gear(b), boom = drum();
  const men = await Promise.all(PEOPLE.map(async (o, i) => {
    const m = await loadHero(renderer, { dir: `people/${o.who}/` });
    m.mats.skin.color.multiply(new THREE.Color(...o.tone));
    m.mats.cloth.color.setRGB(...o.cloth);
    if (o.who !== "awang") {
      const { cap, color } = bareheaded(m, i), gb = new GB();
      gb.add(cap, new THREE.Matrix4(), { tint: color });
      many(m.bone.head, gb, M.cloth).frustumCulled = false;
    }
    const set = devout(m.group, m.bone), [x, z] = out(...o.at), y = LV + level(...o.at) + 0.02, a = o.face + PI / 2;
    const pts = [o.at, ...o.via, o.row], far = [0];
    for (let k = 1; k < pts.length; k++) far.push(far[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const circle = { x, z, r: o.pose === "stand" || o.pose === "sweep" ? 0.24 : 0.32, y0: y, y1: y + (o.pose === "stand" || o.pose === "sweep" ? 1.6 : 1), person: true };
    world.circles.push(circle);
    const p = { ...folk.list[0], who: "masjid", crew: false, x, y, z, a, circle, home: { x, z }, away: new V3(0, 0, 1), flinch: 0, dodge: 0, point: 0, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, look: 0, dy: 0, dp: 0, n: 0, tall: 1.5, name: say(o.name), lines: o.lines.map(say), body: { reset() {}, pose() {} } };
    Object.defineProperty(p, "step", { get: () => null, set() {} });
    const him = { o, m, p, pts, far, s: 0, goal: 0, held: 0, gait: 0, set, clock: i * 1.7, turn: a, listed: true, lag: i ? 0.5 + i * 0.13 : 0, box: [circle.r, circle.y1 - circle.y0] };
    p.m = { ...m, move: (_, dt) => pose(him, now, dt) };
    if (tools[o.pose]) {
      him.tool = many(m.group, tools[o.pose], M.wood);
      him.tool.frustumCulled = false;
      if (o.pose === "stand") him.tool.visible = false;
    }
    m.group.position.set(x, y, z);
    m.group.rotation.y = a;
    outer.add(m.group);
    see.push(...m.see);
    return him;
  }));
  folk.list.push(...men.map((h) => h.p));

  const send = (on) => men.forEach((h, i) => {
    h.goal = on ? h.far.at(-1) : 0;
    h.held = i === 1 && on ? BEATS.at(-1) + 1.5 : (on ? 2 : 0.5) + i * 1.3;
  });
  const next = (s) => {
    now.state = s;
    now.clock = 0;
  };
  const call = (hero) => {
    const past = now.clock - 1.5, i = BEATS.findLastIndex((b) => b <= past), b = BEATS[i + 1];
    men[1].hit = b === undefined ? 1 : min(1, max(0, (b - past) / 0.22)) * ss(0, 0.3, past - (BEATS[i] ?? -9));
    if (i !== now.beat && i >= 0) {
      const [wx, wz] = out(BX, BZ), dx = wx - hero.x, dz = wz - hero.z, d = hypot(dx, dz);
      hero.heard?.push("drum");
      boom(min(0.9, 9 / (d + 7)), max(-0.8, min(0.8, (dx * cos(hero.yaw) - dz * sin(hero.yaw)) / (d + 3))));
    }
    now.beat = i;
    if (past > BEATS.at(-1) + 1 && men.every((h) => h.s === h.goal)) next("gather");
  };
  const look = new V3();
  return {
    men, now,
    step(hero, near, dt) {
      if (near || hero.mode?.quiet) quietTime(hero, now, men);
      now.met ||= near;
      if (now.met) now.clock += dt;
      if (now.state === "wait" && now.clock > (now.done ? 330 : 25)) {
        next("call");
        send(true);
      } else if (now.state === "call") call(hero);
      else if (now.state === "gather" && now.clock > 2.5) next("pray");
      else if (now.state === "pray" && now.clock > LENGTH + 2) {
        next("wait");
        now.done = true;
        now.beat = -1;
        send(false);
      }
      for (const h of men) walk(h, dt, hero, folk);
    },
    show(cam, dt) {
      const tan = Math.tan(cam.fov * PI / 360) * cam.aspect;
      for (const h of men) if (!h.listed) {
        look.set(h.p.x, h.p.y + 0.8, h.p.z).applyMatrix4(cam.matrixWorldInverse);
        h.m.group.visible = look.z < 0.8 && look.z > -30 * air.reach && abs(look.x) < -look.z * tan + 1.3;
        pose(h, now, h.m.group.visible ? dt : 0);
      }
    }
  };
}
