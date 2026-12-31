import { Vector3 } from "three";
import { WATER, BED } from "./swim.js";
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math, FAR = 3, TALL = 1.46, SIDE = 0.52;
const ease = (a, b, k) => a + (b - a) * min(1, k);

export const stout = (p) => {
  let seen = null, big = null;
  return () => {
    const a = p.around(0);
    if (seen !== a.solids) seen = a.solids, big = Object.create(a, { solids: { value: seen.filter((s) => !s.person && (s.r ?? max(s.hx, s.hz)) >= 0.3) } });
    return big;
  };
};
const FOOT = { wait: 1.5, ramp: 1, rate: 1.6, most: 1.4, wide: 2.4 }, MOUNT = { wait: 0.6, ramp: 0.6, rate: 2.4, most: 2.2, wide: PI };
export function behind(p, dt) {
  const name = p.mode?.name, rides = name === "ride", a = rides ? MOUNT : FOOT;
  if (p.action || p.mode && !rides && name !== "swim" || p.looked < a.wait || (rides ? p.trot : p.speed) < 0.3) return 0;
  const off = atan2(sin(p.heading + PI - p.yaw), cos(p.heading + PI - p.yaw));
  return abs(off) > a.wide ? 0 : max(-a.most, min(a.most, off * a.rate)) * dt * min(1, (p.looked - a.wait) / a.ramp);
}
export function camera(p) {
  const wide = stout(p), country = p.w.floors.find((f) => f.country);
  let big = wide(), all = p.around(0);
  const thatch = (x, y, z) => all.w.roofs.some((r) => x > r.x0 - 0.3 && x < r.x1 + 0.3 && z > r.z0 - 0.3 && z < r.z1 + 0.3 && y > r.h(x, z) - 0.5 && y < r.h(x, z) + 0.3);
  let low = 0.2, high = 99, wet = false;
  const plank = (x, y, z) => wet && all.w.floors.some((f) => {
    const h = f.at ? f.at(x, z) : f.y;
    return y > h - 0.35 && y < h + 0.2 && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1;
  });
  const clear = (q, x, y, z) => y >= low && y <= high && !(y < country?.at(x, z) + 0.2) && !q.hits(x, z, y - 0.13, 0.13, 0.26) && !plank(x, y, z);
  const open = (x, y, z) => clear(big, x, y, z) && !thatch(x, y, z);
  const head = new Vector3();
  let side = SIDE, boom = FAR, eye = 0, was = p.yaw, calm = 9;
  return (cam, dt) => {
    big = wide();
    all = p.around(0);
    calm = abs(p.yaw - was) > 1e-4 ? 0 : calm + dt;
    if (p.action?.name === "scale" && calm > 1.2 && p.speed > 0.2) {
      const off = p.heading + PI - p.yaw;
      p.yaw += atan2(sin(off), cos(off)) * min(1, dt * 1.4);
    }
    p.looked += dt;
    p.yaw += behind(p, dt);
    was = p.yaw;
    const k = dt || 9, rx = cos(p.yaw), rz = -sin(p.yaw);
    const cx = -sin(p.yaw) * cos(p.pitch), cy = sin(p.pitch), cz = -cos(p.yaw) * cos(p.pitch);
    const swims = p.mode?.name === "swim", under = swims && p.mode.under;
    wet = p.feet < -0.2;
    low = under ? BED + 0.25 : wet ? WATER + 0.25 : 0.2;
    high = under ? WATER - 0.18 : 99;
    const tall = p.action || p.mode?.low ? p.hero.bone.head.getWorldPosition(head).y - p.feet - 0.05 : TALL;
    const goal = under ? max(low + 0.2, min(high - 0.15, p.feet + 1.4)) : max(wet ? WATER + 0.62 : -99, p.feet + max(0.75, min(TALL, tall)));
    eye = ease(eye, goal, k * (goal < eye ? 24 : 9));
    const at = (s, d) => [p.x + rx * s - cx * d, eye - cy * d, p.z + rz * s - cz * d];
    let want = SIDE;
    while (want > 0.05 && !(open(...at(want, 0)) && [0, 0.35, 0.7].every((n) => clear(all, ...at(want, max(0.3, boom - n)))))) want -= 0.08;
    side = ease(side, want, k * 8);
    let room = 0.3;
    while (room < FAR && open(...at(side, room + 0.1))) room += 0.1;
    let far = room;
    while (far > 0.6 && !clear(all, ...at(side, far))) far -= 0.1;
    boom = min(room, ease(boom, far, k * (far < boom ? 12 : 6)));
    const [x, y, z] = at(side, boom);
    cam.position.set(x, wet ? max(low, min(high, y)) : max(y, p.feet + 0.25), z);
    const [tx, ty, tz] = at(side, -6);
    cam.lookAt(tx, ty, tz);
    p.me.body.visible = hypot(boom, side) > 0.75;
  };
}
