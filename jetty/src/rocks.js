import * as THREE from "three";
import { air } from "./hours.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./noise.js";
import { mat4 } from "./kit.js";
import { along } from "./shapes.js";
import { G, patch } from "./shading.js";
const { sin, max, hypot, atan2 } = Math;
const LOW = [[[10.9, -61], [13, -61.4], [17, -62.6], [24, -63.6], [61, -64.5]]];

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
  const dry = (x, z) => world.floors.reduce((y, f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && f.at ? max(y, f.at(x, z)) : y, -4.8);
  const block = ([a, b], [c, d], hz, y0, y1) => world.boxes.push({ x: (a + c) / 2, z: (b + d) / 2, hx: hypot(c - a, d - b) / 2 + 0.1, hz, a: atan2(b - d, c - a), y0, y1 });
  const stone = (x, y, z, s, k) => {
    const key = Math.round(x / 14) + "," + Math.round(z / 14);
    if (!spots.has(key)) spots.set(key, [[], []]);
    spots.get(key)[k].push(mat4([x + (r() - 0.5) * 0.5, y, z + (r() - 0.5) * 0.7], r() * 6.3, [s * (0.9 + r() * 0.4), s * (0.8 + r() * 0.4), s * (0.9 + r() * 0.4)], (r() - 0.5) * 0.6, (r() - 0.5) * 0.6));
  };
  let j = 0;
  for (const line of LOW) along(line, 1.25, ([a, b], [c, d]) => {
    const t = r() * 0.6, x = a + (c - a) * t, z = b + (d - b) * t, y = max(dry(x, z), dry(x, z + 1.3), -1.6);
    stone(x, y + 0.25 + r() * 0.45, z, 1.05 + r() * 0.55, j++ % 2);
    for (let low = y - 1.4; low > -4 && dry(x, z) < low; low -= 1.7) stone(x, low, z, 1.6 + r() * 0.5, j % 2);
  });
  for (const line of LOW) along(line, 5, (p, q) => block(p, q, 0.8, -9, max(...[0, 1.3].map((d) => dry((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + d)), -1.6) + 1.4));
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
    group.visible = p.z < -8 || hypot(p.x, p.z) > 15 || air.clear > 0;
    if (group.visible) for (const o of all.children) o.layers.mask = o.boundingSphere.center.distanceTo(p) - o.boundingSphere.radius < 40 * air.reach ? 1 : 0;
  };
  return { groups: [group], update };
}
