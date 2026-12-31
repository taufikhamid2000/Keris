import * as THREE from "three";
import { air } from "./hours.js";
import { file } from "./load.js";
import { loadHero } from "./hero.js";
import { LOCKUP } from "./lockup.js";
import { BOUND, DIVE, DONE, FELL, HIT, frame, puppet, runner } from "./tackle.js";
import { say } from "./words.js";
import { wrap } from "./sums.js";
const { sin, cos, min, max, abs, hypot, atan2, random, floor, PI } = Math;
const FIRST = [45, 80], EVERY = [150, 270], FAST = 4.8, TIRED = 2.9, FRESH = 5, SPENT = 12, REACH = 1.95, ESCORT = 1.85;
const DOWN = [[0, 4], [0, 0], [0, -4], [0.12, -8], [0.05, -13], [0, -20], [0, -27], [-0.8, -31], [-2.7, -34]];
const ROUND = [[-4.4, -35.9], [-10, -34.1], [-16.4, -33.4], [-17.8, -36], [-17.8, -45.4], [-16.4, -48.3], [-12, -48.6], [-9.9, -47.3], [-7.5, -47], [-6.7, -43], [-6.5, -40.4], [-5.5, -38]];
const TAKEN = {
  dara: ["salt fish", "Mak Dara", "Thief! Stop him! He has my salt fish!"],
  melur: ["betel leaf", "Melur", "Thief! Stop him! He has my betel leaf!", true],
  beras: ["rice", "the rice seller", "Thief! Stop him! He has my rice!"],
  rempah: ["cloves", "the spice seller", "Thief! Stop him! He has my cloves!"],
  som: ["bananas", "Mak Som", "Thief! Stop him! He has my bananas!", true]
};
const PAY = "He gives back what he took, and pays for what he spoiled. Then he goes home.";
const FINE = "The judge will fine him, and the goods go back to their owner today.";
const HELD = "This is not his first time. He stays in the lock-up until the Temenggung hears him.";
const FRUIT = "Under the Laws of Melaka, a man who takes a neighbour’s crop by day is fined, and pays for what he ate.";
const THANKS = ["You caught him! Thank you. I will not forget it.", "It all came back to me. Thank you, truly."];
const LOOKS = [[2.3, 0.72, 0.42], [0.8, 1.3, 0.75], [0.7, 0.95, 1.7], [1.9, 1.5, 0.6]];
const between = ([a, b]) => a + random() * (b - a), any = (l) => l[floor(random() * l.length)];

function screen() {
  const style = document.createElement("style");
  style.textContent = `.cry{position:fixed;left:0;right:0;margin:auto;width:fit-content;top:calc(12px + env(safe-area-inset-top));max-width:min(300px,44vw);padding:5px 12px;border-radius:8px;background:#080c0ecc;line-height:1.35;font-size:14px;text-align:center;opacity:0;transition:opacity .25s;pointer-events:none}
.cry b{color:#ffd79a;font-weight:600}.cry i{display:inline-block;font-style:normal;color:#ffd79a;margin-right:8px}
#pitis{position:fixed;left:calc(18px + env(safe-area-inset-left));top:calc(62px + env(safe-area-inset-top));padding:4px 12px;border-radius:8px;background:#080c0ecc;color:#ffd79a;opacity:0;transition:opacity .4s;pointer-events:none}
#shut{position:fixed;inset:0;background:#05080a;opacity:0;transition:opacity .35s;pointer-events:none}
@media (pointer:coarse){.cry{font-size:13px}}`;
  document.head.append(style);
  const make = (o) => {
    const e = Object.assign(document.createElement("div"), o);
    document.body.append(e);
    return e;
  };
  const shut = make({ id: "shut" }), box = make({ className: "cry" }), coins = make({ id: "pitis" });
  let html = "";
  return {
    show(h) {
      if (h && h !== html) box.innerHTML = html = h;
      box.style.opacity = +!!h;
    },
    paid(n, all) {
      coins.textContent = `+${n} pitis · ${all}`;
      coins.style.opacity = 1;
      setTimeout(() => coins.style.opacity = 0, 4500);
    },
    fade: (on) => shut.style.opacity = +on
  };
}

export async function loadThief({ renderer, S, world, folk }) {
  const read = async (n) => JSON.parse(new TextDecoder().decode(await file(n + "/pose.json")));
  const [m, rest, mine] = await Promise.all([loadHero(renderer, { dir: "people/jusuh/" }), read("people/jusuh"), read("hero")]);
  m.mats.cloth.color.setRGB(...LOOKS[0]);
  m.mats.skin.color.multiply(new THREE.Color(0.92, 0.84, 0.78));
  const g = m.group, geo = new THREE.IcosahedronGeometry(0.1, 3), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.09 * sin(atan2(z, x) * 7) * max(0, y * 10), neck = y > 0.075 ? 1.35 : 1;
    P.setXYZ(i, x * k, y * neck, z * k);
  }
  geo.computeVertexNormals();
  geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
  const red = S.kit.mats.sack.clone();
  red.onBeforeCompile = S.kit.mats.sack.onBeforeCompile;
  red.customProgramCacheKey = S.kit.mats.sack.customProgramCacheKey;
  red.color.setRGB(1.7, 0.16, 0.07);
  const bundle = new THREE.Mesh(geo, red);
  bundle.position.copy(m.bone.middle_01_r.position).multiplyScalar(1.1);
  m.bone.hand_r.add(bundle);
  g.position.set(0, -30, 0);
  world.trust = 0;
  world.arrest = false;
  world.pitis ??= 0;

  const ui = screen(), t = { x: 0, z: 0, y: 0, a: 0, turned: 0, v: 0 }, elbow = new THREE.Vector3(), other = new THREE.Vector3();
  let state = "idle", time = 0, wait = between(FIRST), victim = null, way = null, ahead = 0, side = 1, flipped = 0, looked = 0, tick = 0;
  let self = null, guest = null, move = null, first = true, note = null, noteFor = 0, thanks = null, hit = null, spot = 0, best = 99, lines = [], line = 0, lineAt = 0, verdict = null, closing = 0, last = [], suspect = null, ended = null;
  const tell = (html, seconds) => {
    note = html;
    noteFor = seconds;
  };
  const speak = (who, words, seconds) => folk.hail(who.name, say(words), seconds, who);
  const enter = (s) => {
    state = s;
    time = 0;
    world.arrest = ["run", "tackle", "held", "court"].includes(s);
  };
  const free = (h, x, z, y, r = 0.2) => Number.isFinite(y) && y > -1.3 && h.footing(x, z, y) && !h.hits(x, z, y, r, 1.6);
  const open = (h, ax, az, bx, bz, y) => {
    const n = Math.ceil(hypot(bx - ax, bz - az) / 0.3);
    for (let i = 1; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      y = h.floor(x, z, y);
      if (!free(h, x, z, y, 0.18)) return false;
    }
    return true;
  };
  const seen = (cam, x, y, z) => {
    other.set(x, y + 1, z).applyMatrix4(cam.matrixWorldInverse);
    return other.z < 0 && abs(other.x) < -other.z * Math.tan(cam.fov * PI / 360) * cam.aspect + 1;
  };
  const route = (h) => {
    const all = [...DOWN.map((p, i) => ({ p, way: "down", i })), ...ROUND.map((p, i) => ({ p, way: "round", i }))];
    const far = (o) => hypot(o.p[0] - t.x, o.p[1] - t.z) - (o.way === "down" ? o.i * 0.4 : 0);
    all.sort((a, b) => far(a) - far(b));
    const some = all.slice(0, 7), pick = some.find((o) => (o.way === "round" || o.p[1] < t.z + 0.5) && open(h, t.x, t.z, ...o.p, t.y)) ?? some.find((o) => open(h, t.x, t.z, ...o.p, t.y)) ?? some[0];
    way = pick.way;
    ahead = pick.i;
    side = random() < 0.5 ? 1 : -1;
    if (way === "round") {
      const next = (s) => ROUND[(ahead + s + ROUND.length) % ROUND.length], off = (p) => hypot(p[0] - h.x, p[1] - h.z);
      side = off(next(1)) > off(next(-1)) ? 1 : -1;
    }
  };
  const run = (h, speed, dt) => {
    let left = speed * dt;
    flipped -= dt;
    while (left > 1e-4) {
      const [x, z] = way === "down" ? DOWN[ahead] : ROUND[ahead], dx = x - t.x, dz = z - t.z, d = hypot(dx, dz);
      if (d < 0.35) {
        if (way === "down") {
          if (++ahead === DOWN.length) {
            way = "round";
            side = random() < 0.5 ? 1 : -1;
            ahead = side > 0 ? 0 : ROUND.length - 1;
          }
        } else ahead = (ahead + side + ROUND.length) % ROUND.length;
        continue;
      }
      const hx = h.x - t.x, hz = h.z - t.z, hd = hypot(hx, hz) || 1;
      if (way === "round" && flipped < 0 && hd < 6 && hd > 1 && abs(h.feet - t.y) < 1 && (hx * dx + hz * dz) / (hd * d) > 0.75) {
        side = -side;
        ahead = (ahead + side + ROUND.length) % ROUND.length;
        flipped = 4;
        continue;
      }
      const s = min(left, d, 0.1);
      let nx = t.x + dx / d * s, nz = t.z + dz / d * s;
      if (hd < 0.55) {
        const px = nx - hx / hd * 0.1, pz = nz - hz / hd * 0.1;
        if (free(h, px, pz, h.floor(px, pz, t.y))) [nx, nz] = [px, pz];
      }
      t.x = nx;
      t.z = nz;
      sink(h.floor(nx, nz, t.y + 0.05), s / speed);
      t.a = atan2(dx, dz);
      left -= s;
    }
  };
  const draw = (dt, k, w = 1) => {
    t.turned += wrap(t.a - t.turned) * min(1, dt * (state === "tackle" ? 14 : 9));
    g.position.set(t.x, t.y, t.z);
    g.rotation.set(0, t.turned, 0);
    guest.release();
    move(t.v, dt);
    g.updateMatrixWorld(true);
    guest.lay(k ?? {}, k ? w : 0);
  };
  const holy = (x, z) => world.sanctuary?.some((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1);
  const close = (end) => {
    if (suspect) ended = end;
    suspect = null;
  };
  const hide = () => {
    close("left");
    m.mats.cloth.color.setRGB(...LOOKS[0]);
    g.visible = false;
    enter("idle");
    wait = between(EVERY);
  };
  const leave = (h) => {
    self.release();
    h.mode = null;
    h.action = null;
    h.moves = [];
    h.input = null;
    h.feet = h.floor(h.x, h.z);
  };
  const slip = (h, words) => {
    if (h.mode === act) leave(h);
    close("left");
    route(h);
    enter("gone");
    tell(say(words), 4);
  };
  const down = (h, x, z) => {
    const y = h.floor(x, z);
    return y > -1.3 && h.feet - y < 0.8 && !h.hits(x, z, y) && { x, z, y };
  };
  const step = (h, dx, dz) => {
    const x = h.x + dx, z = h.z + dz, q = h.push(x, z) || down(h, x, z) || (dx && h.push(x, h.z)) || (dz && h.push(h.x, z));
    if (!q) return 0;
    const d = hypot(q.x - h.x, q.z - h.z);
    h.x = q.x;
    h.z = q.z;
    if (q.y > h.feet) h.feet = q.y;
    return d;
  };
  const sink = (y, dt) => t.y = max(y, t.y - 3 * dt);
  const PLACES = [[-0.3, 0.52], [0.3, 0.52], [-0.58, 0.1], [0.58, 0.1], [-0.42, -0.42], [0.42, -0.42]];
  const beside = (h, dt) => {
    const c = cos(h.turned), s = sin(h.turned), at = ([a, b]) => [h.x + a * c + b * s, h.z - a * s + b * c];
    const ok = ([x, z]) => {
      const y = h.floor(x, z);
      return abs(y - h.feet) < 0.8 && free(h, x, z, y, 0.16);
    };
    if (!ok(at(PLACES[spot])) || ++tick % 20 === 0) {
      const i = PLACES.findIndex((p) => ok(at(p)));
      spot = max(i, 0);
      if (i < 0) spot = -1;
    }
    let [x, z] = spot < 0 ? last[0] ?? [h.x, h.z] : at(PLACES[spot]);
    if (spot < 0) spot = 0;
    const dx = x - t.x, dz = z - t.z, d = hypot(dx, dz), go = d > 1.6 ? d : min(d, dt * 3.4);
    if (d > 1e-4) {
      x = t.x + dx / d * go;
      z = t.z + dz / d * go;
      const ex = x - h.x, ez = z - h.z, e = hypot(ex, ez) || 1;
      if (e < 0.44) {
        x = h.x + ex / e * 0.44;
        z = h.z + ez / e * 0.44;
      }
    }
    t.v = dt > 0 ? min(2.4, hypot(x - t.x, z - t.z) / dt) : 0;
    t.x = x;
    t.z = z;
    const y = h.floor(x, z);
    sink(!Number.isFinite(y) || abs(y - h.feet) > 0.8 ? h.feet : y, dt);
  };
  const grip = (h) => {
    const { bone } = h.hero, near = (n) => m.bone["lowerarm_" + n].getWorldPosition(other).distanceTo(bone.neck_01.getWorldPosition(elbow));
    const n = near("l") < near("r") ? "l" : "r", c = cos(h.turned), s = sin(h.turned), hand = (t.x - h.x) * c - (t.z - h.z) * s > 0 ? "L" : "R";
    m.bone["lowerarm_" + n].getWorldPosition(elbow);
    elbow.y += 0.07;
    return { [hand]: elbow.clone() };
  };
  const tumble = { name: "tackle" };
  const act = {
    name: "arrest",
    get holds() {
      return state === "held";
    },
    step(h, input, dt) {
      if (state === "tackle") {
        time += dt;
        h.action = tumble;
        if (time < HIT) {
          const v = 2.6 * dt, x = t.x + hit.x * v, z = t.z + hit.z * v, k = min(1, dt / max(dt, HIT - time + dt)), y = h.floor(x, z, t.y + 0.05);
          if (free(h, x, z, y, 0.15)) Object.assign(t, { x, z, y });
          const tx = t.x - hit.x * 0.62, tz = t.z - hit.z * 0.62, nx = h.x + (tx - h.x) * k, nz = h.z + (tz - h.z) * k;
          Object.assign(h, { x: nx, z: nz });
        } else {
          if (!hit.done) {
            hit.done = true;
            h.heard?.push("leap");
          }
          const v = 3.4 * max(0, 1 - (time - HIT) / 0.45) ** 1.5 * dt, x = t.x + hit.x * v, z = t.z + hit.z * v, y = h.floor(x, z, t.y + 0.05);
          if (v > 0 && free(h, x, z, y, 0.15)) Object.assign(t, { x, z, y });
          const k = min(1, max(0, (time - HIT - 0.95) / 0.7)), back = 0.62 + 0.14 * min(1, (time - HIT) / 0.3) - 0.26 * k, x1 = t.x - hit.x * back + hit.z * 0.28 * k, z1 = t.z - hit.z * back - hit.x * 0.28 * k;
          h.x += (x1 - h.x) * min(1, dt * 14);
          h.z += (z1 - h.z) * min(1, dt * 14);
        }
        const y = h.floor(h.x, h.z, t.y + 0.1);
        h.feet = Number.isFinite(y) && abs(y - t.y) < 0.4 ? y : t.y;
        h.heading = atan2(hit.x, hit.z);
        t.a = h.heading;
        t.v = time < HIT ? 2.8 : 0;
        if (time > HIT + DONE) {
          if (h.hits(h.x, h.z)) Object.assign(h, { x: t.x, z: t.z, feet: t.y });
          h.action = null;
          enter("held");
          best = 999;
          last = [];
          tell(say("You have him. Walk him to the lock-up."), 3.5);
        }
        return 0;
      }
      if (state === "court") {
        const o = LOCKUP.officer;
        h.heading = atan2(o.x - h.x, o.z - h.z);
        t.a = atan2(o.x - t.x, o.z - t.z);
        time += dt;
        if (time < 1.2) {
          h.yaw += wrap(h.heading + PI + 0.3 - h.yaw) * min(1, dt * 4);
          h.pitch += (-0.06 - h.pitch) * min(1, dt * 4);
        }
        beside(h, dt);
        return 0;
      }
      const l = hypot(input.dx, input.dz), k = l ? min(1, ESCORT * dt / l) : 0;
      if (l) h.heading = atan2(input.dx, input.dz);
      const d = l ? step(h, input.dx * k, input.dz * k) : 0;
      if (d) {
        last.push([h.x, h.z]);
        if (last.length > 6) last.shift();
      }
      h.feet = max(h.floor(h.x, h.z), h.feet - 3 * dt);
      beside(h, dt);
      t.a = h.turned;
      time += dt;
      const far = hypot(h.x - LOCKUP.door[0], h.z - LOCKUP.door[1]);
      best = min(best, far);
      if (input.down) slip(h, "You let him go.");
      else if (far > best + 9) slip(h, "He twists free and runs. The lock-up was the other way.");
      else if (hypot(h.x - LOCKUP.officer.x, h.z - LOCKUP.officer.z) < 2.3 || far < 1.4) hearing();
      return d;
    },
    pose(h, dt) {
      self.release();
      h.hero.move(h.speed, dt);
      const g = h.hero.group;
      if (state === "tackle") {
        const s = time - HIT;
        draw(dt, s < 0 ? { R: [-0.14, 1.12, 0.26] } : frame(FELL, s), s < 0 ? 0.85 : min(1, s / 0.08));
        g.updateMatrixWorld(true);
        const up = max(0, min(1, (time - 2) / 0.4)), k = frame(DIVE, time), hold = grip(h);
        for (const n of Object.keys(hold)) k[n] = new THREE.Vector3(...k[n]).applyMatrix4(g.matrixWorld).lerp(hold[n], up);
        self.lay(k, min(1, time / 0.1) * (1 - max(0, min(1, (time - 2.1) / 0.3))) || 0.001);
        return;
      }
      draw(dt, BOUND);
      g.updateMatrixWorld(true);
      self.lay(grip(h));
    }
  };
  const tackle = (h) => {
    if (state !== "run" || h.mode) return;
    const dx = t.x - h.x, dz = t.z - h.z, d = hypot(dx, dz) || 1;
    hit = { x: dx / d, z: dz / d };
    h.moves = [];
    h.action = null;
    h.input = null;
    h.heading = atan2(dx, dz);
    h.heard?.push("leap");
    h.mode = act;
    note = null;
    enter("tackle");
  };
  const hearing = () => {
    const [what, whose, , crop] = TAKEN[victim.who], n = 5 + floor(random() * 5);
    verdict = crop && random() < 0.6 ? FRUIT : any([PAY, FINE, HELD]);
    lines = [say("Taking %1 from %2, and caught red-handed. That is theft.").replace("%1", say(what)).replace("%2", say(whose)), say(verdict), say("And you, well done. Take these %1 pitis for your trouble.").replace("%1", n)];
    lines.pay = n;
    line = 0;
    note = null;
    enter("court");
    utter();
  };
  const utter = () => {
    lineAt = 0.3 + folk.hail(LOCKUP.officer.name, lines[line], 0, LOCKUP.officer);
  };
  const next = () => {
    if (++line < lines.length) return utter();
    closing = 1;
    ui.fade(true);
  };
  const finish = (h) => {
    leave(h);
    world.pitis += lines.pay;
    world.trust = min(3, (world.trust || 0) + 1);
    ui.paid(lines.pay, world.pitis);
    bundle.visible = false;
    thanks = victim;
    close("right");
    if (verdict === HELD) {
      const [x, y, z] = LOCKUP.cell;
      Object.assign(t, { x, y, z, a: -PI / 2, turned: -PI / 2, v: 0 });
      enter("jailed");
    } else hide();
    wait = between(EVERY);
  };
  const lurk = (h, cam, who) => {
    const some = folk.list.filter((p) => TAKEN[p.who] && (!who || p.who === who)).filter((p) => {
      const d = hypot(p.x - h.x, p.z - h.z);
      return who || d > 4 && d < 17 && abs(h.feet - p.y) < 3 && (p.z < -20 || h.z > p.z - 3);
    }).sort(() => random() - 0.5);
    for (const p of some) for (const turn of [0, 0.5, -0.5, 1, -1]) {
      const a = p.a + turn, x = p.x + sin(a) * 0.95, z = p.z + cos(a) * 0.95, y = h.floor(x, z, p.y + 0.1), d = hypot(x - h.x, z - h.z);
      if (d < 1.2 || holy(x, z) || !free(h, x, z, y) || !who && d < 12 && seen(cam, x, y, z)) continue;
      victim = p;
      Object.assign(t, { x, z, y, a: a + PI, turned: a + PI, v: 0 });
      bundle.visible = false;
      enter("lurk");
      return true;
    }
    return false;
  };
  const snatch = (h) => {
    bundle.visible = true;
    route(h);
    enter("run");
    speak(victim, TAKEN[victim.who][2], 4);
  };
  const plant = (h, cam, { x, z, a, guilty, name, look }) => {
    const y = h.floor(x, z, 0.4);
    if (state !== "idle" || holy(x, z) || !free(h, x, z, y) || hypot(x - h.x, z - h.z) < 5 || seen(cam, x, y, z)) return false;
    Object.assign(t, { x, z, y, a, turned: a, v: 0 });
    m.mats.cloth.color.setRGB(...LOOKS[look]);
    suspect = { guilty, name, told: false };
    victim = folk.list.find((p) => p.who === "som");
    bundle.visible = guilty;
    ended = null;
    enter("suspect");
    return true;
  };
  const accuse = (h) => {
    if (state !== "suspect" || h.mode) return;
    if (suspect.guilty) {
      route(h);
      enter("run");
      speak(Object.assign(t, { name: suspect.name }), "Who told you? It wasn’t me!", 3);
      return;
    }
    speak(Object.assign(t, { name: suspect.name }), "Me, a thief? I have taken nothing! Ask anyone. Guards! This man is lying about me!", 3);
    world.trust = max(0, (world.trust || 0) - 1);
    world.blame?.(1);
    close("wrong");
    enter("wronged");
  };
  const pointer = (h, x, z, words) => {
    const dx = x - h.x, dz = z - h.z, c = cos(h.yaw), s = sin(h.yaw), a = Math.round(atan2(dx * c - dz * s, -dx * s - dz * c) / PI * 12) * 15;
    return `<i style="transform:rotate(${a}deg)">▲</i>${words} · ${Math.round(hypot(dx, dz))} m`;
  };
  const update = (h, cam, dt) => {
    if (first) {
      first = false;
      self = puppet(h.hero, mine.bones);
      guest = puppet(m, rest.bones);
      move = runner(m, h.hero, rest.pelvis[1] / mine.pelvis[1]);
      move(0, 0);
      return;
    }
    if (g.position.y < -20) g.visible = false;
    if (h.mode !== act && ["tackle", "held", "court"].includes(state)) {
      self.release();
      ui.fade(false);
      closing = 0;
      slip(h, "He slips away in the confusion.");
    }
    const d = hypot(t.x - h.x, t.z - h.z);
    if (state === "idle" || state === "jailed") {
      if (!h.mode && h.moved) wait -= dt;
      if (state === "jailed") {
        time += dt;
        if (time > 60 && !seen(cam, t.x, t.y, t.z)) {
          const left = wait;
          hide();
          wait = left;
        } else draw(dt, { head: 14 });
      } else if (wait < 0 && !lurk(h, cam)) wait = 2;
    } else if (state === "lurk") {
      time += dt;
      draw(dt, { head: 8, R: [-0.2, 1 + 0.06 * sin(time), 0.36] }, min(1, max(0, time - 2.5) * 2));
      if (time > 3.4 && d < 16 && !h.mode || time > 14 && d < 24) snatch(h);
      else if (time > 14 && !seen(cam, t.x, t.y, t.z)) hide();
    } else if (state === "suspect" || state === "wronged") {
      time += dt;
      const near = d < 5 && abs(h.feet - t.y) < 1;
      if (near) t.a = atan2(h.x - t.x, h.z - t.z);
      draw(dt, state === "wronged" && time < 5 ? { L: [0.34, 1.12, 0.3], R: [-0.34, 1.12, 0.3] } : bundle.visible ? { R: [-0.2, 1.02, 0.16] } : null);
      if (state === "suspect" && suspect.told && d < 2.1 && near && !h.mode && !h.action) h.offer = { text: say("Accuse %1 of theft").replace("%1", suspect.name), label: "Accuse", first: true, go: () => accuse(h) };
      if (time > (state === "wronged" ? 15 : 120) && !seen(cam, t.x, t.y, t.z)) hide();
    } else if (state === "run") {
      time += dt;
      const slow = min(1, max(0, (time - FRESH) / (SPENT - FRESH)));
      t.v = time < 0.25 ? 1.5 : FAST + (TIRED - FAST) * slow;
      run(h, t.v, dt);
      draw(dt, { head: slow * 14, R: [-0.13, 1.14, 0.25] }, 0.85);
      if (d > 32 || time > 50 && d > 6) {
        enter("gone");
        if (d < 45) tell(say("The thief got away."), 4);
      } else if (d < REACH && time > 0.4 && !holy(t.x, t.z) && abs(h.feet - t.y) < 0.4 && !h.mode && (!h.action || h.action.name === "land")) h.offer = { text: say("Tackle him"), label: "Tackle", first: true, go: () => tackle(h) };
    } else if (state === "gone") {
      time += dt;
      t.v = 5.2;
      run(h, t.v, dt);
      draw(dt);
      if (d > 26 || d > 8 && !seen(cam, t.x, t.y, t.z) || time > 40) hide();
    } else if (state === "court") {
      lineAt -= dt;
      if (closing) {
        closing += dt;
        if (closing > 1.45) {
          closing = 0;
          finish(h);
          ui.fade(false);
        }
      } else {
        h.offer = { text: say("Next"), label: "Next", first: true, go: next };
        if (lineAt < 0) next();
      }
    }
    if (g.visible || state !== "idle") g.visible = state !== "idle" && hypot(t.x - cam.position.x, t.z - cam.position.z) < 36 * air.reach;
    if (thanks && !note && state !== "court" && hypot(thanks.x - h.x, thanks.z - h.z) < 7) {
      speak(thanks, any(THANKS), 3);
      thanks = null;
    }
    if (note && (noteFor -= dt) < 0) note = null;
    if (note) ui.show(note);
    else if (state === "run" && d < 30) ui.show(pointer(h, t.x, t.z, say("Thief")));
    else if (state === "held") ui.show(pointer(h, ...LOCKUP.door, say("Lock-up")) + `<span class="talkKey"> · ${say("C lets him go")}</span>`);
    else ui.show(null);
  };
  return { groups: [g], see: m.see, update, thief: { t, state: () => state, start: lurk, snatch, tackle, wait: (n) => wait = n, routes: [DOWN, ROUND], plant, verdict: () => ended, name: () => suspect && (suspect.told = true, time = 0) } };
}
