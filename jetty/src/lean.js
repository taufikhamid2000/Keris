import * as THREE from "three";
import { air } from "./hours.js";
import { P } from "./profile.js";
const WOOD = 13, UV = 14, NEAR = 7, FACE = 11, MIRROR = 9, SOLID = 5, ROPE = 34;
const made = new WeakMap(), at = new THREE.Vector3(), { min } = Math;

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
export function coarse(g, cell, step = 1) {
  const { position, normal, uv } = g.attributes;
  if (!normal || position.isInterleavedBufferAttribute || normal.isInterleavedBufferAttribute) return g;
  const P = position.array, N = normal.array, U = uv && !uv.isInterleavedBufferAttribute ? uv.array : null, I = g.index.array, out = [];
  if (!merged.has(position)) merged.set(position, {});
  const { to, seen } = merged.get(position)[step] ??= { to: new Int32Array(P.length / 3).fill(-1), seen: new Map() }, at = (i) => {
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
const LOW = 17, GONE = 46, HAZE = 40;
export function outlook(groups, skip, hide = []) {
  const list = [], made = new Map(), ball = new THREE.Sphere(), v = new THREE.Vector3(), seat = new THREE.Vector3(0, 1e6, 0);
  let was = false, next = 0, ashore = false;
  const divide = (o) => {
    const n = o.count, far = new THREE.InstancedMesh(o.geometry, o.material, n);
    if (o.instanceColor) far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    Object.assign(far, { castShadow: o.castShadow, receiveShadow: o.receiveShadow, frustumCulled: o.frustumCulled, boundingSphere: o.boundingSphere, count: 0, name: o.name });
    for (const k of ["position", "quaternion", "scale"]) far[k].copy(o[k]);
    o.parent.add(far);
    for (const l of hide) if (l.includes(o)) l.push(far);
    return { n, far, m: o.instanceMatrix.array.slice(0, n * 16), c: o.instanceColor?.array.slice(0, n * 3), key: "" };
  };
  const gather = () => {
    const found = [];
    for (const g of groups) if (!skip.includes(g)) g.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry.index || o.geometry.isInstancedBufferGeometry) return;
      const n = o.geometry.index.count / 3;
      if (n * (o.isInstancedMesh ? o.count : 1) >= 2500) found.push(o);
    });
    for (const o of found) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere();
      const plant = o.material.name === "plant";
      list.push({ o, full: o.geometry, low: null, small: plant ? !!o.geometry.userData.small : /fern|basket|vase|bucket|pot|lantern/.test(o.material.name), split: o.isInstancedMesh && o.count > 1 && (o.userData.split || /fern|plant|lantern/.test(o.material.name)) ? divide(o) : null });
    }
  };
  const work = (ms) => {
    if (!list.length) gather();
    const t = performance.now();
    if (next < list.length) seat.y = 1e6;
    while (next < list.length && performance.now() - t < ms) {
      const l = list[next++];
      if (!made.has(l.full)) made.set(l.full, l.full.userData.low?.() ?? coarse(l.full, l.small ? 0.05 : 0.09));
      l.low = made.get(l.full);
      if (l.split) l.split.far.geometry = l.low;
      else if (l.low.index.count > 9000 && !l.full.userData.low) l.least = coarse(l.full, 0.2, 2);
    }
  };
  const deal = (l, cam) => {
    const { o, split: s } = l, r = l.full.boundingSphere.radius, near = [], far = [];
    for (let i = 0; i < s.n; i++) {
      const k = i * 16, d = v.set(s.m[k + 12], s.m[k + 13], s.m[k + 14]).applyMatrix4(o.matrixWorld).distanceTo(cam.position) - min(r, 3) * Math.hypot(s.m[k], s.m[k + 1], s.m[k + 2]);
      if (d < LOW * P.close) near.push(i);
      else if (!l.small || d < GONE * P.far) far.push(i);
    }
    const key = near + "/" + far;
    if (key === s.key) return;
    s.key = key;
    for (const [to, ids] of [[o, near], [s.far, far]]) {
      ids.forEach((i, j) => {
        to.instanceMatrix.array.set(s.m.subarray(i * 16, i * 16 + 16), j * 16);
        if (s.c) to.instanceColor.array.set(s.c.subarray(i * 3, i * 3 + 3), j * 3);
      });
      to.count = ids.length;
      to.instanceMatrix.needsUpdate = true;
      if (s.c) to.instanceColor.needsUpdate = true;
    }
  };
  const restore = ({ o, split: s }) => {
    o.instanceMatrix.array.set(s.m);
    if (s.c) o.instanceColor.array.set(s.c), o.instanceColor.needsUpdate = true;
    o.instanceMatrix.needsUpdate = true;
    o.count = s.n;
    s.far.count = 0;
    s.key = "";
  };
  const step = (cam, noPre) => {
    ashore = cam.position.z < (ashore ? -21 : -25);
    if (!air.clear && !ashore) {
      if (was) for (const l of list) {
        l.o.geometry = l.full;
        if (l.split) restore(l);
        if (l.small) l.o.layers.enable(0);
      }
      seat.y = 1e6;
      return was = false;
    }
    was = true;
    work(6);
    const moved = seat.distanceTo(cam.position) > 1.5;
    if (moved) seat.copy(cam.position);
    for (const l of list) {
      const { o } = l;
      if (l.split) {
        if (moved && l.low) deal(l, cam);
        l.split.far.layers.mask = o.layers.mask;
        noPre.push(l.split.far);
        if (l.small) noPre.push(o);
        continue;
      }
      ball.copy(o.isInstancedMesh ? o.boundingSphere : l.full.boundingSphere).applyMatrix4(o.matrixWorld);
      const d = ball.distanceToPoint(cam.position), far = d > LOW * P.close;
      o.geometry = d > HAZE * P.close && l.least ? l.least : far && l.low ? l.low : l.full;
      if (d > 12 || l.small) noPre.push(o);
      if (l.small && d > GONE * P.far) o.layers.disable(0);
      else if (l.small && d < GONE * P.far - 2) o.layers.enable(0);
    }
  };
  return Object.assign(step, { work, list });
}

export function lean(crowd, post, ropes, wood, far) {
  const beams = wood.flatMap((g) => g.children).map((o) => ({ o, full: o.geometry, low: lighter(o.geometry, 0.03) }));
  const base = [...post.noPre, ropes], coils = ropes.children.map((o) => ({ o, s: o.geometry.boundingSphere }));
  const people = [], meet = () => {
    while (people.length < crowd.length) {
      const { group, meshes } = crowd[people.length];
      people.push({ group, d: 0, body: meshes.filter((m) => m.geometry.index.count > 3000).map((m) => ({ m, full: m.geometry, low: lighter(m.geometry, 0.02) })), face: meshes.filter((m) => m.geometry.index.count <= 3000) });
    }
  };
  meet();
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
    meet();
    reach(cam, ROPE * P.far);
    for (const { o, full, low } of beams) o.geometry = full.boundingBox.distanceToPoint(cam.position) < WOOD * P.close ? full : low;
    post.noPre = [...base];
    far?.(cam, post.noPre);
    for (const p of people) {
      p.d = at.setFromMatrixPosition(p.group.matrixWorld).distanceTo(cam.position);
      for (const { m, full, low } of p.body) {
        m.geometry = p.d < NEAR * P.close ? full : low;
        draw(m, true);
        if (p.d > SOLID) post.noPre.push(m);
      }
      for (const m of p.face) {
        draw(m, p.d < FACE * P.close);
        if (p.d > SOLID) post.noPre.push(m);
      }
    }
  };
  return { mirror, view, whole, base };
}
