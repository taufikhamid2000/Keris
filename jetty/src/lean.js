import * as THREE from "three";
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

export function lean(crowd, post, ropes, wood) {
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
