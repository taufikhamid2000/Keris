import * as THREE from "three";
import { air } from "./hours.js";
const WOOD = 13, UV = 14, NEAR = 7, FACE = 11, MIRROR = 9, SOLID = 5, ROPE = 34;
const made = new WeakMap(), at = new THREE.Vector3();

function lighter(g, cell) {
  if (made.has(g)) return made.get(g);
  const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal, seen = new Map(), to = new Uint32Array(p.count), out = [];
  for (let i = 0; i < p.count; i++) {
    const side = n ? (n.getX(i) > 0) + 2 * (n.getY(i) > 0) + 4 * (n.getZ(i) > 0) : 0;
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x / cell)).join() + "," + (u ? Math.floor(u.getX(i) * UV) + "," + Math.floor(u.getY(i) * UV) : "") + "," + side;
    if (!seen.has(k)) seen.set(k, i);
    to[i] = seen.get(k);
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => to[g.index.getX(i + j)]);
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  const low = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) low.setAttribute(k, a);
  low.morphAttributes = g.morphAttributes;
  low.morphTargetsRelative = g.morphTargetsRelative;
  low.setIndex(out);
  low.boundingSphere = g.boundingSphere;
  low.boundingBox = g.boundingBox;
  made.set(g, low);
  return low;
}

const merged = new WeakMap();
function coarse(g, cell) {
  const { position, normal, uv } = g.attributes;
  if (!normal || position.isInterleavedBufferAttribute || normal.isInterleavedBufferAttribute) return g;
  const P = position.array, N = normal.array, U = uv && !uv.isInterleavedBufferAttribute ? uv.array : null, I = g.index.array, out = [];
  if (!merged.has(position)) merged.set(position, { to: new Int32Array(P.length / 3).fill(-1), seen: new Map() });
  const { to, seen } = merged.get(position), at = (i) => {
    if (to[i] >= 0) return to[i];
    const a = i * 3, x = Math.round(P[a] / cell) + 4096, y = Math.round(P[a + 1] / cell) + 4096, z = Math.round(P[a + 2] / cell) + 4096, side = (N[a] > 0.3) + 2 * (N[a + 1] > 0.3) + 4 * (N[a + 2] > 0.3), u = U ? Math.floor(U[i * 2] * 3) & 7 : 0;
    const k = ((x * 8192 + y) * 8192 + z) * 64 + side * 8 + u, was = seen.get(k);
    if (was === undefined) seen.set(k, i);
    return to[i] = was ?? i;
  };
  for (let i = 0; i < I.length; i += 3) {
    const a = at(I[i]), b = at(I[i + 1]), c = at(I[i + 2]);
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  const low = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) low.setAttribute(k, a);
  low.setIndex(out);
  low.boundingSphere = g.boundingSphere;
  low.boundingBox = g.boundingBox;
  return low;
}
export function outlook(groups, skip) {
  const list = [], made = new Map(), ball = new THREE.Sphere();
  let was = false, next = 0;
  const gather = () => {
    for (const g of groups) if (!skip.includes(g)) g.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry.index) return;
      const n = o.geometry.index.count / 3;
      if (n * (o.isInstancedMesh ? o.count : 1) < 2500) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere();
      list.push({ o, full: o.geometry, low: null, small: /fern|basket|vase|bucket|pot|lantern/.test(o.material.name) });
    });
  };
  const work = (ms) => {
    if (!list.length) gather();
    const t = performance.now();
    while (next < list.length && performance.now() - t < ms) {
      const l = list[next++];
      if (!made.has(l.full)) made.set(l.full, coarse(l.full, l.small ? 0.05 : 0.09));
      l.low = made.get(l.full);
    }
  };
  const step = (cam, noPre) => {
    if (!air.clear) {
      if (was) for (const l of list) {
        l.o.geometry = l.full;
        if (l.small) l.o.layers.enable(0);
      }
      return was = false;
    }
    was = true;
    work(6);
    for (const l of list) {
      const { o } = l;
      ball.copy(o.isInstancedMesh ? o.boundingSphere : l.full.boundingSphere).applyMatrix4(o.matrixWorld);
      const d = ball.distanceToPoint(cam.position), far = d > 17;
      o.geometry = far && l.low ? l.low : l.full;
      if (d > 12 || l.small) noPre.push(o);
      if (l.small && d > 46) o.layers.disable(0);
      else if (l.small && d < 44) o.layers.enable(0);
    }
  };
  return Object.assign(step, { work });
}

export function lean(crowd, post, ropes, wood, far) {
  const beams = wood.flatMap((g) => g.children).map((o) => ({ o, full: o.geometry, low: lighter(o.geometry, 0.03) }));
  const base = [...post.noPre, ropes], coils = ropes.children.map((o) => ({ o, s: o.geometry.boundingSphere }));
  const people = crowd.map(({ group, meshes }) => ({ group, d: 0, body: meshes.filter((m) => m.geometry.index.count > 3000).map((m) => ({ m, full: m.geometry, low: lighter(m.geometry, 0.02) })), face: meshes.filter((m) => m.geometry.index.count <= 3000) }));
  const draw = (o, on) => on ? o.layers.enable(0) : o.layers.disable(0);
  const reach = (cam, far) => {
    for (const { o, s } of coils) o.visible = s.distanceToPoint(cam.position) < far;
  };
  const mirror = (cam) => {
    reach(cam, MIRROR);
    for (const { o, low } of beams) o.geometry = low;
    for (const p of people) {
      p.d = at.setFromMatrixPosition(p.group.matrixWorld).distanceTo(cam.position);
      for (const { m, low } of p.body) {
        m.geometry = low;
        draw(m, p.d < MIRROR);
      }
      for (const m of p.face) draw(m, false);
    }
  };
  const whole = () => {
    for (const { o } of coils) o.visible = true;
    for (const { o, full } of beams) o.geometry = full;
    for (const p of people) {
      p.d = 0;
      for (const { m, full } of p.body) {
        m.geometry = full;
        draw(m, true);
      }
      for (const m of p.face) draw(m, true);
    }
  };
  const view = (cam) => {
    reach(cam, ROPE);
    for (const { o, full, low } of beams) o.geometry = full.boundingBox.distanceToPoint(cam.position) < WOOD ? full : low;
    post.noPre = [...base];
    far?.(cam, post.noPre);
    for (const p of people) {
      p.d = at.setFromMatrixPosition(p.group.matrixWorld).distanceTo(cam.position);
      for (const { m, full, low } of p.body) {
        m.geometry = p.d < NEAR ? full : low;
        draw(m, true);
        if (p.d > SOLID) post.noPre.push(m);
      }
      for (const m of p.face) {
        draw(m, p.d < FACE);
        if (p.d > SOLID) post.noPre.push(m);
      }
    }
  };
  return { mirror, view, whole };
}
