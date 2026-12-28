import * as THREE from "three";
import { air } from "./hours.js";
import { GB, mat4 } from "./kit.js";
import { ground, inland, trail } from "./land.js";
import { rng } from "./noise.js";
const { sin, cos, min, max, hypot, atan2, random, PI } = Math, V3 = THREE.Vector3, wrap = (a) => atan2(sin(a), cos(a));
const SPOTS = [[-14.5, -60.2], [-25.5, -52.5], [-22, -34], [1.5, -58.5], [-15, -27.6]], EACH = 7;

function shapes() {
  const body = new GB(), wing = new GB(), white = [0.92, 0.9, 0.84];
  body.add(new THREE.SphereGeometry(1, 9, 7), mat4([0, 0, 0], 0, [0.055, 0.06, 0.15], -0.25), { tint: white });
  body.add(new THREE.CylinderGeometry(0.014, 0.024, 0.17, 6), mat4([0, 0.11, 0.13], 0, 1, 0.35), { tint: white });
  body.add(new THREE.SphereGeometry(0.026, 7, 5), mat4([0, 0.2, 0.17], 0, [0.9, 0.9, 1.4]), { tint: white });
  body.add(new THREE.ConeGeometry(0.009, 0.09, 5), mat4([0, 0.195, 0.245], 0, 1, PI / 2), { tint: [0.75, 0.42, 0.06] });
  body.add(new THREE.ConeGeometry(0.04, 0.14, 5), mat4([0, 0.02, -0.18], 0, [1, 1, 0.35], -PI / 2), { tint: white });
  for (const s of [-1, 1]) body.add(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 4), mat4([s * 0.022, -0.13, -0.01]), { tint: [0.06, 0.06, 0.05] });
  const g = new THREE.BufferGeometry(), p = [[0, 0, 0.07], [0, 0, -0.08], [0.17, 0.012, 0.085], [0.18, 0.004, -0.09], [0.34, 0, 0.05], [0.33, -0.004, -0.075], [0.45, -0.006, -0.03]];
  g.setAttribute("position", new THREE.Float32BufferAttribute(p.flat(), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(p.flatMap(() => [0, 0]), 2));
  g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5]);
  g.computeVertexNormals();
  wing.add(g, mat4([0, 0, 0]), { tint: white });
  return [body.build(), wing.build()];
}

export function egrets(mat, hear) {
  const r = rng(88), list = SPOTS.flatMap(([x, z], k) => Array.from({ length: EACH }, () => {
    const a = r() * 6.3, d = 0.4 + r() * 2.2;
    return { k, x: x + sin(a) * d, z: z + cos(a) * d, y: 0, yaw: r() * 6.3, st: "stand", t: r() * 5, n: r() * 9, v: new V3(), turn: r() < 0.5 ? 1 : -1, high: 5 + r() * 5, s: 0.9 + r() * 0.25, w: 0 };
  }));
  const [body, wing] = shapes().map((g, i) => {
    const o = new THREE.InstancedMesh(g, mat, list.length * (i + 1));
    for (let k = 0; k < o.count; k++) o.setColorAt(k, new THREE.Color(1, 1, 1));
    o.frustumCulled = false;
    o.receiveShadow = true;
    return o;
  });
  for (const o of list) o.y = ground(o.x, o.z);
  const m = new THREE.Matrix4(), q = new THREE.Matrix4(), home = new V3();
  const dry = (x, z) => inland(x, z) > 1.2 && trail(x, z) > 0.8;
  const step = (hero, cam, dt) => {
    const on = air.clear > 0;
    body.visible = wing.visible = on;
    if (!on || !(dt > 0)) return;
    const fear = 4.2 + min(9, (hero.speed || 0) * 0.5 + (hero.w.riding ? 3.5 : 0));
    let rose = 0;
    list.forEach((o, i) => {
      o.t -= dt;
      o.n += dt;
      const d = hypot(o.x - hero.x, o.z - hero.z);
      if (o.st === "stand" || o.st === "walk") {
        if (d < fear && Math.abs(hero.feet - o.y) < 3) {
          o.st = "fly";
          o.t = 9 + random() * 6;
          const a = atan2(o.x - hero.x, o.z - hero.z) + (random() - 0.5) * 1.1;
          o.v.set(sin(a) * 3.4, 2.6 + random() * 1.4, cos(a) * 3.4);
          for (const n of list) if (n !== o && n.k === o.k && n.st === "stand") n.t = min(n.t, 0.05 + random() * 0.4), n.scared = true;
          rose++;
        } else if (o.t < 0) {
          if (o.scared) {
            o.scared = false;
            o.st = "fly";
            o.t = 8 + random() * 6;
            const a = atan2(o.x - hero.x, o.z - hero.z) + (random() - 0.5) * 1.4;
            o.v.set(sin(a) * 3.2, 2.4 + random() * 1.5, cos(a) * 3.2);
            rose++;
          } else {
            o.st = random() < 0.45 ? "walk" : "stand";
            o.t = 1.5 + random() * 4;
            o.aim = o.yaw + (random() - 0.5) * 2.4;
          }
        } else if (o.st === "walk") {
          o.yaw += wrap(o.aim - o.yaw) * min(1, dt * 3);
          const x = o.x + sin(o.yaw) * 0.32 * dt, z = o.z + cos(o.yaw) * 0.32 * dt;
          if (dry(x, z) && hypot(x - SPOTS[o.k][0], z - SPOTS[o.k][1]) < 3.4) Object.assign(o, { x, z, y: ground(x, z) });
          else o.t = 0;
        }
      } else {
        const [hx, hz] = SPOTS[o.k];
        if (o.st === "fly") {
          const a = atan2(o.x - hx, o.z - hz) + o.turn * 1.25, c = 7 + i % 4;
          home.set(hx + sin(a) * c, ground(hx, hz) + o.high, hz + cos(a) * c);
          if (o.t < 0) {
            if (hypot(hx - hero.x, hz - hero.z) < 11) o.t = 3;
            else o.st = "land", o.lx = hx + (random() - 0.5) * 3.6, o.lz = hz + (random() - 0.5) * 3.6;
          }
        } else home.set(o.lx, ground(o.lx, o.lz), o.lz);
        home.sub(m.identity() && new V3(o.x, o.y, o.z));
        const far = home.length(), pace = o.st === "land" ? min(5, 0.8 + far * 0.9) : 5.4;
        home.multiplyScalar(pace / (far || 1));
        o.v.lerp(home, min(1, dt * (o.st === "land" ? 2.6 : 1.3)));
        o.x += o.v.x * dt;
        o.y = max(ground(o.x, o.z), o.y + o.v.y * dt);
        o.z += o.v.z * dt;
        o.yaw += wrap(atan2(o.v.x, o.v.z) - o.yaw) * min(1, dt * 6);
        if (o.st === "land" && far < 0.25) o.st = "stand", o.t = 2 + random() * 4, o.y = ground(o.x, o.z);
      }
      const flying = o.st === "fly" || o.st === "land", beat = flying ? sin(o.n * (o.v.y > 0.6 ? 17 : 11)) * (o.v.y < -0.4 ? 0.25 : 0.75) + 0.12 : 0;
      o.w += ((flying ? 1 : 0) - o.w) * min(1, dt * 9);
      const dip = o.st === "stand" ? max(0, sin(o.n * 0.8 + i)) ** 6 : 0;
      const seen = hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
      if (seen > 75 || seen < 1.3) m.makeScale(0, 0, 0);
      else m.copy(mat4([o.x, o.y + 0.22 * o.s, o.z], o.yaw, o.s, flying ? -max(-0.5, min(0.5, o.v.y * 0.12)) : dip * 0.75));
      body.setMatrixAt(i, m);
      for (const s of [0, 1]) wing.setMatrixAt(i * 2 + s, q.copy(m).multiply(mat4([s ? 0.045 : -0.045, 0.035, 0.02], 0, [(s ? 1 : -1) * (0.3 + 0.7 * o.w), 1, 1])).multiply(new THREE.Matrix4().makeRotationZ(o.w > 0.1 ? beat : -1.45)));
    });
    body.instanceMatrix.needsUpdate = wing.instanceMatrix.needsUpdate = true;
    if (rose) hear?.(hero);
  };
  return { meshes: [body, wing], step, list };
}
