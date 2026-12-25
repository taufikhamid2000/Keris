import { Color, Vector4 } from "three";
import { G } from "./shading.js";
const HOURS = {
  evening: { uFogC: [0.4, 0.495, 0.515], uFogE: [0.046, 0.074, 0.088], uFogT: [0.12, 0.168, 0.19], uFogL: [0.04, 0.06, 0.068], uFogP: [0.025, 0.034, 1.5, -1.45], tint: [0.72, 0.86, 1], sun: 1, sky: 0.26, lamp: 1, deep: 1 },
  night: { uFogC: [0.085, 0.12, 0.175], uFogE: [0.009, 0.016, 0.027], uFogT: [0.015, 0.025, 0.043], uFogL: [0.007, 0.012, 0.018], uFogP: [0.021, 0.028, 1.5, -1.45], tint: [0.5, 0.68, 1], sun: 0.32, sky: 0.075, lamp: 1.15, deep: 0.35 },
  morning: { uFogC: [1.75, 1.18, 0.68], uFogE: [0.26, 0.33, 0.38], uFogT: [0.34, 0.52, 0.72], uFogL: [0.15, 0.17, 0.17], uFogP: [0.008, 0.016, 1.5, -1.45], tint: [1, 0.74, 0.46], sun: 5.5, sky: 0.5, lamp: 0.3, deep: 2 }
};
const FOG = ["uFogC", "uFogE", "uFogT", "uFogL", "uFogP"];
export const air = { name: "evening", ...Object.fromEntries(FOG.map((k) => [k, k === "uFogP" ? new Vector4() : new Color()])) };

export function hour(name) {
  const h = HOURS[name];
  Object.assign(air, { name, sun: h.sun, sky: h.sky, lamp: h.lamp, deep: h.deep, tint: h.tint });
  for (const k of FOG) G[k].value.copy(air[k].fromArray(h[k]));
}
hour("evening");

export function loadHours({ S }) {
  return {
    hours: { get name() {
      return air.name;
    }, set: hour },
    update() {
      S.sun.color.setRGB(...air.tint);
      S.sun.intensity = air.sun;
      S.scene.environmentIntensity = air.sky;
    }
  };
}
