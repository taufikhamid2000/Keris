import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./noise.js";
import { mat4 } from "./kit.js";
import { G, patch } from "./shading.js";
const { sin, max, hypot, atan2, ceil } = Math;
const LINES = [[[10.9, -61], [13, -61.4], [17, -62.6], [24, -63.6], [60, -64.5], [91, -64.5]], [[-29, -30.6], [-29.5, -26.4], [-34, -25.2], [-46, -25], [-91, -25]]];

function boulder(seed) {
  const raw = new THREE.IcosahedronGeometry(1, 7);
  raw.deleteAttribute("uv");
  raw.deleteAttribute("normal");
  const g = mergeVertices(raw), P = g.attributes.position, U = new Float32Array(P.count * 2), C = new Float32Array(P.count * 3), r = rng(seed), w = Array.from({ length: 9 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 0.55 + r() * 0.3]);
  for (const a of w) a.splice(0, 3, ...new THREE.Vector3(...a).normalize());
  for (let i = 0; i < P.count; i++) {
    const v = [P.getX(i), P.getY(i), P.getZ(i)];
    for (const [a, b, c, d] of w) {
      const over = v[0] * a + v[1] * b + v[2] * c - d;
      if (over > 0) [a, b, c].forEach((k, j) => v[j] -= k * over * 0.85);
    }
    const n = 1 + 0.05 * sin(v[0] * 7 + seed) * sin(v[1] * 9) + 0.03 * sin(v[2] * 17 + v[1] * 13);
    P.setXYZ(i, v[0] * n, v[1] * n, v[2] * n);
    U.set([v[0] * 0.7 + v[1] * 0.3, v[2] * 0.7 + v[1] * 0.5], i * 2);
    C.set([0.9, 0.9, 0.9], i * 3);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}

export async function loadRocks({ S, world }) {
  const mat = patch(Object.assign(S.kit.mats.thatch.clone(), { map: G.uMossT.value, normalMap: G.uDetN.value }), "pole", { shade: 0.3 }), shapes = [boulder(5), boulder(11)], group = new THREE.Group(), all = new THREE.Group(), r = rng(613), spots = new Map();
  for (const line of LINES) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, d] = line[i], l = hypot(c - a, d - b), yaw = atan2(b - d, c - a);
    world.boxes.push({ x: (a + c) / 2, z: (b + d) / 2, hx: l / 2 + 0.1, hz: 0.16, a: yaw, y0: -9, y1: 4 });
    for (let j = 0, n = ceil(l / 1.25); j < n; j++) {
      const t = (j + r() * 0.6) / n, x = a + (c - a) * t, z = b + (d - b) * t, key = Math.round(x / 14) + "," + Math.round(z / 14), dry = world.floors.reduce((y, f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && f.at ? max(y, f.at(x, z)) : y, -4.8);
      if (!spots.has(key)) spots.set(key, [[], []]);
      const add = (y, s, k) => spots.get(key)[k].push(mat4([x + (r() - 0.5) * 0.5, y, z + (r() - 0.5) * 0.7], r() * 6.3, [s * (0.9 + r() * 0.4), s * (0.8 + r() * 0.4), s * (0.9 + r() * 0.4)], (r() - 0.5) * 0.6, (r() - 0.5) * 0.6));
      add(max(dry, -1.6) + 0.25 + r() * 0.45, 1.05 + r() * 0.55, j % 2);
      if (dry < -2) add(-3.3 + r() * 0.5, 1.7 + r() * 0.5, (j + 1) % 2);
    }
  }
  for (const pair of spots.values()) pair.forEach((list, k) => {
    if (!list.length) return;
    const o = new THREE.InstancedMesh(shapes[k], mat, list.length);
    list.forEach((m, i) => {
      const g = 0.55 + r() * 0.5;
      o.setMatrixAt(i, m);
      o.setColorAt(i, new THREE.Color(g, g * 0.97, g * 0.9));
    });
    o.receiveShadow = true;
    o.computeBoundingSphere();
    all.add(o);
  });
  group.add(all);
  group.visible = false;
  S.hideInDeck.push(all);
  S.hideInWater.push(all);
  let tick = 0;
  const update = (hero, cam) => {
    if (tick++ % 10) return;
    const p = cam.position;
    group.visible = p.z < -8;
    if (group.visible) for (const o of all.children) o.layers.mask = o.boundingSphere.center.distanceTo(p) - o.boundingSphere.radius < 40 ? 1 : 0;
  };
  return { groups: [group], update };
}
