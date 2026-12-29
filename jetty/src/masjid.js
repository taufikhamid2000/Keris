import * as THREE from "three";
import { air } from "./hours.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { G, patch, plant } from "./shading.js";
import { bole, coconut, plot, turf } from "./plants.js";
import { LAMPS } from "./scene.js";
import { ground as shore, inland, soil, trail } from "./land.js";
import { road } from "./map.js";
import { BUD, box, carved, dot, face, lathe, strip } from "./istana.js";
import { loadHero } from "./hero.js";
import { devout, drumming, LENGTH, prayer, still, sweeping, walking } from "./devout.js";
import { fronds, hoop } from "./shapes.js";
import { say } from "./words.js";
const { min, max, abs, sin, cos, hypot, atan2, PI } = Math, V3 = THREE.Vector3;
const CX = -51, CZ = -47, LV = 0.72, F = 0.9, H = 7.2, WALL = 4.1, SX = 8.5, BACK = -8.5, FRONT = 11.9, RUN = 1.5, STEP = 1.75, YARD = 13.5, GATE = 18, END = -14.2;
const TX = 10.4, TZ = 13.4, TH = 2.1, TI = 0.95, TOP = 9.2, LOOK = 3;
const ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}, mix = (a, b, t) => a + (b - a) * t;
const out = (x, z) => [CX + z, CZ - x], into = (x, z) => [CZ - z, x - CX];
const TIERS = [[8.9, 4.1, 3.5, 3.4, 15], [5.6, 2.3, 6.9, 3.35, 10], [3.3, 0.04, 10.15, 4.7, 11]].map(([a, b, y, h, n]) => ({ a, b, y: F + y, h, n }));
const rise = (T, r) => {
  const t = (T.a - r) / (T.a - T.b);
  return T.y + T.h * max(0, t) ** 1.12;
};
const lift = (u, t) => 0.42 * abs(u) ** 7 * (1 - t) ** 2;
const terrain = (x, z) => {
  const [a, b] = into(x, z), k = 1 - ss(0, 2.6, hypot(max(0, abs(a) - YARD), max(0, b - GATE, END - b)));
  return mix(shore(x, z) + 0.03, LV + 0.025 * sin(a * 0.9) * sin(b * 0.7), k);
};
const SPOKE = [[-1, 1], [1, 1], [1, -1], [-1, -1]], MID = (TH + TI) / 2;
const level = (x, z) => {
  if (abs(x) <= SX && z >= BACK && z <= FRONT) return F;
  if (abs(x) <= STEP && z > FRONT && z < FRONT + RUN) return F * (1 - (z - FRONT) / RUN);
  return terrain(...out(x, z)) - LV;
};

const PEOPLE = [
  { who: "awang", tone: [0.86, 0.78, 0.72], cloth: [3.2, 3.9, 4.6], at: [-3.3, -5.2], face: 0.5, pose: "read", via: [[-1.4, -3.4], [0, -4]], row: [0, -7.05], name: "Imam Yusuf", lines: ["Welcome. Come in, there is room for everyone.", "Four great posts carry the roof. They were floated down the river from the forest.", "When the beduk sounds, we stand together. You may sit and watch, if you like."] },
  { who: "beras", tone: [0.72, 0.64, 0.58], cloth: [0.75, 0.9, 0.95], at: [-4.6, 9.9], face: -PI / 2, pose: "stand", via: [[-3.4, 9.2], [0, 9.2], [0, 0]], row: [-0.42, -5.15], name: "Bilal Osman", lines: ["I look after the beduk. One buffalo gave us that skin.", "On a still evening they hear it out on the ships.", "Climb the menara, but mind your head at the top."] },
  { who: "jusuh", tone: [1.05, 0.98, 0.92], cloth: [0.55, 0.8, 0.62], at: [4.7, -1], face: PI + 0.2, pose: "read", via: [[4.7, 0.4], [1.6, 0.4], [1.4, -1.5]], row: [0.42, -5.15], name: "Haji Salim", lines: ["I come early to read. It is quieter than my house.", "The lamps burn coconut oil. I trim them myself."] },
  { who: "awang", tone: [0.8, 0.74, 0.7], cloth: [1.1, 1.9, 2.8], at: [3.5, 9.7], face: 1.35, pose: "rest", via: [[3, 8.7], [0, 8.7], [0, 0]], row: [1.26, -5.15], name: "Ismail, carpenter", lines: ["There isn’t an iron nail in this roof. Knock out the pegs and you could carry it away.", "We were just talking about the rain. It always finds the one loose palm leaf."] },
  { who: "jusuh", tone: [1.02, 0.95, 0.9], cloth: [0.6, 0.55, 0.85], at: [4.75, 9.9], face: -1.5, pose: "rest", via: [[3.6, 8.7], [0, 8.7], [0, 0]], row: [-1.26, -5.15], name: "Mahmud, trader from Pasai", lines: ["We have a mosque with a roof like this at home in Pasai.", "I trade all day. Here nobody asks me the price of anything."] },
  { who: "beras", tone: [0.78, 0.7, 0.66], cloth: [0.7, 1, 1.45], at: [-5.2, 15.4], face: 0.9, pose: "sweep", via: [[-1.2, 14.6], [0, 13.6], [0, 9], [0, 0]], row: [-0.42, -3.35], name: "Pak Deris", lines: ["The frangipani drops its flowers, and I sweep them up. Tomorrow it drops some more.", "Wash at the pool before you go in. Mind, the stones are slippery."] },
  { who: "awang", tone: [1.05, 1, 0.96], cloth: [2.3, 2.6, 2.2], at: [-3.4, 3.3], face: 2.6, pose: "rest", via: [[-1.2, 1.8], [-0.4, 0]], row: [0.42, -3.35], name: "Tok Jenal", lines: ["My father helped to raise these posts. I carried the water.", "Sit a while. The mist will still be there when you go out."] }
];

function drum() {
  let ctx, hiss, wet;
  const quiet = () => {
    try {
      return localStorage.getItem("keris-mute") === "1";
    } catch {
      return false;
    }
  };
  return (near, pan) => {
    if (!window.AudioContext || quiet() || document.hidden || near < 0.02 || navigator.userActivation?.hasBeenActive === false) return;
    if (!ctx) {
      ctx = new AudioContext();
      wet = ctx.createDynamicsCompressor();
      wet.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      hiss.getChannelData(0).forEach((_, i, a) => a[i] = Math.random() * 2 - 1);
    }
    ctx.resume();
    const t = ctx.currentTime + 0.02, side = ctx.createStereoPanner();
    side.pan.value = pan;
    side.connect(wet);
    const env = (gain, len) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain * near, t + 0.004);
      g.gain.exponentialRampToValueAtTime(1e-4, t + len);
      g.connect(side);
      return g;
    };
    for (const [a, b, len, gain] of [[104, 58, 1.7, 0.8], [167, 96, 0.8, 0.3], [262, 170, 0.3, 0.12]]) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(a, t);
      o.frequency.exponentialRampToValueAtTime(b, t + 0.16);
      o.connect(env(gain, len));
      o.start(t);
      o.stop(t + len);
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = hiss;
    f.type = "lowpass";
    f.frequency.value = 900;
    s.connect(f).connect(env(0.4, 0.07));
    s.start(t);
    s.stop(t + 0.1);
  };
}
const CAPS = [[0.62, 0.6, 0.54], [0.07, 0.065, 0.07], [0.3, 0.1, 0.07]];
function bareheaded({ meshes, mats, bone }, n) {
  const c = meshes.find((o) => o.material === mats.cloth), I = c.geometry.index.array, J = c.geometry.attributes.skinIndex, w = c.geometry.attributes.skinWeight, head = c.skeleton.bones.indexOf(bone.head), on = (v) => [0, 1, 2, 3].some((k) => J.getComponent(v, k) === head && w.getComponent(v, k) > 0.5), keep = [];
  for (let i = 0; i < I.length; i += 3) if (!on(I[i]) || !on(I[i + 1]) || !on(I[i + 2])) keep.push(I[i], I[i + 1], I[i + 2]);
  c.geometry.setIndex(keep);
  const skin = meshes.find((o) => o.material === mats.skin), P = skin.geometry.attributes.position, SJ = skin.geometry.attributes.skinIndex, top = new V3(0, -9, 0), at = new V3(), low = new V3(9, 9, 9), high = new V3(-9, -9, -9), h = skin.skeleton.bones.indexOf(bone.head);
  for (let i = 0; i < P.count; i++) if (SJ.getX(i) === h && P.getY(i) > top.y) top.fromBufferAttribute(P, i);
  for (let i = 0; i < P.count; i++) if (P.getY(i) > top.y - 0.07) {
    low.min(at.fromBufferAttribute(P, i));
    high.max(at);
  }
  const g = new THREE.LatheGeometry([[0.5, 0], [0.52, 0.03], [0.515, 0.06], [0.45, 0.086], [0.3, 0.1], [0, 0.104]].map((v) => new THREE.Vector2(...v)), 20);
  g.scale(high.x - low.x + 0.014, 1, high.z - low.z + 0.014);
  g.translate((low.x + high.x) / 2, top.y - 0.078, (low.z + high.z) / 2);
  g.applyMatrix4(skin.bindMatrix).applyMatrix4(skin.skeleton.boneInverses[h]);
  return { cap: g, color: CAPS[n % 3] };
}
const BEATS = [0, 1.5, 3, 4.5, 5.7, 6.7, 7.5, 8.15, 8.7, 9.15, 9.55, 9.9, 10.2, 11.4, 12.6];

export async function loadMasjid({ renderer, S, world, folk }) {
  const fogK = { value: 1 }, base = S.kit.mats.thatch;
  (S.fogs ??= []).push(fogK);
  const misty = (m) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      f(s);
      s.uniforms.uFogK = fogK;
    };
    return m;
  }, skin = (over, kind = "prop", o = { shade: 1 }) => misty(patch(Object.assign(base.clone(), over), kind, o));
  const [cm, cn, ca] = carved(), white = dot(255, 255, 255), flatN = dot(128, 128, 255), solid = dot(255, 255, 255);
  cm.colorSpace = white.colorSpace = THREE.SRGBColorSpace;
  const wood = { map: G.uDetD.value, normalMap: G.uDetN.value }, carve = { map: cm, normalMap: cn, roughnessMap: ca, metalnessMap: ca, aoMap: ca }, plain = { map: white, normalMap: flatN, roughnessMap: solid, metalnessMap: solid, aoMap: solid };
  const warm = [0.42, 0.18, 0.06], M = {
    roof: skin({ color: new THREE.Color(0.56, 0.46, 0.4), normalScale: new THREE.Vector2(0.6, 0.6) }, "thatch"),
    under: skin({ color: new THREE.Color(0.56, 0.46, 0.4) }, "thatch", { shade: 1, glow: [0.3, 0.12, 0.035] }),
    wood: skin({ ...wood }),
    carve: skin({ ...carve }),
    stone: skin({ ...plain, roughness: 0.95 }),
    gold: skin({ ...plain, color: new THREE.Color(1, 0.62, 0.2), metalness: 0.7, roughness: 0.4 }, "prop", { shade: 1, glow: [0.05, 0.05, 0.05] }),
    leaf: skin({ ...plain, roughness: 0.6 }, "leaf"),
    plant: misty(plant({ shade: 1 })),
    water: skin({ ...plain, color: new THREE.Color(0.02, 0.035, 0.038), metalness: 0, roughness: 0.06 }),
    hall: skin({ ...wood, roughness: 0.8 }, "prop", { shade: 1, glow: warm }),
    hallCarve: skin({ ...carve }, "prop", { shade: 1, glow: warm }),
    cloth: skin({ ...plain, normalMap: base.normalMap, roughness: 0.95 }, "prop", { shade: 1, glow: warm }),
    earth: misty(soil(patch))
  };
  const r = rng(1488), WHITE = new THREE.Color(1, 1, 1), tone = (a, b, c = [1, 0.86, 0.72]) => {
    const g = a + r() * (b - a);
    return c.map((k) => k * g);
  };
  const outer = new THREE.Group(), root = new THREE.Group(), land = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group(), see = [];
  body.position.set(CX, LV, CZ);
  body.rotation.y = PI / 2;
  body.add(inner);
  root.add(land, body);
  outer.add(root);
  outer.visible = false;
  const many = (to, gb, mat, list = [new THREE.Matrix4()]) => {
    const o = new THREE.InstancedMesh(gb.isBufferGeometry ? gb : gb.build(), mat, list.length);
    list.forEach((e, i) => {
      o.setMatrixAt(i, e.m ?? e);
      o.setColorAt(i, e.c ?? WHITE);
    });
    o.computeBoundingSphere();
    to.add(o);
    return o;
  };
  const A = { roof: new GB(), wood: new GB(), carve: new GB(), gold: new GB(), stone: new GB(), water: new GB() }, C = { hall: new GB(), hallCarve: new GB(), gold: new GB(), cloth: new GB(), under: new GB() };
  const DARK = [0.5, 0.4, 0.33], POST = [0.66, 0.5, 0.4], CARVE = [1, 0.86, 0.66], HW = [0.72, 0.52, 0.38], ONE = [1, 1, 1];
  const beam = (gb, a, b, w, h, tint) => {
    const p = new V3(...a), d = new V3(...b).sub(p), l = d.length(), g = new THREE.BoxGeometry(w, h, l), U = g.attributes.uv, N = g.attributes.normal;
    for (let i = 0; i < U.count; i++) abs(N.getX(i)) > 0.5 ? U.setXY(i, U.getY(i) * h / 1.5, U.getX(i) * l / 1.5) : U.setXY(i, U.getX(i) * w / 1.5, U.getY(i) * l / 1.5);
    const m = new THREE.Matrix4().lookAt(d, new V3(), new V3(0, 1, 0));
    gb.add(g, m.setPosition(p.addScaledVector(d, 0.5)), { tint });
  };
  const wallBox = (x0, z0, x1, z1, thick, y0, y1) => {
    const [ax, az] = out(x0, z0), [bx, bz] = out(x1, z1);
    world.boxes.push({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: hypot(bx - ax, bz - az) / 2, hz: thick / 2, a: atan2(az - bz, bx - ax), y0: LV + y0, y1: LV + y1 });
  };
  const post = (x, z, a, y0, y1) => {
    const [wx, wz] = out(x, z);
    world.circles.push({ x: wx, z: wz, r: a, y0: LV + y0, y1: LV + y1 });
  };
  const pad = (x0, x1, z0, z1, y, h) => world.floors.push({ x0: CX + z0, x1: CX + z1, z0: CZ - x1, z1: CZ - x0, y: LV + y, ...h && { at: (x, z) => LV + h(...into(x, z)) } });

  const courses = (gb, P, n, nu, lip = 0.1, flip = 1) => {
    for (let c = 0; c < n; c++) {
      const t0 = max(0, c / n - 0.014), t1 = (c + 1) / n, at = gb.p.length / 3, g = 0.62 + 0.38 * r();
      for (let k = 0; k <= nu; k++) {
        const u = k / nu * 2 - 1, p = P(u, t0), q = P(u, t1), side = new V3(...P(u + 0.01, t0)).sub(new V3(...p)), up = new V3(...q).sub(new V3(...p)), l = up.length(), N = side.cross(up).normalize().multiplyScalar(flip), f = g * (0.85 + 0.3 * r()), w = hypot(p[0] - P(0, t0)[0], p[2] - P(0, t0)[2]) * (u < 0 ? -1 : 1) * 0.36;
        for (const [v, y] of [[p, lip - 0.15], [p, lip], [q, 0]]) {
          gb.p.push(v[0], v[1] + (flip > 0 ? y : -0.03), v[2]);
          gb.n.push(N.x, N.y, N.z);
          gb.u.push(w, (v === q ? t1 : t0) * n * l * 0.36);
          gb.c.push(f, f * 0.93, f * 0.86);
        }
        if (!k) continue;
        for (const e of [at + k * 3, at + k * 3 + 1]) flip > 0 ? gb.i.push(e - 3, e, e + 1, e - 3, e + 1, e - 2) : gb.i.push(e - 3, e + 1, e, e - 3, e - 2, e + 1);
      }
    }
  };
  const spin = (k, x, z, cx = 0, cz = 0) => [[cx + x, cz + z], [cx + z, cz - x], [cx - x, cz - z], [cx - z, cz + x]][k];
  const cover = (x0, x1, z0, z1, h, closed) => world.roofs.push({ x0: CX + z0, x1: CX + z1, z0: CZ - x1, z1: CZ - x0, h: (x, z) => LV + h(...into(x, z)) + 0.06, closed });
  const hip = (T, { cx = 0, cz = 0, k = 1, trim = 0.34, nu = 20, inside = false, closed = true } = {}) => {
    cover(cx - T.a, cx + T.a, cz - T.a, cz + T.a, (x, z) => {
      const p = abs(x - cx), q = abs(z - cz), e = max(p, q);
      return e > T.a + 1e-6 || e < T.b - 0.3 ? -Infinity : rise(T, e) + lift(e ? min(p, q) / e : 0, min(1, (T.a - e) / (T.a - T.b))) * k;
    }, closed);
    const P = (s) => (u, t) => {
      const e = mix(T.a, T.b, t), [x, z] = spin(s, u * e, e, cx, cz);
      return [x, rise(T, e) + lift(u, t) * k, z];
    };
    for (let s = 0; s < 4; s++) {
      const f = P(s);
      courses(A.roof, f, T.n, nu);
      if (inside) courses(C.under, f, 1, 6, 0, -1);
      const a = Array.from({ length: 7 }, (_, i) => f(1, i / 6));
      for (let i = 1; i < 7; i++) beam(A.wood, [a[i - 1][0], a[i - 1][1] + 0.1, a[i - 1][2]], [a[i][0], a[i][1] + 0.1, a[i][2]], 0.2 * k, 0.16 * k, [0.42, 0.34, 0.29]);
      const c = f(1, 0), dx = Math.sign(c[0] - cx), dz = Math.sign(c[2] - cz);
      let last = [c[0], c[1] + 0.06, c[2]];
      for (const [o, y] of [[0.22, 0.12], [0.4, 0.34], [0.46, 0.62], [0.36, 0.84], [0.22, 0.86]]) {
        const p = [c[0] + dx * o * k * 0.8, c[1] + y * k, c[2] + dz * o * k * 0.8];
        beam(A.carve, last, p, 0.13 * k, 0.15 * k, CARVE);
        last = p;
      }
      strip(A.carve, 14, (t) => {
        const p = f(t * 2 - 1, 0);
        return [p[0], p[2]];
      }, (x, z) => T.y + 0.06 + 0.42 * k * (min(abs(x - cx), abs(z - cz)) / T.a) ** 7 - trim, (x, z) => T.y + 0.1 + 0.42 * k * (min(abs(x - cx), abs(z - cz)) / T.a) ** 7, [1.4, 1.12, 0.76], trim * 2.1, T.y - trim);
    }
  };
  const crown = (x, y, z, k) => {
    lathe(A.stone, x, y, z, k, [[0, 0], [0.42, 0], [0.5, 0.1], [0.34, 0.22], [0.3, 0.3], [0.46, 0.46], [0.5, 0.62], [0.36, 0.8], [0.18, 0.92], [0.24, 1.02], [0.2, 1.14], [0.07, 1.4], [0.03, 1.9], [0, 1.95]], [0.46, 0.2, 0.12], 16);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, c = cos(a), s = sin(a), e = 0.16, p = (d, h, w) => [x + k * (c * d - s * w), y + k * h, z + k * (s * d + c * w)];
      face(A.carve, [p(0.36, 0.2, -e), p(0.36, 0.2, e), p(0.62, 0.52, e * 0.9), p(0.78, 0.86, 0), p(0.62, 0.52, -e * 0.9)], [[0.3, 0.1], [0.7, 0.1], [0.75, 0.5], [0.5, 0.95], [0.25, 0.5]], [1.7, 1.25, 0.8]);
    }
  };

  TIERS.forEach((T, i) => {
    hip(T, { k: 1 - i * 0.12, inside: true, nu: 26 - i * 6 });
    if (i) {
      const U = TIERS[i - 1], e = U.b + 0.16, lo = rise(U, e) - 0.15, hi = rise(T, e) - 0.05, n = 5 - i;
      for (let s = 0; s < 4; s++) {
        const at = (t) => spin(s, mix(-e, e, t), e);
        strip(C.hallCarve, n * 2, at, () => lo + 0.25, () => hi - 0.16, CARVE, hi - lo - 0.4, lo + 0.25);
        for (const y of [lo + 0.15, hi - 0.1]) beam(C.hall, [at(0)[0], y, at(0)[1]], [at(1)[0], y, at(1)[1]], 0.2, 0.22, HW);
        for (let k = 0; k <= n; k++) {
          const [x, z] = at(k / n);
          box(C.hall, x, (lo + hi) / 2, z, 0.16, hi - lo, 0.16, HW);
        }
      }
    }
    for (let s = 0; s < 4; s++) for (let x = -Math.floor(T.a / 1.05) * 1.05 + 0.525; x < T.a - 0.3; x += 1.05) {
      const a = T.a - 0.12, b = max(T.b, abs(x) + 0.1);
      if (a - b < 0.4) continue;
      const m = (a + b) / 2, P = (e) => {
        const [px, pz] = spin(s, x, e);
        return [px, rise(T, e) - 0.14, pz];
      };
      beam(C.hall, P(a), P(m), 0.1, 0.15, HW);
      beam(C.hall, P(m), P(b), 0.1, 0.15, HW);
    }
  });
  const peak = TIERS[2].y + TIERS[2].h;
  crown(0, peak - 0.22, 0, 1.15);
  const lean = (x, z) => F + mix(3.42, 2.1, (z - 7.9) / 4.8);
  cover(-8.3, 8.3, 7.9, 12.7, lean, true);
  courses(A.roof, (u, t) => [u * 8.3, mix(lean(0, 12.7), lean(0, 7.9), t), mix(12.7, 7.9, t)], 9, 22);
  strip(A.carve, 20, (t) => [mix(-8.3, 8.3, t), 12.72], () => lean(0, 12.7) - 0.26, () => lean(0, 12.7) + 0.1, [1.4, 1.12, 0.76], 0.72, lean(0, 12.7) - 0.26);
  for (const s of [-1, 1]) face(A.wood, [[s * 8.2, F + 2.02, 12.66], [s * 8.2, F + 3.4, 7.9], [s * 8.2, F + 3.2, 7.9], [s * 8.2, F + 1.84, 12.66]], [[0, 0], [0, 3], [0.15, 3], [0.15, 0]], DARK);
  for (let x = -7.8; x < 8; x += 1.04) beam(C.hall, [x, lean(x, 12.5) - 0.1, 12.5], [x, lean(x, 8) - 0.1, 8], 0.09, 0.13, HW);

  const bay = H * 2 / 5, W = { wood: new GB(), carve: new GB() }, D = { wood: new GB(), carve: new GB() }, e = bay / 2;
  const planks = (gb, x0, x1, y0, y1) => {
    const n = max(1, Math.round((x1 - x0) / 0.36)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) box(gb, x0 + w * (i + 0.5), (y0 + y1) / 2, i % 2 * 0.02, w, y1 - y0, 0.08, tone(0.7, 1.05, [1, 0.78, 0.6]));
  };
  const panel = (gb, y, w, h, s, z = 0.07) => {
    for (const k of [-1, 1]) face(gb, [[-w / 2, y - h / 2, k * z], [w / 2, y - h / 2, k * z], [w / 2, y + h / 2, k * z], [-w / 2, y + h / 2, k * z]], [[0.5 - w / s / 2, 0], [0.5 + w / s / 2, 0], [0.5 + w / s / 2, h / s], [0.5 - w / s / 2, h / s]], CARVE);
  };
  planks(W.wood, -e, e, 0, 0.72);
  planks(W.wood, -e, -0.95, 0.72, 2.5);
  planks(W.wood, 0.95, e, 0.72, 2.5);
  planks(W.wood, -e, e, 2.5, WALL);
  for (const y of [0.72, 2.5]) box(W.wood, 0, y, 0, 2.16, 0.12, 0.24, POST);
  for (const x of [-0.98, 0.98]) box(W.wood, x, 1.6, 0, 0.12, 1.8, 0.2, POST);
  for (let i = 0; i < 7; i++) lathe(W.wood, -0.75 + i * 0.25, 0.78, 0, 1, [[0.035, 0], [0.035, 0.4], [0.055, 0.5], [0.03, 0.6], [0.05, 0.84], [0.03, 1.08], [0.055, 1.18], [0.035, 1.28], [0.035, 1.68]], [0.9, 0.7, 0.52], 6);
  panel(W.carve, 3.02, 2.3, 0.72, 0.72);
  panel(W.carve, 0.38, 2.3, 0.46, 0.92);
  planks(D.wood, -e, -0.95, 0, 2.7);
  planks(D.wood, 0.95, e, 0, 2.7);
  planks(D.wood, -e, e, 2.7, WALL);
  for (const x of [-0.95, 0.95]) box(D.wood, x, 1.35, 0, 0.18, 2.7, 0.32, POST);
  box(D.wood, 0, 2.7, 0, 2.3, 0.2, 0.34, POST);
  panel(D.carve, 3.2, 2.3, 0.72, 0.72, 0.09);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(D.wood, s * (1.02 + i * 0.005), 1.3, 0.24 + i * 0.21, 0.05, 2.5, 0.2, tone(0.8, 1.05, [1, 0.76, 0.56]));
    for (const y of [0.4, 2.1]) box(D.wood, s * 1.07, y, 0.55, 0.05, 0.1, 0.84, POST);
  }
  const windows = [], doors = [];
  for (let i = -2; i <= 2; i++) {
    (abs(i) < 2 ? doors : windows).push(mat4([i * bay, F, H]));
    if (i) windows.push(mat4([i * bay, F, -H], PI));
    for (const s of [-1, 1]) (i ? windows : doors).push(mat4([s * H, F, i * bay], s * PI / 2));
  }
  for (const [g, list] of [[W, windows], [D, doors]]) {
    many(body, g.wood, M.hall, list);
    many(body, g.carve, M.hallCarve, list);
  }
  for (let s = 0; s < 4; s++) {
    const a = spin(s, -H - 0.2, H), b = spin(s, H + 0.2, H);
    beam(A.wood, [a[0], F + WALL + 0.08, a[1]], [b[0], F + WALL + 0.08, b[1]], 0.26, 0.24, DARK);
    strip(A.wood, 6, (t) => spin(s, mix(-H, H, t), H), () => F + WALL, () => rise(TIERS[0], H) - 0.05, POST);
    for (let i = 0; i < 6; i++) {
      const [x, z] = spin(s, (i - 2.5) * bay, H);
      if (i < 5) box(A.wood, x, F + WALL / 2, z, 0.26, WALL, 0.26, POST);
    }
    const o = s % 2 ? -1 : 1, [px, pz] = spin(s, 0, H);
    if (s === 2) {
      for (const k of [-1, 1]) wallBox(k * 0.85, -H, k * H, -H, 0.24, F - 0.4, F + 4.4);
      continue;
    }
    let from = -H;
    for (const c of [...s ? [0] : [-bay, 0, bay], null]) {
      const to = c === null ? H : c - 0.98;
      s ? wallBox(px, from, px, to, 0.24, F - 0.4, F + 4.4) : wallBox(from, H, to, H, 0.24, F - 0.4, F + 4.4);
      from = to + 1.96;
      if (c === null) continue;
      s ? wallBox(px, to, px, from, 0.24, F + 2.6, F + 4.4) : wallBox(to, H, from, H, 0.24, F + 2.6, F + 4.4);
      for (const k of [-1, 1]) s ? wallBox(px, k * 1.05, px + Math.sign(px), k * 1.05, 0.1, F, F + 2.6) : wallBox(c + k * 1.05, H, c + k * 1.05, H + 1, 0.1, F, F + 2.6);
    }
  }

  const slab = (x0, x1, z0, z1, y0, y1, w = 0.62) => {
    const rows = max(1, Math.round((y1 - y0) / 0.24)), h = (y1 - y0) / rows, run = (ax, az, bx, bz) => {
      const l = hypot(bx - ax, bz - az), n = max(1, Math.round(l / w));
      for (let j = 0; j < rows; j++) for (let i = 0; i < n + j % 2; i++) {
        const a = max(0, (i - j % 2 * 0.5) / n), b = min(1, (i + 1 - j % 2 * 0.5) / n), m = (a + b) / 2, d = 0.3 + r() * 0.02;
        box(A.stone, mix(ax, bx, m), y0 + (j + 0.5) * h, mix(az, bz, m), abs(bx - ax) > 0.01 ? l * (b - a) - 0.02 : d, h - 0.02, abs(bz - az) > 0.01 ? l * (b - a) - 0.02 : d, tone(0.2, 0.42, [1, 0.56, 0.36]));
      }
    };
    run(x0, z1 - 0.15, x1, z1 - 0.15);
    if (z1 - z0 < 0.6) return;
    run(x0, z0 + 0.15, x1, z0 + 0.15);
    run(x0 + 0.15, z0, x0 + 0.15, z1);
    run(x1 - 0.15, z0, x1 - 0.15, z1);
  };
  slab(-SX, SX, BACK, FRONT, -0.25, F - 0.1);
  box(A.stone, 0, F - 0.06, (BACK + FRONT) / 2, SX * 2 + 0.14, 0.1, FRONT - BACK + 0.14, [0.4, 0.33, 0.27]);
  for (let i = 0; i < 5; i++) {
    const y = F - i * 0.18, z = FRONT + 0.05 + (i + 0.5) * RUN / 5;
    slab(-STEP, STEP, z - 0.17, z + 0.17, -0.2, y - 0.06);
    box(A.stone, 0, y - 0.03, z, STEP * 2 + 0.08, 0.07, 0.38, [0.42, 0.35, 0.29]);
  }
  for (const s of [-1, 1]) {
    slab(s * (STEP + 0.2) - 0.18, s * (STEP + 0.2) + 0.18, FRONT, FRONT + 1.5, -0.25, F + 0.16, 0.5);
    box(A.stone, s * (STEP + 0.2), F + 0.2, FRONT + 0.74, 0.44, 0.08, 1.6, [0.4, 0.33, 0.27]);
    lathe(A.stone, s * (STEP + 0.2), F + 0.7 - F / 2, FRONT + 1.2, 0.5, [[0, 0], [0.26, 0], [0.3, 0.12], [0.16, 0.3], [0.24, 0.46], [0.12, 0.66], [0, 0.8]], [0.42, 0.34, 0.28], 12);
    wallBox(s * (STEP + 0.2), FRONT - 0.05, s * (STEP + 0.2), FRONT + RUN, 0.36, -1, F + 0.25);
  }
  wallBox(-SX, (BACK + FRONT) / 2 - 0.13, SX, (BACK + FRONT) / 2 - 0.13, FRONT - BACK - 0.26, -1, F);
  pad(-SX, SX, BACK, FRONT, F);
  pad(-STEP, STEP, FRONT, FRONT + RUN, F, (x, z) => F * (1 - (z - FRONT) / RUN));
  const boards = new GB(), floorOf = (x0, x1, z0, z1, y, w, gb = boards) => {
    const n = Math.round((x1 - x0) / w), q = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + q * i + 0.012, b = x0 + q * (i + 1) - 0.012, k = r(), v = r();
      face(gb, [[a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]], [[k, v], [k + 0.24, v], [k + 0.24, v + (z1 - z0) / 1.6], [k, v + (z1 - z0) / 1.6]], tone(0.66, 1.02, [1, 0.8, 0.62]));
    }
  };
  floorOf(-H, H, -H, H, F + 0.005, 0.36);
  floorOf(-H - 0.1, H + 0.1, H, 11.6, F + 0.005, 0.36);
  many(body, boards, skin({ ...wood, roughness: 0.6 }, "prop", { shade: 1, glow: [0.13, 0.055, 0.016] }));

  const column = (seg, prof, ring) => {
    const gb = new GB(), g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), seg), U = g.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 1.2, g.attributes.position.getY(i) * ring);
    gb.add(g, new THREE.Matrix4());
    return gb;
  };
  const stand = (x, z, y0, y1, a, c = [0.78, 0.54, 0.4]) => ({ m: mat4([x, y0, z], r() * 6, [a, y1 - y0, a]), c: new THREE.Color(...c) });
  const PROF = [[1.5, 0], [1.5, 0.014], [1.16, 0.03], [1, 0.05], [1, 0.4], [0.92, 1]], great = [], ring = [], rows = [];
  for (const x of [-2.5, 2.5]) for (const z of [-2.5, 2.5]) {
    great.push(stand(x, z, F, rise(TIERS[1], 2.5) + 0.7, 0.32));
    post(x, z, 0.34, F - 0.1, F + 5);
  }
  for (const [x, z] of [[4.3, 4.3], [4.3, 2.5], [2.5, 4.3]]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    ring.push(stand(a * x, b * z, F, rise(TIERS[0], 4.3) - 0.1, 0.2));
    post(a * x, b * z, 0.22, F - 0.1, F + 5);
  }
  many(inner, column(14, PROF, 6), M.hall, great);
  many(inner, column(10, PROF, 4), M.hall, ring);
  const sleeve = new GB();
  sleeve.add(new THREE.CylinderGeometry(0.335, 0.335, 0.6, 14, 1, true), mat4([0, 2.75, 0]), { tint: CARVE });
  const bands = new GB();
  for (const y of [0.52, 2.4, 3.1]) bands.add(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14, 1, true), mat4([0, y, 0]));
  const feet = great.map(({ m }) => mat4([m.elements[12], F, m.elements[14]]));
  many(inner, sleeve, M.hallCarve, feet);
  many(inner, bands, M.gold, feet);
  for (const [q, y, w] of [[4.3, rise(TIERS[0], 4.3) - 0.2, 0.26], [2.5, F + 5.4, 0.24], [2.5, F + 9.1, 0.26]]) for (let s = 0; s < 4; s++) {
    const a = spin(s, -q - 0.4, q), b = spin(s, q + 0.4, q);
    beam(C.hall, [a[0], y, a[1]], [b[0], y, b[1]], w, w + 0.06, HW);
    if (q > 4) strip(C.hallCarve, 8, (t) => spin(s, mix(-q, q, t), q), () => y - 0.62, () => y - 0.14, CARVE, 1, y - 0.62);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    beam(C.hall, [s * 2.5, F + 5.4, t * 2.5], [s * 4.4, F + 5.4, t * 2.5], 0.2, 0.24, HW);
    beam(C.hall, [s * 2.5, F + 5.4, t * 2.5], [s * 2.5, F + 5.4, t * 4.4], 0.2, 0.24, HW);
    beam(C.hall, [s * 4.3, F + 3.9, t * 4.3], [s * 7.1, F + 3.9, t * 4.3], 0.18, 0.22, HW);
    beam(C.hall, [s * 4.3, F + 3.9, t * 4.3], [s * 4.3, F + 3.9, t * 7.1], 0.18, 0.22, HW);
  }

  const outside = [];
  for (const x of [1.9, 4.5, 7.05]) for (const s of [-1, 1]) {
    outside.push(stand(s * x, 11.4, F, lean(0, 11.4) - 0.1, 0.14));
    post(s * x, 11.4, 0.16, F - 0.1, F + 2.4);
  }
  many(body, column(10, PROF, 3), M.wood, outside);
  beam(A.wood, [-7.5, lean(0, 11.4) - 0.16, 11.4], [7.5, lean(0, 11.4) - 0.16, 11.4], 0.2, 0.22, DARK);
  strip(A.carve, 14, (t) => [mix(-7.05, 7.05, t), 11.4], () => lean(0, 11.4) - 0.62, () => lean(0, 11.4) - 0.26, CARVE, 0.75, lean(0, 11.4) - 0.62);
  const railing = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.2);
    for (const [y, h] of [[0.74, 0.09], [0.12, 0.07]]) beam(A.wood, [x0, F + y, z0], [x1, F + y, z1], 0.1, h, POST);
    for (let i = 1; i < n; i++) box(A.wood, mix(x0, x1, i / n), F + 0.43, mix(z0, z1, i / n), 0.045, 0.58, 0.045, [0.85, 0.66, 0.5]);
    wallBox(x0, z0, x1, z1, 0.12, F - 0.3, F + 0.8);
  };
  for (const s of [-1, 1]) {
    railing(s * 1.9, 11.4, s * 7.05, 11.4);
    railing(s * 7.05, 11.4, s * 7.05, 8.4);
  }

  const N = -H - 1.75, cloth = (x, y, z, w, d, tint, ry = 0) => box(C.cloth, x, y, z, w, 0.024, d, tint, ry);
  slab(-1.15, 1.15, N - 0.1, -SX + 0.4, -0.25, F - 0.1);
  floorOf(-0.95, 0.95, N, -H, F + 0.005, 0.32, C.hall);
  pad(-0.9, 0.9, N, BACK + 0.05, F);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) box(C.hall, s * 0.97, F + 1.65, -H - 0.18 - i * 0.35, 0.08, 3.3, 0.345, tone(0.75, 1, [1, 0.76, 0.58]));
    wallBox(s * 0.97, -H, s * 0.97, N, 0.12, F - 1, F + 3.3);
    lathe(C.gold, s * 1.02, F, -H + 0.24, 1, [[0, 0], [0.13, 0], [0.13, 0.08], [0.07, 0.16], [0.06, 1], [0.09, 1.08], [0.06, 1.16], [0.06, 2.1], [0.12, 2.24], [0, 2.26]], ONE, 12);
    strip(C.hallCarve, 1, (t) => [s * mix(1.16, 1.5, t), -H + 0.13], () => F + 0.1, () => F + 3.2, CARVE, 1.1, F);
    box(C.gold, s * 1.53, F + 1.65, -H + 0.13, 0.04, 3.2, 0.05, ONE);
  }
  wallBox(-0.97, N, 0.97, N, 0.12, F - 1, F + 3.3);
  for (let i = 0; i < 6; i++) box(C.hall, -0.81 + i * 0.324, F + 1.65, N, 0.32, 3.3, 0.08, tone(0.75, 1, [1, 0.76, 0.58]));
  strip(C.hallCarve, 1, (t) => [mix(-0.74, 0.74, t), N + 0.06], () => F + 0.5, () => F + 2.6, [1.2, 0.95, 0.66], 1.48, F + 0.5);
  const arch = (x) => 2.5 - 0.62 * (1 - Math.sqrt(max(0, 1 - (x / 0.93) ** 2)));
  for (let i = 0; i < 16; i++) {
    const a = mix(-0.93, 0.93, i / 16), b = mix(-0.93, 0.93, (i + 1) / 16), z = -H + 0.15;
    face(C.hallCarve, [[a, F + arch(a), z], [b, F + arch(b), z], [b, F + 3.3, z], [a, F + 3.3, z]], [[a / 1.4 + 0.5, 0.3 + arch(a) / 3], [b / 1.4 + 0.5, 0.3 + arch(b) / 3], [b / 1.4 + 0.5, 1.5], [a / 1.4 + 0.5, 1.5]], [1.25, 1, 0.7]);
    beam(C.gold, [a, F + arch(a), z + 0.02], [b, F + arch(b), z + 0.02], 0.06, 0.05, ONE);
  }
  for (const s of [-1, 1]) for (const x of [1.05, 1.28]) box(C.hall, s * (x + 0.05), F + WALL / 2, -H, 0.23, WALL, 0.08, tone(0.8, 1, [1, 0.78, 0.6]));
  for (let i = 0; i < 6; i++) box(C.hall, -0.81 + i * 0.324, F + 3.7, -H, 0.32, 0.84, 0.08, tone(0.8, 1, [1, 0.78, 0.6]));
  box(C.hall, 0, F - 0.004, 2.1, H * 2, 0.01, H * 2 + 4.6, [0.16, 0.12, 0.1]);
  box(C.gold, 0, F + 3.32, -H + 0.16, 3.1, 0.07, 0.08, ONE);
  strip(C.hallCarve, 3, (t) => [mix(-1.5, 1.5, t), -H + 0.15], () => F + 3.36, () => F + 3.95, CARVE, 0.6, F + 3.36);
  box(C.hall, 0, F + 3.34, -H - 0.88, 2, 0.08, 1.8, HW);
  hip({ a: 1.32, b: 0.05, y: F + 2.95, h: 1.5, n: 6 }, { cz: -H - 1.5, k: 0.4, trim: 0.2, nu: 6 });

  const MX = 3.35;
  for (let i = 0; i < 4; i++) box(C.hall, MX, F + 0.13 * (i + 1), -5.05 - i * 0.3, 0.86, 0.26 * (i + 1), 0.3, tone(0.8, 1, [1, 0.74, 0.54]));
  box(C.hall, MX, F + 0.65, -6.62, 0.98, 1.3, 0.96, HW);
  for (const s of [-1, 1]) {
    const x = MX + s * 0.47;
    face(C.hallCarve, [[x, F + 0.02, -4.95], [x, F + 0.02, -6.15], [x, F + 1.85, -6.15], [x, F + 0.72, -4.95]], [[0, 0], [1, 0], [1, 1.5], [0, 0.6]], CARVE);
    face(C.hallCarve, [[x + s * 0.03, F + 0.05, -6.15], [x + s * 0.03, F + 0.05, -7.08], [x + s * 0.03, F + 1.28, -7.08], [x + s * 0.03, F + 1.28, -6.15]], [[0, 0], [0.75, 0], [0.75, 1], [0, 1]], [1.2, 1, 0.75]);
    beam(C.gold, [x, F + 0.76, -4.92], [x, F + 1.9, -6.15], 0.07, 0.06, ONE);
    for (const z of [-6.17, -7.05]) {
      box(C.hall, x, F + 2, z, 0.08, 1.5, 0.08, HW);
      lathe(C.gold, x, F + 2.98, z, 0.24, BUD, ONE, 8);
    }
    lathe(C.gold, x, F + 0.7, -4.95, 0.3, BUD, ONE, 8);
  }
  for (let s = 0; s < 4; s++) {
    const a = spin(s, -0.62, 0.62, MX, -6.61), b = spin(s, 0.62, 0.62, MX, -6.61), c = [MX, F + 3.75, -6.61];
    face(C.hallCarve, [[a[0], F + 2.75, a[1]], [b[0], F + 2.75, b[1]], c], [[0, 0], [1, 0], [0.5, 1]], CARVE);
    face(C.hallCarve, [[a[0], F + 2.6, a[1]], [b[0], F + 2.6, b[1]], [b[0], F + 2.77, b[1]], [a[0], F + 2.77, a[1]]], [[0, 0.66], [1.5, 0.66], [1.5, 0.98], [0, 0.98]], [1.5, 1.2, 0.8]);
  }
  lathe(C.gold, MX, F + 3.68, -6.61, 0.42, BUD, ONE, 8);
  cloth(MX, F + 1.32, -6.6, 0.8, 0.7, [0.1, 0.2, 0.12]);
  for (let i = 0; i < 4; i++) wallBox(MX - 0.43, -5.05 - i * 0.3, MX + 0.43, -5.05 - i * 0.3, 0.3, F - 0.1, F + 0.26 * (i + 1));
  wallBox(MX - 0.49, -6.62, MX + 0.49, -6.62, 0.96, F - 0.1, F + 1.3);
  for (const s of [-1, 1]) for (const [a, b, y] of [[-4.95, -5.55, 1.2], [-5.55, -6.15, 1.8], [-6.15, -7.08, 1.3]]) wallBox(MX + s * 0.47, a, MX + s * 0.47, b, 0.08, F - 0.1, F + y);
  for (const s of [-1, 1]) for (const z of [-6.17, -7.05]) post(MX + s * 0.47, z, 0.05, F + 1.2, F + 2.75);
  wallBox(MX - 0.6, -6.61, MX + 0.6, -6.61, 1.2, F + 2.6, F + 3.2);

  const TINTS = [[0.4, 0.29, 0.14], [0.34, 0.25, 0.13]];
  for (const [k, z] of [-4.75, -2.95, -1.15, 0.65, 2.45].entries()) for (const [x, w] of k === 0 ? [[-0.85, 6.2]] : [[0, 9.6]]) {
    cloth(x, F + 0.02, z, w, 1.62, TINTS[k % 2]);
    for (const s of [-1, 1]) cloth(x, F + 0.026, z + s * 0.68, w - 0.1, 0.09, [0.3, 0.07, 0.04]);
    for (let i = 0; i < Math.round(w / 1.05); i++) cloth(x - w / 2 + 0.55 + i * (w - 1.1) / (Math.round(w / 1.05) - 1), F + 0.027, z, 0.05, 1.1, [0.22, 0.17, 0.09]);
  }
  cloth(0, F + 0.03, -7.5, 1.1, 1.9, [0.1, 0.17, 0.11]);
  cloth(0, F + 0.036, -7.5, 0.86, 1.6, [0.3, 0.08, 0.045]);
  cloth(4.1, F + 0.02, 9.8, 2.8, 1.7, TINTS[0]);
  for (const s of [-1, 1]) cloth(4.1, F + 0.026, 9.8 + s * 0.72, 2.7, 0.08, [0.09, 0.14, 0.2]);

  const rehal = (x, z, a, open = true) => {
    const m = mat4([x, F + 0.03, z], a), at = (p) => new V3(...p).applyMatrix4(m).toArray();
    for (const s of [-1, 1]) {
      beam(C.hall, at([s * -0.1, 0.02, 0]), at([s * 0.17, 0.3, 0]), 0.26, 0.025, [1.1, 0.78, 0.5]);
      if (!open) continue;
      const g = new THREE.BoxGeometry(0.2, 0.022, 0.27);
      C.cloth.add(g, m.clone().multiply(mat4([s * 0.095, 0.29, 0], 0, 1, 0, s * 0.62)), { tint: [0.95, 0.86, 0.66] });
      C.cloth.add(new THREE.BoxGeometry(0.215, 0.012, 0.29), m.clone().multiply(mat4([s * 0.103, 0.272, 0], 0, 1, 0, s * 0.62)), { tint: [0.2, 0.05, 0.03] });
    }
    const [wx, wz] = out(x, z);
    world.circles.push({ x: wx, z: wz, r: 0.18, y0: LV + F - 0.1, y1: LV + F + 0.35 });
  };
  for (const { at: [x, z], face: a, pose } of PEOPLE) if (pose === "read") rehal(x + sin(a) * 0.62, z + cos(a) * 0.62, a);
  for (const [x, z, a] of [[-5.6, 1.2, 0.4], [5.7, 3.4, -0.3]]) rehal(x, z, a);
  for (const x of [-1, 1]) box(C.hall, -5.4 + x * 0.75, F + 0.5, -6.75, 0.06, 1, 0.5, HW);
  for (const y of [0.3, 0.98]) box(C.hall, -5.4, F + y, -6.75, 1.56, 0.05, 0.52, HW);
  for (let i = 0; i < 9; i++) box(C.cloth, -6 + i * 0.15, F + 1.04 + i % 3 * 0.02, -6.75, 0.13, 0.08 + i % 3 * 0.04, 0.3, [[0.24, 0.06, 0.04], [0.08, 0.13, 0.09], [0.2, 0.13, 0.06]][i % 3]);
  wallBox(-6.2, -6.8, -4.6, -6.8, 0.56, F - 0.1, F + 1.1);

  const BX = -6.05, BZ = 9.9, BY = F + 1.22;
  {
    const hull = new THREE.LatheGeometry([[0.4, -0.72], [0.47, -0.4], [0.5, 0], [0.47, 0.4], [0.4, 0.72]].map((p) => new THREE.Vector2(...p)), 20), m = mat4([BX, BY, BZ], 0, 1, 0, PI / 2);
    const U = hull.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 2, U.getY(i));
    A.wood.add(hull, m, { tint: [0.95, 0.6, 0.4] });
    for (const s of [-1, 1]) {
      A.stone.add(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 20), mat4([BX + s * 0.73, BY, BZ], 0, 1, 0, PI / 2), { tint: [1.1, 0.86, 0.58] });
      A.stone.add(new THREE.TorusGeometry(0.41, 0.03, 6, 20), mat4([BX + s * 0.7, BY, BZ], PI / 2), { tint: [0.5, 0.36, 0.22] });
      for (let i = 0; i < 12; i++) {
        const a = i * PI / 6;
        lathe(A.wood, BX + s * 0.6, BY + sin(a) * 0.44 - 0.03, BZ + cos(a) * 0.44, 0.045, [[0, 0], [1, 0.4], [0, 1.4]], [1.2, 0.9, 0.6], 5);
      }
      beam(A.wood, [BX + s * 0.42, BY + 0.42, BZ], [BX + s * 0.42, F + 2.3, BZ], 0.045, 0.045, [0.7, 0.55, 0.36]);
      for (const z of [-0.62, 0.62]) box(A.wood, BX + s * 0.55, F + 1.15, BZ + z, 0.12, 2.3, 0.12, POST);
      beam(A.wood, [BX + s * 0.55, F + 2.28, BZ - 0.75], [BX + s * 0.55, F + 2.28, BZ + 0.75], 0.13, 0.14, POST);
    }
    beam(A.wood, [BX - 0.75, F + 2.36, BZ], [BX + 0.75, F + 2.36, BZ], 0.12, 0.14, POST);
    wallBox(BX - 0.78, BZ, BX + 0.78, BZ, 1.36, F - 0.1, F + 2.6);
  }

  const KX = -10.6;
  slab(KX - 1.5, KX + 1.5, 4.9, 9.3, -0.2, 0.52);
  for (const s of [-1, 1]) {
    box(A.stone, KX + s * 1.34, 0.55, 7.1, 0.4, 0.08, 4.5, [0.46, 0.4, 0.34]);
    box(A.stone, KX, 0.55, 7.1 + s * 2.05, 3.08, 0.08, 0.4, [0.46, 0.4, 0.34]);
  }
  box(A.water, KX, 0.42, 7.1, 2.5, 0.02, 4, ONE);
  for (const s of [-1, 1]) {
    wallBox(KX + s * 1.34, 4.85, KX + s * 1.34, 9.35, 0.4, -1, 0.59);
    wallBox(KX - 1.54, 7.1 + s * 2.05, KX + 1.54, 7.1 + s * 2.05, 0.4, -1, 0.59);
  }
  cover(KX - 2.35, KX + 2.35, 4.1, 10.1, (x) => 3.15 - abs(x - KX) * 0.468);
  const dippers = [];
  for (const z of [5.4, 6.5, 7.6, 8.7]) {
    slab(KX + 1.75, KX + 2.4, z - 0.28, z + 0.28, -0.2, 0.1, 0.4);
    box(A.stone, KX + 2.07, 0.07, z, 0.7, 0.08, 0.62, [0.4, 0.34, 0.29]);
    if (z !== 6.5) dippers.push([KX + 1.32, 0.6, z + 0.35]);
  }
  for (const [x, y, z] of dippers) {
    lathe(A.wood, x, y, z, 1, [[0, 0.005], [0.06, 0.01], [0.09, 0.05], [0.085, 0.09], [0.075, 0.09], [0.05, 0.03], [0, 0.02]], [0.6, 0.42, 0.28], 12);
    beam(A.wood, [x + 0.07, y + 0.07, z], [x + 0.38, y + 0.13, z + 0.06], 0.022, 0.022, [1, 0.75, 0.5]);
  }
  for (const z of [4.7, 9.5]) for (const s of [-1, 1]) {
    box(A.wood, KX + s * 1.62, 1.1, z, 0.13, 2.5, 0.13, POST);
    post(KX + s * 1.62, z, 0.09, -0.5, 2.3);
  }
  for (const s of [-1, 1]) {
    courses(A.roof, (u, t) => [KX + s * mix(2.35, 0, t), mix(2.05, 3.15, t), 7.1 + s * -u * 3], 6, 8, 0.045);
    beam(A.wood, [KX + s * 1.62, 2.34, 4.3], [KX + s * 1.62, 2.34, 9.9], 0.12, 0.14, POST);
    strip(A.wood, 1, (t) => [KX + mix(-1.7, 1.7, t), 7.1 + s * 2.6], () => 2.34, (x) => 3.1 - abs(x - KX) * 0.47, POST);
  }
  beam(A.wood, [KX, 3.22, 4.05], [KX, 3.22, 10.15], 0.18, 0.12, [0.42, 0.34, 0.29]);
  lathe(A.stone, KX, 0, 1.6, 1, [[0.95, -0.2], [0.95, 0.72], [0.98, 0.76], [0.98, 0.84], [0.72, 0.84], [0.72, 0.2]], [0.4, 0.25, 0.17], 20);
  A.water.add(new THREE.CylinderGeometry(0.72, 0.72, 0.02, 20), mat4([KX, 0.4, 1.6]));
  {
    const [x, z] = out(KX, 1.6);
    hoop((o) => world.boxes.push({ ...o, y0: LV - 1, y1: LV + 0.84 }), x, z, 0.98, 0.26);
  }
  for (const s of [-1, 1]) {
    box(A.wood, KX + s * 1.05, 1, 1.6, 0.12, 2.4, 0.12, POST);
    post(KX + s * 1.05, 1.6, 0.07, -0.2, 2.2);
  }
  beam(A.wood, [KX - 1.2, 2.2, 1.6], [KX + 1.2, 2.2, 1.6], 0.11, 0.11, POST);
  beam(A.wood, [KX, 2.2, 1.6], [KX, 1.2, 1.6], 0.025, 0.025, [0.8, 0.62, 0.42]);
  lathe(A.wood, KX, 0.92, 1.6, 1, [[0, 0], [0.13, 0], [0.16, 0.28], [0.14, 0.28], [0.11, 0.05], [0, 0.05]], [0.85, 0.6, 0.42], 12);

  const fenceTop = 1.02;
  const wall = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.7), dx = abs(x1 - x0) > 0.1;
    for (let j = 0; j < 4; j++) for (let i = 0; i < n + j % 2; i++) {
      const a = max(0, (i - j % 2 * 0.5) / n), b = min(1, (i + 1 - j % 2 * 0.5) / n), m = (a + b) / 2, w = l * (b - a) - 0.025, d = 0.4 + r() * 0.03;
      box(A.stone, mix(x0, x1, m), -0.12 + j * 0.27, mix(z0, z1, m), dx ? w : d, 0.25, dx ? d : w, tone(0.18, 0.4, [1, 0.58, 0.38]));
    }
    box(A.stone, (x0 + x1) / 2, fenceTop - 0.03, (z0 + z1) / 2, dx ? l + 0.5 : 0.52, 0.1, dx ? 0.52 : l + 0.5, [0.34, 0.27, 0.21]);
    wallBox(x0, z0, x1, z1, 0.5, -2, fenceTop + 0.02);
  };
  for (const s of [-1, 1]) {
    wall(s * 1.7, GATE, s * YARD, GATE);
    wall(s * YARD, END, s * YARD, GATE);
    slab(s * 1.7 - 0.36, s * 1.7 + 0.36, GATE - 0.36, GATE + 0.36, -0.2, 2, 0.36);
    box(A.stone, s * 1.7, 1, GATE, 0.6, 2.05, 0.6, [0.32, 0.2, 0.14]);
    wallBox(s * 1.34, GATE, s * 2.06, GATE, 0.72, -1, 2.05);
  }
  wall(-YARD, END, YARD, END);
  beam(A.wood, [-2.2, 2.12, GATE], [2.2, 2.12, GATE], 0.5, 0.2, DARK);
  strip(A.carve, 4, (t) => [mix(-1.35, 1.35, t), GATE + 0.02], () => 1.72, () => 2.04, CARVE, 0.66, 1.72);
  hip({ a: 2.15, b: 1.05, y: 2.2, h: 0.75, n: 4 }, { cz: GATE, k: 0.5, trim: 0.2, nu: 8, closed: false });
  hip({ a: 1.35, b: 0.04, y: 3.1, h: 1.35, n: 5 }, { cz: GATE, k: 0.45, trim: 0.18, nu: 6, closed: false });
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(A.wood, s * 0.95, 2.95, GATE + t * 0.95, 0.12, 0.7, 0.12, POST);
  crown(0, 4.4, GATE, 0.42);

  const spiral = (i, side, along) => {
    const [ax, az] = SPOKE[i % 4], [bx, bz] = SPOKE[(i + 1) % 4];
    return [TX + (ax ? mix(ax, bx, along) : 0) * side, TZ + mix(az, bz, along) * side];
  };
  const UP = TOP / 8, corner = (i) => SPOKE[i % 4];
  {
    const T = A.wood, W2 = TH - TI;
    for (const [sx, sz] of SPOKE) {
      beam(T, [TX + sx * (TH + 0.16), -0.4, TZ + sz * (TH + 0.16)], [TX + sx * (TH - 0.05), TOP + 2.35, TZ + sz * (TH - 0.05)], 0.24, 0.24, POST);
      post(TX + sx * (TH + 0.1), TZ + sz * (TH + 0.1), 0.16, -1, TOP + 3);
      box(T, TX + sx * (TI - 0.08), TOP / 2 - 0.25, TZ + sz * (TI - 0.08), 0.15, TOP + 0.3, 0.15, POST);
      slab(TX + sx * 2.26 - 0.32, TX + sx * 2.26 + 0.32, TZ + sz * 2.26 - 0.32, TZ + sz * 2.26 + 0.32, -0.3, 0.2, 0.32);
    }
    for (let i = 0; i < 8; i++) {
      const y0 = UP * i, y1 = y0 + UP, [ax, az] = corner(i), [bx, bz] = corner(i + 1), dx = (bx - ax) / 2, dz = (bz - az) / 2, nx = -dz * -1, nz = dx * -1;
      const ox = (ax + bx) / 2, oz = (az + bz) / 2, mx = TX + ox * MID, mz = TZ + oz * MID;
      const P = (t, side, y) => [mx + dx * t * TI + ox * side, y, mz + dz * t * TI + oz * side];
      if (i) {
        box(T, TX + ax * MID, y0 - 0.05, TZ + az * MID, W2 + 0.04, 0.1, W2 + 0.04, tone(0.7, 0.9, [1, 0.8, 0.62]));
        pad(TX + min(ax * TI, ax * TH), TX + max(ax * TI, ax * TH), TZ + min(az * TI, az * TH), TZ + max(az * TI, az * TH), y0);
      }
      const x = [mx - abs(dx) * TI - abs(ox) * W2 / 2, mx + abs(dx) * TI + abs(ox) * W2 / 2], z = [mz - abs(dz) * TI - abs(oz) * W2 / 2, mz + abs(dz) * TI + abs(oz) * W2 / 2];
      pad(...x, ...z, y1, (px, pz) => y0 + UP * min(1, max(0, ((px - mx) * dx + (pz - mz) * dz) / TI / 2 + 0.5)));
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7, p = P(t * 2 - 1, 0, 0), y = y0 + UP * (k + 1) / 7 - 0.02;
        box(T, p[0], y - 0.03, p[2], dx ? 0.3 : W2, 0.055, dx ? W2 : 0.3, tone(0.75, 1.05, [1, 0.82, 0.64]));
      }
      for (const s of [-1, 1]) {
        beam(T, P(-1, s * (W2 / 2 - 0.02), y0 - 0.12), P(1, s * (W2 / 2 - 0.02), y1 - 0.12), 0.08, 0.24, DARK);
        beam(T, P(-1, s * (W2 / 2 - 0.02), y0 + 0.92), P(1, s * (W2 / 2 - 0.02), y1 + 0.92), 0.08, 0.08, POST);
        beam(T, P(-1, s * (W2 / 2 - 0.02), y0 + 0.5), P(1, s * (W2 / 2 - 0.02), y1 + 0.5), 0.05, 0.06, POST);
        for (let k = 0; k < 4; k++) {
          const a = P(k / 2 - 1, s * W2 / 2, 0), b = P(k / 2 - 0.5, s * W2 / 2, 0);
          wallBox(a[0], a[2], b[0], b[2], 0.08, s > 0 && i < 4 ? -1 : y0 + UP * k / 4 - 0.3, y0 + UP * (k + 1) / 4 + 0.9);
        }
      }
      for (const [ex, ez] of [[ax, 0], [0, az]]) {
        const a = [TX + ax * TH, TZ + az * TH], b = ex ? [TX + ax * TH, TZ + az * TI] : [TX + ax * TI, TZ + az * TH];
        if (!i && ex) continue;
        for (const h of [0.5, 0.92]) beam(T, [a[0], y0 + h, a[1]], [b[0], y0 + h, b[1]], 0.07, 0.07, POST);
        wallBox(a[0], a[1], b[0], b[1], 0.08, i < 4 ? -1 : y0 - 0.3, y0 + 1);
      }
    }
    for (let j = 0; j < 4; j++) for (let s = 0; s < 4; s++) {
      const y = 0.2 + j * 2.25, a = spin(s, -TH - 0.06, TH + 0.06, TX, TZ), b = spin(s, TH + 0.06, TH + 0.06, TX, TZ);
      beam(T, [a[0], y + 2.2, a[1]], [b[0], y + 2.2, b[1]], 0.14, 0.18, DARK);
      if (j || s !== 3) beam(T, [a[0], y, a[1]], [b[0], y + 2.1, b[1]], 0.06, 0.08, POST);
    }
    const plate = [[-LOOK, LOOK, -LOOK, -TH], [-LOOK, -TH, -TH, LOOK], [-TH, LOOK, TH, LOOK], [TH, LOOK, -TH, TH], [-TI, 0.6, -TI, TH], [0.6, TH, -TH, TH], [-TH, -TI, TI, TH]];
    for (const [x0, x1, z0, z1] of plate) {
      floorOf(TX + x0, TX + x1, TZ + z0, TZ + z1, TOP, 0.24, T);
      box(T, TX + (x0 + x1) / 2, TOP - 0.09, TZ + (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, DARK);
      pad(TX + x0, TX + x1, TZ + z0, TZ + z1, TOP);
    }
    const rail = (x0, z0, x1, z1) => {
      const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.26);
      for (const h of [0.95, 0.14]) beam(T, [TX + x0, TOP + h, TZ + z0], [TX + x1, TOP + h, TZ + z1], 0.09, 0.08, POST);
      for (let i = 0; i <= n; i++) box(T, TX + mix(x0, x1, i / n), TOP + 0.54, TZ + mix(z0, z1, i / n), 0.05, 0.8, 0.05, [0.85, 0.66, 0.5]);
      wallBox(TX + x0, TZ + z0, TX + x1, TZ + z1, 0.1, TOP - 0.2, TOP + 1);
    };
    const E = LOOK - 0.08;
    rail(-E, -E, E, -E);
    rail(E, -E, E, E);
    rail(E, E, -E, E);
    rail(-E, E, -E, -E);
    rail(-TH, -TH, -TH, TI);
    rail(-TI, -TI, -TI, TI);
    rail(-TI, -TI, 0.6, -TI);
    rail(0.6, -TI, 0.6, -TH);
    rail(0.6, -TH, -TH, -TH);
    for (const [sx, sz] of SPOKE) beam(T, [TX + sx * TH, TOP - 1.1, TZ + sz * TH], [TX + sx * (LOOK - 0.1), TOP - 0.15, TZ + sz * (LOOK - 0.1)], 0.13, 0.15, POST);
    for (let s = 0; s < 4; s++) {
      const a = spin(s, -TH - 0.3, TH, TX, TZ), b = spin(s, TH + 0.3, TH, TX, TZ);
      beam(T, [a[0], TOP + 2.35, a[1]], [b[0], TOP + 2.35, b[1]], 0.18, 0.2, DARK);
    }
    hip({ a: 3.3, b: 1.3, y: TOP + 2.05, h: 1.6, n: 7 }, { cx: TX, cz: TZ, k: 0.7, trim: 0.28, nu: 12 });
    hip({ a: 1.75, b: 0.04, y: TOP + 3.75, h: 2.3, n: 7 }, { cx: TX, cz: TZ, k: 0.6, trim: 0.24, nu: 8 });
    for (let s = 0; s < 4; s++) strip(A.carve, 2, (t) => spin(s, mix(-1.35, 1.35, t), 1.35, TX, TZ), () => TOP + 3.45, () => TOP + 4.2, CARVE, 0.75, TOP + 3.45);
    crown(TX, TOP + 5.95, TZ, 0.6);
  }

  const kembang = new GB(), petals = new GB();
  const tree = (x, z, k, seed) => {
    const q = rng(seed), y = level(x, z);
    const grow = (p, d, l, w, n) => {
      const e = p.clone().addScaledVector(d, l);
      const limb = new THREE.CylinderGeometry(w * 0.4, w * 0.56, l * 1.04, 8, 1);
      kembang.add(limb, new THREE.Matrix4().compose(p.clone().lerp(e, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d), new V3(1, 1, 1)), { tint: [0.5, 0.45, 0.4] });
      if (n) for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + q() * 1.4;
        grow(e, new V3(cos(a) * 0.75, 0.6 + q() * 0.3, sin(a) * 0.75).normalize(), l * (0.6 + q() * 0.25), w * 0.68, n - 1);
      } else {
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4, u = 0.25 + q() * 0.55, dir = new V3(cos(a) * cos(u), sin(u), sin(a) * cos(u)), side = new V3(-sin(a), 0, cos(a)).multiplyScalar(0.075), tip = e.clone().addScaledVector(dir, 0.42), mid = e.clone().addScaledVector(dir, 0.24), g = 0.8 + q() * 0.5;
          face(petals, [e.toArray(), mid.clone().add(side).toArray(), tip.toArray(), mid.sub(side).toArray()], Array(4).fill([0, 0]), [0.05 * g, 0.1 * g, 0.035 * g]);
        }
        for (let i = 0; i < 5; i++) {
          const c = e.clone().add(new V3((q() - 0.5) * 0.3, 0.16 + q() * 0.1, (q() - 0.5) * 0.3));
          for (let j = 0; j < 5; j++) {
            const a = j * 1.257, t = (s, l) => [c.x + cos(a + s) * l, c.y + 0.02, c.z + sin(a + s) * l];
            face(petals, [c.toArray(), t(0.5, 0.05), t(0, 0.085), t(-0.5, 0.05)], Array(4).fill([0, 0]), [0.95, 0.86, 0.6]);
          }
        }
      }
    };
    grow(new V3(x, y - 0.2, z), new V3(0.08, 1, 0.05).normalize(), 1.5 * k, 0.22 * k, 3);
    post(x + 0.05, z, 0.16 * k, y - 0.5, y + 1.8 * k);
    for (let i = 0; i < 40; i++) {
      const a = q() * 6.3, d = q() * 2.6, px = x + cos(a) * d, pz = z + sin(a) * d;
      if (abs(px) < SX + 0.2 && pz < FRONT + 0.2) continue;
      for (let j = 0; j < 5; j++) {
        const b = j * 1.257 + a, t = (s, l) => [px + cos(b + s) * l, level(px, pz) + 0.03, pz + sin(b + s) * l];
        face(petals, [[px, level(px, pz) + 0.02, pz], t(0.5, 0.045), t(0, 0.075), t(-0.5, 0.045)], Array(4).fill([0, 0]), [0.8, 0.72, 0.5]);
      }
    }
  };
  tree(-6.6, 15.9, 1.15, 3);
  tree(11.2, 5.5, 1.3, 8);
  tree(-11, -7, 1.25, 12);
  many(body, kembang, M.wood);
  see.push(many(body, petals, M.leaf));

  let lawn;
  {
    const gb = new GB(), X0 = -86, X1 = -29.4, Z0 = -61.4, Z1 = -14, nx = 84, nz = 70, g = new THREE.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position, U = g.attributes.uv, K = [];
    for (let i = 0; i < P.count; i++) {
      const x = mix(X0, X1, P.getX(i) + 0.5), z = mix(Z1, Z0, P.getY(i) + 0.5), [a, b] = into(x, z);
      P.setXYZ(i, x, terrain(x, z), z);
      U.setXY(i, x * 0.4, z * 0.4);
      const yard = (1 - ss(YARD - 1.6, YARD - 0.2, abs(a))) * ss(END, END + 1.4, b) * (1 - ss(GATE - 1, GATE, b)), way = max(1 - ss(0.6, 1.8, trail(x, z)), 1 - ss(-0.3, 1.2, road(x, z))), lead = b > 12 && b < 19 ? 1 - ss(1.4, 2.6, abs(a)) : 0, k = 0.7 + r() * 0.45, trod = max(way, lead, yard * 0.62);
      K.push(min(1, trod * k), mix(0.7, 0.3, min(1, trod * 1.1)), 0);
    }
    lawn = turf(plot(g, K, nx + 1, nz + 1), misty, (x, z) => {
      const [a, b] = into(x, z);
      return abs(a) < YARD + 0.4 && b > END - 0.4 && b < GATE + 0.4;
    });
    for (const o of lawn.meshes) {
      land.add(o);
      see.push(o);
    }
    g.computeVertexNormals();
    gb.add(g, new THREE.Matrix4());
    const seen = new Map();
    g.index.array.forEach((s) => seen.has(s) || seen.set(s, seen.size));
    for (const [s, d] of seen) for (let k = 0; k < 3; k++) gb.c[d * 3 + k] = K[s * 3 + k];
    many(land, gb, M.earth);
  }
  world.floors.push({ x0: -85.9, x1: -29.4, z0: -61.4, z1: -14.1, y: LV + 0.4, at: (x, z) => inland(x, z) < -9.4 ? -Infinity : terrain(x, z) });
  (world.sanctuary ??= []).push({ x0: -66.4, x1: -31.5, z0: -61.2, z1: -32.5 });

  const palms = [], ferns = [], spot = (x, z, s = 0) => [x, terrain(x, z) - s, z];
  for (let i = 0; i < 44; i++) {
    const west = i < 30, x = west ? -68 - r() * 17 : -66 + r() * 34, z = west ? -60 + r() * 33 : -31.9 + r() * 1.8;
    palms.push({ m: mat4(spot(x, z, 0.2), r() * 6.3, 0.75 + r() * 0.6, (r() - 0.5) * 0.16, (r() - 0.5) * 0.16), c: new THREE.Color().setScalar(0.7 + r() * 0.5) });
    fronds(world, palms.at(-1).m, land.position);
  }
  many(land, bole(), M.plant, palms);
  see.push(many(land, coconut(new V3(0.9, 9, 0), 22, 1.12, true), M.plant, palms));
  for (let i = 0; i < 90; i++) {
    const k = i % 3, [x, z] = k === 0 ? out(12.9 - r() * 0.5, END + 0.6 + r() * 22) : k === 1 ? out(-YARD - 0.7 - r() * 1.6, END + r() * 32) : out(-12.8 + r() * 25, END + 0.6 + r() * 0.6);
    ferns.push(mat4(spot(x, z, 0.05), r() * 6.3, 1 + r() * 1.3));
  }
  const fern = S.kit.goods.ferna[0];
  see.push(many(land, fern.geo, fern.mat, ferns));
  const jars = [];
  for (const [x, z, k] of [[KX + 1.9, 4.2, 2.3], [KX + 2.3, 3.6, 1.8], [KX - 0.3, 3.4, 2.1], [6.3, 10.6, 2.1], [-2.6, 14.2, 1.6]]) {
    const y = level(x, z);
    jars.push(mat4([x, y, z], x, k));
    post(x, z, 0.12 * k, y - 0.1, y + 0.31 * k);
  }
  const jar = S.kit.goods.jar[0];
  see.push(many(body, jar.geo, misty(patch(Object.assign(jar.mat.clone(), { color: new THREE.Color(0.42, 0.26, 0.16) }), "prop", { shade: 1 })), jars));

  const lamps = [[0, F + 4.5, 0, 2.4, 1.7, 52, F + 9], [-3.4, F + 3, -5.4, 1.5, 1.3, 30, F + 5.3], [1.35, F + 3.05, -6.2, 1.3, 1.3, 26, F + 5], [-3.4, F + 3.1, 3.4, 1.6, 1.4, 34, F + 5.4], [3.6, F + 3.1, 0.6, 1.6, 1.4, 34, F + 5.4], [3.4, F + 2.05, 8.9, 1.4, 1.5, 26, F + 2.95], [-3.4, F + 2.05, 8.9, 1.4, 1.5, 26, F + 2.95], [0, F + 1.75, 11.9, 1.3, 1.6, 24, F + 2.2], [1.05, 1.65, GATE + 0.9, 1.35, 1.6, 22, 2.2], [-1.05, 1.65, GATE + 0.9, 1.35, 1.6, 22, 2.2], [KX + 1.3, 1.75, 9.4, 1.3, 1.5, 20, 2.3], [TX - 0.6, TOP + 1.65, TZ + 1.6, 1.4, 1.9, 22, TOP + 2.3], [TX - TH - 0.55, 2.1, TZ + 2.5, 1.35, 1.5, 20, 2.5]];
  const stakes = [[-5.6, 19.8, 1], [3.1, 25.1, -1]];
  for (const [x, z, s] of stakes) {
    const y = level(x, z);
    box(A.wood, x, y + 1.15, z, 0.15, 2.9, 0.15, POST);
    box(A.wood, x + s * 0.24, y + 2.5, z, 0.7, 0.09, 0.09, POST);
    post(x, z, 0.12, y - 1, y + 2.6);
    lamps.push([x + s * 0.48, y + 1.98, z, 1.3, 1.5, 20, y + 2.5]);
  }
  beam(A.wood, [TX - TH, 2.52, TZ + 2.3], [TX - TH - 0.7, 2.52, TZ + 2.5], 0.09, 0.09, POST);
  for (const s of [-1, 1]) beam(A.wood, [s * 1.05, 2.22, GATE], [s * 1.05, 2.22, GATE + 1], 0.09, 0.09, POST);
  const frame = new GB(), iron = [0.3, 0.22, 0.17];
  for (const [a, b] of SPOKE) box(frame, a * 0.085, 0.14, b * 0.085, 0.02, 0.28, 0.02, iron);
  for (const [y, w, h] of [[-0.005, 0.23, 0.035], [0.285, 0.23, 0.03], [0.33, 0.15, 0.07]]) box(frame, 0, y, 0, w, h, w, iron);
  for (const [x, y, z, k, , , top] of lamps) box(C.hall, x, (y + 0.36 * k + top) / 2, z, 0.022, max(0.02, top - y - 0.36 * k), 0.022, [0.4, 0.3, 0.2]);
  const hung = lamps.map(([x, y, z, k]) => mat4([x, y, z], r() * 3, k)), glass = S.kit.lamp.find((o) => /glass/.test(o.mat.name));
  see.push(many(body, frame, M.wood, hung), many(body, glass.geo, glass.mat, hung));
  const lights = lamps.map(([x, y, z, k, glow, power]) => {
    const [wx, wz] = out(x, z);
    return { p: new V3(wx, LV + y + 0.15 * k, wz), glow, full: power };
  });
  LAMPS.push(...lights);

  for (const [k, gb] of Object.entries(A)) many(body, gb, M[k]);
  for (const [k, gb] of Object.entries(C)) see.push(many(inner, gb, M[k]));

  const twigs = new GB();
  beam(twigs, [0, 0, 0], [0, -0.85, 0.42], 0.03, 0.03, [1.3, 1, 0.66]);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, d = 0.03 + i * 0.0035;
    beam(twigs, [0, -0.8, 0.4], [cos(a) * d, -1.12 + r() * 0.05, 0.62 + sin(a) * d * 0.7], 0.008, 0.008, [1.4, 1.1, 0.7]);
  }
  const mallet = new GB();
  beam(mallet, [0, 0, -0.12], [0, 0, 0.36], 0.03, 0.03, [1.2, 0.9, 0.6]);
  mallet.add(new THREE.SphereGeometry(0.065, 10, 8), mat4([0, 0, 0.36]), { tint: [0.9, 0.7, 0.5] });

  let state = "wait", clock = 0, met = false, hero = null;
  const boom = drum();
  const men = await Promise.all(PEOPLE.map(async (o, i) => {
    const m = await loadHero(renderer, { dir: `people/${o.who}/` });
    m.mats.skin.color.multiply(new THREE.Color(...o.tone));
    m.mats.cloth.color.setRGB(...o.cloth);
    if (o.who !== "awang") {
      const { cap, color } = bareheaded(m, i), gb = new GB();
      gb.add(cap, new THREE.Matrix4(), { tint: color });
      many(m.bone.head, gb, M.cloth).frustumCulled = false;
    }
    const set = devout(m.group, m.bone), [x, z] = out(...o.at), y = LV + level(...o.at) + 0.02, a = o.face + PI / 2;
    const pts = [o.at, ...o.via, o.row], far = [0];
    for (let k = 1; k < pts.length; k++) far.push(far[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const circle = { x, z, r: o.pose === "stand" || o.pose === "sweep" ? 0.24 : 0.32, y0: y, y1: y + (o.pose === "stand" || o.pose === "sweep" ? 1.6 : 1), person: true };
    world.circles.push(circle);
    const p = { ...folk.list[0], who: "masjid", crew: false, x, y, z, a, circle, home: { x, z }, away: new V3(0, 0, 1), flinch: 0, dodge: 0, point: 0, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, look: 0, dy: 0, dp: 0, n: 0, tall: 1.5, name: say(o.name), lines: o.lines.map(say), body: { reset() {}, pose() {} } };
    Object.defineProperty(p, "step", { get: () => null, set() {} });
    const him = { o, m, p, pts, far, s: 0, goal: 0, held: 0, gait: 0, set, clock: i * 1.7, turn: a, listed: true, lag: i ? 0.5 + i * 0.13 : 0, box: [circle.r, circle.y1 - circle.y0] };
    p.m = { ...m, move: (_, dt) => him.pose(dt) };
    if (o.pose === "sweep" || o.pose === "stand") {
      him.tool = many(m.group, o.pose === "sweep" ? twigs : mallet, M.wood);
      him.tool.frustumCulled = false;
      if (o.pose === "stand") him.tool.visible = false;
    }
    m.group.position.set(x, y, z);
    m.group.rotation.y = a;
    him.pose = (dt) => {
      const { group, bone } = m;
      him.clock += dt;
      group.position.set(p.x, p.y, p.z);
      him.turn += atan2(sin(p.a - him.turn), cos(p.a - him.turn)) * min(1, dt * 6);
      if (him.s > 0 || o.pose !== "stand") group.rotation.y = him.turn;
      const moving = him.pace > 0.05, resting = him.s === 0;
      let want, rate = 5;
      if (moving) want = walking(him.gait), rate = 14;
      else if (state === "pray" && him.s === him.far.at(-1)) want = prayer(clock - him.lag), rate = 9;
      else if (!resting) want = still("stand");
      else if (o.pose === "sweep") want = sweeping(him.clock), rate = 10;
      else if (state === "call" && o.pose === "stand") want = drumming(him.hit ?? 1), rate = 22;
      else want = still(o.pose);
      set(want, dt || 1, dt ? rate : 99);
      if (!him.tool) return;
      const hand = bone.hand_r.getWorldPosition(new V3());
      group.worldToLocal(hand);
      him.tool.position.copy(hand);
      him.tool.visible = resting && (o.pose === "sweep" || state === "call");
      if (o.pose === "stand") him.tool.rotation.set(-0.5 - (him.hit ?? 1) * 0.9, 0.12, 0);
      else {
        const up = bone.hand_l.getWorldPosition(new V3());
        group.worldToLocal(up);
        up.sub(hand);
        him.tool.rotation.set(0.1, 0, 0);
        him.tool.quaternion.setFromUnitVectors(new V3(0, 0.9, -0.44).normalize(), up.normalize());
      }
    };
    outer.add(m.group);
    see.push(...m.see);
    return him;
  }));
  folk.list.push(...men.map((h) => h.p));
  S.hideInDeck.push(root, ...men.flatMap((h) => h.m.meshes));
  S.hideInWater.push(root, ...men.flatMap((h) => h.m.meshes));

  const walk = (h, dt) => {
    const { p, far, pts } = h, left = h.goal - h.s;
    h.pace = 0;
    const home = h.s === 0 && h.goal === 0;
    if (h.held > 0) h.held -= dt;
    else if (left) {
      const way = Math.sign(left), [wx, wz] = [p.x, p.z], ahead = hero && abs(hero.feet - p.y) < 1 && hypot(hero.x - wx, hero.z - wz) < 0.75 && sin(p.a) * (hero.x - wx) + cos(p.a) * (hero.z - wz) > 0;
      h.wait = ahead ? (h.wait ?? 0) + dt : max(0, (h.wait ?? 0) - dt * 0.4);
      if (!ahead || h.wait > 2.5) {
        const d = min(abs(left), 1.12 * dt);
        h.s = abs(left) <= d ? h.goal : h.s + way * d;
        h.pace = d / max(dt, 1e-4);
        h.gait += d * 2 * PI / 1.12;
      }
      let i = 1;
      while (i < far.length - 1 && h.s > far[i]) i++;
      const k = (h.s - far[i - 1]) / (far[i] - far[i - 1] || 1), lx = mix(pts[i - 1][0], pts[i][0], k), lz = mix(pts[i - 1][1], pts[i][1], k);
      [p.x, p.z] = out(lx, lz);
      p.y = LV + level(lx, lz) + 0.02;
      p.a = atan2(way * (pts[i][0] - pts[i - 1][0]), way * (pts[i][1] - pts[i - 1][1])) + PI / 2;
    }
    if (h.s === h.goal) p.a = h.s ? PI * 1.5 : h.o.face + PI / 2;
    const free = !hero || hypot(hero.x - p.x, hero.z - p.z) > h.box[0] + 0.24;
    if (h.pace) h.circle = false;
    else if (free) h.circle = true;
    Object.assign(p.circle, { x: p.x, z: p.z, r: h.box[0], y0: h.circle === false ? 99 : p.y, y1: h.circle === false ? 99 : p.y + h.box[1] });
    if (home !== h.listed) {
      h.listed = home;
      const at = folk.list.indexOf(p);
      if (home && at < 0) folk.list.push(p);
      else if (!home && at >= 0) folk.list.splice(at, 1);
    }
  };
  const send = (on) => men.forEach((h, i) => {
    h.goal = on ? h.far.at(-1) : 0;
    h.held = i === 1 && on ? BEATS.at(-1) + 1.5 : (on ? 2 : 0.5) + i * 1.3;
  });
  const next = (s) => {
    state = s;
    clock = 0;
  };
  let home = null, within = 0;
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
  const borrow = () => {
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
  const look = new V3();
  return {
    groups: [outer],
    see,
    update(who, cam, dt) {
      hero = who;
      const [lx, lz] = into(hero.x, hero.z), near = hypot(cam.position.x - CX - 3, cam.position.z - CZ);
      outer.visible = near < 60 * air.reach && (cam.position.z < -14 || air.clear > 0);
      const mine = hero.x < -29.8 && hero.z < -33 && hero.z > -61.5 && cam.position.z < -29.5 && !(world.away > 0.5);
      if (mine) borrow();
      else if (home) release();
      met ||= mine;
      if (met) clock += dt;
      if (state === "wait" && clock > (men.done ? 330 : 25)) {
        next("call");
        send(true);
      } else if (state === "call") {
        const past = clock - 1.5, i = BEATS.findLastIndex((b) => b <= past), b = BEATS[i + 1];
        men[1].hit = b === undefined ? 1 : min(1, max(0, (b - past) / 0.22)) * ss(0, 0.3, past - (BEATS[i] ?? -9));
        if (i !== men.beat && i >= 0) {
          const [wx, wz] = out(BX, BZ), dx = wx - hero.x, dz = wz - hero.z, d = hypot(dx, dz);
          boom(min(0.9, 9 / (d + 7)), max(-0.8, min(0.8, (dx * cos(hero.yaw) - dz * sin(hero.yaw)) / (d + 3))));
        }
        men.beat = i;
        if (past > BEATS.at(-1) + 1 && men.every((h) => h.s === h.goal)) next("gather");
      } else if (state === "gather" && clock > 2.5) next("pray");
      else if (state === "pray" && clock > LENGTH + 2) {
        next("wait");
        men.done = true;
        men.beat = -1;
        send(false);
      }
      for (const h of men) walk(h, dt);
      if (!outer.visible) return;
      lawn.at(cam);
      inner.visible = near < 34;
      const tan = Math.tan(cam.fov * PI / 360) * cam.aspect;
      for (const h of men) if (!h.listed) {
        look.set(h.p.x, h.p.y + 0.8, h.p.z).applyMatrix4(cam.matrixWorldInverse);
        h.m.group.visible = look.z < 0.8 && look.z > -30 * air.reach && abs(look.x) < -look.z * tan + 1.3;
        h.pose(h.m.group.visible ? dt : 0);
      }
      const inside = abs(lx) < H && lz < H + 0.3 && lz > N && hero.feet > LV + F - 0.3 && hero.feet < LV + 5;
      within += (+inside - within) * min(1, dt * 2.2);
      S.sun.intensity *= 1 - 0.9 * within;
      S.scene.environmentIntensity *= 1 - 0.5 * within;
      fogK.value = air.clear ? 1 : mix(mix(mix(0.42, 1, ss(16, 40, near)), 5, ss(46, 58, near)), 0.14, within);
    }
  };
}
