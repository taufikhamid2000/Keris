import * as THREE from "three";
import { air } from "./hours.js";
import { box, dot, face } from "./istana.js";
import { GB, mat4, rope, sag } from "./kit.js";
import { coarse } from "./lean.js";
import { pause } from "./load.js";
import { chance, height, mix, ss, WATER } from "./map.js";
import { rng } from "./noise.js";
import { FLEET, jetties } from "./berths.js";
import { BEDS } from "./rest.js";
import { BRIDGE, FOOTBRIDGE, HOUSES } from "./plan.js";
import { Frame, frame, kinds, settle, speck, spin, STUFF } from "./rumah.js";
import { JARS } from "./goods.js";
import { stock as arrange, wares } from "./pasar.js";
import { calm, lift } from "./lift.js";
import { claim, yieldUp } from "./lend.js";
import { LAMPS } from "./scene.js";
import { places } from "./tempat.js";
import { TRADES } from "./townsfolk.js";
import { G, patch } from "./shading.js";
import { Crop, farHouses } from "./stage.js";
const V3 = THREE.Vector3, { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math, NEAR = 21, MID = 128;
const FIRM = { jar: [0.11, 0.31], barrel01: [0.36, 0.92], barrel02: [0.36, 0.92], crate: [0.34, 0.34], bucket: [0.17, 0.36], basket: [0.13, 0.2] };

function bricks() {
  const W = 128, H = 128, c = new Uint8Array(W * H * 4), n = new Uint8Array(W * H * 4), r = rng(77), tone = Array.from({ length: 64 }, () => 0.72 + r() * 0.5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const row = floor(y / 16), u = (x + (row % 2) * 16) % W, k = row * 8 + floor(u / 32), a = min(u % 32, 31 - u % 32), b = min(y % 16, 15 - y % 16), gap = a < 1 || b < 1 ? 0 : a < 2 || b < 2 ? 0.7 : 1, g = gap ? tone[k % 64] * (0.86 + r() * 0.26) * (0.75 + 0.25 * gap) : 0.4, o = (y * W + x) * 4;
    c.set([min(255, 168 * g), min(255, 128 * g), min(255, 106 * g), 255], o);
    n.set([128 + (a < 3 ? (u % 32 < 16 ? -46 : 46) : 0) + r() * 14 - 7, 128 + (b < 3 ? (y % 16 < 8 ? -46 : 46) : 0) + r() * 14 - 7, 235, 255], o);
  }
  return [c, n].map((d, i) => {
    const t = new THREE.DataTexture(d, W, H);
    Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
    if (!i) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

export function perahu(gb, L, B, D, tint, low = false) {
  const N = low ? 8 : 18, K = low ? 5 : 9, p = [], uv = [], idx = [];
  for (const skin of [0, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) {
    const u = i / N * 2 - 1, a = (j / K - 0.5) * PI, w = (B / 2 - skin * 0.04) * max(0.03, 1 - abs(u) ** 2.4), rise = D * (0.95 * abs(u) ** 3.2), keel = -D * 0.62 * (1 - abs(u) ** 4), y = keel + (rise + D * 0.42 - keel) * (1 - cos(a) ** 0.75) + skin * 0.05 * cos(a);
    p.push(w * sin(a), y, u * L / 2 * (1 + 0.05 * (1 - cos(a))));
    uv.push(u * L * 0.3, j / K * 1.4);
  }
  for (const skin of [0, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
    const a = skin * (N + 1) * (K + 1) + i * (K + 1) + j, b = a + K + 1;
    idx.push(...skin ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  gb.add(g, new THREE.Matrix4(), { tint });
  const n = low ? 2 : round(L / 1.1);
  for (let i = 1; i < n; i++) {
    const u = i / n * 2 - 1;
    box(gb, 0, D * 0.2, u * L / 2 * 0.84, B * (1 - abs(u) ** 2.4) * 0.92, 0.05, 0.22, tint.map((v) => v * 1.1));
  }
}
function ship(seed) {
  const gb = new GB(), r = rng(seed), hull = [0.11, 0.07, 0.045], sail = [0.44, 0.36, 0.24], L = 26, B = 7.5;
  const ring = (u, y, k) => {
    const w = B / 2 * k * max(0.12, 1 - abs(u) ** 3.2);
    return [[-w, y, u * L / 2], [w, y, u * L / 2]];
  }, N = 7;
  for (let i = 0; i < N; i++) {
    const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1, top = (u) => 2.6 + 2.6 * abs(u) ** 2.4 + (u < -0.4 ? 1.3 : 0), [p, q] = [ring(a, -0.6, 0.55), ring(b, -0.6, 0.55)], [s, t] = [ring(a, top(a), 1), ring(b, top(b), 1)], uv = Array(4).fill([0, 0]), g = hull.map((v) => v * (0.85 + r() * 0.3));
    face(gb, [p[1], q[1], t[1], s[1]].reverse(), uv, g);
    face(gb, [p[0], q[0], t[0], s[0]], uv, g);
    face(gb, [s[0], s[1], t[1], t[0]].reverse(), uv, hull.map((v) => v * 1.5));
  }
  for (const [z, h, w] of [[6.5, 13, 5.5], [-0.5, 17, 7.5], [-8, 11, 4.5]]) {
    box(gb, 0, h / 2 + 1, z, 0.32, h, 0.32, hull);
    const n = 5, a = 0.5 + r() * 0.2, P = (u, v) => [(u - 0.35) * w * cos(a) + 0.5 * sin(v * PI), 4 + v * (h - 4.5) + u * 1.1, z + (u - 0.35) * w * sin(a) + 0.7 * sin(u * PI) * sin(v * PI)];
    for (let i = 0; i < n; i++) face(gb, [P(0, i / n), P(1, i / n), P(1, (i + 1) / n), P(0, (i + 1) / n)], Array(4).fill([0, 0]), sail.map((v) => v * (0.8 + (i % 2) * 0.25)));
  }
  return gb.build();
}

function cage(full) {
  full.computeBoundingBox();
  const { min: a, max: b } = full.boundingBox, gb = new GB(), w = (b.x - a.x) / 2, h = b.y - a.y, tint = [0.32, 0.2, 0.13];
  for (const [y, s, t] of [[0.04, 0.95, 0.05], [0.66, 0.95, 0.04]]) box(gb, 0, a.y + h * y, 0, w * 2 * s, h * t, w * 2 * s, tint);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(gb, x * w * 0.84, a.y + h * 0.34, z * w * 0.84, w * 0.16, h * 0.62, w * 0.16, tint);
  gb.add(new THREE.ConeGeometry(w * 1.25, h * 0.2, 4, 1, true), mat4([0, a.y + h * 0.77, 0], PI / 4), { tint });
  return gb.build();
}

export async function loadTowns({ S, world }) {
  const { land } = S, base = S.kit.mats.thatch, { pier, goods, lamp } = S.kit, group = new THREE.Group(), works = new THREE.Group(), r = rng(1511), WHITE = new THREE.Color(1, 1, 1);
  group.userData.own = works.userData.own = true;
  group.visible = works.visible = false;
  S.hideInDeck.push(group, works);
  const skin = (over, kind) => land.own(patch(Object.assign(base.clone(), over), kind, { shade: 1 })), [brick, dent] = bricks(), white = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const M = {
    roof: skin({ color: new THREE.Color(0.66, 0.55, 0.45), normalScale: new THREE.Vector2(0.6, 0.6) }, "thatch"),
    wood: skin({ map: G.uDetD.value, normalMap: G.uDetN.value }, "prop"),
    wall: land.own(patch(Object.assign(S.kit.mats.wall.clone(), { normalScale: S.kit.mats.wall.normalScale.clone() }), "wall", { shade: 1 })),
    stone: skin({ map: brick, normalMap: dent }, "prop"),
    cloth: skin({ map: white, normalMap: S.kit.mats.sack.normalMap, roughnessMap: white, metalnessMap: white, aoMap: white, roughness: 0.95, metalness: 0 }, "prop"),
    pole: land.dress(S.kit.mats.pole), trim: land.dress(S.kit.mats.trim), rope: land.dress(S.kit.mats.rope)
  };
  land.mats = M;
  const parts = (k) => STUFF.filter((n) => k[n].i.length).map((n) => ({ geo: k[n].build(), mat: M[n], dye: n === "cloth" }));
  const DYE = [[0.62, 0.09, 0.05], [0.09, 0.13, 0.33], [0.66, 0.4, 0.09], [0.6, 0.55, 0.45], [0.42, 0.07, 0.06], [0.12, 0.27, 0.2]], TINT = [[1, 1, 1], [1.12, 1.02, 0.9], [0.86, 0.84, 0.82], [1.05, 0.94, 0.84], [0.94, 0.96, 0.92], [0.8, 0.74, 0.68]];
  const houses = HOUSES.map((h) => {
    const t = TINT[h.seed % 6], g = 0.88 + 0.26 * chance(h.seed, 5);
    return { ...h, s: 1, c: t.map((v) => v * g), dye: h.kind === "lapak" ? DYE[h.seed % DYE.length] : null };
  }), crops = {}, stuff = {}, tiers = (name, parts, cells) => [null, ...cells].map((c, i) => new Crop(group, c ? parts.map((p) => ({ ...p, geo: coarse(p.geo, c) })) : parts, [40, 60, 110][i], { name }));
  let called = false, ready = false, at = null, gleam = null, fleet = null;

  const bridge = () => {
    const { x0, x1, z, y, w } = BRIDGE, k = new Frame(31), L = x1 - x0, low = x0 + 6.5, poles = new GB(), trim = new GB(), ropes = new GB(), add = (kind, o) => land.solid.add(kind, o), deck = (u) => u < low ? mix(0.5, y, ss(x0 - 1, low, u)) : y;
    const keep = world.circles.length;
    for (let x = x0 + 0.6, i = 0; x < x1; x += 3.92, i++) for (const s of [-1, 0, 1]) {
      const tall = x > low + 1 && x < x1 - 5 && s && i % 2 === 0;
      pier.pole(poles, "p" + (i + s + 3) % 3, [x, -5.6, z + s * (w - 0.15)], [x + (r() - 0.5) * 0.08, s ? tall ? y + 3.35 : deck(x) + 1.02 : deck(x) - 0.2, z + s * (w - 0.15)], 1.15, [0.78, 0.7, 0.62], i + s);
      if (!s) pier.pole(poles, "beam", [x, deck(x) - 0.24, z - w - 0.3], [x, deck(x) - 0.24, z + w + 0.3], 0.85, [0.7, 0.62, 0.54]);
    }
    for (const s of [-1, 1]) for (let x = x0 + 0.6; x < x1 - 2; x += 3.92) {
      const b = min(x1, x + 3.92);
      pier.pole(poles, "p1", [x, deck(x) + 0.92, z + s * (w - 0.13)], [b, deck(b) + 0.92, z + s * (w - 0.13)], 0.46, [0.8, 0.72, 0.62]);
      rope(ropes, sag([x, deck(x) + 0.52, z + s * (w - 0.13)], [b, deck(b) + 0.52, z + s * (w - 0.13)], 0.1), 0.018, [0.9, 0.85, 0.75]);
    }
    for (const c of world.circles.splice(keep)) add("circles", c);
    const n = round(L / 0.226);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * L / n, { size } = pier.planks.isl[i % pier.planks.isl.length], g = 0.75 + r() * 0.45;
      pier.plank(trim, i, mat4([x, deck(x) + (r() - 0.6) * 0.014, z + (r() - 0.5) * 0.07], PI / 2 + (r() - 0.5) * 0.012, [(w * 2 + 0.1) / size.x, 1, (L / n - 0.006) / size.z]), [g * 1.05, g * 0.97, g * 0.88]);
    }
    k.top({ x0: low + 1.4, x1: x1 - 5.6, z0: z - w + 0.1, z1: z + w - 0.1, y: y + 3.3, rise: 2.05, over: 0.75, side: 0.6, sway: 0.5, gable: null });
    for (let x = low + 1.4, i = 0; x < x1 - 5; x += 3.92, i++) box(k.wood, x, y + 3.24, z, 0.15, 0.17, w * 2, [0.5, 0.4, 0.32]);
    const wares = [["jar", "jar", "pot", "vase"], ["basket", "basket", "sack0", "sack1"], ["crate", "vase", "jar", "pot"], ["basket", "jar", "basket", "jar"], ["sack0", "crate", "pot", "basket"], ["vase", "vase", "jar", "jar"]];
    for (let i = 0; i < 6; i++) {
      const x = low + 4.2 + i * 4.3, s = i % 2 ? 1 : -1, b = z + s * (w - 0.62);
      box(k.wood, x, y + 0.2, b, 2.5, 0.06, 0.9, [0.88, 0.74, 0.6]);
      for (const e of [-1, 1]) box(k.wood, x + e * 1.05, y + 0.1, b, 0.1, 0.2, 0.8, [0.5, 0.4, 0.32]);
      add("boxes", { x, z: b, hx: 1.25, hz: 0.45, a: 0, y0: y - 0.1, y1: y + 0.62 });
      wares[i].forEach((q, j) => stock.push({ k: q, x: x - 0.9 + j * 0.6, y: y + 0.23, z: b + (j % 2 - 0.5) * 0.24, s: 1 + r() * 0.5, yaw: r() * 6 }));
      if (i % 2) lights.push([x - 2, y + 2.35, z + 0.4]);
    }
    for (const s of [-1, 1]) add("boxes", { x: (x0 + x1) / 2, z: z + s * (w - 0.13), hx: L / 2, hz: 0.09, a: 0, y0: y - 1.4, y1: y + 0.98 });
    add("floors", { x0: low, x1, z0: z - w - 0.05, z1: z + w + 0.05, y });
    add("floors", { x0, x1: low + 0.02, z0: z - w - 0.05, z1: z + w + 0.05, y, at: deck });
    for (const o of k.roofs) add("roofs", o);
    for (const [gb, m] of [[poles, M.pole], [trim, M.trim], [ropes, M.rope], [k.roof, M.roof], [k.wood, M.wood]]) stand(gb.build(), m);
  };
  const footbridge = () => {
    const { a, b, y, w } = FOOTBRIDGE, dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), ux = dx / l, uz = dz / l, A = [a[0] - ux * 5, a[1] - uz * 5], L = l + 10, yaw = atan2(ux, uz), poles = new GB(), trim = new GB(), add = (kind, o) => land.solid.add(kind, o), P = (u, s, h) => [A[0] + ux * u + uz * s, h, A[1] + uz * u - ux * s];
    const h0 = height(A[0], A[1]) + 0.04, h1 = height(A[0] + ux * L, A[1] + uz * L) + 0.04, deck = (u) => u < 5 ? mix(h0, y, ss(0, 5, u)) : u > L - 5 ? mix(h1, y, ss(L, L - 5, u)) : y, keep = world.circles.length;
    for (let u = 1.2, i = 0; u < L; u += 3.7, i++) for (const s of [-1, 1]) {
      pier.pole(poles, "p" + i % 3, P(u, s * w, -5.4), P(u + 0.05, s * w, deck(u) + 0.95), 1, [0.76, 0.7, 0.62], i);
      if (u + 3.7 < L) pier.pole(poles, "p2", P(u, s * w, deck(u) + 0.86), P(u + 3.7, s * w, deck(u + 3.7) + 0.86), 0.4, [0.8, 0.72, 0.62]);
      if (s > 0) pier.pole(poles, "beam", P(u, -w - 0.2, deck(u) - 0.2), P(u, w + 0.2, deck(u) - 0.2), 0.7, [0.7, 0.62, 0.54]);
    }
    for (const c of world.circles.splice(keep)) add("circles", c);
    const n = round(L / 0.226);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * L / n, { size } = pier.planks.isl[i % pier.planks.isl.length], g = 0.72 + r() * 0.45;
      pier.plank(trim, i, mat4(P(u, 0, deck(u) + (r() - 0.6) * 0.014), yaw + (r() - 0.5) * 0.02, [(w * 2 + 0.1) / size.x, 1, (L / n - 0.006) / size.z]), [g * 1.05, g * 0.97, g * 0.88]);
    }
    const ends = [P(0, -w, 0), P(0, w, 0), P(L, -w, 0), P(L, w, 0)];
    add("floors", { x0: min(...ends.map((e) => e[0])) - 0.1, x1: max(...ends.map((e) => e[0])) + 0.1, z0: min(...ends.map((e) => e[2])), z1: max(...ends.map((e) => e[2])), y, at: (x, z) => {
      const p = x - A[0], q = z - A[1], u = p * ux + q * uz, s = p * uz - q * ux;
      return u < 0 || u > L || abs(s) > w + 0.05 ? -Infinity : deck(u);
    } });
    for (const s of [-1, 1]) for (let u = 1.2; u < L - 3.7; u += 3.7) {
      const m = P(u + 1.85, s * w, 0);
      add("boxes", { x: m[0], z: m[2], hx: 0.08, hz: 1.85, a: yaw, y0: deck(u + 1.85) - 0.6, y1: deck(u + 1.85) + 0.9 });
    }
    for (const [gb, m] of [[poles, M.pole], [trim, M.trim]]) stand(gb.build(), m);
  };
  const stock = [], lights = [], stand = (geo, mat) => {
    const o = new THREE.InstancedMesh(geo, mat, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, WHITE);
    o.castShadow = o.receiveShadow = true;
    o.computeBoundingSphere();
    o.userData.full = geo;
    works.add(o);
    return o;
  };
  const BOATS = [[-146, -31.9, 2.92, 1], [-146, -52, -3.04, 0], [-146, -85.6, -3.05, 0], [-158, -135, 1.7, 1], [-116, -128, 1.6, 0], [-110, -60, 1.55, 0], [-222, -12, 0.9, 1], [-262, -8, 2.2, 0], [-318, -7, 1.2, 1], [-352, -6, 1.8, 0], [-428, 0, 1, 1], [-160, -262, 1.2, 0], [292, -22, 0.4, 0], [334, -23, 2.7, 1], [386, -25, 0.8, 0], [432, -27, 2.2, 0], [101, -473, 2.34, 0]].map(([x, z, yaw, big]) => ({ x, z, yaw, big, y: max(WATER + 0.06, height(x, z, false) + (big ? 0.62 : 0.3)), s: 1 }));
  const build = async () => {
    called = true;
    bridge();
    await pause();
    footbridge();
    await pause();
    jetties({ pier, M, stand, add: (kind, o) => land.solid.add(kind, o), lamp: (p) => lights.push(p), keep: () => {
      const n = world.circles.length;
      return () => world.circles.splice(n);
    } });
    await pause();
    places({ add: (kind, o) => land.solid.add(kind, o), stand: (gb, m) => stand(gb.build(), m), M, cooler: JARS });
    await pause();
    for (const o of [...works.children]) {
      o.userData.low = coarse(o.userData.full, 0.07);
      await pause();
      o.userData.least = coarse(o.userData.full, 0.26, 2);
      await pause();
      o.userData.dot = coarse(o.userData.full, 0.8, 3);
      await pause();
    }
    const goodies = wares(M);
    for (const [k, parts] of Object.entries(goodies)) stuff[k] = tiers(k, parts, [0.035, 0.075]), await pause();
    houses.filter((h) => h.kind === "lapak").forEach((h, i) => h.trade = TRADES[i]);
    for (const h of houses) if (h.trade === "lauk") {
      const [x, z] = spin(h, 1.75, 0.72);
      (world.hearths ??= []).push(new V3(x, h.y + 0.1, z));
      land.solid.add("circles", { x, z, r: 0.4, y0: h.y - 0.1, y1: h.y + 0.45 });
    }
    for (const [kind, n, u, v] of [["pondok", 18, 0.3, -0.6], ["kecil", 4, -1.2, -0.6], ["pondok", 36, 0.3, -0.6], ["pondok", 28, 0.3, -0.6], ["pondok", 26, 0.3, -0.6]]) {
      const h = houses.filter((o) => o.kind === kind)[n], [x, z] = spin(h, u, v);
      BEDS.push({ x, z, a: h.yaw + PI / 2, h: h.y + 3 });
    }
    for (const k of kinds) {
      const full = frame(k, 7, false), low = frame(k, 7, true), mine = houses.filter((h) => h.kind === k), tag = { name: k };
      crops[k] = { list: mine, near: new Crop(group, parts(full), 26, { cast: true, ...tag }), mid: new Crop(group, parts(low), 170, { cast: true, ...tag }) };
      for (const h of mine) {
        settle(low, h, (kind, o) => land.solid.add(kind, o));
        h.props = [...full.props, ...h.trade ? arrange(h.trade, h.seed).map((p) => ({ ...p, k: p.k.replace("+", "") })) : []].map((p) => {
          const [x, z] = spin(h, p.x, p.z);
          return { k: p.k, x, y: h.y + p.y, z, s: p.s, yaw: h.yaw + p.ry, dye: p.dye };
        });
        h.lamps = full.lamps.map(([x, y, z]) => {
          const [a, b] = spin(h, x, z);
          return { p: new V3(a, h.y + y, b), glow: 1.05, full: 19, power: 0, light: null, ry: h.yaw };
        });
        for (const p of h.props) {
          const f = FIRM[p.k];
          if (f && f[0] * p.s > 0.2) land.solid.add("circles", { x: p.x, z: p.z, r: f[0] * p.s, y0: p.y, y1: p.y + f[1] * p.s });
        }
      }
      const o = new THREE.InstancedMesh(speck(k), gleam ??= farHouses(land.haze), mine.length);
      gleam.uniforms.uCut.value = MID;
      mine.forEach((h, i) => {
        o.setMatrixAt(i, mat4([h.x, h.y, h.z], h.yaw));
        o.setColorAt(i, new THREE.Color(...h.dye ?? h.c));
      });
      o.frustumCulled = false;
      o.name = "far " + k;
      group.add(o);
      await pause();
    }
    for (const p of stock) if (FIRM[p.k]) land.solid.add("circles", { x: p.x, z: p.z, r: 0.12, y0: p.y, y1: p.y + 0.2 });
    for (const k of ["jar", "pot", "basket", "vase", "crate", "barrel01", "barrel02", "sack0", "sack1", "bucket"]) {
      const { geo, mat } = goods[k][0], m = land.own(mat.clone());
      m.onBeforeCompile = land.dress(mat).onBeforeCompile;
      m.customProgramCacheKey = mat.customProgramCacheKey;
      stuff[k] = tiers(k, [{ geo, mat: m }], /barrel/.test(k) ? [0.06, 0.12] : /crate|bucket/.test(k) ? [0.03, 0.12] : [0.03, 0.09]);
      await pause();
    }
    const [shell, glass] = lamp.map(({ geo, mat }) => ({ geo, mat: land.dress(mat) }));
    stuff.lamp = [new Crop(group, [shell, glass], 24, { name: "lantern" }), new Crop(group, [{ geo: cage(shell.geo), mat: M.wood }, { ...glass, geo: coarse(glass.geo, 0.03) }], 60, { name: "lantern" })];
    const hulls = [new GB(), new GB()], big = new GB();
    perahu(hulls[0], 5.6, 1.35, 0.62, [1.1, 0.92, 0.76]);
    perahu(big, 11, 2.7, 1.25, [0.9, 0.72, 0.58]);
    box(big, 0, 3.2, 0.9, 0.16, 6.4, 0.16, [0.7, 0.6, 0.5]);
    for (let i = 0; i < 7; i++) {
      const u = i / 7, v = (i + 1) / 7, P = (t) => [0.16, 1.6 + t * 4.4, 3.9 - t * 5.6];
      new Frame(3).bar(big, P(u), P(v), 0.07 + 0.09 * sin((u + 0.07) * PI), [1.5, 1.3, 1]);
    }
    box(big, 0, 1.25, -2.9, 1.7, 0.06, 2.6, [0.9, 0.78, 0.62]);
    for (const x of [-0.8, 0.8]) for (const z of [-4, -1.8]) box(big, x, 0.85, z, 0.07, 0.8, 0.07, [0.6, 0.5, 0.4]);
    for (const [i, gb] of [[0, hulls[0]], [1, big]]) {
      const mine = BOATS.filter((b) => b.big === i), o = new THREE.InstancedMesh(gb.build(), M.wood, mine.length);
      mine.forEach((b, j) => {
        Object.assign(b, { o, j, still: calm(b.x, b.z), tx: (chance(j, 3) - 0.5) * 0.06, tz: (chance(3, j) - 0.5) * 0.14 });
        o.setMatrixAt(j, mat4([b.x, b.y, b.z], b.yaw, 1, b.tx, b.tz));
        o.setColorAt(j, WHITE);
        const h = i ? 5.2 : 2.6, w = i ? 1.2 : 0.55;
        land.solid.add("boxes", { x: b.x, z: b.z, hx: w * 0.8, hz: h * 0.8, a: b.yaw, y0: b.y - 1, y1: b.y + (i ? 0.62 : 0.3) });
      });
      o.castShadow = o.receiveShadow = true;
      o.computeBoundingSphere();
      group.add(o);
    }
    const o = fleet = new THREE.InstancedMesh(ship(5), gleam.clone(), FLEET.length);
    o.material.uniforms = { ...gleam.uniforms, uCut: { value: 0 } };
    for (const { i, x, z, a, s } of FLEET) {
      o.setMatrixAt(i, mat4([x, WATER, z], a, s, 0, 0.02));
      o.setColorAt(i, WHITE);
      if (!FLEET[i].docked) land.solid.add("boxes", { x, z, hx: 3.6 * s, hz: 12.6 * s, a, y0: WATER - 2, y1: WATER + 3.4 * s });
    }
    o.frustumCulled = false;
    o.name = "ships";
    group.add(o);
    for (const [x, y, z] of lights) glow.push({ p: new V3(x, y, z), glow: 1.05, full: 19, power: 0, light: null, ry: 0 });
    for (const l of [...glow, ...houses.flatMap((h) => h.lamps)]) l.town = true;
    ready = true;
  };
  const bail = (p) => {
    const by = BOATS.filter((b) => b.y < WATER + 0.4).map((b) => [hypot(b.x - p.x, b.z - p.z), b]).sort((a, b) => a[0] - b[0]);
    G.uMoor.value.forEach((v, i) => {
      const b = by[i]?.[1];
      if (!b) return;
      v.set(b.x, b.z, cos(b.yaw), sin(b.yaw));
      G.uMoorS.value[i].set(...b.big ? [1.26, 5.3] : [0.62, 2.7]);
    });
  };
  const deal = (p, hero) => {
    at = [p.x, p.y, p.z];
    bail(p);
    const things = [];
    let burn = [];
    for (const k of kinds) {
      const c = crops[k], near = [], mid = [];
      for (const h of c.list) {
        const d = hypot(h.x - p.x, h.y - p.y, h.z - p.z);
        h.off = d;
        if (d < NEAR + h.w * 0.4) near.push(h);
        else if (d < MID) mid.push(h);
        if (d < 34) things.push(...h.props);
        if (d < 60) burn.push(...h.lamps);
      }
      near.sort((a, b) => a.off - b.off);
      while (near.length > 26) mid.push(near.pop());
      c.near.show(near);
      c.mid.show(mid);
    }
    if (abs(p.x - BRIDGE.x0) < 80 && abs(p.z - BRIDGE.z) < 60) things.push(...stock);
    burn.push(...glow);
    const tier = [{}, {}, {}];
    for (const t of things) {
      const d = hypot(t.x - p.x, t.z - p.z);
      if (d < 38) (tier[d < 5 ? 0 : d < 13 ? 1 : 2][t.k] ??= []).push(t);
    }
    for (const k in stuff) if (k !== "lamp") stuff[k].forEach((c, i) => c.show(tier[i][k] ?? []));
    for (const o of works.children) {
      const d = o.boundingSphere.distanceToPoint(p), { full, low, least, dot } = o.userData;
      o.geometry = d < 14 ? full : d < 55 ? low : d < 100 ? least : dot;
      o.visible = d < (air.clear ? 900 : 130);
    }
    burn = burn.filter((l) => l.p.distanceTo(p) < (l.own ? 170 : 60));
    const hung = [[], []];
    for (const l of burn) if (!l.own) hung[+(l.p.distanceTo(p) > 9)].push({ x: l.p.x, y: l.p.y - 0.2, z: l.p.z, s: 1.15, yaw: l.ry });
    stuff.lamp.forEach((c, i) => c.show(hung[i]));
    if (air.lamp > 0) {
      const keep = LAMPS.filter((l) => !l.town);
      for (const l of LAMPS) if (l.town && !burn.includes(l)) l.light = null;
      LAMPS.length = 0;
      LAMPS.push(...keep, ...burn);
    }
    S.sun.due = true;
  };
  const glow = [];
  const swap = (i, near) => {
    if (!fleet) return;
    const { x, z, a, s } = FLEET[i];
    fleet.setMatrixAt(i, mat4([x, WATER - (near ? 40 : 0), z], a, near ? 0.001 : s, 0, 0.02));
    fleet.instanceMatrix.needsUpdate = true;
    return true;
  };
  let home = null, wait = 0;
  const release = () => {
    for (const l of LAMPS) if (l.town) l.light = null;
    for (const { l, light, reach } of home) {
      l.light = light;
      l.power = 0;
      light.position.copy(l.p);
      light.distance = reach;
    }
    home = null;
    yieldUp(release);
  };
  const borrow = (hero) => {
    if (!home) {
      claim(release);
      home = LAMPS.filter((l) => l.light && !l.town).map((l) => ({ l, light: l.light, reach: l.light.distance }));
      for (const { l, light } of home) l.light = null, light.distance = 12;
    }
    const mine = LAMPS.filter((l) => l.town);
    for (const l of mine) l.near = hypot(l.p.x - hero.x, (l.p.y - hero.feet - 2) * 0.8, l.p.z - hero.z);
    const lent = mine.sort((a, b) => a.near - b.near).slice(0, home.length + 1), edge = lent.length > home.length ? lent.pop().near : 30;
    for (const l of mine) if (l.light && !lent.includes(l)) l.light = null;
    const free = home.map((h) => h.light).filter((o) => !lent.some((l) => l.light === o));
    for (const l of lent) {
      l.light ??= free.pop();
      l.light.position.copy(l.p);
      l.power = l.full * min(1, max(0, edge - l.near) / 2.5);
    }
    for (const o of free) o.intensity = 0;
  };
  let clock = 0;
  return {
    groups: [group, works],
    see: [group],
    towns: { houses, crops, BOATS, swap, hang: (...l) => glow.push(...l), get ready() {
      return ready;
    }, async rush() {
      if (!called) await build();
      while (!ready) await pause();
      at = null;
    } },
    update(hero, cam, dt) {
      const p = cam.position;
      clock += dt;
      if (!called && (clock > 9 || p.z < -16 || air.clear > 0)) {
        build().catch((e) => console.error(e));
      }
      if (!ready) return;
      group.visible = works.visible = land.shown();
      if (!group.visible) return home && release();
      if (!at || hypot(p.x - at[0], p.y - at[1], p.z - at[2]) > 3) deal(p, hero);
      if (G.uSwell.value > 0 && dt) for (const b of BOATS) {
        if (!b.o || b.still < 0.02 || b.y > WATER + 0.4 || hypot(b.x - p.x, b.z - p.z) > 150) continue;
        const w = lift(b.x, b.z, b.still), fx = sin(b.yaw), fz = cos(b.yaw), k = b.big ? 0.6 : 0.85;
        b.o.setMatrixAt(b.j, mat4([b.x, b.y + w.y * k, b.z], b.yaw, 1, b.tx - (w.sx * fx + w.sz * fz) * k, b.tz + (w.sx * fz - w.sz * fx) * k));
        b.o.instanceMatrix.needsUpdate = true;
      }
      wait = world.away > 0.5 ? wait + 1 : 0;
      if (wait > 2 && air.lamp > 0) borrow(hero);
      else if (home) release();
    }
  };
}
