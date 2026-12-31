import * as THREE from "three";
import { calmest, close, fair, PORTS } from "./berths.js";
import { flow } from "./current.js";
import { newFire, quench, slow } from "./fire.js";
import { decking, gangplank } from "./decks.js";
import { dial } from "./dial.js";
import { bearing, deckY, facing, fend, heel, keelOf, lying, newShip, PACE, ride, RIGHTED, run, toLocal, toWorld, WATER } from "./float.js";
import { loadHero } from "./hero.js";
import { air } from "./hours.js";
import { shipyard, warm } from "./hulls.js";
import { height } from "./map.js";
import { pipe, LANCARAN, PENJAJAP, shape } from "./vessel.js";
import { GB, sag } from "./kit.js";
import { file } from "./load.js";
import { P } from "./profile.js";
import { reacting } from "./poses.js";
import { crewPool } from "./rowers.js";
import { catches, heading } from "./sail.js";
import { mix, ss, wrap } from "./sums.js";
import { puppet } from "./tackle.js";
import { taste } from "./taste.js";
import { wake } from "./wake.js";
import { say } from "./words.js";
const { abs, atan2, ceil, cos, hypot, max, min, PI, random, sign, sin } = Math, V3 = THREE.Vector3;
const HANDS = { hip: [0.86, -0.01, 0], turn: 0, twist: 0, tilt: 0, lean: 3, bend: 4, head: 0, look: 0, l: [0.17, 0.07, 0.08, 0, 14], r: [-0.17, 0.07, -0.04, 0, -14], Lh: [0.6, 0, 0.7, 0, -1, 0, 0.9], Rh: [-0.6, 0, 0.7, 0, -1, 0, 0.9], Le: [0.6, -0.7, -0.4], Re: [-0.6, -0.7, -0.4] };
export const HOME = { x: PORTS[0].berth.x, z: PORTS[0].berth.z, hd: PI };
const CREW = [
  { id: "mudi", who: "steward", face: 0, tone: [0.82, 0.75, 0.69], cloth: [0.55, 0.42, 0.34], name: "Pak Sudin, helmsman", lines: ["She pulls to the left when she’s hungry. Like my wife.", "Wind at the side, that’s where she runs. Point her into it and she sulks.", "Two rudders. One to steer, one for when I’m wrong."] },
  { id: "batu", who: "beras", face: 0.5, tone: [0.76, 0.68, 0.61], cloth: [0.4, 0.5, 0.62], name: "Lajis, bow lookout", lines: ["Green water, good. Brown water, shout. That’s the whole job.", "The robbers come in small boats, low and quick. Watch the islands.", "I can smell a sandbank. It smells like Pak Sudin’s singing."] },
  { id: "layar", who: "rempah", face: -1.2, tone: [0.86, 0.78, 0.71], cloth: [0.56, 0.34, 0.3], name: "Meor, sail hand", lines: ["These sails are woven, not sewn. My mother’s village makes them.", "When the mat drums, the wind is ahead of us. Turn her a little.", "Don’t stand under the boom. Ask me how I know."] }
];

export async function loadKapal({ renderer, S, world, folk }) {
  const b = newShip({ ...HOME, port: "upeh" }), CLOTH = [[0.72, 0.6, 0.48], [0.5, 0.56, 0.62], [0.78, 0.44, 0.34], [0.6, 0.6, 0.44], [0.88, 0.8, 0.66], [0.42, 0.44, 0.5], [0.66, 0.5, 0.56]], TONE = [[0.9, 0.82, 0.75], [0.78, 0.7, 0.63], [0.98, 0.91, 0.84], [0.72, 0.64, 0.57]];
  const rest = JSON.parse(new TextDecoder().decode(await file("hero/pose.json")));
  const group = new THREE.Group(), root = new THREE.Matrix4();
  group.userData.own = true;
  const plank = gangplank(world, group), shore = new V3(), rail = new V3();
  const rigs = Object.fromEntries([LANCARAN, PENJAJAP].map((k) => {
    const f = shape(k), deck = decking(world, k, f), [z, x] = k.stow, pile = deck.fence(x - 0.26, z - 0.25, x - 0.26, z + 2.95, -1000, 0.5, { low: f.deck(z + 1.3) });
    deck.join();
    return [k.name, { k, f, keel: keelOf(k, f), deck, pile, foam: wake(S, { wide: k.B * 0.61, life: 15, from: k.L * 0.4 }), HELM: k.helm, GZ: (k.gap[0] + k.gap[1]) / 2, hull: null }];
  }));
  let { k, f, keel, deck, pile, foam, HELM, GZ } = rigs.lancaran;
  let h = null, self = null, hull = null, yard = null, pool = null, called = false, ready = false, clock = 0, phase = 0, rowing = 0, w = 0, solids = [], look = 0, wind = { to: 0, force: 0.8 }, slide = null, eye = 0, bumped = -9, warned = -99, shoal = -99, spray = 0, flapped = 0, creak = 3, told = 0, stopping = false, quick = { ...PACE, nimble: 1, haul: 1 }, ropes = null, tied = 0, struck = -9, jolt = 0, was = false, greeted = -999, wrong = -99, ahead = 0, fallen = null;
  const hear = (n) => h.heard?.push(n), part = (n) => h.parts.find((p) => p[n]);
  const men = CREW.map((o) => {
    const circle = { x: 0, z: 0, r: 0.24, y0: -1000, y1: -1000, person: true, mine: true };
    world.circles.push(circle);
    return { o, m: null, p: null, circle };
  });
  const call = (id, line, seconds = 3.2) => {
    const p = men.find((m) => m.o.id === id)?.p;
    if (p) folk.hail(p.name, say(line), seconds, p);
  };

  const gate = (b, s, out = new V3()) => {
    const [x, z] = toWorld(b, s * (f.half(GZ) - 0.12), GZ);
    return out.set(x, deckY(b, f, s * (f.half(GZ) - 0.12), GZ) + 0.03, z);
  };
  const settle = () => {
    deck.settle(b, !h || hypot(h.x - b.x, h.z - b.z) < 90);
    if (tied) plank.lay(shore, gate(b, tied, rail), yard.M.wood);
  };
  settle();

  const moor = (port) => {
    b.port = port?.id ?? null;
    ropes?.removeFromParent();
    ropes = null;
    tied = 0;
    plank.lift();
    if (!port || !yard) return;
    const side = b.x > port.x ? 1 : -1, s = Math.cos(b.hd) < 0 ? -side : side, line = new GB();
    tied = s;
    shore.set(port.x + side * 1.03, 0.05, gate(b, s, rail).z);
    for (const [z, dz] of [[f.H * 0.8, 3.2], [-f.H * 0.72, -2.6], [f.H * 0.55, -4], [-f.H * 0.5, 4]]) {
      const [x, q] = toWorld(b, s * (f.half(z) - 0.02), z), to = max(port.z0 + 8, min(port.z1 - 0.8, port.z0 + 1 + Math.round((q + (Math.cos(b.hd) < 0 ? dz : -dz) - port.z0 - 1) / 6.8) * 6.8));
      pipe(line, sag([x, WATER + f.rail(z), q], [port.x + side * 0.95, 0.5, to], 0.22, 8), 0.022, 5, [0.44, 0.35, 0.23]);
    }
    const one = (g, m) => {
      const o = new THREE.InstancedMesh(g.build(), m, 1);
      o.setMatrixAt(0, new THREE.Matrix4());
      o.setColorAt(0, new THREE.Color(1, 1, 1));
      Object.assign(o, { castShadow: true, receiveShadow: true, frustumCulled: false });
      group.add(o);
      return o;
    };
    ropes = one(line, yard.M.line);
  };

  const raise = () => {
    const rig = rigs[k.name];
    if (!rig.hull) {
      rig.hull = yard.make(k);
      group.add(rig.hull.group);
      S.hideInDeck.push(rig.hull.group);
      S.hideInWater.push(...rig.hull.small);
      part("towns")?.towns.hang(...rig.hull.lamps);
    }
    ({ hull } = rig);
  };
  const swap = (name) => {
    if (!rigs[name] || name === k.name) return;
    deck.settle(b, false);
    pile.top = -1000;
    foam.o.visible = false;
    if (hull) {
      hull.group.visible = false;
      for (const l of hull.lamps) l.p.y = -99;
    }
    ({ k, f, keel, deck, pile, foam, HELM, GZ } = rigs[name]);
    if (yard) raise();
    b.tip = 0;
    moor(PORTS.find((p) => p.id === b.port));
    settle();
    api.fitted?.();
    if (h?.mode === helm) seated();
  };
  const bring = async () => {
    called = true;
    yard = shipyard(S);
    raise();
    hull.group.visible = false;
    await warm(renderer, S.scene, hull.group);
    pool = await crewPool(renderer);
    await warm(renderer, S.scene, pool.group);
    group.add(pool.group);
    S.thin?.base.push(pool.group);
    S.hideInDeck.push(pool.group);
    S.hideInWater.push(pool.group);
    if (b.port) moor(PORTS.find((p) => p.id === b.port));
    ready = true;
    api.fitted?.();
    for (const m of men) {
      const { o } = m, q = await loadHero(renderer, { dir: `people/${o.who}/` });
      q.mats.cloth.color.setRGB(...o.cloth);
      q.mats.skin.color.multiply(new THREE.Color(...o.tone));
      for (const e of q.meshes) e.castShadow = false;
      group.add(q.group);
      S.thin?.base.push(...q.see);
      m.m = q;
      m.p = { ...folk.list[0], who: "awak", crew: false, m: q, x: b.x, y: 0, z: b.z, a: 0, circle: m.circle, home: { x: b.x, z: b.z }, body: reacting(q.group, q.bone), name: say(o.name), lines: o.lines.map((t) => say(t)), step: null, n: 0, tall: 1.5, flinch: 0, dodge: 0, point: 0, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, quiet: 0, sore: 0, look: 0, dy: 0, dp: 0, d: 999, away: new V3(0, 0, 1), gone: true };
      Object.defineProperty(m.p, "step", { get: () => null, set() {} });
      folk.list.push(m.p);
    }
  };

  const near = () => {
    solids = [...world.circles, ...world.boxes].filter((s) => !s.mine && !s.person && !s.off && s.y1 > WATER - 0.8 && s.y0 < WATER + 1.6 && hypot(s.x - b.x, s.z - b.z) < k.L * 0.62 + 4 + (s.r ?? hypot(s.hx, s.hz)));
  };
  const nudge = () => {
    const o = part("boat")?.boat;
    if (!o) return;
    const [u, v] = toLocal(b, o.x, o.z), room = f.half(max(-f.H, min(f.H, v))) + 1.1;
    if (abs(v) > f.H + 1 || abs(u) > room || h.mode?.name === "row") return;
    [o.x, o.z] = toWorld(b, (sign(u) || 1) * room, v);
  };
  const bump = (force, ground) => {
    if (clock - bumped < 1.4) return;
    bumped = clock;
    hear(ground ? "scrape" : "crack");
    b.rolling += (random() - 0.5) * 0.3 * force;
    jolt = max(jolt, 0.35 * force);
    if (force > 0.45) api.hurt(force * (ground ? 0.03 : 0.06));
    call(ground ? "batu" : "mudi", ground ? ["Sand! Sand! Back her off!", "We’re touching the bottom!"][told++ % 2] : ["That was not my fault!", "Mind the wood!"][told++ % 2]);
  };
  const go = (input, dt) => {
    if (dt <= 0) return;
    const was = { x: b.x, z: b.z, hd: b.hd, speed: b.speed };
    const [dx, dz] = run(b, input, dt, wind, { ...quick, sail: quick.sail * slow(api.blaze) });
    const tip = heel(b, input.turn, b.spin, dt, wind, { load: api.load01, harm: max(1 - api.health, api.blaze.heat, api.blaze.char), swing: k.swing });
    if (tip === "warn") call("mudi", "She’s going over! Straighten the helm, or lower the sails!", 3.2), hear("timber");
    if (tip === "over") capsize();
    const [cx, cz] = flow(b.x, b.z);
    b.x += dx + cx * dt;
    b.z += dz + cz * dt;
    if ((look -= dt) < 0) look = 0.25, near();
    const r = fend(b, keel, [...solids, ...api.others()]), v = ((b.x - was.x) * -sin(b.hd) + (b.z - was.z) * -cos(b.hd)) / dt + cx * sin(b.hd) + cz * cos(b.hd);
    if (r.hit > 0.004 || r.ground > 0.012) {
      if (abs(v) < abs(b.speed)) b.speed = sign(b.speed) * max(0, abs(v)) * (r.ground > 0.012 ? 0.93 : 0.97);
      if (abs(was.speed) > 1.6) bump(min(1, abs(was.speed) / 7), r.ground > r.hit);
    }
    if (r.edge && clock - warned > 30 && clock - shoal > 4) warned = clock, call("mudi", "Past here is the open strait, days of it. Turn her round.", 4);
    if (r.edge) b.speed *= 0.97;
    nudge();
  };
  const capsize = () => {
    fallen = { t: 0, side: b.lean };
    b.tip = 0;
    b.up = false;
    hear("splash");
    hear("smash");
    jolt = max(jolt, 0.6);
    api.health = max(min(api.health, 0.3), api.health - 0.12);
    quench(api.blaze);
    api.spill?.();
    h.tell?.("She’s on her side! The crew will pull her upright.", 5);
  };
  const right = (dt) => {
    const t = fallen.t += dt;
    b.up = false;
    b.sail = max(0, b.sail - dt);
    b.speed *= Math.exp(-dt * 1.4);
    b.spin *= Math.exp(-dt * 2);
    b.list = fallen.side * lying(t);
    b.sunk = 0.5 * lying(t);
    if (random() < dt * 9 && b.roll * fallen.side > 0.5) {
      const [x, z] = toWorld(b, fallen.side * -2, (random() - 0.5) * k.L * 0.8);
      S.dust?.puff(x, WATER + 0.1, z, 3, { kind: "column", size: 0.6, up: 1.8, wide: 3 });
    }
    if (t < RIGHTED) return;
    fallen = null;
    b.list = b.sunk = 0;
    call("mudi", "She’s up! Slower into the turns, and lighter.", 3.4);
  };
  const rolled = () => fallen ? min(1, abs(b.roll) / 1.1) : 0;
  const perch = (u, v) => {
    const s = rolled(), y = deckY(b, f, u, v);
    if (!s) return [...toWorld(b, u, v), y];
    const x = sign(b.roll) * f.half(v), up = f.deck(v) * 0.4, c = cos(b.roll), n = sin(b.roll), [px, pz] = toWorld(b, mix(u, x * c - up * n, s), v);
    return [px, pz, mix(y, WATER + b.y + x * n + up * c, s)];
  };
  const warn = () => {
    if (b.speed < 3 || clock - shoal < 14) return;
    const a = heading(b.hd), t = 9 + b.speed * 3.4;
    for (const d of [f.H + 6, f.H + 14, f.H + t]) for (const o of [0, -0.12, 0.12]) {
      const x = b.x + sin(a + o) * d, z = b.z + cos(a + o) * d;
      if (WATER - height(x, z, false) > 1.35) continue;
      shoal = clock;
      return call("batu", ["Shallow water ahead!", "Land ahead! Turn, turn!"][told++ % 2], 2.6);
    }
  };

  const drift = (dt) => {
    const g = slide, t = g.t = min(1, g.t + dt / g.long), e = t * t * (3 - 2 * t), bend = sin(t * PI), was = { x: b.x, z: b.z };
    Object.assign(b, { x: mix(g.from.x, g.to.x, e) + g.out * bend, z: mix(g.from.z, g.to.z, e), hd: wrap(g.from.hd + wrap(g.to.hd - g.from.hd) * e), spin: 0, slip: 0 });
    b.speed = dt > 0 ? min(4, hypot(b.x - was.x, b.z - was.z) / dt) : 0;
    b.sail = max(0, b.sail - dt / 2);
    rowing = t < 0.75 ? 0.8 : 0;
    if (t < 1) return;
    slide = null;
    b.speed = 0;
    g.end();
  };
  const helm = {
    name: "helm",
    get steady() {
      return !api.armed;
    },
    fire: () => api.fire?.(),
    get loaded() {
      return api.loaded;
    },
    step(_, input, dt) {
      let turn = max(-1, min(1, input.x)), push = abs(input.z) > 0.15 ? max(-1, min(1, input.z)) : 0;
      if (input.up) api.fire?.();
      if (fallen) turn = push = 0;
      if (api.trading) turn = push = 0, b.up = false, b.speed *= Math.exp(-dt * 0.6);
      if (slide) drift(dt);
      else {
        if (stopping) turn = push = 0, b.up = false, b.speed *= Math.exp(-dt * 0.75), b.spin *= Math.exp(-dt);
        else if (b.port && (push || b.up)) cast();
        if (!b.port) go({ turn, go: push }, dt);
        rowing = abs(push) > 0.1 ? abs(push) : abs(turn) > 0.3 && abs(b.speed) < 1.5 && !b.port ? 0.6 : 0;
        if (stopping && abs(b.speed) < 0.35) stop();
      }
      if (abs(turn) > 0.3 || push) h.tried.steer += dt;
      if (b.drive > 0.7 && b.sail > 0.8) h.tried.wind += dt;
      seated();
      return 0;
    },
    pose(_, dt) {
      const g = h.hero.group;
      self.release();
      h.hero.move(0, dt);
      root.compose(g.position.set(b.x, WATER + b.y, b.z), g.quaternion.setFromEuler(new THREE.Euler(b.pitch, b.hd + PI, b.roll, "YXZ")), new V3(1, 1, 1));
      g.position.set(HELM[0], f.floorAt(...HELM), HELM[1]).applyMatrix4(root);
      if (fallen) {
        const [x, z, y] = perch(...HELM);
        g.position.set(x, y, z);
      }
      g.rotation.set(b.pitch * 0.5, b.hd + PI, b.roll * 0.35 * (1 - rolled()));
      h.turned = h.heading;
      w = min(1, w + dt * 2.5);
      g.updateMatrixWorld(true);
      const s = b.helm, sway = 0.012 * sin(clock * 1.3);
      self.lay({ ...HANDS, twist: s * 9, lean: 3 - b.pitch * 40, tilt: -b.roll * 22, L: [0.6 - 0.05 * abs(s), 0.99 + sway, 0.27 - s * 0.24], R: [-0.6 + 0.05 * abs(s), 0.99 - sway, 0.27 + s * 0.24] }, w * w * (3 - 2 * w) * (1 - rolled()));
    }
  };
  const seated = () => {
    const [x, z] = toWorld(b, ...HELM);
    Object.assign(h, { x, z, feet: deckY(b, f, ...HELM), heading: facing(b), turned: facing(b) });
  };
  const take = (hero = h) => {
    h = hero;
    self ??= puppet(h.hero, rest.bones);
    h.moves = [];
    h.input = null;
    h.offer = null;
    h.mode = helm;
    w = 0;
    eye = 0;
    stopping = false;
    b.anchored = false;
    h.tried.helm = (h.tried.helm ?? 0) + 1;
    seated();
  };
  const stop = () => {
    stopping = false;
    Object.assign(b, { speed: 0, spin: 0, slip: 0, anchored: true });
    free();
  };
  const free = () => {
    self?.release();
    if (h.mode === helm) h.mode = null;
    const [x, z] = toWorld(b, HELM[0], HELM[1] - 0.25);
    Object.assign(h, { x, z, feet: deckY(b, f, HELM[0], HELM[1] - 0.25), heading: facing(b), turned: facing(b) });
    h.safe = h.here();
    h.drop();
    settle();
  };
  const anchor = () => {
    stopping = true;
    b.up = false;
    hear("anchor");
    call("batu", "Anchor’s away!", 2.2);
  };
  const ease = (to, long, out, end) => {
    slide = { t: 0, from: { x: b.x, z: b.z, hd: b.hd, speed: b.speed }, to, long, out, end };
    stopping = b.up = false;
  };
  const berth = (port) => {
    const to = { x: port.berth.x, z: port.berth.z, hd: calmest(b.hd) }, d = hypot(to.x - b.x, to.z - b.z);
    call("mudi", "Easy, easy. Ropes ready!", 2.6);
    ease(to, max(3, min(8, d / 2.4 + abs(wrap(to.hd - b.hd)) * 1.4)), port.side * min(3, d * 0.12), () => {
      Object.assign(b, { ...to, speed: 0, spin: 0, slip: 0, anchored: true });
      moor(port);
      hear("knock");
      free();
      h.arrive?.(say("%1 harbour").replace("%1", say(port.name)), 3);
      api.landed?.(port);
    });
  };
  const fetch = (port) => {
    moor(null);
    Object.assign(b, { x: port.berth.x + port.side * 14, z: port.berth.z + 78, hd: 0, speed: 0, up: false, sail: 0, sunk: 0 });
    ease({ ...port.berth, hd: 0 }, 17, 0, () => {
      Object.assign(b, { ...port.berth, hd: 0, anchored: true });
      moor(port);
      hear("knock");
    });
    slide.port = port;
  };
  const cast = () => {
    const port = PORTS.find((p) => p.id === b.port), up = b.up;
    moor(null);
    call("mudi", "Cast off! Push her out!", 2.4);
    ease({ x: b.x + port.side * 5.4, z: b.z, hd: b.hd }, 3, 0, () => b.up = up);
  };

  const film = (cam, dt) => {
    eye = min(1, eye + dt / 1.5);
    if (api.trading?.x) h.yaw += wrap(atan2(b.x - api.trading.x, b.z - api.trading.z) - h.yaw) * min(1, dt * 3);
    const e = ss(0, 1, eye), pitch = h.pitch - 0.2, fast = min(1, abs(b.speed) / 9), side = abs(sin(h.yaw - b.hd)), d = (mix(23, 19, side) + 4 * fast) * (0.35 + 0.65 * k.L / 22) + (cam.aspect < 1 ? 10 : 0), cx = -sin(h.yaw) * cos(pitch), cy = sin(pitch), cz = -cos(h.yaw) * cos(pitch);
    if (h.looked > 3 && abs(b.speed) > 1 && !api.aiming) h.yaw += max(-0.5, min(0.5, wrap(b.hd - h.yaw))) * dt * min(1, (h.looked - 3) / 2);
    const x = b.x - cx * d, y0 = WATER + 5.6 - cy * d, z = b.z - cz * d, land = max(WATER + 1.1, height(x, z, false) + 1.4), y = max(land, y0), aside = api.trading && cam.aspect > 1 ? d * 0.24 : 0, at = new V3(b.x - sin(b.hd) * 1.5 + cos(h.yaw) * aside, WATER + 4.4 + b.y * 0.5, b.z - cos(b.hd) * 1.5 - sin(h.yaw) * aside), from = cam.position.clone(), q = cam.quaternion.clone(), shake = () => taste.shake !== 0 ? (random() - 0.5) * jolt : 0;
    cam.position.set(x + shake(), y + shake(), z + shake());
    jolt *= Math.exp(-dt * 6);
    cam.lookAt(at);
    if (e < 1) cam.position.lerpVectors(from, cam.position, e), cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), e);
    cam.updateMatrixWorld();
    h.me.body.visible = true;
  };
  const base = new THREE.Matrix4(), origin = new V3(), shift = new THREE.Matrix4();
  let fresh = false, turned = 0, trim = 0, due = 0;
  const shades = (dt) => {
    const { sun } = S, m = sun.shadow.matrix, sail = hull.sails[0].trim + b.sail * 3;
    if (!air.clear) return fresh = false;
    if (fresh) base.copy(m), fresh = false;
    if (sun.shadow.needsUpdate || sun.due) return origin.set(b.x, b.y, b.z), turned = b.hd, trim = sail, fresh = true;
    const near = solids.length > 0 && hypot(b.x - origin.x, b.z - origin.z) > 0.4;
    if ((due -= dt) < 0 && (near || abs(wrap(b.hd - turned)) > 0.03 || abs(sail - trim) > 0.05)) sun.due = true, due = 0.12;
    if (!solids.length && (b.speed || b.slip || slide)) m.copy(base).multiply(shift.makeTranslation(origin.x - b.x, origin.y - b.y, origin.z - b.z));
  };

  const spot = (hero, x, z) => {
    const [u, v] = toLocal(b, hero.x, hero.z);
    return hypot(u - x, v - z);
  };
  const aboard = () => {
    const [u, v] = toLocal(b, h.x, h.z);
    return f.floorAt(u, v) !== -Infinity && abs(h.feet - deckY(b, f, u, v)) < 1.4;
  };
  const update = (hero, cam, dt) => {
    if (!h) h = hero, self = puppet(h.hero, rest.bones);
    clock += dt;
    const far = hypot(cam.position.x - b.x, cam.position.z - b.z);
    if (!called && (clock > 12 || far < 420 && (cam.position.z < -20 || air.clear > 0) || h.mode === helm)) bring().catch((e) => (console.error(e), called = false));
    wind = part("sail")?.sail.wind ?? wind;
    h.wash = 0;
    if (fallen && dt > 0) right(dt);
    if (slide && h.mode !== helm) dt > 0 && drift(dt);
    else if (dt > 0 && h.mode !== helm && !b.port && (abs(b.speed) > 0.01 || b.sail > 0)) b.up = false, go({ turn: 0, go: 0 }, dt), b.speed *= Math.exp(-dt * 0.8);
    if (b.port || h.mode !== helm) b.tip = max(0, (b.tip ?? 0) - dt);
    if (dt > 0) b.list = fallen ? b.list : 0.32 * (b.tip ?? 0) * (b.lean ?? 1);
    if (dt > 0 && far < 500) ride(b, k, dt, b.port ? null : wind);
    settle();
    if (!hull) return;
    yard.step();
    rowing = h.mode === helm || slide ? rowing : 0;
    phase += dt * 0.46 * (hull.pow > 0.2 ? 1 : 0.3) * (b.speed < -0.2 ? -1 : 1);
    const d = hull.place(b, wind, clock, dt, { rowing, phase, cam, tatter: api.blaze.char });
    foam.step(b.x, b.z, b.hd, hull.group.visible ? b.speed * 0.9 : 0, dt);
    if (!ready) return;
    pool.detail(d < 13 && h.mode !== helm);
    pool.begin();
    api.crowd?.(pool);
    if (hull.group.visible && d < 170 * P.far && rolled() < 0.6) hull.pegs.forEach(({ s, seat: at }, i) => pool.add(i, api.cheering > 0 ? "cheer" : hull.pow > 0.35 ? "row" : "rest", hull.group.matrixWorld, at, PI, CLOTH[i % CLOTH.length], TONE[i % TONE.length]));
    pool.end(phase, clock);
    const here = hypot(h.x - b.x, h.z - b.z) < 46, on = here && (h.mode === helm || !h.mode && aboard());
    for (const { o, m, p, circle } of men) {
      if (!p) continue;
      p.gone = !here;
      circle.y0 = circle.y1 = -1000;
      if (!here) continue;
      const [u, v] = o.id === "mudi" && (h.mode === helm || spot(h, ...HELM) < 0.9) ? k.posts.mudi[1] : k.posts[o.id][0], [x, z, y] = perch(u, v);
      Object.assign(p, { x, y, z, a: facing(b) + o.face });
      Object.assign(p.home, { x, z });
      Object.assign(circle, { x, z, y0: y, y1: y + 1.5 });
      m.group.position.set(x, y, z);
      if (abs(b.spin) > 0.005) m.group.rotation.y += b.spin * dt;
    }
    if (h.mode === helm) {
      film(cam, dt);
      if (dt > 0) shades(dt), sea(dt), warn();
      const off = wrap(wind.to - heading(b.hd)), pull = catches(off) * wind.force;
      h.sailing = b.sail > 0.3 && !stopping ? pull : 0;
      dial({ off, pull, trim: hull.sails[0].trim, sail: b.sail, hull: api.health, guns: api.guns?.(), marks: api.marks?.(), pot: api.reward?.() ?? 0 });
      return offers();
    }
    if (on !== was && (was = on) && clock - greeted > 200) greeted = clock, h.arrive?.(k.title, 3), call("batu", "Captain aboard!", 2.4);
    if (h.mode || h.action) return;
    if (spot(h, ...HELM) < 1.25 && aboard() && !api.busy?.()) {
      h.offer = { text: say(b.port ? "Take the helm and cast off" : "Take the helm"), label: "Take the helm", first: true, go: () => take() };
      api.atHelm?.();
    }
  };
  const offers = () => {
    h.acts = [];
    if (slide || stopping || fallen || api.trading) return;
    const near = close(b), slow = abs(b.speed) < 5.5, port = near && fair(b, near) ? near : null;
    if (near && !port && slow && clock - wrong > 25) wrong = clock, call("mudi", "Other side of the jetty, Captain. That’s where we tie up.", 3.4);
    if (b.port) h.offer = { text: say("Let go of the helm"), label: "Leave the helm", first: true, go: free };
    else if (port && slow) h.offer = { text: say(api.reward?.() ? "Moor at %1 and collect %2 pitis" : "Moor at %1").replace("%1", say(port.name)).replace("%2", api.reward?.()), label: "Moor", first: true, go: () => berth(port) };
    else if (!api.offer?.()) h.offer = { text: say("Drop the anchor"), label: "Anchor", go: anchor };
    h.acts.push({ label: b.up ? "Lower the sails" : "Raise the sails", key: "F", go() {
      b.up = !b.up;
      h.tried.sail = (h.tried.sail ?? 0) + 1;
      hear("haul");
      call("layar", b.up ? "Haul away!" : "Roll them down!", 1.8);
    } });
    api.acts?.(h.acts);
  };
  const sea = (dt) => {
    const v = abs(b.speed), a = heading(b.hd);
    if ((spray -= dt) < 0 && v > 3.4) {
      spray = 0.09;
      for (const s of [-1, 1]) {
        const [x, z] = toWorld(b, s * 0.55, f.H * 0.8);
        S.dust?.puff(x, WATER + 0.1, z, ceil((v - 2.6) * 0.5), { wet: 1, up: 0.7 + v * 0.16, size: 0.32 + v * 0.03, vx: sin(a) * v * 0.45 + cos(a) * s * -1.4, vz: cos(a) * v * 0.45 - sin(a) * s * -1.4 });
      }
    }
    if (rowing > 0.3 && hull.pow > 0.4) {
      if (phase % 1 < 0.08 && clock - struck > 0.8) {
        struck = clock;
        hear("oars");
        for (const { s, pin } of hull.pegs) if (random() < 0.5) {
          const [x, z] = toWorld(b, s * (abs(pin.x) + 3.3), pin.z + 0.8);
          S.dust?.puff(x, WATER + 0.05, z, 2, { wet: 1, up: 0.9, size: 0.2 });
        }
      }
    }
    if (b.sail > 0.4 && b.drive < 0.14) {
      if ((flapped -= dt) < 0) flapped = 0.5 + random() * 0.4, hear("luff");
      if ((ahead += dt) > 5) ahead = -45, call("layar", "The wind is in our faces! Turn her until the sails fill, or call the oars.", 4);
    } else ahead = min(ahead + dt, 0);
    if ((creak -= dt * (0.5 + abs(b.rolling) * 6 + v * 0.05)) < 0) creak = 2 + random() * 3, hear("timber");
    h.rush = min(0.4, v / 26);
    h.wash = min(1, v / 10);
  };

  const api = {
    b, swap, get k() {
      return k;
    }, get f() {
      return f;
    }, get keel() {
      return keel;
    }, get GZ() {
      return GZ;
    }, take, free, moor, fetch, ease, gate, shake: (n) => jolt = max(jolt, n), trading: false, stow(list) {
      const high = hull?.stow(list) ?? 0;
      pile.top = high ? pile.low + high : -1000;
    }, toWorld: (x, z) => toWorld(b, x, z), men, call, hurt() {}, others: () => [], armed: false, aiming: false, cheering: 0, health: 1, load01: 0, blaze: newFire(), quick, hear, get wind() {
      return wind;
    }, get hull() {
      return hull;
    }, get yard() {
      return yard;
    }, get pool() {
      return pool;
    }, get ready() {
      return ready;
    }, get sailing() {
      return h?.mode === helm;
    }, get fallen() {
      return fallen;
    }, get docking() {
      return !!slide;
    }, bring, aboard, seen: (x, z) => bearing(b, x, z)
  };
  return {
    groups: [group],
    see: [],
    kapal: api,
    keep: () => ({ kapal: { ship: k.name, x: +b.x.toFixed(2), z: +b.z.toFixed(2), hd: +b.hd.toFixed(3), port: b.port ?? slide?.port?.id ?? null, at: h?.mode === helm } }),
    recall({ kapal: s }) {
      if (!s || ![s.x, s.z, s.hd].every(Number.isFinite)) return;
      swap(s.ship ?? "lancaran");
      Object.assign(b, { x: s.x, z: s.z, hd: s.hd, speed: 0, up: false, sail: 0 });
      fend(b, keel, []);
      const port = PORTS.find((p) => p.id === s.port);
      if (port) Object.assign(b, port.berth, { hd: calmest(s.hd) });
      moor(port ?? null);
      settle();
      if (s.at) take(h);
    },
    update
  };
}
