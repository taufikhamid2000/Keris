import { FLEET } from "./berths.js";
import { newShip, ride, toLocal } from "./float.js";
import { heading } from "./sail.js";
import { JONG, shape } from "./vessel.js";
import { say } from "./words.js";
const { abs, hypot, max, PI, sin, cos } = Math, NEAR = 235, SIZE = 26 / JONG.L;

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

export function traders({ S, kapal, group, towns, folk }) {
  const f = shape(JONG), kinds = {}, list = FLEET.map((o) => ({ ...o, b: newShip({ x: o.x, z: o.z, hd: o.a - PI, sail: +!o.docked }), near: false, far: 1e9, person: { name: say(MASTERS[o.kind].name), tall: 1.6, x: o.x, y: 3, z: o.z }, told: -99 }));
  let said = 0;
  const side = (o, b) => {
    const [u, v] = toLocal(o.b, b.x, b.z);
    return hypot(max(0, abs(u) - 3.7 * o.s), max(0, abs(v) - 12.6 * o.s));
  };
  return {
    list,
    beside: (b, reach = 19) => list.find((o) => o.near && !o.docked && side(o, b) < reach) ?? null,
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
