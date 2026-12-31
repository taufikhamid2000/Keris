import * as THREE from "three";
import { rng } from "./noise.js";
import { G, patch, plant } from "./shading.js";
import { GB, blade, coil, litter, mat4, palm, rope, sag, thatch, wrap } from "./kit.js";
import { EDGE, ground, inland, landscape, trail } from "./land.js";
import { hens } from "./hens.js";
import { egrets } from "./birds.js";
import { dot } from "./istana.js";
import { air } from "./hours.js";
import { LAMPS } from "./scene.js";
import { along, trunk, wedge } from "./shapes.js";
import { pause } from "./load.js";
import { banana, coconut, emblica, keladi, lalang, pandan, pinang, serai, shrub, turf } from "./plants.js";
const V3 = THREE.Vector3, M4 = THREE.Matrix4, { sin, cos, min, max, abs, hypot, PI } = Math;
const KINDS = ["thatch", "walls", "poles", "trim", "rope", "wood"], WHITE = new THREE.Color(1, 1, 1);

export async function loadShore({ renderer, S, world }) {
  const { pier, goods, lamp, mats } = S.kit, mist = { value: 5 }, r = rng(1511);
  const own = (m, extra = {}) => {
    const c = m.clone();
    c.onBeforeCompile = (s, ren) => {
      m.onBeforeCompile(s, ren);
      Object.assign(s.uniforms, { uFogK: mist }, extra);
    };
    c.customProgramCacheKey = m.customProgramCacheKey;
    c.defines = { ...m.defines };
    return c;
  };
  const board = patch(Object.assign(mats.thatch.clone(), { map: G.uDetD.value, normalMap: G.uDetN.value }), "pole", { shade: 0.3 });
  const M = { ...Object.fromEntries(Object.entries(mats).map(([k, m]) => [k, own(m)])), wood: own(board), window: own(mats.wall, { uGlow: { value: new V3(3.6, 1.35, 0.32) } }), plant: own(plant()) };
  const all = new THREE.Group(), see = [], lit = [], lanterns = [], spots = {};
  const add = (geo, mat, list = [new M4()], { tints, cast = false, late = false, reach = 44 } = {}) => {
    const o = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => {
      o.setMatrixAt(i, m);
      o.setColorAt(i, tints ? new THREE.Color(...tints[i]) : WHITE);
    });
    o.castShadow = cast;
    o.receiveShadow = true;
    o.computeBoundingSphere();
    all.add(o);
    o.userData.reach = reach;
    if (late) see.push(o);
    return o;
  };

  all.visible = false;

  class Yard {
    constructor(x, z, yaw = 0, y = ground(x, z)) {
      Object.assign(this, { x, y, z, yaw, m: mat4([x, y, z], yaw), from: world.circles.length }, Object.fromEntries(KINDS.map((k) => [k, new GB()])));
    }
    at(x, y, z) {
      return new V3(x, y, z).applyMatrix4(this.m);
    }
    pole(name, a, b, k = 1, tint = [0.75, 0.7, 0.64], roll = 0) {
      pier.pole(this.poles, name, a, b, k, tint, roll);
    }
    box(x0, x1, z0, z1, y0, y1) {
      const c = this.at((x0 + x1) / 2, 0, (z0 + z1) / 2);
      world.boxes.push({ x: c.x, z: c.z, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, a: this.yaw, y0: this.y + y0, y1: this.y + y1 });
    }
    floor(x0, x1, z0, z1, h, top) {
      const c = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => this.at(x, 0, z)), xs = c.map((v) => v.x), zs = c.map((v) => v.z), k = cos(this.yaw), e = sin(this.yaw);
      world.floors.push({ x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), y: this.y + top, at: (wx, wz) => {
        const dx = wx - this.x, dz = wz - this.z, x = dx * k - dz * e, z = dx * e + dz * k;
        return x < x0 || x > x1 || z < z0 || z > z1 ? -Infinity : this.y + h(x, z);
      } });
    }
    boards(x0, x1, z0, z1, y, tint = 0.8) {
      const n = Math.round((z1 - z0) / 0.224), d = (z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const { size } = pier.planks.isl[i % pier.planks.isl.length], g = tint * (0.75 + r() * 0.45);
        pier.plank(this.trim, i, mat4([(x0 + x1) / 2 + (r() - 0.5) * 0.05, y + (r() - 0.7) * 0.012, z0 + (i + 0.5) * d], r() < 0.5 ? PI : 0, [(x1 - x0 + 0.06) / size.x, 1, (d - 0.004) / size.z]), [g * 1.05, g * 0.96, g * 0.86]);
      }
    }
    panel(gb, ax, az, bx, bz, y0, topA, topB = topA, uo = 0, tint = [1, 1, 1]) {
      const g = new THREE.PlaneGeometry(1, 1, 14, 8), P = g.attributes.position, U = g.attributes.uv, len = hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let i = 0; i < P.count; i++) {
        const u = P.getX(i) + 0.5, v = P.getY(i) + 0.5, y = y0 + (topA + (topB - topA) * u - y0) * v, w = sin(u * 9.3 + v * 2) * 0.014 + sin(u * 3.1 - v * 5) * 0.014;
        P.setXYZ(i, ax + (bx - ax) * u + nx * w, y, az + (bz - az) * u + nz * w);
        U.setXY(i, u * len / 1.75 + uo, y / 1.75);
      }
      g.computeVertexNormals();
      gb.add(g, new M4(), { tint });
    }
    wall(ax, az, bx, bz, y0, topA, topB = topA, uo = 0) {
      this.panel(this.walls, ax, az, bx, bz, y0, topA, topB, uo);
      const t = 0.05;
      if (topA === topB) this.box(min(ax, bx) - t, max(ax, bx) + t, min(az, bz) - t, max(az, bz) + t, y0, topA);
      else wedge((u, v, lo, hi) => this.box(u, v, az - t, az + t, lo, hi), ax, bx, y0, (x) => topA + (topB - topA) * (x - ax) / (bx - ax), 3);
    }
    roof(eave, ridge, z0, z1, seed, lod = 0.45) {
      thatch(this.thatch, this.thatch, pier, this.poles, { eave, ridge, z0, z1, seed, lod });
    }
    shelter(x0, x1, z0, z1, h) {
      const c = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => this.at(x, 0, z)), xs = c.map((v) => v.x), zs = c.map((v) => v.z), k = cos(this.yaw), e = sin(this.yaw);
      world.roofs.push({ x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), h: (wx, wz = this.z) => {
        const dx = wx - this.x, dz = wz - this.z, x = dx * k - dz * e, z = dx * e + dz * k;
        return x < x0 - 1e-6 || x > x1 + 1e-6 || z < z0 - 1e-6 || z > z1 + 1e-6 ? -Infinity : this.y + h(x);
      } });
    }
    stair(x, z, dx, dz, F, w = 0.95) {
      const L = F / 0.62 + 0.6, n = Math.round((L - 0.2) / 0.27), ramp = (u) => F - max(0, u - 0.25) * 0.62, sx = dz, sz = dx;
      const P = (u, s, y) => [x + dx * u + sx * s, y, z + dz * u + sz * s];
      const a = P(-0.32, -w / 2, 0), b = P(L, w / 2, 0);
      this.floor(min(a[0], b[0]), max(a[0], b[0]), min(a[2], b[2]), max(a[2], b[2]), (px, pz) => ramp((px - x) * dx + (pz - z) * dz), F);
      for (let i = 0; i < n; i++) {
        const u = 0.12 + i * 0.27, y = ramp(u), { size } = pier.planks.isl[i % pier.planks.isl.length];
        pier.plank(this.trim, i, mat4(P(u, 0, y + 0.03), dx ? PI / 2 : 0, [(w + 0.16) / size.x, 1, 0.24 / size.z]), [0.85, 0.78, 0.68]);
        const p = P(u - 0.13, -w / 2, 0), q = P(u + 0.14, w / 2, 0), top = ramp(u + 0.36) - 0.02;
        if (top > 0.12) this.box(min(p[0], q[0]), max(p[0], q[0]), min(p[2], q[2]), max(p[2], q[2]), -0.6, top);
      }
      for (const s of [-w / 2, w / 2]) this.pole("sq" + (s > 0 ? 1 : 0), P(-0.05, s, F - 0.06), P(L, s, ramp(L) - 0.06), 0.55);
    }
    hang(x, y, z, s, o) {
      rope(this.rope, [[x, y + 0.3, z], [x, y, z]], 0.009);
      const p = this.at(x, y - 0.515 * s, z);
      lanterns.push(mat4(p.toArray(), r() * 3, s, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05));
      return light(this.at(x, y - 0.345 * s, z), o);
    }
    done() {
      for (let i = this.from; i < world.circles.length; i++) {
        const c = world.circles[i], v = this.at(c.x, 0, c.z);
        Object.assign(c, { x: v.x, z: v.z, y0: c.y0 + this.y, y1: c.y1 + this.y });
      }
      for (const [k, gb] of [["thatch", this.thatch], ["wall", this.walls], ["trim", this.trim], ["pole", this.poles], ["rope", this.rope], ["wood", this.wood]]) if (gb?.i.length) add(gb.build(), M[k], [this.m], { cast: k !== "rope", late: k === "rope" });
    }
  }
  const light = (p, o) => {
    const l = { p, glow: 1, power: 0, ...o };
    l.full = l.power;
    LAMPS.push(l);
    if (l.full) lit.push(l);
    return l;
  };

  const props = {}, put = (k, x, z, { y = ground(x, z), ry = r() * 6, s = 1, c = [0.8, 0.77, 0.74], rx = 0, rz = 0, solid = true } = {}) => {
    (props[k] ??= []).push([mat4([x, y, z], ry, s, rx, rz), c]);
    if (!solid) return;
    const n = { crate: [0.4, 0.2, 0.34], barrel01: [0.36, 0, 0.92], barrel02: [0.36, 0, 0.92], jar: [0.11, 0, 0.31], bucket: [0.17, 0, 0.36], basket: [0.13, 0, 0.2], pot: [0.14, 0, 0.29], vase: [0.12, 0, 0.44] }[k];
    if (!n) return;
    if (n[1]) world.boxes.push({ x, z, hx: n[0] * s, hz: n[1] * s, a: ry, y0: y, y1: y + n[2] * s });
    else world.circles.push({ x, z, r: n[0] * s, y0: y, y1: y + n[2] * s });
  };

  const land = landscape(patch);
  const earth = add(land.geo, own(land.mat));
  world.floors.push({ ...EDGE, y: 1, at: (x, z) => inland(x, z) < -9.4 ? -Infinity : ground(x, z) });
  await pause();

  const post = (x, z, h, side, o) => {
    const y = new Yard(x, z);
    y.pole("p" + Math.floor(r() * 3), [0, -0.7, 0], [0.04, h, 0], 0.8, [0.8, 0.75, 0.7], r() * 6);
    y.pole("p0", [side * 0.16, h - 0.16, 0], [-side * 0.62, h - 0.08, 0], 0.42);
    rope(y.rope, wrap([0, h - 0.25, 0], 0.092, 4, 0.032, x + z), 0.016);
    const l = y.hang(-side * 0.5, h - 0.26, 0, 1.15, o);
    y.done();
    return l;
  };

  const big = new Yard(-14.2, -43);
  {
    const F = 1.25, D = 2.8, slope = 0.44, top = (x) => F + 4.15 - (x > 0 ? x * slope : -x * 0.62);
    big.boards(-2.3, 4.3, -D, D, F);
    big.box(-2.3, 4.3, -D, D, F - 0.3, F);
    for (const x of [-2.3, 0, 2.3]) for (const z of [-D, 0, D]) big.pole("p1", [x, -0.8, z], [x, z || x < 0 ? top(x) - 0.12 : F - 0.1, z], 0.95, [0.7, 0.64, 0.57], x + z);
    for (const z of [-D, -0.95, 0.95, D]) big.pole("p2", [4.2, -0.8, z], [4.2, top(4.2) - 0.1, z], 0.8, [0.74, 0.68, 0.6], z);
    for (const z of [-D, D]) big.pole("sq1", [-2.5, F - 0.16, z], [4.5, F - 0.16, z], 0.9);
    for (const x of [-2.3, 2.3, 4.2]) big.pole("sq0", [x, F - 0.28, -D - 0.2], [x, F - 0.28, D + 0.2], 0.8);
    for (const x of [2.3, 4.2]) big.pole("beam", [x, top(x) - 0.14, -D - 0.3], [x, top(x) - 0.14, D + 0.3], 0.6);
    big.wall(-2.3, -D, -2.3, D, F, top(-2.3) - 0.05);
    big.wall(-2.3, -D, 0, -D, F, top(-2.3) - 0.05, top(0) - 0.1, 0.3);
    big.wall(0, -D, 2.3, -D, F, top(0) - 0.1, top(2.3) - 0.05, 0.9);
    big.wall(-2.3, D, 0, D, F, top(-2.3) - 0.05, top(0) - 0.1, 0.5);
    big.wall(0, D, 2.3, D, F, top(0) - 0.1, top(2.3) - 0.05, 0.1);
    big.wall(2.3, -D, 2.3, -0.75, F, top(2.3) - 0.1, void 0, 0.2);
    big.wall(2.3, 0.85, 2.3, D, F, top(2.3) - 0.1, void 0, 0.7);
    for (const z of [-0.75, 0.85]) big.pole("p0", [2.32, F, z], [2.32, top(2.3) - 0.1, z], 0.5);
    for (const [a, b] of [[-D, -0.95], [0.95, D]]) {
      for (const y of [0.38, 0.72]) big.pole("p2", [4.2, F + y, a], [4.2, F + y, b], 0.36);
      big.box(4.12, 4.28, a, b, F, F + 0.76);
    }
    for (const z of [-D, D]) {
      for (const y of [0.38, 0.72]) big.pole("p2", [2.3, F + y, z], [4.2, F + y, z], 0.36);
      big.box(2.3, 4.2, z - 0.08, z + 0.08, F, F + 0.76);
    }
    big.roof([4.75, top(4.75)], [0, top(0)], -D - 0.6, D + 0.6, 31, 0.4);
    big.roof([-3, top(-3)], [0, top(0)], -D - 0.6, D + 0.6, 32, 0.4);
    big.shelter(-3, 4.75, -D - 0.6, D + 0.6, top);
    big.stair(4.3, 0, 1, 0, F, 1.1);
    const mat = (x, z, w, d, a, tint) => big.walls.add(new THREE.PlaneGeometry(w, d, 1, 1), mat4([x, F + 0.02, z], a, 1, -PI / 2), { tint });
    mat(-0.6, -1.2, 2.1, 1.5, 0.08, [2.1, 1.7, 1.1]);
    mat(-0.4, 1.3, 1.6, 1.1, -0.12, [1.9, 1.5, 1]);
    mat(3.2, -1.7, 1.2, 1.7, 0.05, [2, 1.6, 1.05]);
    big.wood.add(new THREE.BoxGeometry(0.3, 0.05, 1.9), mat4([-2.05, F + 1.3, 0.6]), { tint: [1.2, 1, 0.8] });
    big.box(-2.2, -1.9, -0.35, 1.55, F + 1.05, F + 1.6);
    for (const z of [-0.2, 1.4]) big.pole("p0", [-2.25, F + 1.05, z], [-1.95, F + 1.27, z], 0.3);
    spots.room = big.hang(0.5, F + 2.45, -0.1, 1.15, { power: 12, glow: 0.7, shadow: true });
    spots.porch = big.hang(3.35, F + 2.05, 1.7, 1.2, { power: 13, glow: 1.1, shadow: true });
    const cloth = new THREE.PlaneGeometry(0.62, 1.5, 24, 6), P = cloth.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.05 * sin(P.getX(i) * 34) * (0.6 - P.getY(i) * 0.4));
    cloth.computeVertexNormals();
    big.cloth = [[cloth, big.m.clone().multiply(mat4([2.36, F + 1.95, 0.62], PI / 2)), [1.1, 0.42, 0.3]]];
    big.done();
    const lid = new GB(), tail = new GB(), { size } = pier.planks.isl[0], [lx, ly, lz] = [big.x + 0.9, big.y + F, big.z - 1.88];
    for (const i of [0, 1]) pier.plank(lid, i, mat4([0.4, 0.022, 0.115 + i * 0.226], 0, [0.8 / size.x, 1, 0.22 / size.z]), [1.35, 1.18, 0.9]);
    rope(tail, [[0.72, 0.03, 0.4], [0.68, 0.1, 0.36], [0.6, 0.1, 0.36], [0.56, 0.03, 0.4], [0.56, -0.34, 0.4], [0.57, -0.6, 0.42]], 0.014);
    const lids = [add(lid.build(), M.trim), add(tail.build(), M.rope, void 0, { late: true })];
    (world.loose ??= {}).board = (k) => lids.forEach((o) => {
      o.setMatrixAt(0, mat4([lx, ly, lz], 0, 1, 0, k * 1.2));
      o.instanceMatrix.needsUpdate = true;
    });
    world.loose.board(0);
    for (const o of lids) o.computeBoundingSphere();
    const y = big.y + F, at = (x, z) => [big.x + x, big.z + z];
    put("crate", ...at(-1.7, -2.35), { y, ry: 0.05, s: 1.15, c: [1, 0.8, 0.62] });
    put("jar", ...at(1.75, -2.3), { y, s: 2 });
    put("jar", ...at(1.8, 2.3), { y, s: 1.7, c: [1.4, 1.1, 0.8] });
    put("pot", ...at(-0.2, 1.35), { y: y + 0.02, s: 1.1, solid: false });
    for (const [z, k, s] of [[0, "vase", 0.8], [0.45, "jar", 1.1], [0.85, "jar", 0.9], [1.25, "pot", 0.9]]) put(k, ...at(-2.03, z), { y: y + 1.325, s, solid: false });
    put("sack0", ...at(-1.35, -1.2), { y: y + 0.02, ry: 0.1, c: [0.9, 0.55, 0.45] });
    put("sack1", ...at(-1.3, -0.62), { y: y + 0.02, ry: -0.2, c: [0.6, 0.65, 0.9] });
    put("basket", ...at(3.7, -2.4), { y, s: 1.9 });
    put("jar", ...at(5, -1.05), { s: 2.2 });
    put("bucket", ...at(5.35, -1.55));
  }
  await pause();

  const closed = (x, z, yaw, W, D, F, H, seed) => {
    const h = new Yard(x, z, yaw), a = W / 2, d = D / 2, rise = W * 0.45, top = (u) => F + H + rise * (1 - abs(u) / a), eave = (s) => [s * (a + 0.6), top(a + 0.6)];
    for (const px of [-a, 0, a]) for (const pz of [-d, 0, d]) h.pole("p1", [px, -0.8, pz], [px, px ? F + H : F, pz], 0.95, [0.68, 0.62, 0.55], px + pz);
    for (const s of [-1, 1]) {
      h.pole("sq0", [s * a, F - 0.16, -d - 0.2], [s * a, F - 0.16, d + 1.1], 0.9);
      h.wall(s * a, -d, s * a, d, F - 0.1, F + H, void 0, s);
      h.panel(h.walls, -a, s * d, 0, s * d, F - 0.1, F + H, top(0) - 0.1, s);
      h.panel(h.walls, 0, s * d, a, s * d, F - 0.1, top(0) - 0.1, F + H, s + 0.5);
      h.roof(eave(s), [0, top(0)], -d - 0.7, d + 0.7, seed + s, 0.35);
      h.pole("p2", [s * (a + 0.02), F + 0.9, -0.42], [s * (a + 0.02), F + 1.7, -0.42], 0.35);
      h.pole("p2", [s * (a + 0.02), F + 0.9, 0.42], [s * (a + 0.02), F + 1.7, 0.42], 0.35);
    }
    h.box(-a, a, -d, d, F - 0.3, F + H);
    wedge((u, v, lo, hi) => h.box(u, v, -d, d, lo, hi), -a, a, F + H, (u) => top(u) - 0.08);
    h.shelter(-a - 0.6, a + 0.6, -d - 0.7, d + 0.7, top);
    h.boards(-a, a, d, d + 1, F);
    h.box(-a, a, d, d + 1, F - 0.3, F);
    for (const px of [-a, a]) h.pole("p0", [px, -0.8, d + 0.9], [px, F + 0.75, d + 0.9], 0.8);
    h.stair(0, d + 1, 0, 1, F);
    for (let i = 0; i < 4; i++) h.wood.add(new THREE.BoxGeometry(0.2, 1.75, 0.04), mat4([-0.32 + i * 0.212, F + 0.88, d + 0.05], 0, 1, 0, (r() - 0.5) * 0.01), { tint: [0.9 - i % 2 * 0.2, 0.72, 0.55] });
    for (const s of [-1, 1]) h.pole("p0", [s * 0.5, F, d + 0.06], [s * 0.5, F + 1.85, d + 0.06], 0.42);
    h.pole("p0", [-0.58, F + 1.85, d + 0.06], [0.58, F + 1.85, d + 0.06], 0.42);
    const glow = new GB();
    for (const x of [0.95, 1.22, 1.5]) h.pole("p2", [x, F + 0.9, d + 0.08], [x, F + 1.66, d + 0.08], 0.24);
    for (const y of [0.92, 1.64]) h.pole("p2", [0.88, F + y, d + 0.09], [1.57, F + y, d + 0.09], 0.28);
    for (const s of [-1, 1]) h.panel(glow, s * (a + 0.06), -0.4, s * (a + 0.06), 0.4, F + 0.95, F + 1.65, void 0, 0.4);
    h.panel(glow, 0.95, d + 0.06, 1.5, d + 0.06, F + 0.95, F + 1.6, void 0, 0.2);
    h.done();
    add(glow.build(), M.window, [h.m]);
    return h;
  };
  const near = closed(2.4, -47, -PI / 2 + 0.14, 4, 4.4, 1.15, 2.2, 41);
  await pause();
  const back = closed(-17.5, -55.5, 0.9, 3.8, 4.2, 1.05, 2.1, 51);
  await pause();

  const cook = new Yard(-4.4, -54.2);
  {
    const top = (x) => 3.05 - abs(x) * 0.5;
    for (const x of [-1.5, 1.5]) for (const z of [-1.6, 0, 1.6]) if (z || x > 0) cook.pole("p1", [x, -0.7, z], [x, top(x) - 0.08, z], 0.8, [0.7, 0.64, 0.57], x + z);
    for (const x of [-1.5, 1.5]) cook.pole("beam", [x, top(x) - 0.12, -1.9], [x, top(x) - 0.12, 1.9], 0.55);
    for (const s of [-1, 1]) cook.roof([s * 2.1, top(2.1)], [0, top(0)], -2.1, 2.1, 61 + s, 0.45);
    cook.shelter(-2.1, 2.1, -2.1, 2.1, top);
    cook.wall(-1.5, -1.6, 1.5, -1.6, 0, top(1.5) - 0.1);
    cook.wood.add(new THREE.BoxGeometry(0.6, 0.06, 1.5), mat4([1.1, 0.75, -0.7]), { tint: [1, 0.85, 0.7] });
    for (const z of [-1.35, -0.05]) cook.pole("p0", [1.1, -0.3, z], [1.1, 0.73, z], 0.55);
    cook.box(0.8, 1.4, -1.45, 0.05, 0, 0.78);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283;
      cook.wood.add(new THREE.IcosahedronGeometry(0.13, 1), mat4([-0.45 + cos(a) * 0.42, 0.03, 0.1 + sin(a) * 0.42], a, [1, 0.8, 1.2]), { tint: [0.5, 0.5, 0.5], tris: Array.from({ length: 240 }, (_, k) => k) });
    }
    for (let i = 0; i < 5; i++) cook.pole("p" + i % 3, [-0.45 + cos(i * 1.26) * 0.4, 0.04, 0.1 + sin(i * 1.26) * 0.4], [-0.45, 0.2, 0.1], 0.4, [0.3, 0.26, 0.22]);
    for (const s of [-1, 1]) cook.pole("p0", [-0.45, -0.2, 0.1 + s * 0.62], [-0.45, 0.95, 0.1 + s * 0.6], 0.3);
    cook.pole("p0", [-0.45, 0.93, -0.65], [-0.45, 0.93, 0.85], 0.28);
    for (let i = 0; i < 14; i++) cook.pole("p" + i % 3, [-1.75 + (i % 5) * 0.16, 0.08 + Math.floor(i / 5) * 0.14, 0.5], [-1.75 + (i % 5) * 0.16, 0.08 + Math.floor(i / 5) * 0.14, 1.45], 0.6, [0.62, 0.55, 0.48], i);
    cook.box(-1.85, -1.05, 0.5, 1.45, 0, 0.45);
    cook.done();
    world.circles.push({ x: cook.x - 0.45, z: cook.z + 0.1, r: 0.46, y0: cook.y - 0.2, y1: cook.y + 0.9 });
    spots.fire = light(cook.at(-0.45, 0.42, 0.1), { power: 15, glow: 1.2, shadow: true });
    const y = cook.y + 0.78;
    put("pot", cook.x - 0.45, cook.z + 0.1, { y: cook.y + 0.5, s: 1.4, c: [0.5, 0.45, 0.42], solid: false });
    put("jar", cook.x + 1.1, cook.z - 1.15, { y, s: 1.2, solid: false });
    put("basket", cook.x + 1.1, cook.z - 0.6, { y, s: 1.4, solid: false });
    put("bucket", cook.x + 1.05, cook.z + 0.65);
    put("jar", cook.x + 1.75, cook.z + 1.3, { s: 2.3, c: [1.3, 1, 0.75] });
    put("sack0", cook.x - 0.9, cook.z - 1.15, { ry: 0.4 });
    put("sack1", cook.x - 0.85, cook.z - 1.1, { ry: 1.5, y: cook.y + 0.18 });
  }

  const watch = new Yard(1.1, -38.4);
  {
    const A = 1.35, B = 3.05;
    watch.boards(-2.5, -0.9, -0.9, 0.9, A);
    watch.box(-2.5, -0.9, -0.9, 0.9, A - 0.25, A);
    watch.boards(-1, 1.2, -1.1, 1.1, B);
    watch.box(-1, 1.2, -1.1, 1.1, B - 0.25, B);
    for (const z of [-0.85, 0.85]) {
      watch.pole("p1", [-2.4, -0.8, z], [-2.4, A - 0.08, z], 1);
      watch.pole("sq0", [-2.6, A - 0.15, z], [-0.7, A - 0.15, z], 0.8);
    }
    for (const x of [-0.95, 1.15]) for (const z of [-1.05, 1.05]) watch.pole("p" + (x > 0 ? 1 : 2), [x, -0.8, z], [x, B + 2.5 - x * 0.28, z], 1, [0.72, 0.66, 0.6], x * z);
    for (const z of [-1.05, 1.05]) {
      watch.pole("sq1", [-1.15, B - 0.15, z], [1.35, B - 0.15, z], 0.85);
      watch.pole("p0", [-0.95, 0.2, z], [1.15, B - 0.4, z], 0.5);
      for (const y of [0.42, 0.85]) watch.pole("p2", [-0.95, B + y, z], [1.15, B + y, z], 0.38);
      watch.box(-0.95, 1.15, z - 0.06, z + 0.06, B, B + 0.88);
    }
    for (const y of [0.42, 0.85]) watch.pole("p2", [1.15, B + y, -1.05], [1.15, B + y, 1.05], 0.38);
    watch.box(1.09, 1.21, -1.05, 1.05, B, B + 0.88);
    for (const y of [1.9, 2.35, 2.78]) watch.pole("p0", [-1.02, y, -0.4], [-1.02, y, 0.4], 0.4);
    const top = (x) => B + 2.55 - x * 0.28;
    watch.roof([1.75, top(1.75)], [-1.5, top(-1.5)], -1.6, 1.6, 71, 0.45);
    watch.shelter(-1.5, 1.75, -1.6, 1.6, top);
    spots.tower = watch.hang(1.5, B + 1.85, 0, 1.25, { power: 13, glow: 1.5 });
    coil(watch.rope, [0.75, B + 0.01, 0.6], 0.28, 3, 0.02, 5);
    watch.done();
    put("crate", watch.x - 2.95, watch.z - 0.1, { ry: PI / 2 + 0.1, s: 1.2 });
  }

  const wet = new Yard(-20.4, -24.6, 0, 0.12);
  {
    const top = (x) => 3.35 - abs(x) * 0.52;
    wet.boards(-1.9, 1.9, -1.7, 1.7, 0);
    wet.floor(-1.9, 1.9, -1.7, 1.7, () => 0, 0);
    wet.boards(-0.55, 0.55, -5.4, -1.7, -0.01);
    wet.floor(-0.55, 0.55, -5.4, -1.65, () => 0, 0);
    for (const x of [-1.8, 1.8]) for (const z of [-1.6, 0, 1.6]) wet.pole("p1", [x, -3.6, z], [x, top(x) - 0.08, z], 0.95, [0.72, 0.66, 0.6], x + z);
    for (const z of [-2.6, -3.8, -5]) for (const x of [-0.6, 0.6]) wet.pole("p2", [x, -3, z], [x, 0.3 + r() * 0.3, z], 0.85);
    for (const x of [-1.7, 0, 1.7]) wet.pole("sq0", [x, -0.17, -1.8], [x, -0.17, 1.8], 0.9);
    for (const x of [-0.45, 0.45]) wet.pole("sq1", [x, -0.17, -5.4], [x, -0.17, -1.6], 0.8);
    for (const x of [-1.8, 1.8]) wet.pole("beam", [x, top(x) - 0.12, -1.9], [x, top(x) - 0.12, 1.9], 0.6);
    for (const s of [-1, 1]) wet.roof([s * 2.4, top(2.4)], [0, top(0)], -2.1, 2.1, 81 + s, 0.45);
    wet.shelter(-2.4, 2.4, -2.1, 2.1, top);
    wet.wall(-1.8, -1.6, -1.8, 1.6, 0, top(1.8) - 0.1);
    const net = (u, v) => [1.78 + 0.05 * sin(u * 7 + v * 3), 2.1 - v * 1.3 - 0.22 * sin(u * PI), -1.5 + u * 3];
    for (let i = 0; i <= 16; i++) rope(wet.rope, Array.from({ length: 5 }, (_, k) => net(i / 16, k / 4)), 0.009, [1.1, 1.1, 1]);
    for (let i = 0; i <= 8; i++) rope(wet.rope, Array.from({ length: 13 }, (_, k) => net(k / 12, i / 8)), i ? 0.009 : 0.016, [1.1, 1.1, 1]);
    wet.hang(-0.9, 2.15, 0.9, 1.15, { power: 12, glow: 1.2 });
    coil(wet.rope, [-1.2, 0.01, -1.05], 0.28, 3, 0.02, 9);
    wet.done();
    put("barrel01", wet.x - 1.35, wet.z + 1.2, { y: 0.12 });
    put("basket", wet.x + 1.2, wet.z + 1.2, { y: 0.12, s: 2 });
    put("basket", wet.x + 1.3, wet.z + 0.7, { y: 0.12, s: 1.6 });
    put("bucket", wet.x + 0.9, wet.z - 1.35, { y: 0.12 });
  }
  await pause();

  const beach = new Yard(-9.6, -29.6, 0.35);
  {
    const N = 22, K = 12, pos = [], uv = [], idx = [];
    for (const skin of [0, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) {
      const u = i / N * 2 - 1, a = (j / K - 0.5) * PI, w = (0.52 - skin * 0.035) * max(0.02, 1 - abs(u) ** 2.6), keel = 0.42 * abs(u) ** 3, deep = 0.52 + 0.3 * abs(u) ** 3;
      pos.push(w * sin(a) * (1 + 0.12 * cos(a)), keel + (deep - keel) * (1 - cos(a) ** 0.7) + skin * 0.035 * cos(a), u * 2.4);
      uv.push(u * 1.3, j / K * 1.1);
    }
    for (const skin of [0, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
      const a = skin * (N + 1) * (K + 1) + i * (K + 1) + j, b = a + K + 1;
      idx.push(...skin ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]);
    }
    const hull = new THREE.BufferGeometry();
    hull.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    hull.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    hull.setIndex(idx);
    hull.computeVertexNormals();
    beach.wood.add(hull, mat4([0, 0.02, 0], 0, 1, 0.13, 0.16), { tint: [1.25, 1.05, 0.85] });
    for (const z of [-1.1, 0.2, 1.3]) beach.wood.add(new THREE.BoxGeometry(0.92 - abs(z) * 0.12, 0.035, 0.2), mat4([-0.06, 0.42 - z * 0.13, z], 0, 1, 0.13, 0.16), { tint: [1.3, 1.1, 0.9] });
    for (const z of [-1.3, 1.2]) beach.pole("p1", [-0.9, 0 - z * 0.13, z], [0.9, 0 - z * 0.13, z], 0.8);
    beach.pole("p0", [-0.75, -0.1, -1.6], [-0.2, 0.62, 1.7], 0.3, [0.95, 0.85, 0.7]);
    for (const [w, z0, z1, y] of [[0.46, -1.35, 1.35, 0.52], [0.3, -2, -1.35, 0.6], [0.3, 1.35, 1.9, 0.36]]) beach.box(-w - 0.04, w - 0.04, z0, z1, -0.3, y);
    beach.done();
  }
  const rack = new Yard(-14.6, -30.6, 0.2);
  {
    for (const x of [-1.2, 1.2]) for (const z of [-0.45, 0.45]) rack.pole("p" + (x > 0 ? 0 : 2), [x, -0.6, z], [x, 1.25, z], 0.6);
    for (const z of [-0.45, 0.45]) rack.pole("p1", [-1.4, 1.2, z], [1.4, 1.2, z], 0.42);
    for (let i = 0; i < 17; i++) rack.pole("p" + i % 3, [-1.25 + i * 0.156, 1.24, -0.55], [-1.25 + i * 0.156, 1.24, 0.55], 0.16, [1, 0.9, 0.75]);
    for (let i = 0; i < 26; i++) {
      const x = -1.15 + i % 9 * 0.29 + (r() - 0.5) * 0.06, z = -0.33 + Math.floor(i / 9) * 0.33, m = mat4([x, 1.275, z], (r() - 0.5) * 0.5, 1), t = [2.6 + r(), 2.3 + r(), 2];
      rack.thatch.add(new THREE.SphereGeometry(1, 8, 5), m.clone().multiply(mat4([0, 0, 0], 0, [0.042, 0.012, 0.12])), { tint: t });
      rack.thatch.add(new THREE.ConeGeometry(0.05, 0.08, 4), m.clone().multiply(mat4([0, 0, -0.14], 0, [1, 1, 0.2], PI / 2)), { tint: t });
    }
    rack.box(-1.3, 1.3, -0.5, 0.5, 0, 1.27);
    rack.done();
    put("basket", -12.9, -31, { s: 2 });
    put("bucket", -13.1, -31.6);
  }
  const line = new Yard(-13.6, -37.2, 0.08), cloths = [...big.cloth];
  {
    for (const x of [-2.3, 2.3]) line.pole("p1", [x, -0.6, 0], [x, 2.05, 0], 0.65);
    const s = sag([-2.3, 1.95, 0], [2.3, 1.95, 0], 0.16, 20);
    rope(line.rope, s, 0.012);
    for (const [x, w, h, c] of [[-1.45, 0.95, 1.05, [0.42, 0.6, 1.25]], [-0.2, 1.1, 1.25, [1.5, 1.35, 1.1]], [1.15, 0.9, 0.95, [1.35, 0.42, 0.25]]]) {
      const g = new THREE.PlaneGeometry(w, h, 26, 8), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const px = P.getX(i), v = 0.5 - P.getY(i) / h, t = (x + px + 2.3) / 4.6;
        P.setXYZ(i, px, 1.95 - 0.64 * t * (1 - t) - v * h, 0.012 + v * (0.045 * sin(px * 17 + x) + 0.03 * sin(px * 7)));
      }
      g.computeVertexNormals();
      cloths.push([g, line.m.clone().multiply(mat4([x, 0, 0])), c]);
    }
    line.done();
  }
  for (const [g, m, c] of cloths) {
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    add(g, M.sack, [m], { tints: [c.map((v) => v * 1.7)], cast: true });
  }

  const plot = new Yard(-23.4, -41.5);
  {
    const X = 2.6, Z = 3.2;
    const side = (ax, az, bx, bz) => {
      const n = Math.round(hypot(bx - ax, bz - az) / 0.85);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        plot.pole("p" + i % 3, [ax + (bx - ax) * t, -0.4, az + (bz - az) * t], [ax + (bx - ax) * t + (r() - 0.5) * 0.06, 0.8 + r() * 0.15, az + (bz - az) * t], 0.42, [0.85, 0.78, 0.68], i);
      }
      for (const y of [0.32, 0.65]) plot.pole("p1", [ax, y, az], [bx, y + 0.03, bz], 0.28, [0.85, 0.78, 0.68]);
      plot.box(min(ax, bx) - 0.05, max(ax, bx) + 0.05, min(az, bz) - 0.05, max(az, bz) + 0.05, -0.2, 0.75);
    };
    side(-X, -Z, X, -Z);
    side(-X, Z, X, Z);
    side(-X, -Z, -X, Z);
    side(X, -Z, X, -0.7);
    side(X, 0.7, X, Z);
    plot.done();
    put("bucket", plot.x + 1.9, plot.z + 2.6);
  }

  const taken = (x, z, m) => [[-10, -6.4, -58.2, -54.6], [-17.6, -8.6, -46.4, -39.4], [-1, 5, -49.8, -44.2], [-20.6, -13.6, -58.6, -51.8], [-6.7, -2, -56.6, -51.8], [-2.2, 2.6, -39.7, -37], [-26.2, -20.6, -45, -38], [-17, -10.6, -38.2, -36.2], [-10.7, -8.5, -32, -27.2], [-16.2, -12.6, -31.6, -29.6], [-21.2, -19.6, -31, -22]].some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const free = (x, z, m = 0.4, way = 1.1) => inland(x, z) > 3.2 && trail(x, z) > way && !taken(x, z, m);

  const crown = [[3, [1.7, 8.4, 0.5]], [8, [2.6, 7.2, -0.8]]].map(([seed, top]) => {
    const wood = new GB(), bole = palm(null, wood, [0, -0.5, 0], top, seed, 1.08);
    return { leaf: coconut(new V3(...top), seed, 1.08), wood: wood.build(), bole };
  });
  await pause();
  const stem = [];
  for (const [i, [x, z, a, s]] of [[-3.6, -31.2, 2.8, 1], [3.1, -42.4, 0.4, 1.12], [-9.2, -39.2, 1.9, 0.9], [-19.6, -36, 3.4, 1.05], [-24.5, -31.6, 2.6, 1], [-10.2, -48.7, 0.6, 1.15], [-1, -51.3, 5.6, 1], [5.6, -53.5, 0.9, 1.1], [-22.4, -50.4, 3.9, 1.1], [-12.6, -59.4, 2, 1.2], [-3.4, -60.8, 4.4, 1.15], [-27.8, -47, 1, 1.2], [-28.4, -37, 5, 1.1], [-21, -60.5, 0.3, 1.25], [7.2, -60.4, 2.4, 1.2]].entries()) {
    const { leaf, wood, bole } = crown[i % 2], m = mat4([x, ground(x, z), z], a, s);
    S.leaves.push(add(leaf, M.plant, [m], { late: true }));
    stem.push(add(wood, M.pole, [m], { cast: true }));
    (world.crowns ??= []).push(new V3(...(i % 2 ? [2.6, 7, -0.8] : [1.7, 8.2, 0.5])).applyMatrix4(m));
    trunk(world, bole.map((p) => p.clone().applyMatrix4(m)), 0.145 * s);
  }

  const scatter = (geo, mat, spot, tints, o = {}) => add(geo, mat, spot, { tints, ...o });
  const some = (n, size, pick, ok) => {
    const list = [], tints = [];
    for (let i = 0; i < n * 12 && list.length < n; i++) {
      const [x, z] = pick(), s = size[0] + r() * (size[1] - size[0]), k = 0.75 + r() * 0.5;
      if (!ok(x, z)) continue;
      list.push(mat4([x, ground(x, z) - 0.02, z], r() * 6.3, s, (r() - 0.5) * 0.15, (r() - 0.5) * 0.15));
      tints.push([k, k, k * 0.95]);
    }
    return [list, tints];
  };
  const wide = () => [-29 + r() * 40, -61 + r() * 33], byPath = () => {
    const p = wide();
    return trail(...p) < 5 ? p : [99, 0];
  };
  const tuft = lalang(5);
  const beds = new Map(), [list, tints] = some(330, [0.7, 1.7], () => r() < 0.7 ? byPath() : wide(), (x, z) => free(x, z, 0, 0.75));
  list.forEach((m, i) => {
    const k = Math.floor(m.elements[12] / 9) + "," + Math.floor(m.elements[14] / 9);
    if (!beds.has(k)) beds.set(k, [[], []]);
    beds.get(k)[0].push(m);
    beds.get(k)[1].push(tints[i]);
  });
  for (const [m, t] of beds.values()) scatter(tuft, M.plant, m, t, { late: true, reach: 17 });
  const trees = [banana(3), banana(5, { fruit: true }), banana(9, { tall: 2.5 })];
  {
    const each = trees.map(() => [[], []]);
    for (const [i, [x, z, s]] of [[-5, -31.6, 0.9], [-9.8, -36.6, 1], [-18.9, -39.2, 1.15], [-18.6, -47.4, 1], [-1.6, -42.2, 0.95], [5.4, -44, 1.1], [-0.6, -56, 1.15], [-5.4, -59.4, 1.1], [-13.4, -49.6, 0.9], [-24.6, -39.6, 1.05], [-24.2, -35, 1.1], [2.8, -56.6, 1.15]].entries()) {
      const [list, tints] = each[i % 3], m = mat4([x, ground(x, z), z], r() * 6, s);
      list.push(m);
      if (i % 3 === 1) (world.bunches ??= []).push(new V3(0.42, 1.36, 0.28).applyMatrix4(m));
      tints.push([0.9 + r() * 0.2, 1, 0.9]);
    }
    each.forEach(([list, tints], i) => scatter(trees[i], M.plant, list, tints, { cast: true, late: true }));
  }
  {
    const rows = [], tints = [];
    for (const x of [-1.6, -0.6, 0.4, 1.4]) for (let z = -2.5; z < 2.6; z += 0.5) {
      const wx = plot.x + x + (r() - 0.5) * 0.12, wz = plot.z + z;
      rows.push(mat4([wx, ground(wx, wz), wz], r() * 6, 0.42 + r() * 0.3));
      tints.push([0.8, 1, 0.7]);
    }
    scatter(keladi(12), M.plant, rows, tints, { late: true, reach: 26 });
  }
  const rim = () => {
    const k = r();
    return k < 0.45 ? [-28 + r() * 36, -58.4 - r() * 3.4] : k < 0.8 ? [-26.8 - r() * 3, -32 - r() * 29] : wide();
  };
  for (const [k, n, s] of [["ferna", 45, [1.3, 2.6]], ["fernd", 45, [1.3, 2.6]], ["fernc", 16, [1.2, 2.2]]]) {
    const [list, tints] = some(n, s, rim, (x, z) => free(x, z, 0.1, 1.2));
    props[k] = list.map((m, i) => [m, tints[i]]);
  }
  scatter(trees[0], M.plant, ...some(20, [1, 1.5], () => r() < 0.6 ? [-30 + r() * 38, -61.6 - r() * 2.4] : [-29.6 - r() * 2, -33 - r() * 28], (x, z) => inland(x, z) > 2 && trail(x, z) > 2.2), { late: true });
  const by = (n, size, way, near) => some(n, size, wide, (x, z) => free(x, z, 0.35, way) && !free(x, z, near, way) && hypot(x + 24.3, z + 54.6) > 3.3);
  const bush = (geo, n, size, way, near, o = {}) => scatter(geo, M.plant, ...by(n, size, way, near), { late: true, reach: 30, ...o });
  bush(shrub(4, { bloom: "ixora" }), 11, [0.9, 1.5], 1.3, 1.5, { cast: true });
  bush(shrub(6, { size: 0.85, leaf: 0.13, wide: 0.085, tint: [0.06, 0.15, 0.025], bloom: "raya", blooms: 11, count: 420 }), 8, [0.9, 1.35], 1.5, 1.6, { cast: true });
  bush(pandan(2), 16, [0.8, 1.4], 1.2, 1.3);
  bush(serai(3), 12, [0.8, 1.2], 1.2, 1.2);
  scatter(keladi(2), M.plant, ...some(26, [0.8, 1.5], () => r() < 0.5 ? rim() : wide(), (x, z) => free(x, z, 0.3, 1.4)), { late: true, reach: 30 });
  const nut = [pinang(4, 6.4), pinang(8, 5.5)], [grove, hue] = some(13, [0.9, 1.15], wide, (x, z) => free(x, z, 0.7, 1.6) && hypot(x + 24.3, z + 54.6) > 3.6);
  for (const i of [0, 1]) S.leaves.push(scatter(nut[i], M.plant, grove.filter((_, k) => k % 2 === i), hue.filter((_, k) => k % 2 === i), { late: true }));
  for (const m of grove) trunk(world, Array.from({ length: 4 }, (_, k) => new V3(0, k * 1.7, 0).applyMatrix4(m)), 0.085);
  {
    const m = mat4([-16.2, ground(-16.2, -48.2), -48.2], 0.8, 1.1);
    S.leaves.push(add(emblica(1400), M.plant, [m], { late: true }));
    trunk(world, [[0, -0.3, 0], [-0.1, 0.8, 0.06], [0.35, 2.1, 0.1], [0.5, 2.7, 0.15]].map((p) => new V3(...p).applyMatrix4(m)), 0.16);
  }
  const lawn = turf(land.map, own, (x, z) => taken(x, z, -0.2) || hypot(x + 24.3, z + 54.6) < 2.75);
  for (const o of lawn.meshes) {
    all.add(o);
    see.push(o);
  }
  const fallen = new GB();
  litter(fallen, 700, (q) => {
    const [ax, az] = [-28 + q() * 36, -60 + q() * 31];
    return [ax, az];
  }, 0, 5);
  for (let i = 0; i < fallen.p.length; i += 3) fallen.p[i + 1] += ground(fallen.p[i], fallen.p[i + 2]);
  add(fallen.build(), M.thatch, void 0, { late: true });
  await pause();

  let gate;
  const fence = new Yard(0, 0, 0, 0);
  {
    const run = (ax, az, bx, bz) => {
      const n = Math.round(hypot(bx - ax, bz - az) / 1.25);
      let last = null;
      for (let i = 0; i <= n; i++) {
        const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, y = ground(x, z);
        fence.pole("p" + i % 3, [x, y - 0.4, z], [x + (r() - 0.5) * 0.1, y + 1 + r() * 0.2, z], 0.55, [0.7, 0.65, 0.58], i);
        if (last) for (const h of [0.4, 0.8]) fence.pole("p" + (i + 1) % 3, [last[0], last[1] + h, last[2]], [x, y + h + 0.03, z], 0.34, [0.7, 0.65, 0.58]);
        last = [x, y, z];
      }
      along([[ax, az], [bx, bz]], 5, ([x0, z0], [x1, z1]) => {
        const y = (ground(x0, z0) + ground(x1, z1)) / 2;
        world.boxes.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: abs(x1 - x0) / 2 + 0.05, hz: abs(z1 - z0) / 2 + 0.05, a: 0, y0: y - 1, y1: y + 1.05 });
      });
    };
    run(-29, -61, -12, -61);
    run(-9.2, -61, 11, -61);
    run(-29, -61, -29, -50.3);
    run(-29, -47.7, -29, -30.5);
    fence.done();
    const bars = new Yard(-10.6, -61);
    for (const y of [0.4, 0.8]) bars.pole("p1", [-1.5, y, 0.08], [1.5, y + 0.03, 0.08], 0.4);
    bars.done();
    const shut = { x: -10.6, z: -61, hx: 1.4, hz: 0.05, a: 0, y0: -1, y1: 1 };
    world.boxes.push(shut);
    gate = { bars: all.children.at(-1), shut };
  }

  post(1.75, -30.4, 2.4, 1, { power: 12, glow: 1.2 });
  spots.path = post(-3.4, -39.4, 2.35, -1, { power: 11, glow: 1.1 });
  post(-9.3, -51, 2.4, -1, { power: 11, glow: 1.1 });
  for (const [k, x, z, s, ry] of [["barrel01", -1.75, -29.7, 1, 1], ["barrel02", -2.35, -30.2, 0.97, 2], ["crate", 2.6, -31.4, 1.15, 0.4], ["jar", -11.4, -47.5, 2.2, 1], ["barrel02", -11.9, -39.7, 0.95, 1], ["crate", -9.2, -45.6, 1.1, 0.3]]) put(k, x, z, { s, ry });
  put("jar", ...near.at(1.55, 0, 3.9).toArray().filter((_, i) => i !== 1), { s: 2.1 });
  put("basket", ...back.at(-1.4, 0, 3.8).toArray().filter((_, i) => i !== 1), { s: 1.9 });

  for (const [k, list] of Object.entries(props)) {
    const o = goods[k][0];
    const mat = own(o.mat), each = /barrel|jar|basket|crate/.test(k) ? list.map((l) => [l]) : [list];
    for (const some of each) add(o.geo, mat, some.map((l) => l[0]), { tints: some.map((l) => l[1]), cast: !k.startsWith("fern"), late: /fern|basket|pot|vase|bucket/.test(k), reach: each.length > 1 ? 19 : 44 });
  }
  for (const { geo, mat } of lamp) add(geo, own(mat), lanterns, { late: true });
  const flock = hens([[-6, -46.5], [-7.4, -51.4], [-9.6, -40], [-8.8, -47.4], [-3.6, -50.4], [-17, -49.4]], M.thatch, ground);
  const snow = dot(255, 255, 255), full = dot(255, 255, 255);
  snow.colorSpace = THREE.SRGBColorSpace;
  const birds = egrets(own(patch(Object.assign(mats.thatch.clone(), { map: snow, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 })), (h) => h.heard?.push("wings"));
  for (const o of [...flock.meshes, ...birds.meshes]) all.add(o);
  see.push(...birds.meshes);

  const fire = new GB();
  for (let i = 0; i < 7; i++) fire.add(new THREE.ConeGeometry(0.075, 0.42 + i % 3 * 0.1, 5, 4), mat4([cos(i * 2.4) * 0.09 * (i ? 1 : 0), 0.2, sin(i * 2.4) * 0.09 * (i ? 1 : 0)], i, 1, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4));
  const fg = fire.build(), fc = fg.attributes.color, fp = fg.attributes.position;
  for (let i = 0; i < fc.count; i++) {
    const h = min(1, max(0, fp.getY(i) / 0.5));
    fc.setXYZ(i, 5 - h * 3.4, 2.4 - h * 2.1, 0.5 - h * 0.48);
  }
  const flame = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  flame.position.copy(cook.at(-0.45, 0.06, 0.1));
  world.hearth = flame.position.clone();
  all.add(flame);
  see.push(flame);

  const parts = [...all.children], keep = new Set([earth, ...stem]);
  S.hideInDeck.push(...parts);
  S.hideInWater.push(...parts.filter((o) => !keep.has(o)));

  const jetty = LAMPS.filter((l) => l.light), soft = jetty.filter((l) => !l.shadow);
  const pairs = (a, b) => a.map((l, i) => [l, b[i]]);
  const byShadow = (s) => lit.filter((l) => !!l.shadow === s), plain = byShadow(false);
  const first = pairs([...jetty.filter((l) => l.shadow), ...soft.slice(-2)], [...byShadow(true), plain.find((l) => l.p.z > -31 && l.p.x > 0), spots.path]);
  const second = pairs(soft.slice(0, 3), plain.filter((l) => !first.some((p) => p[1] === l)));
  const swaps = [{ list: first, z: -20.5, on: false }, { list: second, z: -29.5, on: false }];
  const calm = { tl: G.uTL.value.map((v) => v.clone()), a: G.uBoxA.value.map((v) => v.clone()), b: G.uBoxB.value.map((v) => v.clone()), at: S.sun.position.clone(), to: S.sun.target.position.clone() };
  const shade = [[0, big, [-2.2, 1.3, -2.7], [2.2, 4.6, 2.7]], [1, big, [-2.4, -0.6, -2.9], [4.3, 1.1, 2.9]], [3, near, [-2.2, -0.6, -2], [2.2, 1, 2]], [4, cook, [-1.8, -0.4, -1.8], [1.8, 2.3, 1.8]]];
  S.seat = () => {
    const { on } = swaps[0];
    S.sun.position.copy(calm.at);
    S.sun.target.position.copy(calm.to);
    if (on) for (const o of [S.sun, S.sun.target]) o.position.add(new V3(-8, 0, -43));
    const c = S.sun.shadow.camera, k = on ? 17 : 9;
    Object.assign(c, { left: -k, right: k, top: on ? 17 : 11, bottom: -k, near: 1, far: 45 });
    c.updateProjectionMatrix();
  };
  const move = (s, on) => {
    s.on = on;
    for (const [a, b] of s.list) {
      const [from, to] = on ? [a, b] : [b, a];
      to.light = from.light;
      from.light = null;
      to.light.position.copy(to.p);
      to.power = 0;
    }
    if (s !== swaps[0]) return;
    [spots.porch, spots.fire, spots.tower].forEach((l, i) => G.uTL.value[i].copy(on ? l.p : calm.tl[i]));
    for (const [i, h, a, b] of shade) {
      const p = h.at(...a), q = h.at(...b);
      G.uBoxA.value[i].copy(on ? p.clone().min(q) : calm.a[i]);
      G.uBoxB.value[i].copy(on ? p.max(q) : calm.b[i]);
    }
    S.seat();
    queue.splice(0, queue.length, S.sun, ...first.map((p) => p[on ? 1 : 0].light).filter((l) => l.castShadow));
  };
  const queue = [], shy = [], ball = new THREE.Sphere();
  for (const l of jetty) l.full = l.power;
  for (const g of S.scene.children) if (g.type === "Group") for (const o of g.children) if (o.isInstancedMesh && o.geometry.boundingSphere && g.scale.x === 1) shy.push([o, g]);
  for (const o of parts) {
    if (o === flame || flock.meshes.includes(o) || birds.meshes.includes(o) || lawn.meshes.includes(o)) continue;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    shy.push([o, all]);
  }
  let tick = 0;
  (S.fogs ??= []).push(mist);
  const update = (hero, cam, dt) => {
    const z = cam.position.z, k = min(1, max(0, (-1 - z) / 11));
    all.visible = z < -1 || air.clear > 0;
    mist.value = air.clear ? 1 : 1 + 6 * (1 - k) ** 2;
    for (const s of swaps) if ((s.on ? z > s.z + 3 : z < s.z) && s.list.every((p) => p[+s.on].light)) move(s, !s.on);
    for (const l of [...jetty, ...lit]) if (l.light) l.power += (l.full - l.power) * min(1, dt * 1.6);
    for (const s of [S.sun, ...jetty, ...lit].map((l) => l.isLight ? l : l.light)) if (s?.castShadow) {
      s.shadow.autoUpdate = false;
      if (s.shadow.needsUpdate = !!s.due) s.due = false, renderer.shadowMap.needsUpdate = true;
    }
    if (queue.length) {
      queue.shift().shadow.needsUpdate = true;
      renderer.shadowMap.needsUpdate = true;
    }
    if (gate && tick % 12 === 0 && world.floors.some((f) => -10.6 > f.x0 && -10.6 < f.x1 && -62.2 > f.z0 && -62.2 < f.z1 && (f.at ? f.at(-10.6, -62.2) : f.y) > -1)) {
      gate.bars.removeFromParent();
      gate.shut.y0 = gate.shut.y1 = -1000;
      gate = null;
    }
    if (tick++ % 12 === 0) for (const [o, g] of shy) {
      ball.copy(o.boundingSphere ?? o.geometry.boundingSphere).applyMatrix4(g.matrixWorld);
      o.layers.mask = ball.center.distanceTo(cam.position) - ball.radius < (o.userData.reach ?? 44) * air.reach ? 1 : 0;
    }
    if (!all.visible) return;
    lawn.at(cam);
    if (z < -18) flock.step(hero, dt);
    birds.step(hero, cam, dt);
    const t = G.uTime.value;
    flame.scale.set(1 + 0.12 * sin(t * 11), 1 + 0.22 * sin(t * 13.7) * sin(t * 5.1), 1 + 0.12 * cos(t * 9));
    flame.rotation.y = sin(t * 2.3) * 0.5;
  };
  return { groups: [all], see, update };
}
