import * as THREE from "three";
import { rng } from "./noise.js";
import { GB, mat4 } from "./kit.js";
const { sin, cos, max, min, abs, atan2, hypot, PI } = Math, V3 = THREE.Vector3, M4 = THREE.Matrix4;
const wrap = (a) => atan2(sin(a), cos(a));

const egg = (gb, p, s, tint, rx = 0) => gb.add(new THREE.SphereGeometry(1, 12, 8), mat4(p, 0, s, rx), { tint });

function shapes() {
  const body = new GB(), head = new GB(), leg = new GB();
  egg(body, [0, 0.22, -0.01], [0.095, 0.1, 0.145], [1, 1, 1], -0.2);
  egg(body, [0, 0.24, 0.08], [0.07, 0.09, 0.075], [1.1, 1.05, 1]);
  for (const s of [-1, 1]) egg(body, [s * 0.082, 0.23, -0.03], [0.026, 0.066, 0.115], [0.7, 0.65, 0.6], -0.15);
  for (const [x, a] of [[-0.02, 0.8], [0, 1], [0.022, 0.65]]) egg(body, [x, 0.33, -0.18], [0.013, 0.1, 0.04], [0.16, 0.2, 0.15], -a);
  egg(head, [0, -0.02, -0.01], [0.042, 0.085, 0.045], [1.15, 1.05, 0.9], 0.3);
  egg(head, [0, 0.055, 0.025], [0.034, 0.038, 0.042], [1, 0.9, 0.8]);
  egg(head, [0, 0.1, 0.02], [0.007, 0.024, 0.034], [3.2, 0.25, 0.15]);
  egg(head, [0, 0.02, 0.06], [0.009, 0.02, 0.01], [3.2, 0.25, 0.15]);
  head.add(new THREE.ConeGeometry(0.012, 0.045, 5), mat4([0, 0.05, 0.08], 0, 1, PI / 2), { tint: [2.4, 1.6, 0.5] });
  leg.add(new THREE.CylinderGeometry(0.008, 0.007, 0.14, 5), mat4([0, -0.07, 0]), { tint: [2.2, 1.5, 0.5] });
  for (const a of [-0.5, 0, 0.5]) leg.add(new THREE.CylinderGeometry(0.004, 0.006, 0.06, 4), mat4([sin(a) * 0.025, -0.136, cos(a) * 0.025], a, 1, PI / 2), { tint: [2.2, 1.5, 0.5] });
  return [body, head, leg].map((g) => g.build());
}

export function hens(yards, mat, ground) {
  const r = rng(77), flock = yards.map(([hx, hz], i) => ({ hx, hz, x: hx + r() * 2 - 1, z: hz + r() * 2 - 1, yaw: r() * 6.3, act: "peck", t: r() * 3, tx: hx, tz: hz, n: r() * 6, s: 0.92 + r() * 0.2 }));
  const COAT = [[0.95, 0.42, 0.18], [1.5, 1.35, 1.1], [0.6, 0.27, 0.13], [0.95, 0.42, 0.18], [0.3, 0.24, 0.2], [0.8, 0.5, 0.25]];
  const [body, head, leg] = shapes().map((g, k) => {
    const o = new THREE.InstancedMesh(g, mat, flock.length * (k === 2 ? 2 : 1));
    for (let i = 0; i < o.count; i++) o.setColorAt(i, new THREE.Color(...k === 2 ? [1, 1, 1] : COAT[i % COAT.length]));
    o.frustumCulled = false;
    o.receiveShadow = true;
    return o;
  });
  const m = new M4(), q = new M4();
  const step = (hero, dt) => {
    const ok = (x, z) => ground(x, z) > -0.25 && !hero.hits(x, z, ground(x, z), 0.16, 0.3);
    flock.forEach((h, i) => {
      h.n += dt;
      h.t -= dt;
      const d = hypot(h.x - hero.x, h.z - hero.z);
      if (d < 2 + min(5, (hero.w.riding ? 1.5 : 0) + (hero.rush || 0) * 4) && h.act !== "run" && abs(hero.feet - ground(h.x, h.z)) < 1) {
        if (hero.w.riding || hero.speed > 3) h.fly = 0.9, hero.heard?.push("cluck");
        h.act = "run";
        h.t = 1.2 + r() * 0.6;
        h.yaw = atan2(h.x - hero.x, h.z - hero.z) + (r() - 0.5) * 0.8;
      }
      if (h.t <= 0) {
        h.act = r() < 0.5 ? "walk" : "peck";
        h.t = 1.5 + r() * 3;
        const a = r() * 6.28, k = r() * 3;
        h.tx = h.hx + cos(a) * k;
        h.tz = h.hz + sin(a) * k;
      }
      const run = h.act === "run", go = h.act !== "peck";
      if (h.act === "walk") {
        h.yaw += max(-4 * dt, min(4 * dt, wrap(atan2(h.tx - h.x, h.tz - h.z) - h.yaw)));
        if (hypot(h.tx - h.x, h.tz - h.z) < 0.3) h.t = 0;
      }
      if (go) {
        h.fly = max(0, (h.fly ?? 0) - dt);
        const v = (run ? h.fly ? 5 : 3 : 0.5) * dt;
        for (const a of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) {
          const x = h.x + sin(h.yaw + a) * v, z = h.z + cos(h.yaw + a) * v;
          if (!ok(x, z)) continue;
          Object.assign(h, { x, z, yaw: h.yaw + a });
          break;
        }
      }
      const beat = run ? 22 : 9, dip = go ? 0 : max(0, sin(h.n * 1.3 + i)) ** 0.5 * (0.75 + 0.25 * sin(h.n * 9));
      m.copy(mat4([h.x, ground(h.x, h.z) + (go ? 0.012 * abs(sin(h.n * beat)) : 0) + (h.fly ? 0.75 * sin(min(1, (0.9 - h.fly) / 0.9) * PI) : 0), h.z], h.yaw, h.s, dip * 0.3 + (run ? 0.18 : 0) - (h.fly ? 0.3 * sin(h.n * 40) * 0.4 : 0)));
      body.setMatrixAt(i, m);
      head.setMatrixAt(i, q.copy(m).multiply(mat4([0, 0.32 - dip * 0.1, 0.12 + dip * 0.05 + (go ? 0.018 * sin(h.n * beat) : 0)], 0, 1, dip * 1.5)));
      for (const s of [0, 1]) leg.setMatrixAt(i * 2 + s, q.copy(m).multiply(mat4([s ? 0.04 : -0.04, 0.145, 0], 0, 1, (go ? sin(h.n * beat + s * PI) * 0.6 : 0) - dip * 0.3)));
    });
    for (const o of [body, head, leg]) o.instanceMatrix.needsUpdate = true;
  };
  return { meshes: [body, head, leg], step };
}
