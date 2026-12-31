import * as THREE from "three";
import { photo, unzip } from "./load.js";
import { G } from "./shading.js";
import { ss as S2 } from "./sums.js";
const { sin, cos, atan2, min, max, floor, hypot, round, PI } = Math;
const HOURS = {
  evening: { uFogC: [0.4, 0.495, 0.515], uFogE: [0.046, 0.074, 0.088], uFogT: [0.12, 0.168, 0.19], uFogL: [0.04, 0.06, 0.068], uFogP: [0.025, 0.034, 1.5, -1.45], tint: [0.72, 0.86, 1], sun: 1, sky: 0.26, lamp: 1, deep: 1 },
  night: { uFogC: [0.085, 0.12, 0.175], uFogE: [0.009, 0.016, 0.027], uFogT: [0.015, 0.025, 0.043], uFogL: [0.007, 0.012, 0.018], uFogP: [0.021, 0.028, 1.5, -1.45], tint: [0.5, 0.68, 1], sun: 0.32, sky: 0.075, lamp: 1.15, deep: 0.35 },
  morning: { uFogC: [1.75, 1.18, 0.68], uFogE: [0.26, 0.33, 0.38], uFogT: [0.34, 0.52, 0.72], uFogL: [0.15, 0.17, 0.17], uFogP: [0.008, 0.016, 1.5, -1.45], tint: [1, 0.74, 0.46], sun: 5.5, sky: 0.5, lamp: 0.3, deep: 2 },
  day: { uFogC: [0.56, 0.64, 0.78], uFogE: [0.36, 0.45, 0.6], uFogT: [0.16, 0.26, 0.5], uFogL: [0.26, 0.34, 0.42], uFogP: [0.0007, 0.0008, 1.5, -1.45], tint: [1, 0.9, 0.76], sun: 11.5, sky: 1.55, lamp: 0, deep: 2.8, clear: 1, reach: 2.6 },
  sunset: { uFogC: [1.5, 0.6, 0.15], uFogE: [0.44, 0.28, 0.33], uFogT: [0.11, 0.14, 0.3], uFogL: [0.27, 0.17, 0.14], uFogP: [0.0009, 0.0012, 1.5, -1.45], tint: [1, 0.55, 0.24], sun: 13, sky: 1, lamp: 0.5, deep: 1.9, clear: 1, reach: 2.6, dusk: 1, aim: [-0.55, 0.125, 0.83], glow: [-0.55, 0.05, 0.83] }
};
const AIM = [0.4, 0.74, 0.54], GLOW = [0.1, 0.12, -1];
const FOG = ["uFogC", "uFogE", "uFogT", "uFogL", "uFogP"], SUN = new THREE.Vector3(0.4, 0.74, 0.54).normalize(), sunAt = SUN.clone(), WIDE = 34, FAR = 110, STEP = 4, BOUNCE = [0.4, 0.31, 0.2];
const TURN = 0.5947 - atan2(SUN.x, -SUN.z) / (2 * PI);
export const air = { name: "evening", to: "evening", from: null, part: 1, turn: 0, clear: 0, reach: 1, ...Object.fromEntries(FOG.map((k) => [k, k === "uFogP" ? new THREE.Vector4() : new THREE.Color()])) };
G.uSkyT.value = TURN;

const base = new THREE.Vector4();
let sky = null, glow = null, ember = null;
export const dawn = () => sky ??= Promise.all([photo("assets/day1/sky.webp"), fetch("assets/day1/light.bin.gz").then((r) => r.ok ? r.arrayBuffer() : Promise.reject(new Error("no light"))).then(unzip)]).then(([t, b]) => {
  t.wrapS = THREE.RepeatWrapping;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  const d = new Uint8Array(b), W = 1024, H = 512, out = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, at = (x, y, c) => {
    const i = (min(63, max(0, y)) * 128 + (x + 128) % 128) * 4;
    return d[i + c] / 255 * 2 ** (d[i + 3] - 128);
  };
  for (let y = 0; y < H; y++) {
    const up = ((y + 0.5) / H - 0.5) * PI, v = (0.5 - up / PI) * 64 - 0.5, y0 = floor(v), fy = v - y0;
    for (let x = 0; x < W; x++) {
      const a = ((x + 0.5) / W - 0.5) * 2 * PI, u = (((atan2(cos(a), -sin(a)) / (2 * PI) + TURN) % 1 + 1) % 1) * 128 - 0.5, x0 = floor(u), fx = u - x0, o = (y * W + x) * 4;
      const low = min(1, max(0, 0.5 - up * 5)), c3 = [0, 1, 2].map((c) => (at(x0, y0, c) * (1 - fx) + at(x0 + 1, y0, c) * fx) * (1 - fy) + (at(x0, y0 + 1, c) * (1 - fx) + at(x0 + 1, y0 + 1, c) * fx) * fy), grey = (c3[0] + c3[1] * 2 + c3[2]) / 4;
      for (let c = 0; c < 3; c++) out[o + c] = half((c3[c] * 0.6 + grey * 0.4) * (1 - low) + BOUNCE[c] * low);
      out[o + 3] = half(1);
    }
  }
  glow = new THREE.DataTexture(out, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  Object.assign(glow, { mapping: THREE.EquirectangularReflectionMapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  G.uSky.value = t;
  ember ??= embers();
}).catch(() => sky = null);

function embers() {
  const w = 128, h = 64, W = 1024, H = 512, small = new Float32Array(w * h * 3), out = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, one = half(1), { uFogC: C, uFogE: E, uFogT: T, glow: at } = HOURS.sunset, s = new THREE.Vector3(...at).normalize();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const up = ((y + 0.5) / h - 0.5) * PI, a = ((x + 0.5) / w - 0.5) * 2 * PI, d = [cos(a) * cos(up), sin(up), sin(a) * cos(up)], g = max(0, d[0] * s.x + d[1] * s.y + d[2] * s.z), k = 0.22 * g * g + 0.78 * g ** 9, high = S2(0.12, 0.75, d[1]), low = S2(0.06, -0.12, d[1]);
    for (let c = 0; c < 3; c++) small[(y * w + x) * 3 + c] = ((E[c] * (1 - k) + C[c] * k) * (1 - high) + T[c] * (0.45 + 0.55 * g * g) * high + C[c] * [0.5, 0.42, 0.3][c] * g ** 24) * (1 - low) + [0.23, 0.16, 0.11][c] * low;
  }
  for (let y = 0; y < H; y++) {
    const v = min(h - 1.001, max(0, (y + 0.5) / 8 - 0.5)), j = floor(v), fy = v - j;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / 8 - 0.5 + w, i = floor(u), fx = u - i, p = (j * w + i % w) * 3, q = (j * w + (i + 1) % w) * 3, o = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) out[o + c] = half((small[p + c] * (1 - fx) + small[q + c] * fx) * (1 - fy) + (small[p + w * 3 + c] * (1 - fx) + small[q + w * 3 + c] * fx) * fy);
      out[o + 3] = one;
    }
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  return Object.assign(t, { mapping: THREE.EquirectangularReflectionMapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
}

export function hour(name, from = null, part = 1) {
  const h = HOURS[name], b = from && HOURS[from], mix = (p, q) => p + (q - p) * part, of = (k, no) => b ? mix(b[k] ?? no, h[k] ?? no) : h[k] ?? no, list = (k, no) => (h[k] ?? no).map((v, i) => b ? mix((b[k] ?? no)[i], v) : v);
  Object.assign(air, { name: b && part < 0.5 ? from : name, to: name, from: b ? from : null, part: b ? part : 1, sun: of("sun"), sky: of("sky"), lamp: of("lamp"), deep: of("deep"), tint: list("tint"), clear: h.clear ?? 0, reach: h.reach ?? 1, dusk: of("dusk", 0) });
  for (const k of FOG) G[k].value.copy(air[k].fromArray(list(k)));
  base.copy(air.uFogP);
  G.uClear.value = air.clear;
  G.uWick.value = air.clear ? 0.05 + 0.75 * air.dusk : 1;
  G.uDusk.value = air.dusk;
  sunAt.set(...list("aim", AIM)).normalize();
  if (h.aim || b) G.uSunDir.value.copy(sunAt);
  else G.uSunDir.value.set(...AIM);
  G.uGlowDir.value.set(...list("glow", GLOW)).normalize();
  air.turn++;
  if (air.clear) dawn();
}
hour("evening");

export const early = (time) => S2(4, 5.2, time) * (1 - S2(6.1, 7.2, time));
export function mist(k, sunk) {
  if (!k && !G.uMist.value) return;
  G.uMist.value = k;
  air.uFogP.set(base.x * (1 - 0.4 * k), base.y * (1 + 3.4 * k), base.z * (1 - 0.5 * k), base.w);
  if (!sunk) G.uFogP.value.copy(air.uFogP);
}

const east = new THREE.Vector3(), north = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), spot = new THREE.Vector3();
export function steady(at, sun, texel) {
  east.crossVectors(up, sun).normalize();
  north.crossVectors(sun, east);
  const a = at.dot(east), b = at.dot(north);
  return spot.copy(at).addScaledVector(east, round(a / texel) * texel - a).addScaledVector(north, round(b / texel) * texel - b);
}

export function loadHours({ S }) {
  const { sun, scene } = S, soft = scene.environment, spun = scene.environmentRotation.y, at = new THREE.Vector3(0, 1e6, 0), mid = new THREE.Vector3(), cast = new THREE.Vector3();
  let bright = false, seen = 0;
  return {
    hours: { get name() {
      return air.name;
    }, set: hour, all: HOURS },
    update(hero) {
      sun.color.setRGB(...air.tint);
      sun.intensity = air.sun;
      const lit = air.dusk > 0.35 && ember ? ember : air.clear && glow ? glow : soft;
      if (scene.environment !== lit) {
        scene.environment = lit;
        scene.environmentRotation.y = lit === soft ? spun : 0;
      }
      scene.environmentIntensity = air.sky * (lit === ember && ember ? 1 + 1.1 * (1 - air.dusk) : 1);
      G.uSkyOn.value = +(air.clear && !!G.uSky.value);
      if (bright !== !!air.clear) {
        bright = !!air.clear;
        for (const o of S.leaves) o.castShadow = bright;
        if (!bright) S.seat?.();
        at.y = 1e6;
        sun.due = true;
      }
      if (!bright) return;
      if (seen !== air.turn && (air.dusk % 1 === 0 || cast.distanceTo(sunAt) > 0.02)) {
        seen = air.turn;
        cast.copy(sunAt);
        sun.due = true;
      }
      const box = sun.shadow.camera;
      if (box.right !== WIDE || box.far !== FAR) {
        Object.assign(box, { left: -WIDE, right: WIDE, top: WIDE, bottom: -WIDE, near: 1, far: FAR });
        box.updateProjectionMatrix();
        sun.due = true;
      }
      if (hypot(hero.x - at.x, hero.z - at.z) + Math.abs(hero.feet - at.y) > STEP) {
        at.set(hero.x, hero.feet, hero.z);
        sun.due = true;
      }
      mid.copy(steady(at, sunAt, 2 * WIDE / sun.shadow.mapSize.x));
      sun.target.position.copy(mid);
      sun.position.copy(mid).addScaledVector(sunAt, 55);
    }
  };
}
