import * as THREE from "three";
import { enter } from "./bout.js";
import { foe, remove } from "./foes.js";
import { air } from "./hours.js";
import { GB, mat4, rope, sag, wrap as wound } from "./kit.js";
import { ground } from "./land.js";
import { wrap } from "./sums.js";
import { say } from "./words.js";
const { sin, cos, min, max, hypot, atan2, PI } = Math;
export const RING = { x: -24.3, z: -54.6, r: 2.7 };
const LESSONS = [
  { start: "Good. Strike me. Three in a row, without stopping to admire them.", win: "Not bad. Now you may learn to take an arm. Block just before I hit you, then strike.", skill: "New: block at the last moment, then strike to throw him" },
  { start: "Again. Wait for me this time. Let me come to you.", win: "Better. Here is the sweep. Hold your guard and strike low.", skill: "New: strike while blocking to sweep his legs" },
  { start: "Now draw the keris. I will not go easy.", win: "That keris has moved like that before. Whose was it?", skill: "Pak Damar has nothing more to teach you. Come back to spar." },
  { start: "Come, then. An old man needs the exercise.", win: "Ha! Go and eat something. You earned it.", skill: "" }
];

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

export function spar(s) {
  const { h, teacher } = s, { b } = teacher, f = teacher.f = foe({ kind: "teacher", b, puppet: teacher.puppet, hp: 10 + min(3, s.skill) * 3, full: 10 + min(3, s.skill) * 3, friendly: true, on: true, soft: 0.8, cd: 1.4, wary: 0.36 + 0.06 * min(3, s.skill), rush: 0.75 - 0.12 * min(3, s.skill) });
  s.bout = 1;
  h.health = max(h.health, 0.6);
  f.beaten = () => finish(s, true);
  s.foes.push(f);
  s.target = f;
  enter(s);
  s.folk.hail(b.name, say(LESSONS[min(3, s.skill)].start), 4.2, b);
}

export function finish(s, won) {
  const { world, teacher } = s;
  if (!s.bout) return;
  s.bout = 0;
  const f = teacher.f, lesson = LESSONS[min(3, s.skill)];
  f.up = () => (remove(s, f), teacher.f = null);
  if (!won) {
    f.on = false;
    f.up();
    return;
  }
  setTimeout(() => s.folk.hail(teacher.b.name, say(lesson.win), 4.6, teacher.b), 2600);
  if (s.skill < 3) {
    s.skill++;
    try {
      localStorage.setItem("keris-silat", s.skill);
    } catch {
    }
  }
  if (lesson.skill) setTimeout(() => s.h.tell?.(lesson.skill, 6), 5200);
  world.trust = min(3, (world.trust || 0) + 0.5);
}

export function coach(s, cam, dt) {
  const { h, teacher } = s, { b } = teacher;
  const near = hypot(h.x - b.x, h.z - b.z);
  s.court.visible = hypot(h.x - RING.x, h.z - RING.z) < 26 * air.reach && cam.position.z < -20;
  if (s.ready) teacher.m.group.visible = !teacher.gone && near < 26 * air.reach && cam.position.z < -20;
  if (!teacher.f && s.ready && teacher.m.group.visible) {
    const hx = RING.x - 0.5, hz = RING.z - 1.1, e0 = hypot(hx - b.x, hz - b.z), e = e0 > 6 ? 0 : e0;
    if (e0 > 6 && near > 22) Object.assign(b, { x: hx, z: hz, y: ground(hx, hz) });
    teacher.v = e > 0.15 ? 1.3 : 0;
    if (e > 0.15) b.x += (hx - b.x) / e * 1.3 * dt, b.z += (hz - b.z) / e * 1.3 * dt;
    b.yaw += wrap((near < 7 ? atan2(h.x - b.x, h.z - b.z) : e > 0.15 ? atan2(hx - b.x, hz - b.z) : 0.5) - b.yaw) * min(1, dt * 4);
    if (near < 2.3 && e0 < 6 && !h.mode && !h.action && !(s.law?.level > 0)) h.offer = { text: say("Spar with Pak Damar"), label: "Spar", first: true, go: () => spar(s) };
  }
}
