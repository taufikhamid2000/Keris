import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sense } from "../../src/guards.js";
import { loadHero } from "./hero.js";
import { file, picture } from "./load.js";
import { patch } from "./shading.js";
import { WATER } from "./swim.js";
import { air } from "./hours.js";
const { sin, cos, min, max, abs, hypot, atan2, round, ceil, PI } = Math, V3 = THREE.Vector3, Q = () => new THREE.Quaternion();
const CELL = 0.25, RISE = 0.5, SPEED = { patrol: 1.25, warn: 3.4, alert: 3.95, search: 1.9 };
const key = (i, j) => (i + 2048) * 4096 + j + 2048, wrap = (a) => atan2(sin(a), cos(a)), ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const uniform = picture("people/guard/cloth_color.webp", false);
uniform.colorSpace = THREE.SRGBColorSpace;

export const BEATS = [
  { at: [[0, -1], [0.1, -8], [0, -16]], court: [[-7.5, -112], [-9, -123], [-9, -131]], spear: true, skin: [0.95, 0.88, 0.82] },
  { at: [[0, -20], [0, -27], [-1.4, -32], [-4.6, -37]], court: [[-13.5, -88], [-14.5, -102], [-20, -114]], spear: true, skin: [0.8, 0.72, 0.66] },
  { at: [[-6.6, -43], [-7.2, -49], [-10, -53], [-14, -54.5]], spear: true, skin: [1, 0.94, 0.88] },
  { at: [[-3.6, -35.5], [-10, -34], [-17, -32.5]], spear: false, skin: [0.72, 0.64, 0.58] }
];
const EXITS = [[0, -21], [-10.6, -59.5], [-10.6, -82], [-7, -46]];

function paths(hero, own) {
  const me = Object.create(hero, { tops: { value: hero.tops.filter((s) => s.r == null && min(s.hx, s.hz) > 0.7) }, solids: { value: hero.solids.filter((s) => !own.has(s) && !s.mover) } }), eyes = Object.create(hero, { solids: { value: hero.solids.filter((s) => !s.person && s.y1 - s.y0 > 0.7) } });
  const known = new Map(), tiles = new Map();
  const near = (x, z) => {
    const i = Math.floor(x / 4), j = Math.floor(z / 4), k = key(i, j);
    if (!tiles.has(k)) {
      const in4 = (s) => {
        const r = 0.5 + (s.x0 == null ? s.r ?? hypot(s.hx, s.hz) : 0), x0 = s.x0 ?? s.x, x1 = s.x1 ?? s.x, z0 = s.z0 ?? s.z, z1 = s.z1 ?? s.z;
        return x1 + r > i * 4 && x0 - r < i * 4 + 4 && z1 + r > j * 4 && z0 - r < j * 4 + 4;
      };
      tiles.set(k, Object.create(me, { solids: { value: me.solids.filter(in4) }, tops: { value: me.tops.filter(in4) }, w: { value: { floors: me.w.floors.filter(in4), roofs: me.w.roofs.filter(in4) } } }));
    }
    return tiles.get(k);
  };
  const level = (x, z, y) => near(x, z).floor(x, z, y + RISE - 0.18);
  const stand = (x, z, y) => {
    const k = key(round(x / CELL), round(z / CELL)) + 1e8 * (round(y * 4) + 12);
    let h = known.get(k);
    if (h === undefined) {
      if (hero.w.sanctuary?.some((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)) return null;
      const cx = round(x / CELL) * CELL, cz = round(z / CELL) * CELL, f = level(cx, cz, y);
      known.set(k, h = f > WATER + 0.05 && [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]].every(([u, v]) => abs(level(cx + u, cz + v, f) - f) <= RISE) && !near(cx, cz).w.floors.some((s) => {
        const h = cx > s.x0 && cx < s.x1 && cz > s.z0 && cz < s.z1 ? s.at ? s.at(cx, cz) : s.y : -Infinity;
        return h > f + RISE && h < f + 1.7;
      }) && !near(cx, cz).hits(cx, cz, f) ? f : null);
    }
    return h !== null && abs(h - y) <= RISE ? h : null;
  };
  const straight = (a, b, y) => {
    const d = hypot(b.x - a.x, b.z - a.z), n = ceil(d / 0.12);
    for (let i = 1; i <= n; i++) if ((y = stand(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, y)) === null) return false;
    return true;
  };
  const route = (a, b, left = 6000) => {
    const start = { i: round(a.x / CELL), j: round(a.z / CELL), y: a.y, g: 0, from: null }, gi = b.x / CELL, gj = b.z / CELL, far = (n) => hypot(n.i - gi, n.j - gj);
    const heap = [], best = new Map(), put = (n) => {
      let i = heap.push(n) - 1;
      while (i && heap[(i - 1) >> 1].f > n.f) heap[i] = heap[i = (i - 1) >> 1];
      heap[i] = n;
    }, take = () => {
      const top = heap[0], n = heap.pop();
      if (!heap.length) return top;
      let i = 0;
      for (let c; (c = 2 * i + 1) < heap.length; i = c) {
        if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
        if (heap[c].f >= n.f) break;
        heap[i] = heap[c];
      }
      heap[i] = n;
      return top;
    };
    start.f = far(start);
    put(start);
    best.set(key(start.i, start.j), 0);
    let close = start;
    while (heap.length && left--) {
      const n = take();
      if (far(n) < far(close) - 0.01) close = n;
      if (far(close) < 0.8) break;
      if (n.g > best.get(key(n.i, n.j))) continue;
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) {
        if (!u && !v) continue;
        const i = n.i + u, j = n.j + v, g = n.g + hypot(u, v), k = key(i, j);
        if (g >= (best.get(k) ?? Infinity)) continue;
        const y = stand(i * CELL, j * CELL, n.y);
        if (y === null || u && v && (stand(i * CELL, n.j * CELL, n.y) === null || stand(n.i * CELL, j * CELL, n.y) === null)) continue;
        const m = { i, j, y, g, from: n };
        m.f = g + far(m) * 1.2;
        best.set(k, g);
        put(m);
      }
    }
    const way = [], gap = far(close) * CELL;
    for (let n = close; n; n = n.from) way.unshift({ x: n.i * CELL, z: n.j * CELL });
    return { way, gap };
  };
  const clear = (g, hero) => {
    const mode = hero.mode?.name, top = mode === "swim" ? WATER + 0.1 : mode === "row" ? WATER + 0.9 : hero.feet + (mode === "ride" ? 2.1 : 1.3), y0 = g.y + 1.5, n = ceil(hypot(hero.x - g.x, hero.z - g.z) / 0.3) + 1;
    const over = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = g.x + (hero.x - g.x) * t, z = g.z + (hero.z - g.z) * t, y = y0 + (top - y0) * t;
      if (i && i < n && eyes.hits(x, z, y - 0.06, 0.05, 0.12)) return false;
      let k = 0;
      for (const list of [me.w.floors, me.w.roofs]) for (const f of list) {
        const h = x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 ? f.h ? f.h(x, z) : f.at ? f.at(x, z) : f.y : -Infinity, side = h === -Infinity ? 0 : y > h ? 1 : -1;
        if (side && over[k] && side !== over[k]) return false;
        over[k++] = side;
      }
    }
    return true;
  };
  return { level, stand, straight, route, clear };
}

const dark = () => air.name === "night" ? 0.65 : 1;

function weapons() {
  const tint = (g, c) => {
    const n = g.index ? g.toNonIndexed() : g;
    n.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n.attributes.position.count }, () => c).flat(), 3));
    return n;
  };
  const tube = (r0, r1, h, y, c, n = 7) => tint(new THREE.CylinderGeometry(r1, r0, h, n).translate(0, y + h / 2, 0), c);
  const wood = [0.13, 0.055, 0.025], steel = [0.42, 0.43, 0.42], gold = [0.62, 0.36, 0.09], red = [0.42, 0.03, 0.025], mat = (metalness, roughness) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness, roughness }), "plain", { shade: 0.3 });
  const spear = mergeGeometries([tube(0.014, 0.012, 1.95, 0, wood), tube(0.018, 0.018, 0.07, 1.86, gold), tube(0.045, 0.016, 0.13, 1.74, red, 9), tube(0.012, 0.03, 0.05, 1.93, steel, 4).scale(1, 1, 0.45), tube(0.03, 0, 0.27, 1.98, steel, 4).scale(1, 1, 0.45)]);
  const hilt = new THREE.CatmullRomCurve3([[0, 0, 0], [0.004, 0.05, 0], [0.03, 0.085, 0], [0.065, 0.08, 0]].map((p) => new V3(...p)));
  const keris = mergeGeometries([tube(0.011, 0.021, 0.33, -0.33, wood, 8).scale(1, 1, 0.6), tint(new THREE.SphereGeometry(1, 10, 6).scale(0.075, 0.022, 0.017).rotateZ(0.2), wood), tube(0.013, 0.013, 0.02, 0.018, gold), tint(new THREE.TubeGeometry(hilt, 8, 0.014, 7).translate(0, 0.035, 0), gold), tube(0.0125, 0.0125, 0.03, -0.35, gold)]);
  return { spear, keris, mat: mat(0.1, 0.5) };
}

export async function loadGuards(renderer, world) {
  const speeds = JSON.parse(new TextDecoder().decode(await file("hero/moves.json"))), arms = weapons(), haze = { value: 1 };
  const misty = (m) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      f(sh, r);
      sh.uniforms.uFogK = haze;
    };
  };
  misty(arms.mat);
  const blob = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, vertexColors: true, fog: false }), disc = new THREE.CircleGeometry(0.42, 20).rotateX(-PI / 2);
  disc.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: disc.attributes.position.count }, (_, i) => [1, 1, 1, i ? 0 : 0.6]).flat(), 4));
  const list = await Promise.all(BEATS.map(async (beat, n) => {
    const m = await loadHero(renderer, { dir: "people/awang/" }), [x, z] = beat.at[0], group = new THREE.Group(), spear = beat.spear ? new THREE.Mesh(arms.spear, arms.mat) : null, keris = new THREE.Mesh(arms.keris, arms.mat);
    Object.values(m.mats).forEach(misty);
    m.mats.cloth.map = uniform;
    m.mats.skin.color.multiply(new THREE.Color(...beat.skin));
    for (const o of m.meshes) o.castShadow = false;
    keris.position.set(-0.03, 0.14, 0.15);
    keris.rotation.set(-0.1, 0, 0.6);
    m.bone.spine_01.add(keris);
    const shade = new THREE.Mesh(disc, blob);
    shade.position.y = 0.025;
    group.add(m.group, shade, ...spear ? [spear] : []);
    const circle = { x, z, r: 0.24, y0: 0, y1: 1.6, person: true };
    world.circles.push(circle);
    const o = m.group.children[0], hand = m.bone.hand_r, f = (k) => m.bone[k + "_r"], out = f("middle_01").position.clone().normalize();
    const across = new V3().subVectors(f("pinky_01").position, f("index_01").position).normalize(), face = new V3().crossVectors(across, out).normalize();
    return { n, m, o, group, spear, shade, circle, at: beat.at, beat, x, z, y: 0, yaw: 0, v: 0, next: 1, dir: 1, rest: 0, meter: 0, brain: { state: "patrol", timer: 0 }, seen: null, task: null, way: null, gap: 0, part: 0, idle: n * 2.3, sees: false, clear: false, look: n * 0.05, plan: 0, stuck: 0, spots: 0, hand, flat: basis(out, face, Q()).invert(), curl: new V3().crossVectors(out, face).normalize(), fingers: ["index", "middle", "ring", "pinky"].flatMap((k) => [1, 2, 3].map((j) => [f(k + "_0" + j), j])) };
  }));
  for (const g of list.slice(1)) g.m.meshes.forEach((o, i) => o.geometry = list[0].m.meshes[i].geometry);
  const own = new Set(list.map((g) => g.circle)), v = new V3(), a = new V3(), b = new V3(), along = new V3(), palm = new V3(), up = Q(), q = Q();
  let nav = null, clips = null;

  const animate = (g, dt) => {
    const { mixer, bone, group } = g.m;
    if (!g.acts) {
      g.acts = Object.fromEntries(clips.map((c) => {
        const own = c.name === "idle" ? g.m.clips[0] : c.clone();
        if (c.name !== "idle") own.tracks = own.tracks.filter((t) => t.name.endsWith(".quaternion") && !t.name.startsWith("keris") || t.name === "pelvis.position");
        const act = mixer.clipAction(own);
        act.play();
        act.paused = true;
        return [c.name, act];
      }));
    }
    const set = (n, w, t) => {
      g.acts[n].setEffectiveWeight(w);
      g.acts[n].time = t;
    }, { walk, run, idle } = speeds;
    const go = min(1, (g.v / walk.speed) ** 0.6), fast = ss(walk.speed + 0.2, run.speed - 0.5, g.v);
    if (go > 0.02) g.part = (g.part + g.v * dt / ((walk.speed * walk.len * (1 - fast) + run.speed * run.len * fast) * max(go, 0.25))) % 1;
    g.idle = (g.idle + dt) % idle.len;
    set("idle", 1 - go, g.idle);
    set("walk", go * (1 - fast), g.part * walk.len);
    set("run", go * fast, g.part * run.len);
    mixer.update(0);
    g.group.position.set(g.x, g.y, g.z);
    g.group.rotation.y = g.yaw;
    g.group.updateMatrixWorld(true);
    const aim = (o, end, x, y, z, w = 1) => {
      o.getWorldPosition(a);
      end.getWorldPosition(b).sub(a).normalize();
      v.set(x, y, z).normalize().applyQuaternion(g.group.quaternion);
      turn(o, q.setFromUnitVectors(b, v).slerp(up.identity(), 1 - w), up);
    };
    g.point += (+(g.pointing > 0) - g.point) * min(1, dt * 7);
    if (g.point > 0.02) {
      aim(bone.upperarm_l, bone.lowerarm_l, 0.12, 0.05, 1, g.point);
      aim(bone.lowerarm_l, bone.hand_l, -0.05, 0.12, 1, g.point);
    }
    if (!g.spear) return;
    const swing = sin(g.part * 2 * PI) * go;
    aim(bone.upperarm_r, bone.lowerarm_r, -0.3, -1, 0.08 + 0.12 * swing - 0.3 * fast);
    aim(bone.lowerarm_r, bone.hand_r, -0.12, -0.28 - 0.35 * fast, 1);
    const lean = 0.05 + fast * 1.05 + 0.04 * swing;
    along.set(0, -sin(lean), cos(lean)).applyQuaternion(g.group.quaternion);
    palm.set(1, 0, 0).applyQuaternion(g.group.quaternion);
    g.hand.quaternion.copy(g.hand.parent.getWorldQuaternion(up).invert()).multiply(basis(along, palm, q).multiply(g.flat));
    for (const [o, n] of g.fingers) o.quaternion.setFromAxisAngle(g.curl, [62, 78, 45][n - 1] * PI / 180);
    g.hand.updateMatrixWorld(true);
    g.hand.getWorldPosition(v).addScaledVector(along, 0.085).addScaledVector(palm, 0.03);
    g.group.worldToLocal(v);
    g.spear.rotation.x = lean;
    g.spear.position.set(v.x, v.y - cos(lean) * 1.02, v.z - sin(lean) * 1.02);
  };

  const face = (g, x, z, dt, k = 5) => {
    const d = wrap(atan2(x - g.x, z - g.z) - g.yaw);
    g.yaw += d * min(1, dt * k);
    return abs(d);
  };
  const go = (g, to, speed, dt, hero, close = 0.3) => {
    const d = hypot(to.x - g.x, to.z - g.z);
    g.plan -= dt;
    let aim = null;
    if (d < 7 && nav.straight(g, to, g.y)) {
      aim = to;
      g.gap = 0;
      g.way = null;
    } else {
      if (!g.way || g.plan < 0 && hypot(to.x - g.to.x, to.z - g.to.z) > 0.4) {
        Object.assign(g, nav.route(g, to), { to: { x: to.x, z: to.z } });
        g.plan = g.gap > 1 ? 1.4 : 0.6;
      }
      while (g.way.length > 1 && hypot(g.way[0].x - g.x, g.way[0].z - g.z) < 0.3) g.way.shift();
      for (let i = min(g.way.length - 1, 14); i >= 0 && !aim; i -= i > 3 ? 3 : 1) if (!i || nav.straight(g, g.way[i], g.y)) {
        aim = g.way[i];
        g.way.splice(0, i);
      }
    }
    const left = aim ? hypot(aim.x - g.x, aim.z - g.z) : 0, last = aim === to || g.way?.length === 1;
    if (last && left < (aim === to ? close : 0.15)) return "there";
    const off = face(g, aim.x, aim.z, dt, speed > 2 ? 9 : 5), pace = speed * max(0, cos(min(off, PI / 2))) * (last ? min(1, 0.35 + left) : 1);
    g.v += (pace - g.v) * min(1, dt * 6);
    const s = min(left, g.v * dt), x = g.x + (aim.x - g.x) / (left || 1) * s, z = g.z + (aim.z - g.z) / (left || 1) * s;
    const blocked = hypot(hero.x - x, hero.z - z) < 0.5 && hypot(hero.x - x, hero.z - z) < hypot(hero.x - g.x, hero.z - g.z) && abs(hero.feet - g.y) < 1.2;
    const y = nav.stand(x, z, g.y);
    if (blocked || y === null && !(g.stuck > 0.6)) {
      g.v *= 0.8;
      g.stuck += dt;
      if (g.stuck > 0.5) g.way = null;
      return blocked ? "blocked" : "going";
    }
    g.stuck = 0;
    g.x = x;
    g.z = z;
    for (const o of list) if (o !== g) {
      const dx = g.x - o.x, dz = g.z - o.z, k = hypot(dx, dz);
      if (k > 0.55 || k < 1e-3 || abs(o.y - g.y) > 1) continue;
      const nx = g.x + (dx - dz * 0.6) / k * dt * 0.9, nz = g.z + (dz + dx * 0.6) / k * dt * 0.9;
      if (nav.stand(nx, nz, g.y) !== null) Object.assign(g, { x: nx, z: nz });
    }
    return "going";
  };

  const home = (g) => {
    const near = g.at.map(([x, z]) => hypot(x - g.x, z - g.z));
    Object.assign(g, { brain: { state: "patrol", timer: 0 }, meter: 0, seen: null, task: null, sees: false, way: null, odd: null, next: near.indexOf(min(...near)), rest: 0, pointing: 0 });
  };
  const place = (g, hero) => {
    home(g);
    [g.x, g.z] = g.at[g.next];
    const y = hero.floor(g.x, g.z, g.z < -70 ? 10 : 0.6);
    g.y = Number.isFinite(y) ? y : 0;
    g.v = 0;
  };
  const start = (hero) => {
    nav = paths(hero, own);
    clips = hero.hero.clips;
    for (const g of list) {
      Object.assign(g, { point: 0, pointing: 0 });
      place(g, hero);
      g.next = 1;
    }
  };

  const think = (g, hero, dt, hunted, shut, room) => {
    const d = hypot(hero.x - g.x, hero.z - g.z), mode = hero.mode?.name, range = (mode === "swim" ? 9 : mode === "row" ? 13 : 17) * dark(), state = g.brain.state;
    g.d = d;
    g.pointing = max(0, g.pointing - dt);
    if ((g.look -= dt) < 0) {
      g.look = 0.18;
      g.clear = (hunted || g.task) && d < range && !hero.mode?.under && nav.clear(g, hero);
    }
    if (hunted) {
      const wait = state === "search" && !g.there;
      g.sees = sense(g, { x: hero.x, z: hero.z, hidden: !g.clear }, wait && !g.clear ? 0 : dt, { range, noise: hero.speed > 3 && !hero.mode && abs(hero.feet - g.y) < 1.5 ? 4.5 : 0 }).sees;
      if (state === "alert" && g.brain.timer < 0.8) g.seen = { x: hero.x, z: hero.z };
      if (g.brain.state === "search" && state !== "search") Object.assign(g, { there: false, spots: 0, way: null });
    } else g.sees = false;
    if (g.hold > 0) {
      g.hold -= dt;
      g.v *= max(0, 1 - dt * 8);
      face(g, hero.x, hero.z, dt);
      return;
    }
    if (!hunted && !g.task && hero.speed > 3 && d < 2.2 && abs(hero.feet - g.y) < 1 && sin(hero.heading) * (g.x - hero.x) + cos(hero.heading) * (g.z - hero.z) > 0) {
      const off = cos(hero.heading) * (g.x - hero.x) - sin(hero.heading) * (g.z - hero.z);
      if (abs(off) < 0.8) for (const s of off < 0 ? [-1, 1] : [1, -1]) {
        const x = g.x + cos(hero.heading) * s * dt * 2.2, z = g.z - sin(hero.heading) * s * dt * 2.2;
        if (nav.stand(g.x + cos(hero.heading) * s * 0.3, g.z - sin(hero.heading) * s * 0.3, g.y) === null) continue;
        Object.assign(g, { x, z });
        break;
      }
      g.v *= max(0, 1 - dt * 8);
      face(g, hero.x, hero.z, dt, 3);
      return;
    }
    if (g.task) {
      const there = go(g, hero, SPEED.warn, dt, hero, 1.6 + room) !== "going";
      g.task.t += dt;
      g.task.there = there;
      if (there || d < 1.6 + room) {
        g.v *= max(0, 1 - dt * 8);
        face(g, hero.x, hero.z, dt);
      }
      return;
    }
    if (g.odd && !hunted) {
      const o = g.odd;
      o.t += dt;
      if (o.there || o.t < 0.8) {
        g.v *= max(0, 1 - dt * 7);
        if (o.there) g.yaw += sin(o.t * 2.2) * dt * 1.8;
        else face(g, o.x, o.z, dt);
        if (o.there && o.t > 4.5) Object.assign(g, { odd: null, way: null });
      } else if (go(g, o, SPEED.search, dt, hero, 0.7) !== "going" || o.t > 16) Object.assign(o, { there: true, t: 0 });
      return;
    }
    const exit = shut && g.brain.state !== "patrol" && (d > 9 || !g.sees) && g.exit;
    if (exit) {
      g.out = false;
      if (go(g, exit, SPEED.alert, dt, hero) === "going") return;
      g.v *= max(0, 1 - dt * 8);
      face(g, hero.x, hero.z, dt);
    } else if (g.brain.state === "alert") {
      const there = go(g, g.seen, SPEED.alert, dt, hero, 0.3 + room) === "there";
      if (there) {
        g.v *= max(0, 1 - dt * 8);
        face(g, hero.x, hero.z, dt);
      }
      g.out = there && g.sees && g.gap > 0.9 || g.sees && (mode === "swim" || mode === "row" || mode !== "ride" && abs(hero.feet - g.y) > 1.2);
      if (g.out) {
        if (g.gap > 0.9 && g.way?.length > 1) return;
        g.v *= max(0, 1 - dt * 8);
        face(g, hero.x, hero.z, dt);
      }
    } else if (g.brain.state === "suspicious" && g.seen) {
      g.v *= max(0, 1 - dt * 6);
      face(g, g.seen.x, g.seen.z, dt, 4);
    } else if (g.brain.state === "search" && g.seen) {
      g.spot ??= g.seen;
      if (g.wait > 0) {
        g.wait -= dt;
        g.v *= max(0, 1 - dt * 6);
        g.yaw += sin(g.wait * 2.4) * dt * 1.9;
      } else if (go(g, g.spot, g.there ? SPEED.search : SPEED.warn, dt, hero) !== "going") {
        const t = g.n * 2 + g.spots++ * 2.4;
        g.there = true;
        g.wait = 1.7;
        g.way = null;
        g.spot = { x: g.seen.x + sin(t) * 3, z: g.seen.z + cos(t) * 3 };
      }
      return;
    } else {
      const [x, z] = g.at[g.next];
      if (g.rest > 0) {
        g.rest -= dt;
        g.v *= max(0, 1 - dt * 6);
        return;
      }
      const how = go(g, { x, z }, SPEED.patrol, dt, hero);
      if (how === "going") g.held = 0;
      else if (how === "there" || (g.held = (g.held ?? 0) + dt) > 3) {
        if (g.next + g.dir >= g.at.length || g.next + g.dir < 0) {
          g.dir *= -1;
          g.rest = how === "there" ? 3.5 : 0;
        }
        g.next = min(g.at.length - 1, max(0, g.next + g.dir));
        g.way = null;
        g.held = 0;
      }
    }
    g.spot = null;
    g.wait = 0;
  };

  let first = true;
  const update = (hero, cam, dt, hunted, shut, room = 0.3) => {
    if (first) start(hero);
    haze.value = 1 - 0.85 * ss(-60, -76, hero.z);
    const wide = Math.tan(cam.fov * PI / 360) * cam.aspect;
    for (const g of list) {
      if (g.duel) g.d = hypot(hero.x - g.x, hero.z - g.z), dt > 0 && g.duel.step(dt);
      else if (dt > 0) think(g, hero, dt, hunted, shut, room);
      const post = g.beat.court && (hero.z < -66 ? g.beat.court : hero.z > -58 ? g.beat.at : g.at) || g.at;
      if (post !== g.at && !hunted && !g.task && g.d > 27 && post.every(([x, z]) => hypot(x - hero.x, z - hero.z) > 24)) {
        g.at = post;
        place(g, hero);
      }
      const y = nav.level(g.x, g.z, g.y);
      if (abs(y - g.y) < 0.6) g.y += (y - g.y) * min(1, dt * 12);
      Object.assign(g.circle, { x: g.x, z: g.z, y0: g.duel?.down ? -1000 : g.y, y1: g.duel?.down ? -1000 : g.y + 1.6 });
      v.set(g.x, g.y + 1, g.z).applyMatrix4(cam.matrixWorldInverse);
      g.group.visible = first || v.z < 1 && v.z > (hero.z < -70 ? -45 : -24) * air.reach && abs(v.x) < -v.z * wide + 1.6;
      if (g.group.visible) {
        g.duel?.before();
        animate(g, dt);
        g.duel?.after(dt);
      }
    }
    first = false;
  };
  const alarm = (hero, reach, hold, shut) => {
    const near = [...list].sort((p, q) => p.d - q.d);
    near.forEach((g, i) => {
      if (i && g.d > reach) return;
      Object.assign(g, { brain: { state: "alert", timer: 0 }, meter: 1, seen: { x: hero.x, z: hero.z }, task: null, odd: null, way: null, hold });
    });
    const ways = [...EXITS].sort((p, q) => hypot(p[0] - hero.x, p[1] - hero.z) - hypot(q[0] - hero.x, q[1] - hero.z));
    list.forEach((g) => g.exit = null);
    if (shut) near.slice(2).forEach((g, i) => g.exit = { x: ways[i][0], z: ways[i][1] });
    return near[0];
  };
  const hear = (x, z, reach, hero) => {
    const near = list.filter((g) => !g.task && g.brain.state !== "alert" && abs(g.y - hero.feet) < 5 && hypot(x - g.x, z - g.z) < reach).sort((p, q) => hypot(x - p.x, z - p.z) - hypot(x - q.x, z - q.z)).slice(0, 2);
    for (const g of near) {
      if (g.brain.state === "search") Object.assign(g, { brain: { state: "search", timer: 0 }, seen: { x, z }, spot: null, there: false, spots: 0, wait: 0, way: null });
      else Object.assign(g, { odd: { x, z, t: 0, there: false }, way: null, rest: 0 });
    }
    return near.length > 0;
  };
  return { list, update, alarm, hear, home, place, nav: () => nav, groups: list.map((g) => g.group), see: list.flatMap((g) => [...g.m.see, g.shade]) };
}

const third = new V3(), mat = new THREE.Matrix4();
function basis(x, y, r) {
  return r.setFromRotationMatrix(mat.makeBasis(x, y, third.crossVectors(x, y)));
}
function turn(o, r, up) {
  o.parent.getWorldQuaternion(up);
  o.quaternion.premultiply(up).premultiply(r).premultiply(up.invert());
  o.updateMatrixWorld(true);
}
