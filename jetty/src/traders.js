import { FLEET } from "./berths.js";
import { newShip, ride, toLocal, WATER } from "./float.js";
import { heading } from "./sail.js";
import { ss, wrap } from "./sums.js";
import { JONG, shape } from "./vessel.js";
import { say } from "./words.js";
import { Matrix4 } from "three";
const { abs, atan2, hypot, max, min, PI, sin, cos } = Math, NEAR = 235, SIZE = 26 / JONG.L;

export const MASTERS = {
  java: { name: "Nakhoda Wirya, captain from Tuban", calls: ["Rice, nutmeg, cloves! Come alongside!", "You bring cloth? In Java they fight over cloth."] },
  cambay: { name: "Malik Yusuf, captain from Cambay", calls: ["Cloth from Cambay, every colour God made!", "Cloves and nutmeg? I take all you have."] },
  china: { name: "Captain Chen, from Guangdong", calls: ["Blue and white bowls, not one cracked. Almost none.", "We want pepper. Always pepper."] }
};
const PAINT = {
  java: { sail: [1.05, 0.84, 0.58], mark: { at: [0, 8], color: [0.62, 0.16, 0.1] }, flag: [0.62, 0.05, 0.03] },
  cambay: { sail: [1.5, 1.45, 1.35], flag: [0.05, 0.28, 0.12], trim: "green" },
  china: { sail: [0.78, 0.46, 0.3], mark: { at: [1, 3, 5, 7], color: [0.62, 0.34, 0.22] }, flag: [0.8, 0.5, 0.06] }
};
const STAND = [[0.4, 10.4, 0.3], [-2.4, 7.2, -1.4], [2.2, 4.4, 1.3], [-2.6, 2.6, -1.6], [2.9, 0.4, 1.6], [0.5, -9.4, 0], [-1.5, -10.4, -0.6]];
const CLOTH = [[0.72, 0.6, 0.48], [0.5, 0.56, 0.62], [0.78, 0.44, 0.34], [0.6, 0.6, 0.44], [0.88, 0.8, 0.66]], TONE = [[0.9, 0.82, 0.75], [0.78, 0.7, 0.63], [0.98, 0.91, 0.84]];

export const TIDE = { stay: 200, out: 80, away: 90, in: 85 }, ROUND = TIDE.stay + TIDE.out + TIDE.away + TIDE.in;
const curve = (P, t) => {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t], sum = (w, i) => P.reduce((a, p, j) => a + p[i] * w[j], 0);
  return { x: sum(k, 0), z: sum(k, 1), hd: atan2(-sum(d, 0), -sum(d, 1)) };
};
const ahead = ({ x, z }, hd, n) => [x - sin(hd) * n, z - cos(hd) * n];
export function voyage({ berth, out }, clock) {
  let t = clock % ROUND;
  const quay = [berth.x, berth.z], sea = [out.x, out.z];
  if (t < TIDE.stay) return { x: berth.x, z: berth.z, hd: 0, sail: 0, state: "moored" };
  if ((t -= TIDE.stay) < TIDE.out) {
    const u = t / TIDE.out, back = 34;
    if (u < 0.4) return { x: berth.x, z: berth.z + back * ss(0, 0.4, u) * 0.999, hd: 0, sail: 0, state: "leaving" };
    const v = (u - 0.4) / 0.6, from = [quay[0], quay[1] + back], p = curve([from, [from[0], from[1] + 18], ahead(out, out.back, -34), sea], v * v * (1.7 - 0.7 * v));
    return { ...p, hd: wrap(wrap(p.hd) * ss(0, 0.55, v)), sail: ss(0.35, 0.7, v), state: "leaving" };
  }
  if ((t -= TIDE.out) < TIDE.away) {
    const u = t / TIDE.away;
    return { x: out.x, z: out.z, hd: wrap(out.back + wrap(out.hd - out.back) * ss(0.1, 0.9, u)), sail: 0.15, state: "away" };
  }
  const u = (t - TIDE.away) / TIDE.in, p = curve([sea, ahead(out, out.hd, 34), [quay[0], quay[1] + 46], quay], min(1, 1 - (1 - u) ** 1.7));
  return { ...p, sail: 1 - ss(0.35, 0.6, u), state: "coming" };
}

export function traders({ S, world, kapal, group, towns, folk }) {
  const f = shape(JONG), kinds = {}, list = FLEET.map((o) => ({ ...o, b: newShip({ x: o.x, z: o.z, hd: o.a - PI, sail: +!o.docked }), near: false, far: 1e9, person: { name: say(MASTERS[o.kind].name), tall: 1.6, x: o.x, y: 3, z: o.z }, told: -99 }));
  const moving = list.filter((o) => o.docked), none = new Matrix4().makeScale(0, 0, 0), all = new Matrix4();
  for (const [i, o] of moving.entries()) {
    Object.assign(o, { berth: { x: o.x, z: o.z }, late: i * 170, state: "moored", said: 0 });
    world?.boxes.push(o.block = { x: o.x, z: o.z, hx: 3.6 * o.s, hz: 12.6 * o.s, a: 0, y0: WATER - 2, y1: WATER + 3.4 * o.s });
  }
  const sail = (clock, dt) => {
    for (const o of moving) {
      const p = voyage(o, clock + o.late), { b } = o, sea = FLEET[o.i];
      b.speed = dt > 0 ? hypot(p.x - b.x, p.z - b.z) / dt : 0;
      Object.assign(b, { x: p.x, z: p.z, hd: p.hd, sail: p.sail });
      Object.assign(o, { x: p.x, z: p.z });
      Object.assign(o.block, { x: p.x, z: p.z, a: heading(p.hd) });
      Object.assign(sea, { x: p.x, z: p.z, a: p.hd + PI });
      if (sea.lines && o.tied !== (p.state === "moored")) {
        o.tied = p.state === "moored";
        sea.lines.setMatrixAt(0, o.tied ? all : none);
        sea.lines.instanceMatrix.needsUpdate = true;
      }
      o.state = p.state;
      if (!o.near && clock - o.said > 0.5 && p.state !== "moored") o.said = clock, towns()?.swap(o.i, false);
    }
  };
  let said = 0;
  const side = (o, b) => {
    const [u, v] = toLocal(o.b, b.x, b.z);
    return hypot(max(0, abs(u) - 3.7 * o.s), max(0, abs(v) - 12.6 * o.s));
  };
  return {
    list,
    beside: (b, reach = 19) => list.find((o) => o.near && (!o.docked || o.state === "away") && side(o, b) < reach) ?? null,
    hail(o, clock) {
      if (clock - o.told < 100) return;
      o.told = clock;
      const { calls } = MASTERS[o.kind];
      folk.hail(o.person.name, say(calls[said++ % calls.length]), 4, o.person);
    },
    crowd(pool) {
      for (const o of list) {
        const hull = kinds[o.i];
        if (!o.near || o.far > 130 || !hull.group.visible) continue;
        const k = 1 / (SIZE * o.s);
        STAND.forEach(([x, z, yaw], i) => pool.add(i, "stand", hull.group.matrixWorld, [x, f.floorAt(x, z), z], yaw, CLOTH[(i + o.i) % 5], TONE[(i + o.i) % 3], k));
      }
    },
    update(cam, wind, clock, dt) {
      sail(clock, dt);
      for (const o of list) {
        o.far = hypot(cam.position.x - o.x, cam.position.z - o.z);
        const near = o.far < NEAR && !!kapal.yard;
        if (near && !kinds[o.i]) {
          const hull = kinds[o.i] = kapal.yard.make(JONG, PAINT[o.kind]);
          if (PAINT[o.kind].trim) hull.dress(PAINT[o.kind]);
          group.add(hull.group);
          S.hideInDeck.push(hull.group);
          S.hideInWater.push(...hull.small);
          towns()?.hang(...hull.lamps);
        }
        if (near !== o.near) {
          o.near = near;
          o.swapped = false;
          if (!near && kinds[o.i]) {
            kinds[o.i].group.visible = false;
            for (const l of kinds[o.i].lamps) l.p.y = -99;
          }
        }
        o.swapped ||= !!towns()?.swap(o.i, near);
        if (!near) continue;
        const hull = kinds[o.i], { b } = o;
        ride(b, JONG, dt, null);
        hull.group.scale.setScalar(SIZE * o.s);
        hull.place(b, { to: heading(b.hd) + 0.5, force: 0.4 * wind.force }, clock + o.i, dt, { cam });
        Object.assign(o.person, { x: b.x + sin(heading(b.hd)) * 9, y: 2.4 * o.s, z: b.z + cos(heading(b.hd)) * 9 });
      }
    }
  };
}
