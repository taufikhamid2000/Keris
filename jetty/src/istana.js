import * as THREE from "three";
import { air } from "./hours.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { G, patch, plant } from "./shading.js";
import { coconut, plot, turf } from "./plants.js";
import { LAMPS } from "./scene.js";
import { ground as shore, landscape } from "./land.js";
import { loadHero } from "./hero.js";
import { reacting } from "./poses.js";
import { along, fronds, wedge } from "./shapes.js";
import { say } from "./words.js";
import { BACK, BAY, CX, CZ, FL, FRONT, HALF, LOFT, loadRooms, TOP } from "./rooms.js";
const { min, max, abs, sin, cos, hypot, atan2, sign, floor, PI } = Math, V3 = THREE.Vector3;
const VER = 13, PORCH = 20.4, WIDE = 5.85, STAIR = 3.6, RUN = 6.12, GATE = 62, FOOT = 81;
const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}, mix = (a, b, t) => a + (b - a) * t;
const TIERS = [[37, 14.5, 8, 16], [31, 12.2, 7.6, 12], [25.5, 10, 7, 10], [20.5, 8, 6.4, 9], [15.8, 6.2, 5.7, 8], [11.6, 4.5, 5, 7], [8, 3, 4.4, 6]].map(([w, d, h, n]) => ({ w, d, h, n, y: FL + 5.4 }));
const pitch = (T, t) => T.h * max(0, t) ** 1.1;
TIERS.forEach((T, i) => {
  if (i) T.y = TIERS[i - 1].y + pitch(TIERS[i - 1], 1 - T.d / TIERS[i - 1].d) + 2.05;
});
const eave = (u) => 0.9 * abs(u) ** 3, ridge = (T, u) => T.h * 0.16 * abs(u) ** 2.2 + 1.6 * abs(u) ** 9;
const surf = (T, u, t, s) => [u * T.w * (0.95 + 0.05 * t), T.y + pitch(T, t) + mix(eave(u), ridge(T, u), t), s * T.d * (1 - t)];
const under = (T, x, z) => {
  const t = 1 - abs(z) / T.d;
  return surf(T, x / (T.w * (0.95 + 0.05 * t)), t, 1)[1];
};
const ground = (x, z) => {
  const t = ss(GATE + 1, FOOT, z), hill = t ? mix(TOP, shore(CX + x, CZ + z) + 0.03, t) : TOP, side = ss(26, 44, abs(x));
  const rough = (ss(46, 60, abs(x)) + ss(-16, -30, z)) * (1 - ss(-49, -45, x) * (1 - ss(38, 42, x)) * (1 - ss(0, 6, z)));
  return hill - side * 5 * t + rough * (1.2 + sin(x * 0.21 + z * 0.13) * 0.9) + 0.05 * sin(x * 0.7) * sin(z * 0.6);
};

const palace = {
  loft: (h) => h.feet > TOP + FL + LOFT - 0.6 && abs(h.x - CX) < HALF && abs(h.z - CZ) < 9 && h.feet < TOP + under(TIERS[0], h.x - CX, h.z - CZ) - 1,
  roof: (h) => h.feet > TOP + 8 && !palace.loft(h) && abs(h.x - CX) < 37 && abs(h.z - CZ) < 14.6,
  throne: (h) => h.feet > TOP + FL + 0.1 && h.feet < TOP + 6 && abs(h.x - CX) < 3.9 && h.z - CZ < -7.6 && h.z - CZ > BACK
};

function face(gb, pts, uvs, tint) {
  const o = gb.p.length / 3, a = new V3(...pts[0]), n = new V3(...pts[1]).sub(a).cross(new V3(...pts[2]).sub(a)).normalize();
  pts.forEach((p, i) => {
    gb.p.push(...p);
    gb.n.push(n.x, n.y, n.z);
    gb.u.push(...uvs[i]);
    gb.c.push(...tint);
  });
  for (let i = 2; i < pts.length; i++) gb.i.push(o, o + i - 1, o + i);
}
const cube = [[0, 1, 2], [2, 1, 0], [0, 2, 1]];
function box(gb, x, y, z, w, h, d, tint, ry = 0, rx = 0, rz = 0) {
  const s = [w, h, d], long = s.indexOf(max(w, h, d)), m = mat4([x, y, z], ry, 1, rx, rz), v = new V3(), k = (x * 0.37 + z * 0.61 + y * 0.23) % 1;
  for (const [a, b, c] of cube) for (const e of [-1, 1]) {
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => {
      const l = [0, 0, 0];
      l[a] = p * s[a] / 2;
      l[b] = q * s[b] / 2;
      l[c] = e * s[c] / 2;
      return l;
    });
    const up = long === c ? b : long, over = up === a ? b : a;
    const uv = pts.map((l) => [l[over] / 1.5 + k, l[up] / 1.5 + k * 3]);
    if (((b - a + 3) % 3 === 1) !== e > 0) {
      pts.reverse();
      uv.reverse();
    }
    face(gb, pts.map((l) => v.set(...l).applyMatrix4(m).toArray()), uv, tint);
  }
}
function tube(gb, pts, rad, segs, tint, v = 0.5) {
  const o = gb.p.length / 3, n = pts.length;
  let run = 0;
  pts.forEach((p, i) => {
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    if (i) run += hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    for (let k = 0; k <= segs; k++) {
      const q = k / segs * 2 * PI, c = cos(q), s = sin(q), r = rad(i / (n - 1));
      gb.p.push(p[0] - ty * c * r, p[1] + tx * c * r, p[2] + s * r);
      gb.n.push(-ty * c, tx * c, s);
      gb.u.push(k / segs * 0.7, run * v);
      gb.c.push(...tint);
      if (i && k) {
        const e = o + i * (segs + 1) + k;
        gb.i.push(e - segs - 2, e - 1, e, e - segs - 2, e, e - segs - 1);
      }
    }
  });
}
function strip(gb, n, at, lo, hi, tint, s = 1.7, base = 0) {
  let run = 0, was = at(0);
  for (let i = 1; i <= n; i++) {
    const q = at(i / n), a = lo(was[0], was[1]), b = lo(q[0], q[1]), c = hi(q[0], q[1]), d = hi(was[0], was[1]), l = hypot(q[0] - was[0], q[1] - was[1]);
    face(gb, [[was[0], a, was[1]], [q[0], b, q[1]], [q[0], c, q[1]], [was[0], d, was[1]]], [[run / s, (a - base) / s], [(run + l) / s, (b - base) / s], [(run + l) / s, (c - base) / s], [run / s, (d - base) / s]], tint);
    run += l;
    was = q;
  }
}
const lathe = (gb, x, y, z, k, prof, tint, segs = 8) => gb.add(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r * k, h * k)), segs), mat4([x, y, z]), { tint });
const BUD = [[0, 0], [0.13, 0.02], [0.16, 0.12], [0.07, 0.22], [0.12, 0.34], [0.1, 0.5], [0.035, 0.72], [0.02, 1.15], [0, 1.4]];

function carving() {
  const N = 512, c = Object.assign(document.createElement("canvas"), { width: N, height: N }), g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#282828";
  g.fillRect(0, 0, N, N);
  g.lineCap = "round";
  const stroke = (pts, w) => {
    for (const [k, l] of [[1, 95], [0.72, 150], [0.42, 205], [0.16, 240]]) for (const flip of [1, -1]) for (const dx of [-N, 0, N]) {
      g.strokeStyle = `rgb(${l},${l},${l})`;
      g.lineWidth = w * k;
      g.beginPath();
      pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](N / 2 + flip * x + dx, y));
      g.stroke();
    }
  };
  const curl = (x, y, r, from, turns, d) => Array.from({ length: 40 }, (_, i) => {
    const t = i / 39, a = from + d * t * turns * 2 * PI, q = r * (1 - t * 0.86);
    return [x + cos(a) * q, y + sin(a) * q];
  });
  const leaf = (x, y, a, l, w) => {
    for (let i = 0; i < 4; i++) stroke([[x, y], [x + cos(a) * l * (1 - i * 0.2), y + sin(a) * l * (1 - i * 0.2)]], w * (0.4 + i * 0.22));
  };
  stroke(curl(118, 168, 74, 2.4, 1.35, 1), 24);
  stroke(curl(128, 352, 80, 3.6, 1.35, -1), 24);
  stroke(curl(226, 256, 44, 1.6, 1.1, 1), 17);
  for (const [x, y, a, l, w] of [[0, 300, -PI / 2, 130, 34], [0, 330, -2.2, 78, 24], [0, 330, 0.95, 74, 22], [60, 256, 0, 74, 22], [190, 96, -0.6, 46, 18], [196, 420, 0.6, 46, 18], [36, 118, -1.2, 46, 18], [40, 410, 1.2, 40, 18], [150, 256, 0.2, 40, 14]]) leaf(x, y, a, l, w);
  for (const y of [22, N - 22]) {
    g.fillStyle = "#b8b8b8";
    g.fillRect(0, y - 13, N, 26);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "#f4f4f4";
      g.beginPath();
      g.arc((i + 0.5) * N / 16, y, 9, 0, 7);
      g.fill();
    }
  }
  const src = g.getImageData(0, 0, N, N).data, H = new Float32Array(N * N), S = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) S[i] = src[i * 4] / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += S[(y + b + N) % N * N + (x + a + N) % N];
    H[y * N + x] = s / 25;
  }
  const map = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), arm = new Uint8Array(N * N * 4), r = rng(5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, o = ((N - 1 - y) * N + x) * 4, h = H[i], dx = H[y * N + (x + N - 1) % N] - H[y * N + (x + 1) % N], dy = H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x], l = hypot(dx * 5, dy * 5, 1), k = 0.18 + 0.95 * ss(0.12, 0.8, h) + (r() - 0.5) * 0.07;
    map.set([min(255, 176 * k), min(255, 124 * k), min(255, 72 * k), 255], o);
    nor.set([128 + 127 * dx * 5 / l, 128 + 127 * dy * 5 / l, 128 + 127 / l, 255], o);
    arm.set([255 * (0.35 + 0.65 * ss(0.12, 0.6, h)), 150, 0, 255], o);
  }
  return [map, nor, arm].map((d) => sheet(d, N));
}
function sheet(d, n) {
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
const dot = (...c) => sheet(new Uint8Array(Array(4).fill([...c, 255]).flat()), 2);

function palmTree(r, bare) {
  const tree = new GB();
  tube(tree, Array.from({ length: 9 }, (_, i) => [0.9 * (i / 8) ** 2, i / 8 * 9, 0]), (t) => 0.2 - 0.07 * t, 7, [0.1, 0.09, 0.075]);
  if (!bare) for (let i = 0; i < 17; i++) {
    const a = i * 2.4 + r(), up = 1.1 - i / 16 * 1.75, len = 3.1 + r() * 0.7;
    let p = new V3(0.9, 9, 0), d = new V3(cos(a) * cos(up), sin(up), sin(a) * cos(up));
    for (let k = 0; k < 11; k++) {
      const q = p.clone().addScaledVector(d, len / 11), n = new V3(-sin(a), 0, cos(a)), l = 0.95 * sin(PI * min(1, 0.18 + k / 12)), g = 0.8 + r() * 0.5;
      for (const s of [-1, 1]) for (const f of [0, 0.5]) {
        const o = p.clone().lerp(q, f), e = o.clone().addScaledVector(n, s * l).addScaledVector(d, l * 0.55);
        e.y -= l * 0.42;
        face(tree, [o.toArray(), o.clone().addScaledVector(d, 0.09).toArray(), e.toArray()], [[0, 0], [0, 0], [0, 0]], [0.045 * g, 0.075 * g, 0.028 * g]);
      }
      p = q;
      d.y -= 0.045 + k * 0.016;
      d.normalize();
    }
  }
  return tree;
}
let kept;
const carved = () => kept ??= carving();

const COURT = [
  { who: "jusuh", at: [-2.5, 9.9], turn: 0.25, cloth: [0.75, 0.3, 0.22], name: "Hassan, palace guard", lines: ["This is the Sultan’s hall. Walk softly.", "Seven roofs, one above the other. On a quiet watch I count them."] },
  { who: "rempah", at: [2.5, 9.9], turn: -0.25, cloth: [0.75, 0.3, 0.22], name: "Daud, palace guard", lines: ["Leave your quarrels at the foot of the steps.", "On a clear day you can see the ships from here. Today, only mist."] },
  { who: "awang", at: [-5.3, -5.2], turn: 0.7, cloth: [1.1, 0.8, 0.35], name: "Tun Kadir, keeper of the hall", lines: ["Yellow is for the Sultan alone. Look, but don’t touch.", "The frame has no iron nails. Only pegs, and patience."] },
  { who: "suri", at: [9.7, 3.1], turn: 2.6, name: "Dang Sari, lady of the court", lines: ["Follow one carved vine with your eye. See if you can find where it ends.", "Sit if you’re tired. The mats are for guests."] }
];

export { BUD, box, carved, dot, face, lathe, palace, palmTree, strip };
export async function loadIstana({ renderer, S, world, folk }) {
  const fogK = { value: 1 }, haze = { value: 1 }, base = S.kit.mats.thatch;
  const misty = (m, k = fogK) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      f(s);
      s.uniforms.uFogK = k;
    };
    return m;
  }, skin = (over, kind = "prop", o = { shade: 1 }, k) => misty(patch(Object.assign(base.clone(), over), kind, o), k);
  const [cm, cn, ca] = carved(), white = dot(255, 255, 255), level = dot(128, 128, 255), solid = dot(255, 255, 255);
  cm.colorSpace = white.colorSpace = THREE.SRGBColorSpace;
  const wood = { map: G.uDetD.value, normalMap: G.uDetN.value }, carve = { map: cm, normalMap: cn, roughnessMap: ca, metalnessMap: ca, aoMap: ca }, plain = { map: white, normalMap: level, roughnessMap: solid, metalnessMap: solid, aoMap: solid };
  const warm = [0.5, 0.21, 0.065], M = {
    roof: skin({ color: new THREE.Color(0.56, 0.46, 0.4), normalScale: new THREE.Vector2(0.6, 0.6) }, "thatch"),
    wood: skin({ ...wood }),
    carve: skin({ ...carve }),
    gold: skin({ ...plain, color: new THREE.Color(1, 0.62, 0.2), metalness: 0.7, roughness: 0.4 }, "prop", { shade: 1, glow: [0.05, 0.05, 0.05] }),
    leaf: skin({ ...plain, roughness: 0.6 }, "leaf", { shade: 1 }, haze),
    plant: misty(plant({ shade: 1 }), haze),
    yard: skin({ ...wood }, "prop", { shade: 1 }, haze),
    earth: misty(landscape(patch).mat, haze),
    hall: skin({ ...wood, roughness: 0.8 }, "prop", { shade: 1, glow: warm }),
    hallCarve: skin({ ...carve }, "prop", { shade: 1, glow: warm }),
    cloth: skin({ ...plain, normalMap: base.normalMap, roughness: 0.95 }, "prop", { shade: 1, glow: warm })
  };
  const white3 = new THREE.Color(1, 1, 1), r = rng(1459), tone = (a, b, c = [1, 0.86, 0.72]) => {
    const g = a + r() * (b - a);
    return c.map((k) => k * g);
  };
  const root = new THREE.Group(), land = new THREE.Group(), body = new THREE.Group(), high = new THREE.Group(), inner = new THREE.Group(), hall = new THREE.Group(), see = [];
  root.position.set(CX, TOP, CZ);
  root.add(land, body, high, inner, hall);
  const many = (to, gb, mat, list, name) => {
    const o = new THREE.InstancedMesh(gb.isBufferGeometry ? gb : gb.build(), mat, list.length);
    list.forEach((e, i) => {
      o.setMatrixAt(i, e.m ?? e);
      o.setColorAt(i, e.c ?? white3);
    });
    o.name = name ?? "istana";
    o.computeBoundingSphere();
    to.add(o);
    return o;
  }, one = (to, gb, mat) => many(to, gb, mat, [new THREE.Matrix4()]);
  const make = () => ({ roof: new GB(), wood: new GB(), carve: new GB(), gold: new GB() });
  const A = make(), B = make(), C = { wood: new GB(), carve: new GB(), gold: new GB(), cloth: new GB(), roof: new GB() }, F = { wood: new GB(), carve: new GB() };
  const DARK = [0.52, 0.42, 0.34], POST = [0.62, 0.48, 0.38], CARVE = [1, 0.86, 0.66];

  const wallBox = (x0, z0, x1, z1, thick, y0, y1) => world.boxes.push({ x: CX + (x0 + x1) / 2, z: CZ + (z0 + z1) / 2, hx: hypot(x1 - x0, z1 - z0) / 2, hz: thick / 2, a: atan2(z0 - z1, x1 - x0), y0: TOP + y0, y1: TOP + y1 });
  const post = (x, z, a, y0, y1) => world.circles.push({ x: CX + x, z: CZ + z, r: a, y0: TOP + y0, y1: TOP + y1 });
  const gable = (o, x, y, z, a, h, deep, k = 1, lift = 0.12) => {
    const front = z + 0.35 * k, low = y - 0.12 * h, e = a * 1.14, tip = y + h * (1 + lift), slope = (u, v = z - deep) => mix(mix(y + h, tip, max(0, v - z + deep) / (front - z + deep)), low, min(1, abs(u - x) / e) ** 0.86);
    world.roofs.push({ x0: CX + x - e, x1: CX + x + e, z0: CZ + z - deep, z1: CZ + front, h: (u, v) => TOP + slope(u - CX, v - CZ) + 0.08 * k });
    wedge((u, v, y0, y1) => wallBox(u, z, v, z, 0.16, y0, y1), x - a * 0.96, x + a * 0.96, low, (u) => slope(u) - 0.06, 4);
    for (const s of [-1, 1]) {
      const n = max(3, Math.round(a * 2.2)), L = hypot(e, h);
      for (let i = 0; i < n; i++) {
        const p = i / n, q = (i + 1) / n + 0.02, at = (t, zz, up) => [x + s * e * t, mix(zz === front ? tip : y + h, low, t ** 0.86) + up, zz], g = tone(0.5, 0.85);
        face(o.roof, [at(p, front, 0), at(q, front, 0.09 * k), at(q, z - deep, 0.09 * k), at(p, z - deep, 0)], [[0, p * L * 0.4], [0, q * L * 0.4], [deep * 0.4, q * L * 0.4], [deep * 0.4, p * L * 0.4]], g);
        const b = 0.34 * k, w = L / 1.2;
        face(o.carve, [at(p, front + 0.03, 0.05), at(q, front + 0.03, 0.05), at(q, front + 0.03, 0.05 - b), at(p, front + 0.03, 0.05 - b)].map((v, j) => [v[0], v[1] + (j === 0 || j === 3 ? (tip - y - h) * (1 - p) : (tip - y - h) * (1 - q)), v[2]]), [[p * w, 0.98], [q * w, 0.98], [q * w, 0.66], [p * w, 0.66]], [1.5, 1.2, 0.8]);
      }
    }
    const m = a * 0.96;
    face(o.carve, [[x - m, low + 0.1, z], [x + m, low + 0.1, z], [x, y + h, z]], [[-m / 1.7 + 0.5, 0.06], [m / 1.7 + 0.5, 0.06], [0.5, 0.06 + (h * 1.1) / 1.7]], CARVE);
    box(o.wood, x, low + 0.12, z + 0.06, m * 2.05, 0.2 * k, 0.16 * k, DARK);
    lathe(o.gold, x, tip - 0.08, front - 0.04, k * 1.15, BUD, [1, 1, 1]);
  };

  TIERS.forEach((T, i) => {
    const o = i ? B : A, nu = i < 3 ? 40 : 28;
    world.roofs.push({ x0: CX - T.w, x1: CX + T.w, z0: CZ - T.d, z1: CZ + T.d, h: (x, z) => {
      const t = 1 - abs(z - CZ) / T.d;
      return t < -1e-6 || abs(x - CX) > T.w * (0.95 + 0.05 * t) ? -Infinity : TOP + under(T, x - CX, z - CZ) + (abs(z - CZ) < 0.2 ? 0.2 : 0.08);
    } });
    for (const s of [-1, 1]) for (let c = 0; c < T.n; c++) {
      const t0 = max(-0.004, c / T.n - 0.012), t1 = (c + 1) / T.n, L = hypot(T.d, T.h), at = o.roof.p.length / 3, g = 0.62 + 0.38 * r();
      for (let k = 0; k <= nu; k++) {
        const u = k / nu * 2 - 1, p = surf(T, u, t0, s), q = surf(T, u, t1, s), d = new V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), n = new V3(0, -d.z * s, d.y * s).multiplyScalar(s).normalize(), f = g * (0.85 + 0.3 * r());
        if (n.y < 0) n.negate();
        p[1] += 0.11;
        for (const [v, t] of [[[p[0], p[1] - 0.17, p[2]], t0], [p, t0], [q, t1]]) {
          o.roof.p.push(...v);
          o.roof.n.push(n.x, n.y, n.z);
          o.roof.u.push(v[0] * 0.36, t * L * 0.36);
          o.roof.c.push(f, f * 0.93, f * 0.86);
        }
        if (k) {
          for (const e of [at + k * 3, at + k * 3 + 1]) s > 0 ? o.roof.i.push(e - 3, e, e - 2, e, e + 1, e - 2) : o.roof.i.push(e - 3, e - 2, e, e, e - 2, e + 1);
        }
      }
    }
    for (const s of [-1, 1]) {
      const n = Math.round(T.w * 2 * 0.95 / 0.62), h = i < 3 ? 0.42 : 0.34;
      for (let k = 0; k < n; k++) {
        const a = surf(T, k / n * 2 - 1, 0, s), b = surf(T, (k + 1) / n * 2 - 1, 0, s), z = a[2] + s * 0.05, u = k * 0.5;
        face(o.carve, [[a[0], a[1] - h, z], [b[0], b[1] - h, z], [b[0], b[1] + 0.12, z], [a[0], a[1] + 0.12, z]], [[u, 0.62], [u + 0.5, 0.62], [u + 0.5, 0.99], [u, 0.99]], [1.45, 1.15, 0.78]);
        face(o.carve, [[a[0] + 0.05, a[1] - h, z], [b[0] - 0.05, b[1] - h, z], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h - 0.3, z]], [[u, 0.4], [u + 0.5, 0.4], [u + 0.25, 0.2]], [1.3, 1, 0.66]);
      }
    }
    const pts = Array.from({ length: nu + 1 }, (_, k) => surf(T, k / nu * 2 - 1, 1, 1));
    tube(o.wood, pts, () => 0.24, 6, [0.4, 0.33, 0.28]);
    const long = 6.6 - i * 0.36, rise = atan2(T.h * 0.352 + 14.4, T.w);
    for (const s of [-1, 1]) {
      const p = surf(T, s, 1, 1), h = [p.slice()], n = 22;
      for (let k = 1; k <= n; k++) {
        const a = mix(rise, 1.5, ss(0, 0.42, k / n)) + 0.1 * ss(0.6, 1, k / n), q = h.at(-1);
        h.push([q[0] + s * cos(a) * long / n, q[1] + sin(a) * long / n, 0]);
      }
      tube(o.wood, h, (t) => mix(0.27, 0.035, t ** 0.8), 7, [0.36, 0.3, 0.26]);
      for (const k of [6, 12, 18]) post(h[k][0], h[k][2], 0.2, h[k - 3][1], h[k + 3][1]);
      lathe(o.gold, ...h.at(-1).map((v, j) => j === 1 ? v - 0.05 : v), 0.42, BUD, [1, 1, 1], 6);
      const e = Array.from({ length: 9 }, (_, k) => k / 8);
      for (const f of [-1, 1]) for (let k = 1; k < 9; k++) {
        const a = surf(T, s, e[k - 1], f), b = surf(T, s, e[k], f), x = s * 0.06;
        face(o.carve, [[a[0] + x, a[1] - 0.45, a[2]], [b[0] + x, b[1] - 0.45, b[2]], [b[0] + x, b[1] + 0.14, b[2]], [a[0] + x, a[1] + 0.14, a[2]]], [[k, 0.62], [k + 1, 0.62], [k + 1, 0.99], [k, 0.99]], [1.3, 1.05, 0.72]);
      }
    }
    if (!i) return;
    const w = T.w * 0.95 - 1.9, d = T.d - 1.1, foot = under(TIERS[i - 1], 0, d) - 0.4, hi = (x, z) => under(T, x, z) - 0.04, lo = () => foot;
    const cap = under(T, 0, d) - 0.1;
    if (i > 1) wallBox(-w, 0, w, 0, d * 2, foot, cap);
    else for (const s of [-1, 1]) {
      wallBox(-w, s * d, w, s * d, 0.2, foot, cap);
      for (let k = -4; k < 4; k++) wallBox(s * w, d * k / 4, s * w, d * (k + 1) / 4, 0.2, under(TIERS[0], w, d * (k < 0 ? k + 1 : k) / 4) - 0.1, under(T, w, d * (k < 0 ? k : k + 1) / 4) - 0.1);
    }
    for (const s of [-1, 1]) {
      strip(o.carve, 12, (t) => [mix(-w, w, t), s * d], lo, hi, [0.8, 0.66, 0.5], 1.6, T.y - 1.75);
      strip(o.wood, 8, (t) => [s * w, mix(-d, d, t)], lo, hi, DARK, 1.6);
      const n = Math.round(w / 1.25);
      for (let k = 0; k <= n; k++) {
        const x = mix(-w, w, k / n);
        box(o.wood, x, (foot + T.y + 0.5) / 2, s * (d + 0.06), 0.2, T.y + 0.5 - foot, 0.2, POST);
      }
      box(o.wood, 0, T.y - 1.68, s * (d + 0.1), w * 2, 0.16, 0.24, DARK);
    }
    const k = 2 - i * 0.14, z = T.d * 0.95;
    for (const x of i % 2 ? [-1, 1] : [0]) {
      const px = x * (T.w * 0.24 + 0.8);
      gable(o, px, under(T, px, z) + 0.05, z, 1.75 * k, 1.75 * k, 3.4, k * 0.8);
    }
  });
  gable(A, 0, TIERS[0].y - 0.3, PORCH + 0.5, 7, 5.2, 13, 1.7, 0.16);
  for (const x of [-1, 1]) gable(A, x * 19.5, under(TIERS[0], 19.5, 13.4), 13.4, 2.7, 2.7, 5, 1.1);

  const windowBay = { wood: new GB(), carve: new GB() }, doorBay = { wood: new GB(), carve: new GB() }, rail = { wood: new GB(), carve: new GB() };
  const panel = (gb, x, y, w, h, z = 0.075, s = 1.6) => {
    for (const e of [-1, 1]) face(gb, [[x - w / 2, y - h / 2, e * z], [x + w / 2, y - h / 2, e * z], [x + w / 2, y + h / 2, e * z], [x - w / 2, y + h / 2, e * z]], [[0.5 - w / s / 2, 0], [0.5 + w / s / 2, 0], [0.5 + w / s / 2, 1], [0.5 - w / s / 2, 1]], CARVE);
  };
  const planks = (gb, x0, x1, y0, y1) => {
    const n = max(1, Math.round((x1 - x0) / 0.42)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) box(gb, x0 + w * (i + 0.5), (y0 + y1) / 2, (i % 2) * 0.02, w, y1 - y0, 0.08, tone(0.62, 0.95, [1, 0.78, 0.6]));
  };
  planks(windowBay.wood, -1.95, 1.95, 0, 1.15);
  planks(windowBay.wood, -1.95, -1.2, 1.15, 3.05);
  planks(windowBay.wood, 1.2, 1.95, 1.15, 3.05);
  planks(windowBay.wood, -1.95, 1.95, 3.05, 5.3);
  for (const y of [1.15, 3.05]) box(windowBay.wood, 0, y, 0, 2.7, 0.13, 0.26, POST);
  for (const x of [-1.24, 1.24]) box(windowBay.wood, x, 2.1, 0, 0.12, 1.9, 0.22, POST);
  for (let i = 0; i < 9; i++) box(windowBay.wood, -1.04 + i * 0.26, 2.1, 0, 0.055, 1.8, 0.055, POST);
  box(windowBay.wood, 0, 2.5, 0, 2.4, 0.06, 0.07, POST);
  panel(windowBay.carve, 0, 0.6, 3.1, 0.8, 0.075, 1);
  panel(windowBay.carve, 0, 4.05, 3.1, 1.45);
  planks(doorBay.wood, -1.95, -1.6, 0, 3.6);
  planks(doorBay.wood, 1.6, 1.95, 0, 3.6);
  planks(doorBay.wood, -1.95, 1.95, 3.6, 5.3);
  for (const x of [-1.6, 1.6]) box(doorBay.wood, x, 1.8, 0, 0.2, 3.6, 0.34, POST);
  box(doorBay.wood, 0, 3.6, 0, 3.6, 0.22, 0.36, POST);
  panel(doorBay.carve, 0, 4.45, 3.4, 1.35, 0.1);
  box(rail.wood, 0, 0.93, 0, 3.9, 0.09, 0.14, POST);
  box(rail.wood, 0, 0.14, 0, 3.9, 0.08, 0.1, POST);
  for (const x of [-1.95, 0]) box(rail.wood, x, 0.5, 0, 0.12, 1, 0.12, POST);
  panel(rail.carve, 0, 0.53, 3.8, 0.7, 0.03, 0.95);
  const DOORS = [-4, 0, 4], bays = [], doors = [], rails = [];
  for (let i = -8; i <= 8; i++) {
    (DOORS.includes(i) ? doors : bays).push(mat4([i * BAY, FL, FRONT]));
    if (i !== -6) bays.push(mat4([i * BAY, FL, BACK], PI));
    if (abs(i) > 1) rails.push(mat4([i * BAY, FL, VER]));
  }
  const deep = FRONT - BACK;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) bays.push(mat4([s * HALF, FL, BACK + deep * (i + 0.5) / 5], s * PI / 2, [deep / 5 / BAY, 1, 1]));
    rails.push(mat4([s * HALF, FL, (FRONT + VER) / 2], PI / 2, [(VER - FRONT) / BAY, 1, 1]));
    for (const k of [0, 1]) rails.push(mat4([s * WIDE, FL, VER + (PORCH - VER) * (k + 0.5) / 2], PI / 2, [(PORCH - VER) / 2 / BAY, 1, 1]));
    rails.push(mat4([s * (WIDE + STAIR) / 2, FL, PORCH], 0, [(WIDE - STAIR) / BAY, 1, 1]));
  }
  for (const [g, list] of [[windowBay, bays], [doorBay, doors], [rail, rails]]) for (const k of ["wood", "carve"]) many(body, g[k], M[k], list);

  const T0 = TIERS[0], roofed = (x, z) => under(T0, x, z) - 0.04, over = () => FL + 5.25;
  for (const z of [FRONT, BACK]) {
    strip(A.carve, 34, (t) => [mix(-HALF, HALF, t), z], over, (x, q) => min(FL + 6.85, roofed(x, q)), CARVE, 1.6, FL + 5.25);
    strip(A.wood, 34, (t) => [mix(-HALF, HALF, t), z], (x, q) => min(FL + 6.85, roofed(x, q)), roofed, POST, 1.6);
    box(A.wood, 0, FL + 5.25, z, HALF * 2, 0.22, 0.32, DARK);
    if (z > 0) box(A.wood, 0, FL + 6.85, z, HALF * 2, 0.18, 0.28, DARK);
  }
  for (const s of [-1, 1]) {
    strip(A.wood, 16, (t) => [s * HALF, mix(BACK, FRONT, t)], over, roofed, POST, 1.6);
    box(A.wood, s * HALF, FL + 5.25, (BACK + FRONT) / 2, 0.32, 0.22, deep, DARK);
  }
  const plank = (gb, x0, x1, z0, z1, y, w = 0.42) => {
    const n = Math.round((x1 - x0) / w), q = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + q * i + 0.012, b = x0 + q * (i + 1) - 0.012, k = r(), v = r();
      face(gb, [[a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]], [[k, v], [k + 0.27, v], [k + 0.27, v + (z1 - z0) / 1.6], [k, v + (z1 - z0) / 1.6]], tone(0.62, 1.02, [1, 0.8, 0.62]));
    }
  };
  const boards = new GB();
  plank(boards, -HALF, HALF, BACK, 0.4, FL);
  plank(boards, -HALF, HALF, 0.4, VER + 0.25, FL);
  plank(boards, -WIDE - 0.2, WIDE + 0.2, VER + 0.25, PORCH + 0.2, FL);
  one(body, boards, skin({ ...wood, roughness: 0.62 }, "prop", { shade: 1, glow: [0.16, 0.07, 0.02] }));
  box(A.wood, 0, FL - 0.17, (BACK + VER) / 2, HALF * 2 + 0.2, 0.3, VER - BACK + 0.5, DARK);
  box(A.wood, 0, FL - 0.17, (VER + PORCH) / 2 + 0.2, WIDE * 2 + 0.4, 0.3, PORCH - VER, DARK);
  const skirt = (x0, z0, x1, z1) => strip(A.wood, max(1, Math.round(hypot(x1 - x0, z1 - z0) / 4)), (t) => [mix(x0, x1, t), mix(z0, z1, t)], () => -0.6, () => FL - 0.2, [0.3, 0.24, 0.2], 1.6);
  for (const s of [-1, 1]) {
    skirt(s * HALF, VER - 0.3, s * WIDE, VER - 0.3);
    skirt(s * (WIDE - 0.3), VER - 0.3, s * (WIDE - 0.3), PORCH - 0.1);
    skirt(s * WIDE, PORCH - 0.1, 0, PORCH - 0.1);
    skirt(s * HALF, BACK, s * HALF, VER);
  }
  skirt(-HALF, BACK, HALF, BACK);
  for (let i = 0; i < 18; i++) {
    const y = FL - i * 0.17, z = PORCH + 0.2 + (i + 0.5) * RUN / 18;
    box(A.wood, 0, y - 0.05, z, STAIR * 2, 0.1, 0.4, tone(0.7, 1, [1, 0.82, 0.66]));
    box(A.wood, 0, y - 0.13, z - 0.16, STAIR * 2 - 0.1, 0.18, 0.05, DARK);
  }
  const slope = atan2(FL, RUN), run = hypot(FL, RUN), mid = PORCH + 0.2 + RUN / 2;
  for (const s of [-1, 1]) {
    const x = s * (STAIR + 0.1);
    box(A.wood, x, FL / 2 - 0.15, mid, 0.22, 0.5, run + 0.3, DARK, 0, slope);
    box(A.wood, x, FL / 2 + 0.98, mid, 0.14, 0.1, run, POST, 0, slope);
    face(A.carve, [[x, FL + 0.2, PORCH + 0.2], [x, 0.2, PORCH + 0.2 + RUN], [x, 0.93, PORCH + 0.2 + RUN], [x, FL + 0.93, PORCH + 0.2]], [[0, 0], [7, 0], [7, 1], [0, 1]], CARVE);
    face(A.wood, [[x, FL - 0.2, PORCH], [x, -0.5, PORCH + 0.2 + RUN], [x, -0.5, PORCH]], [[0, 2], [4, 0], [0, 0]], [0.3, 0.24, 0.2]);
    for (const [y, z] of [[0, PORCH + 0.25 + RUN], [FL, PORCH + 0.1]]) {
      box(A.wood, x, y + 0.45, z, 0.3, 1.5, 0.3, POST);
      lathe(A.gold, x, y + 1.18, z, 0.62, BUD, [1, 1, 1]);
    }
  }
  const column = (seg, ring) => {
    const gb = new GB(), prof = [[1.45, 0], [1.45, 0.012], [1.1, 0.03], [1, 0.05], [1, 0.3], [0.94, 0.7], [0.88, 1]];
    const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), seg), U = g.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 1.2, g.attributes.position.getY(i) * ring);
    gb.add(g, new THREE.Matrix4(), { tint: [1, 1, 1] });
    return gb;
  };
  const col = (x, z, y0, y1, a, c = [0.74, 0.52, 0.38]) => ({ m: mat4([x, y0, z], r() * 6, [a, y1 - y0, a]), c: new THREE.Color(...c) });
  const outside = [], bands = [];
  for (let i = 0; i <= 17; i++) {
    const x = (i - 8.5) * BAY;
    if (abs(x) < 3) continue;
    outside.push(col(x, VER - 0.1, -0.5, roofed(x, VER - 0.1), 0.2));
    post(x, VER - 0.1, 0.2, -0.5, roofed(x, VER - 0.1) - 0.05);
  }
  for (const s of [-1, 1]) for (const z of [15.6, PORCH]) outside.push(col(s * (WIDE - 0.1), z, -0.5, T0.y - 0.1, 0.27));
  many(body, column(9, 3.6), M.wood, outside);
  for (const z of [15.6, PORCH]) box(A.wood, 0, T0.y - 0.45, z, WIDE * 2 + 1.4, 0.34, 0.28, DARK);
  for (const s of [-1, 1]) box(A.wood, s * (WIDE - 0.1), T0.y - 0.3, 17, 0.28, 0.3, 8.6, DARK);
  strip(A.carve, 4, (t) => [mix(-WIDE, WIDE, t), PORCH + 0.02], () => T0.y - 1.35, () => T0.y - 0.62, CARVE, 0.73, T0.y - 1.35);

  const ROWS = [4.4, -2.8, -8.8], hallPosts = [], X = Array.from({ length: 7 }, (_, i) => 5.85 + i * BAY);
  const inGold = new GB();
  for (const z of ROWS) for (const a of X) for (const s of [-1, 1]) {
    hallPosts.push(col(s * a, z, FL, roofed(s * a, z) - 0.1, 0.31));
    bands.push(mat4([s * a, FL, z]));
  }
  many(inner, column(12, 6), M.hall, hallPosts);
  for (const [y, h, k] of [[0.55, 0.07, 1.06], [2.9, 0.09, 1.04], [3.55, 0.09, 1.03]]) inGold.add(new THREE.CylinderGeometry(0.31 * k, 0.31 * k, h, 12, 1, true), mat4([0, y, 0]), { tint: [1, 1, 1] });
  many(inner, inGold, M.gold, bands);
  const sleeve = new GB();
  sleeve.add(new THREE.CylinderGeometry(0.322, 0.322, 0.56, 12, 1, true), mat4([0, 3.23, 0]), { tint: CARVE });
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2, x = cos(a), z = sin(a);
    face(sleeve, [[x * 0.28, 4.6, z * 0.28], [x * 1.25, 5.75, z * 1.25], [x * 0.28, 5.75, z * 0.28]], [[0.1, 0.1], [0.9, 0.95], [0.1, 0.95]], CARVE);
  }
  many(inner, sleeve, M.hallCarve, bands);
  const W = C.wood, HW = [0.72, 0.52, 0.38];
  for (const z of ROWS) {
    box(F.wood, 0, FL + 5.95, z, HALF * 2, 0.4, 0.3, HW);
    strip(F.carve, 34, (t) => [mix(-HALF, HALF, t), z], () => FL + 5.15, () => FL + 5.75, CARVE, 1.2, FL + 5.15);
  }
  for (const a of X) for (const s of [-1, 1]) box(F.wood, s * a, FL + 6.35, (BACK + FRONT) / 2, 0.3, 0.4, deep, HW);
  for (let i = 0; i <= 34; i++) for (const s of [-1, 1]) {
    const x = (i - 17) * 1.95 * 0.99, a = [x, under(T0, x, 14) - 0.3, 14], b = [x, under(T0, x, 0.05) - 0.45, 0.05];
    box(F.wood, x, (a[1] + b[1]) / 2, s * (a[2] + b[2]) / 2, 0.13, 0.2, hypot(a[1] - b[1], 13.95), HW, 0, s * atan2(b[1] - a[1], 13.95));
  }
  for (const t of [0.25, 0.42, 0.6, 0.78, 0.985]) for (const s of [-1, 1]) tube(F.wood, Array.from({ length: 25 }, (_, k) => {
    const p = surf(T0, (k / 12 - 1) * 0.93, t, s);
    p[1] -= 0.2;
    return p;
  }), () => 0.11, 5, HW);

  const YEL = [0.8, 0.44, 0.05], RED = [0.36, 0.035, 0.025], Q = C.cloth, dz = -8.9;
  const flat = (x, y, z, w, d, tint) => box(Q, x, y, z, w, 0.03, d, tint);
  flat(0, FL + 0.012, 0.9, 3.2, 14.6, RED);
  flat(0, FL + 0.022, 0.9, 2.5, 14.6, YEL);
  flat(0, FL + 0.03, 0.9, 2.2, 14.6, RED);
  const DAIS = [[13, 6, 0.17], [10, 4.9, 0.34], [7.4, 3.9, 0.51]];
  DAIS.forEach(([w, d, h], i) => {
    const z = BACK + d / 2 + 0.05;
    box(W, 0, FL + h - 0.09, z, w, 0.18, d, [0.8, 0.55, 0.4]);
    strip(C.carve, 1, (t) => [mix(-w / 2, w / 2, t), z + d / 2 + 0.01], () => FL + h - 0.17, () => FL + h, [1.7, 1.2, 0.6], 0.3, FL + h - 0.2);
    box(C.gold, 0, FL + h + 0.005, z + d / 2, w, 0.03, 0.05, [1, 1, 1]);
  });
  const D = FL + 0.51;
  flat(0, D + 0.01, -10, 5.4, 3, YEL);
  flat(0, D + 0.02, -10, 4.9, 2.6, RED);
  box(C.gold, 0, D + 0.1, -10.4, 3, 0.18, 1.7, [1, 1, 1]);
  box(W, 0, D + 0.32, -10.4, 2.7, 0.3, 1.5, [0.8, 0.5, 0.34]);
  strip(C.carve, 1, (t) => [mix(-1.35, 1.35, t), -9.64], () => D + 0.18, () => D + 0.48, [2, 1.4, 0.7], 0.6, D + 0.18);
  box(C.gold, 0, D + 0.5, -10.4, 2.8, 0.06, 1.6, [1, 1, 1]);
  const pillow = (x, y, z, w, h, d, tint, to = Q) => {
    const g = new THREE.SphereGeometry(0.5, 14, 10), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) for (const a of ["X", "Y", "Z"]) {
      const v = P["get" + a](i) * 2;
      P["set" + a](i, sign(v) * abs(v) ** 0.55 / 2);
    }
    g.computeVertexNormals();
    to.add(g, mat4([x, y, z], 0, [w, h, d]), { tint });
  };
  pillow(0, D + 0.62, -10.35, 1.7, 0.26, 1.1, YEL);
  for (const s of [-1, 1]) pillow(s * 1.05, D + 0.7, -10.35, 0.34, 0.34, 1.15, RED);
  pillow(0, D + 1.05, -10.85, 1.5, 0.75, 0.3, RED);
  const back = [[-1.7, 0.2], [1.7, 0.2], [1.8, 2.5], [1.2, 2.9], [0.75, 3.5], [0, 4.1], [-0.75, 3.5], [-1.2, 2.9], [-1.8, 2.5]];
  face(C.carve, back.map(([x, y]) => [x, D + y, -11.2]), back.map(([x, y]) => [x / 1.8 + 0.5, y / 1.8]), [2.2, 1.5, 0.66]);
  for (let i = 0; i < back.length; i++) {
    const [a, b] = back[i], [c, d] = back[(i + 1) % back.length];
    box(C.gold, (a + c) / 2, D + (b + d) / 2, -11.18, hypot(c - a, d - b) + 0.08, 0.1, 0.14, [1, 1, 1], 0, 0, atan2(d - b, c - a));
  }
  lathe(C.gold, 0, D + 4.08, -11.18, 0.9, BUD, [1, 1, 1]);
  for (const x of [-2.9, 2.9]) for (const z of [-11.6, -8.6]) {
    C.gold.add(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 8), mat4([x, D + 2.25, z]), { tint: [1, 1, 1] });
    lathe(C.gold, x, D + 4.7, z, 0.6, BUD, [1, 1, 1]);
  }
  const drape = (a, b, y, drop, sagging, tint, n = 14, to = Q) => {
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, at = (t, k) => [mix(a[0], b[0], t) + 0.05 * sin(t * 40) * k, y - k * (drop - sagging * sin(t * PI)), mix(a[1], b[1], t) + 0.07 * cos(t * 44) * k];
      face(to, [at(p, 1), at(q, 1), at(q, 0), at(p, 0)], [[p * 2, 0], [q * 2, 0], [q * 2, 1], [p * 2, 1]], tint.map((c) => c * (0.72 + 0.35 * abs(sin(i * 1.9)))));
    }
  };
  for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) {
    const at = (a, b) => [mix(-3, 3, a), D + 4.5 + 0.7 * sin(b * PI) + 0.12 * sin(a * PI * 4), mix(-11.7, -8.5, b)];
    face(Q, [at(i / 8, k / 4 + 0.25), at((i + 1) / 8, k / 4 + 0.25), at((i + 1) / 8, k / 4), at(i / 8, k / 4)], [[0, 0], [1, 0], [1, 1], [0, 1]], YEL);
  }
  drape([-3, -8.5], [3, -8.5], D + 4.55, 0.55, 0.25, YEL, 24);
  drape([-3, -8.52], [-3, -11.7], D + 4.55, 0.55, 0.2, YEL);
  drape([3, -8.52], [3, -11.7], D + 4.55, 0.55, 0.2, YEL);
  for (const s of [-1, 1]) {
    drape([s * 2.95, -8.65], [s * 2.3, -8.65], D + 4.3, 4.1, 0, YEL, 8);
    drape([s * 2.95, -11.6], [s * 1.9, -11.6], D + 4.3, 4.2, 0, RED, 10);
    const x = s * 4.3;
    C.gold.add(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 6), mat4([x, FL + 2, -8.2]), { tint: [1, 1, 1] });
    for (const [y, a] of [[3.35, 0.95], [3.75, 0.7], [4.1, 0.45]]) {
      Q.add(new THREE.ConeGeometry(a, 0.42, 14, 1, true), mat4([x, FL + y, -8.2]), { tint: YEL });
      Q.add(new THREE.CylinderGeometry(a, a * 1.02, 0.16, 14, 1, true), mat4([x, FL + y - 0.28, -8.2]), { tint: RED });
    }
    lathe(C.gold, x, FL + 4.28, -8.2, 0.4, BUD, [1, 1, 1]);
    for (let i = 0; i < 3; i++) {
      const z = 5.6 - i * 4.4 - 1.5;
      flat(s * 4.05, FL + 0.012, z, 2, 3, [0.36, 0.26, 0.13]);
      flat(s * 4.05, FL + 0.02, z, 1.6, 2.6, [0.46, 0.34, 0.17]);
      pillow(s * 4.3, FL + 0.12, z - 0.7, 0.62, 0.22, 0.62, i % 2 ? YEL : RED);
      pillow(s * 4.3, FL + 0.12, z + 0.7, 0.62, 0.22, 0.62, i % 2 ? RED : YEL);
    }
    for (const a of X.slice(0, 3)) drape([s * a + s * 0.3, -8.8], [s * (a + BAY) - s * 0.3, -8.8], FL + 5.1, 1.5, 1.05, s * a % 2 > 1 ? RED : YEL, 16);
    for (const [bx, w] of [[13.65, 3.2]]) {
      flat(s * bx, FL + 0.015, 0.8, 5.6, 4.2, [0.4, 0.29, 0.14]);
      flat(s * bx, FL + 0.025, 0.8, 5, 3.6, bx > 20 ? RED : [0.05, 0.075, 0.16]);
      box(W, s * bx, FL + 0.28, 0.8, w, 0.1, 1.5, [0.9, 0.6, 0.42]);
      strip(C.carve, 1, (t) => [s * bx + mix(-w / 2, w / 2, t), 1.5], () => FL + 0.03, () => FL + 0.24, CARVE, 0.6, FL + 0.03);
      strip(C.carve, 1, (t) => [s * bx + mix(-w / 2, w / 2, t), 0.1], () => FL + 0.03, () => FL + 0.24, CARVE, 0.6, FL + 0.03);
      for (const k of [-1, 1]) {
        pillow(s * bx + k, FL + 0.14, 2.15, 0.7, 0.24, 0.6, YEL);
        pillow(s * bx + k, FL + 0.14, -0.6, 0.7, 0.24, 0.6, RED);
        lathe(C.gold, s * bx + k * 0.9, FL + 0.33, 0.8, 1, [[0, 0], [0.2, 0], [0.1, 0.06], [0.1, 0.12], [0.34, 0.2], [0.36, 0.24], [0, 0.21]], [1, 1, 1], 14);
      }
    }
  }
  for (const s of [-1, 1]) {
    box(A.wood, s * 2.95, FL + 1.25, 9.75, 0.04, 2.5, 0.04, POST);
    lathe(A.gold, s * 2.95, FL + 2.48, 9.75, 0.5, [[0, 0], [0.05, 0.02], [0.13, 0.2], [0, 0.75]], [0.8, 0.95, 1.2], 4);
  }
  const SCAFF = 15.5, topY = under(TIERS[0], 23.6, 14.5) + 0.03, STAGES = [17.2, 19.1, 21, 22.9, 25].map((x, i) => [x, i > 3 ? 1.15 : 0.95, topY * (i + 1) / 5]);
  for (const [x, w, y] of STAGES) {
    for (let i = 0; i < 9; i++) box(A.wood, x, y - 0.03, SCAFF - 0.95 + (i + 0.5) * 0.211, w * 2, 0.06, 0.2, tone(0.8, 1.15, [1, 0.84, 0.66]));
    for (const s of [-1, 1]) {
      box(A.wood, x, y - 0.13, SCAFF + s * 0.85, w * 2 + 0.3, 0.14, 0.14, POST);
      for (const q of [-1, 1]) {
        box(A.wood, x + q * (w - 0.08), y / 2 - 0.2, SCAFF + s * 0.94, 0.13, y + 0.36, 0.13, POST);
        world.circles.push({ x: CX + x + q * (w - 0.08), z: CZ + SCAFF + s * 0.94, r: 0.08, y0: TOP - 1, y1: TOP + y - 0.05 });
      }
      box(A.wood, x, y / 2, SCAFF + s * 1.02, 0.07, hypot(y - 0.4, w * 2), 0.07, DARK, 0, 0, s * atan2(w * 2, y - 0.4));
    }
    world.boxes.push({ x: CX + x, z: CZ + SCAFF, hx: w, hz: 0.95, a: 0, y0: TOP + y - 0.2, y1: TOP + y });
  }
  const jars = [], pots = [];
  for (const s of [-1, 1]) {
    for (const [x, z, k] of [[7.6, -11, 2.6], [8.7, -11.2, 2], [16, -11.1, 2.4]]) jars.push(mat4([s * x, FL, z], x, k));
    for (const [x, z] of [[2.9, -7.1], [5.6, -10.6]]) pots.push(mat4([s * x, FL + (x < 4 ? 0.34 : 0.17), z], x, 1.7));
  }
  for (const [name, list, how] of [["jar", jars, { color: new THREE.Color(0.2, 0.11, 0.06), roughness: 0.5 }], ["pot", pots, {}]]) {
    const from = S.kit.goods[name][0], m = misty(patch(Object.assign(from.mat.clone(), how), "prop", { shade: 1, glow: warm }));
    see.push(many(hall, from.geo, m, list));
  }

  const lamps = [];
  const lampPosts = [];
  for (const s of [-1, 1]) {
    for (const x of [7.8, 15.6, 23.4, 31]) for (const z of [0.8, -5.8]) lamps.push([s * x, FL + 3.9, z, 2, 1.5, 46, FL + 5.9]);
    lamps.push([s * 3.4, FL + 4.3, 5.2, 2, 1.4, 46, FL + 6.2], [s * 3.6, FL + 2.2, -6.9, 1.6, 1.6, 30]);
    lamps.push([s * 3.4, FL + 4.1, 17, 2, 1.8, 44, T0.y - 0.4], [s * 9.75, FL + 3.4, 11.4, 1.6, 1.5, 26, FL + 5.3], [s * 21.45, FL + 3.4, 11.4, 1.6, 1.5, 26, FL + 5.3]);
    for (const [x, z] of [[5.4, 30], [6.4, 40], [6.4, 50], [2.9, 67.5], [2.9, 75]]) lampPosts.push([s * x, z, s]);
    lamps.push([s * 3.9, 3.1, GATE + 0.1, 1.7, 1.7, 30, 3.6]);
  }
  lamps.push([-21.7, FL + 2.5, BACK - 0.75, 1.5, 1.5, 26, FL + 5.1]);
  lamps.push([-25, FL + LOFT + 1.75, 2.6, 1.7, 1.6, 40, FL + LOFT + 3.4]);
  lamps.push([15.9, 2.1, SCAFF + 1.3, 1.5, 1.6, 26, 2.75]);
  const extra = make();
  box(extra.wood, 15.9, 1.2, SCAFF + 1.6, 0.15, 3.2, 0.15, POST);
  box(extra.wood, 15.9, 2.78, SCAFF + 1.4, 0.1, 0.1, 0.7, POST);
  for (const s of [-1, 1]) {
    C.gold.add(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 8), mat4([s * 3.6, FL + 0.95, -6.9]), { tint: [1, 1, 1] });
    lathe(C.gold, s * 3.6, FL + 0.17, -6.9, 1, [[0, 0], [0.3, 0], [0.26, 0.06], [0.06, 0.12], [0.05, 0.3]], [1, 1, 1], 12);
  }
  for (const [x, z, s] of lampPosts) {
    const y = ground(x, z) - TOP;
    box(extra.wood, x, y + 1.2, z, 0.17, 3, 0.17, POST);
    box(extra.wood, x - s * 0.25, y + 2.6, z, 0.75, 0.1, 0.1, POST);
    lamps.push([x - s * 0.52, y + 2.05, z, 1.35, 1.6, 20, y + 2.6]);
  }
  const frame = new GB(), iron = [0.3, 0.22, 0.17];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(frame, a * 0.085, 0.14, b * 0.085, 0.02, 0.28, 0.02, iron);
  box(frame, 0, -0.005, 0, 0.23, 0.035, 0.23, iron);
  box(frame, 0, 0.285, 0, 0.23, 0.03, 0.23, iron);
  box(frame, 0, 0.33, 0, 0.15, 0.07, 0.15, iron);
  for (let i = 0; i < 4; i++) box(frame, sin(i * PI / 2) * 0.085, 0.14, cos(i * PI / 2) * 0.085, 0.19, 0.012, 0.012, iron, i * PI / 2);
  const cord = extra.wood, at = lamps.map(([x, y, z, k]) => mat4([x, y, z], r() * 3, k));
  for (const [x, y, z, k, , , top] of lamps) if (top) box(cord, x, (y + 0.36 * k + top) / 2, z, 0.025, top - y - 0.36 * k, 0.025, [0.3, 0.24, 0.18]);
  const inside = lamps.map((l) => l[2] < FRONT), split = (want) => at.filter((_, i) => inside[i] === want);
  const glass = S.kit.lamp.find((o) => /glass/.test(o.mat.name));
  for (const [to, want] of [[body, false], [inner, true]]) see.push(many(to, frame, M.wood, split(want)), many(to, glass.geo, glass.mat, split(want)));
  const lights = lamps.map(([x, y, z, k, glow, power]) => ({ p: new V3(CX + x, TOP + y + 0.15 * k, CZ + z), glow, full: power }));
  LAMPS.push(...lights);

  const stakes = [], fence = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.4);
    for (let i = 0; i <= n; i++) {
      const x = mix(x0, x1, i / n), z = mix(z0, z1, i / n);
      stakes.push({ m: mat4([x, ground(x, z) - TOP - 0.3, z], r() * 6, [1, 0.94 + r() * 0.12, 1], (r() - 0.5) * 0.05, (r() - 0.5) * 0.05), c: new THREE.Color().setScalar(0.65 + r() * 0.45) });
    }
    along([[x0, z0], [x1, z1]], 5, ([ax, az], [bx, bz]) => {
      const p = ground(ax, az) - TOP, q = ground(bx, bz) - TOP, dx = abs(bx - ax), dz = abs(bz - az), y = (p + q) / 2, wide = dx > dz;
      for (const h of [0.9, 2.1]) box(extra.wood, (ax + bx) / 2, y + h, (az + bz) / 2, wide ? hypot(dx, q - p) + 0.1 : 0.14, 0.14, wide ? 0.14 : hypot(dz, q - p) + 0.1, DARK, 0, wide ? 0 : -atan2(q - p, bz - az), wide ? atan2((q - p) * sign(bx - ax), dx) : 0);
      wallBox(ax, az, bx, bz, 0.3, min(p, q) - 1, y + 2.6);
    });
  };
  const SIDE = 43, REAR = 2;
  for (const s of [-1, 1]) {
    fence(s * 5, GATE, s * SIDE, GATE);
    fence(s * SIDE, REAR, s * SIDE, GATE);
    if (s > 0) fence(HALF + 0.3, REAR, SIDE, REAR);
    else {
      fence(-HALF - 0.3, REAR, -36.9, REAR);
      fence(-39.9, REAR, -SIDE, REAR);
    }
    box(extra.wood, s * 4.7, 1.9, GATE, 0.46, 5, 0.46, POST);
    box(extra.wood, s * 4.7, 1.7, GATE - 1.8, 0.34, 4.4, 0.34, POST);
    wallBox(s * 4.45, GATE, s * 5, GATE, 0.46, -1, 4.4);
    wallBox(s * 4.55, GATE - 1.8, s * 4.85, GATE - 1.8, 0.34, -1, 3.9);
  }
  const stake = new GB();
  stake.add(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 6, 1, true), mat4([0, 1.35, 0]), { tint: [0.75, 0.62, 0.5] });
  stake.add(new THREE.ConeGeometry(0.11, 0.35, 6, 1, true), mat4([0, 2.87, 0]), { tint: [0.95, 0.8, 0.62] });
  many(land, stake, M.yard, stakes);
  for (const z of [GATE, GATE - 1.8]) {
    box(extra.wood, 0, 3.8, z, 10.6, 0.3, 0.26, DARK);
    wallBox(-5.3, z, 5.3, z, 0.26, 3.65, 3.95);
  }
  gable(extra, 0, 4.1, GATE + 0.5, 6, 2.1, 3.1, 1.1, 0.2);
  strip(extra.carve, 4, (t) => [mix(-4.6, 4.6, t), GATE + 0.16], () => 3.15, () => 3.65, CARVE, 0.5, 3.15);

  let lawn;
  const earth = new GB(), NX = 72, NZ = 100, X0 = 72, Z0 = -46, Z1 = FOOT;
  {
    const P = [], g = new THREE.PlaneGeometry(1, 1, NX, NZ), V = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < V.count; i++) {
      const x = V.getX(i) * 2 * X0, z = mix(Z1, Z0, V.getY(i) + 0.5);
      V.setXYZ(i, x, ground(x, z) - TOP, z);
      U.setXY(i, x * 0.4, z * 0.4);
      const trod = max(1 - ss(1.5, 3.4, abs(x)), z < GATE && z > 24 ? 0.75 * (1 - ss(18, 40, abs(x))) : 0), k = 0.75 + r() * 0.4;
      P.push(min(1, trod * k) * 0.7, mix(0.74, 0.34, trod), 0);
    }
    lawn = turf(plot(g, P, NX + 1, NZ + 1, CX, TOP, CZ), (m) => misty(m, haze), (x, z) => abs(x - CX) < HALF + 3 && z - CZ > -17 && z - CZ < 26);
    for (const o of lawn.meshes) {
      o.position.copy(root.position).negate();
      land.add(o);
      see.push(o);
    }
    g.computeVertexNormals();
    earth.add(g, new THREE.Matrix4());
    const seen = new Map();
    g.index.array.forEach((s) => seen.has(s) || seen.set(s, seen.size));
    for (const [s, d] of seen) for (let k = 0; k < 3; k++) earth.c[d * 3 + k] = P[s * 3 + k];
  }
  one(land, earth, M.earth);
  const tree = palmTree(r, true);
  const palms = [];
  for (let i = 0; i < 74; i++) {
    const s = i % 2 ? 1 : -1, zone = i % 5, x = zone < 3 ? s * (47 + r() * 20) : zone === 3 ? s * (22 + r() * 24) : (r() - 0.5) * 100, z = zone < 3 ? -20 + r() * 84 : zone === 3 ? GATE + 3 + r() * 14 : -24 - r() * 16, k = 0.8 + r() * 0.65;
    const palm = { m: mat4([x, ground(x, z) - TOP - 0.2, z], r() * 6.3, k, (r() - 0.5) * 0.16, (r() - 0.5) * 0.16), c: new THREE.Color().setScalar(0.7 + r() * 0.5) };
    if (x > -45 && x < 39 && z < 0) continue;
    palms.push(palm);
    fronds(world, palm.m, root.position);
  }
  many(land, tree, M.leaf, palms);
  see.push(many(land, coconut(new V3(0.9, 9, 0), 21, 1.12, true), M.plant, palms));
  const fern = S.kit.goods.ferna[0], shrubs = [];
  for (let i = 0; i < 90; i++) {
    const s = i % 2 ? 1 : -1, z = i < 50 ? GATE + 1.2 + r() * 17 : 4 + r() * 57, x = i < 50 ? s * (4.4 + r() * r() * 17) : s * (42.4 - r() * r() * 5);
    shrubs.push(mat4([x, ground(x, z) - TOP - 0.05, z], r() * 6.3, 1.3 + r() * 1.7));
  }
  see.push(many(land, fern.geo, fern.mat, shrubs));

  for (const [k, gb] of Object.entries(A)) one(body, gb, M[k]);
  for (const [k, gb] of Object.entries(B)) one(high, gb, M[k]);
  for (const [k, gb] of Object.entries(extra)) one(land, gb, k === "wood" ? M.yard : M[k]);
  for (const [k, m] of [["wood", M.hall], ["carve", M.hallCarve], ["gold", M.gold], ["cloth", M.cloth]]) one(hall, C[k], m);
  one(inner, F.wood, M.hall);
  see.push(one(inner, F.carve, M.hallCarve));

  const pad = (x0, x1, z0, z1, y, f) => world.floors.push({ x0: CX + x0, x1: CX + x1, z0: CZ + z0, z1: CZ + z1, y: TOP + y, ...f && { at: f } });
  pad(-X0, X0, Z0, Z1, 4, (x, z) => ground(x - CX, z - CZ));
  pad(-HALF, HALF, BACK, VER + 0.2, FL);
  pad(-WIDE, WIDE, VER, PORCH + 0.2, FL);
  pad(-STAIR, STAIR, PORCH + 0.2, PORCH + 0.2 + RUN, FL, (x, z) => TOP + FL * max(0, 1 - (z - CZ - PORCH - 0.2) / RUN));
  for (const [w, d, h] of DAIS) pad(-w / 2, w / 2, BACK, BACK + d + 0.05, FL + h);
  for (const z of ROWS) for (const a of X) for (const s of [-1, 1]) post(s * a, z, 0.33, FL - 0.1, roofed(s * a, z) - 0.3);
  const gaps = DOORS.map((i) => [i * BAY - 1.55, i * BAY + 1.55]);
  let from = -HALF;
  for (const [a, b] of [...gaps, [HALF, HALF]]) {
    wallBox(from, FRONT, a, FRONT, 0.24, FL - 0.4, roofed(0, FRONT) - 0.1);
    if (b > a) wallBox(a, FRONT, b, FRONT, 0.24, FL + 3.55, roofed(0, FRONT) - 0.1);
    from = b;
  }
  wallBox(-HALF, BACK, HALF, BACK, 0.24, -1, FL - 0.3);
  wallBox(-HALF, BACK, -25.15, BACK, 0.24, FL - 0.4, roofed(0, BACK) - 0.1);
  wallBox(-25.15, BACK, -22.85, BACK, 0.24, FL + 2.62, roofed(0, BACK) - 0.1);
  wallBox(-22.85, BACK, HALF, BACK, 0.24, FL - 0.4, roofed(0, BACK) - 0.1);
  for (const s of [-1, 1]) {
    wallBox(s * HALF, BACK, s * HALF, FRONT, 0.24, -1, FL + 5.2);
    for (const [a, b] of [[BACK, 0], [FRONT, 0]]) wedge((u, v, y0, y1) => wallBox(s * HALF, u, s * HALF, v, 0.24, y0, y1), a, b, FL + 5.2, (z) => roofed(s * HALF, z) - 0.1, 4);
    wallBox(s * HALF, FRONT, s * HALF, VER, 0.14, -1, FL + 1);
    wallBox(s * WIDE, VER, s * HALF, VER, 0.14, -1, FL + 1);
    wallBox(s * WIDE, VER, s * WIDE, PORCH, 0.14, -1, FL + 1);
    wallBox(s * (STAIR + 0.1), PORCH, s * WIDE, PORCH, 0.14, -1, FL + 1);
    for (let k = 0; k < 6; k++) wallBox(s * (STAIR + 0.1), PORCH + (k ? 0.2 + RUN * k / 6 : 0), s * (STAIR + 0.1), PORCH + 0.2 + RUN * (k + 1) / 6 + (k > 4 ? 0.2 : 0), 0.24, -1, FL * (1 - (k + 0.5) / 6) + 1.05);
    for (const z of [15.6, PORCH]) post(s * (WIDE - 0.1), z, 0.27, -0.5, T0.y - 0.1);
    for (const [bx, w] of [[13.65, 3.2]]) wallBox(s * bx - w / 2, 0.8, s * bx + w / 2, 0.8, 1.5, FL - 0.1, FL + 0.33);
    post(s * 3.6, -6.9, 0.14, FL, FL + 2.5);
    post(s * 4.3, -8.2, 0.12, FL, FL + 4);
    for (const z of [-11.6, -8.6]) post(s * 2.9, z, 0.12, FL, FL + 5);
  }
  for (const m of jars) post(m.elements[12], m.elements[14], 0.13 * m.elements[5] + 0.02, FL - 0.1, FL + 0.31 * m.elements[5]);
  for (const m of pots) post(m.elements[12], m.elements[14], 0.23, m.elements[13], m.elements[13] + 0.49);
  for (const [x, z] of lampPosts) post(x, z, 0.13, ground(x, z) - TOP - 1, ground(x, z) - TOP + 2.7);
  wallBox(-1.4, -10.4, 1.4, -10.4, 1.6, FL, D + 0.72);
  wallBox(-1.8, -11.1, 1.8, -11.1, 0.4, FL, D + 2.7);

  see.push(...[C.carve, C.gold].map((g) => hall.children.find((o) => o.geometry.attributes.position.count === g.p.length / 3)));
  S.hideInDeck.push(root);
  S.hideInWater.push(root);
  const outer = new THREE.Group();
  outer.add(root);
  outer.visible = false;
  const rooms = await loadRooms({ renderer, S, world, folk, M, root, hall, land, outer, see, many, one, planks, plank, drape, pillow, roofed, ground, pad, wallBox, post, skin, plain, base, POST, DARK, CARVE, HW, YEL, RED });
  const guests = await Promise.all(COURT.map(async ({ who, at: [x, z], turn, cloth, name, lines }) => {
    const m = await loadHero(renderer, { dir: `people/${who}/`, ...who === "suri" ? { skin: "people/skin_f", bumps: 0.25 } : {} });
    const p = { x: CX + x, y: TOP + FL, z: CZ + z };
    if (cloth) m.mats.cloth.color.setRGB(...cloth);
    m.group.position.set(p.x, p.y, p.z);
    m.group.rotation.y = turn;
    const circle = { x: p.x, z: p.z, r: 0.24, y0: p.y, y1: p.y + 1.6, person: true };
    world.circles.push(circle);
    (z < FRONT ? rooms.court : outer).add(m.group);
    see.push(...m.see);
    return { who: "court", crew: false, m, ...p, circle, home: { x: p.x, z: p.z }, body: reacting(m.group, m.bone), flinch: 0, dodge: 0, point: 0, away: new V3(0, 0, 1), step: null, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, a: turn, look: 0, dy: 0, dp: 0, n: 0, tall: 1.5, name: say(name), lines: lines.map(say) };
  }));
  folk.list.push(...guests);
  S.hideInDeck.push(...guests.map((p) => p.m.meshes).flat());
  S.hideInWater.push(...guests.map((p) => p.m.meshes).flat());
  const dome = S.noPre[0];
  let home = null, indoors = 0;
  const release = () => {
    for (const l of lights) l.light = null;
    for (const { l, light, reach } of home) {
      l.light = light;
      l.power = 0;
      light.position.copy(l.p);
      light.distance = reach;
    }
    home = null;
  };
  const borrow = (hero) => {
    if (!home) {
      home = LAMPS.filter((l) => l.light).map((l) => ({ l, light: l.light, reach: l.light.distance }));
      for (const { l, light } of home) {
        l.light = null;
        light.distance = 13;
      }
    }
    for (const l of lights) l.near = hypot(l.p.x - hero.x, (l.p.y - hero.feet - 2) * 0.8, l.p.z - hero.z);
    const lent = [...lights].sort((a, b) => a.near - b.near).slice(0, home.length + 1), edge = lent.pop().near;
    for (const l of lights) if (l.light && !lent.includes(l)) l.light = null;
    const free = home.map((h) => h.light).filter((o) => !lent.some((l) => l.light === o));
    for (const l of lent) {
      l.light ??= free.pop();
      l.light.position.copy(l.p);
      l.power = l.full * min(1, max(0, edge - l.near) / 2.5);
    }
  };
  return {
    groups: [outer],
    see,
    enter: rooms.enter,
    update(hero, cam, dt) {
      const x = hero.x - CX, z = hero.z - CZ;
      outer.visible = hero.z < -22 || air.clear > 0;
      if (palace.roof(hero)) {
        const u = cam.position.x - CX, v = cam.position.z - CZ;
        if (abs(u) < 36 && abs(v) < T0.d) cam.position.y = max(cam.position.y, TOP + under(T0, u, v) + 0.35);
      }
      if (z < 73) borrow(hero);
      else if (home) release();
      dome.position.set(outer.visible ? cam.position.x : 0, 0, outer.visible ? cam.position.z : 0);
      if (!outer.visible) return;
      lawn.at(cam);
      const within = abs(x) < HALF && z < FRONT + 0.4 && hero.feet > TOP + FL - 0.4 && (hero.feet < TOP + 6 || !!hero.rung || palace.loft(hero)), near = 1 - ss(66, 84, z);
      indoors += (+within - indoors) * min(1, dt * 2.2);
      S.sun.intensity *= mix(air.clear ? 1 : mix(1, 0.4, near), 0.05, indoors);
      S.scene.environmentIntensity *= 1 - 0.55 * indoors;
      fogK.value = air.clear ? 1 : mix(mix(mix(0.32, 0.15, near), 1.7, ss(-36, -22, hero.z)), 0.14, indoors);
      haze.value = air.clear ? 1 : mix(mix(1, 0.4, near), 5, ss(-36, -22, hero.z));
      high.visible = !(cam.position.z < CZ + VER && within);
      inner.visible = z < 56;
      rooms.update(hero, cam, dt, z < 56);
    }
  };
}
