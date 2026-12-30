import * as THREE from "three";
import { deckY, toLocal, toWorld, WATER } from "./float.js";
import { box } from "./istana.js";
import { GB } from "./kit.js";
import { mix } from "./sums.js";
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math, V3 = THREE.Vector3, AWAY = -1000, WIDE = 0.46;

export function decking(world, k, f) {
  const fences = [], posts = [], me = { b: null }, plate = { x0: 0, x1: 0, z0: 0, z1: 0, y: -99, deck: true, at: (x, z) => {
    if (!me.b) return -Infinity;
    const [u, v] = toLocal(me.b, x, z), y = f.floorAt(u, v);
    return y === -Infinity ? y : deckY(me.b, f, u, v);
  } };
  const fence = (x0, z0, x1, z1, top, thick = 0.06, more = {}) => {
    const o = { x: 0, z: 0, hx: thick, hz: hypot(x1 - x0, z1 - z0) / 2 + 0.03, a: 0, y0: AWAY, y1: AWAY, mine: true, lx: (x0 + x1) / 2, lz: (z0 + z1) / 2, la: atan2(x1 - x0, z1 - z0), top, low: -1.15, ...more };
    fences.push(o);
    return o;
  };
  for (const s of [-1, 1]) {
    const cuts = [...Array.from({ length: 13 }, (_, i) => mix(-f.H * 0.965, f.H * 0.965, i / 12)), ...k.gap].sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) {
      const p = cuts[i - 1], q = cuts[i], m = (p + q) / 2;
      if (q - p > 0.05) fence(s * (f.half(p) - 0.04), p, s * (f.half(q) - 0.04), q, m > k.gap[0] && m < k.gap[1] ? f.deck(m) - 0.03 : f.rail(m));
    }
  }
  const { cabin: c } = k, post = (o) => posts.push({ x: 0, z: 0, y0: AWAY, y1: AWAY, mine: true, ...o });
  fence(0, c.z0 - 0.1, 0, c.z1 + 0.1, f.deck((c.z0 + c.z1) / 2) + c.h + 0.32, c.w + 0.1);
  for (const m of k.masts) post({ r: 0.19, closed: true, lx: 0, lz: m.z, top: f.deck(m.z) + m.h, low: f.deck(m.z) - 0.2 });
  for (const s of [-1, 1]) for (const z of k.oars) post({ r: 0.3, person: true, lx: s * (f.half(z + 0.42) - 0.72), lz: z + 0.42, top: f.deck(z) + 1.05, low: f.deck(z) });
  return {
    fence, plate,
    join() {
      world.boxes.push(...fences);
      world.circles.push(...posts);
      world.floors.push(plate);
    },
    settle(b, near) {
      me.b = near ? b : null;
      plate.y = near ? 0 : -99;
      if (!near) {
        for (const s of [...fences, ...posts]) s.y0 = s.y1 = AWAY;
        return;
      }
      const a = b.hd + PI, sp = sin(b.pitch), sr = sin(b.roll);
      for (const s of [...fences, ...posts]) {
        const [x, z] = toWorld(b, s.lx, s.lz), up = WATER + b.y - sp * s.lz + sr * s.lx;
        s.x = x;
        s.z = z;
        s.y0 = up + s.low;
        s.y1 = up + s.top;
        if (s.la !== undefined) s.a = a + s.la;
      }
      const r = k.L / 2 + 0.2, u = abs(sin(b.hd)), v = abs(cos(b.hd)), ex = r * u + k.B / 2 * v + 0.2, ez = r * v + k.B / 2 * u + 0.2;
      Object.assign(plate, { x0: b.x - ex, x1: b.x + ex, z0: b.z - ez, z1: b.z + ez });
    }
  };
}

export function gangplank(world, group) {
  const from = new V3(), to = new V3(), way = new V3(), up = new V3(0, 1, 0), side = new V3(), m4 = new THREE.Matrix4(), floor = { x0: 0, x1: 0, z0: 0, z1: 0, y: -99, at(x, z) {
    const l = hypot(to.x - from.x, to.z - from.z) || 1, ux = (to.x - from.x) / l, uz = (to.z - from.z) / l, t = (x - from.x) * ux + (z - from.z) * uz, w = (x - from.x) * uz - (z - from.z) * ux;
    return abs(w) > WIDE || t < -0.25 || t > l + 0.25 ? -Infinity : mix(from.y, to.y, max(0, min(1, t / l)));
  } };
  world.floors.push(floor);
  let mesh = null;
  return {
    get out() {
      return !!mesh?.visible;
    },
    lay(a, b, wood) {
      if (!mesh) {
        const gb = new GB();
        for (const o of [-0.3, 0, 0.3]) box(gb, o, -0.035, 0, 0.28, 0.05, 1, [1, 0.82, 0.6].map((v) => v * (0.9 + o * 0.3)));
        for (const o of [-0.36, 0, 0.36]) box(gb, 0, 0.005, o, 0.9, 0.05, 0.035, [0.6, 0.46, 0.32]);
        mesh = new THREE.InstancedMesh(gb.build(), wood, 1);
        mesh.setMatrixAt(0, m4.identity());
        mesh.setColorAt(0, new THREE.Color(1, 1, 1));
        Object.assign(mesh, { castShadow: true, receiveShadow: true, frustumCulled: false, matrixAutoUpdate: false });
        group.add(mesh);
      }
      mesh.visible = true;
      from.copy(a);
      to.copy(b);
      way.subVectors(to, from);
      const l = way.length() + 0.5;
      way.normalize();
      side.crossVectors(up, way).normalize();
      mesh.matrix.makeBasis(side, way.clone().cross(side), way.clone().multiplyScalar(l)).setPosition((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
      mesh.matrixWorldNeedsUpdate = true;
      Object.assign(floor, { x0: min(a.x, b.x) - WIDE, x1: max(a.x, b.x) + WIDE, z0: min(a.z, b.z) - WIDE, z1: max(a.z, b.z) + WIDE, y: 0 });
    },
    lift() {
      floor.y = -99;
      Object.assign(floor, { x0: 0, x1: 0, z0: 0, z1: 0 });
      if (mesh) mesh.visible = false;
    }
  };
}
