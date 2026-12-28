import * as THREE from "three";
import { photo, unzip } from "./load.js";
import { G } from "./shading.js";
const { sin, cos, atan2, acos, min, max, floor, hypot, PI } = Math;
const HOURS = {
  evening: { uFogC: [0.4, 0.495, 0.515], uFogE: [0.046, 0.074, 0.088], uFogT: [0.12, 0.168, 0.19], uFogL: [0.04, 0.06, 0.068], uFogP: [0.025, 0.034, 1.5, -1.45], tint: [0.72, 0.86, 1], sun: 1, sky: 0.26, lamp: 1, deep: 1 },
  night: { uFogC: [0.085, 0.12, 0.175], uFogE: [0.009, 0.016, 0.027], uFogT: [0.015, 0.025, 0.043], uFogL: [0.007, 0.012, 0.018], uFogP: [0.021, 0.028, 1.5, -1.45], tint: [0.5, 0.68, 1], sun: 0.32, sky: 0.075, lamp: 1.15, deep: 0.35 },
  morning: { uFogC: [1.75, 1.18, 0.68], uFogE: [0.26, 0.33, 0.38], uFogT: [0.34, 0.52, 0.72], uFogL: [0.15, 0.17, 0.17], uFogP: [0.008, 0.016, 1.5, -1.45], tint: [1, 0.74, 0.46], sun: 5.5, sky: 0.5, lamp: 0.3, deep: 2 },
  day: { uFogC: [0.56, 0.64, 0.78], uFogE: [0.36, 0.45, 0.6], uFogT: [0.16, 0.26, 0.5], uFogL: [0.26, 0.34, 0.42], uFogP: [0.0007, 0.0008, 1.5, -1.45], tint: [1, 0.9, 0.76], sun: 11.5, sky: 1.55, lamp: 0, deep: 2.8, clear: 1, reach: 2.6 }
};
const FOG = ["uFogC", "uFogE", "uFogT", "uFogL", "uFogP"], SUN = new THREE.Vector3(0.4, 0.74, 0.54).normalize(), WIDE = 28, BOUNCE = [0.4, 0.31, 0.2];
const TURN = 0.5947 - atan2(SUN.x, -SUN.z) / (2 * PI);
export const air = { name: "evening", clear: 0, reach: 1, ...Object.fromEntries(FOG.map((k) => [k, k === "uFogP" ? new THREE.Vector4() : new THREE.Color()])) };
G.uSkyT.value = TURN;

let sky = null, glow = null;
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
}).catch(() => sky = null);

export function hour(name) {
  const h = HOURS[name];
  Object.assign(air, { name, sun: h.sun, sky: h.sky, lamp: h.lamp, deep: h.deep, tint: h.tint, clear: h.clear ?? 0, reach: h.reach ?? 1 });
  for (const k of FOG) G[k].value.copy(air[k].fromArray(h[k]));
  G.uClear.value = air.clear;
  G.uWick.value = air.clear ? 0.05 : 1;
  if (air.clear) dawn();
}
hour("evening");

export function loadHours({ S }) {
  const { sun, scene } = S, soft = scene.environment, turned = scene.environmentRotation.y, mid = new THREE.Vector3(0, 1e6, 0);
  let bright = false;
  return {
    hours: { get name() {
      return air.name;
    }, set: hour },
    update(hero) {
      sun.color.setRGB(...air.tint);
      sun.intensity = air.sun;
      const lit = air.clear && glow ? glow : soft;
      if (scene.environment !== lit) {
        scene.environment = lit;
        scene.environmentRotation.y = lit === soft ? turned : 0;
      }
      scene.environmentIntensity = air.sky;
      G.uSkyOn.value = +(air.clear && !!G.uSky.value);
      if (bright !== !!air.clear) {
        bright = !!air.clear;
        for (const o of S.leaves) o.castShadow = bright;
        if (!bright) S.seat?.();
        mid.y = 1e6;
        sun.due = true;
      }
      if (!bright) return;
      if (hypot(hero.x - mid.x, hero.z - mid.z) + Math.abs(hero.feet - mid.y) > 10) {
        mid.set(hero.x, hero.feet, hero.z);
        Object.assign(sun.shadow.camera, { left: -WIDE, right: WIDE, top: WIDE, bottom: -WIDE, near: 1, far: 110 });
        sun.shadow.camera.updateProjectionMatrix();
        sun.due = true;
      }
      sun.target.position.copy(mid);
      sun.position.copy(mid).addScaledVector(SUN, 55);
    }
  };
}
