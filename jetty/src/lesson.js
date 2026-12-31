import * as THREE from "three";
import { enter } from "./bout.js";
import { foe, remove } from "./foes.js";
import { air } from "./hours.js";
import { GB, mat4, rope, sag, wrap as wound } from "./kit.js";
import { ground } from "./land.js";
import { aside, panel } from "./panel.js";
import { wrap } from "./sums.js";
import { say } from "./words.js";
const { sin, cos, min, max, hypot, atan2, PI } = Math;
export const RING = { x: -24.3, z: -54.6, r: 2.7 };
const STARTS = ["Good. Strike me. Three in a row, without stopping to admire them.", "Again. Wait for me this time. Let me come to you.", "Come, then. An old man needs the exercise."];
const WINS = ["Not bad. Your feet were listening.", "Better. Now do it without thinking.", "That keris has moved like that before. Whose was it?", "Ha! Go and eat something. You earned it."];
export const MOVES = {
  throw: { name: "Arm throw", line: "Block just in time, then strike. Scatters a group." },
  counter: { name: "Counter", line: "Dodge his blow, then strike. He cannot block it." },
  sweep: { name: "Leg sweep", line: "Strike while you block. It knocks him down." },
  stop: { name: "Stop kick", line: "Strike once, early in his swing, to stop it." },
  disarm: { name: "Disarm", line: "Block just in time, then strike. His weapon drops." }
};
const BOLD = { rush: 0.75, wary: -0.08 }, SHY = { rush: 1, wary: 0.06 };

export function learnt(text) {
  const [n, list] = `${text ?? 0}`.split(" "), skill = +n || 0;
  return { skill, moves: list ? list.split(",").filter((k) => MOVES[k]) : ["throw", "sweep"].slice(0, skill) };
}
export const choices = (s) => Object.keys(MOVES).filter((k) => !s.moves.includes(k)).slice(0, 3);

export function ring(S) {
  const { pier, mats } = S.kit, poles = new GB(), ropes = new GB(), g = new THREE.Group(), { x, z, r } = RING, at = (a, k = 1) => [x + sin(a) * r * k, z + cos(a) * r * k];
  const posts = Array.from({ length: 7 }, (_, i) => at(0.9 + i * 0.75));
  posts.forEach(([px, pz], i) => {
    const y = ground(px, pz);
    pier.pole(poles, "p" + i % 3, [px, y - 0.4, pz], [px, y + 0.78, pz], 0.5, [0.75, 0.66, 0.54], i);
    rope(ropes, wound([px, y + 0.6, pz], 0.06, 3, 0.024, i + 3), 0.011);
    if (i) {
      const [ax, az] = posts[i - 1];
      rope(ropes, sag([ax, ground(ax, az) + 0.64, az], [px, y + 0.64, pz], 0.07), 0.013);
    }
  });
  const disc = new THREE.CircleGeometry(r * 0.97, 48).rotateX(-PI / 2), P = disc.attributes.position, sand = new GB();
  for (let i = 0; i < P.count; i++) P.setY(i, ground(x + P.getX(i), z + P.getZ(i)) + 0.02);
  disc.computeVertexNormals();
  for (let i = 0, U = disc.attributes.uv; i < U.count; i++) U.setXY(i, U.getX(i) * 9, U.getY(i) * 9);
  sand.add(disc, mat4([x, 0, z]), { tint: [1.15, 0.92, 0.66] });
  const one = (gb, mat) => {
    const o = new THREE.InstancedMesh(gb.build(), mat, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.receiveShadow = o.castShadow = true;
    g.add(o);
  };
  one(poles, mats.pole);
  one(ropes, mats.rope);
  const floorMat = mats.sack;
  one(sand, floorMat);
  g.children[2].castShadow = false;
  return g;
}

export function lessons(s) {
  const { world } = s, { head, sum, nav, show } = aside("moves");
  let on = false;
  const close = () => {
    if (!on) return;
    on = world.halt = false;
    show(false);
    s.h.drop();
  };
  const list = panel({ nav, hero: { get padded() {
    return s.h?.padded;
  }, set padded(v) {
    s.h.padded = v;
  }, set pads(v) {
    s.h.pads = v;
  } }, on: () => on, back: close, start: close });
  return () => {
    const open = choices(s);
    if (!open.length) return spar(s);
    if (world.halt || world.paper) return;
    on = world.halt = true;
    s.h.drop();
    head.textContent = "Pak Damar";
    sum.textContent = say("Choose a move. Beat him to keep it.");
    show(true);
    list.fill([...open.map((k) => ({ label: MOVES[k].name, value: say(MOVES[k].line), go: () => (close(), spar(s, k)) })), { label: "Not now", go: close }], 0);
    list.wake();
  };
}

export function spar(s, move = null) {
  const { h, teacher } = s, { b } = teacher, n = min(3, s.skill), way = !move ? { rush: 1, wary: 0 } : move === "sweep" ? SHY : BOLD;
  s.trip = null;
  const f = teacher.f = foe({ kind: "teacher", b, puppet: teacher.puppet, hp: 10 + n * 3, full: 10 + n * 3, friendly: true, on: true, soft: 0.8, cd: 1.4, wary: 0.36 + 0.06 * n + way.wary, rush: (0.75 - 0.12 * n) * way.rush });
  s.bout = 1;
  s.lesson = move;
  s.shown = false;
  h.health = max(h.health, 0.6);
  f.beaten = () => finish(s, true);
  s.foes.push(f);
  s.target = f;
  enter(s);
  s.folk.hail(b.name, say(STARTS[move ? min(1, s.skill) : 2]), 4.2, b);
  if (move) h.tell?.(MOVES[move].line, 8);
}

export function praise(s, f) {
  f.hp -= 1;
  if (s.shown) return;
  s.shown = true;
  s.folk.hail(f.b.name, say("That is it. Again."), 2.4, f.b);
}

export function finish(s, won) {
  const { world, teacher, lesson } = s;
  if (!s.bout) return;
  s.bout = 0;
  s.lesson = null;
  const f = teacher.f, line = WINS[min(3, s.skill)];
  f.up = () => (remove(s, f), teacher.f = null);
  if (!won) {
    f.on = false;
    f.up();
    return;
  }
  s.h.done?.("spar");
  setTimeout(() => s.folk.hail(teacher.b.name, say(line), 4.6, teacher.b), 2600);
  if (lesson) {
    s.skill++;
    s.moves.push(lesson);
    try {
      localStorage.setItem("keris-silat", `${s.skill} ${s.moves}`);
    } catch {
    }
    const last = !choices(s).length;
    setTimeout(() => s.h.tell?.(say("You know a new move: %1.").replace("%1", say(MOVES[lesson].name)) + (last ? " " + say("Pak Damar has nothing more to teach you. Come back to spar.") : ""), 6, true), 5200);
  }
  world.trust = min(3, (world.trust || 0) + 0.5);
}

function homeward(s, b, to, out) {
  const n = s.nav?.();
  if (!n || out < 6 || n.straight(b, to, b.y)) return [to];
  const { way, gap } = n.route(b, to);
  return gap < 1 ? [...way, to] : [];
}

export function coach(s, cam, dt) {
  const { h, teacher } = s, { b } = teacher;
  const near = hypot(h.x - b.x, h.z - b.z);
  s.court.visible = hypot(h.x - RING.x, h.z - RING.z) < 26 * air.reach && cam.position.z < -20;
  if (s.ready) teacher.m.group.visible = !teacher.gone && near < 26 * air.reach && cam.position.z < -20;
  if (!teacher.f && s.ready && teacher.m.group.visible) {
    const home = { x: RING.x - 0.5, z: RING.z - 1.1 }, out = hypot(home.x - b.x, home.z - b.z);
    if (out > 6 && near > 22) Object.assign(b, home, { y: ground(home.x, home.z) }), s.trip = null;
    if (out < 0.15) s.trip = null;
    else s.trip ??= homeward(s, b, home, out);
    while (s.trip?.length > 1 && hypot(s.trip[0].x - b.x, s.trip[0].z - b.z) < 0.3) s.trip.shift();
    const { x: hx, z: hz } = s.trip?.[0] ?? b, e = hypot(hx - b.x, hz - b.z), y = e > 0.15 ? s.nav?.()?.stand(b.x, b.z, b.y) : null;
    if (Number.isFinite(y)) b.y += (y - b.y) * 0.4;
    teacher.v = e > 0.15 ? 1.3 : 0;
    if (e > 0.15) b.x += (hx - b.x) / e * 1.3 * dt, b.z += (hz - b.z) / e * 1.3 * dt;
    b.yaw += wrap((near < 7 ? atan2(h.x - b.x, h.z - b.z) : e > 0.15 ? atan2(hx - b.x, hz - b.z) : 0.5) - b.yaw) * min(1, dt * 4);
    if (near < 2.3 && !h.mode && !h.action && !(s.law?.level > 0)) h.offer = { text: say("Spar with Pak Damar"), label: "Spar", first: true, go: s.teach };
  }
}
