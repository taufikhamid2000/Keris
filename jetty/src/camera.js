import { Vector3 } from "three";
const { sin, cos, min, max, hypot } = Math, FAR = 3, TALL = 1.46, SIDE = 0.52;
const ease = (a, b, k) => a + (b - a) * min(1, k);

export function camera(p) {
  const big = Object.assign(Object.create(p), { solids: p.solids.filter((s) => !s.person && (s.r ?? max(s.hx, s.hz)) >= 0.3) });
  const thatch = (x, y, z) => p.w.roofs.some((r) => x > r.x0 - 0.3 && x < r.x1 + 0.3 && z > r.z0 - 0.3 && z < r.z1 + 0.3 && y > r.h(x) - 0.5 && y < r.h(x) + 0.3);
  const open = (x, y, z) => big.clear(x, y, z) && !thatch(x, y, z);
  const head = new Vector3();
  let side = SIDE, boom = FAR, eye = 0;
  return (cam, dt) => {
    const k = dt || 9, rx = cos(p.yaw), rz = -sin(p.yaw);
    const cx = -sin(p.yaw) * cos(p.pitch), cy = sin(p.pitch), cz = -cos(p.yaw) * cos(p.pitch);
    const tall = p.action ? p.hero.bone.head.getWorldPosition(head).y - p.feet - 0.05 : TALL;
    const goal = p.feet + max(0.75, min(TALL, tall));
    eye = ease(eye, goal, k * (goal < eye ? 24 : 9));
    const at = (s, d) => [p.x + rx * s - cx * d, eye - cy * d, p.z + rz * s - cz * d];
    let want = SIDE;
    while (want > 0.05 && !(open(...at(want, 0)) && [0, 0.35, 0.7].every((n) => p.clear(...at(want, max(0.3, boom - n)))))) want -= 0.08;
    side = ease(side, want, k * 8);
    let room = 0.3;
    while (room < FAR && open(...at(side, room + 0.1))) room += 0.1;
    let far = room;
    while (far > 0.6 && !p.clear(...at(side, far))) far -= 0.1;
    boom = min(room, ease(boom, far, k * (far < boom ? 12 : 6)));
    const [x, y, z] = at(side, boom);
    cam.position.set(x, max(y, p.feet + 0.25), z);
    const [tx, ty, tz] = at(side, -6);
    cam.lookAt(tx, ty, tz);
    p.me.body.visible = hypot(boom, side) > 0.75;
  };
}
