import * as THREE from "three";
import { devout } from "./devout.js";
import { loadHero } from "./hero.js";
import { air } from "./hours.js";
import { P } from "./profile.js";
import { CARRY, WORK, walks } from "./labour.js";
import { pause } from "./load.js";
import { AISLES, height, outside, ROADS } from "./map.js";
import { rng } from "./noise.js";
import { HOUSES } from "./plan.js";
import { reacting } from "./poses.js";
import { frame, spin } from "./rumah.js";
import { toolbox } from "./tools.js";
import { TOWN } from "./townsfolk.js";
import { say } from "./words.js";
const { abs, atan2, cos, floor, hypot, max, min, PI, sin, tan } = Math, V3 = THREE.Vector3;
const BODIES = { awang: 3, beras: 3, jusuh: 3, rempah: 3, budin: 3, steward: 2, melur: 5, dara: 4, suri: 2 }, FAR = { day: 86, sunset: 86, morning: 70 };

export async function loadRakyat({ renderer, S, world, folk }) {
  const { land } = S, group = new THREE.Group(), bodies = [], hand = new V3(), other = new V3(), eye = new V3();
  group.userData.own = true;
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  const people = TOWN.map((o, i) => {
    const h = { o, i, body: null, act: o.act ?? "walk", clock: i * 2.3, gait: 0, pace: 0, turn: 0, wait: 0, stop: 0, listed: false, goods: null }, { house, put, xz, walk, y, face = 0, spot = 0 } = o.at;
    let x = 0, z = 0, a = face, up = y;
    if (house) {
      const q = HOUSES.filter((e) => e.kind === house[0] || e.at === house[0])[house[1]], [u, v, w, t] = put ?? frame(q.kind, 7, true).spots[spot % frame(q.kind, 7, true).spots.length];
      [x, z] = spin(q, u, w);
      Object.assign(h, { home: q });
      a = q.yaw + t;
      up = v || !q.at ? q.y + v : undefined;
    } else if (walk) {
      h.road = [...ROADS, ...AISLES].find((r) => r.name === walk).line;
      h.s = o.at.from;
      h.way = o.at.to > o.at.from ? 1 : -1;
      [x, z] = h.road.spot(h.s);
    } else [x, z] = xz;
    const c = { x, z, r: 0.25, y0: 999, y1: 999, person: true };
    world.circles.push(c);
    h.turn = a;
    h.p = { ...folk.list[0], who: o.id, crew: false, x, z, y: up ?? height(x, z, true), a, circle: c, home: { x, z }, away: new V3(0, 0, 1), flinch: 0, dodge: 0, point: 0, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, quiet: 0, sore: 0, look: 0, dy: 0, dp: 0, n: i, tall: o.who === "budin" ? 1.28 : 1.5, d: 999, name: say(o.name), lines: o.lines.map(say), buys: o.buys, town: true };
    Object.defineProperty(h.p, "step", { get: () => null, set() {} });
    h.fixed = up !== undefined;
    return h;
  });
  let called = false, tools = null, hero = null;
  const bring = async () => {
    called = true;
    const { wood, cloth } = land.mats;
    tools = toolbox({ wood, cloth, brass: cloth }, S.kit, rng(404));
    for (const [who, n] of Object.entries(BODIES)) for (let i = 0; i < n; i++) {
      const woman = /melur|dara|suri/.test(who), m = await loadHero(renderer, { dir: `people/${who}/`, ...woman ? { skin: "people/skin_f", bumps: 0.25 } : {} });
      const b = { who, m, woman, set: devout(m.group, m.bone), real: reacting(m.group, m.bone), skin: m.mats.skin.color.clone(), rest: Object.values(m.bone).map((q) => [q, q.quaternion.clone(), q.position.clone()]), tools: {}, of: null };
      for (const q of Object.values(m.mats)) land.own(q);
      for (const q of m.meshes) q.castShadow = false;
      m.group.visible = false;
      group.add(m.group);
      S.thin?.base.push(...m.see);
      bodies.push(b);
      await pause();
    }
  };
  const tool = (b, k) => {
    if (!k) return null;
    if (!b.tools[k]) {
      const [g, mt, size = 1] = tools[k](), o = new THREE.InstancedMesh(g.isBufferGeometry ? g : g.build(), mt, 1);
      o.setMatrixAt(0, new THREE.Matrix4());
      o.setColorAt(0, new THREE.Color(1, 1, 1));
      o.scale.setScalar(size);
      o.frustumCulled = false;
      b.m.group.add(o);
      b.tools[k] = o;
    }
    return b.tools[k];
  };
  const pose = (h, dt) => {
    const b = h.body, { group: g, bone } = b.m, moving = h.road && h.pace > 0.05, w = h.road ? null : WORK[h.act];
    h.clock += dt;
    h.turn += atan2(sin(h.p.a - h.turn), cos(h.p.a - h.turn)) * min(1, dt * 6);
    g.position.set(h.p.x, h.p.y, h.p.z);
    g.rotation.y = h.turn;
    const name = h.road ? h.o.at.carry : w?.tool;
    if (h.road) b.set(walks(moving ? h.gait : PI / 2, moving, name), dt || 1, h.fresh || !dt ? 99 : 13);
    else if (w) b.set(w.pose(h.clock, b.woman), dt || 1, h.fresh || !dt ? 99 : w.rate ?? 12);
    else b.m.move(0, dt);
    h.fresh = false;
    for (const [k, t] of Object.entries(b.tools)) t.visible = k === name;
    const t = tool(b, name);
    if (!t) return;
    g.updateMatrixWorld(true);
    g.worldToLocal(bone.hand_r.getWorldPosition(hand));
    g.worldToLocal(bone.hand_l.getWorldPosition(other));
    const c = CARRY[name];
    if (c.over) t.position.set(-0.17, bone.neck_01.getWorldPosition(other).y - g.position.y + c.over, 0);
    else if (c.both) t.position.lerpVectors(hand, other, 0.5).add(c.both);
    else t.position.copy(c.left ? other : hand).add(c.at);
    t.rotation.set(c.tilt ? c.tilt(h.clock) : 0, 0, 0);
  };
  const leave = (h) => {
    const b = h.body;
    if (!b) return;
    h.body = b.of = null;
    b.m.group.visible = false;
    h.p.circle.y0 = h.p.circle.y1 = 999;
    unlist(h);
  };
  const unlist = (h) => {
    if (!h.listed) return;
    h.listed = false;
    const i = folk.list.indexOf(h.p);
    if (i >= 0) folk.list.splice(i, 1);
  };
  const enter = (h, b) => {
    if (b.of) leave(b.of);
    h.body = b;
    b.of = h;
    h.fresh = true;
    h.turn = h.p.a;
    for (const [q, turn, at] of b.rest) q.quaternion.copy(turn), q.position.copy(at);
    b.m.mats.skin.color.copy(b.skin).multiply(new THREE.Color(...h.o.tone));
    b.m.mats.cloth.color.setRGB(...h.o.cloth);
    h.p.body = b.real;
    h.p.m = { ...b.m, move: (_, dt) => pose(h, dt) };
    if (!h.fixed) h.p.y = sole(h.p.x, h.p.z, h.p.y);
    pose(h, 0);
  };
  const sole = (x, z, y) => {
    const f = hero.floor(x, z, y + 0.7);
    return Number.isFinite(f) && abs(f - y) < 1.6 ? f : height(x, z, true);
  };
  const stroll = (h, dt) => {
    const { p, road, o } = h, { from, to } = o.at, d = hypot(hero.x - p.x, hero.z - p.z), front = abs(hero.feet - p.y) < 1.2 && d < 1 && sin(p.a) * (hero.x - p.x) + cos(p.a) * (hero.z - p.z) > 0;
    h.pace = 0;
    if ((h.stop -= dt) > 0 || p.d < 3 && folk.busy !== true && speaking(p)) return;
    h.wait = front ? h.wait + dt : max(0, h.wait - dt * 0.4);
    if (front && h.wait < 2.5) return;
    const v = o.at.carry === "wood" ? 1.1 : 1.3, [ax, az] = road.spot(h.s), [bx, bz] = road.spot(h.s + h.way * 0.2), l = hypot(bx - ax, bz - az) || 1;
    h.s += h.way * v * dt * 0.2 / l;
    h.pace = v;
    h.gait += v * dt * 2 * PI / 1.12;
    if (h.way > 0 ? h.s > max(from, to) : h.s < min(from, to)) h.way *= -1, h.stop = 3 + (h.i % 5);
    const ux = (bx - ax) / l, uz = (bz - az) / l, side = 0.95;
    p.x = p.home.x = ax - uz * side;
    p.z = p.home.z = az + ux * side;
    p.a = atan2(ux, uz);
    const y = sole(p.x, p.z, p.y);
    p.y += (y - p.y) * min(1, dt * 12);
  };
  const speaking = (p) => p.look > 0.5 && p.d < 2.4;
  const stock = (h, hands) => {
    const { sells, shelf } = h.o, list = [];
    let k = 0;
    const count = sells.reduce((a, [, n]) => a + n, 0), row = Math.ceil(count / 2);
    for (const [kind, n, price] of sells) for (let j = 0; j < n; j++, k++) {
      const q = h.home, u = -1.02 + (k % row + 0.5) * 2.04 / row, w = 0.62 - floor(k / row) * 0.3;
      const [x, z] = shelf ? [shelf[0] + k * 0.36, shelf[2]] : spin(q, q.kind === "lapak" ? u : u * 0.8 - 1.55, q.kind === "lapak" ? w : 2.2 + w), y = shelf ? shelf[1] : q.y + (q.kind === "lapak" ? 0.8 : 1.08);
      const place = () => list.push(hands.make(kind, x, y, z, { price, seller: h.o.id, again: place }));
      place();
    }
    h.goods = list;
  };
  let tick = 0;
  const cast = (cam) => {
    const reach = (FAR[air.name] ?? 46) * P.folk, near = people.filter((h) => {
      h.p.d = hypot(h.p.x - hero.x, h.p.z - hero.z);
      if (h.body && h.p.d > reach * 1.25) leave(h);
      return h.p.d < reach;
    }).sort((a, b) => a.p.d - b.p.d);
    for (const h of near) {
      if (h.body) continue;
      const free = bodies.find((b) => b.who === h.o.who && !b.of) ?? bodies.filter((b) => b.who === h.o.who && b.of.p.d > h.p.d + 14).sort((a, b) => b.of.p.d - a.of.p.d)[0];
      if (free) enter(h, free);
    }
    const hands = hero.parts.find((o) => o.hands)?.hands;
    if (hands) for (const h of people) if (h.o.sells) {
      if (h.goods && (h.p.d > 130 || !h.goods.some((o) => hands.items.includes(o)))) {
        for (const o of h.goods) if (o.seller && o.state === "rest") o.state = "gone";
        h.goods = null;
      } else if (!h.goods && h.body && h.p.d < 60) stock(h, hands);
    }
  };
  return {
    groups: [group],
    see: [],
    rakyat: { people, bodies, bring, cast, get ready() {
      return bodies.length === Object.values(BODIES).reduce((a, b) => a + b, 0);
    } },
    update(who, cam, dt) {
      if (!hero) hero = who, hero.solids = [...hero.solids, ...people.map((h) => h.p.circle)];
      const out = outside(hero.x, hero.z);
      if (!called && (cam.position.z < -20 || abs(cam.position.x) > 40 || air.clear > 0)) bring().catch((e) => console.error(e));
      if (!bodies.length) return;
      if (out < -30 && !people.some((h) => h.body)) return;
      if ((tick -= dt) < 0 || !dt) tick = 0.4, cast(cam);
      const t = tan(cam.fov * PI / 360) * cam.aspect, sight = 40 * max(1, air.reach * 0.8);
      for (const h of people) {
        const { p, body: b } = h;
        if (!b) {
          if (h.road && dt) stroll(h, dt);
          continue;
        }
        p.d = hypot(p.x - hero.x, p.z - hero.z, p.y - hero.feet);
        if (h.road && dt) stroll(h, dt);
        const w = WORK[h.act], low = !h.road && w && !w.up, r0 = low ? 0.34 : 0.25;
        if (p.d > r0 + 0.24 || abs(hero.feet - p.y) > 1.7) Object.assign(p.circle, { x: p.x, z: p.z, r: r0, y0: p.y, y1: p.y + (low ? 0.95 : p.tall) });
        const near = p.d < 11;
        if (near && !h.listed) h.listed = true, folk.list.push(p);
        else if (!near) unlist(h);
        if (h.listed) continue;
        eye.set(p.x, p.y + 0.8, p.z).applyMatrix4(cam.matrixWorldInverse);
        b.m.group.visible = eye.z < 1 && eye.z > -sight && abs(eye.x) < -eye.z * t + 1.5;
        if (b.m.group.visible) pose(h, dt);
      }
    }
  };
}
