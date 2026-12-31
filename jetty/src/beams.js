import * as THREE from "three";
import { palace } from "./istana.js";
import { BEAMS, CX, CZ, END, FL, HATCH, LOFT, place, TOP } from "./floorplan.js";
import { MOVES } from "./parkour.js";
const { min, max, abs, sin, cos, hypot, sign, floor, PI } = Math, V3 = THREE.Vector3;
const RUNGS = [[-5.45, 0], [-5.3, 0], [-4.62, 5.4], [-4.5, 6.35], [-4.2, 6.68], [-3.45, LOFT]].map(([z, y]) => new V3(CX + HATCH.x, TOP + FL + y, CZ + z));
const LENGTHS = RUNGS.reduce((a, p, i) => i ? [...a, a[i - 1] + p.distanceTo(RUNGS[i - 1])] : [0], []), LONG = LENGTHS.at(-1), GRIP = [[-1, 1], [0.02, 0.64], [0.32, 0.5], [0.75, 0.34], [1.25, 0.16], [1.8, 0]];
const read = (t, x) => {
  let i = 1;
  while (i < t.length - 1 && x > t[i][0]) i++;
  const [a, b] = t[i - 1], [c, d] = t[i];
  return b + (d - b) * min(1, max(0, (x - a) / (c - a)));
};

const rungs = (hero, isUp) => {
  let t = isUp ? 0 : LONG;
  const pos = new V3(), off = new V3(), edge = new V3(), along = () => {
    let i = 1;
    while (i < RUNGS.length - 1 && t > LENGTHS[i]) i++;
    return pos.lerpVectors(RUNGS[i - 1], RUNGS[i], (t - LENGTHS[i - 1]) / (LENGTHS[i] - LENGTHS[i - 1]));
  };
  off.set(hero.x, hero.feet, hero.z).sub(along());
  hero.rung = true;
  return {
    name: "ladder",
    step(p, input, dt) {
      const pace = hypot(input.dx, input.dz), d = pace && abs(input.dz) > pace * 0.3 ? sign(input.dz) * min(pace, 1.7 * dt) : 0;
      t = min(LONG, max(0, t + d));
      off.multiplyScalar(max(0, 1 - dt * 7));
      p.heading = 0;
      along().add(off);
      Object.assign(p, { x: pos.x, z: pos.z, feet: pos.y });
      if (d && (t === 0 || t === LONG)) {
        along();
        Object.assign(p, { x: pos.x, z: pos.z, feet: pos.y });
        p.feet = p.floor(pos.x, pos.z, pos.y + 0.05);
        p.mode = null;
        p.rung = false;
      }
      return abs(d);
    },
    pose(p) {
      const low = RUNGS[0].y, high = RUNGS.at(-1).y, last = LENGTHS.at(-2), rung = min(high, low + floor((p.feet - low) / 0.6) * 0.6 + 1.8), end = t > last ? (t - last) / (LONG - last) : 0;
      edge.set(p.x, rung, p.z + 0.32);
      p.hero.act("pull", max(read(GRIP, rung - p.feet), 0.64 + 0.36 * end - (end ? 0 : 1)), edge);
    }
  };
};

const side = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export const swing = (p, b, a) => {
  side.set(cos(p.turned), 0, -sin(p.turned));
  b.parent.getWorldQuaternion(qa);
  qb.setFromAxisAngle(side, a);
  b.quaternion.premultiply(qa).premultiply(qb).premultiply(qa.invert());
};

export const crouch = () => {
  let fresh = true, gait = 0;
  return {
    name: "crouch",
    under: true,
    step(p, input, dt) {
      if (!palace.loft(p) || !fresh && (input.up || input.down)) {
        p.mode = null;
        return 0;
      }
      fresh = false;
      const k = input.run ? 0.35 : 0.5, d = p.advance(dt, input.dx * k, input.dz * k, false, null);
      gait += d * 6;
      return d;
    },
    pose(p) {
      p.hero.act("land", 0.6, null);
      const go = min(1, p.speed) * 0.4, { bone } = p.hero;
      if (go < 0.02) return;
      for (const [s, n] of [[1, "l"], [-1, "r"]]) {
        swing(p, bone["thigh_" + n], s * go * sin(gait));
        bone["thigh_" + n].updateMatrixWorld(true);
        swing(p, bone["calf_" + n], max(0, s * cos(gait)) * go);
      }
    }
  };
};

export const onBeam = (h) => palace.loft(h) && h.x - CX > -END + 0.35 && !h.mode?.rung;
export const drop = (hero) => {
  const feet = hero.feet, over = (x, z) => BEAMS.some(([x0, x1, z0, z1]) => x - CX > x0 && x - CX < x1 && z - CZ > z0 && z - CZ < z1);
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const facing = hero.heading + turn * PI / 4, dx = sin(facing), dz = cos(facing), to = (d, y, f = facing) => ({ x: hero.x + dx * d, y, z: hero.z + dz * d, facing: f });
    let d = 0;
    while (d < 0.9 && over(hero.x + dx * d, hero.z + dz * d)) d += 0.02;
    if (d > 0.62 || over(hero.x + dx * (d + 0.6), hero.z + dz * (d + 0.6))) continue;
    const down = to(d + 0.32, 0), y = down.y = hero.floor(down.x, down.z, TOP + FL + 1.5), edge = to(d, feet), grip = to(d + 0.32, feet - 2, facing + PI), end = { ...down, facing: facing + PI };
    const m = (name, from, dest = from, extra) => ({ name, from, to: dest, seconds: MOVES[name].seconds, ...extra });
    if (hero.start(m("fall", to(0, feet), grip, { via: to(d + 0.25, feet + 0.04), edge }), m("catch", grip, grip, { edge }), m("hang", grip, grip, { edge, seconds: 0.6 }), m("fall", grip, end, { seconds: 0.95 }), m("land", end))) {
      hero.mode = null;
      return;
    }
  }
};

export const ladder = (hero, input) => {
  const p = place(hero), pace = hypot(input.dx, input.dz);
  if (abs(p.x - HATCH.x) >= 0.5 || !pace) return null;
  const go = input.dz / pace;
  if (go > 0.6 && abs(p.y) < 0.35 && p.z > -5.6 && p.z < -4.9 || go > 0.6 && abs(p.y) < 0.35 && abs(p.z + 5.45) < 0.2) return rungs(hero, true);
  if (go < -0.6 && abs(p.y - LOFT) < 0.35 && p.z < -3.3 && p.z > -4) return rungs(hero, false);
  return null;
};
