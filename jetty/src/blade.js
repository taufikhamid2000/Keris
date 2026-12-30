import * as THREE from "three";
import { patch } from "./shading.js";
import { ss } from "./sums.js";
const { sin, cos, min, max, abs, PI } = Math, V3 = THREE.Vector3;

const curve = (keys, t) => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], z = keys[i - 1] ?? a, c = keys[i + 2] ?? b, d = b[0] - a[0], k = min(1, max(0, (t - a[0]) / d)), u = 1 - k;
  return a.slice(1).map((n, j) => {
    const v = (b[j + 1] - z[j + 1]) / (b[0] - z[0]) * d, w = (c[j + 1] - n) / (c[0] - a[0]) * d;
    return u * u * ((1 + 2 * k) * n + k * v) + k * k * ((3 - 2 * k) * b[j + 1] - u * w);
  });
};
export const LENGTH = 0.345, WAVES = 7;

function skin(nu, nv, at, { round = false, tint } = {}) {
  const P = [], N = [], U = [], C = [], I = [], du = new V3(), dv = new V3(), p = new V3(), q = new V3(), e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, wrap = (x) => round ? (x + 1) % 1 : min(1, max(0, x));
    at(u, v, p);
    P.push(p.x, p.y, p.z);
    U.push(u, v);
    C.push(...tint ? tint(u, v) : [1, 1, 1]);
    const h = max(e, min(1 - e, v));
    at(wrap(u + e), h, du).sub(at(wrap(u - e), h, q));
    at(u, min(1, h + e), dv).sub(at(u, max(0, h - e), q));
    du.cross(dv).normalize();
    N.push(du.x, du.y, du.z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return { P, N, U, C, I };
}
function join(parts) {
  const g = new THREE.BufferGeometry(), all = { P: [], N: [], U: [], C: [], I: [] };
  for (const s of parts) {
    const o = all.P.length / 3;
    for (const k of ["P", "N", "U", "C"]) for (const v of s[k]) all[k].push(v);
    for (const i of s.I) all.I.push(i + o);
  }
  for (const [k, n, w] of [["P", "position", 3], ["N", "normal", 3], ["U", "uv", 2], ["C", "color", 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(all[k], w));
  g.setIndex(all.I);
  return g;
}
const tube = (nu, nv, at, o) => skin(nu, nv, (u, v, out) => {
  const [x, y, z, rx, rz, tilt = 0] = at(v), a = -u * 2 * PI, c = cos(a) * rx;
  return out.set(x + c * cos(tilt), y + c * sin(tilt), z + sin(a) * rz);
}, { round: true, ...o });

const middle = (t) => 0.0115 * (1 - 0.5 * t) * ss(0, 0.16, t) * sin(WAVES * PI * ss(-0.35, 1.18, t) * 1.13 - 1.15);
const edges = (t) => {
  const w = 0.0128 * (1 - 0.12 * t) * max(0, 1 - ss(0.62, 1, t) ** 1.6), flare = 1 - ss(0, 0.13, t), nick = 0.004 * ss(0.05, 0.075, t) * (1 - ss(0.08, 0.13, t));
  return [middle(t) - w - 0.011 * flare ** 1.4, middle(t) + w + 0.024 * flare ** 1.7 - nick];
};
function metal() {
  const face = (s) => skin(10, 150, (u, v, out) => {
    const [a, b] = edges(v), m = middle(v) + 0.006 * (1 - ss(0, 0.12, v)), k = s > 0 ? u : 1 - u, x = k < 0.5 ? a + (m - a) * k * 2 : m + (b - m) * (k * 2 - 1), d = 1 - abs(k - 0.5) * 2;
    return out.set(x, -v * LENGTH, s * (0.0042 * (1 - 0.62 * v) * (0.55 * d + 0.45 * d * d) + 0.00025));
  });
  const rim = (k) => [0.0045 - 0.0095 * ss(0.55, 1, k) - 0.004 * ss(0.12, 0, k), -0.0085 - 0.0022 * ss(0.5, 0.85, k) + 0.0045 * ss(0.86, 1, k) + 0.0055 * ss(0.14, 0, k)], thick = (k) => 0.0009 + 0.005 * max(0, 1 - abs(k - 0.4) / (k < 0.4 ? 0.4 : 0.6)) ** 0.7;
  const collar = (s) => skin(24, 4, (u, v, out) => {
    const k = s > 0 ? u : 1 - u, [top, low] = rim(k);
    return out.set(-0.031 + 0.081 * k, low + (top - low) * v, s * thick(k) * (0.82 + 0.18 * sin(v * PI)));
  });
  const lid = skin(24, 2, (u, v, out) => {
    const w = thick(u) * 0.82;
    return out.set(-0.031 + 0.081 * u, rim(u)[0], w - v * 2 * w);
  });
  const trunk = tube(8, 30, (v) => {
    const a = -2.75 + v * 5, r = 0.0088 * (1 - 0.6 * v ** 1.4), w = 0.0026 * (1 - 0.72 * v);
    return [0.0236 + cos(a) * r, -0.0232 + sin(a) * r, 0, w, w];
  });
  const teeth = [0, 1].map((i) => tube(6, 6, (v) => [-0.0255 + v * 0.001 - i * -0.002, -0.0135 - i * 0.0075 - v * 0.0055, 0, 0.0021 * (1 - v * 0.95), 0.0016 * (1 - v * 0.95)]));
  return join([face(1), face(-1), collar(1), collar(-1), lid, trunk, ...teeth].map((p) => {
    for (let i = 0; i < p.U.length / 2; i++) {
      const y = p.P[i * 3 + 1], t = -y / LENGTH, [a, b] = edges(max(0, min(1, t))), x = p.P[i * 3], near = y > -0.014 ? 1 : min(x - a, b - x);
      p.U[i * 2] = x * 10 + (p.P[i * 3 + 2] < 0 ? 3.7 : 0);
      p.U[i * 2 + 1] = y * 10;
      p.C[i * 3] = ss(0.0032, 0.0004, near);
    }
    return p;
  }));
}

const HEAD = [[0, 0, 0, 0.0088, 0.0088, 0], [0.12, -0.0008, 0.011, 0.0092, 0.0092, 0.05], [0.24, -0.003, 0.023, 0.0128, 0.0122, 0.1], [0.42, -0.0045, 0.041, 0.0162, 0.0148, 0.02], [0.56, -0.0015, 0.0555, 0.0152, 0.0142, -0.35], [0.68, 0.0075, 0.0672, 0.0142, 0.0136, -0.85], [0.8, 0.0205, 0.0735, 0.0138, 0.013, -1.3], [0.9, 0.0325, 0.0722, 0.0118, 0.0114, -1.62], [0.97, 0.0405, 0.0678, 0.007, 0.0082, -1.9], [1, 0.0425, 0.0662, 0.0008, 0.0012, -2]];
function hilt() {
  const at = (v) => {
    const [x, y, rx, rz, tilt] = curve(HEAD, v), rings = 1 + 0.035 * sin(v * 150) * ss(0.14, 0.2, v) * (1 - ss(0.26, 0.32, v));
    return [x, y + 0.012, 0, rx * rings, rz * rings, tilt];
  };
  return skin(30, 84, (u, v, out) => {
    const [x, y, , rx, rz, tilt] = at(v), a = -u * 2 * PI, front = max(0, cos(a)), side = abs(sin(a));
    const arm = 0.0016 * ss(0.3, 0.4, v) * (1 - ss(0.52, 0.62, v)) * max(0, sin(v * 62 - side * 3.4)) * ss(0.1, 0.5, front), crest = 0.0022 * ss(0.62, 0.72, v) * (1 - ss(0.86, 0.96, v)) * ss(0.86, 1, -cos(a)), groove = 0.001 * sin(v * 95 + a * 2) * ss(0.6, 0.7, v) * (1 - ss(0.9, 0.97, v)) * ss(0.35, 0.8, side);
    const c = cos(a) * (rx + arm + crest), z = sin(a) * (rz + groove + arm * 0.5);
    return out.set(x + c * cos(tilt), y + c * sin(tilt), z);
  }, { round: true, tint: (u, v) => {
    const k = 0.72 + 0.28 * ss(0.3, 0.9, abs(sin(u * 2 * PI))) + 0.12 * sin(v * 40);
    return [0.115 * k, 0.045 * k, 0.018 * k];
  } });
}
const cup = () => [tube(40, 14, (v) => {
  const [r, y] = curve([[0, 0.0098, 0.003], [0.2, 0.0142, 0.0042], [0.5, 0.0152, 0.0085], [0.75, 0.0132, 0.0125], [1, 0.0094, 0.0145]], v);
  return [0, y, 0, r, r];
}, { tint: (u, v) => {
  const k = 0.6 + 0.4 * abs(cos(u * 10 * PI));
  return [0.74 * k, 0.5 * k, 0.17 * k];
} })];

const BODY = [[0, 0.0262, 0.0102], [0.3, 0.0258, 0.0096], [0.7, 0.0206, 0.0084], [1, 0.0142, 0.0068]];
function sheath() {
  const grain = (a, b) => (u, v) => {
    const k = 0.5 + 0.5 * sin(v * 46 + 2.6 * sin(v * 13 + u * 5) + 1.4 * sin(u * 19));
    return a.map((n, i) => n + (b[i] - n) * k ** 2.2);
  };
  const boat = skin(26, 64, (u, v, out) => {
    const x = -0.066 + 0.158 * v, k = (v - 0.42) / (v < 0.42 ? 0.42 : 0.58), e = abs(k), y = -0.009 + 0.012 * max(0, -k) ** 2.4 + 0.034 * max(0, k) ** 2.7, h = 0.0212 * max(0, 1 - e ** 3.2) ** 0.62 + 0.0006, d = 0.0142 * max(0, 1 - e ** 2.6) ** 0.6 + 0.0006, a = -u * 2 * PI, c = cos(a), s = sin(a), sq = (n) => Math.sign(n) * abs(n) ** 0.78;
    return out.set(x - 0.008 * max(0, k) ** 2 * sq(s), y + sq(s) * h, sq(c) * d);
  }, { round: true, tint: grain([0.5, 0.27, 0.075], [0.17, 0.065, 0.018]) });
  const body = tube(22, 40, (v) => {
    const [rx, rz] = curve(BODY, v);
    return [0.002 * sin(v * 3), -0.016 - v * 0.352, 0, rx, rz];
  }, { tint: grain([0.21, 0.085, 0.03], [0.1, 0.036, 0.013]) });
  const foot = tube(22, 12, (v) => {
    const [rx, rz] = curve([[0, 0.0144, 0.007], [0.12, 0.0164, 0.0084], [0.55, 0.0156, 0.0082], [0.88, 0.0122, 0.0072], [1, 0.0008, 0.0006]], v);
    return [0, -0.362 - v * 0.02, 0, max(0.0004, rx), max(0.0004, rz)];
  }, { tint: () => [0.66, 0.6, 0.48] });
  const bands = [0.1, 0.9].map((k) => tube(22, 6, (v) => {
    const [rx, rz] = curve(BODY, k), n = 1 + 0.07 * sin(v * PI);
    return [0.002 * sin(k * 3), -0.016 - k * 0.352 - v * 0.008, 0, rx * n, rz * n];
  }, { tint: () => [0.7, 0.47, 0.16] }));
  return [join([boat, body]), join([foot, ...bands])];
}

let made;
const twin = (m) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });
const WOOD = { hilt: [0.1, 0.039, 0.016], sheath: [1, 1, 1] };
function finish(part, ware) {
  const m = made[part][1], c = ware?.tint ?? WOOD[part];
  m.color.setRGB(...c.map((v, i) => v / WOOD[part][i]));
  m.metalness = ware?.metal ? 0.9 : 0;
}
export function keris() {
  if (!made) {
    const side = THREE.DoubleSide, steel = patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.4, side }), "pamor", { shade: 1, vertPars: "varying vec2 vPam;", vert: "vPam=uv;", fragPars: "varying vec2 vPam;" });
    const wood = patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.34, side }), "plain", { shade: 1 }), brass = patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.32, side }), "plain", { shade: 1 });
    const [cover, trim] = sheath();
    made = { metal: [metal(), steel], hilt: [join([hilt()]), twin(wood)], cup: [join(cup()), brass], sheath: [cover, twin(wood)], trim: [trim, wood] };
  }
  const mesh = (k) => {
    const o = new THREE.Mesh(...made[k]);
    o.receiveShadow = true;
    return o;
  };
  const drawn = new THREE.Group().add(mesh("metal"), mesh("hilt"), mesh("cup")), cover = new THREE.Group().add(mesh("sheath"), mesh("trim"));
  return { blade: drawn, sheath: cover, group: new THREE.Group().add(drawn, cover) };
}

const HILT = [-0.7182, 0.6893, 0.0954], WIDE = [0.6776, 0.7239, -0.1295], BELT = [-0.0295 - 0.7182 * 0.075, 0.0316 + 0.6893 * 0.075, 0.0038 + 0.0954 * 0.075];
export function palmOf(bone, palm = new THREE.Group()) {
  const f = (n) => bone[n + "_r"].position, out = f("middle_01").clone().normalize(), across = new V3().subVectors(f("index_01"), f("pinky_01")).normalize(), face = new V3().crossVectors(across, out).normalize(), up = across.clone().addScaledVector(out, -across.dot(out)).normalize().negate();
  palm.matrixAutoUpdate = false;
  palm.matrix.makeBasis(out, up, new V3().crossVectors(out, up)).setPosition(out.clone().multiplyScalar(0.082).addScaledVector(face, 0.026).addScaledVector(up, -0.045));
  bone.hand_r.add(palm);
  return palm;
}
export function wear(man) {
  const { bone } = man, k = keris(), hip = new THREE.Group(), palm = new THREE.Group(), y = new V3(...HILT).normalize(), x = new V3(...WIDE).addScaledVector(y, -new V3(...WIDE).dot(y)).normalize(), old = man.meshes.find((m) => /^keris/.test(m.name));
  hip.matrixAutoUpdate = palm.matrixAutoUpdate = false;
  hip.matrix.makeBasis(x, y, new V3().crossVectors(x, y)).setPosition(...BELT);
  bone.keris.add(hip);
  palmOf(bone, palm);
  hip.add(k.group);
  if (old) old.visible = false;
  const metal = k.blade.children[0];
  metal.visible = false;
  return { hip, palm, finish, get drawn() {
    return metal.visible;
  }, draw(on) {
    metal.visible = on;
    (on ? palm : k.group).add(k.blade);
  }, show(on) {
    hip.visible = palm.visible = on;
  }, sink(k) {
    hip.matrix.setPosition(BELT[0], BELT[1] - (1 - k) * 0.98, BELT[2]);
    hip.matrixWorldNeedsUpdate = true;
  } };
}
